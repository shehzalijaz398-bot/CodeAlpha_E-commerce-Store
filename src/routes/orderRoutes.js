const express = require('express');
const { body } = require('express-validator');
const {
  createOrder,
  getMyOrders,
  validatePromo,
  getOrderById,
  cancelOrder,
} = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const createOrderValidation = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Order must contain at least one item'),
  body('shippingAddress.fullName')
    .trim()
    .notEmpty()
    .withMessage('Full name is required'),
  body('shippingAddress.email')
    .trim()
    .isEmail()
    .withMessage('Valid email address is required'),
  body('shippingAddress.phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .isLength({ min: 7, max: 20 })
    .withMessage('Please provide a valid phone number'),
  body('shippingAddress.address')
    .trim()
    .notEmpty()
    .withMessage('Shipping address is required'),
  body('shippingAddress.city')
    .trim()
    .notEmpty()
    .withMessage('City is required'),
];

router.post('/validate-promo', validatePromo);
router.post('/', protect, createOrderValidation, createOrder);
router.get('/my-orders', protect, getMyOrders);
router.get('/:orderId', protect, getOrderById);
router.patch('/:orderId/cancel', protect, cancelOrder);

module.exports = router;
