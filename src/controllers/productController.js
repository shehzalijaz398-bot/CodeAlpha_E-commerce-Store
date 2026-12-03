const mongoose = require('mongoose');
const Product = require('../models/Product');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const buildProductQuery = ({
  category,
  gender,
  size,
  color,
  minPrice,
  maxPrice,
  inStock,
  discounted,
  search,
  featured,
  bestseller,
  newArrival,
}) => {
  const filter = {};

  if (category && category !== 'all') {
    filter.category = { $regex: new RegExp(`^${escapeRegex(category.trim())}$`, 'i') };
  }

  if (gender && gender !== 'all') {
    filter.gender = { $regex: new RegExp(`^${escapeRegex(gender.trim())}$`, 'i') };
  }

  if (size && size !== 'all') {
    filter['variants.availableSizes'] = size.trim();
  }

  if (color && color !== 'all') {
    filter['variants.colorName'] = { $regex: new RegExp(`^${escapeRegex(color.trim())}$`, 'i') };
  }

  if (inStock === 'true') {
    filter['variants.stock'] = { $gt: 0 };
  }

  if (discounted === 'true') {
    filter.discountPrice = { $ne: null, $gt: 0 };
  }

  if (featured === 'true') {
    filter.featured = true;
  }

  if (bestseller === 'true') {
    filter.bestseller = true;
  }

  if (newArrival === 'true') {
    filter.newArrival = true;
  }

  const min = Number(minPrice);
  const max = Number(maxPrice);
  const hasMin = !Number.isNaN(min) && minPrice !== '' && minPrice !== undefined;
  const hasMax = !Number.isNaN(max) && maxPrice !== '' && maxPrice !== undefined;

  if (hasMin || hasMax) {
    const priceRange = {};
    if (hasMin) priceRange.$gte = min;
    if (hasMax) priceRange.$lte = max;
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [
        { discountPrice: { $ne: null, ...priceRange } },
        { discountPrice: null, basePrice: priceRange },
      ],
    });
  }

  if (search && search.trim()) {
    const safeSearch = escapeRegex(search.trim());
    const searchCondition = {
      $or: [
        { name: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
        { category: { $regex: safeSearch, $options: 'i' } },
        { material: { $regex: safeSearch, $options: 'i' } },
      ],
    };
    filter.$and = filter.$and || [];
    filter.$and.push(searchCondition);
  }

  return filter;
};

const getSortOption = (sort) => {
  switch (sort) {
    case 'price_asc':
      return { basePrice: 1 };
    case 'price_desc':
      return { basePrice: -1 };
    case 'name_asc':
      return { name: 1 };
    case 'bestseller':
      return { salesCount: -1, bestseller: -1, createdAt: -1 };
    case 'featured':
      return { featured: -1, createdAt: -1 };
    case 'newest':
    default:
      return { newArrival: -1, createdAt: -1 };
  }
};

/**
 * @desc    Get all products with variant-aware filtering, search, sorting, and live facets
 * @route   GET /api/products
 * @access  Public
 */
const getProducts = async (req, res, next) => {
  try {
    const {
      category,
      gender,
      size,
      color,
      minPrice,
      maxPrice,
      inStock,
      discounted,
      search,
      q,
      sort,
      featured,
      bestseller,
      newArrival,
    } = req.query;

    const filter = buildProductQuery({
      category,
      gender,
      size,
      color,
      minPrice,
      maxPrice,
      inStock,
      discounted,
      search: search || q,
      featured,
      bestseller,
      newArrival,
    });

    const sortOption = getSortOption(sort);

    const [products, allProductsForFacets] = await Promise.all([
      Product.find(filter).sort(sortOption),
      Product.find({}, 'category gender variants'),
    ]);

    const categories = [...new Set(allProductsForFacets.map((p) => p.category))].sort();
    const genders = [...new Set(allProductsForFacets.map((p) => p.gender))].sort();
    const sizes = [
      ...new Set(
        allProductsForFacets.flatMap((p) =>
          (p.variants || []).flatMap((v) => v.availableSizes || [])
        )
      ),
    ];
    const colors = [
      ...new Set(
        allProductsForFacets.flatMap((p) =>
          (p.variants || []).map((v) => v.colorName)
        )
      ),
    ].sort();

    return res.status(200).json({
      success: true,
      count: products.length,
      categories,
      facets: { categories, genders, sizes, colors },
      products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Search products by keyword
 * @route   GET /api/products/search
 * @access  Public
 */
const searchProducts = async (req, res, next) => {
  try {
    const keyword = (req.query.q || req.query.search || '').trim();
    const filter = buildProductQuery({ ...req.query, search: keyword });
    const sortOption = getSortOption(req.query.sort);

    const products = await Product.find(filter).sort(sortOption);

    return res.status(200).json({
      success: true,
      query: keyword,
      count: products.length,
      products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single product by ID along with related products
 * @route   GET /api/products/:id
 * @access  Public
 */
const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID.',
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const relatedProducts = await Product.find({
      category: product.category,
      _id: { $ne: product._id },
    })
      .limit(4)
      .sort({ featured: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      product,
      relatedProducts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add or update an authenticated customer review for a product
 * @route   POST /api/products/:id/reviews
 * @access  Private
 */
const addProductReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be an integer between 1 and 5.' });
    }

    if (comment.length < 5 || comment.length > 600) {
      return res.status(400).json({
        success: false,
        message: 'Review comment must be between 5 and 600 characters.',
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const existingIdx = product.reviews.findIndex(
      (r) => String(r.user) === String(req.user._id)
    );

    if (existingIdx >= 0) {
      product.reviews[existingIdx].rating = rating;
      product.reviews[existingIdx].comment = comment;
      product.reviews[existingIdx].createdAt = new Date();
    } else {
      product.reviews.unshift({
        user: req.user._id,
        userName: req.user.name,
        rating,
        comment,
      });
    }

    const count = product.reviews.length;
    const avg = count > 0
      ? Number((product.reviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1))
      : product.rating;
    product.rating = avg;
    product.reviewCount = count;

    await product.save();

    return res.status(201).json({
      success: true,
      message: existingIdx >= 0 ? 'Your review was updated.' : 'Thank you for your review!',
      rating: product.rating,
      reviewCount: product.reviewCount,
      reviews: product.reviews,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProducts, searchProducts, getProductById, addProductReview };
