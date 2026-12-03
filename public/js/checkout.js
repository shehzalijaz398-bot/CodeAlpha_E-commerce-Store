function redirectToCheckoutLogin() {
  if (window.saveAuthRedirect) window.saveAuthRedirect('checkout.html');
  window.location.replace('login.html?redirect=checkout.html');
}

async function loadMyOrders() {
  const section = document.getElementById('myOrdersSection');
  const list = document.getElementById('myOrdersList');
  if (!section || !list) return true;

  try {
    const data = await window.apiRequest('/orders/my-orders');
    const orders = data.orders || [];
    if (orders.length === 0) return true;

    section.hidden = false;
    list.innerHTML = orders
      .map(
        (order) => `
      <div class="card-panel" style="padding:18px 22px;">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:10px;">
          <div>
            <strong style="color:var(--text-primary);">Order #${window.escapeHtml(order.orderId)}</strong>
            <span style="display:block;font-size:0.84rem;color:var(--text-secondary);">
              Placed on ${new Date(order.createdAt).toLocaleDateString()} &bull; ${window.escapeHtml(order.paymentMethod)}
            </span>
          </div>
          <div style="text-align:right;">
            <strong style="color:var(--text-primary);">${window.formatCurrency(order.totalAmount)}</strong>
            <span style="display:block;font-size:0.82rem;color:var(--success);font-weight:600;">
              ${window.escapeHtml(order.orderStatus)}
            </span>
          </div>
        </div>
        <div style="font-size:0.86rem;color:var(--text-secondary);">
          ${order.items
            .map(
              (i) =>
                `${window.escapeHtml(i.name)} (${window.escapeHtml(i.selectedSize || 'Standard')}, ${window.escapeHtml(i.selectedColor || 'Default')}) &times; ${i.quantity}`
            )
            .join(', ')}
        </div>
      </div>
    `
      )
      .join('');
    return true;
  } catch (err) {
    if (err.status === 401) {
      return false;
    }
    return true;
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('checkoutContainer');
  if (!container) return;

  window.renderLoadingState(container, 'Verifying your checkout session...');

  const user = await window.fetchCurrentUser();
  if (!user) {
    const netErr = window.getLastSessionError && window.getLastSessionError();
    if (netErr && netErr.isNetworkError) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i data-lucide="wifi-off"></i></div>
          <h2 style="margin-bottom:8px;">Unable to verify session</h2>
          <p style="color:var(--text-secondary);margin-bottom:20px;">${window.escapeHtml(netErr.message)}</p>
          <button type="button" class="btn btn-primary" onclick="window.location.reload()">Retry</button>
        </div>
      `;
      window.refreshIcons();
      return;
    }

    redirectToCheckoutLogin();
    return;
  }

  const ordersOk = await loadMyOrders();
  if (!ordersOk) {
    redirectToCheckoutLogin();
    return;
  }

  if (typeof window.syncCartWithServer === 'function') {
    await window.syncCartWithServer();
  }

  const cart = window.getCart();
  if (cart.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><i data-lucide="shopping-bag"></i></div>
        <h2 style="margin-bottom:8px;">Your shopping bag is empty</h2>
        <p style="color:var(--text-secondary);margin-bottom:20px;">
          Add winterwear pieces to your bag before proceeding to checkout.
        </p>
        <a href="products.html" class="btn btn-primary">Browse Winter Collection</a>
      </div>
    `;
    window.refreshIcons();
    return;
  }

  const { subtotal, shippingFee: baseShippingFee, total: baseTotal } = window.calculateCartTotals(cart);
  let appliedPromo = { code: '', discountAmount: 0, shippingFee: baseShippingFee, totalAmount: baseTotal };

  container.innerHTML = `
    <div class="checkout-steps" aria-label="Checkout progress">
      <a href="cart.html" class="checkout-step done">
        <span class="step-num">1</span>
        <span>Shopping Bag</span>
      </a>
      <span class="step-divider" aria-hidden="true"></span>
      <span class="checkout-step active">
        <span class="step-num">2</span>
        <span>Shipping &amp; Payment</span>
      </span>
      <span class="step-divider" aria-hidden="true"></span>
      <span class="checkout-step">
        <span class="step-num">3</span>
        <span>Confirmation</span>
      </span>
    </div>

    <div class="checkout-layout">
      <div class="card-panel">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px;flex-wrap:wrap;">
          <h2 style="font-size:1.35rem;font-weight:700;color:var(--text-primary);">Shipping Details</h2>
          <span class="user-pill">
            <i data-lucide="shield-check" style="width:14px;height:14px;"></i>
            Signed in as ${window.escapeHtml(user.name)}
          </span>
        </div>
        <div id="checkoutAlert" class="alert alert-error" role="alert"></div>
        <form id="checkoutForm" novalidate>
          <div class="form-row-2">
            <div class="form-group">
              <label for="fullName" class="form-label">Full Name</label>
              <input type="text" id="fullName" class="form-control" value="${window.escapeHtml(user.name)}" autocomplete="name" required />
            </div>
            <div class="form-group">
              <label for="email" class="form-label">Email Address</label>
              <input type="email" id="email" class="form-control" value="${window.escapeHtml(user.email)}" autocomplete="email" required />
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label for="phone" class="form-label">Phone Number</label>
              <input type="tel" id="phone" class="form-control" placeholder="+92 300 1234567" autocomplete="tel" required />
            </div>
            <div class="form-group">
              <label for="city" class="form-label">City</label>
              <input type="text" id="city" class="form-control" placeholder="Islamabad" autocomplete="address-level2" required />
            </div>
          </div>
          <div class="form-group">
            <label for="address" class="form-label">Street Address</label>
            <input type="text" id="address" class="form-control" placeholder="House 14, Street 6, F-7/2" autocomplete="street-address" required />
          </div>

          <div class="cod-banner">
            <div class="cod-banner-icon"><i data-lucide="banknote" style="width:18px;height:18px;"></i></div>
            <div>
              <strong style="font-size:0.92rem;display:block;color:var(--text-primary);">Payment Method: Cash on Delivery (COD)</strong>
              <span style="font-size:0.82rem;color:var(--text-secondary);">Pay in cash when your winter parcel arrives at your doorstep.</span>
            </div>
          </div>

          <button type="submit" id="placeOrderBtn" class="btn btn-primary btn-full btn-lg">
            Place Order &bull; ${window.formatCurrency(baseTotal)}
          </button>
        </form>
      </div>

      <aside class="card-panel checkout-summary-sticky">
        <h2 style="font-size:1.35rem;font-weight:700;margin-bottom:18px;color:var(--text-primary);">Order Summary</h2>
        <div style="display:flex;flex-direction:column;gap:14px;margin-bottom:18px;border-bottom:1px solid var(--border);padding-bottom:16px;">
          ${cart
            .map(
              (item) => `
            <div style="display:flex;align-items:center;gap:12px;font-size:0.88rem;">
              <img
                src="${window.escapeHtml(item.image || window.PLACEHOLDER_IMAGE)}"
                data-variant-src="${window.escapeHtml(item.image || window.PLACEHOLDER_IMAGE)}"
                data-variant-color="${window.escapeHtml(item.selectedColor || 'Default')}"
                data-variant-hex="${window.escapeHtml(item.colorCode || '#171717')}"
                alt="${window.escapeHtml(item.name)}"
                style="width:52px;height:58px;object-fit:cover;border-radius:8px;border:1px solid var(--border);flex-shrink:0;"
                onerror="this.onerror=null;this.src='${window.PLACEHOLDER_IMAGE}';"
              />
              <div style="flex:1;min-width:0;">
                <strong style="display:block;font-size:0.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${window.escapeHtml(item.name)}</strong>
                <small style="color:var(--text-secondary);">${window.escapeHtml(item.selectedColor || 'Default')} &bull; ${window.escapeHtml(item.selectedSize || 'Standard')} &times; ${item.quantity}</small>
              </div>
              <strong style="flex-shrink:0;">${window.formatCurrency(item.price * item.quantity)}</strong>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="promo-row">
          <input type="text" id="promoCodeInput" class="form-control" placeholder="Promo code (WINTER10, VIP15, FREESHIP)" aria-label="Promo code" />
          <button type="button" id="applyPromoBtn" class="btn btn-secondary btn-sm">Apply</button>
        </div>
        <div id="promoStatusMsg" style="font-size:0.8rem;margin-bottom:14px;min-height:18px;"></div>

        <div class="summary-row">
          <span>Subtotal</span>
          <span>${window.formatCurrency(subtotal)}</span>
        </div>
        <div class="summary-row" id="promoDiscountRow" hidden>
          <span>Discount (<span id="promoDiscountLabel"></span>)</span>
          <span style="color:var(--success);font-weight:600;" id="promoDiscountValue">-PKR 0</span>
        </div>
        <div class="summary-row">
          <span>Shipping</span>
          <span id="summaryShippingValue">${baseShippingFee === 0 ? 'Free' : window.formatCurrency(baseShippingFee)}</span>
        </div>
        <div class="summary-total">
          <span>Total</span>
          <span id="summaryTotalValue">${window.formatCurrency(baseTotal)}</span>
        </div>
      </aside>
    </div>
  `;

  const form = document.getElementById('checkoutForm');
  const alertBox = document.getElementById('checkoutAlert');
  const placeOrderBtn = document.getElementById('placeOrderBtn');
  const promoInput = document.getElementById('promoCodeInput');
  const applyPromoBtn = document.getElementById('applyPromoBtn');
  const promoStatusMsg = document.getElementById('promoStatusMsg');
  const promoDiscountRow = document.getElementById('promoDiscountRow');
  const promoDiscountLabel = document.getElementById('promoDiscountLabel');
  const promoDiscountValue = document.getElementById('promoDiscountValue');
  const summaryShippingValue = document.getElementById('summaryShippingValue');
  const summaryTotalValue = document.getElementById('summaryTotalValue');
  let isSubmitting = false;

  const syncSummaryTotals = () => {
    if (appliedPromo.discountAmount > 0) {
      promoDiscountRow.hidden = false;
      promoDiscountLabel.textContent = appliedPromo.code;
      promoDiscountValue.textContent = `-${window.formatCurrency(appliedPromo.discountAmount)}`;
    } else {
      promoDiscountRow.hidden = true;
    }
    summaryShippingValue.textContent =
      appliedPromo.shippingFee === 0 ? 'Free' : window.formatCurrency(appliedPromo.shippingFee);
    summaryTotalValue.textContent = window.formatCurrency(appliedPromo.totalAmount);
    placeOrderBtn.textContent = `Place Order • ${window.formatCurrency(appliedPromo.totalAmount)}`;
  };

  applyPromoBtn?.addEventListener('click', async () => {
    const code = promoInput.value.trim().toUpperCase();
    if (!code) {
      appliedPromo = { code: '', discountAmount: 0, shippingFee: baseShippingFee, totalAmount: baseTotal };
      promoStatusMsg.textContent = '';
      syncSummaryTotals();
      return;
    }

    applyPromoBtn.disabled = true;
    applyPromoBtn.textContent = '...';
    try {
      const res = await window.apiRequest('/orders/validate-promo', {
        method: 'POST',
        body: JSON.stringify({ promoCode: code, subtotal }),
      });
      appliedPromo = {
        code: res.promoCode,
        discountAmount: res.discountAmount,
        shippingFee: res.shippingFee,
        totalAmount: res.totalAmount,
      };
      promoStatusMsg.style.color = 'var(--success)';
      promoStatusMsg.textContent = res.message;
      syncSummaryTotals();
    } catch (err) {
      appliedPromo = { code: '', discountAmount: 0, shippingFee: baseShippingFee, totalAmount: baseTotal };
      promoStatusMsg.style.color = 'var(--danger)';
      promoStatusMsg.textContent = err.message || 'Invalid promo code.';
      syncSummaryTotals();
    } finally {
      applyPromoBtn.disabled = false;
      applyPromoBtn.textContent = 'Apply';
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    alertBox.className = 'alert alert-error';
    alertBox.textContent = '';

    const shippingAddress = {
      fullName: document.getElementById('fullName').value.trim(),
      email: document.getElementById('email').value.trim(),
      phone: document.getElementById('phone').value.trim(),
      address: document.getElementById('address').value.trim(),
      city: document.getElementById('city').value.trim(),
    };

    if (!shippingAddress.fullName || !shippingAddress.email || !shippingAddress.phone || !shippingAddress.address || !shippingAddress.city) {
      alertBox.className = 'alert alert-error show';
      alertBox.textContent = 'Please fill in all shipping fields.';
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(shippingAddress.email)) {
      alertBox.className = 'alert alert-error show';
      alertBox.textContent = 'Please enter a valid email address.';
      return;
    }

    if (shippingAddress.phone.replace(/\D/g, '').length < 7) {
      alertBox.className = 'alert alert-error show';
      alertBox.textContent = 'Please enter a valid phone number.';
      return;
    }

    isSubmitting = true;
    placeOrderBtn.disabled = true;
    placeOrderBtn.textContent = 'Processing Order...';

    try {
      const liveCart = window.getCart();
      const payload = {
        items: liveCart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          selectedSize: item.selectedSize,
          selectedColor: item.selectedColor,
        })),
        shippingAddress,
        ...(appliedPromo.code ? { promoCode: appliedPromo.code } : {}),
      };

      const res = await window.apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      window.clearCart();
      window.showToast('Order placed successfully!');

      container.innerHTML = `
        <div class="checkout-steps" aria-label="Checkout progress">
          <span class="checkout-step done"><span class="step-num">1</span><span>Shopping Bag</span></span>
          <span class="step-divider" aria-hidden="true"></span>
          <span class="checkout-step done"><span class="step-num">2</span><span>Shipping &amp; Payment</span></span>
          <span class="step-divider" aria-hidden="true"></span>
          <span class="checkout-step active"><span class="step-num">3</span><span>Confirmation</span></span>
        </div>

        <div class="card-panel" style="max-width:660px;margin:0 auto;text-align:center;padding:44px 30px;">
          <div class="empty-state-icon" style="background:var(--success-soft);color:var(--success);border-color:var(--success);">
            <i data-lucide="check-circle-2"></i>
          </div>
          <h2 style="font-family:'Cormorant Garamond',serif;font-size:2rem;margin-bottom:8px;color:var(--text-primary);">Order Confirmed!</h2>
          <p style="color:var(--text-secondary);margin-bottom:22px;">
            Thank you for shopping with WINTERWEAR. Your order <strong>#${window.escapeHtml(res.order.orderId)}</strong> is now ${window.escapeHtml(res.order.orderStatus)}.
          </p>
          <div style="background:var(--bg-elevated);border:1px solid var(--border);border-radius:var(--radius-md);padding:18px;text-align:left;margin-bottom:24px;">
            <div class="summary-row"><span>Recipient</span><strong>${window.escapeHtml(res.order.shippingAddress.fullName)}</strong></div>
            <div class="summary-row"><span>Delivery Address</span><strong>${window.escapeHtml(res.order.shippingAddress.address)}, ${window.escapeHtml(res.order.shippingAddress.city)}</strong></div>
            <div class="summary-row"><span>Payment Method</span><strong>${window.escapeHtml(res.order.paymentMethod)}</strong></div>
            <div class="summary-row"><span>Items</span><strong>${res.order.items.reduce((sum, i) => sum + i.quantity, 0)} piece(s)</strong></div>
            <div class="summary-total" style="margin-top:8px;padding-top:10px;">
              <span>Total Amount</span>
              <span>${window.formatCurrency(res.order.totalAmount)}</span>
            </div>
          </div>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
            <a href="orders.html" class="btn btn-primary">Track &amp; Manage Order</a>
            <a href="products.html" class="btn btn-secondary">Continue Shopping</a>
          </div>
        </div>
      `;

      window.refreshIcons();
      await loadMyOrders();
    } catch (err) {
      if (err.status === 401) {
        window.showToast('Your session expired. Please sign in again.', 'error');
        redirectToCheckoutLogin();
        return;
      }
      isSubmitting = false;
      alertBox.className = 'alert alert-error show';
      alertBox.textContent = err.message || 'Unable to place order. Please try again.';
      placeOrderBtn.disabled = false;
      placeOrderBtn.textContent = `Place Order • ${window.formatCurrency(appliedPromo.totalAmount)}`;
    }
  });

  if (typeof window.hydrateVariantImages === 'function') window.hydrateVariantImages(container);
  window.refreshIcons();
});
