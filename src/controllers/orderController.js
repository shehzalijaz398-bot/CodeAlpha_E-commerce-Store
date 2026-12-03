const crypto = require('crypto');
const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { calculateOrderTotals } = require('../utils/promoCodes');

const generateOrderId = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
};

/**
 * @desc    Place a new order (Cash on Delivery) with variant-level stock & price validation
 * @route   POST /api/orders
 * @access  Private
 */
const createOrder = async (req, res, next) => {
  const decrementedVariants = [];

  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
        errors: errors.array(),
      });
    }

    const { items, shippingAddress, promoCode } = req.body;

    // Aggregate quantities per productId + colorName so variant stock checks are exact
    const mergedByVariant = new Map();
    const orderLines = [];

    for (const item of items) {
      if (!item.productId || !mongoose.Types.ObjectId.isValid(item.productId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid product ID in order items.',
        });
      }

      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({
          success: false,
          message: 'Item quantity must be a positive integer.',
        });
      }

      const selectedColor = item.selectedColor ? String(item.selectedColor).trim() : '';
      const selectedSize = item.selectedSize ? String(item.selectedSize).trim() : '';
      const variantKey = `${item.productId}::${selectedColor.toLowerCase()}`;

      mergedByVariant.set(variantKey, {
        productId: String(item.productId),
        colorName: selectedColor,
        totalQty: (mergedByVariant.get(variantKey)?.totalQty || 0) + qty,
      });

      orderLines.push({
        productId: String(item.productId),
        quantity: qty,
        selectedColor,
        selectedSize,
      });
    }

    const productIds = [...new Set(orderLines.map((l) => l.productId))];
    const dbProducts = await Product.find({ _id: { $in: productIds } });

    if (dbProducts.length !== productIds.length) {
      return res.status(404).json({
        success: false,
        message: 'One or more products in your bag are no longer available.',
      });
    }

    const productMap = new Map(dbProducts.map((p) => [String(p._id), p]));

    // Validate each variant & size exists and has sufficient stock
    for (const entry of mergedByVariant.values()) {
      const product = productMap.get(entry.productId);
      const variant = entry.colorName
        ? product.variants.find(
            (v) => v.colorName.toLowerCase() === entry.colorName.toLowerCase()
          )
        : product.variants[0];

      if (!variant) {
        return res.status(400).json({
          success: false,
          message: `Selected color "${entry.colorName}" is not available for "${product.name}".`,
        });
      }

      if (variant.stock < entry.totalQty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${product.name}" (${variant.colorName}). Available: ${variant.stock}.`,
        });
      }

      entry.resolvedColor = variant.colorName;
    }

    const orderItems = [];
    let subtotal = 0;

    for (const line of orderLines) {
      const product = productMap.get(line.productId);
      const variant = line.selectedColor
        ? product.variants.find(
            (v) => v.colorName.toLowerCase() === line.selectedColor.toLowerCase()
          )
        : product.variants[0];

      const resolvedSize = line.selectedSize || (variant.availableSizes && variant.availableSizes[0]) || 'Standard';
      if (variant.availableSizes && variant.availableSizes.length > 0 && !variant.availableSizes.includes(resolvedSize)) {
        return res.status(400).json({
          success: false,
          message: `Size "${resolvedSize}" is not available for "${product.name}" (${variant.colorName}).`,
        });
      }

      const effectivePrice =
        variant.price && variant.price > 0
          ? variant.price
          : product.discountPrice && product.discountPrice > 0 && product.discountPrice < product.basePrice
            ? product.discountPrice
            : product.basePrice;

      const lineTotal = Number((effectivePrice * line.quantity).toFixed(2));
      subtotal += lineTotal;

      orderItems.push({
        product: product._id,
        name: product.name,
        image: variant.images[0],
        price: effectivePrice,
        quantity: line.quantity,
        selectedSize: resolvedSize,
        selectedColor: variant.colorName,
      });
    }

    const totals = calculateOrderTotals(subtotal, promoCode);
    if (!totals.valid) {
      return res.status(400).json({
        success: false,
        message: totals.message,
      });
    }

    // Atomically decrement variant stock & increment salesCount; rollback all on any failure
    for (const entry of mergedByVariant.values()) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: entry.productId,
          variants: {
            $elemMatch: {
              colorName: entry.resolvedColor,
              stock: { $gte: entry.totalQty },
            },
          },
        },
        {
          $inc: {
            'variants.$.stock': -entry.totalQty,
            salesCount: entry.totalQty,
          },
        },
        { new: true }
      );

      if (!updated) {
        throw Object.assign(
          new Error(`Insufficient stock for "${entry.resolvedColor}" variant during checkout.`),
          { statusCode: 400 }
        );
      }

      decrementedVariants.push({
        productId: entry.productId,
        colorName: entry.resolvedColor,
        quantity: entry.totalQty,
      });
    }

    const order = await Order.create({
      orderId: generateOrderId(),
      user: req.user._id,
      items: orderItems,
      shippingAddress: {
        fullName: shippingAddress.fullName.trim(),
        email: shippingAddress.email.trim().toLowerCase(),
        phone: shippingAddress.phone.trim(),
        address: shippingAddress.address.trim(),
        city: shippingAddress.city.trim(),
      },
      subtotalAmount: totals.subtotalAmount,
      shippingFee: totals.shippingFee,
      discountAmount: totals.discountAmount,
      promoCode: totals.promoCode,
      totalAmount: totals.totalAmount,
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Pending',
      orderStatus: 'Processing',
    });

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order,
    });
  } catch (error) {
    if (decrementedVariants.length > 0) {
      await Promise.allSettled(
        decrementedVariants.map((entry) =>
          Product.updateOne(
            { _id: entry.productId, 'variants.colorName': entry.colorName },
            {
              $inc: {
                'variants.$.stock': entry.quantity,
                salesCount: -entry.quantity,
              },
            }
          )
        )
      );
    }
    next(error);
  }
};

