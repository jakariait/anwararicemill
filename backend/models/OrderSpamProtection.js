const mongoose = require('mongoose');

const orderSpamProtectionSchema = new mongoose.Schema(
  {
    // Master toggle for the whole feature
    enabled: {
      type: Boolean,
      default: false,
    },

    // Phone-based cooldown
    phoneEnabled: {
      type: Boolean,
      default: false,
    },
    maxOrdersPerPhone: {
      type: Number,
      default: 1,
      min: [0, 'Maximum orders per phone cannot be negative'],
    },

    // IP-based cooldown
    ipEnabled: {
      type: Boolean,
      default: false,
    },
    maxOrdersPerIp: {
      type: Number,
      default: 1,
      min: [0, 'Maximum orders per IP cannot be negative'],
    },

    // Cooldown window in minutes
    cooldownDuration: {
      type: Number,
      default: 60,
      min: [0, 'Cooldown duration cannot be negative'],
    },
  },
  { timestamps: true, versionKey: false }
);

// Keep a single configuration document (singleton pattern).
orderSpamProtectionSchema.statics.getSettings = async function () {
  let doc = await this.findOne();
  if (!doc) {
    doc = await this.create({
      enabled: true,
      phoneEnabled: true,
      ipEnabled: true,
      cooldownDuration: 60,
      maxOrdersPerPhone: 1,
      maxOrdersPerIp: 1,
    });
  }
  return doc;
};

orderSpamProtectionSchema.statics.updateSettings = async function (updates) {
  const doc = await this.getSettings();
  Object.assign(doc, updates);
  await doc.save();
  return doc;
};

const OrderSpamProtection = mongoose.model('OrderSpamProtection', orderSpamProtectionSchema);

module.exports = OrderSpamProtection;
