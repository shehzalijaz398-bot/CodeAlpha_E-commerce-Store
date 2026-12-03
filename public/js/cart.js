const CART_STORAGE_KEY = 'winterwear_bag_items';

function getCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  updateCartBadge();
  renderCartDrawer();
}

function getCartKey(productId, selectedSize, selectedColor) {
  return `${productId}__${selectedSize || 'Standard'}__${selectedColor || 'Default'}`;
}

function getAggregateVariantQty(cart, productId, selectedColor) {
  return cart
    .filter((item) => item.productId === productId && item.selectedColor === selectedColor)
    .reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

function getCartItemCount() {
  return getCart().reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

function updateCartBadge() {
  const badge = document.getElementById('cartCountBadge');
  if (badge) badge.textContent = String(getCartItemCount());
}

function addToCart(product, quantity = 1, selectedSize = 'Standard', selectedColor = null) {
  if (!product || !product._id) return false;
  const qtyToAdd = Number(quantity);
  if (!Number.isInteger(qtyToAdd) || qtyToAdd < 1) return false;

  const variant =
    (selectedColor && product.variants?.find((v) => v.colorName === selectedColor)) ||
    product.variants?.[0];

  if (!variant || variant.stock <= 0) {
    window.showToast('Selected color is currently out of stock.', 'error');
    return false;
  }

  const cart = getCart();
  const currentTotalForVariant = getAggregateVariantQty(cart, product._id, variant.colorName);
  if (currentTotalForVariant + qtyToAdd > variant.stock) {
    window.showToast(`Only ${variant.stock} unit(s) available in ${variant.colorName}.`, 'error');
    return false;
  }

  const resolvedSize = selectedSize || variant.availableSizes?.[0] || 'Standard';
  const lineKey = getCartKey(product._id, resolvedSize, variant.colorName);
  const unitPrice = window.getEffectivePrice(product, variant);
  const existing = cart.find((item) => getCartKey(item.productId, item.selectedSize, item.selectedColor) === lineKey);

  if (existing) {
    existing.quantity += qtyToAdd;
    existing.stock = variant.stock;
    existing.price = unitPrice;
    existing.image = variant.images[0];
  } else {
    cart.push({
      productId: product._id,
      name: product.name,
      price: unitPrice,
      image: variant.images[0],
      stock: variant.stock,
      selectedSize: resolvedSize,
      selectedColor: variant.colorName,
      colorCode: variant.colorCode || '#171717',
      quantity: qtyToAdd,
    });
  }

  saveCart(cart);
  window.showToast(`${product.name} (${variant.colorName}, ${resolvedSize}) added to bag.`);
  return true;
}

function removeFromCart(lineKey) {
  const cart = getCart().filter(
    (item) => getCartKey(item.productId, item.selectedSize, item.selectedColor) !== lineKey
  );
  saveCart(cart);
  renderCartPage();
  window.showToast('Item removed from bag.');
}

function updateCartQuantity(lineKey, delta) {
  const cart = getCart();
  const item = cart.find(
    (entry) => getCartKey(entry.productId, entry.selectedSize, entry.selectedColor) === lineKey
  );
  if (!item) return;

  const nextQty = item.quantity + delta;
  if (nextQty <= 0) {
    removeFromCart(lineKey);
    return;
  }

  const otherQty = getAggregateVariantQty(cart, item.productId, item.selectedColor) - item.quantity;
  if (otherQty + nextQty > item.stock) {
    window.showToast(`Maximum available stock in ${item.selectedColor} is ${item.stock}.`, 'error');
    return;
  }

  item.quantity = nextQty;
  saveCart(cart);
  renderCartPage();
}

function calculateCartTotals(cart) {
  const subtotal = cart.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
  const shippingFee = subtotal === 0 || subtotal >= 5000 ? 0 : 250;
  const total = subtotal + shippingFee;

  return {
    subtotal: Number(subtotal.toFixed(2)),
    shippingFee: Number(shippingFee.toFixed(2)),
    total: Number(total.toFixed(2)),
  };
}

function clearCart() {
  localStorage.removeItem(CART_STORAGE_KEY);
  updateCartBadge();
  renderCartDrawer();
}

function renderShippingProgressHTML(subtotal) {
  const threshold = 5000;
  const remaining = Math.max(0, threshold - subtotal);
  const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
  const msg =
    remaining === 0
      ? 'Unlocked Free Nationwide Delivery'
      : `Add ${window.formatCurrency(remaining)} more for Free Delivery`;
  return `
    <div class="shipping-progress-wrap">
      <div class="shipping-progress-text">
        <span>${msg}</span>
        <span>${pct}%</span>
      </div>
      <div class="shipping-progress-track">
        <div class="shipping-progress-fill" style="width:${pct}%;"></div>
      </div>
    </div>
  `;
}

function renderCartDrawer() {
  const body = document.getElementById('cartDrawerBody');
  const footer = document.getElementById('cartDrawerFooter');
  if (!body || !footer) return;

  const cart = getCart();
  if (cart.length === 0) {
    body.innerHTML = `
      <div class="empty-state" style="padding:36px 18px;">
        <p style="color:var(--text-secondary);margin-bottom:16px;">Your shopping bag is empty.</p>
        <a href="products.html" class="btn btn-primary btn-sm">Explore Collection</a>
      </div>
    `;
    footer.innerHTML = '';
    return;
  }

  const { subtotal, shippingFee, total } = calculateCartTotals(cart);

  body.innerHTML = cart
    .map((item) => {
      const lineKey = getCartKey(item.productId, item.selectedSize, item.selectedColor);
      return `
      <div style="display:flex;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);align-items:center;">
        <img
          src="${window.escapeHtml(item.image)}"
          data-variant-src="${window.escapeHtml(item.image)}"
          data-variant-color="${window.escapeHtml(item.selectedColor || 'Default')}"
          data-variant-hex="${window.escapeHtml(item.colorCode || '#171717')}"
          alt="${window.escapeHtml(item.name)}"
          style="width:64px;height:72px;object-fit:cover;border-radius:8px;"
          onerror="this.onerror=null;this.src='${window.PLACEHOLDER_IMAGE}';"
        />
        <div style="flex:1;">
          <a href="product-details.html?id=${encodeURIComponent(item.productId)}&color=${encodeURIComponent(item.selectedColor)}" style="font-weight:600;font-size:0.88rem;display:block;">${window.escapeHtml(item.name)}</a>
          <small style="color:var(--text-secondary);">${window.escapeHtml(item.selectedColor)} &bull; ${window.escapeHtml(item.selectedSize)}</small>
          <div style="display:flex;align-items:center;gap:8px;margin-top:6px;">
            <button type="button" class="btn btn-secondary btn-sm drawer-dec-btn" data-key="${window.escapeHtml(lineKey)}" style="padding:2px 8px;">-</button>
            <span style="font-size:0.84rem;font-weight:600;">${item.quantity}</span>
            <button type="button" class="btn btn-secondary btn-sm drawer-inc-btn" data-key="${window.escapeHtml(lineKey)}" style="padding:2px 8px;">+</button>
          </div>
        </div>
        <div style="text-align:right;">
          <strong style="font-size:0.86rem;display:block;">${window.formatCurrency(item.price * item.quantity)}</strong>
          <button type="button" class="btn btn-ghost btn-sm drawer-rem-btn" data-key="${window.escapeHtml(lineKey)}" style="padding:2px 6px;font-size:0.76rem;">Remove</button>
        </div>
      </div>
    `;
    })
    .join('');

  footer.innerHTML = `
    ${renderShippingProgressHTML(subtotal)}
    <div class="summary-row"><span>Subtotal</span><span>${window.formatCurrency(subtotal)}</span></div>
    <div class="summary-row"><span>Shipping</span><span>${shippingFee === 0 ? 'Free' : window.formatCurrency(shippingFee)}</span></div>
    <div class="summary-total" style="margin-bottom:14px;"><span>Total</span><span>${window.formatCurrency(total)}</span></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
      <a href="cart.html" class="btn btn-secondary btn-sm">View Bag</a>
      <a href="checkout.html" class="btn btn-primary btn-sm" data-checkout-cta>Checkout</a>
    </div>
  `;

  body.querySelectorAll('.drawer-dec-btn').forEach((b) => b.addEventListener('click', () => updateCartQuantity(b.dataset.key, -1)));
  body.querySelectorAll('.drawer-inc-btn').forEach((b) => b.addEventListener('click', () => updateCartQuantity(b.dataset.key, 1)));
  body.querySelectorAll('.drawer-rem-btn').forEach((b) => b.addEventListener('click', () => removeFromCart(b.dataset.key)));
  if (typeof window.hydrateVariantImages === 'function') window.hydrateVariantImages(body);
}

function renderCartPage() {
  const container = document.getElementById('cartPageContent');
  if (!container) return;

  const cart = getCart();
  if (cart.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><i data-lucide="shopping-bag"></i></div>
        <h2 style="margin-bottom: 8px;">Your shopping bag is empty</h2>
        <p style="color: var(--text-secondary); margin-bottom: 20px;">
          Explore our 2026 Winter Collection of coats, puffers, and hoodies.
        </p>
        <a href="products.html" class="btn btn-primary">Explore Winter Collection</a>
      </div>
    `;
    if (typeof window.hydrateVariantImages === 'function') window.hydrateVariantImages(container);
  window.refreshIcons();
    return;
  }

  const { subtotal, shippingFee, total } = calculateCartTotals(cart);

  container.innerHTML = `
    <div class="cart-layout">
      <div class="card-panel" id="cartItemsList">
        ${cart
          .map((item) => {
            const lineKey = getCartKey(item.productId, item.selectedSize, item.selectedColor);
            return `
          <div class="cart-item" data-line-key="${window.escapeHtml(lineKey)}">
            <img
              src="${window.escapeHtml(item.image)}"
              data-variant-src="${window.escapeHtml(item.image)}"
              data-variant-color="${window.escapeHtml(item.selectedColor || 'Default')}"
              data-variant-hex="${window.escapeHtml(item.colorCode || '#171717')}"
              alt="${window.escapeHtml(item.name)}"
              class="cart-item-img"
              onerror="this.onerror=null;this.src='${window.PLACEHOLDER_IMAGE}';"
            />
            <div>
              <a href="product-details.html?id=${encodeURIComponent(item.productId)}&color=${encodeURIComponent(item.selectedColor)}" style="font-weight:700;font-size:1rem;">
                ${window.escapeHtml(item.name)}
              </a>
              <p style="color:var(--text-secondary);font-size:0.84rem;margin-top:4px;">
                Color: <strong>${window.escapeHtml(item.selectedColor)}</strong> &bull;
                Size: <strong>${window.escapeHtml(item.selectedSize)}</strong>
              </p>
              <p style="color:var(--text-secondary);font-size:0.82rem;margin-top:2px;">
                Unit Price: ${window.formatCurrency(item.price)} &bull; Variant Stock: ${item.stock}
              </p>
            </div>
            <div class="cart-item-actions" style="display:flex;align-items:center;gap:14px;">
              <div class="qty-control">
                <button type="button" class="qty-btn cart-dec-btn" data-key="${window.escapeHtml(lineKey)}" aria-label="Decrease quantity">-</button>
                <span class="qty-value">${item.quantity}</span>
                <button type="button" class="qty-btn cart-inc-btn" data-key="${window.escapeHtml(lineKey)}" aria-label="Increase quantity">+</button>
              </div>
              <strong style="min-width:96px;text-align:right;">
                ${window.formatCurrency(item.price * item.quantity)}
              </strong>
              <button type="button" class="btn btn-danger btn-sm cart-remove-btn" data-key="${window.escapeHtml(lineKey)}" aria-label="Remove item">
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </div>
        `;
          })
          .join('')}
      </div>

      <aside class="card-panel">
        <h2 style="font-size:1.25rem;font-weight:700;margin-bottom:16px;">Order Summary</h2>
        ${renderShippingProgressHTML(subtotal)}
        <div class="summary-row">
          <span>Subtotal (${getCartItemCount()} items)</span>
          <span>${window.formatCurrency(subtotal)}</span>
        </div>
        <div class="summary-row">
          <span>Shipping</span>
          <span>${shippingFee === 0 ? 'Free' : window.formatCurrency(shippingFee)}</span>
        </div>
        <div class="summary-total">
          <span>Total</span>
          <span>${window.formatCurrency(total)}</span>
        </div>
        <p style="font-size:0.8rem;color:var(--text-secondary);margin:12px 0 20px;">
          Free delivery on orders over PKR 5,000. Cash on Delivery available nationwide.
        </p>
        <a href="checkout.html" class="btn btn-primary btn-full btn-lg" data-checkout-cta>
          Proceed to Checkout
          <i data-lucide="arrow-right"></i>
        </a>
      </aside>
    </div>
  `;

  if (typeof window.hydrateVariantImages === 'function') window.hydrateVariantImages(container);
  window.refreshIcons();
}

async function syncCartWithServer() {
  const cart = getCart();
  if (cart.length === 0) return;
  try {
    const data = await window.apiRequest('/products');
    const productMap = new Map((data.products || []).map((p) => [p._id, p]));
    let changed = false;

    const synced = cart
      .filter((item) => productMap.has(item.productId))
      .map((item) => {
        const live = productMap.get(item.productId);
        const variant = live.variants?.find((v) => v.colorName === item.selectedColor) || live.variants?.[0];
        const livePrice = window.getEffectivePrice(live, variant);
        const liveStock = variant ? variant.stock : 0;
        const clampedQty = liveStock > 0 ? Math.min(item.quantity, liveStock) : item.quantity;
        if (item.stock !== liveStock || item.price !== livePrice || item.quantity !== clampedQty) {
          changed = true;
        }
        return {
          ...item,
          price: livePrice,
          stock: liveStock,
          image: variant?.images?.[0] || item.image,
          quantity: clampedQty,
        };
      });

    if (changed) {
      saveCart(synced);
      renderCartPage();
    }
  } catch {
    // Keep local cart if offline
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  updateCartBadge();
  renderCartDrawer();
  renderCartPage();

  const cartContainer = document.getElementById('cartPageContent');
  if (cartContainer) {
    await syncCartWithServer();
    cartContainer.addEventListener('click', (event) => {
      const decBtn = event.target.closest('.cart-dec-btn');
      if (decBtn) return updateCartQuantity(decBtn.dataset.key, -1);

      const incBtn = event.target.closest('.cart-inc-btn');
      if (incBtn) return updateCartQuantity(incBtn.dataset.key, 1);

      const removeBtn = event.target.closest('.cart-remove-btn');
      if (removeBtn) removeFromCart(removeBtn.dataset.key);
    });
  }
  document.addEventListener('click', async (event) => {
    const checkoutLink = event.target.closest('[data-checkout-cta]');
    if (!checkoutLink) return;
    if (typeof window.fetchCurrentUser !== 'function') return;

    event.preventDefault();
    const user = await window.fetchCurrentUser();
    if (user) {
      window.location.href = 'checkout.html';
      return;
    }

    if (window.getLastSessionError && window.getLastSessionError()?.isNetworkError) {
      window.showToast(window.getLastSessionError().message, 'error');
      return;
    }

    if (window.saveAuthRedirect) window.saveAuthRedirect('checkout.html');
    window.location.href = 'login.html?redirect=checkout.html';
  });
});

window.getCart = getCart;
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateCartQuantity = updateCartQuantity;
window.calculateCartTotals = calculateCartTotals;
window.clearCart = clearCart;
window.updateCartBadge = updateCartBadge;
window.renderCartDrawer = renderCartDrawer;
window.syncCartWithServer = syncCartWithServer;
