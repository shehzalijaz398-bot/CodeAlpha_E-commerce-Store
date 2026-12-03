const express = require('express');
const {
  getProducts,
  searchProducts,
  getProductById,
  addProductReview,
} = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getProducts);
router.get('/search', searchProducts);
router.get('/:id', getProductById);
router.post('/:id/reviews', protect, addProductReview);

module.exports = router;
