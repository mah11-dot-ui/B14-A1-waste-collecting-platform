const mongoose = require('mongoose');

/**
 * Uploaded images are stored in MongoDB (not on the local disk) so they keep
 * working on serverless hosts where the filesystem is read-only or ephemeral.
 */
const uploadSchema = new mongoose.Schema(
  {
    filename: { type: String, default: '' },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Upload', uploadSchema);
