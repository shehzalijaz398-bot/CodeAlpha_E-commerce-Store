const BACKEND_HOST = window.location.hostname === '127.0.0.1' ? '127.0.0.1' : 'localhost';
const DEV_STATIC_PORTS = new Set(['5500', '5501', '5173', '4173', '3000', '8080']);
const API_BASE =
  window.location.protocol === 'file:' || DEV_STATIC_PORTS.has(window.location.port)
    ? `http://${BACKEND_HOST}:5001/api`
    : '/api';
const PLACEHOLDER_IMAGE = 'assets/images/placeholder.svg';
const THEME_KEY = 'winterwear_theme';
const WISHLIST_KEY = 'winterwear_wishlist';
const AUTH_TOKEN_KEY = 'winterwear_auth_token';
const AUTH_REDIRECT_KEY = 'winterwear_intended_redirect';

function getAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || sessionStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function setAuthToken(token) {
  if (!token) return;
  try {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // Ignore storage errors
  }
  try {
    sessionStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // Ignore storage errors
  }
}

function clearAuthToken() {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

function sanitizeRedirect(redirectParam) {
  if (!redirectParam) return 'index.html';
  const cleaned = String(redirectParam).trim().replace(/^\/+/, '');
  if (
    !cleaned ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(cleaned) ||
    cleaned.startsWith('//') ||
    cleaned.includes('login.html') ||
    cleaned.includes('register.html')
  ) {
    return 'index.html';
  }
  return cleaned;
}

function saveAuthRedirect(target) {
  const safe = sanitizeRedirect(target);
  if (safe === 'index.html') return;
  try {
    sessionStorage.setItem(AUTH_REDIRECT_KEY, safe);
  } catch {
    // Ignore storage errors
  }
}

function getAuthRedirect() {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get('redirect');
  if (fromQuery) return sanitizeRedirect(fromQuery);
  try {
    const saved = sessionStorage.getItem(AUTH_REDIRECT_KEY);
    if (saved) return sanitizeRedirect(saved);
  } catch {
    // Ignore storage errors
  }
  return 'index.html';
}

function clearAuthRedirect() {
  try {
    sessionStorage.removeItem(AUTH_REDIRECT_KEY);
  } catch {
    // Ignore storage errors
  }
}

/* Early theme application to prevent flash */
(function applyInitialTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved || (prefersDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
})();

async function apiRequest(endpoint, options = {}) {
  const { headers: customHeaders = {}, ...restOptions } = options;
  const token = getAuthToken();
  const config = {
    credentials: 'include',
    ...restOptions,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...customHeaders,
    },
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, config);
  } catch {
    const netError = new Error(
      `Unable to reach the server at ${API_BASE}. Please ensure the backend server is running.`
    );
    netError.isNetworkError = true;
    throw netError;
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      !endpoint.startsWith('/auth/login') &&
      !endpoint.startsWith('/auth/register')
    ) {
      clearAuthToken();
    }
    let message = data.message || `Request failed (${response.status})`;
    if (response.status >= 500 && !data.message) {
      message = 'Server is temporarily unavailable. Please try again shortly.';
    }
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

function formatCurrency(amount) {
  return `PKR ${Number(amount || 0).toLocaleString('en-PK')}`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => toast.remove(), 3200);
}

function getStockBadge(stock) {
  if (stock <= 0) return { text: 'Out of Stock', cls: 'stock-out' };
  if (stock <= 5) return { text: `Only ${stock} left`, cls: 'stock-low' };
  return { text: `In Stock (${stock})`, cls: 'stock-in' };
}

function getEffectivePrice(product, variant = null) {
  if (variant && variant.price && variant.price > 0) return variant.price;
  if (product.discountPrice && product.discountPrice > 0 && product.discountPrice < product.basePrice) {
    return product.discountPrice;
  }
  return product.basePrice;
}

