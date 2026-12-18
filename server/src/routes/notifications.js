const express = require('express');
const Notification = require('../models/Notification');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler, parsePagination, paginated } = require('../utils/helpers');

const router = express.Router();
router.use(requireAuth);

/** GET /api/notifications - authenticated user's notifications. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query, 15);
    const filter = { user: req.user._id };
    if (req.query.unread === 'true') filter.read = false;

    const [total, items, unread] = await Promise.all([
      Notification.countDocuments(filter),
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Notification.countDocuments({ user: req.user._id, read: false }),
    ]);

    res.json({ ...paginated(items, total, page, limit), unread });
  })
);

/** PATCH /api/notifications/read-all */
router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    res.json({ message: 'All notifications marked as read.' });
  })
);

/** PATCH /api/notifications/:id/read */
router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { read: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: 'Notification not found.' });
    res.json({ message: 'Notification marked as read.', notification });
  })
);

module.exports = router;
