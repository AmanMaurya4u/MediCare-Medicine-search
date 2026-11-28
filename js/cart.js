/**
 * MediCare Shopping Cart Module
 * Handles cart additions, quantity limits, subtotal/grand total calculation,
 * LocalStorage persistence, and cart.html rendering.
 */
window.MediCareCart = (function ($) {
  const S = window.MediCareStorage;

  function addToCart(product, qtyToAdd) {
    if (!product) return false;
    if (product.requires_prescription) {
      window.MediCareApp.showToast('Prescription-only items cannot be purchased in this demo.', 'error');
      return false;
    }
    const stock = Number(product.stock) || 0;
    if (stock <= 0) {
      window.MediCareApp.showToast(`${product.name} is currently out of stock.`, 'error');
      return false;
    }

    const addQty = Math.max(1, parseInt(qtyToAdd, 10) || 1);
    const cart = S.getCart();
    const existing = cart.find((item) => item.id === product.id);
    const currentQty = existing ? existing.quantity : 0;
    const nextQty = currentQty + addQty;

    if (nextQty > stock) {
      window.MediCareApp.showToast(
        `Cannot exceed available demo stock (${stock}) for ${product.name}.`,
        'warning'
      );
      if (existing && existing.quantity < stock) {
        existing.quantity = stock;
        S.saveCart(cart);
      }
      return false;
    }

    if (existing) {
      existing.quantity = nextQty;
      existing.price = Number(product.price);
      existing.stock = stock;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        unit: product.unit,
        price: Number(product.price),
        original_price: Number(product.original_price) || Number(product.price),
        image: product.image,
        stock: stock,
        quantity: addQty
      });
    }

    S.saveCart(cart);
    window.MediCareApp.showToast(`Added ${product.name} to cart.`, 'success');
    return true;
  }

  function updateQuantity(productId, deltaOrAbsolute, isAbsolute) {
    const cart = S.getCart();
    const item = cart.find((c) => c.id === Number(productId));
    if (!item) return;

    const maxStock = Number(item.stock) || 1;
    let nextQty = isAbsolute ? parseInt(deltaOrAbsolute, 10) : item.quantity + deltaOrAbsolute;
    if (isNaN(nextQty) || nextQty < 1) {
      removeItem(productId);
      return;
    }
    if (nextQty > maxStock) {
      nextQty = maxStock;
      window.MediCareApp.showToast(`Maximum available stock (${maxStock}) reached.`, 'warning');
    }
    item.quantity = nextQty;
    S.saveCart(cart);
    renderCartPage();
  }

  function removeItem(productId) {
    const cart = S.getCart().filter((c) => c.id !== Number(productId));
    S.saveCart(cart);
    window.MediCareApp.showToast('Item removed from cart.', 'success');
    renderCartPage();
  }

  function clearCart() {
    S.clearCart();
    S.setPromoCode('');
    window.MediCareApp.showToast('Cart cleared.', 'success');
    renderCartPage();
  }

  function syncCartWithLatestCatalog(catalog) {
    if (!Array.isArray(catalog) || !catalog.length) return;
    let changed = false;
    const synced = S.getCart()
      .map((item) => {
        const fresh = catalog.find((p) => p.id === item.id);
        if (!fresh || Number(fresh.stock) <= 0) {
          changed = true;
          return null;
        }
        const cappedQty = Math.min(item.quantity, Number(fresh.stock));
        if (
          cappedQty !== item.quantity ||
          Number(fresh.price) !== item.price ||
          Number(fresh.stock) !== item.stock
        ) {
          changed = true;
        }
        return Object.assign({}, item, {
          name: fresh.name,
          brand: fresh.brand,
          price: Number(fresh.price),
          original_price: Number(fresh.original_price) || Number(fresh.price),
          stock: Number(fresh.stock),
          image: fresh.image,
          unit: fresh.unit,
          quantity: cappedQty
        });
      })
      .filter(Boolean);

    if (changed) {
      S.saveCart(synced);
    }
  }

  function renderCartPage() {
    const $container = $('#cartPageContent');
    if (!$container.length) return;

    const cart = S.getCart();
    if (!cart.length) {
      $container.html(`
        <div class="empty-state">
          <div style="font-size:2.4rem;margin-bottom:8px;">🛒</div>
          <h2>Your cart is empty.</h2>
          <p class="text-muted" style="margin-bottom:20px;">
            Explore our healthcare essentials, medical devices, and wellness products.
          </p>
          <a href="shop.html" class="btn btn-primary btn-lg">Start Shopping</a>
        </div>
      `);
      return;
    }

    const promoCode = S.getPromoCode();
    const totals = S.calculateTotals(cart, 'standard', promoCode);

    const rowsHtml = cart
      .map(function (item) {
        const itemSubtotal = Number(item.price) * Number(item.quantity);
        return `
          <div class="cart-item-row" data-id="${item.id}">
            <div class="cart-item-thumb">
              <img src="${S.escapeHtml(item.image)}" alt="${S.escapeHtml(item.name)}" />
            </div>
            <div>
              <h3 style="font-size:1rem;margin-bottom:4px;">
                <a href="product.html?id=${item.id}">${S.escapeHtml(item.name)}</a>
              </h3>
              <div class="text-muted" style="font-size:0.84rem;">
                ${S.escapeHtml(item.brand)} • ${S.escapeHtml(item.unit)}
              </div>
              <div style="font-size:0.85rem;margin-top:4px;">
                Unit Price: <strong>${S.formatINR(item.price)}</strong>
                <span class="text-muted"> (Stock: ${item.stock})</span>
              </div>
            </div>
            <div class="qty-stepper" aria-label="Quantity controls for ${S.escapeHtml(item.name)}">
              <button type="button" class="qty-btn js-cart-dec" data-id="${item.id}" aria-label="Decrease quantity">−</button>
              <input type="text" class="qty-input" value="${item.quantity}" readonly aria-label="Quantity" />
              <button type="button" class="qty-btn js-cart-inc" data-id="${item.id}" ${item.quantity >= item.stock ? 'disabled' : ''} aria-label="Increase quantity">+</button>
            </div>
            <div style="font-weight:700;min-width:80px;text-align:right;">
              ${S.formatINR(itemSubtotal)}
            </div>
            <div>
              <button type="button" class="btn btn-danger-outline btn-sm js-cart-remove" data-id="${item.id}">
                Remove
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    $container.html(`
      <div class="two-col-layout">
        <div class="surface-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
            <h2 style="font-size:1.25rem;margin:0;">Cart Items (${totals.totalQuantity})</h2>
            <button type="button" id="clearCartBtn" class="btn btn-danger-outline btn-sm">Clear Entire Cart</button>
          </div>
          <div>${rowsHtml}</div>
        </div>

        <aside class="surface-card">
          <h2 style="font-size:1.25rem;margin-bottom:16px;">Order Summary</h2>
          <div class="summary-row">
            <span>Total Items</span>
            <strong>${totals.totalQuantity}</strong>
          </div>
          <div class="summary-row">
            <span>Subtotal</span>
            <strong>${S.formatINR(totals.subtotal)}</strong>
          </div>
          <div class="summary-row">
            <span>Standard Delivery (Demo)</span>
            <strong>${totals.deliveryFee === 0 ? '<span class="text-primary">Free</span>' : S.formatINR(totals.deliveryFee)}</strong>
          </div>
          ${
            totals.discount > 0
              ? `<div class="summary-row text-primary">
                   <span>Sample Promo Discount (HEALTH10)</span>
                   <strong>− ${S.formatINR(totals.discount)}</strong>
                 </div>`
              : ''
          }
          <div class="summary-row summary-total">
            <span>Grand Total</span>
            <span>${S.formatINR(totals.grandTotal)}</span>
          </div>
          <p class="text-muted" style="font-size:0.8rem;margin:8px 0 14px;">
            Free Standard Demo Delivery on orders of ₹499 or above. Use sample code <strong>HEALTH10</strong> for a 10% academic discount.
          </p>

          <form id="promoForm" style="display:flex;gap:8px;margin-bottom:18px;">
            <input type="text" id="promoInput" class="form-control" placeholder="Promo code (HEALTH10)" value="${S.escapeHtml(promoCode)}" aria-label="Sample promo code" />
            <button type="submit" class="btn btn-outline btn-sm">Apply</button>
          </form>

          <a href="checkout.html" class="btn btn-primary btn-lg btn-block">Proceed to Checkout</a>
          <a href="shop.html" class="btn btn-outline btn-block" style="margin-top:10px;">Continue Shopping</a>
        </aside>
      </div>
    `);
  }

  // Global delegated click handlers for Add to Cart
  $(document).on('click', '.js-add-to-cart', function () {
    const id = Number($(this).data('id'));
    const cached = window.MediCareProducts ? window.MediCareProducts.getCachedProducts() : [];
    const found = cached.find((p) => p.id === id);

    if (found) {
      addToCart(found, 1);
    } else {
      window.MediCareProducts.fetchProducts().then(function (products) {
        const prod = products.find((p) => p.id === id);
        if (prod) addToCart(prod, 1);
      });
    }
  });

  $(document).on('click', '.js-cart-inc', function () {
    updateQuantity($(this).data('id'), 1, false);
  });

  $(document).on('click', '.js-cart-dec', function () {
    updateQuantity($(this).data('id'), -1, false);
  });

  $(document).on('click', '.js-cart-remove', function () {
    removeItem($(this).data('id'));
  });

  $(document).on('click', '#clearCartBtn', function () {
    clearCart();
  });

  $(document).on('submit', '#promoForm', function (e) {
    e.preventDefault();
    const code = ($('#promoInput').val() || '').trim().toUpperCase();
    if (!code) {
      S.setPromoCode('');
      renderCartPage();
      return;
    }
    if (code === 'HEALTH10') {
      S.setPromoCode(code);
      window.MediCareApp.showToast('Sample promo HEALTH10 applied (10% off).', 'success');
    } else {
      window.MediCareApp.showToast('Invalid promo code. Try HEALTH10.', 'warning');
    }
    renderCartPage();
  });

  $(function () {
    if ($('#cartPageContent').length) {
      window.MediCareProducts.fetchProducts()
        .then(function (catalog) {
          syncCartWithLatestCatalog(catalog);
          renderCartPage();
        })
        .catch(function () {
          renderCartPage();
        });
    }
  });

  return {
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
    syncCartWithLatestCatalog,
    renderCartPage
  };
})(window.jQuery);