/* Wishlist Management */
function getWishlist() {
  try {
    const raw = localStorage.getItem(WISHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveWishlist(items) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
  updateWishlistBadge();
}

function updateWishlistBadge() {
  const badge = document.getElementById('wishlistCountBadge');
  if (badge) badge.textContent = String(getWishlist().length);
}

function toggleWishlist(product) {
  const list = getWishlist();
  const existsIdx = list.findIndex((item) => item._id === product._id);
  const variant = product.variants[0];

  if (existsIdx >= 0) {
    list.splice(existsIdx, 1);
    saveWishlist(list);
    showToast(`${product.name} removed from wishlist.`);
    return false;
  }

  list.push({
    _id: product._id,
    name: product.name,
    price: getEffectivePrice(product, variant),
    image: variant?.images?.[0] || PLACEHOLDER_IMAGE,
    colorName: variant?.colorName || 'Default',
  });
  saveWishlist(list);
  showToast(`${product.name} saved to wishlist.`);
  return true;
}

/* Controlled Studio Fabric Color-Rendering Engine */
const variantImageCache = new Map();

function isNativeAiColorImage(baseSrc, colorName) {
  if (!baseSrc) return true;
  const src = String(baseSrc).toLowerCase();
  const color = String(colorName || '').toLowerCase();

  if (src.includes('puffer-black') || src.includes('puffer-white') || src.includes('puffer-ice-blue') || src.includes('puffer-beige')) return true;
  if (src.includes('hoodie-ice-blue') || src.includes('hoodie-white')) return true;
  if (src.includes('leather-charcoal') || src.includes('leather-camel')) return true;
  if (src.includes('coat-navy') || src.includes('coat-charcoal') || src.includes('coat-camel')) return true;
  if (src.includes('accessories-beige')) return true;
  if (src.includes('winter-puffer') && color === 'midnight navy') return true;
  if (src.includes('winter-hoodie') && color === 'charcoal') return true;
  if (src.includes('winter-leather') && color === 'black') return true;
  if (src.includes('winter-accessories') && color === 'ice blue') return true;
  return false;
}

function hexToRgb(hex) {
  const clean = String(hex || '#171717').replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  if (Number.isNaN(num)) return [23, 23, 23];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function renderControlledVariantUrl(baseSrc, colorName, colorCode) {
  if (!baseSrc || baseSrc.startsWith('http') || baseSrc.includes('placeholder.svg') || isNativeAiColorImage(baseSrc, colorName)) {
    return Promise.resolve(baseSrc);
  }

  const cacheKey = `${baseSrc}::${colorName}::${colorCode}`;
  if (variantImageCache.has(cacheKey)) {
    return Promise.resolve(variantImageCache.get(cacheKey));
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const maxDim = 720;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        const [tr, tg, tb] = hexToRgb(colorCode);
        const targetLum = (0.299 * tr + 0.587 * tg + 0.114 * tb) / 255;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;

          // Keep neutral studio background and soft contact shadows untouched
          if (chroma < 0.08 && lum > 0.72) {
            continue;
          }

          const relShade = Math.min(1.25, Math.max(0.25, lum / 0.45));
          const mixWeight = targetLum < 0.25 ? 0.65 : 0.78;
          data[i] = Math.min(255, Math.max(0, Math.round(r * (1 - mixWeight) + tr * relShade * mixWeight)));
          data[i + 1] = Math.min(255, Math.max(0, Math.round(g * (1 - mixWeight) + tg * relShade * mixWeight)));
          data[i + 2] = Math.min(255, Math.max(0, Math.round(b * (1 - mixWeight) + tb * relShade * mixWeight)));
        }

        ctx.putImageData(imageData, 0, 0);
        const url = canvas.toDataURL('image/jpeg', 0.9);
        variantImageCache.set(cacheKey, url);
        resolve(url);
      } catch {
        resolve(baseSrc);
      }
    };
    img.onerror = () => resolve(baseSrc);
    img.src = baseSrc;
  });
}

function applyVariantColorToImg(imgEl, baseSrc, colorName, colorCode) {
  if (!imgEl || !baseSrc) return;
  const targetKey = `${baseSrc}::${colorName}`;
  imgEl.dataset.variantTarget = targetKey;
  imgEl.dataset.variantSrc = baseSrc;
  imgEl.dataset.variantColor = colorName;
  imgEl.dataset.variantHex = colorCode;

  renderControlledVariantUrl(baseSrc, colorName, colorCode).then((url) => {
    if (imgEl.dataset.variantTarget !== targetKey) return;
    if (imgEl.getAttribute('src') === url) {
      imgEl.style.opacity = '1';
      return;
    }
    const revealLoaded = () => {
      if (imgEl.dataset.variantTarget === targetKey) {
        imgEl.style.opacity = '1';
      }
    };
    imgEl.addEventListener('load', revealLoaded, { once: true });
    imgEl.addEventListener('error', revealLoaded, { once: true });
    imgEl.src = url;
    if (imgEl.complete) revealLoaded();
  });
}

