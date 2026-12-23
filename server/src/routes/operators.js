const express = require('express');
const User = require('../models/User');
const CollectionRequest = require('../models/CollectionRequest');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, assertObjectId, parsePagination, paginated } = require('../utils/helpers');

const router = express.Router();

// Every operator route is admin-only.
router.use(requireAuth, requireRole('ADMIN'));

/** GET /api/operators - list operators with assignment statistics. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = { role: 'OPERATOR' };
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { phone: { $regex: req.query.search, $options: 'i' } },
      ];
    }
    if (req.query.status) filter.status = req.query.status;

    const operators = await User.find(filter).sort({ createdAt: -1 });

    const stats = await CollectionRequest.aggregate([
      { $match: { assignedOperator: { $ne: null } } },
      {
        $group: {
          _id: '$assignedOperator',
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
          active: {
            $sum: {
              $cond: [{ $in: ['$status', ['APPROVED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID']] }, 1, 0],
            },
          },
          collectedWeight: { $sum: { $ifNull: ['$actualTotalWeight', 0] } },
        },
      },
    ]);
    const byId = Object.fromEntries(stats.map((s) => [s._id.toString(), s]));

    const items = operators.map((op) => ({
      ...op.toPublic(),
      stats: byId[op._id.toString()]
        ? {
            total: byId[op._id.toString()].total,
            completed: byId[op._id.toString()].completed,
            active: byId[op._id.toString()].active,
            collectedWeight: byId[op._id.toString()].collectedWeight,
          }
        : { total: 0, completed: 0, active: 0, collectedWeight: 0 },
    }));

    res.json({ items });
  })
);

/** GET /api/operators/:id - operator details and recent assigned requests. */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const operator = await User.findOne({ _id: req.params.id, role: 'OPERATOR' });
    if (!operator) return res.status(404).json({ message: 'Operator not found.' });

    const requests = await CollectionRequest.find({ assignedOperator: operator._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('requestNumber status paymentStatus estimatedTotalWeight actualTotalWeight estimatedFee finalFee createdAt customer')
      .populate('customer', 'name');

    res.json({ operator: operator.toPublic(), requests });
  })
);

/** POST /api/operators - create an operator account (admin only). */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, email, phone, password } = req.body || {};
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Full name, email, phone and a temporary password are required.' });
    }
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) return res.status(409).json({ message: 'An account with this email already exists.' });

    const operator = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone,
      password,
      role: 'OPERATOR',
    });
    res.status(201).json({ message: 'Operator account created.', operator: operator.toPublic() });
  })
);

/** PUT /api/operators/:id - update operator info or activation status. */
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const { name, phone, status, password, avatar } = req.body || {};
    const operator = await User.findOne({ _id: req.params.id, role: 'OPERATOR' }).select('+password');
    if (!operator) return res.status(404).json({ message: 'Operator not found.' });

    if (name !== undefined) operator.name = name;
    if (phone !== undefined) operator.phone = phone;
    if (avatar !== undefined) operator.avatar = avatar;
    if (status !== undefined) operator.status = status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';
    if (password) {
      if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });
      operator.password = password;
    }
    await operator.save();
    res.json({ message: 'Operator updated.', operator: operator.toPublic() });
  })
);

/** DELETE /api/operators/:id - delete unused accounts, deactivate ones with history. */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const operator = await User.findOne({ _id: req.params.id, role: 'OPERATOR' });
    if (!operator) return res.status(404).json({ message: 'Operator not found.' });

    const hasRequests = await CollectionRequest.exists({ assignedOperator: operator._id });
    if (hasRequests) {
      operator.status = 'INACTIVE';
      await operator.save();
      return res.json({
        message: 'This operator has collection records, so the account was deactivated instead of deleted.',
        deactivated: true,
      });
    }
    await operator.deleteOne();
    res.json({ message: 'Operator account deleted.', deactivated: false });
  })
);

module.exports = router;
