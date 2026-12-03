document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('productDetailsContainer');
  const reviewsSection = document.getElementById('reviewsSection');
  const reviewsContainer = document.getElementById('reviewsContainer');
  const relatedSection = document.getElementById('relatedSection');
  const relatedGrid = document.getElementById('relatedProductsGrid');

  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const productId = params.get('id');
  const requestedColor = params.get('color');

  if (!productId) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>Product not specified</h2>
        <p style="color:var(--text-secondary);margin:10px 0 20px;">Select a winter piece from our collection to view details.</p>
        <a href="products.html" class="btn btn-primary">Browse Collection</a>
      </div>
    `;
    return;
  }

  window.renderLoadingState(container, 'Loading winter piece details...');

  try {
    const data = await window.apiRequest(`/products/${encodeURIComponent(productId)}`);
    const product = data.product;
    const related = data.relatedProducts || [];
    const variants = Array.isArray(product.variants) && product.variants.length ? product.variants : [];

    let activeVariant =
      (requestedColor && variants.find((v) => v.colorName.toLowerCase() === requestedColor.toLowerCase())) ||
      variants[0];
    let selectedSize = activeVariant.availableSizes?.[0] || 'Standard';
    let selectedQty = activeVariant.stock > 0 ? 1 : 0;

    document.title = `${product.name} — WINTERWEAR`;

    const renderDetails = () => {
      const stockInfo = window.getStockBadge(activeVariant.stock);
      const outOfStock = activeVariant.stock <= 0;
      const effectivePrice = window.getEffectivePrice(product, activeVariant);
      const hasDiscount = effectivePrice < product.basePrice;
      const discountPct = hasDiscount
        ? Math.round(((product.basePrice - effectivePrice) / product.basePrice) * 100)
        : 0;
      const gallery = activeVariant.images?.length ? activeVariant.images : [window.PLACEHOLDER_IMAGE];
      const sizes = activeVariant.availableSizes?.length ? activeVariant.availableSizes : ['Standard'];

      if (!sizes.includes(selectedSize)) selectedSize = sizes[0];
      if (outOfStock) selectedQty = 0;
      else if (selectedQty < 1) selectedQty = 1;
      else if (selectedQty > activeVariant.stock) selectedQty = activeVariant.stock;

      container.innerHTML = `
        <div class="details-grid">
          <div>
            <div class="details-image-box" id="detailImageBox" title="Click to toggle zoom">
              <img
                id="mainDetailImg"
                src="${window.escapeHtml(gallery[0])}"
                data-variant-src="${window.escapeHtml(gallery[0])}"
                data-variant-color="${window.escapeHtml(activeVariant.colorName)}"
                data-variant-hex="${window.escapeHtml(activeVariant.colorCode)}"
                alt="${window.escapeHtml(product.name)} in ${window.escapeHtml(activeVariant.colorName)}"
                onerror="this.onerror=null;this.src='${window.PLACEHOLDER_IMAGE}';"
              />
            </div>
            ${
              gallery.length > 1
                ? `<div class="details-thumbs" id="detailThumbs">
                    ${gallery
                      .map(
                        (imgUrl, idx) => `
                      <button type="button" class="details-thumb ${idx === 0 ? 'active' : ''}" data-img="${window.escapeHtml(imgUrl)}">
                        <img src="${window.escapeHtml(imgUrl)}" alt="View ${idx + 1}" onerror="this.onerror=null;this.src='${window.PLACEHOLDER_IMAGE}';" />
                      </button>
                    `
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </div>

          <div>
            <span class="section-eyebrow">${window.escapeHtml(product.category)} &bull; ${window.escapeHtml(product.gender)}</span>
            <h1 class="details-title">${window.escapeHtml(product.name)}</h1>

            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px;">
              <span class="stock-badge ${stockInfo.cls}">${stockInfo.text}</span>
              ${
                product.reviewCount > 0 && product.rating > 0
                  ? `<span style="font-size:0.86rem;color:var(--text-secondary);">&#9733; ${Number(product.rating).toFixed(1)} (${product.reviewCount} verified reviews)</span>`
                  : ''
              }
            </div>

            <div style="display:flex;align-items:baseline;gap:12px;margin-bottom:18px;flex-wrap:wrap;">
              <span style="font-size:1.7rem;font-weight:800;">${window.formatCurrency(effectivePrice)}</span>
              ${hasDiscount ? `<span style="font-size:1.02rem;color:var(--text-secondary);text-decoration:line-through;">${window.formatCurrency(product.basePrice)}</span>` : ''}
              ${hasDiscount ? `<span class="badge-pill badge-sale">Save ${discountPct}%</span>` : ''}
            </div>

            <p style="color:var(--text-secondary);line-height:1.7;margin-bottom:22px;">
              ${window.escapeHtml(product.description)}
            </p>

            <!-- Color Variant Selector -->
            <div style="margin-bottom:18px;">
              <span class="filter-label">Color: <strong style="color:var(--text-primary);">${window.escapeHtml(activeVariant.colorName)}</strong></span>
              <div class="selector-pills" id="colorSelector">
                ${variants
                  .map(
                    (v) => `
                  <button
                    type="button"
                    class="pill-btn ${v.colorName === activeVariant.colorName ? 'active' : ''}"
                    data-color="${window.escapeHtml(v.colorName)}"
                  >
                    <span class="swatch-btn" style="background:${window.escapeHtml(v.colorCode)};width:14px;height:14px;pointer-events:none;"></span>
                    ${window.escapeHtml(v.colorName)}
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>

            <!-- Size Selector -->
            <div style="margin-bottom:24px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                <span class="filter-label" style="margin-bottom:0;">Size: <strong style="color:var(--text-primary);">${window.escapeHtml(selectedSize)}</strong></span>
                <button type="button" id="openSizeGuideBtn" class="btn btn-ghost btn-sm" style="padding:2px 8px;text-decoration:underline;">Size Guide</button>
              </div>
              <div class="selector-pills" id="sizeSelector">
                ${sizes
                  .map(
                    (sz) => `
                  <button
                    type="button"
                    class="pill-btn ${sz === selectedSize && !outOfStock ? 'active' : ''}"
                    data-size="${window.escapeHtml(sz)}"
                    ${outOfStock ? 'disabled' : ''}
                  >
                    ${window.escapeHtml(sz)}
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>

            <!-- Quantity + Add to Bag -->
            <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:24px;">
              <div class="qty-control">
                <button type="button" id="detailQtyDec" class="qty-btn" ${outOfStock ? 'disabled' : ''}>-</button>
                <span id="detailQtyVal" class="qty-value">${selectedQty}</span>
                <button type="button" id="detailQtyInc" class="qty-btn" ${outOfStock ? 'disabled' : ''}>+</button>
              </div>
              <button type="button" id="detailAddToCartBtn" class="btn btn-primary btn-lg" ${outOfStock ? 'disabled' : ''}>
                <i data-lucide="shopping-bag"></i>
                ${outOfStock ? 'Out of Stock' : 'Add to Bag'}
              </button>
            </div>

            <!-- Delivery & Material Specs -->
            <div class="card-panel" style="padding:18px 20px;display:grid;gap:10px;font-size:0.86rem;">
              <div style="display:flex;gap:10px;align-items:center;">
                <i data-lucide="truck"></i>
                <span>Free nationwide delivery over PKR 5,000 &bull; Cash on Delivery</span>
              </div>
              <div style="border-top:1px solid var(--border);padding-top:10px;display:grid;gap:6px;color:var(--text-secondary);">
                <div><strong style="color:var(--text-primary);">Material:</strong> ${window.escapeHtml(product.material)}</div>
                <div><strong style="color:var(--text-primary);">Care:</strong> ${window.escapeHtml(product.care)}</div>
                <div><strong style="color:var(--text-primary);">Thermal Rating:</strong> ${window.escapeHtml(product.warmthRating)}</div>
                <div><strong style="color:var(--text-primary);">Fit:</strong> ${window.escapeHtml(product.fit)}</div>
              </div>
            </div>
          </div>
        </div>
      `;

      // Zoom toggle
      const imgBox = document.getElementById('detailImageBox');
      imgBox?.addEventListener('click', () => {
        imgBox.classList.toggle('zoomed');
      });

      // Thumbnails
      document.getElementById('detailThumbs')?.addEventListener('click', (e) => {
        const thumb = e.target.closest('.details-thumb');
        if (!thumb) return;
        document.getElementById('mainDetailImg').src = thumb.dataset.img;
        document.querySelectorAll('.details-thumb').forEach((t) => t.classList.remove('active'));
        thumb.classList.add('active');
      });

      // Color variant switch
      document.getElementById('colorSelector')?.addEventListener('click', (e) => {
        const btn = e.target.closest('.pill-btn');
        if (!btn) return;
        const nextVariant = variants.find((v) => v.colorName === btn.dataset.color);
        if (!nextVariant) return;
        activeVariant = nextVariant;
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set('color', activeVariant.colorName);
        window.history.replaceState({}, '', nextUrl.toString());
        renderDetails();
      });

      // Size switch
      document.getElementById('sizeSelector')?.addEventListener('click', (e) => {
        const btn = e.target.closest('.pill-btn');
        if (!btn || btn.disabled) return;
        selectedSize = btn.dataset.size;
        renderDetails();
      });

      // Quantity & Add to Bag
      document.getElementById('detailQtyDec')?.addEventListener('click', () => {
        if (selectedQty > 1) {
          selectedQty -= 1;
          document.getElementById('detailQtyVal').textContent = String(selectedQty);
        }
      });

      document.getElementById('detailQtyInc')?.addEventListener('click', () => {
        if (selectedQty < activeVariant.stock) {
          selectedQty += 1;
          document.getElementById('detailQtyVal').textContent = String(selectedQty);
        } else {
          window.showToast(`Maximum available stock in ${activeVariant.colorName} is ${activeVariant.stock}.`, 'error');
        }
      });

      document.getElementById('detailAddToCartBtn')?.addEventListener('click', () => {
        if (window.addToCart(product, selectedQty, selectedSize, activeVariant.colorName)) {
          window.openDrawer('cartDrawer');
        }
      });

      document.getElementById('openSizeGuideBtn')?.addEventListener('click', () => {
        const modal = document.getElementById('quickViewModal');
        if (!modal) return;
        modal.innerHTML = `
          <div style="padding:28px;position:relative;">
            <button type="button" id="closeSizeGuideBtn" class="icon-btn" style="position:absolute;top:16px;right:16px;" aria-label="Close Size Guide">
              <i data-lucide="x" style="width:18px;height:18px;"></i>
            </button>
            <span class="section-eyebrow">WINTERWEAR Fit Reference</span>
            <h2 style="font-family:'Cormorant Garamond',serif;font-size:1.85rem;margin-bottom:14px;">Winter Outerwear &amp; Knitwear Size Guide</h2>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:16px;">Measurements in inches (garment flat lay, designed to accommodate winter layering).</p>
            <div style="overflow-x:auto;">
              <table style="width:100%;border-collapse:collapse;font-size:0.88rem;text-align:left;">
                <thead>
                  <tr style="border-bottom:1px solid var(--border-strong);">
                    <th style="padding:10px 8px;">Size</th>
                    <th style="padding:10px 8px;">Chest (in)</th>
                    <th style="padding:10px 8px;">Shoulder (in)</th>
                    <th style="padding:10px 8px;">Length (in)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style="border-bottom:1px solid var(--border);"><td style="padding:9px 8px;"><strong>XS</strong></td><td>36 - 38</td><td>16.5</td><td>25.5</td></tr>
                  <tr style="border-bottom:1px solid var(--border);"><td style="padding:9px 8px;"><strong>S</strong></td><td>38 - 40</td><td>17.5</td><td>26.5</td></tr>
                  <tr style="border-bottom:1px solid var(--border);"><td style="padding:9px 8px;"><strong>M</strong></td><td>40 - 42</td><td>18.5</td><td>27.5</td></tr>
                  <tr style="border-bottom:1px solid var(--border);"><td style="padding:9px 8px;"><strong>L</strong></td><td>42 - 44</td><td>19.5</td><td>28.5</td></tr>
                  <tr><td style="padding:9px 8px;"><strong>XL</strong></td><td>44 - 46</td><td>20.5</td><td>29.5</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        `;
        modal.querySelector('#closeSizeGuideBtn')?.addEventListener('click', window.closeAllOverlays);
        window.refreshIcons();
        window.openDrawer('quickViewModal');
      });

      window.hydrateVariantImages(container);
      window.refreshIcons();
    };

    renderDetails();

    const renderReviewsSection = async () => {
      if (!reviewsSection || !reviewsContainer) return;
      reviewsSection.hidden = false;
      const user = typeof window.fetchCurrentUser === 'function' ? await window.fetchCurrentUser() : null;
      const reviews = Array.isArray(product.reviews) ? product.reviews : [];
      let selectedRating = 5;

      const drawReviews = () => {
        const currentReturnUrl = encodeURIComponent(`product-details.html?id=${product._id}`);
        reviewsContainer.innerHTML = `
          <div class="reviews-grid">
            <div class="card-panel">
              <h3 style="font-size:1.1rem;font-weight:700;margin-bottom:10px;">Leave a Review</h3>
              ${
                user
                  ? `<form id="productReviewForm" novalidate>
                      <div class="form-group">
                        <span class="form-label">Your Rating</span>
                        <div class="star-picker" id="reviewStarPicker">
                          ${[1, 2, 3, 4, 5]
                            .map(
                              (n) => `
                            <button type="button" class="star-btn ${n <= selectedRating ? 'active' : ''}" data-star="${n}" aria-label="Rate ${n} stars">&#9733;</button>
                          `
                            )
                            .join('')}
                        </div>
                      </div>
                      <div class="form-group">
                        <label for="reviewComment" class="form-label">Your Experience</label>
                        <textarea id="reviewComment" class="form-control" rows="3" placeholder="Share fit, warmth, and fabric quality..." required></textarea>
                      </div>
                      <button type="submit" id="submitReviewBtn" class="btn btn-primary btn-sm">Submit Review</button>
                    </form>`
                  : `<p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:14px;">
                      Sign in to share your fit and warmth feedback with other shoppers.
                    </p>
                    <a href="login.html?redirect=${currentReturnUrl}" class="btn btn-secondary btn-sm">Sign In to Write a Review</a>`
              }
            </div>

            <div style="display:grid;gap:14px;">
              ${
                reviews.length === 0
                  ? `<div class="card-panel"><p style="color:var(--text-secondary);font-size:0.9rem;">No customer reviews yet. Be the first to review this piece.</p></div>`
                  : reviews
                      .map(
                        (rev) => `
                      <article class="card-panel review-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px;">
                          <strong>${window.escapeHtml(rev.userName)}</strong>
                          <span style="color:var(--accent-strong);font-size:0.92rem;">${'&#9733;'.repeat(rev.rating)}${'&#9734;'.repeat(5 - rev.rating)}</span>
                        </div>
                        <p style="font-size:0.9rem;color:var(--text-secondary);line-height:1.55;">${window.escapeHtml(rev.comment)}</p>
                        <small style="display:block;margin-top:8px;color:var(--text-secondary);opacity:0.8;">${new Date(rev.createdAt).toLocaleDateString()}</small>
                      </article>
                    `
                      )
                      .join('')
              }
            </div>
          </div>
        `;

        reviewsContainer.querySelectorAll('.star-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedRating = Number(btn.dataset.star);
            drawReviews();
          });
        });

        document.getElementById('productReviewForm')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const comment = document.getElementById('reviewComment').value.trim();
          const submitBtn = document.getElementById('submitReviewBtn');
          if (comment.length < 5) {
            window.showToast('Please write at least 5 characters.', 'error');
            return;
          }
          submitBtn.disabled = true;
          submitBtn.textContent = 'Posting...';
          try {
            const res = await window.apiRequest(`/products/${encodeURIComponent(product._id)}/reviews`, {
              method: 'POST',
              body: JSON.stringify({ rating: selectedRating, comment }),
            });
            product.reviews = res.reviews;
            product.rating = res.rating;
            product.reviewCount = res.reviewCount;
            window.showToast(res.message || 'Review submitted!');
            renderDetails();
            drawReviews();
          } catch (err) {
            window.showToast(err.message || 'Could not submit review.', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Review';
          }
        });
      };

      drawReviews();
    };

    await renderReviewsSection();

    if (related.length > 0 && relatedSection && relatedGrid) {
      relatedSection.hidden = false;
      relatedGrid.innerHTML = related.map(window.createProductCardHTML).join('');
      window.bindProductCardActions(relatedGrid, related);
      window.refreshIcons();
    }
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>Product not found</h2>
        <p style="color:var(--text-secondary);margin:10px 0 20px;">${window.escapeHtml(err.message)}</p>
        <a href="products.html" class="btn btn-primary">Return to Collection</a>
      </div>
    `;
  }
});
