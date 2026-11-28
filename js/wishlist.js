/**
 * MediCare Wishlist Module
 * Saves favorite healthcare products in LocalStorage and supports Move to Cart.
 */
window.MediCareWishlist = (function ($) {
  const S = window.MediCareStorage;

  function toggleWishlist(productId) {
    const id = Number(productId);
    const list = S.getWishlist();
    const exists = list.includes(id);

    const next = exists ? list.filter((item) => item !== id) : list.concat([id]);
    S.saveWishlist(next);

    // Sync any visible wishlist buttons on the current page
    $(`.js-wishlist-toggle[data-id="${id}"]`).each(function () {
      const $btn = $(this);
      $btn.toggleClass('is-active', !exists);
      if ($btn.hasClass('wishlist-toggle-btn')) {
        $btn.text(!exists ? '♥' : '♡');
      } else {
        $btn.text(!exists ? '♥ Saved in Wishlist' : '♡ Add to Wishlist');
      }
    });

    window.MediCareApp.showToast(
      exists ? 'Removed from wishlist.' : 'Saved to wishlist.',
      'success'
    );

    if ($('#wishlistGrid').length) {
      renderWishlistPage();
    }
  }

  function renderWishlistPage() {
    const $container = $('#wishlistGrid');
    if (!$container.length) return;

    const ids = S.getWishlist();
    if (!ids.length) {
      $container.html(`
        <div class="empty-state" style="grid-column:1/-1;">
          <div style="font-size:2.4rem;margin-bottom:8px;">♡</div>
          <h2>Your wishlist is empty</h2>
          <p class="text-muted" style="margin-bottom:18px;">
            Save healthcare items you want to revisit or move to your cart later.
          </p>
          <a href="shop.html" class="btn btn-primary">Explore Store</a>
        </div>
      `);
      return;
    }

    $container.html('<div class="loading-state" style="grid-column:1/-1;"><div class="spinner"></div><p>Loading saved products...</p></div>');

    window.MediCareProducts.fetchProducts()
      .then(function (products) {
        const items = products.filter((p) => ids.includes(p.id));
        if (!items.length) {
          $container.html('<div class="empty-state" style="grid-column:1/-1;">No matching saved products found.</div>');
          return;
        }

        const html = items
          .map(function (p) {
            const inStock = Number(p.stock) > 0;
            return `
              <article class="product-card" data-product-id="${p.id}">
                <div class="product-card-media">
                  <a href="product.html?id=${p.id}">
                    <img src="${S.escapeHtml(p.image)}" alt="${S.escapeHtml(p.name)}" />
                  </a>
                </div>
                <div class="product-card-body">
                  <div class="product-meta-row">
                    <span class="product-category-pill">${S.escapeHtml(p.category)}</span>
                    <span class="product-rating">★ ${Number(p.rating).toFixed(1)}</span>
                  </div>
                  <h3 class="product-title">
                    <a href="product.html?id=${p.id}">${S.escapeHtml(p.name)}</a>
                  </h3>
                  <div class="product-brand-unit">${S.escapeHtml(p.brand)} • ${S.escapeHtml(p.unit)}</div>
                  <div class="product-stock-line ${inStock ? 'stock-in' : 'stock-out'}">
                    ${inStock ? `In Stock (${p.stock})` : 'Out of Stock'}
                  </div>
                  <div class="product-price-row">
                    <span class="product-price">${S.formatINR(p.price)}</span>
                  </div>
                  <div class="product-card-actions" style="grid-template-columns:1fr 1fr;">
                    <button type="button" class="btn btn-primary btn-sm js-move-to-cart" data-id="${p.id}" ${!inStock ? 'disabled' : ''}>
                      Move to Cart
                    </button>
                    <button type="button" class="btn btn-danger-outline btn-sm js-remove-wishlist" data-id="${p.id}">
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            `;
          })
          .join('');

        $container.html(html);
      })
      .catch(function (err) {
        $container.html(`<div class="alert alert-error" style="grid-column:1/-1;">${S.escapeHtml(err.message)}</div>`);
      });
  }

  $(document).on('click', '.js-wishlist-toggle, .js-remove-wishlist', function () {
    toggleWishlist($(this).data('id'));
  });

  $(document).on('click', '.js-move-to-cart', function () {
    const id = Number($(this).data('id'));
    const cached = window.MediCareProducts.getCachedProducts();
    const product = cached.find((p) => p.id === id);
    if (product && window.MediCareCart.addToCart(product, 1)) {
      const next = S.getWishlist().filter((item) => item !== id);
      S.saveWishlist(next);
      renderWishlistPage();
    }
  });

  $(function () {
    if ($('#wishlistGrid').length) {
      renderWishlistPage();
    }
  });

  return {
    toggleWishlist,
    renderWishlistPage
  };
})(window.jQuery);
