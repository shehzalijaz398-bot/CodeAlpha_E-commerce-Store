const ORDER_STAGES = ['Processing', 'Confirmed', 'Shipped', 'Delivered'];

function renderOrderTimeline(status) {
  if (status === 'Cancelled') {
    return `
      <div class="order-cancelled-pill">
        <i data-lucide="x-circle" style="width:15px;height:15px;"></i>
        Order Cancelled &mdash; Inventory Restored
      </div>
    `;
  }

  const activeIdx = Math.max(0, ORDER_STAGES.indexOf(status));
  return `
    <div class="order-timeline" aria-label="Order status timeline">
      ${ORDER_STAGES.map((stage, idx) => {
        const cls = idx < activeIdx ? 'done' : idx === activeIdx ? 'active' : '';
        return `
          <div class="timeline-step ${cls}">
            <span class="timeline-dot"></span>
            <span>${stage}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('ordersPageContent');
  if (!container) return;

  window.renderLoadingState(container, 'Loading your orders...');

  const user = await window.fetchCurrentUser();
  if (!user) {
    const netErr = window.getLastSessionError && window.getLastSessionError();
    if (netErr && netErr.isNetworkError) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i data-lucide="wifi-off"></i></div>
          <h2 style="margin-bottom:8px;">Unable to load orders</h2>
          <p style="color:var(--text-secondary);margin-bottom:20px;">${window.escapeHtml(netErr.message)}</p>
          <button type="button" class="btn btn-primary" onclick="window.location.reload()">Retry</button>
        </div>
      `;
      window.refreshIcons();
      return;
    }

    if (window.saveAuthRedirect) window.saveAuthRedirect('orders.html');
    window.location.replace('login.html?redirect=orders.html');
    return;
  }

  let allOrders = [];
  let filterQuery = '';
  let statusFilter = 'all';

  const renderOrders = () => {
    const filtered = allOrders.filter((o) => {
      const matchesStatus = statusFilter === 'all' || o.orderStatus === statusFilter;
      const q = filterQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        o.orderId.toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });

    if (allOrders.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i data-lucide="package"></i></div>
          <h2 style="margin-bottom:8px;">No orders placed yet</h2>
          <p style="color:var(--text-secondary);margin-bottom:20px;">
            Once you place an order, you can track delivery status and manage it here.
          </p>
          <a href="products.html" class="btn btn-primary">Explore Winter Collection</a>
        </div>
      `;
      window.refreshIcons();
      return;
    }

    container.innerHTML = `
      <div class="toolbar" style="margin-bottom: 24px;">
        <div class="search-box">
          <i data-lucide="search"></i>
          <input
            type="text"
            id="orderSearchInput"
            class="search-input"
            value="${window.escapeHtml(filterQuery)}"
            placeholder="Search by Order ID (e.g. ORD-...) or product name..."
          />
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${['all', 'Processing', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled']
            .map(
              (st) => `
            <button
              type="button"
              class="btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'} order-status-tab"
              data-status="${st}"
            >
              ${st === 'all' ? `All (${allOrders.length})` : st}
            </button>
          `
            )
            .join('')}
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state"><p style="color:var(--text-secondary);">No orders match your filter.</p></div>`
          : `<div style="display:grid;gap:20px;">
              ${filtered
                .map(
                  (order) => `
                <article class="card-panel order-card">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:14px;padding-bottom:16px;border-bottom:1px solid var(--border);">
                    <div>
                      <span class="section-eyebrow" style="margin-bottom:4px;">Order #${window.escapeHtml(order.orderId)}</span>
                      <div style="font-size:0.86rem;color:var(--text-secondary);">
                        Placed ${new Date(order.createdAt).toLocaleString()} &bull; ${window.escapeHtml(order.paymentMethod)}
                        ${order.promoCode ? `&bull; Promo: <strong>${window.escapeHtml(order.promoCode)}</strong>` : ''}
                      </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
                      <strong style="font-size:1.12rem;">${window.formatCurrency(order.totalAmount)}</strong>
                      ${
                        order.orderStatus === 'Processing'
                          ? `<button type="button" class="btn btn-danger btn-sm cancel-order-btn" data-order-id="${window.escapeHtml(order.orderId)}">Cancel Order</button>`
                          : ''
                      }
                    </div>
                  </div>

                  ${renderOrderTimeline(order.orderStatus)}

                  <div style="display:grid;gap:10px;margin-top:16px;">
                    ${order.items
                      .map(
                        (item) => `
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:0.88rem;">
                        <div style="display:flex;align-items:center;gap:12px;">
                          <img
                            src="${window.escapeHtml(item.image || window.PLACEHOLDER_IMAGE)}"
                            alt="${window.escapeHtml(item.name)}"
                            style="width:48px;height:54px;object-fit:cover;border-radius:8px;border:1px solid var(--border);"
                            onerror="this.onerror=null;this.src='${window.PLACEHOLDER_IMAGE}';"
                          />
                          <div>
                            <strong style="display:block;">${window.escapeHtml(item.name)}</strong>
                            <small style="color:var(--text-secondary);">${window.escapeHtml(item.selectedColor || 'Default')} &bull; ${window.escapeHtml(item.selectedSize || 'Standard')} &times; ${item.quantity}</small>
                          </div>
                        </div>
                        <strong>${window.formatCurrency(item.price * item.quantity)}</strong>
                      </div>
                    `
                      )
                      .join('')}
                  </div>

                  <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;font-size:0.84rem;color:var(--text-secondary);">
                    <span>Ship to: <strong style="color:var(--text-primary);">${window.escapeHtml(order.shippingAddress.fullName)}</strong>, ${window.escapeHtml(order.shippingAddress.address)}, ${window.escapeHtml(order.shippingAddress.city)}</span>
                    ${
                      order.discountAmount > 0
                        ? `<span>Saved <strong>${window.formatCurrency(order.discountAmount)}</strong></span>`
                        : ''
                    }
                  </div>
                </article>
              `
                )
                .join('')}
            </div>`
      }
    `;

    document.getElementById('orderSearchInput')?.addEventListener('input', (e) => {
      filterQuery = e.target.value;
      renderOrders();
      const input = document.getElementById('orderSearchInput');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });

    container.querySelectorAll('.order-status-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.dataset.status;
        renderOrders();
      });
    });

    container.querySelectorAll('.cancel-order-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const orderId = btn.dataset.orderId;
        btn.disabled = true;
        btn.textContent = 'Cancelling...';
        try {
          const res = await window.apiRequest(`/orders/${encodeURIComponent(orderId)}/cancel`, {
            method: 'PATCH',
          });
          allOrders = allOrders.map((o) => (o.orderId === orderId ? res.order : o));
          window.showToast(res.message || 'Order cancelled.');
          renderOrders();
        } catch (err) {
          window.showToast(err.message || 'Could not cancel order.', 'error');
          btn.disabled = false;
          btn.textContent = 'Cancel Order';
        }
      });
    });

    window.refreshIcons();
  };

  try {
    const res = await window.apiRequest('/orders/my-orders');
    allOrders = res.orders || [];
    renderOrders();
  } catch (err) {
    if (err.status === 401) {
      if (window.saveAuthRedirect) window.saveAuthRedirect('orders.html');
      window.location.replace('login.html?redirect=orders.html');
      return;
    }
    container.innerHTML = `<div class="empty-state"><p style="color:var(--danger);">${window.escapeHtml(err.message)}</p></div>`;
  }
});
