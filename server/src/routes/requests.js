const express = require('express');
const Category = require('../models/Category');
const Area = require('../models/Area');
const User = require('../models/User');
const CollectionRequest = require('../models/CollectionRequest');
const Payment = require('../models/Payment');
const RecyclingRecord = require('../models/RecyclingRecord');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, assertObjectId, nextRequestNumber, notify, parsePagination, paginated } = require('../utils/helpers');

const router = express.Router();
router.use(requireAuth);

const CANCELABLE = ['REQUESTED', 'APPROVED', 'SCHEDULED'];

const populateRequest = (query) =>
  query
    .populate('customer', 'name email phone avatar address city')
    .populate('assignedOperator', 'name email phone avatar')
    .populate('area', 'name city');

/** Access rule shared by detail and mutation routes. */
function canAccess(user, request) {
  if (user.role === 'ADMIN') return true;
  if (user.role === 'OPERATOR') return request.assignedOperator && request.assignedOperator._id.toString() === user._id.toString();
  return request.customer && request.customer._id.toString() === user._id.toString();
}

/**
 * GET /api/requests
 * Role-scoped list with search, filters, sorting and pagination.
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query, 10);
    const filter = {};

    if (req.user.role === 'CUSTOMER') filter.customer = req.user._id;
    if (req.user.role === 'OPERATOR') filter.assignedOperator = req.user._id;

    if (req.query.status) filter.status = { $in: String(req.query.status).split(',') };
    if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
    if (req.query.operatorId && req.user.role === 'ADMIN') filter.assignedOperator = req.query.operatorId;
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
      if (req.query.to) filter.createdAt.$lte = new Date(req.query.to);
    }

    if (req.query.search) {
      const term = String(req.query.search).trim();
      if (req.user.role === 'CUSTOMER') {
        filter.requestNumber = { $regex: term, $options: 'i' };
      } else {
        const customers = await User.find({ role: 'CUSTOMER', name: { $regex: term, $options: 'i' } }).select('_id');
        filter.$or = [
          { requestNumber: { $regex: term, $options: 'i' } },
          { customer: { $in: customers.map((c) => c._id) } },
        ];
      }
    }

    const sortDir = req.query.sort === 'asc' ? 1 : -1;
    const sortField = req.query.sortBy === 'weight' ? 'actualTotalWeight' : 'createdAt';

    const [total, items] = await Promise.all([
      CollectionRequest.countDocuments(filter),
      populateRequest(CollectionRequest.find(filter).sort({ [sortField]: sortDir }).skip(skip).limit(limit)),
    ]);

    res.json(paginated(items, total, page, limit));
  })
);

/** POST /api/requests - customer creates a pickup request. */
router.post(
  '/',
  requireRole('CUSTOMER'),
  asyncHandler(async (req, res) => {
    const {
      categories: items = [],
      pickupAddress,
      areaId,
      city,
      preferredDate,
      preferredTimeSlot,
      instructions,
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Select at least one waste category.' });
    }
    if (!pickupAddress || !preferredDate || !preferredTimeSlot) {
      return res.status(400).json({ message: 'Pickup address, preferred date and time slot are required.' });
    }
    const preferred = new Date(preferredDate);
    if (Number.isNaN(preferred.getTime())) {
      return res.status(400).json({ message: 'Enter a valid preferred pickup date.' });
    }
    if (preferred < new Date(new Date().toDateString())) {
      return res.status(400).json({ message: 'The preferred pickup date cannot be in the past.' });
    }

    const area = areaId ? await Area.findById(areaId) : null;
    if (!area || !area.active) {
      return res.status(400).json({ message: 'Please select an active service area.' });
    }

    const categories = [];
    for (const item of items) {
      assertObjectId(item.categoryId, 'category');
      const category = await Category.findById(item.categoryId);
      if (!category || !category.active) {
        return res.status(400).json({ message: 'One of the selected categories is no longer available.' });
      }
      const weight = Number(item.estimatedWeight);
      if (!Number.isFinite(weight) || weight <= 0) {
        return res.status(400).json({ message: `Enter a valid estimated weight for ${category.name}.` });
      }
      categories.push({
        category: category._id,
        name: category.name,
        unitPrice: category.pricePerKg, // price snapshot at request time
        estimatedWeight: weight,
        description: item.description || '',
        image: item.image || '',
      });
    }

    const estimatedTotalWeight = categories.reduce((sum, c) => sum + c.estimatedWeight, 0);
    const estimatedFee = categories.reduce((sum, c) => sum + c.estimatedWeight * c.unitPrice, 0);

    const request = await CollectionRequest.create({
      requestNumber: await nextRequestNumber(),
      customer: req.user._id,
      categories,
      estimatedTotalWeight,
      estimatedFee: Math.round(estimatedFee * 100) / 100,
      pickupAddress,
      area: area._id,
      city: city || area.city,
      preferredDate,
      preferredTimeSlot,
      instructions: instructions || '',
    });

    const admins = await User.find({ role: 'ADMIN', status: 'ACTIVE' }).select('_id');
    await notify(
      admins.map((a) => a._id),
      {
        title: 'New collection request',
        message: `${req.user.name} submitted request ${request.requestNumber}.`,
        type: 'REQUEST',
        link: '/admin/requests',
      }
    );

    const populated = await populateRequest(CollectionRequest.findById(request._id));
    res.status(201).json({ message: 'Collection request submitted successfully.', request: populated });
  })
);