function hydrateVariantImages(root = document) {
  root.querySelectorAll('img[data-variant-src]').forEach((imgEl) => {
    const baseSrc = imgEl.dataset.variantSrc;
    const colorName = imgEl.dataset.variantColor;
    const colorCode = imgEl.dataset.variantHex;
    imgEl.dataset.variantTarget = `${baseSrc}::${colorName}`;
    applyVariantColorToImg(imgEl, baseSrc, colorName, colorCode);
  });
}

/* Product Card with Interactive Color Variant Swatches */
const cardProductRegistry = new Map();

function createProductCardHTML(product) {
  cardProductRegistry.set(product._id, product);
  const variants = Array.isArray(product.variants) && product.variants.length ? product.variants : [];
  const activeVariant = variants[0] || {
    colorName: 'Default',
    colorCode: '#171717',
    images: [PLACEHOLDER_IMAGE],
    availableSizes: ['Standard'],
    stock: 0,
  };

  const stockInfo = getStockBadge(activeVariant.stock);
  const outOfStock = activeVariant.stock <= 0;
  const effectivePrice = getEffectivePrice(product, activeVariant);
  const hasDiscount = effectivePrice < product.basePrice;
  const discountPct = hasDiscount
    ? Math.round(((product.basePrice - effectivePrice) / product.basePrice) * 100)
    : 0;

  const isWishlisted = getWishlist().some((w) => w._id === product._id);
  const detailHref = `product-details.html?id=${encodeURIComponent(product._id)}&color=${encodeURIComponent(activeVariant.colorName)}`;

  return `
    <article class="product-card" data-product-id="${escapeHtml(product._id)}" data-selected-color="${escapeHtml(activeVariant.colorName)}">
      <div class="product-img-wrap">
        <a href="${detailHref}" class="card-detail-link" style="display:block;width:100%;height:100%;">
          <img
            src="${escapeHtml(activeVariant.images[0])}"
            data-variant-src="${escapeHtml(activeVariant.images[0])}"
            data-variant-color="${escapeHtml(activeVariant.colorName)}"
            data-variant-hex="${escapeHtml(activeVariant.colorCode)}"
            alt="${escapeHtml(product.name)} in ${escapeHtml(activeVariant.colorName)}"
            loading="lazy"
            onerror="this.onerror=null;this.src='${PLACEHOLDER_IMAGE}';"
          />
        </a>
        <div class="product-badges">
          ${product.newArrival ? '<span class="badge-pill">New</span>' : ''}
          ${hasDiscount ? `<span class="badge-pill badge-sale">Sale -${discountPct}%</span>` : ''}
        </div>
        <div class="card-float-actions">
          <button
            type="button"
            class="card-circle-btn quick-view-btn"
            data-id="${escapeHtml(product._id)}"
            title="Quick View"
            aria-label="Quick view ${escapeHtml(product.name)}"
          >
            <i data-lucide="eye" style="width:16px;height:16px;"></i>
          </button>
          <button
            type="button"
            class="card-circle-btn wishlist-btn ${isWishlisted ? 'active' : ''}"
            data-id="${escapeHtml(product._id)}"
            title="Save to Wishlist"
            aria-label="Save ${escapeHtml(product.name)} to wishlist"
          >
            <i data-lucide="heart" style="width:16px;height:16px;"></i>
          </button>
        </div>
      </div>

      <div class="product-body">
        <a href="${detailHref}" class="card-detail-link">
          <h3 class="product-title">${escapeHtml(product.name)}</h3>
        </a>
        <p class="product-desc">${escapeHtml(product.description)}</p>

        <div class="swatch-row" role="group" aria-label="Color variants for ${escapeHtml(product.name)}">
          ${variants
            .map(
              (v, idx) => `
            <button
              type="button"
              class="swatch-btn ${idx === 0 ? 'active' : ''}"
              style="background:${escapeHtml(v.colorCode)};"
              data-product-id="${escapeHtml(product._id)}"
              data-color="${escapeHtml(v.colorName)}"
              title="${escapeHtml(v.colorName)}"
              aria-label="Select color ${escapeHtml(v.colorName)}"
            ></button>
          `
            )
            .join('')}
        </div>

        <div class="product-subtitle-meta">
          Color: <strong class="card-color-name" style="color:var(--text-primary);">${escapeHtml(activeVariant.colorName)}</strong>
          &bull; Sizes: <span class="card-sizes-list">${escapeHtml((activeVariant.availableSizes || ['Standard']).join(', '))}</span>
        </div>

        <div class="product-meta">
          <div class="price-group">
            <span class="product-price">${formatCurrency(effectivePrice)}</span>
            ${hasDiscount ? `<span class="product-old-price">${formatCurrency(product.basePrice)}</span>` : ''}
          </div>
          <span class="stock-badge ${stockInfo.cls}">${stockInfo.text}</span>
        </div>

        <div class="product-actions">
          <button
            type="button"
            class="btn btn-primary btn-sm add-to-cart-btn"
            data-id="${escapeHtml(product._id)}"
            ${outOfStock ? 'disabled' : ''}
          >
            <i data-lucide="shopping-bag" style="width:15px;height:15px;"></i>
            ${outOfStock ? 'Out of Stock' : 'Add to Cart'}
          </button>
          <a href="${detailHref}" class="btn btn-secondary btn-sm card-detail-link">View</a>
        </div>
      </div>
    </article>
  `;
}

