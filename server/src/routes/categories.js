const express = require('express');
const Category = require('../models/Category');
const CollectionRequest = require('../models/CollectionRequest');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, assertObjectId } = require('../utils/helpers');

const router = express.Router();

const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

/** GET /api/categories - public list. ?active=true limits to active categories. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.active === 'true') filter.active = true;
    if (req.query.active === 'false') filter.active = false;
    if (req.query.search) filter.name = { $regex: req.query.search, $options: 'i' };
    const categories = await Category.find(filter).sort({ createdAt: 1 });
    res.json({ items: categories });
  })
);

/** GET /api/categories/:id */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: 'Waste category not found.' });
    res.json({ category });
  })
);

/** POST /api/categories - admin only. */
router.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const { name, description, image, pricePerKg, examples, active } = req.body || {};
    const price = Number(pricePerKg);
    if (!name || !description || !image || pricePerKg === undefined || pricePerKg === '') {
      return res.status(400).json({ message: 'Name, description, image and price per kg are required.' });
    }
    if (!Number.isFinite(price) || price < 0) return res.status(400).json({ message: 'Price per kg must be a valid non-negative number.' });

    const exists = await Category.findOne({ name: name.trim() });
    if (exists) return res.status(409).json({ message: 'A category with this name already exists.' });

    const category = await Category.create({
      name: name.trim(),
      slug: slugify(name),
      description,
      image,
      pricePerKg: price,
      examples: Array.isArray(examples) ? examples.filter(Boolean) : [],
      active: active !== false,
      createdBy: req.user._id,
    });
    res.status(201).json({ message: 'Waste category created.', category });
  })
);

/** PUT /api/categories/:id - admin only. */
router.put(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const { name, description, image, pricePerKg, examples, active } = req.body || {};
    const updates = {};
    if (name !== undefined) {
      updates.name = name.trim();
      updates.slug = slugify(name);
    }
    if (description !== undefined) updates.description = description;
    if (image !== undefined) updates.image = image;
    if (pricePerKg !== undefined) {
      const price = Number(pricePerKg);
      if (!Number.isFinite(price) || price < 0) return res.status(400).json({ message: 'Price per kg must be a valid non-negative number.' });
      updates.pricePerKg = price;
    }
    if (examples !== undefined) updates.examples = (examples || []).filter(Boolean);
    if (active !== undefined) updates.active = Boolean(active);

    const category = await Category.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!category) return res.status(404).json({ message: 'Waste category not found.' });
    res.json({ message: 'Waste category updated.', category });
  })
);

/** DELETE /api/categories/:id - deletes unused categories, deactivates used ones. */
router.delete(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: 'Waste category not found.' });

    const used = await CollectionRequest.exists({ 'categories.category': category._id });
    if (used) {
      category.active = false;
      await category.save();
      return res.json({
        message: 'This category is used by existing collection requests, so it was deactivated instead of deleted.',
        category,
        deactivated: true,
      });
    }

    await category.deleteOne();
    res.json({ message: 'Waste category deleted.', deactivated: false });
  })
);

module.exports = router;
