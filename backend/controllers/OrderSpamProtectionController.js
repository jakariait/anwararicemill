const OrderSpamProtectionService = require('../services/OrderSpamProtectionService');

// Fetch the current spam-protection configuration (public read).
const getSettings = async (req, res) => {
  try {
    const settings = await OrderSpamProtectionService.getSettings();
    res.status(200).json({
      success: true,
      message: 'Order spam protection settings retrieved successfully.',
      data: settings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Something went wrong while fetching order spam protection settings.',
    });
  }
};

// Update the spam-protection configuration (admin only).
const updateSettings = async (req, res) => {
  try {
    const {
      enabled,
      phoneEnabled,
      ipEnabled,
      cooldownDuration,
      maxOrdersPerPhone,
      maxOrdersPerIp,
    } = req.body;

    // Validate numeric fields when provided.
    if (cooldownDuration !== undefined) {
      const n = Number(cooldownDuration);
      if (!Number.isFinite(n) || n < 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid cooldownDuration. It must be a non-negative number (minutes).',
        });
      }
    }
    if (maxOrdersPerPhone !== undefined) {
      const n = Number(maxOrdersPerPhone);
      if (!Number.isFinite(n) || n < 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid maxOrdersPerPhone. It must be a non-negative number.',
        });
      }
    }
    if (maxOrdersPerIp !== undefined) {
      const n = Number(maxOrdersPerIp);
      if (!Number.isFinite(n) || n < 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid maxOrdersPerIp. It must be a non-negative number.',
        });
      }
    }

    const updates = {};
    if (enabled !== undefined) updates.enabled = Boolean(enabled);
    if (phoneEnabled !== undefined) updates.phoneEnabled = Boolean(phoneEnabled);
    if (ipEnabled !== undefined) updates.ipEnabled = Boolean(ipEnabled);
    if (cooldownDuration !== undefined) updates.cooldownDuration = Number(cooldownDuration);
    if (maxOrdersPerPhone !== undefined) updates.maxOrdersPerPhone = Number(maxOrdersPerPhone);
    if (maxOrdersPerIp !== undefined) updates.maxOrdersPerIp = Number(maxOrdersPerIp);

    const result = await OrderSpamProtectionService.updateSettings(updates);

    res.status(200).json({
      success: true,
      message: 'Order spam protection settings updated successfully.',
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Something went wrong while updating order spam protection settings.',
    });
  }
};

module.exports = {
  getSettings,
  updateSettings,
};
