/**
 * MediCare User Profile & Dashboard Module (Simulated Local Demo)
 */
window.MediCareProfile = (function ($) {
  if (!$('#profilePageContainer').length) {
    return {};
  }

  const S = window.MediCareStorage;

  function renderProfileDashboard() {
    const profile = S.getProfile();
    const orders = S.getOrders();
    const wishlist = S.getWishlist();

    const pendingCount = orders.filter(
      (o) => o.status !== 'Delivered' && o.status !== 'Cancelled (Demo)'
    ).length;
    const completedCount = orders.filter((o) => o.status === 'Delivered').length;

    $('#statTotalOrders').text(orders.length);
    $('#statPendingOrders').text(pendingCount);
    $('#statCompletedOrders').text(completedCount);
    $('#statWishlistCount').text(wishlist.length);

    $('#profileName').val(profile.name || '');
    $('#profileEmail').val(profile.email || '');
    $('#profileMobile').val(profile.mobile || '');
    $('#profileAddress').val(profile.address || '');
    $('#profileCity').val(profile.city || '');
    $('#profileState').val(profile.state || '');
    $('#profilePincode').val(profile.pincode || '');

    $('#demoAuthBadge').text(profile.loggedIn ? 'Signed In (Local Demo)' : 'Signed Out (Demo)');

    const recent = orders.slice(0, 5);
    if (!recent.length) {
      $('#recentOrdersList').html(
        '<p class="text-muted">No recent demo orders yet. <a href="shop.html">Start shopping</a>.</p>'
      );
    } else {
      const rows = recent
        .map(
          (o) => `
            <tr>
              <td><strong>${S.escapeHtml(o.orderId)}</strong></td>
              <td>${S.escapeHtml(S.formatDateTime(o.createdAt))}</td>
              <td>${S.formatINR(o.grandTotal)}</td>
              <td><span class="badge badge-blue">${S.escapeHtml(o.status)}</span></td>
              <td><a href="order-details.html?orderId=${encodeURIComponent(o.orderId)}" class="btn btn-outline btn-sm">Track</a></td>
            </tr>
          `
        )
        .join('');
      $('#recentOrdersList').html(`
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>Order ID</th><th>Date</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `);
    }
  }

  $(function () {
    renderProfileDashboard();

    $('#profileForm').on('submit', function (e) {
      e.preventDefault();
      S.saveProfile({
        name: ($('#profileName').val() || '').trim(),
        email: ($('#profileEmail').val() || '').trim(),
        mobile: ($('#profileMobile').val() || '').trim(),
        address: ($('#profileAddress').val() || '').trim(),
        city: ($('#profileCity').val() || '').trim(),
        state: ($('#profileState').val() || '').trim(),
        pincode: ($('#profilePincode').val() || '').trim(),
        loggedIn: true
      });
      window.MediCareApp.showToast('Demo profile updated in LocalStorage.', 'success');
      renderProfileDashboard();
    });

    $('#demoLogoutBtn').on('click', function () {
      const current = S.getProfile();
      S.saveProfile({ loggedIn: !current.loggedIn });
      window.MediCareApp.showToast(
        current.loggedIn ? 'Simulated session signed out.' : 'Simulated session signed back in.',
        'warning'
      );
      renderProfileDashboard();
    });
  });

  return {};
})(window.jQuery);