function bindProductCardActions(container, productsList) {
  if (!container) return;
  if (Array.isArray(productsList)) {
    productsList.forEach((p) => cardProductRegistry.set(p._id, p));
  }
  hydrateVariantImages(container);
  if (container.dataset.cardBound === 'true') return;
  container.dataset.cardBound = 'true';

  container.addEventListener('click', (event) => {
    const swatchBtn = event.target.closest('.swatch-btn');
    if (swatchBtn) {
      event.preventDefault();
      event.stopPropagation();
      const card = swatchBtn.closest('.product-card');
      const product = cardProductRegistry.get(swatchBtn.dataset.productId);
      const variant = product?.variants?.find((v) => v.colorName === swatchBtn.dataset.color);
      if (!card || !product || !variant) return;

      card.dataset.selectedColor = variant.colorName;
      card.querySelectorAll('.swatch-btn').forEach((b) => b.classList.remove('active'));
      swatchBtn.classList.add('active');

      const img = card.querySelector('.product-img-wrap img');
      if (img) {
        img.style.opacity = '0.45';
        img.alt = `${product.name} in ${variant.colorName}`;
        img.dataset.variantTarget = `${variant.images[0]}::${variant.colorName}`;
        applyVariantColorToImg(img, variant.images[0], variant.colorName, variant.colorCode);
      }

      const colorLabel = card.querySelector('.card-color-name');
      if (colorLabel) colorLabel.textContent = variant.colorName;

      const sizesLabel = card.querySelector('.card-sizes-list');
      if (sizesLabel) sizesLabel.textContent = (variant.availableSizes || ['Standard']).join(', ');

      const stockInfo = getStockBadge(variant.stock);
      const stockBadge = card.querySelector('.stock-badge');
      if (stockBadge) {
        stockBadge.className = `stock-badge ${stockInfo.cls}`;
        stockBadge.textContent = stockInfo.text;
      }

      const addBtn = card.querySelector('.add-to-cart-btn');
      if (addBtn) {
        addBtn.disabled = variant.stock <= 0;
        addBtn.innerHTML = `<i data-lucide="shopping-bag" style="width:15px;height:15px;"></i> ${variant.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}`;
        refreshIcons();
      }

      const newHref = `product-details.html?id=${encodeURIComponent(product._id)}&color=${encodeURIComponent(variant.colorName)}`;
      card.querySelectorAll('.card-detail-link').forEach((link) => {
        link.setAttribute('href', newHref);
      });
      return;
    }

    const addBtn = event.target.closest('.add-to-cart-btn');
    if (addBtn) {
      event.preventDefault();
      event.stopPropagation();
      const card = addBtn.closest('.product-card');
      const product = cardProductRegistry.get(addBtn.dataset.id);
      if (!product || typeof window.addToCart !== 'function') return;
      const selectedColor = card?.dataset.selectedColor || product.variants[0]?.colorName;
      const variant = product.variants.find((v) => v.colorName === selectedColor) || product.variants[0];
      const defaultSize = variant?.availableSizes?.[0] || 'Standard';
      window.addToCart(product, 1, defaultSize, variant.colorName);
      return;
    }

    const wishBtn = event.target.closest('.wishlist-btn');
    if (wishBtn) {
      event.preventDefault();
      event.stopPropagation();
      const product = cardProductRegistry.get(wishBtn.dataset.id);
      if (!product) return;
      const saved = toggleWishlist(product);
      wishBtn.classList.toggle('active', saved);
      renderWishlistDrawer();
      return;
    }

    const quickBtn = event.target.closest('.quick-view-btn');
    if (quickBtn) {
      event.preventDefault();
      event.stopPropagation();
      const card = quickBtn.closest('.product-card');
      const product = cardProductRegistry.get(quickBtn.dataset.id);
      if (product) openQuickViewModal(product, card?.dataset.selectedColor);
    }
  });
}

