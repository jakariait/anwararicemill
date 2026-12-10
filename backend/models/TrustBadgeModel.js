const mongoose = require('mongoose');

const TRUST_ICONS = [
  'factory',
  'flask',
  'truck',
  'boxes',
  'package',
  'shield',
  'badge',
  'leaf',
  'scale',
];

const DataSchema = mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    icon: { type: String, required: true, enum: TRUST_ICONS },
    sortOrder: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const TrustBadgeModel = mongoose.model('TrustBadge', DataSchema);

module.exports = TrustBadgeModel;
module.exports.TRUST_ICONS = TRUST_ICONS;
