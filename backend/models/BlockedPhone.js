const mongoose = require('mongoose');

const blockedPhoneSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['config', 'phone'],
      default: 'phone',
    },
    enabled: {
      type: Boolean,
      default: false,
    },
    phone: {
      type: String,
      trim: true,
      index: true,
      sparse: true,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
    },
  },
  { timestamps: true, versionKey: false }
);

// Ensure only one config document exists.
blockedPhoneSchema.index({ type: 1 }, { unique: true, partialFilterExpression: { type: 'config' } });

blockedPhoneSchema.statics.getConfig = async function () {
  let doc = await this.findOne({ type: 'config' });
  if (!doc) {
    doc = await this.create({ type: 'config', enabled: false });
  }
  return { enabled: doc.enabled };
};

blockedPhoneSchema.statics.setEnabled = async function (enabled) {
  let doc = await this.findOne({ type: 'config' });
  if (!doc) {
    doc = await this.create({ type: 'config', enabled: false });
  }
  doc.enabled = Boolean(enabled);
  await doc.save();
  return doc.enabled;
};

blockedPhoneSchema.statics.getBlockedPhones = async function () {
  const docs = await this.find(
    { type: 'phone' },
    { phone: 1, reason: 1, _id: 0 }
  ).sort({ createdAt: -1 });
  return docs.map((doc) => doc.phone);
};

blockedPhoneSchema.statics.addBlockedPhone = async function ({ phone, reason }) {
  const normalized = String(phone).trim();
  if (!normalized) {
    const error = new Error('Phone number is required.');
    error.statusCode = 400;
    throw error;
  }
  const existing = await this.findOne({ type: 'phone', phone: normalized });
  if (existing) {
    const error = new Error(
      'This mobile number is already in the blocklist.'
    );
    error.statusCode = 409;
    throw error;
  }
  const doc = await this.create({ type: 'phone', phone: normalized, reason });
  return doc.phone;
};

blockedPhoneSchema.statics.removeBlockedPhone = async function (phone) {
  const normalized = String(phone).trim();
  const doc = await this.findOneAndDelete({ type: 'phone', phone: normalized });
  if (!doc) {
    const error = new Error('Mobile number not found in blocklist.');
    error.statusCode = 404;
    throw error;
  }
  return normalized;
};

const BlockedPhone = mongoose.model('BlockedPhone', blockedPhoneSchema);

module.exports = BlockedPhone;
