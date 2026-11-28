/**
 * MediCare Optional Admin Dashboard Module (Academic Local Demo Only)
 * Manages local product overrides, order status updates, and analytics charts.
 */
window.MediCareAdmin = (function ($) {
  if (!$('#adminDashboardRoot').length) {
    return {};
  }

  const S = window.MediCareStorage;
  let catalog = [];

  function renderStats() {
    const orders = S.getOrders();
    const revenue = orders
      .filter((o) => o.status !== 'Cancelled (Demo)')
      .reduce((sum, o) => sum + Number(o.grandTotal), 0);
    const pending = orders.filter(
      (o) => o.status !== 'Delivered' && o.status !== 'Cancelled (Demo)'
    ).length;
    const completed = orders.filter((o) => o.status === 'Delivered').length;
    const uniqueCustomers = new Set(
      orders.map((o) => (o.customer && o.customer.email ? o.customer.email.toLowerCase() : 'demo'))
    );

    $('#adminTotalProducts').text(catalog.length);
    $('#adminTotalOrders').text(orders.length);
    $('#adminTotalCustomers').text(Math.max(1, uniqueCustomers.size));
    $('#adminTotalRevenue').text(S.formatINR(revenue));
    $('#adminPendingOrders').text(pending);
    $('#adminCompletedOrders').text(completed);
  }

  function renderProductsTable() {
    const rows = catalog
      .map(
        (p) => `
          <tr>
            <td>#${p.id}</td>
            <td><strong>${S.escapeHtml(p.name)}</strong><br><span class="text-muted" style="font-size:0.78rem;">${S.escapeHtml(p.brand)}</span></td>
            <td>${S.escapeHtml(p.category)}</td>
            <td>
              <input type="number" class="form-control js-admin-price" data-id="${p.id}" value="${p.price}" min="1" style="width:92px;padding:6px 8px;" aria-label="Price for ${S.escapeHtml(p.name)}" />
            </td>
            <td>
              <input type="number" class="form-control js-admin-stock" data-id="${p.id}" value="${p.stock}" min="0" style="width:78px;padding:6px 8px;" aria-label="Stock for ${S.escapeHtml(p.name)}" />
            </td>
            <td>
              <input type="checkbox" class="js-admin-featured" data-id="${p.id}" ${p.featured ? 'checked' : ''} aria-label="Featured ${S.escapeHtml(p.name)}" />
            </td>
            <td style="white-space:nowrap;">
              <button type="button" class="btn btn-secondary btn-sm js-admin-save-prod" data-id="${p.id}">Save</button>
              <button type="button" class="btn btn-danger-outline btn-sm js-admin-del-prod" data-id="${p.id}">Delete</button>
            </td>
          </tr>
        `
      )
      .join('');

    $('#adminProductsTableBody').html(rows);
  }

  function renderOrdersTable() {
    const q = ($('#adminOrderSearch').val() || '').trim().toLowerCase();
    const statusFilter = $('#adminOrderFilter').val() || 'All';
    const orders = S.getOrders().filter(function (o) {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (q) {
        const text = `${o.orderId} ${o.customer ? o.customer.name : ''} ${o.status}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    if (!orders.length) {
      $('#adminOrdersTableBody').html(
        '<tr><td colspan="6" style="text-align:center;padding:24px;" class="text-muted">No matching demo orders found.</td></tr>'
      );
      return;
    }

    const stageOptions = S.TRACKING_STAGES.concat(['Cancelled (Demo)']);
    const rows = orders
      .map(function (o) {
        const optsHtml = stageOptions
          .map(
            (st) =>
              `<option value="${S.escapeHtml(st)}" ${o.status === st ? 'selected' : ''}>${S.escapeHtml(st)}</option>`
          )
          .join('');
        return `
          <tr>
            <td><strong>${S.escapeHtml(o.orderId)}</strong></td>
            <td>${S.escapeHtml(o.customer ? o.customer.name : 'Demo User')}</td>
            <td>${S.escapeHtml(S.formatDateTime(o.createdAt))}</td>
            <td><strong>${S.formatINR(o.grandTotal)}</strong></td>
            <td>
              <select class="form-select js-admin-order-status" data-order-id="${S.escapeHtml(o.orderId)}" style="padding:6px 8px;min-width:170px;">
                ${optsHtml}
              </select>
            </td>
            <td>
              <a href="order-details.html?orderId=${encodeURIComponent(o.orderId)}" class="btn btn-outline btn-sm">Details</a>
            </td>
          </tr>
        `;
      })
      .join('');

    $('#adminOrdersTableBody').html(rows);
  }

  function drawFallbackBarChart(canvasId, labels, values, color) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.parentElement ? canvas.parentElement.clientWidth : 320;
    const height = canvas.height = 220;
    ctx.clearRect(0, 0, width, height);

    if (!labels.length) return;
    const maxVal = Math.max(1, Math.max.apply(null, values));
    const padLeft = 24;
    const padBottom = 46;
    const chartH = height - padBottom - 20;
    const barW = Math.max(14, Math.floor((width - padLeft - 16) / labels.length) - 10);

    labels.forEach(function (lbl, idx) {
      const val = values[idx] || 0;
      const x = padLeft + idx * (barW + 10);
      const barH = Math.round((val / maxVal) * chartH);
      const y = height - padBottom - barH;

      ctx.fillStyle = color;
      ctx.fillRect(x, y, barW, barH);

      ctx.fillStyle = '#17211B';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(val), x + barW / 2, y - 4);
      ctx.fillText(lbl.slice(0, 8), x + barW / 2, height - 24);
    });
  }

  function renderCharts() {
    const orders = S.getOrders();
    const catCounts = {};
    catalog.forEach(function (p) {
      catCounts[p.category] = (catCounts[p.category] || 0) + 1;
    });

    const statusCounts = {};
    S.TRACKING_STAGES.concat(['Cancelled (Demo)']).forEach((s) => {
      statusCounts[s] = 0;
    });
    orders.forEach(function (o) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    });

    const monthlyTotals = { Oct: 0, Nov: 0, Dec: 0 };
    orders.forEach(function (o) {
      const m = new Date(o.createdAt).toLocaleString('en-US', { month: 'short' });
      monthlyTotals[m] = (monthlyTotals[m] || 0) + Number(o.grandTotal);
    });

    if (typeof window.Chart === 'function') {
      new window.Chart(document.getElementById('catChart'), {
        type: 'bar',
        data: {
          labels: Object.keys(catCounts),
          datasets: [{ label: 'Products', data: Object.values(catCounts), backgroundColor: '#15803D' }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
      });

      new window.Chart(document.getElementById('statusChart'), {
        type: 'doughnut',
        data: {
          labels: Object.keys(statusCounts),
          datasets: [{ data: Object.values(statusCounts), backgroundColor: ['#F59E0B', '#2563EB', '#0EA5E9', '#16A34A', '#15803D', '#DC2626'] }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });

      new window.Chart(document.getElementById('revenueChart'), {
        type: 'line',
        data: {
          labels: Object.keys(monthlyTotals),
          datasets: [{ label: 'Demo Totals (₹)', data: Object.values(monthlyTotals), borderColor: '#2563EB', tension: 0.3 }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    } else {
      drawFallbackBarChart('catChart', Object.keys(catCounts), Object.values(catCounts), '#15803D');
      drawFallbackBarChart('statusChart', Object.keys(statusCounts), Object.values(statusCounts), '#2563EB');
      drawFallbackBarChart('revenueChart', Object.keys(monthlyTotals), Object.values(monthlyTotals), '#166534');
    }
  }

  function loadAndRenderAll() {
    window.MediCareProducts.fetchProducts().then(function (products) {
      catalog = products;
      renderStats();
      renderProductsTable();
      renderOrdersTable();
      renderCharts();
    });
  }

  $(function () {
    loadAndRenderAll();

    $('.admin-tab-btn').on('click', function () {
      const target = $(this).data('tab');
      $('.admin-tab-btn').removeClass('active');
      $(this).addClass('active');
      $('.admin-panel-section').removeClass('active');
      $('#' + target).addClass('active');
    });

    $(document).on('click', '.js-admin-save-prod', function () {
      const id = Number($(this).data('id'));
      const price = Math.max(1, Number($(`.js-admin-price[data-id="${id}"]`).val()) || 1);
      const stock = Math.max(0, Number($(`.js-admin-stock[data-id="${id}"]`).val()) || 0);
      const featured = $(`.js-admin-featured[data-id="${id}"]`).is(':checked');

      const edited = S.getAdminEditedProducts();
      edited[String(id)] = Object.assign({}, edited[String(id)] || {}, { price, stock, featured });
      S.saveAdminEditedProducts(edited);
      S.setStockOverride(id, stock);

      const custom = S.getAdminCustomProducts();
      const customItem = custom.find((c) => c.id === id);
      if (customItem) {
        customItem.price = price;
        customItem.stock = stock;
        customItem.featured = featured;
        S.saveAdminCustomProducts(custom);
      }

      window.MediCareApp.showToast(`Updated product #${id} in local demo storage.`, 'success');
      loadAndRenderAll();
    });

    $(document).on('click', '.js-admin-del-prod', function () {
      const id = Number($(this).data('id'));
      const deleted = S.getAdminDeletedIds();
      if (!deleted.includes(id)) {
        deleted.push(id);
        S.saveAdminDeletedIds(deleted);
      }
      window.MediCareApp.showToast(`Removed product #${id} from local demo catalog.`, 'warning');
      loadAndRenderAll();
    });

    $('#addProductForm').on('submit', function (e) {
      e.preventDefault();
      const name = ($('#newProdName').val() || '').trim();
      const brand = ($('#newProdBrand').val() || '').trim() || 'MediCare Demo';
      const category = $('#newProdCategory').val() || 'Wellness';
      const price = Math.max(1, Number($('#newProdPrice').val()) || 99);
      const stock = Math.max(0, Number($('#newProdStock').val()) || 10);
      const unit = ($('#newProdUnit').val() || '').trim() || '1 Unit';

      if (name.length < 2) {
        window.MediCareApp.showToast('Please enter a valid product name.', 'error');
        return;
      }

      const maxId = catalog.reduce((m, p) => Math.max(m, p.id), 100);
      const newProd = {
        id: maxId + 1,
        name: name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        brand: brand,
        category: category,
        description: 'Custom academic demo healthcare item added via local admin panel.',
        price: price,
        original_price: Math.round(price * 1.2),
        unit: unit,
        image: 'assets/images/icons/placeholder.svg',
        stock: stock,
        featured: $('#newProdFeatured').is(':checked'),
        rating: 4.5,
        product_type: 'healthcare_essential',
        requires_prescription: false,
        keywords: [name.toLowerCase(), category.toLowerCase()]
      };

      const custom = S.getAdminCustomProducts();
      custom.push(newProd);
      S.saveAdminCustomProducts(custom);

      this.reset();
      window.MediCareApp.showToast(`Added "${name}" to local demo catalog.`, 'success');
      loadAndRenderAll();
    });

    $(document).on('change', '.js-admin-order-status', function () {
      const orderId = $(this).data('order-id');
      const status = $(this).val();
      const orders = S.getOrders();
      const order = orders.find((o) => o.orderId === orderId);
      if (order) {
        order.status = status;
        S.saveOrders(orders);
        window.MediCareApp.showToast(`Order ${orderId} updated to "${status}".`, 'success');
        renderStats();
        renderCharts();
      }
    });

    $('#adminOrderSearch').on('input', renderOrdersTable);
    $('#adminOrderFilter').on('change', renderOrdersTable);

    $('#resetDemoCatalogBtn').on('click', function () {
      S.saveAdminCustomProducts([]);
      S.saveAdminEditedProducts({});
      S.saveAdminDeletedIds([]);
      localStorage.removeItem(S.KEYS.STOCK_OVERRIDES);
      window.MediCareApp.showToast('Demo catalog reset to original JSON baseline.', 'success');
      loadAndRenderAll();
    });
  });

  return {};
})(window.jQuery);
