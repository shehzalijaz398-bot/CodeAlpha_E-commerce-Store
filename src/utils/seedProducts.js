require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/database');
const Product = require('../models/Product');

const IMG = {
  hero: 'assets/images/winter-hero.jpg',
  puffer: 'assets/images/winter-puffer.jpg',
  pufferBlack: 'assets/images/puffer-black.jpg',
  pufferWhite: 'assets/images/puffer-white.jpg',
  pufferIceBlue: 'assets/images/puffer-ice-blue.jpg',
  pufferBeige: 'assets/images/puffer-beige.jpg',
  hoodie: 'assets/images/winter-hoodie.jpg',
  hoodieIceBlue: 'assets/images/hoodie-ice-blue.jpg',
  hoodieWhite: 'assets/images/hoodie-white.jpg',
  leather: 'assets/images/winter-leather.jpg',
  leatherCharcoal: 'assets/images/leather-charcoal.jpg',
  leatherCamel: 'assets/images/leather-camel.jpg',
  coatNavy: 'assets/images/coat-navy.jpg',
  coatCharcoal: 'assets/images/coat-charcoal.jpg',
  coatCamel: 'assets/images/coat-camel.jpg',
  accessories: 'assets/images/winter-accessories.jpg',
  accessoriesBeige: 'assets/images/accessories-beige.jpg',
  coat1: 'assets/images/coat-navy.jpg',
  coat2: 'assets/images/coat-camel.jpg',
  coat3: 'assets/images/coat-charcoal.jpg',
  coat4: 'assets/images/coat-charcoal.jpg',
  denim1: 'https://images.unsplash.com/photo-1611312449408-fcece27cdbb7?auto=format&fit=crop&w=900&q=80',
  denim2: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?auto=format&fit=crop&w=900&q=80',
  sweat1: 'https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=900&q=80',
  sweater1: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80',
  sweater2: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=900&q=80',
  sweater3: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80',
  thermal1: 'https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=900&q=80',
  scarf1: 'https://images.unsplash.com/photo-1516762689617-e1cffcef479d?auto=format&fit=crop&w=900&q=80',
  gloves1: 'https://images.unsplash.com/photo-1608063615781-e2ef8c73d114?auto=format&fit=crop&w=900&q=80',
  beanie1: 'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&w=900&q=80',
  editorial1: 'assets/images/coat-camel.jpg',
  editorial2: 'https://images.unsplash.com/photo-1604644401890-0bd678c83788?auto=format&fit=crop&w=900&q=80',
};

const FAMILY_COLOR_IMAGES = new Map([
  [
    IMG.puffer,
    {
      Black: IMG.pufferBlack,
      White: IMG.pufferWhite,
      'Ice Blue': IMG.pufferIceBlue,
      Beige: IMG.pufferBeige,
      'Midnight Navy': IMG.puffer,
    },
  ],
  [
    IMG.hoodie,
    {
      Charcoal: IMG.hoodie,
      'Ice Blue': IMG.hoodieIceBlue,
      White: IMG.hoodieWhite,
    },
  ],
  [
    IMG.leather,
    {
      Black: IMG.leather,
      Charcoal: IMG.leatherCharcoal,
      Camel: IMG.leatherCamel,
    },
  ],
  [
    IMG.hero,
    {
      'Midnight Navy': IMG.coatNavy,
      Charcoal: IMG.coatCharcoal,
      Camel: IMG.coatCamel,
    },
  ],
  [
    IMG.accessories,
    {
      'Ice Blue': IMG.accessories,
      Beige: IMG.accessoriesBeige,
    },
  ],
]);

const COLOR_MAP = {
  Black: '#171717',
  White: '#F5F5F5',
  'Ice Blue': '#A7C6D9',
  Beige: '#D6C4A8',
  Charcoal: '#2E343B',
  'Midnight Navy': '#101929',
  Camel: '#B89778',
};

/**
 * Resolves each color variant to its dedicated AI-generated color photograph when available,
 * falling back to the garment family base asset for canvas-assisted tinting.
 */
const makeSameGarmentVariants = (baseImage, colorSpecs, sizes = ['S', 'M', 'L', 'XL']) => {
  const colorMap = FAMILY_COLOR_IMAGES.get(baseImage) || {};
  return colorSpecs.map(([colorName, stock]) => ({
    colorName,
    colorCode: COLOR_MAP[colorName] || '#171717',
    images: [colorMap[colorName] || baseImage],
    availableSizes: sizes,
    stock,
  }));
};

