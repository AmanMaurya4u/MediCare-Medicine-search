/**
 * MediCare Products & AJAX Data Module
 * Loads products and categories via jQuery $.ajax() and $.getJSON(),
 * renders product cards, featured products, categories, and product details.
 */
window.MediCareProducts = (function ($) {
  let cachedProducts = null;
  let cachedCategories = null;

  function fetchProducts(options) {
    const opts = options || {};
    const url = opts.url || 'data/products.json';

    return new Promise(function (resolve, reject) {
      $.ajax({
        url: url,
        method: 'GET',
        dataType: 'json',
        success: function (data) {
          const merged = window.MediCareStorage.mergeCatalogWithLocalChanges(data);
          cachedProducts = merged;
          resolve(merged);
        },
        error: function (xhr, status, error) {
          console.error('Unable to load products:', status, error);
          reject(new Error('Products could not be loaded. Please ensure the app is served over HTTP.'));
        }
      });
    });
  }

  function fetchCategories() {
    return new Promise(function (resolve, reject) {
      $.getJSON('data/categories.json', function (data) {
        cachedCategories = Array.isArray(data) ? data : [];
        resolve(cachedCategories);
      }).catch(function (err) {
        console.error('Unable to load categories:', err);
        reject(err);
      });
    });
  }

  function getCachedProducts() {
    return cachedProducts || [];
  }

  function renderProductCard(product) {
    const S = window.MediCareStorage;
    const discountPct = S.calculateDiscountPercent(product.price, product.original_price);
    const inStock = Number(product.stock) > 0;
    const lowStock = inStock && Number(product.stock) <= 5;
    const wishlisted = S.isInWishlist(product.id);

    const stockLabel = !inStock
      ? '<span class="product-stock-line stock-out">Out of Stock</span>'
      : lowStock
      ? `<span class="product-stock-line stock-low">Only ${product.stock} left</span>`
      : `<span class="product-stock-line stock-in">In Stock (${product.stock})</span>`;

    return `
      <article class="product-card" data-product-id="${product.id}">
        <div class="product-card-media">
          ${discountPct > 0 ? `<span class="product-discount-badge">${discountPct}% OFF (Demo)</span>` : ''}
          <button type="button"
                  class="wishlist-toggle-btn js-wishlist-toggle ${wishlisted ? 'is-active' : ''}"
                  data-id="${product.id}"
                  aria-label="${wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}"
                  title="${wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}">
            ${wishlisted ? '♥' : '♡'}
          </button>
          <a href="product.html?id=${product.id}" aria-label="View ${S.escapeHtml(product.name)}">
            <img src="${S.escapeHtml(product.image)}"
                 alt="${S.escapeHtml(product.name)}"
                 loading="lazy" />
          </a>
        </div>
        <div class="product-card-body">
          <div class="product-meta-row">
            <span class="product-category-pill">${S.escapeHtml(product.category)}</span>
            <span class="product-rating" aria-label="Rated ${product.rating} out of 5">★ ${Number(product.rating).toFixed(1)}</span>
          </div>
          <h3 class="product-title">
            <a href="product.html?id=${product.id}">${S.escapeHtml(product.name)}</a>
          </h3>
          <div class="product-brand-unit">${S.escapeHtml(product.brand)} • ${S.escapeHtml(product.unit)}</div>
          ${stockLabel}
          <div class="product-price-row">
            <span class="product-price">${S.formatINR(product.price)}</span>
            ${
              product.original_price && product.original_price > product.price
                ? `<span class="product-original-price">${S.formatINR(product.original_price)}</span>`
                : ''
            }
          </div>
          <div class="product-card-actions">
            <button type="button"
                    class="btn btn-primary btn-sm js-add-to-cart"
                    data-id="${product.id}"
                    ${!inStock ? 'disabled aria-disabled="true"' : ''}>
              ${inStock ? 'Add to Cart' : 'Unavailable'}
            </button>
            <a href="product.html?id=${product.id}" class="btn btn-outline btn-sm">Details</a>
          </div>
        </div>
      </article>
    `;
  }

  function renderHomeCategories() {
    const $grid = $('#homeCategoriesGrid');
    if (!$grid.length) return;

    fetchCategories()
      .then(function (categories) {
        const S = window.MediCareStorage;
        const html = categories
          .map(function (cat) {
            return `
              <a href="shop.html?category=${encodeURIComponent(cat.name)}" class="category-card">
                <div class="category-thumb">
                  <img src="${S.escapeHtml(cat.image)}" alt="${S.escapeHtml(cat.name)}" loading="lazy" />
                </div>
                <div>
                  <div class="category-name">${S.escapeHtml(cat.name)}</div>
                  <div class="category-count">${cat.product_count} Sample Products</div>
                </div>
              </a>
            `;
          })
          .join('');
        $grid.html(html);
      })
      .catch(function () {
        $grid.html('<div class="alert alert-error">Unable to load categories right now.</div>');
      });
  }

  function renderFeaturedProducts() {
    const $grid = $('#featuredProductsGrid');
    if (!$grid.length) return;

    $grid.html('<div class="loading-state" style="grid-column:1/-1;"><div class="spinner"></div><p>Loading featured healthcare essentials...</p></div>');

    fetchProducts()
      .then(function (products) {
        const featured = products.filter((p) => p.featured).slice(0, 8);
        if (!featured.length) {
          $grid.html('<div class="empty-state" style="grid-column:1/-1;">No featured products available.</div>');
          return;
        }
        $grid.html(featured.map(renderProductCard).join(''));
      })
      .catch(function (err) {
        $grid.html(`<div class="alert alert-error" style="grid-column:1/-1;">${window.MediCareStorage.escapeHtml(err.message)}</div>`);
      });
  }

  function renderProductDetailsPage() {
    const $container = $('#productDetailContainer');
    if (!$container.length) return;

    const params = new URLSearchParams(window.location.search);
    const idParam = Number(params.get('id'));
    const slugParam = params.get('slug');

    $container.html('<div class="loading-state"><div class="spinner"></div><p>Loading product details...</p></div>');

    fetchProducts()
      .then(function (products) {
        const S = window.MediCareStorage;
        const product =
          products.find((p) => (idParam ? p.id === idParam : p.slug === slugParam)) ||
          products[0];

        if (!product) {
          $container.html('<div class="empty-state"><h2>Product not found</h2><a href="shop.html" class="btn btn-primary">Back to Shop</a></div>');
          return;
        }

        $('#productBreadcrumbName').text(product.name);
        document.title = `${product.name} | MediCare`;

        const discountPct = S.calculateDiscountPercent(product.price, product.original_price);
        const inStock = Number(product.stock) > 0;
        const wishlisted = S.isInWishlist(product.id);
        const specs = product.specifications || {};

        const specRows = Object.keys(specs)
          .map((k) => `<tr><th>${S.escapeHtml(k)}</th><td>${S.escapeHtml(specs[k])}</td></tr>`)
          .join('');

        $container.html(`
          <div class="product-detail-grid">
            <div class="product-detail-media">
              <img src="${S.escapeHtml(product.image)}" alt="${S.escapeHtml(product.name)}" />
            </div>
            <div class="surface-card">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
                <span class="badge badge-green">${S.escapeHtml(product.category)}</span>
                <span class="badge badge-neutral">Non-Prescription Healthcare Item</span>
                <span class="product-rating">★ ${Number(product.rating).toFixed(1)} (Sample Rating)</span>
              </div>
              <h1 style="font-size:1.85rem;margin-bottom:6px;">${S.escapeHtml(product.name)}</h1>
              <p class="text-muted" style="margin-bottom:16px;">
                Brand: <strong>${S.escapeHtml(product.brand)}</strong> • Pack Size: <strong>${S.escapeHtml(product.unit)}</strong>
              </p>

              <div style="display:flex;align-items:baseline;gap:12px;margin-bottom:14px;">
                <span style="font-size:1.85rem;font-weight:700;font-family:var(--font-heading);">${S.formatINR(product.price)}</span>
                ${
                  product.original_price > product.price
                    ? `<span style="text-decoration:line-through;color:var(--color-text-secondary);font-size:1.05rem;">${S.formatINR(product.original_price)}</span>
                       <span class="badge badge-green">Save ${discountPct}% (Sample)</span>`
                    : ''
                }
              </div>

              <div style="margin-bottom:18px;">
                ${
                  inStock
                    ? `<span class="badge badge-green">In Stock: ${product.stock} units available (Demo)</span>`
                    : '<span class="badge badge-error">Currently Out of Stock</span>'
                }
              </div>

              <p style="margin-bottom:20px;">${S.escapeHtml(product.description)}</p>

              <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:22px;">
                <div class="qty-stepper" aria-label="Quantity selector">
                  <button type="button" class="qty-btn" id="detailQtyMinus" ${!inStock ? 'disabled' : ''} aria-label="Decrease quantity">−</button>
                  <input type="number" id="detailQtyInput" class="qty-input" value="1" min="1" max="${Math.max(1, product.stock)}" ${!inStock ? 'disabled' : ''} aria-label="Quantity" />
                  <button type="button" class="qty-btn" id="detailQtyPlus" ${!inStock ? 'disabled' : ''} aria-label="Increase quantity">+</button>
                </div>
                <button type="button" id="detailAddToCartBtn" class="btn btn-primary btn-lg" ${!inStock ? 'disabled' : ''}>
                  ${inStock ? 'Add to Cart' : 'Out of Stock'}
                </button>
                <button type="button" class="btn btn-outline js-wishlist-toggle ${wishlisted ? 'is-active' : ''}" data-id="${product.id}">
                  ${wishlisted ? '♥ Saved in Wishlist' : '♡ Add to Wishlist'}
                </button>
              </div>

              <div class="alert alert-info" style="margin-bottom:20px;">
                <span>Academic Demo Notice: Product information is for demonstration only and does not constitute medical advice, dosage guidance, or treatment recommendations.</span>
              </div>

              <h3 style="font-size:1.05rem;margin-bottom:8px;">Specifications & Details</h3>
              <table class="spec-table">
                <tbody>
                  ${specRows}
                  <tr><th>Manufacturer</th><td>${S.escapeHtml(product.manufacturer || product.brand)}</td></tr>
                  <tr><th>Storage</th><td>${S.escapeHtml(product.storage_instructions || 'Store in a cool, dry place.')}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        `);

        // Bind quantity controls
        $('#detailQtyMinus').on('click', function () {
          const cur = Number($('#detailQtyInput').val()) || 1;
          $('#detailQtyInput').val(Math.max(1, cur - 1));
        });

        $('#detailQtyPlus').on('click', function () {
          const cur = Number($('#detailQtyInput').val()) || 1;
          const next = Math.min(product.stock, cur + 1);
          if (cur >= product.stock) {
            window.MediCareApp.showToast(`Maximum demo stock (${product.stock}) reached.`, 'warning');
          }
          $('#detailQtyInput').val(next);
        });

        $('#detailQtyInput').on('change', function () {
          let val = parseInt($(this).val(), 10);
          if (isNaN(val) || val < 1) val = 1;
          if (val > product.stock) {
            val = product.stock;
            window.MediCareApp.showToast(`Quantity capped at available stock (${product.stock}).`, 'warning');
          }
          $(this).val(val);
        });

        $('#detailAddToCartBtn').on('click', function () {
          const qty = parseInt($('#detailQtyInput').val(), 10) || 1;
          if (window.MediCareCart) {
            window.MediCareCart.addToCart(product, qty);
          }
        });

        // Related products
        const related = products
          .filter((p) => p.category === product.category && p.id !== product.id)
          .slice(0, 4);
        if ($('#relatedProductsGrid').length && related.length) {
          $('#relatedProductsGrid').html(related.map(renderProductCard).join(''));
        }
      })
      .catch(function (err) {
        $container.html(`<div class="alert alert-error">${window.MediCareStorage.escapeHtml(err.message)}</div>`);
      });
  }

  $(function () {
    renderHomeCategories();
    renderFeaturedProducts();
    renderProductDetailsPage();
  });

  return {
    fetchProducts,
    fetchCategories,
    getCachedProducts,
    renderProductCard
  };
})(window.jQuery);
