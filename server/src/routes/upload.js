const path = require('path');
const os = require('os');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Serverless platforms (e.g. Vercel) have a read-only project directory; only the OS temp dir is writable.
const uploadDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'uploads')
  : path.join(__dirname, '..', '..', 'uploads');
try {
  fs.mkdirSync(uploadDir, { recursive: true });
} catch (err) {
  console.warn('Uploads directory is not writable:', err.message);
}

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
  },
});

const upload = multer({
  storage,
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
 * Local disk storage for the demo. Swap the storage engine for Cloudinary
 * in production by setting CLOUDINARY_* env vars and replacing `storage`.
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
  (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No image file uploaded.' });
    res.status(201).json({ message: 'Image uploaded.', url: `/uploads/${req.file.filename}` });
  }
);

module.exports = router;
