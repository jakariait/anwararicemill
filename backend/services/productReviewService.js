const ProductReviewModel = require('../models/ProductReviewModel');

const createReview = async (data) => ProductReviewModel.create(data);

const getApprovedReviews = async (productId) =>
  ProductReviewModel.find({ product: productId, isApproved: true })
    .sort({ createdAt: -1 })
    .populate('user', 'fullName');

const getAllReviews = async (filters = {}) =>
  ProductReviewModel.find(filters).sort({ createdAt: -1 }).populate('user', 'fullName').populate('product', 'name slug');

const approveReview = async (id, isApproved) =>
  ProductReviewModel.findByIdAndUpdate(id, { isApproved }, { new: true });

const deleteReview = async (id) => ProductReviewModel.findByIdAndDelete(id);

const getUserReviews = async (userId) =>
  ProductReviewModel.find({ user: userId }).sort({ createdAt: -1 }).populate('product', 'name slug thumbnailImage');

module.exports = {
  createReview,
  getApprovedReviews,
  getAllReviews,
  approveReview,
  deleteReview,
  getUserReviews,
};
