const Joi = require('joi');
const { objectIdPattern } = require('./params.validator');

const addWishlistSchema = Joi.object({
  productId: Joi.string().pattern(objectIdPattern).message('Invalid product ID').required()
});

module.exports = { addWishlistSchema };