/** GET /api/requests/:id - details (owner, assigned operator or admin). */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const request = await populateRequest(CollectionRequest.findById(req.params.id));
    if (!request) return res.status(404).json({ message: 'Collection request not found.' });
    if (!canAccess(req.user, request)) return res.status(403).json({ message: 'You do not have access to this request.' });

    const [payments, recycling] = await Promise.all([
      Payment.find({ request: request._id }).sort({ createdAt: -1 }).select('-sessionToken'),
      RecyclingRecord.find({ request: request._id }).populate('center', 'name city'),
    ]);

    res.json({ request, payments, recycling });
  })
);

/** PATCH /api/requests/:id/cancel - customer owner or admin, before collection. */
router.patch(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const request = await CollectionRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Collection request not found.' });

    const isOwner = request.customer.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'You can only cancel your own requests.' });
    }
    if (!CANCELABLE.includes(request.status)) {
      return res.status(400).json({ message: `Requests in ${request.status} status cannot be cancelled.` });
    }

    request.status = 'CANCELLED';
    request.cancelledAt = new Date();
    request.cancelReason = req.body?.reason || '';
    if (request.paymentStatus === 'PENDING') request.paymentStatus = 'UNPAID';
    await request.save();

    // A cancelled request must never be marked paid by an old payment session.
    await Payment.updateMany({ request: request._id, status: 'PENDING' }, { status: 'CANCELLED' });

    await notify(request.customer, {
      title: 'Request cancelled',
      message: `Request ${request.requestNumber} has been cancelled.`,
      type: 'REQUEST',
      link: `/dashboard/requests/${request._id}`,
    });
    if (request.assignedOperator) {
      await notify(request.assignedOperator, {
        title: 'Assigned request cancelled',
        message: `Request ${request.requestNumber} was cancelled.`,
        type: 'REQUEST',
        link: `/operator/requests/${request._id}`,
      });
    }

    res.json({ message: 'Request cancelled.', request });
  })
);

