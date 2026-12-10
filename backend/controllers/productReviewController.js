const productReviewService = require('../services/productReviewService');

const submitReview = async (req, res) => {
  try {
    const { productId, rating, comment } = req.body;
    if (!productId || rating === undefined || !comment) {
      return res.status(400).json({ message: 'productId, rating and comment are required' });
    }
    const r = Number(rating);
    if (!Number.isFinite(r) || r < 1 || r > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }
    const review = await productReviewService.createReview({
      product: productId,
      user: req.user._id,
      userName: req.user.fullName,
      rating: r,
      comment,
      isApproved: false,
    });
    return res.status(201).json({ message: 'Review submitted for approval', data: review });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getReviews = async (req, res) => {
  try {
    const reviews = await productReviewService.getApprovedReviews(req.params.productId);
    return res.status(200).json({ data: reviews });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getAllReviewsAdmin = async (req, res) => {
  try {
    const reviews = await productReviewService.getAllReviews();
    return res.status(200).json({ data: reviews });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const approveReview = async (req, res) => {
  try {
    const review = await productReviewService.approveReview(req.params.id, true);
    return res.status(200).json({ message: 'Approved', data: review });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const deleteReview = async (req, res) => {
  try {
    await productReviewService.deleteReview(req.params.id);
    return res.status(200).json({ message: 'Deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getMyReviews = async (req, res) => {
  try {
    const reviews = await productReviewService.getUserReviews(req.user._id);
    return res.status(200).json({ data: reviews });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = { submitReview, getReviews, getAllReviewsAdmin, approveReview, deleteReview, getMyReviews };
