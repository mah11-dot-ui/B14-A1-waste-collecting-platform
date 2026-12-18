const express = require('express');
const RecyclingRecord = require('../models/RecyclingRecord');
const RecyclingCenter = require('../models/RecyclingCenter');
const CollectionRequest = require('../models/CollectionRequest');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, assertObjectId } = require('../utils/helpers');

const router = express.Router();

/** GET /api/recycling/centers - active recycling centers (public). */
router.get(
  '/centers',
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.active !== undefined) filter.active = req.query.active === 'true';
    const centers = await RecyclingCenter.find(filter).sort({ name: 1 });
    res.json({ items: centers });
  })
);

/** GET /api/recycling/my - recycling records processed by the operator. */
router.get(
  '/my',
  requireAuth,
  requireRole('OPERATOR'),
  asyncHandler(async (req, res) => {
    const records = await RecyclingRecord.find({ processedBy: req.user._id })
      .sort({ processedAt: -1 })
      .limit(100)
      .populate('request', 'requestNumber status')
      .populate('center', 'name city');
    res.json({ items: records });
  })
);

/** GET /api/recycling/request/:requestId - records for a request. */
router.get(
  '/request/:requestId',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.requestId, 'request');
    const request = await CollectionRequest.findById(req.params.requestId);
    if (!request) return res.status(404).json({ message: 'Collection request not found.' });

    const allowed =
      req.user.role === 'ADMIN' ||
      request.customer.toString() === req.user._id.toString() ||
      (request.assignedOperator && request.assignedOperator.toString() === req.user._id.toString());
    if (!allowed) return res.status(403).json({ message: 'You do not have access to this request.' });

    const records = await RecyclingRecord.find({ request: request._id }).populate('center', 'name city');
    res.json({ items: records });
  })
);

/**
 * POST /api/recycling
 * Operator records recyclable / non-recyclable weights for one category of a
 * paid request. Validates recyclable + non-recyclable = collected weight.
 */
router.post(
  '/',
  requireAuth,
  requireRole('OPERATOR'),
  asyncHandler(async (req, res) => {
    const { requestId, categoryId, recyclableWeight, nonRecyclableWeight, centerId, notes, status } = req.body || {};
    assertObjectId(requestId, 'request');
    assertObjectId(categoryId, 'category');

    const request = await CollectionRequest.findById(requestId);
    if (!request) return res.status(404).json({ message: 'Collection request not found.' });
    if (!request.assignedOperator || request.assignedOperator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'This request is not assigned to you.' });
    }
    if (!['PAID', 'COMPLETED'].includes(request.status) && request.paymentStatus !== 'PAID') {
      return res.status(400).json({ message: 'Recycling can only be recorded after the payment is confirmed.' });
    }

    const entry = request.categories.find((c) => c._id.toString() === categoryId || c.category.toString() === categoryId);
    if (!entry) return res.status(404).json({ message: 'This waste category is not part of the request.' });
    if (entry.actualWeight === null || entry.actualWeight === undefined) {
      return res.status(400).json({ message: 'No collected weight was recorded for this category.' });
    }

    const recyclable = Number(recyclableWeight);
    const nonRecyclable = Number(nonRecyclableWeight);
    if (!Number.isFinite(recyclable) || !Number.isFinite(nonRecyclable) || recyclable < 0 || nonRecyclable < 0) {
      return res.status(400).json({ message: 'Enter valid recyclable and non-recyclable weights.' });
    }
    // Allow tiny rounding tolerance (0.01 kg).
    if (Math.abs(recyclable + nonRecyclable - entry.actualWeight) > 0.01) {
      return res.status(400).json({
        message: `Recyclable + non-recyclable must equal the collected weight (${entry.actualWeight} kg).`,
      });
    }

    let center = null;
    if (centerId) {
      assertObjectId(centerId, 'recycling center');
      center = await RecyclingCenter.findOne({ _id: centerId, active: true });
      if (!center) return res.status(400).json({ message: 'Select an active recycling center.' });
    }

    const record = await RecyclingRecord.findOneAndUpdate(
      { request: request._id, category: entry.category },
      {
        categoryName: entry.name,
        collectedWeight: entry.actualWeight,
        recyclableWeight: recyclable,
        nonRecyclableWeight: nonRecyclable,
        center: center ? center._id : null,
        notes: notes || '',
        status: status === 'PENDING' ? 'PENDING' : 'PROCESSED',
        processedBy: req.user._id,
        processedAt: new Date(),
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({ message: 'Recycling information saved.', record });
  })
);

/** POST /api/recycling/centers - admin creates a recycling center. */
router.post(
  '/centers',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const { name, address, city, active } = req.body || {};
    if (!name || !address || !city) return res.status(400).json({ message: 'Name, address and city are required.' });
    const center = await RecyclingCenter.create({ name, address, city, active: active !== false });
    res.status(201).json({ message: 'Recycling center created.', center });
  })
);

module.exports = router;
