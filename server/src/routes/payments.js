const crypto = require('crypto');
const express = require('express');
const Payment = require('../models/Payment');
const CollectionRequest = require('../models/CollectionRequest');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler, assertObjectId, notify, parsePagination, paginated } = require('../utils/helpers');

const router = express.Router();

const PAYMENT_SECRET = process.env.PAYMENT_SECRET || 'eco-collect-demo-gateway-secret';

/**
 * Demo gateway signature. In production this is replaced by the gateway's
 * own session id + server-to-server verification (SSLCommerz / Stripe).
 */
function signPayment({ transactionId, amount, requestId }) {
  return crypto.createHmac('sha256', PAYMENT_SECRET).update(`${transactionId}|${amount}|${requestId}`).digest('hex');
}

const publicPayment = (p) => ({
  id: p._id,
  request: p.request,
  customer: p.customer,
  transactionId: p.transactionId,
  amount: p.amount,
  provider: p.provider,
  method: p.method,
  status: p.status,
  paidAt: p.paidAt,
  verifiedAt: p.verifiedAt,
  createdAt: p.createdAt,
});

/**
 * POST /api/payments/checkout/:requestId
 * Creates a payment session on the server for an AWAITING_PAYMENT request.
 */
router.post(
  '/checkout/:requestId',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.requestId, 'request');
    const request = await CollectionRequest.findById(req.params.requestId);
    if (!request) return res.status(404).json({ message: 'Collection request not found.' });
    if (request.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only pay for your own requests.' });
    }
    if (request.status !== 'AWAITING_PAYMENT') {
      return res.status(400).json({ message: 'This request is not awaiting payment.' });
    }

    // A request can never have more than one successful payment.
    const alreadyPaid = await Payment.exists({ request: request._id, status: 'PAID' });
    if (alreadyPaid || request.paymentStatus === 'PAID') {
      return res.status(400).json({ message: 'This request has already been paid.' });
    }

    // Retire stale pending sessions so only one is active at a time.
    await Payment.updateMany({ request: request._id, status: 'PENDING' }, { status: 'CANCELLED' });

    const transactionId = `TXN-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const amount = request.finalFee || 0;
    const payment = await Payment.create({
      request: request._id,
      customer: req.user._id,
      transactionId,
      amount,
      provider: 'DEMO',
      sessionToken: signPayment({ transactionId, amount, requestId: request._id.toString() }),
    });

    request.paymentStatus = 'PENDING';
    await request.save();

    res.status(201).json({
      message: 'Payment session created.',
      payment: publicPayment(payment),
      checkoutUrl: `/payment/checkout/${payment.transactionId}`,
    });
  })
);

/**
 * GET /api/payments/session/:transactionId
 * Limited data used by the checkout page.
 */
router.get(
  '/session/:transactionId',
  asyncHandler(async (req, res) => {
    const payment = await Payment.findOne({ transactionId: req.params.transactionId })
      .populate('request', 'requestNumber finalFee status')
      .populate('customer', 'name email');
    if (!payment) return res.status(404).json({ message: 'Payment session not found.' });
    res.json({
      payment: {
        transactionId: payment.transactionId,
        amount: payment.amount,
        status: payment.status,
        method: payment.method,
        createdAt: payment.createdAt,
      },
      request: payment.request,
      customer: payment.customer ? { name: payment.customer.name } : null,
    });
  })
);

/**
 * POST /api/payments/verify/:transactionId
 * Server-side verification of the gateway response. The client can never
 * mark a payment paid by itself - the signature is checked here.
 * body: { action: 'pay' | 'cancel' | 'fail', method?: string }
 */
router.post(
  '/verify/:transactionId',
  asyncHandler(async (req, res) => {
    const { action = 'pay', method } = req.body || {};
    const payment = await Payment.findOne({ transactionId: req.params.transactionId }).select('+sessionToken');
    if (!payment) return res.status(404).json({ message: 'Payment session not found.' });

    if (payment.status === 'PAID') {
      return res.json({ message: 'This payment has already been processed.', status: 'PAID' });
    }
    if (!['PENDING'].includes(payment.status)) {
      return res.status(400).json({ message: `This payment session is ${payment.status.toLowerCase()} and cannot be processed.` });
    }

    // Verify the gateway signature exactly like a real callback check.
    const expected = signPayment({
      transactionId: payment.transactionId,
      amount: payment.amount,
      requestId: payment.request.toString(),
    });
    if (expected !== payment.sessionToken) {
      return res.status(400).json({ message: 'Payment verification failed: invalid signature.' });
    }

    if (action === 'cancel') {
      payment.status = 'CANCELLED';
      await payment.save();
      await CollectionRequest.updateOne({ _id: payment.request, paymentStatus: 'PENDING' }, { paymentStatus: 'UNPAID' });
      return res.json({ message: 'Payment cancelled. You can retry anytime.', status: 'CANCELLED' });
    }

    if (action === 'fail') {
      payment.status = 'FAILED';
      await payment.save();
      await CollectionRequest.updateOne({ _id: payment.request, paymentStatus: 'PENDING' }, { paymentStatus: 'FAILED' });
      return res.json({ message: 'Payment failed. You can retry anytime.', status: 'FAILED' });
    }

    // Atomic transition so the same transaction can never be processed twice.
    const paid = await Payment.findOneAndUpdate(
      { _id: payment._id, status: 'PENDING' },
      { status: 'PAID', paidAt: new Date(), verifiedAt: new Date(), method: method || payment.method },
      { new: true }
    );
    if (!paid) return res.json({ message: 'This payment has already been processed.', status: 'PAID' });

    const request = await CollectionRequest.findById(paid.request);
    if (!request) return res.status(404).json({ message: 'Collection request not found.' });

    if (request.paymentStatus === 'PAID') {
      return res.json({ message: 'This request is already paid.', status: 'PAID' });
    }

    request.paymentStatus = 'PAID';
    if (request.status === 'AWAITING_PAYMENT') request.status = 'PAID';
    request.paidAt = new Date();
    await request.save();

    // Any other pending session for this request is now void.
    await Payment.updateMany(
      { request: request._id, _id: { $ne: paid._id }, status: 'PENDING' },
      { status: 'CANCELLED' }
    );

    await notify(request.customer, {
      title: 'Payment successful',
      message: `Payment of ৳${paid.amount} for request ${request.requestNumber} was confirmed.`,
      type: 'PAYMENT',
      link: `/dashboard/requests/${request._id}`,
    });
    if (request.assignedOperator) {
      await notify(request.assignedOperator, {
        title: 'Payment received',
        message: `Request ${request.requestNumber} was paid. You can now record recycling.`,
        type: 'PAYMENT',
        link: `/operator/requests/${request._id}`,
      });
    }

    res.json({ message: 'Payment verified and confirmed.', status: 'PAID', payment: publicPayment(paid) });
  })
);

/** GET /api/payments - role-scoped payment history. */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query, 10);
    const filter = {};
    if (req.user.role === 'CUSTOMER') filter.customer = req.user._id;
    if (req.user.role === 'OPERATOR') {
      const assigned = await CollectionRequest.find({ assignedOperator: req.user._id }).select('_id');
      filter.request = { $in: assigned.map((r) => r._id) };
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) filter.transactionId = { $regex: req.query.search, $options: 'i' };

    const [total, items] = await Promise.all([
      Payment.countDocuments(filter),
      Payment.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('request', 'requestNumber status finalFee')
        .populate('customer', 'name email'),
    ]);

    res.json(paginated(items.map(publicPayment), total, page, limit));
  })
);

/** GET /api/payments/:id - single payment details. */
router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id, 'payment');
    const payment = await Payment.findById(req.params.id)
      .populate('request', 'requestNumber status finalFee customer assignedOperator')
      .populate('customer', 'name email');
    if (!payment) return res.status(404).json({ message: 'Payment not found.' });

    const allowed =
      req.user.role === 'ADMIN' ||
      payment.customer._id.toString() === req.user._id.toString() ||
      (payment.request.assignedOperator && payment.request.assignedOperator.toString() === req.user._id.toString());
    if (!allowed) return res.status(403).json({ message: 'You do not have access to this payment.' });

    res.json({ payment: publicPayment(payment) });
  })
);

module.exports = router;
