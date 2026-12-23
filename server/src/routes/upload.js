const express = require('express');
const multer = require('multer');
const Upload = require('../models/Upload');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler, assertObjectId } = require('../utils/helpers');

const router = express.Router();

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Keep files in memory and persist them in MongoDB: the filesystem is not
// writable (or not persistent) on serverless deployments.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WEBP or GIF images are allowed.'));
    }
    cb(null, true);
  },
});

/**
 * POST /api/upload  (multipart field: "image")
 * Returns a stable URL served by GET /api/upload/file/:id.
 */
router.post(
  '/',
  requireAuth,
  (req, res, next) => {
    upload.single('image')(req, res, (err) => {
      if (err) return res.status(400).json({ message: err.message });
      next();
    });
  },
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No image file uploaded.' });

    const file = await Upload.create({
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      data: req.file.buffer,
      uploadedBy: req.user._id,
    });

    res.status(201).json({ message: 'Image uploaded.', url: `/api/upload/file/${file._id}` });
  })
);

/** GET /api/upload/file/:id - publicly serves a stored image. */
router.get(
  '/file/:id',
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id, 'image');
    const file = await Upload.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'Image not found.' });

    res.set('Content-Type', file.mimetype);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(file.data);
  })
);

module.exports = router;