const flagshipProduct = {
  productCode: 'jacket-001',
  name: 'Premium Classic Puffer Jacket',
  description:
    'Signature WINTERWEAR insulated puffer jacket with quilted horizontal baffles, storm hood, matte zipper, and 700-fill recycled down.',
  category: 'Winter Jackets',
  gender: 'Unisex',
  basePrice: 5499,
  discountPrice: null,
  variants: makeSameGarmentVariants(
    IMG.puffer,
    [
      ['Black', 12],
      ['White', 8],
      ['Ice Blue', 10],
      ['Beige', 6],
    ],
    ['S', 'M', 'L', 'XL']
  ),
  featured: true,
  newArrival: true,
  bestseller: true,
  salesCount: 68,
  rating: 4.9,
  reviewCount: 47,
  material: '700-Fill Recycled Down, Matte Ripstop Shell',
  care: 'Gentle cold wash. Tumble dry low with tennis balls.',
  fit: 'Modern Tailored Fit',
  warmthRating: 'Extreme Cold (-15°C)',
};

const CATALOG_SPEC = [
  // Puffer Jackets (3)
  ['Nordic Down Puffer Jacket', 'Puffer Jackets', 'Men', 18500, 14900, IMG.puffer, [['Black', 14], ['White', 9], ['Ice Blue', 11], ['Beige', 7]], ['S', 'M', 'L', 'XL'], true, true, true, 4.9, 42, '700-Fill Recycled Down, Matte Ripstop Shell'],
  ['Svalbard Cropped Puffer', 'Puffer Jackets', 'Women', 16900, 13900, IMG.puffer, [['White', 12], ['Black', 10], ['Ice Blue', 8]], ['XS', 'S', 'M', 'L'], true, true, false, 4.8, 31, '650-Fill Thermal Down, Water-Repellent Nylon'],
  ['Expedition Longline Puffer', 'Puffer Jackets', 'Unisex', 22500, null, IMG.puffer, [['Midnight Navy', 15], ['Black', 11], ['Ice Blue', 9]], ['S', 'M', 'L', 'XL'], false, true, true, 4.9, 19, 'High-Loft Synthetic Down, Storm Hood'],

  // Men's Hoodies (3)
  ['Bergen 480GSM Fleece Hoodie', "Men's Hoodies", 'Men', 6800, 5400, IMG.hoodie, [['Charcoal', 18], ['White', 10], ['Ice Blue', 9]], ['S', 'M', 'L', 'XL', 'XXL'], true, true, true, 4.8, 54, '480 GSM Brushed Organic Cotton Fleece'],
  ['Oslo Heavyweight Zip Hoodie', "Men's Hoodies", 'Men', 7400, null, IMG.hoodie, [['White', 11], ['Charcoal', 15], ['Ice Blue', 8]], ['S', 'M', 'L', 'XL'], false, false, true, 4.7, 23, '450 GSM Loopback Cotton, Two-Way Metal Zip'],
  ['Arctic Thermal-Lined Pullover', "Men's Hoodies", 'Men', 7900, 6500, IMG.hoodie, [['Ice Blue', 12], ['Charcoal', 10], ['White', 7]], ['M', 'L', 'XL'], false, true, false, 4.8, 18, 'Waffle-Thermal Lined Heavy Fleece'],

  // Women's Hoodies (3)
  ['Aurora Cashmere-Touch Hoodie', "Women's Hoodies", 'Women', 7200, 5900, IMG.hoodie, [['White', 14], ['Ice Blue', 11], ['Charcoal', 8]], ['XS', 'S', 'M', 'L'], true, true, true, 4.9, 39, '85% Combed Cotton, 15% Cashmere-Touch Knit'],
  ['Fjord Relaxed Fleece Hoodie', "Women's Hoodies", 'Women', 6400, null, IMG.hoodie, [['Ice Blue', 16], ['White', 12], ['Charcoal', 9]], ['XS', 'S', 'M', 'L'], false, true, false, 4.7, 21, '420 GSM Brushed Organic Fleece'],
  ['Knit-Trim Cropped Winter Hoodie', "Women's Hoodies", 'Women', 6900, 5600, IMG.hoodie, [['Charcoal', 13], ['White', 9], ['Ice Blue', 7]], ['XS', 'S', 'M'], false, false, true, 4.6, 14, 'Heavyweight Cotton Jersey, Ribbed Hem'],

  // Leather Jackets (3)
  ['Alpine Shearling Leather Jacket', 'Leather Jackets', 'Men', 28900, 24500, IMG.leather, [['Black', 10], ['Charcoal', 7], ['Camel', 5]], ['M', 'L', 'XL'], true, false, true, 4.9, 33, 'Full-Grain Lambskin, Plush Shearling Collar'],
  ['Milano Moto Winter Leather Jacket', 'Leather Jackets', 'Women', 26500, null, IMG.leather, [['Black', 9], ['Charcoal', 6]], ['XS', 'S', 'M', 'L'], true, true, false, 4.8, 22, 'Quilted Satin-Lined Calfskin Leather'],
  ['Heritage Aviator Leather Blouson', 'Leather Jackets', 'Men', 31000, 26900, IMG.leather, [['Charcoal', 8], ['Black', 6]], ['S', 'M', 'L', 'XL'], false, true, false, 4.9, 17, 'Distressed Full-Grain Leather, Thermal Fill'],

  // Denim Jackets (3)
  ['Sherpa-Lined Indigo Denim Jacket', 'Denim Jackets', 'Men', 11500, 9400, IMG.denim1, [['Ice Blue', 14]], ['S', 'M', 'L', 'XL'], true, true, false, 4.7, 28, '14oz Selvedge Denim, Sherpa Fleece Lining'],
  ['Nordic Quilted Denim Overshirt', 'Denim Jackets', 'Unisex', 10200, null, IMG.denim2, [['Black', 12]], ['S', 'M', 'L', 'XL'], false, true, false, 4.6, 16, 'Brushed Heavy Denim, Diamond-Quilted Fill'],
  ['Fleece-Collar Cropped Denim Jacket', 'Denim Jackets', 'Women', 10800, 8900, IMG.denim1, [['Ice Blue', 10]], ['XS', 'S', 'M', 'L'], false, false, true, 4.7, 19, '13oz Organic Cotton Denim, Faux-Shearling'],

  // Winter Coats (3)
  ['Glacier Insulated Storm Coat', 'Winter Coats', 'Women', 21500, 17900, IMG.coat1, [['Midnight Navy', 14]], ['XS', 'S', 'M', 'L', 'XL'], true, false, true, 4.9, 35, 'Waterproof Technical Twill, Thermal Core'],
  ['Verona Belted Winter Trench', 'Winter Coats', 'Women', 26500, 22900, IMG.coat2, [['Camel', 11]], ['XS', 'S', 'M', 'L'], true, true, false, 4.8, 24, 'Brushed Wool-Blend, Storm Lapel'],
  ['Stockholm Parka Overcoat', 'Winter Coats', 'Men', 23900, null, IMG.coat4, [['Charcoal', 12]], ['S', 'M', 'L', 'XL'], false, true, true, 4.8, 20, 'Windproof Cotton-Nylon, Quilted Liner'],

  // Wool Coats (3)
  ['Oslo Double-Breasted Wool Coat', 'Wool Coats', 'Unisex', 24500, null, IMG.hero, [['Midnight Navy', 14], ['Charcoal', 10], ['Camel', 7]], ['XS', 'S', 'M', 'L', 'XL'], true, true, true, 4.9, 41, '75% Virgin Wool, 25% Polyamide'],
  ['Savile Tailored Melton Wool Coat', 'Wool Coats', 'Men', 27500, 23500, IMG.coat3, [['Charcoal', 11]], ['M', 'L', 'XL'], false, false, true, 4.8, 15, 'Heavyweight Italian Melton Wool'],
  ['Atelier Cashmere-Wool Wrap Coat', 'Wool Coats', 'Women', 29500, null, IMG.editorial1, [['Camel', 9]], ['XS', 'S', 'M', 'L'], true, true, false, 4.9, 27, '80% Merino Wool, 20% Cashmere'],

  // Sweaters (3)
  ['Reykjavik Cable-Knit Merino Sweater', 'Sweaters', 'Unisex', 8900, null, IMG.sweater1, [['White', 16]], ['S', 'M', 'L', 'XL'], true, true, true, 4.8, 30, '100% Extra-Fine Australian Merino Wool'],
  ['Cashmere Turtleneck Pullover', 'Sweaters', 'Women', 11200, 9200, IMG.sweater2, [['Camel', 12]], ['XS', 'S', 'M', 'L'], false, true, false, 4.9, 22, '2-Ply Pure Cashmere Knit'],
  ['Ribbed Fisherman Rollneck', 'Sweaters', 'Men', 8400, 6900, IMG.sweater3, [['Charcoal', 13]], ['S', 'M', 'L', 'XL'], false, false, true, 4.7, 18, 'Chunky 5-Gauge Virgin Wool'],

  // Sweatshirts (3)
  ['Stockholm Crewneck Sweatshirt', 'Sweatshirts', 'Men', 5200, 4300, IMG.sweat1, [['Charcoal', 18]], ['S', 'M', 'L', 'XL'], false, true, false, 4.7, 25, '420 GSM Organic French Terry'],
  ['Mock-Neck Brushed Sweatshirt', 'Sweatshirts', 'Women', 5400, null, IMG.hoodie, [['White', 14], ['Ice Blue', 11], ['Charcoal', 8]], ['XS', 'S', 'M', 'L'], false, true, false, 4.6, 17, 'Brushed Interior Cotton Sweatshirt'],
  ['Minimalist Half-Zip Sweatshirt', 'Sweatshirts', 'Unisex', 6100, 4999, IMG.hoodie, [['Charcoal', 15], ['Ice Blue', 12], ['White', 9]], ['S', 'M', 'L', 'XL'], true, false, true, 4.8, 21, '440 GSM Heavy Fleece, Matte Collar Zip'],

  // Thermal Wear (3)
  ['Arctic Base-Layer Thermal Set', 'Thermal Wear', 'Unisex', 4600, 3800, IMG.thermal1, [['Charcoal', 22]], ['S', 'M', 'L', 'XL'], false, false, true, 4.8, 34, 'Brushed Thermal Micro-Modal Blend'],
  ['Merino Wool Thermal Crew Top', 'Thermal Wear', 'Men', 4200, null, IMG.thermal1, [['Black', 18]], ['S', 'M', 'L', 'XL'], false, true, false, 4.7, 16, '240 GSM Breathable Merino Base Layer'],
  ['Heat-Retain Seamless Leggings', 'Thermal Wear', 'Women', 3900, 3200, IMG.editorial2, [['Black', 16]], ['XS', 'S', 'M', 'L'], false, false, false, 4.7, 20, 'Fleece-Lined Four-Way Stretch'],

  // Beanies (3)
  ['Highland Ribbed Merino Beanie', 'Beanies', 'Unisex', 2400, null, IMG.beanie1, [['Charcoal', 25]], ['One Size'], false, false, true, 4.8, 38, '100% Itch-Free Merino Wool'],
  ['Cashmere Cuffed Watch Cap', 'Beanies', 'Unisex', 3200, 2600, IMG.accessories, [['Ice Blue', 16], ['Beige', 10]], ['One Size'], false, true, false, 4.9, 19, 'Double-Layer Pure Cashmere Knit'],
  ['Waffle-Knit Thermal Beanie', 'Beanies', 'Unisex', 2100, null, IMG.beanie1, [['White', 20]], ['One Size'], false, false, false, 4.6, 14, 'Fleece-Lined Cotton-Wool Blend'],

  // Gloves (3)
  ['Kensington Cashmere-Lined Gloves', 'Gloves', 'Unisex', 4900, null, IMG.gloves1, [['Black', 18]], ['S', 'M', 'L'], false, false, true, 4.8, 26, 'Touchscreen Sheepskin Leather, Cashmere Lining'],
  ['Alpine Insulated Ski Gloves', 'Gloves', 'Unisex', 4400, 3600, IMG.gloves1, [['Black', 15]], ['S', 'M', 'L'], false, true, false, 4.7, 15, 'Windproof Softshell, Thinsulate Core'],
  ['Ribbed Merino Fingerless Mitts', 'Gloves', 'Women', 2800, null, IMG.accessories, [['Beige', 14], ['Ice Blue', 11]], ['One Size'], false, false, false, 4.6, 11, '100% Extra-Fine Merino Knit'],

  // Scarves (3)
  ['Ice-Mist Cashmere Fringe Scarf', 'Scarves', 'Unisex', 4200, 3499, IMG.scarf1, [['Ice Blue', 20]], ['One Size'], true, true, true, 4.9, 29, '70% Merino Wool, 30% Cashmere'],
  ['Oversized Herringbone Wool Scarf', 'Scarves', 'Unisex', 3800, null, IMG.scarf1, [['Charcoal', 16]], ['One Size'], false, false, false, 4.7, 17, '100% Woven Lambswool'],
  ['Brushed Plaid Winter Blanket Scarf', 'Scarves', 'Women', 4500, 3700, IMG.scarf1, [['White', 15]], ['One Size'], false, true, false, 4.8, 22, '210cm x 60cm Heavy Brushed Wool'],

  // Winter Accessories (3)
  ['Winter Expedition 3-Piece Gift Kit', 'Winter Accessories', 'Unisex', 9800, 7900, IMG.accessories, [['Ice Blue', 14], ['Beige', 10]], ['One Size'], true, true, true, 4.9, 27, 'Merino Beanie, Cashmere Scarf & Leather Gloves'],
  ['Thermal Merino Boot Socks (3-Pack)', 'Winter Accessories', 'Unisex', 2900, null, IMG.accessories, [['Beige', 24], ['Ice Blue', 18]], ['One Size'], false, false, false, 4.8, 31, 'Cushioned Heavyweight Merino Blend'],
  ['Fleece-Lined Ear Warmer Headband', 'Winter Accessories', 'Women', 2200, 1750, IMG.accessories, [['Ice Blue', 16], ['Beige', 12]], ['One Size'], false, true, false, 4.6, 12, 'Ribbed Knit Exterior, Micro-Fleece Lining'],
];

