const TrustBadgeModel = require('../models/TrustBadgeModel');

// Create a new trust badge
const createTrustBadge = async ({ title, description, icon, sortOrder }) => {
  return await TrustBadgeModel.create({
    title,
    description,
    icon,
    sortOrder: Number(sortOrder) || 0,
  });
};

// Get all trust badges in display order
const getAllTrustBadges = async () => {
  return await TrustBadgeModel.find()
    .select('-createdAt -updatedAt')
    .sort({ sortOrder: 1, createdAt: 1 });
};

// Get a single trust badge by ID
const getTrustBadgeById = async (id) => {
  const trustBadge = await TrustBadgeModel.findById(id);
  if (!trustBadge) {
    throw new Error('Trust badge not found');
  }
  return trustBadge;
};

// Update a trust badge
const updateTrustBadge = async (id, data) => {
  const updateData = {};

  if (data.title) updateData.title = data.title;
  if (data.description) updateData.description = data.description;
  if (data.icon) updateData.icon = data.icon;
  if (data.sortOrder !== undefined && data.sortOrder !== '') {
    updateData.sortOrder = Number(data.sortOrder) || 0;
  }

  if (Object.keys(updateData).length === 0) {
    throw new Error('No data provided for update');
  }

  const updatedTrustBadge = await TrustBadgeModel.findByIdAndUpdate(
    id,
    updateData,
    {
      new: true,
      runValidators: true,
    }
  );

  if (!updatedTrustBadge) {
    throw new Error('Trust badge not found');
  }

  return updatedTrustBadge;
};

// Delete a trust badge
const deleteTrustBadge = async (id) => {
  const deletedTrustBadge = await TrustBadgeModel.findById(id);
  if (!deletedTrustBadge) {
    throw new Error('Trust badge not found');
  }
  await TrustBadgeModel.findByIdAndDelete(id);
  return deletedTrustBadge;
};

module.exports = {
  createTrustBadge,
  getAllTrustBadges,
  getTrustBadgeById,
  updateTrustBadge,
  deleteTrustBadge,
};
