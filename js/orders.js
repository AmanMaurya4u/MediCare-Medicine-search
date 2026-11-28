/**
 * MediCare Orders & Simulated Tracking Module
 * Powers order-success.html, my-orders.html, and order-details.html.
 */
window.MediCareOrders = (function ($) {
  const S = window.MediCareStorage;

  function statusBadgeClass(status) {
    if (status === 'Delivered') return 'badge-green';
    if (status === 'Cancelled (Demo)') return 'badge-error';
    if (status === 'Order Placed') return 'badge-warning';
    return 'badge-blue';
  }

  function getOrderBucket(order) {
    if (order.status === 'Delivered') return 'Delivered';
    if (order.status === 'Cancelled (Demo)') return 'Cancelled (Demo)';
    if (order.status === 'Order Placed') return 'Pending';
    return 'Processing';
  }

  function renderOrderSuccessPage() {
    const $container = $('#orderSuccessContainer');
    if (!$container.length) return;

    const params = new URLSearchParams(window.location.search);
    const orderId = params.get('orderId');
    const orders = S.getOrders();
    const order = (orderId ? S.getOrderById(orderId) : null) || orders[0];

    if (!order) {
      $container.html(`
        <div class="empty-state">
          <h2>No recent demo order found</h2>
          <p class="text-muted">Place a demo order from the store to view your confirmation.</p>
          <a href="shop.html" class="btn btn-primary">Browse Products</a>
        </div>
      `);
      return;
    }

    const itemsRows = order.items
      .map(
        (item) => `
          <tr>
            <td>${S.escapeHtml(item.name)} <span class="text-muted">(${S.escapeHtml(item.unit)})</span></td>
            <td>${item.quantity}</td>
            <td>${S.formatINR(item.price)}</td>
            <td><strong>${S.formatINR(item.subtotal)}</strong></td>
          </tr>
        `
      )
      .join('');

    $container.html(`
      <div class="surface-card" style="max-width:860px;margin:0 auto;">
        <div style="text-align:center;padding-bottom:22px;border-bottom:1px solid var(--color-border);margin-bottom:22px;">
          <div style="width:64px;height:64px;border-radius:50%;background:var(--color-primary-light);color:var(--color-primary-dark);font-size:2rem;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px;">✓</div>
          <h1 style="font-size:1.75rem;margin-bottom:6px;">Your Order Has Been Placed Successfully!</h1>
          <p class="text-muted" style="margin-bottom:12px;">Thank you, <strong>${S.escapeHtml(order.customer.name)}</strong>. Your simulated academic order is saved locally.</p>
          <div class="badge badge-green" style="font-size:0.95rem;padding:6px 14px;">Order ID: ${S.escapeHtml(order.orderId)}</div>
        </div>

        <div class="form-grid-2" style="margin-bottom:22px;">
          <div>
            <h3 style="font-size:1rem;margin-bottom:8px;">Order Information</h3>
            <p style="margin-bottom:4px;"><strong>Date & Time:</strong> ${S.escapeHtml(S.formatDateTime(order.createdAt))}</p>
            <p style="margin-bottom:4px;"><strong>Delivery Option:</strong> ${S.escapeHtml(order.deliveryOption)}</p>
            <p style="margin-bottom:4px;"><strong>Estimated Window:</strong> ${S.escapeHtml(order.estimatedWindow)}</p>
            <p style="margin-bottom:0;"><strong>Payment Method:</strong> ${S.escapeHtml(order.paymentMethod)}</p>
          </div>
          <div>
            <h3 style="font-size:1rem;margin-bottom:8px;">Delivery Address</h3>
            <p style="margin-bottom:4px;"><strong>${S.escapeHtml(order.customer.name)}</strong> (${S.escapeHtml(order.customer.mobile)})</p>
            <p style="margin-bottom:4px;">${S.escapeHtml(order.customer.address)}</p>
            <p style="margin-bottom:0;">${S.escapeHtml(order.customer.city)}, ${S.escapeHtml(order.customer.state)} - ${S.escapeHtml(order.customer.pincode)}</p>
          </div>
        </div>

        <h3 style="font-size:1rem;margin-bottom:10px;">Ordered Products (${order.totalQuantity} items)</h3>
        <div class="data-table-wrap" style="margin-bottom:20px;">
          <table class="data-table">
            <thead>
              <tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr>
            </thead>
            <tbody>${itemsRows}</tbody>
          </table>
        </div>

        <div style="max-width:340px;margin-left:auto;margin-bottom:24px;">
          <div class="summary-row"><span>Subtotal</span><strong>${S.formatINR(order.subtotal)}</strong></div>
          <div class="summary-row"><span>Delivery Fee</span><strong>${order.deliveryFee === 0 ? 'Free' : S.formatINR(order.deliveryFee)}</strong></div>
          ${order.discount > 0 ? `<div class="summary-row text-primary"><span>Discount</span><strong>− ${S.formatINR(order.discount)}</strong></div>` : ''}
          <div class="summary-row summary-total"><span>Total Paid (Demo)</span><span>${S.formatINR(order.grandTotal)}</span></div>
        </div>

        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <a href="order-details.html?orderId=${encodeURIComponent(order.orderId)}" class="btn btn-primary">Track Order</a>
          <a href="my-orders.html" class="btn btn-secondary">View My Orders</a>
          <a href="shop.html" class="btn btn-outline">Continue Shopping</a>
        </div>
      </div>
    `);
  }

  function renderMyOrdersPage() {
    const $list = $('#myOrdersContainer');
    if (!$list.length) return;

    const filterVal = $('#orderFilterSelect').val() || 'All';
    const allOrders = S.getOrders();
    const filtered = allOrders.filter(function (order) {
      if (filterVal === 'All') return true;
      return getOrderBucket(order) === filterVal;
    });

    if (!filtered.length) {
      $list.html(`
        <div class="empty-state">
          <h3>No orders found${filterVal !== 'All' ? ` in "${S.escapeHtml(filterVal)}"` : ''}</h3>
          <p class="text-muted" style="margin-bottom:16px;">Orders placed through the checkout demo appear here.</p>
          <a href="shop.html" class="btn btn-primary">Shop Healthcare Products</a>
        </div>
      `);
      return;
    }

    const rows = filtered
      .map(
        (order) => `
          <tr>
            <td><strong>${S.escapeHtml(order.orderId)}</strong></td>
            <td>${S.escapeHtml(S.formatDateTime(order.createdAt))}</td>
            <td>${order.totalQuantity} item(s)</td>
            <td><strong>${S.formatINR(order.grandTotal)}</strong></td>
            <td>${S.escapeHtml(order.paymentMethod)}</td>
            <td><span class="badge ${statusBadgeClass(order.status)}">${S.escapeHtml(order.status)}</span></td>
            <td>
              <a href="order-details.html?orderId=${encodeURIComponent(order.orderId)}" class="btn btn-primary btn-sm">View Details & Track</a>
            </td>
          </tr>
        `
      )
      .join('');

    $list.html(`
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Order Date</th>
              <th>Items</th>
              <th>Total Amount</th>
              <th>Payment Method</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `);
  }

  function renderOrderDetailsPage() {
    const $container = $('#orderDetailsContainer');
    if (!$container.length) return;

    const params = new URLSearchParams(window.location.search);
    const orderId = params.get('orderId');
    const orders = S.getOrders();
    const order = (orderId ? S.getOrderById(orderId) : null) || orders[0];

    if (!order) {
      $container.html(`
        <div class="empty-state">
          <h2>Order not found</h2>
          <p class="text-muted" style="margin-bottom:16px;">Select an order from My Orders to view details and tracking.</p>
          <a href="my-orders.html" class="btn btn-primary">Go to My Orders</a>
        </div>
      `);
      return;
    }

    const stages = S.TRACKING_STAGES;
    const isCancelled = order.status === 'Cancelled (Demo)';
    const currentIndex = stages.indexOf(order.status);

    const timelineHtml = isCancelled
      ? `<div class="alert alert-error" style="margin:20px 0;"><strong>Order Cancelled (Demo):</strong> This simulated order was cancelled for demonstration purposes.</div>`
      : `<div class="tracking-timeline">
           ${stages
             .map(function (stage, idx) {
               const cls =
                 idx < currentIndex
                   ? 'is-completed'
                   : idx === currentIndex
                   ? 'is-current'
                   : '';
               return `
                 <div class="tracking-step ${cls}">
                   <div class="tracking-dot">${idx <= currentIndex ? '✓' : idx + 1}</div>
                   <div style="font-size:0.85rem;font-weight:600;">${S.escapeHtml(stage)}</div>
                 </div>
               `;
             })
             .join('')}
         </div>`;

    const itemsRows = order.items
      .map(
        (item) => `
          <tr>
            <td>${S.escapeHtml(item.name)}</td>
            <td>${S.escapeHtml(item.brand)}</td>
            <td>${item.quantity}</td>
            <td>${S.formatINR(item.price)}</td>
            <td><strong>${S.formatINR(item.subtotal)}</strong></td>
          </tr>
        `
      )
      .join('');

    const canAdvance = !isCancelled && currentIndex < stages.length - 1;
    const canCancel = !isCancelled && currentIndex <= 2;

    $container.html(`
      <div class="surface-card" style="margin-bottom:24px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <h2 style="margin-bottom:4px;">Order ${S.escapeHtml(order.orderId)}</h2>
            <p class="text-muted" style="margin:0;">Placed on ${S.escapeHtml(S.formatDateTime(order.createdAt))}</p>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="badge ${statusBadgeClass(order.status)}" style="font-size:0.86rem;padding:6px 12px;">
              ${S.escapeHtml(order.status)}
            </span>
            ${
              canAdvance
                ? `<button type="button" id="advanceTrackingBtn" class="btn btn-primary btn-sm" data-order-id="${S.escapeHtml(order.orderId)}">
                     Simulate Next Tracking Step
                   </button>`
                : ''
            }
            ${
              canCancel
                ? `<button type="button" id="cancelDemoOrderBtn" class="btn btn-danger-outline btn-sm" data-order-id="${S.escapeHtml(order.orderId)}">
                     Cancel Demo Order
                   </button>`
                : ''
            }
          </div>
        </div>

        ${timelineHtml}

        <div class="alert alert-info">
          <span>Simulated Tracking Notice: Order status updates above are academic frontend simulations only and are not connected to any real courier or pharmacy.</span>
        </div>
      </div>

      <div class="two-col-layout">
        <div class="surface-card">
          <h3 style="font-size:1.1rem;margin-bottom:12px;">Ordered Items</h3>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Product</th><th>Brand</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr>
              </thead>
              <tbody>${itemsRows}</tbody>
            </table>
          </div>
        </div>

        <div class="surface-card">
          <h3 style="font-size:1.1rem;margin-bottom:12px;">Customer & Payment Summary</h3>
          <p style="margin-bottom:6px;"><strong>Customer:</strong> ${S.escapeHtml(order.customer.name)}</p>
          <p style="margin-bottom:6px;"><strong>Mobile:</strong> ${S.escapeHtml(order.customer.mobile)}</p>
          <p style="margin-bottom:6px;"><strong>Email:</strong> ${S.escapeHtml(order.customer.email)}</p>
          <p style="margin-bottom:12px;"><strong>Address:</strong> ${S.escapeHtml(order.customer.address)}, ${S.escapeHtml(order.customer.city)}, ${S.escapeHtml(order.customer.state)} - ${S.escapeHtml(order.customer.pincode)}</p>
          <hr style="border:none;border-top:1px solid var(--color-border);margin:12px 0;" />
          <div class="summary-row"><span>Payment Method</span><strong>${S.escapeHtml(order.paymentMethod)}</strong></div>
          <div class="summary-row"><span>Delivery Option</span><strong>${S.escapeHtml(order.deliveryOption)}</strong></div>
          <div class="summary-row"><span>Subtotal</span><strong>${S.formatINR(order.subtotal)}</strong></div>
          <div class="summary-row"><span>Delivery Fee</span><strong>${order.deliveryFee === 0 ? 'Free' : S.formatINR(order.deliveryFee)}</strong></div>
          ${order.discount > 0 ? `<div class="summary-row text-primary"><span>Discount</span><strong>− ${S.formatINR(order.discount)}</strong></div>` : ''}
          <div class="summary-row summary-total"><span>Order Total</span><span>${S.formatINR(order.grandTotal)}</span></div>
        </div>
      </div>
    `);
  }

  $(document).on('click', '#advanceTrackingBtn', function () {
    const orderId = $(this).data('order-id');
    const orders = S.getOrders();
    const order = orders.find((o) => o.orderId === orderId);
    if (!order) return;

    const idx = S.TRACKING_STAGES.indexOf(order.status);
    if (idx >= 0 && idx < S.TRACKING_STAGES.length - 1) {
      order.status = S.TRACKING_STAGES[idx + 1];
      order.trackingStepIndex = idx + 1;
      S.saveOrders(orders);
      window.MediCareApp.showToast(`Simulated status updated to "${order.status}".`, 'success');
      renderOrderDetailsPage();
    }
  });

  $(document).on('click', '#cancelDemoOrderBtn', function () {
    const orderId = $(this).data('order-id');
    const orders = S.getOrders();
    const order = orders.find((o) => o.orderId === orderId);
    if (!order) return;

    order.status = 'Cancelled (Demo)';
    S.saveOrders(orders);
    window.MediCareApp.showToast('Demo order marked as Cancelled.', 'warning');
    renderOrderDetailsPage();
  });

  $(function () {
    renderOrderSuccessPage();
    renderMyOrdersPage();
    renderOrderDetailsPage();

    $('#orderFilterSelect').on('change', renderMyOrdersPage);
  });

  return {};
})(window.jQuery);
