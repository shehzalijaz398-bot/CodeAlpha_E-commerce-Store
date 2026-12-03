const PROMO_RULES = {
  WINTER10: {
    label: '10% Off Winter Collection',
    minSubtotal: 0,
    apply: (subtotal, baseShipping) => ({
      discountAmount: Number((subtotal * 0.1).toFixed(2)),
      shippingFee: baseShipping,
    }),
  },
  VIP15: {
    label: '15% Off Orders PKR 10,000+',
    minSubtotal: 10000,
    apply: (subtotal, baseShipping) => ({
      discountAmount: Number((subtotal * 0.15).toFixed(2)),
      shippingFee: baseShipping,
    }),
  },
  FREESHIP: {
    label: 'Complimentary Nationwide Delivery',
    minSubtotal: 0,
    apply: (_subtotal, _baseShipping) => ({
      discountAmount: 0,
      shippingFee: 0,
    }),
  },
};

/**
 * Compute server-verified subtotal, shipping, promo discount, and final total.
 */
function calculateOrderTotals(subtotal, rawPromoCode = '') {
  const cleanSubtotal = Number(Number(subtotal || 0).toFixed(2));
  const baseShipping = cleanSubtotal === 0 || cleanSubtotal >= 5000 ? 0 : 250;
  const code = String(rawPromoCode || '').trim().toUpperCase();

  if (!code) {
    return {
      valid: true,
      promoCode: null,
      subtotalAmount: cleanSubtotal,
      discountAmount: 0,
      shippingFee: baseShipping,
      totalAmount: Number((cleanSubtotal + baseShipping).toFixed(2)),
      message: '',
    };
  }

  const rule = PROMO_RULES[code];
  if (!rule) {
    return {
      valid: false,
      promoCode: code,
      subtotalAmount: cleanSubtotal,
      discountAmount: 0,
      shippingFee: baseShipping,
      totalAmount: Number((cleanSubtotal + baseShipping).toFixed(2)),
      message: `Promo code "${code}" is invalid. Try WINTER10, VIP15, or FREESHIP.`,
    };
  }

  if (cleanSubtotal < rule.minSubtotal) {
    return {
      valid: false,
      promoCode: code,
      subtotalAmount: cleanSubtotal,
      discountAmount: 0,
      shippingFee: baseShipping,
      totalAmount: Number((cleanSubtotal + baseShipping).toFixed(2)),
      message: `Promo code "${code}" requires a minimum subtotal of PKR ${rule.minSubtotal.toLocaleString('en-PK')}.`,
    };
  }

  const { discountAmount, shippingFee } = rule.apply(cleanSubtotal, baseShipping);
  const totalAmount = Number(Math.max(0, cleanSubtotal - discountAmount + shippingFee).toFixed(2));

  return {
    valid: true,
    promoCode: code,
    subtotalAmount: cleanSubtotal,
    discountAmount,
    shippingFee,
    totalAmount,
    message: `${code} applied: ${rule.label}`,
  };
}

module.exports = { PROMO_RULES, calculateOrderTotals };