function renderLoadingSkeletons(container, count = 4) {
  if (!container) return;
  container.innerHTML = Array.from({ length: count })
    .map(
      () => `
      <div class="skeleton-card" aria-hidden="true">
        <div class="skeleton-box" style="aspect-ratio:4/4.6;"></div>
        <div style="padding:18px;">
          <div class="skeleton-box" style="height:18px;width:75%;border-radius:6px;margin-bottom:10px;"></div>
          <div class="skeleton-box" style="height:14px;width:45%;border-radius:6px;margin-bottom:16px;"></div>
          <div class="skeleton-box" style="height:36px;width:100%;border-radius:8px;"></div>
        </div>
      </div>
    `
    )
    .join('');
}

function renderLoadingState(container, message = 'Loading...') {
  if (!container) return;
  container.innerHTML = `
    <div style="grid-column:1 / -1;text-align:center;padding:40px 20px;color:var(--text-secondary);">
      ${escapeHtml(message)}
    </div>
  `;
}

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

/* Global Interactive Shell: Theme Toggle, Search Overlay, Cart/Wishlist Drawers, Quick View, Scroll */
function closeAllOverlays() {
  document.getElementById('globalBackdrop')?.classList.remove('open');
  document.getElementById('cartDrawer')?.classList.remove('open');
  document.getElementById('wishlistDrawer')?.classList.remove('open');
  document.getElementById('searchOverlay')?.classList.remove('open');
  document.getElementById('quickViewModal')?.classList.remove('open');
}

function openDrawer(drawerId) {
  closeAllOverlays();
  document.getElementById('globalBackdrop')?.classList.add('open');
  document.getElementById(drawerId)?.classList.add('open');
}

function renderWishlistDrawer() {
  const body = document.getElementById('wishlistDrawerBody');
  if (!body) return;
  const list = getWishlist();

  if (list.length === 0) {
    body.innerHTML = `
      <div class="empty-state" style="padding:36px 18px;">
        <p style="color:var(--text-secondary);margin-bottom:16px;">Your wishlist is empty.</p>
        <a href="products.html" class="btn btn-primary btn-sm">Explore Collection</a>
      </div>
    `;
    return;
  }

  body.innerHTML = list
    .map(
      (item) => `
    <div style="display:flex;gap:14px;align-items:center;padding:12px 0;border-bottom:1px solid var(--border);">
      <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" style="width:64px;height:72px;object-fit:cover;border-radius:8px;" onerror="this.onerror=null;this.src='${PLACEHOLDER_IMAGE}';" />
      <div style="flex:1;">
        <a href="product-details.html?id=${encodeURIComponent(item._id)}" style="font-weight:600;font-size:0.9rem;display:block;">${escapeHtml(item.name)}</a>
        <span style="font-size:0.84rem;color:var(--text-secondary);">${formatCurrency(item.price)}</span>
      </div>
      <button type="button" class="btn btn-ghost btn-sm remove-wish-btn" data-id="${escapeHtml(item._id)}" aria-label="Remove">&times;</button>
    </div>
  `
    )
    .join('');

  body.querySelectorAll('.remove-wish-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = getWishlist().filter((w) => w._id !== btn.dataset.id);
      saveWishlist(next);
      renderWishlistDrawer();
    });
  });
}

