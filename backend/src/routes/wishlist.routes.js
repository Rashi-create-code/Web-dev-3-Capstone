const express = require('express');
const controller = require('../controllers/wishlist.controller');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { addWishlistSchema } = require('../validators/wishlist.validator');
const { objectIdParamSchema } = require('../validators/params.validator');

const router = express.Router();

// Wishlist is customer-only
router.use(authenticate, authorize('customer'));

router.get('/', controller.getWishlist);
router.post('/', validate(addWishlistSchema, 'body'), controller.addToWishlist);
router.delete(
  '/:productId',
  validate(objectIdParamSchema('productId'), 'params'),
  controller.removeFromWishlist
);

module.exports = router;
