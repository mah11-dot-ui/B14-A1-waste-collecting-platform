const mongoose = require('mongoose');

const recyclingRecordSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'CollectionRequest', required: true },
    category: { type: mongoose.Schema.Types.ObjectId, required: true },
    categoryName: { type: String, required: true },
    collectedWeight: { type: Number, required: true, min: 0 },
    recyclableWeight: { type: Number, required: true, min: 0 },
    nonRecyclableWeight: { type: Number, required: true, min: 0 },
    center: { type: mongoose.Schema.Types.ObjectId, ref: 'RecyclingCenter', default: null },
    notes: { type: String, default: '' },
    status: { type: String, enum: ['PENDING', 'PROCESSED'], default: 'PROCESSED' },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    processedAt: { type: Date },
  },
  { timestamps: true }
);

recyclingRecordSchema.index({ request: 1, category: 1 }, { unique: true });

module.exports = mongoose.model('RecyclingRecord', recyclingRecordSchema);