function openQuickViewModal(product, initialColor = null) {
  const modal = document.getElementById('quickViewModal');
  if (!modal) return;

  let activeVariant =
    product.variants.find((v) => v.colorName === initialColor) || product.variants[0];
  let selectedSize = activeVariant.availableSizes[0] || 'Standard';

  const renderModal = () => {
    const price = getEffectivePrice(product, activeVariant);
    modal.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;padding:28px;position:relative;">
        <button type="button" id="closeQuickViewBtn" class="icon-btn" style="position:absolute;top:16px;right:16px;" aria-label="Close">
          <i data-lucide="x" style="width:18px;height:18px;"></i>
        </button>
        <div style="border-radius:16px;overflow:hidden;border:1px solid var(--border);aspect-ratio:4/4.6;">
          <img
            src="${escapeHtml(activeVariant.images[0])}"
            data-variant-src="${escapeHtml(activeVariant.images[0])}"
            data-variant-color="${escapeHtml(activeVariant.colorName)}"
            data-variant-hex="${escapeHtml(activeVariant.colorCode)}"
            alt="${escapeHtml(product.name)}"
            style="width:100%;height:100%;object-fit:cover;"
            onerror="this.onerror=null;this.src='${PLACEHOLDER_IMAGE}';"
          />
        </div>
        <div style="display:flex;flex-direction:column;justify-content:center;">
          <span class="section-eyebrow">${escapeHtml(product.category)}</span>
          <h2 style="font-family:'Cormorant Garamond',serif;font-size:1.85rem;margin-bottom:8px;">${escapeHtml(product.name)}</h2>
          <strong style="font-size:1.2rem;margin-bottom:14px;">${formatCurrency(price)}</strong>
          <p style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:18px;">${escapeHtml(product.description)}</p>
          <div style="margin-bottom:14px;">
            <span class="filter-label">Color: ${escapeHtml(activeVariant.colorName)}</span>
            <div class="swatch-row">
              ${product.variants
                .map(
                  (v) => `
                <button type="button" class="swatch-btn qv-swatch ${v.colorName === activeVariant.colorName ? 'active' : ''}" data-color="${escapeHtml(v.colorName)}" style="background:${escapeHtml(v.colorCode)};"></button>
              `
                )
                .join('')}
            </div>
          </div>
          <div style="margin-bottom:20px;">
            <span class="filter-label">Size</span>
            <div class="selector-pills">
              ${activeVariant.availableSizes
                .map(
                  (sz) => `
                <button type="button" class="pill-btn qv-size ${sz === selectedSize ? 'active' : ''}" data-size="${escapeHtml(sz)}">${escapeHtml(sz)}</button>
              `
                )
                .join('')}
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" id="qvAddBtn" class="btn btn-primary" ${activeVariant.stock <= 0 ? 'disabled' : ''}>
              ${activeVariant.stock <= 0 ? 'Out of Stock' : 'Add to Bag'}
            </button>
            <a href="product-details.html?id=${encodeURIComponent(product._id)}&color=${encodeURIComponent(activeVariant.colorName)}" class="btn btn-secondary">
              Full Details
            </a>
          </div>
        </div>
      </div>
    `;

    modal.querySelector('#closeQuickViewBtn')?.addEventListener('click', closeAllOverlays);
    modal.querySelectorAll('.qv-swatch').forEach((b) => {
      b.addEventListener('click', () => {
        activeVariant = product.variants.find((v) => v.colorName === b.dataset.color) || activeVariant;
        selectedSize = activeVariant.availableSizes[0] || 'Standard';
        renderModal();
      });
    });
    modal.querySelectorAll('.qv-size').forEach((b) => {
      b.addEventListener('click', () => {
        selectedSize = b.dataset.size;
        renderModal();
      });
    });
    modal.querySelector('#qvAddBtn')?.addEventListener('click', () => {
      if (window.addToCart(product, 1, selectedSize, activeVariant.colorName)) {
        closeAllOverlays();
        openDrawer('cartDrawer');
      }
    });
    hydrateVariantImages(modal);
    refreshIcons();
  };

  renderModal();
  openDrawer('quickViewModal');
}

function injectGlobalChrome() {
  if (!document.getElementById('scrollProgress')) {
    const prog = document.createElement('div');
    prog.id = 'scrollProgress';
    prog.className = 'scroll-progress';
    document.body.prepend(prog);
  }

  if (!document.getElementById('globalBackdrop')) {
    document.body.insertAdjacentHTML(
      'beforeend',
      `
      <div class="overlay-backdrop" id="globalBackdrop"></div>

      <div class="search-overlay" id="searchOverlay" role="dialog" aria-label="Search Winterwear">
        <div class="container" style="max-width:780px;">
          <div style="display:flex;align-items:center;gap:12px;">
            <div class="search-box" style="flex:1;">
              <i data-lucide="search"></i>
              <input type="text" id="globalSearchInput" class="search-input" placeholder="Search puffer jackets, wool coats, merino sweaters..." />
            </div>
            <button type="button" id="globalSearchGoBtn" class="btn btn-primary">Search</button>
            <button type="button" id="closeSearchBtn" class="icon-btn" aria-label="Close Search"><i data-lucide="x"></i></button>
          </div>
          <div id="globalSearchResults" style="margin-top:14px;display:grid;gap:8px;max-height:320px;overflow-y:auto;"></div>
        </div>
      </div>

      <aside class="side-drawer" id="cartDrawer" aria-label="Shopping Bag Drawer">
        <div class="drawer-header">
          <h3 style="font-family:'Cormorant Garamond',serif;font-size:1.5rem;">Shopping Bag</h3>
          <button type="button" id="closeCartDrawerBtn" class="icon-btn" aria-label="Close Bag"><i data-lucide="x"></i></button>
        </div>
        <div class="drawer-body" id="cartDrawerBody"></div>
        <div class="drawer-footer" id="cartDrawerFooter"></div>
      </aside>

      <aside class="side-drawer" id="wishlistDrawer" aria-label="Wishlist Drawer">
        <div class="drawer-header">
          <h3 style="font-family:'Cormorant Garamond',serif;font-size:1.5rem;">Saved Wishlist</h3>
          <button type="button" id="closeWishlistDrawerBtn" class="icon-btn" aria-label="Close Wishlist"><i data-lucide="x"></i></button>
        </div>
        <div class="drawer-body" id="wishlistDrawerBody"></div>
      </aside>

      <div class="modal-dialog" id="quickViewModal" role="dialog" aria-label="Product Quick View"></div>

      <button type="button" id="backToTopBtn" class="back-to-top" aria-label="Back to top">
        <i data-lucide="arrow-up" style="width:18px;height:18px;"></i>
      </button>
      `
    );
  }

  document.getElementById('globalBackdrop')?.addEventListener('click', closeAllOverlays);
  document.getElementById('closeCartDrawerBtn')?.addEventListener('click', closeAllOverlays);
  document.getElementById('closeWishlistDrawerBtn')?.addEventListener('click', closeAllOverlays);
  document.getElementById('closeSearchBtn')?.addEventListener('click', closeAllOverlays);

  document.getElementById('openSearchBtn')?.addEventListener('click', () => {
    openDrawer('searchOverlay');
    setTimeout(() => document.getElementById('globalSearchInput')?.focus(), 120);
  });

  const submitGlobalSearch = () => {
    const q = document.getElementById('globalSearchInput')?.value.trim();
    if (q) {
      window.location.href = `products.html?search=${encodeURIComponent(q)}`;
    } else {
      window.location.href = 'products.html';
    }
  };

  let searchTimer;
  document.getElementById('globalSearchGoBtn')?.addEventListener('click', submitGlobalSearch);
  document.getElementById('globalSearchInput')?.addEventListener('input', (e) => {
    const q = e.target.value.trim();
    const resultsBox = document.getElementById('globalSearchResults');
    if (!resultsBox) return;
    clearTimeout(searchTimer);
    if (q.length < 2) {
      resultsBox.innerHTML = '';
      return;
    }
    searchTimer = setTimeout(async () => {
      try {
        const res = await apiRequest(`/products/search?q=${encodeURIComponent(q)}`);
        const items = (res.products || []).slice(0, 5);
        if (items.length === 0) {
          resultsBox.innerHTML = `<p style="font-size:0.85rem;color:var(--text-secondary);padding:8px 4px;">No matching pieces found for "${escapeHtml(q)}".</p>`;
          return;
        }
        resultsBox.innerHTML = items
          .map((p) => {
            const v = p.variants?.[0];
            const price = getEffectivePrice(p, v);
            return `
              <a href="product-details.html?id=${encodeURIComponent(p._id)}" style="display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:10px;border:1px solid var(--border);background:var(--bg-main);">
                <img src="${escapeHtml(v?.images?.[0] || PLACEHOLDER_IMAGE)}" alt="${escapeHtml(p.name)}" style="width:44px;height:50px;object-fit:cover;border-radius:6px;" />
                <div style="flex:1;">
                  <strong style="font-size:0.88rem;display:block;">${escapeHtml(p.name)}</strong>
                  <small style="color:var(--text-secondary);">${escapeHtml(p.category)}</small>
                </div>
                <strong style="font-size:0.86rem;">${formatCurrency(price)}</strong>
              </a>
            `;
          })
          .join('');
      } catch {
        resultsBox.innerHTML = '';
      }
    }, 240);
  });
  document.getElementById('globalSearchInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitGlobalSearch();
    if (e.key === 'Escape') closeAllOverlays();
  });

  document.getElementById('openWishlistBtn')?.addEventListener('click', () => {
    renderWishlistDrawer();
    openDrawer('wishlistDrawer');
  });

  document.getElementById('openCartDrawerBtn')?.addEventListener('click', (e) => {
    if (window.location.pathname.includes('cart.html')) return;
    e.preventDefault();
    if (typeof window.renderCartDrawer === 'function') window.renderCartDrawer();
    openDrawer('cartDrawer');
  });

  // Theme Toggle
  const themeBtn = document.getElementById('themeToggleBtn');
  const syncThemeIcon = () => {
    if (!themeBtn) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    themeBtn.innerHTML = `<i data-lucide="${isDark ? 'sun' : 'moon'}" style="width:17px;height:17px;"></i>`;
    themeBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    refreshIcons();
  };
  syncThemeIcon();

  themeBtn?.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
    syncThemeIcon();
  });

  // Scroll Progress, Sticky Navbar Elevation, Back-to-Top, and Hero Parallax
  const backTopBtn = document.getElementById('backToTopBtn');
  const heroImg = document.getElementById('heroParallaxImg');
  const navWrap = document.getElementById('siteNavbar');

  const syncScrollState = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    const prog = document.getElementById('scrollProgress');
    if (prog) prog.style.width = `${pct}%`;

    if (navWrap) {
      navWrap.classList.toggle('scrolled', scrollTop > 24);
    }

    if (backTopBtn) {
      backTopBtn.classList.toggle('visible', scrollTop > 420);
    }

    if (heroImg && scrollTop < 700) {
      heroImg.style.transform = `translateY(${scrollTop * 0.08}px) scale(1.03)`;
    }
  };

  syncScrollState();
  window.addEventListener('scroll', syncScrollState, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllOverlays();
  });

  backTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

function initScrollReveal() {
  const elements = document.querySelectorAll('.reveal');
  if (!elements.length) return;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || typeof IntersectionObserver !== 'function') {
    elements.forEach((el) => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
  );

  elements.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      el.classList.add('visible');
    } else {
      el.classList.add('animate-ready');
      observer.observe(el);
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const menuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');

  menuBtn?.addEventListener('click', () => {
    navLinks?.classList.toggle('open');
  });

  injectGlobalChrome();
  updateWishlistBadge();
  initScrollReveal();
  refreshIcons();
});

window.API_BASE = API_BASE;
window.PLACEHOLDER_IMAGE = PLACEHOLDER_IMAGE;
window.apiRequest = apiRequest;
window.formatCurrency = formatCurrency;
window.escapeHtml = escapeHtml;
window.showToast = showToast;
window.getStockBadge = getStockBadge;
window.getEffectivePrice = getEffectivePrice;
window.createProductCardHTML = createProductCardHTML;
window.bindProductCardActions = bindProductCardActions;
window.renderLoadingSkeletons = renderLoadingSkeletons;
window.renderLoadingState = renderLoadingState;
window.refreshIcons = refreshIcons;
window.openDrawer = openDrawer;
window.closeAllOverlays = closeAllOverlays;
window.applyVariantColorToImg = applyVariantColorToImg;
window.hydrateVariantImages = hydrateVariantImages;
window.getAuthToken = getAuthToken;
window.setAuthToken = setAuthToken;
window.clearAuthToken = clearAuthToken;
window.sanitizeRedirect = sanitizeRedirect;
window.saveAuthRedirect = saveAuthRedirect;
window.getAuthRedirect = getAuthRedirect;
window.clearAuthRedirect = clearAuthRedirect;
