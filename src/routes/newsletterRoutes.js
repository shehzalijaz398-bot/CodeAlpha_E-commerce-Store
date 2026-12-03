const express = require('express');
const { body, validationResult } = require('express-validator');
const Subscriber = require('../models/Subscriber');

const router = express.Router();

router.post(
  '/subscribe',
  [
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email address is required')
      .isEmail()
      .withMessage('Please enter a valid email address'),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: errors.array()[0].msg,
        });
      }

      const email = req.body.email.trim().toLowerCase();
      const existing = await Subscriber.findOne({ email });

      if (existing) {
        return res.status(200).json({
          success: true,
          message: 'You are already subscribed to the WINTERWEAR newsletter.',
        });
      }

      await Subscriber.create({ email });

      return res.status(201).json({
        success: true,
        message: 'Thank you for subscribing to our Winter Collection updates.',
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
