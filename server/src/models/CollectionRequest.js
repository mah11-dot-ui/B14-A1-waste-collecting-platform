const mongoose = require('mongoose');

const REQUEST_STATUSES = [
  'REQUESTED',
  'APPROVED',
  'REJECTED',
  'SCHEDULED',
  'COLLECTED',
  'AWAITING_PAYMENT',
  'PAID',
  'COMPLETED',
  'CANCELLED',
];

const PAYMENT_STATUSES = ['UNPAID', 'PENDING', 'PAID', 'FAILED'];

const requestCategorySchema = new mongoose.Schema(
  {
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    name: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    estimatedWeight: { type: Number, required: true, min: 0 },
    actualWeight: { type: Number, default: null, min: 0 },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
  },
  { _id: true }
);

const collectionRequestSchema = new mongoose.Schema(
  {
    requestNumber: { type: String, required: true, unique: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    categories: {
      type: [requestCategorySchema],
      validate: [(v) => v.length > 0, 'At least one waste category is required'],
    },
    estimatedTotalWeight: { type: Number, default: 0 },
    actualTotalWeight: { type: Number, default: 0 },
    estimatedFee: { type: Number, default: 0 },
    finalFee: { type: Number, default: null },
    pickupAddress: { type: String, required: true },
    area: { type: mongoose.Schema.Types.ObjectId, ref: 'Area' },
    city: { type: String, default: '' },
    preferredDate: { type: Date, required: true },
    preferredTimeSlot: { type: String, required: true },
    instructions: { type: String, default: '' },

    status: { type: String, enum: REQUEST_STATUSES, default: 'REQUESTED', index: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'UNPAID', index: true },

    assignedOperator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date },
    rejectedAt: { type: Date },
    rejectionReason: { type: String, default: '' },

    scheduledDate: { type: Date },
    scheduledTimeSlot: { type: String, default: '' },
    scheduledAt: { type: Date },

    collectionProof: { type: String, default: '' },
    collectionNotes: { type: String, default: '' },
    collectedAt: { type: Date },

    paidAt: { type: Date },
    completedAt: { type: Date },
    cancelledAt: { type: Date },
    cancelReason: { type: String, default: '' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

collectionRequestSchema.index({ customer: 1, createdAt: -1 });
collectionRequestSchema.index({ assignedOperator: 1, status: 1 });
collectionRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('CollectionRequest', collectionRequestSchema);
module.exports.REQUEST_STATUSES = REQUEST_STATUSES;
module.exports.PAYMENT_STATUSES = PAYMENT_STATUSES;
