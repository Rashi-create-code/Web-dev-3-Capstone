const Review = require('../models/Review');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// Recalculate the cached rating summary stored on the product
const refreshRating = async (productId) => {
  const [agg] = await Review.aggregate([
    { $match: { product: productId } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);
  await Product.updateOne(
    { _id: productId },
    { ratingAvg: agg ? Math.round(agg.avg * 10) / 10 : 0, ratingCount: agg ? agg.count : 0 }
  );
};

const getReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ product: req.params.productId })
    .populate('user', 'name')
    .sort({ createdAt: -1 })
    .limit(50);
  return sendSuccess(res, { message: 'Reviews fetched successfully', data: { reviews } });
});

// Create or update the logged-in customer's review (one per product)
const upsertReview = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);
  if (!product) throw new AppError('Product not found', 404);

  const review = await Review.findOneAndUpdate(
    { product: product._id, user: req.user._id },
    { rating: req.body.rating, comment: req.body.comment || '' },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  await refreshRating(product._id);
  return sendSuccess(res, { statusCode: 201, message: 'Review saved', data: { review } });
});

const deleteReview = asyncHandler(async (req, res) => {
  const filter = { product: req.params.productId };
  if (req.user.role !== 'admin') filter.user = req.user._id;
  const review = await Review.findOneAndDelete(
    req.user.role === 'admin' && req.query.reviewId ? { _id: req.query.reviewId, ...filter } : filter
  );
  if (!review) throw new AppError('Review not found', 404);
  await refreshRating(review.product);
  return sendSuccess(res, { message: 'Review deleted' });
});

module.exports = { getReviews, upsertReview, deleteReview };
