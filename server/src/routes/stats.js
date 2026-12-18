const express = require('express');
const User = require('../models/User');
const Category = require('../models/Category');
const Area = require('../models/Area');
const CollectionRequest = require('../models/CollectionRequest');
const Payment = require('../models/Payment');
const RecyclingRecord = require('../models/RecyclingRecord');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../utils/helpers');

const router = express.Router();

/** GET /api/stats/public - small marketing stats, no auth required. */
router.get(
  '/public',
  asyncHandler(async (req, res) => {
    const [requests, customers, categories, areas, waste] = await Promise.all([
      CollectionRequest.countDocuments(),
      User.countDocuments({ role: 'CUSTOMER' }),
      Category.countDocuments({ active: true }),
      Area.countDocuments({ active: true }),
      CollectionRequest.aggregate([
        { $group: { _id: null, total: { $sum: { $ifNull: ['$actualTotalWeight', 0] } } } },
      ]),
    ]);
    res.json({
      totalRequests: requests,
      totalCustomers: customers,
      activeCategories: categories,
      activeAreas: areas,
      totalWaste: Math.round((waste[0]?.total || 0) * 100) / 100,
    });
  })
);

router.use(requireAuth);

const monthKey = { $dateToString: { format: '%Y-%m', date: '$createdAt' } };

