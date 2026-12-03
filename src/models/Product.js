const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema(
  {
    colorName: {
      type: String,
      required: [true, 'Variant color name is required'],
      trim: true,
    },
    colorCode: {
      type: String,
      required: [true, 'Variant color hex code is required'],
      trim: true,
    },
    images: {
      type: [String],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Each variant must have at least one image',
      },
    },
    availableSizes: {
      type: [String],
      default: ['S', 'M', 'L', 'XL'],
    },
    stock: {
      type: Number,
      required: true,
      min: [0, 'Variant stock cannot be negative'],
      default: 0,
    },
    price: {
      type: Number,
      min: 0,
      default: null,
    },
  },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userName: {
      type: String,
      required: true,
      trim: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: [600, 'Review comment cannot exceed 600 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema({
  productCode: {
    type: String,
    trim: true,
    index: true,
    default: null,
  },
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [140, 'Product name cannot exceed 140 characters'],
  },
  description: {
    type: String,
    required: [true, 'Product description is required'],
    trim: true,
    maxlength: [2500, 'Description cannot exceed 2500 characters'],
  },
  category: {
    type: String,
    required: [true, 'Product category is required'],
    trim: true,
    index: true,
  },
  gender: {
    type: String,
    enum: ['Men', 'Women', 'Unisex'],
    default: 'Unisex',
    index: true,
  },
  basePrice: {
    type: Number,
    required: [true, 'Base price is required'],
    min: [0, 'Price cannot be negative'],
  },
  discountPrice: {
    type: Number,
    min: [0, 'Discount price cannot be negative'],
    default: null,
  },
  variants: {
    type: [variantSchema],
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length > 0,
      message: 'Product must have at least one color variant',
    },
  },
  featured: {
    type: Boolean,
    default: false,
  },
  newArrival: {
    type: Boolean,
    default: false,
  },
  bestseller: {
    type: Boolean,
    default: false,
  },
  salesCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0,
  },
  reviewCount: {
    type: Number,
    min: 0,
    default: 0,
  },
  material: {
    type: String,
    trim: true,
    default: 'Heavyweight Winter Blend',
  },
  care: {
    type: String,
    trim: true,
    default: 'Dry clean or gentle cold wash. Do not tumble dry.',
  },
  fit: {
    type: String,
    trim: true,
    default: 'Tailored Regular Fit',
  },
  warmthRating: {
    type: String,
    trim: true,
    default: 'Sub-Zero Thermal (-10°C)',
  },
  reviews: {
    type: [reviewSchema],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

productSchema.index({ name: 'text', description: 'text', category: 'text', material: 'text' });

module.exports = mongoose.model('Product', productSchema);