const demoProducts = [
  flagshipProduct,
  ...CATALOG_SPEC.map(
    ([
      name,
      category,
      gender,
      basePrice,
      discountPrice,
      baseImage,
      colorSpecs,
      sizes,
      featured,
      newArrival,
      bestseller,
      rating,
      reviewCount,
      material,
    ]) => ({
      name,
      description: `${name} crafted from ${material.toLowerCase()}. Thoughtfully designed by WINTERWEAR for enduring warmth, refined silhouette, and everyday cold-weather versatility.`,
      category,
      gender,
      basePrice,
      discountPrice,
      variants: makeSameGarmentVariants(baseImage, colorSpecs, sizes),
      featured,
      newArrival,
      bestseller,
      salesCount: bestseller ? 45 : 12,
      rating,
      reviewCount,
      material,
      care: 'Dry clean or gentle cold wash. Lay flat to dry.',
      fit: gender === 'Women' ? 'Tailored Feminine Fit' : 'Modern Tailored Fit',
      warmthRating:
        category.includes('Puffer') || category.includes('Coat')
          ? 'Extreme Cold (-15°C)'
          : 'All-Day Thermal (-5°C)',
    })
  ),
];

const seedProducts = async () => {
  const hasFlagship = await Product.findOne({ productCode: 'jacket-001' });
  if (!hasFlagship) {
    await Product.deleteMany({});
    await Product.insertMany(demoProducts);
    console.log(`Seeded ${demoProducts.length} Winterwear products with AI color variants.`);
    return;
  }

  // Upgrade existing local DB product variant images/colors cleanly without resetting orders or reviews
  await Promise.all(
    demoProducts.map(async (spec) => {
      const doc = await Product.findOne(
        spec.productCode ? { productCode: spec.productCode } : { name: spec.name }
      );
      if (!doc) return;
      const currentSig = JSON.stringify(doc.variants.map((v) => [v.colorName, v.images[0]]));
      const targetSig = JSON.stringify(spec.variants.map((v) => [v.colorName, v.images[0]]));
      if (currentSig !== targetSig) {
        const prevStockByColor = new Map(doc.variants.map((v) => [v.colorName, v.stock]));
        doc.variants = spec.variants.map((sv) => ({
          ...sv,
          stock: prevStockByColor.has(sv.colorName) ? prevStockByColor.get(sv.colorName) : sv.stock,
        }));
        await doc.save();
      }
    })
  );
};

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await Product.deleteMany({});
      await Product.insertMany(demoProducts);
      console.log(`Successfully seeded ${demoProducts.length} Winterwear products into MongoDB.`);
      await mongoose.connection.close();
      process.exit(0);
    } catch (error) {
      console.error('Error seeding products:', error.message);
      process.exit(1);
    }
  })();
}

module.exports = { demoProducts, seedProducts };