/**
 * @desc    Get orders for the authenticated user
 * @route   GET /api/orders/my-orders
 * @access  Private
 */
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Validate a promo code against cart subtotal
 * @route   POST /api/orders/validate-promo
 * @access  Public
 */
const validatePromo = async (req, res, next) => {
  try {
    const { promoCode, subtotal = 0 } = req.body;
    const result = calculateOrderTotals(Number(subtotal) || 0, promoCode);
    if (!result.valid) {
      return res.status(400).json({
        success: false,
        message: result.message,
      });
    }

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single order for authenticated user
 * @route   GET /api/orders/:orderId
 * @access  Private
 */
const getOrderById = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const query = mongoose.Types.ObjectId.isValid(orderId)
      ? { $or: [{ _id: orderId }, { orderId }], user: req.user._id }
      : { orderId, user: req.user._id };

    const order = await Order.findOne(query);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel a Processing order and atomically restore variant stock
 * @route   PATCH /api/orders/:orderId/cancel
 * @access  Private
 */
const cancelOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const query = mongoose.Types.ObjectId.isValid(orderId)
      ? { $or: [{ _id: orderId }, { orderId }], user: req.user._id }
      : { orderId, user: req.user._id };

    const order = await Order.findOne(query);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (order.orderStatus !== 'Processing') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel order in "${order.orderStatus}" status.`,
      });
    }

    // Atomically mark Cancelled first so duplicate concurrent cancels cannot double-restore stock
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: order._id, orderStatus: 'Processing' },
      { $set: { orderStatus: 'Cancelled' } },
      { new: true }
    );

    if (!updatedOrder) {
      return res.status(400).json({
        success: false,
        message: 'Order has already been updated.',
      });
    }

    await Promise.all(
      updatedOrder.items.map((item) =>
        Product.updateOne(
          { _id: item.product, 'variants.colorName': item.selectedColor },
          {
            $inc: {
              'variants.$.stock': item.quantity,
              salesCount: -item.quantity,
            },
          }
        )
      )
    );

    return res.status(200).json({
      success: true,
      message: `Order #${updatedOrder.orderId} cancelled and inventory restored.`,
      order: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createOrder, getMyOrders, validatePromo, getOrderById, cancelOrder };
