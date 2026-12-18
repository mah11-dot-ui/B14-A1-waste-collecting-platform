const express = require('express');
const Area = require('../models/Area');
const CollectionRequest = require('../models/CollectionRequest');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, assertObjectId } = require('../utils/helpers');

const router = express.Router();

/** GET /api/areas - public list of service areas (?active=true). */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.active !== undefined) filter.active = req.query.active === 'true';
    const areas = await Area.find(filter).sort({ city: 1, name: 1 });
    res.json({ items: areas });
  })
);

/** POST /api/areas - admin only. */
router.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const { name, city, description, active } = req.body || {};
    if (!name || !city) return res.status(400).json({ message: 'Area name and city are required.' });
    const exists = await Area.findOne({ name: name.trim(), city: city.trim() });
    if (exists) return res.status(409).json({ message: 'This area already exists in that city.' });
    const area = await Area.create({ name, city, description, active: active !== false });
    res.status(201).json({ message: 'Service area created.', area });
  })
);

/** PUT /api/areas/:id - admin only. */
router.put(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const { name, city, description, active } = req.body || {};
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (city !== undefined) updates.city = city;
    if (description !== undefined) updates.description = description;
    if (active !== undefined) updates.active = Boolean(active);

    const area = await Area.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!area) return res.status(404).json({ message: 'Service area not found.' });
    res.json({ message: 'Service area updated.', area });
  })
);

/** DELETE /api/areas/:id - deletes unused areas, deactivates used ones. */
router.delete(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const area = await Area.findById(req.params.id);
    if (!area) return res.status(404).json({ message: 'Service area not found.' });

    const used = await CollectionRequest.exists({ area: area._id });
    if (used) {
      area.active = false;
      await area.save();
      return res.json({
        message: 'This area is linked to collection requests, so it was deactivated instead of deleted.',
        area,
        deactivated: true,
      });
    }

    await area.deleteOne();
    res.json({ message: 'Service area deleted.', deactivated: false });
  })
);

module.exports = router;