/** GET /api/stats/customer */
router.get(
  '/customer',
  requireRole('CUSTOMER'),
  asyncHandler(async (req, res) => {
    const customerId = req.user._id;

    const [statusGroups, totals, paid, recent] = await Promise.all([
      CollectionRequest.aggregate([{ $match: { customer: customerId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      CollectionRequest.aggregate([
        { $match: { customer: customerId } },
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            totalWaste: { $sum: { $ifNull: ['$actualTotalWeight', 0] } },
            totalEstimated: { $sum: '$estimatedTotalWeight' },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { customer: customerId, status: 'PAID' } },
        { $group: { _id: null, amount: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      CollectionRequest.find({ customer: customerId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('requestNumber status paymentStatus estimatedTotalWeight finalFee createdAt')
        .populate('categories.category', 'name'),
    ]);

    const byStatus = Object.fromEntries(statusGroups.map((g) => [g._id, g.count]));
    res.json({
      summary: {
        totalRequests: totals[0]?.totalRequests || 0,
        pending: (byStatus.REQUESTED || 0) + (byStatus.APPROVED || 0),
        scheduled: byStatus.SCHEDULED || 0,
        completed: byStatus.COMPLETED || 0,
        awaitingPayment: byStatus.AWAITING_PAYMENT || 0,
        totalWaste: Math.round((totals[0]?.totalWaste || 0) * 100) / 100,
        totalEstimated: Math.round((totals[0]?.totalEstimated || 0) * 100) / 100,
        totalPaid: paid[0]?.amount || 0,
        paidCount: paid[0]?.count || 0,
      },
      statusDistribution: statusGroups.map((g) => ({ status: g._id, count: g.count })),
      recent,
    });
  })
);

/** GET /api/stats/operator */
router.get(
  '/operator',
  requireRole('OPERATOR'),
  asyncHandler(async (req, res) => {
    const operatorId = req.user._id;

    const [statusGroups, totals, monthly, categoryDistribution, recent] = await Promise.all([
      CollectionRequest.aggregate([{ $match: { assignedOperator: operatorId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      CollectionRequest.aggregate([
        { $match: { assignedOperator: operatorId } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            collectedWeight: { $sum: { $ifNull: ['$actualTotalWeight', 0] } },
            revenue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, { $ifNull: ['$finalFee', 0] }, 0] } },
          },
        },
      ]),
      CollectionRequest.aggregate([
        { $match: { assignedOperator: operatorId, collectedAt: { $ne: null } } },
        { $group: { _id: monthKey, weight: { $sum: { $ifNull: ['$actualTotalWeight', 0] } }, requests: { $sum: 1 } } },
        { $sort: { _id: 1 } },
        { $limit: 12 },
      ]),
      CollectionRequest.aggregate([
        { $match: { assignedOperator: operatorId } },
        { $unwind: '$categories' },
        {
          $group: {
            _id: '$categories.name',
            weight: { $sum: { $ifNull: ['$categories.actualWeight', '$categories.estimatedWeight'] } },
          },
        },
        { $sort: { weight: -1 } },
      ]),
      CollectionRequest.find({ assignedOperator: operatorId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('requestNumber status customer scheduledDate')
        .populate('customer', 'name'),
    ]);

    const byStatus = Object.fromEntries(statusGroups.map((g) => [g._id, g.count]));
    res.json({
      summary: {
        totalAssigned: totals[0]?.total || 0,
        newAssigned: byStatus.APPROVED || 0,
        scheduled: byStatus.SCHEDULED || 0,
        collected: (byStatus.COLLECTED || 0) + (byStatus.AWAITING_PAYMENT || 0) + (byStatus.PAID || 0),
        completed: byStatus.COMPLETED || 0,
        collectedWeight: Math.round((totals[0]?.collectedWeight || 0) * 100) / 100,
        revenue: totals[0]?.revenue || 0,
      },
      statusDistribution: statusGroups.map((g) => ({ status: g._id, count: g.count })),
      monthlyCollections: monthly.map((m) => ({ month: m._id, weight: Math.round(m.weight * 100) / 100, requests: m.requests })),
      categoryDistribution: categoryDistribution.map((c) => ({ name: c._id, weight: Math.round(c.weight * 100) / 100 })),
      recent,
    });
  })
);

/** GET /api/stats/admin */
router.get(
  '/admin',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const [
      userCounts,
      requestTotals,
      statusGroups,
      monthlyRequests,
      monthlyRevenue,
      categoryDistribution,
      recycledTotals,
      revenue,
      areaStats,
      centerPerformance,
    ] = await Promise.all([
      User.aggregate([{ $match: { role: { $in: ['CUSTOMER', 'OPERATOR'] } } }, { $group: { _id: '$role', count: { $sum: 1 } } }]),
      CollectionRequest.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            collectedWeight: { $sum: { $ifNull: ['$actualTotalWeight', 0] } },
          },
        },
      ]),
      CollectionRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      CollectionRequest.aggregate([
        { $match: { createdAt: { $gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) } } },
        { $group: { _id: monthKey, requests: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Payment.aggregate([
        { $match: { status: 'PAID' } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$paidAt' } }, revenue: { $sum: '$amount' } } },
        { $sort: { _id: 1 } },
      ]),
      CollectionRequest.aggregate([
        { $unwind: '$categories' },
        {
          $group: {
            _id: '$categories.name',
            weight: { $sum: { $ifNull: ['$categories.actualWeight', '$categories.estimatedWeight'] } },
          },
        },
        { $sort: { weight: -1 } },
      ]),
      RecyclingRecord.aggregate([
        { $group: { _id: null, recyclable: { $sum: '$recyclableWeight' }, nonRecyclable: { $sum: '$nonRecyclableWeight' } } },
      ]),
      Payment.aggregate([{ $match: { status: 'PAID' } }, { $group: { _id: null, revenue: { $sum: '$amount' }, count: { $sum: 1 } } }]),
      CollectionRequest.aggregate([
        { $match: { area: { $ne: null } } },
        { $group: { _id: '$area', requests: { $sum: 1 }, weight: { $sum: { $ifNull: ['$actualTotalWeight', 0] } } } },
        { $lookup: { from: 'areas', localField: '_id', foreignField: '_id', as: 'area' } },
        { $unwind: '$area' },
        { $project: { _id: 0, area: '$area.name', city: '$area.city', requests: 1, weight: 1 } },
        { $sort: { requests: -1 } },
      ]),
      RecyclingRecord.aggregate([
        { $match: { center: { $ne: null } } },
        { $group: { _id: '$center', recyclable: { $sum: '$recyclableWeight' }, records: { $sum: 1 } } },
        { $lookup: { from: 'recyclingcenters', localField: '_id', foreignField: '_id', as: 'center' } },
        { $unwind: '$center' },
        { $project: { _id: 0, center: '$center.name', recyclable: 1, records: 1 } },
        { $sort: { recyclable: -1 } },
      ]),
    ]);

    const counts = Object.fromEntries(userCounts.map((u) => [u._id, u.count]));
    const byStatus = Object.fromEntries(statusGroups.map((g) => [g._id, g.count]));

    res.json({
      summary: {
        totalCustomers: counts.CUSTOMER || 0,
        totalOperators: counts.OPERATOR || 0,
        totalRequests: requestTotals[0]?.total || 0,
        pendingRequests: byStatus.REQUESTED || 0,
        scheduledPickups: byStatus.SCHEDULED || 0,
        completedRequests: byStatus.COMPLETED || 0,
        totalWaste: Math.round((requestTotals[0]?.collectedWeight || 0) * 100) / 100,
        totalRecycled: Math.round((recycledTotals[0]?.recyclable || 0) * 100) / 100,
        totalNonRecyclable: Math.round((recycledTotals[0]?.nonRecyclable || 0) * 100) / 100,
        totalRevenue: revenue[0]?.revenue || 0,
        totalPayments: revenue[0]?.count || 0,
      },
      statusDistribution: statusGroups.map((g) => ({ status: g._id, count: g.count })),
      monthlyRequests: monthlyRequests.map((m) => ({ month: m._id, requests: m.requests })),
      monthlyRevenue: monthlyRevenue.map((m) => ({ month: m._id, revenue: m.revenue })),
      categoryDistribution: categoryDistribution.map((c) => ({ name: c._id, weight: Math.round(c.weight * 100) / 100 })),
      recycledVsNonRecycled: {
        recycled: Math.round((recycledTotals[0]?.recyclable || 0) * 100) / 100,
        nonRecycled: Math.round((recycledTotals[0]?.nonRecyclable || 0) * 100) / 100,
      },
      areaStats,
      centerPerformance,
    });
  })
);

module.exports = router;
