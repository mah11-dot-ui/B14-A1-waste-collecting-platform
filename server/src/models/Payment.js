const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'CollectionRequest', required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    transactionId: { type: String, required: true, unique: true },
    amount: { type: Number, required: true, min: 0 },
    provider: { type: String, enum: ['DEMO', 'STRIPE', 'SSLCOMMERZ'], default: 'DEMO' },
    method: { type: String, default: 'Card' },
    status: { type: String, enum: ['PENDING', 'PAID', 'FAILED', 'CANCELLED'], default: 'PENDING', index: true },
    sessionToken: { type: String, required: true, select: false },
    gatewayUrl: { type: String },
    verifiedAt: { type: Date },
    paidAt: { type: Date },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

paymentSchema.index({ request: 1, status: 1 });
// At the database level: a collection request can never have two successful payments.
paymentSchema.index({ request: 1 }, { unique: true, partialFilterExpression: { status: 'PAID' } });

module.exports = mongoose.model('Payment', paymentSchema);