/** PATCH /api/requests/:id/approve - admin approves and assigns an operator. */
router.patch(
  '/:id/approve',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const { operatorId } = req.body || {};
    assertObjectId(operatorId, 'operator');

    const request = await CollectionRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Collection request not found.' });
    if (!['REQUESTED', 'APPROVED'].includes(request.status)) {
      return res.status(400).json({ message: `Requests in ${request.status} status cannot be approved.` });
    }

    const operator = await User.findOne({ _id: operatorId, role: 'OPERATOR', status: 'ACTIVE' });
    if (!operator) return res.status(400).json({ message: 'Select an active operator.' });

    const previousOperator = request.assignedOperator;
    const reassigned = Boolean(previousOperator);
    request.assignedOperator = operator._id;
    request.status = 'APPROVED';
    request.approvedAt = new Date();
    await request.save();

    if (previousOperator && previousOperator.toString() !== operator._id.toString()) {
      await notify(previousOperator, {
        title: 'Request reassigned',
        message: `Request ${request.requestNumber} was reassigned to another operator.`,
        type: 'APPROVAL',
        link: '/operator/requests',
      });
    }

    await notify(request.customer, {
      title: 'Request approved',
      message: `Request ${request.requestNumber} was approved and assigned to ${operator.name}.`,
      type: 'APPROVAL',
      link: `/dashboard/requests/${request._id}`,
    });
    await notify(operator._id, {
      title: reassigned ? 'Request reassigned to you' : 'New request assigned',
      message: `Request ${request.requestNumber} has been assigned to you.`,
      type: 'APPROVAL',
      link: `/operator/requests/${request._id}`,
    });

    res.json({ message: reassigned ? 'Operator reassigned.' : 'Request approved.', request });
  })
);

/** PATCH /api/requests/:id/reject - admin rejects with a reason. */
router.patch(
  '/:id/reject',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const reason = (req.body?.reason || '').trim();
    if (!reason) return res.status(400).json({ message: 'A rejection reason is required.' });

    const request = await CollectionRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Collection request not found.' });
    if (!['REQUESTED', 'APPROVED'].includes(request.status)) {
      return res.status(400).json({ message: `Requests in ${request.status} status cannot be rejected.` });
    }

    request.status = 'REJECTED';
    request.rejectionReason = reason;
    request.rejectedAt = new Date();
    await request.save();

    await notify(request.customer, {
      title: 'Request rejected',
      message: `Request ${request.requestNumber} was rejected: ${reason}`,
      type: 'REJECTION',
      link: `/dashboard/requests/${request._id}`,
    });
    if (request.assignedOperator) {
      await notify(request.assignedOperator, {
        title: 'Assigned request rejected',
        message: `Request ${request.requestNumber} was rejected by the administrator: ${reason}`,
        type: 'REJECTION',
        link: '/operator/requests',
      });
    }

    res.json({ message: 'Request rejected.', request });
  })
);

/** PATCH /api/requests/:id/schedule - assigned operator confirms the pickup schedule. */
router.patch(
  '/:id/schedule',
  requireRole('OPERATOR'),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const { date, timeSlot } = req.body || {};
    if (!date || !timeSlot) return res.status(400).json({ message: 'Pickup date and time slot are required.' });

    const request = await CollectionRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Collection request not found.' });
    if (!request.assignedOperator || request.assignedOperator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'This request is not assigned to you.' });
    }
    if (request.status !== 'APPROVED') {
      return res.status(400).json({ message: `Requests in ${request.status} status cannot be scheduled.` });
    }

    request.scheduledDate = new Date(date);
    request.scheduledTimeSlot = timeSlot;
    request.scheduledAt = new Date();
    request.status = 'SCHEDULED';
    await request.save();

    await notify(request.customer, {
      title: 'Pickup scheduled',
      message: `Request ${request.requestNumber} is scheduled for ${new Date(date).toLocaleDateString()} (${timeSlot}).`,
      type: 'SCHEDULE',
      link: `/dashboard/requests/${request._id}`,
    });

    res.json({ message: 'Pickup scheduled.', request });
  })
);

