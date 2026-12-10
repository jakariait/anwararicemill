const mongoose = require('mongoose');

const dataSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userName: { type: String, trim: true, default: '' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, required: true },
    isApproved: { type: Boolean, default: false, index: true },
  },
  { timestamps: true, versionKey: false }
);

dataSchema.index({ product: 1, isApproved: 1, createdAt: -1 });

module.exports = mongoose.model('ProductReview', dataSchema);
