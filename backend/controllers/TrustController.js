const trustService = require('../services/trustService');

// Controller for creating a trust badge
const createTrustBadge = async (req, res) => {
  try {
    const { title, description, icon, sortOrder } = req.body;

    if (!title?.trim() || !description?.trim() || !icon) {
      return res.status(400).json({
        success: false,
        message: 'Title, description and icon are required',
      });
    }

    const newTrustBadge = await trustService.createTrustBadge({
      title: title.trim(),
      description: description.trim(),
      icon,
      sortOrder,
    });

    res.status(201).json({
      success: true,
      message: 'Trust badge created successfully',
      data: newTrustBadge,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Controller for getting all trust badges
const getAllTrustBadges = async (req, res) => {
  try {
    const trustBadges = await trustService.getAllTrustBadges();

    res.status(200).json({
      success: true,
      message: 'Trust badges retrieved successfully',
      data: trustBadges,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Controller for getting a trust badge by ID
const getTrustBadgeById = async (req, res) => {
  try {
    const { id } = req.params;
    const trustBadge = await trustService.getTrustBadgeById(id);

    res.status(200).json({
      success: true,
      message: 'Trust badge retrieved successfully',
      data: trustBadge,
    });
  } catch (error) {
    if (error.message === 'Trust badge not found') {
      res.status(404).json({ success: false, message: error.message });
    } else {
      res.status(400).json({ success: false, message: error.message });
    }
  }
};

// Controller for updating a trust badge
const updateTrustBadge = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, icon, sortOrder } = req.body;

    const updatedTrustBadge = await trustService.updateTrustBadge(id, {
      title: title?.trim(),
      description: description?.trim(),
      icon,
      sortOrder,
    });

    res.status(200).json({
      success: true,
      message: 'Trust badge updated successfully',
      data: updatedTrustBadge,
    });
  } catch (error) {
    if (
      error.message === 'Trust badge not found' ||
      error.message === 'No data provided for update'
    ) {
      res.status(400).json({ success: false, message: error.message });
    } else {
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

// Controller for deleting a trust badge
const deleteTrustBadge = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await trustService.deleteTrustBadge(id);

    res.status(200).json({
      success: true,
      message: 'Trust badge deleted successfully',
      data: result,
    });
  } catch (error) {
    if (error.message === 'Trust badge not found') {
      res.status(404).json({ success: false, message: error.message });
    } else {
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = {
  createTrustBadge,
  getAllTrustBadges,
  getTrustBadgeById,
  updateTrustBadge,
  deleteTrustBadge,
};