/** PATCH /api/requests/:id/collect - operator records actual collected weights. */
router.patch(
  '/:id/collect',
  requireRole('OPERATOR'),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const { items = [], collectionProof, collectionNotes, collectedDate } = req.body || {};

    const request = await CollectionRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Collection request not found.' });
    if (!request.assignedOperator || request.assignedOperator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'This request is not assigned to you.' });
    }
    if (request.status !== 'SCHEDULED') {
      return res.status(400).json({ message: `Requests in ${request.status} status cannot be collected.` });
    }

    for (const entry of request.categories) {
      const item = items.find((i) => String(i.categoryId) === entry._id.toString() || String(i.categoryId) === entry.category.toString());
      const weight = Number(item?.actualWeight);
      if (!Number.isFinite(weight) || weight < 0) {
        return res.status(400).json({ message: `Enter a valid actual weight for ${entry.name}.` });
      }
      entry.actualWeight = Math.round(weight * 100) / 100;
    }

    // The final fee is always calculated on the backend from saved unit prices.
    const actualTotalWeight = request.categories.reduce((sum, c) => sum + (c.actualWeight || 0), 0);
    const finalFee = request.categories.reduce((sum, c) => sum + (c.actualWeight || 0) * c.unitPrice, 0);

    request.actualTotalWeight = Math.round(actualTotalWeight * 100) / 100;
    request.finalFee = Math.round(finalFee * 100) / 100;
    request.collectionProof = collectionProof || '';
    request.collectionNotes = collectionNotes || '';
    request.collectedAt = collectedDate ? new Date(collectedDate) : new Date();
    request.status = 'COLLECTED';
    await request.save();

    await notify(request.customer, {
      title: 'Waste collected',
      message: `Waste for request ${request.requestNumber} was collected. Final fee: ৳${request.finalFee}.`,
      type: 'COLLECTION',
      link: `/dashboard/requests/${request._id}`,
    });

    res.json({ message: 'Collection recorded. Final fee calculated.', request });
  })
);

/** PATCH /api/requests/:id/confirm-fee - operator publishes the final fee for payment. */
router.patch(
  '/:id/confirm-fee',
  requireRole('OPERATOR'),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const request = await CollectionRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Collection request not found.' });
    if (!request.assignedOperator || request.assignedOperator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'This request is not assigned to you.' });
    }
    if (request.status !== 'COLLECTED') {
      return res.status(400).json({ message: `Requests in ${request.status} status cannot be confirmed.` });
    }
    if (request.finalFee === null || request.finalFee === undefined) {
      return res.status(400).json({ message: 'The final fee has not been calculated yet.' });
    }

    request.status = 'AWAITING_PAYMENT';
    await request.save();

    await notify(request.customer, {
      title: 'Payment requested',
      message: `Final fee ৳${request.finalFee} is ready for request ${request.requestNumber}. Please complete the payment.`,
      type: 'PAYMENT',
      link: `/dashboard/requests/${request._id}`,
    });

    res.json({ message: 'Final fee confirmed. Customer notified for payment.', request });
  })
);

/** PATCH /api/requests/:id/complete - operator completes a paid, fully processed request. */
router.patch(
  '/:id/complete',
  requireRole('OPERATOR'),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const request = await CollectionRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Collection request not found.' });
    if (!request.assignedOperator || request.assignedOperator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'This request is not assigned to you.' });
    }
    if (request.status !== 'PAID') {
      return res.status(400).json({ message: 'Only paid requests can be completed.' });
    }

    const processed = await RecyclingRecord.countDocuments({ request: request._id, status: 'PROCESSED' });
    if (processed < request.categories.length) {
      return res.status(400).json({
        message: `Record recycling for all ${request.categories.length} category item(s) before completing (${processed} done).`,
      });
    }

    request.status = 'COMPLETED';
    request.completedAt = new Date();
    await request.save();

    await notify(request.customer, {
      title: 'Collection completed',
      message: `Request ${request.requestNumber} is complete. Thank you for recycling with EcoCollect!`,
      type: 'RECYCLING',
      link: `/dashboard/requests/${request._id}`,
    });

    res.json({ message: 'Request completed.', request });
  })
);

module.exports = router;
