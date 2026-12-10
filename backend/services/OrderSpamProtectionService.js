const OrderSpamProtection = require('../models/OrderSpamProtection');
const Order = require('../models/OrderModel');

/**
 * Returns the active spam-protection configuration (singleton).
 */
const getSettings = async () => {
  try {
    return await OrderSpamProtection.getSettings();
  } catch (error) {
    throw new Error('Failed to fetch order spam protection settings.');
  }
};

/**
 * Updates the spam-protection configuration.
 */
const updateSettings = async (updates) => {
  try {
    return await OrderSpamProtection.updateSettings(updates);
  } catch (error) {
    throw new Error('Failed to update order spam protection settings.');
  }
};

/**
 * Determines whether a new order should be allowed based on phone/IP cooldown
 * rules. Returns { allowed: boolean, reason?: string }.
 *
 * Rules (when enabled):
 *   - Count orders placed within the cooldown window for the given phone.
 *   - Count orders placed within the cooldown window for the given IP.
 *   - Block if either count reaches its configured maximum.
 */
const checkSpamProtection = async ({ phone, ip } = {}) => {
  try {
    const settings = await OrderSpamProtection.getSettings();

    if (!settings.enabled) {
      return { allowed: true };
    }

    const now = new Date();
    const windowStart = new Date(
      now.getTime() - (settings.cooldownDuration || 60) * 60 * 1000
    );

    const baseFilter = {
      createdAt: { $gte: windowStart, $lte: now },
    };

    // Phone-based block
    if (settings.phoneEnabled && phone) {
      const phoneCount = await Order.countDocuments({
        ...baseFilter,
        'shippingInfo.mobileNo': phone,
      });

      if (
        settings.maxOrdersPerPhone !== undefined &&
        phoneCount >= settings.maxOrdersPerPhone
      ) {
        return {
          allowed: false,
          reason: `Too many orders from this phone number. Please try again after ${settings.cooldownDuration} minutes.`,
        };
      }
    }

    // IP-based block
    if (settings.ipEnabled && ip) {
      const ipCount = await Order.countDocuments({
        ...baseFilter,
        ipAddress: ip,
      });

      if (
        settings.maxOrdersPerIp !== undefined &&
        ipCount >= settings.maxOrdersPerIp
      ) {
        return {
          allowed: false,
          reason: `Too many orders from this IP address. Please try again after ${settings.cooldownDuration} minutes.`,
        };
      }
    }

    return { allowed: true };
  } catch (error) {
    throw new Error('Failed to check order spam protection: ' + error.message);
  }
};

module.exports = {
  getSettings,
  updateSettings,
  checkSpamProtection,
};
