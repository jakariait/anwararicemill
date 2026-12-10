const BlockedPhone = require('../models/BlockedPhone');

// Get blocklist config (enabled state) and list of blocked phones.
const getConfig = async (req, res) => {
  try {
    const { enabled } = await BlockedPhone.getConfig();
    const phones = await BlockedPhone.getBlockedPhones();
    res.status(200).json({
      success: true,
      message: 'Mobile blocklist config retrieved successfully.',
      data: { enabled, phones },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve mobile blocklist config.',
    });
  }
};

// Toggle the mobile blocklist feature on/off.
const toggleEnabled = async (req, res) => {
  try {
    const { enabled } = req.body;
    const isEnabled = await BlockedPhone.setEnabled(enabled);
    res.status(200).json({
      success: true,
      message: `Mobile blocklist ${isEnabled ? 'enabled' : 'disabled'} successfully.`,
      data: { enabled: isEnabled },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update mobile blocklist status.',
    });
  }
};

// Add a mobile number to the blocklist.
const addBlockedPhone = async (req, res) => {
  try {
    const { phone, reason } = req.body;
    await BlockedPhone.addBlockedPhone({ phone, reason });
    res.status(201).json({
      success: true,
      message: 'Mobile number added to blocklist successfully.',
    });
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({
      success: false,
      message: error.message || 'Failed to add mobile number to blocklist.',
    });
  }
};

// Remove a mobile number from the blocklist.
const removeBlockedPhone = async (req, res) => {
  try {
    const { phone } = req.params;
    await BlockedPhone.removeBlockedPhone(phone);
    res.status(200).json({
      success: true,
      message: 'Mobile number removed from blocklist successfully.',
    });
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({
      success: false,
      message: error.message || 'Failed to remove mobile number from blocklist.',
    });
  }
};

module.exports = {
  getConfig,
  toggleEnabled,
  addBlockedPhone,
  removeBlockedPhone,
};
