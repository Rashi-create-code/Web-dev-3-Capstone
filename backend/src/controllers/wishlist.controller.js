const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const populated = (userId) =>
  Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    match: { isActive: true },
    populate: { path: 'category', select: 'name slug' }
  });

const getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await populated(req.user._id);
  if (!wishlist) {
    await Wishlist.create({ user: req.user._id, products: [] });
    wishlist = await populated(req.user._id);
  }
  return sendSuccess(res, {
    message: 'Wishlist fetched successfully',
    data: { products: wishlist.products.filter(Boolean) }
  });
});

const addToWishlist = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.body.productId, isActive: true });
  if (!product) throw new AppError('Product not found', 404);

  // $addToSet keeps the operation idempotent (no duplicates)
  await Wishlist.updateOne(
    { user: req.user._id },
    { $addToSet: { products: product._id } },
    { upsert: true }
  );
  const wishlist = await populated(req.user._id);
  return sendSuccess(res, {
    message: 'Added to wishlist',
    data: { products: wishlist.products.filter(Boolean) }
  });
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: req.params.productId } });
  const wishlist = await populated(req.user._id);
  return sendSuccess(res, {
    message: 'Removed from wishlist',
    data: { products: wishlist ? wishlist.products.filter(Boolean) : [] }
  });
});

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
