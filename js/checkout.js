/**
 * MediCare Checkout & Order Placement Module
 * Validates customer details, recalculates totals against live JSON stock,
 * prevents duplicate order submissions, generates unique Order IDs, and saves to LocalStorage.
 */
window.MediCareCheckout = (function ($) {
  if (!$('#checkoutForm').length) {
    return {};
  }

  const S = window.MediCareStorage;
  let isSubmitting = false;

  function renderOrderSummary() {
    const cart = S.getCart();
    if (!cart.length) {
      $('#checkoutLayout').html(`
        <div class="empty-state" style="grid-column:1/-1;">
          <h2>Your cart is empty</h2>
          <p class="text-muted" style="margin-bottom:18px;">Add healthcare products before proceeding to checkout.</p>
          <a href="shop.html" class="btn btn-primary">Go to Shop</a>
        </div>
      `);
      return;
    }

    const deliveryType = $('input[name="deliveryOption"]:checked').val() || 'standard';
    const promoCode = S.getPromoCode();
    const totals = S.calculateTotals(cart, deliveryType, promoCode);

    const itemsHtml = cart
      .map(
        (item) => `
          <div class="summary-row" style="font-size:0.88rem;border-bottom:1px solid var(--color-border);padding:8px 0;">
            <div>
              <strong>${S.escapeHtml(item.name)}</strong>
              <div class="text-muted">Qty: ${item.quantity} × ${S.formatINR(item.price)}</div>
            </div>
            <strong>${S.formatINR(item.price * item.quantity)}</strong>
          </div>
        `
      )
      .join('');

    $('#checkoutItemsList').html(itemsHtml);
    $('#checkoutSubtotal').text(S.formatINR(totals.subtotal));
    $('#checkoutDeliveryFee').text(
      totals.deliveryFee === 0 ? 'Free' : S.formatINR(totals.deliveryFee)
    );
    if (totals.discount > 0) {
      $('#checkoutDiscountRow').show();
      $('#checkoutDiscount').text('− ' + S.formatINR(totals.discount));
    } else {
      $('#checkoutDiscountRow').hide();
    }
    $('#checkoutGrandTotal').text(S.formatINR(totals.grandTotal));
  }

  function prefillCustomerInfo() {
    const profile = S.getProfile();
    if (!$('#custName').val()) $('#custName').val(profile.name || '');
    if (!$('#custMobile').val()) $('#custMobile').val(profile.mobile || '');
    if (!$('#custEmail').val()) $('#custEmail').val(profile.email || '');
    if (!$('#custAddress').val()) $('#custAddress').val(profile.address || '');
    if (!$('#custCity').val()) $('#custCity').val(profile.city || '');
    if (!$('#custState').val()) $('#custState').val(profile.state || '');
    if (!$('#custPincode').val()) $('#custPincode').val(profile.pincode || '');
  }

  function setFieldError(id, message) {
    const $field = $('#' + id);
    const $err = $('#' + id + 'Error');
    $field.toggleClass('is-invalid', !!message);
    $err.text(message || '');
  }

  function validateForm() {
    let valid = true;
    const name = ($('#custName').val() || '').trim();
    const mobile = ($('#custMobile').val() || '').trim();
    const email = ($('#custEmail').val() || '').trim();
    const address = ($('#custAddress').val() || '').trim();
    const city = ($('#custCity').val() || '').trim();
    const state = ($('#custState').val() || '').trim();
    const pincode = ($('#custPincode').val() || '').trim();

    if (name.length < 3) {
      setFieldError('custName', 'Please enter a valid full name (at least 3 characters).');
      valid = false;
    } else {
      setFieldError('custName', '');
    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setFieldError('custMobile', 'Enter a valid 10-digit Indian mobile number.');
      valid = false;
    } else {
      setFieldError('custMobile', '');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError('custEmail', 'Enter a valid email address.');
      valid = false;
    } else {
      setFieldError('custEmail', '');
    }

    if (address.length < 8) {
      setFieldError('custAddress', 'Please enter your complete delivery address.');
      valid = false;
    } else {
      setFieldError('custAddress', '');
    }

    if (city.length < 2) {
      setFieldError('custCity', 'Please enter your city.');
      valid = false;
    } else {
      setFieldError('custCity', '');
    }

    if (state.length < 2) {
      setFieldError('custState', 'Please enter your state.');
      valid = false;
    } else {
      setFieldError('custState', '');
    }

    if (!/^\d{6}$/.test(pincode)) {
      setFieldError('custPincode', 'Enter a valid 6-digit PIN code.');
      valid = false;
    } else {
      setFieldError('custPincode', '');
    }

    return valid;
  }

  function handlePlaceOrder(e) {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }

    if (!validateForm()) {
      window.MediCareApp.showToast('Please fix the highlighted checkout fields.', 'error');
      return;
    }

    const cart = S.getCart();
    if (!cart.length) {
      window.MediCareApp.showToast('Your cart is empty.', 'error');
      renderOrderSummary();
      return;
    }

    isSubmitting = true;
    const $submitBtn = $('#placeOrderBtn');
    $submitBtn.prop('disabled', true).text('Placing Demo Order...');

    window.MediCareProducts.fetchProducts()
      .then(function (catalog) {
        // Verify stock and availability for every cart item
        for (let i = 0; i < cart.length; i += 1) {
          const item = cart[i];
          const prod = catalog.find((p) => p.id === item.id);
          if (!prod || prod.requires_prescription) {
            throw new Error(`Product "${item.name}" is unavailable for demo purchase.`);
          }
          if (Number(prod.stock) < Number(item.quantity)) {
            throw new Error(
              `Insufficient demo stock for "${prod.name}". Available: ${prod.stock}.`
            );
          }
        }

        const deliveryType = $('input[name="deliveryOption"]:checked').val() || 'standard';
        const paymentMethod = $('input[name="paymentMethod"]:checked').val() || 'Cash on Delivery (Demo)';
        const promoCode = S.getPromoCode();

        // Recalculate prices from authoritative JSON catalog
        const verifiedItems = cart.map(function (item) {
          const prod = catalog.find((p) => p.id === item.id);
          return {
            id: prod.id,
            name: prod.name,
            brand: prod.brand,
            unit: prod.unit,
            image: prod.image,
            price: Number(prod.price),
            quantity: Number(item.quantity),
            subtotal: Number(prod.price) * Number(item.quantity)
          };
        });

        const totals = S.calculateTotals(verifiedItems, deliveryType, promoCode);
        const orderId = S.generateUniqueOrderId();
        const nowIso = new Date().toISOString();

        const orderRecord = {
          orderId: orderId,
          createdAt: nowIso,
          status: 'Order Placed',
          trackingStepIndex: 0,
          filterBucket: 'Pending',
          customer: {
            name: ($('#custName').val() || '').trim(),
            mobile: ($('#custMobile').val() || '').trim(),
            email: ($('#custEmail').val() || '').trim(),
            address: ($('#custAddress').val() || '').trim(),
            city: ($('#custCity').val() || '').trim(),
            state: ($('#custState').val() || '').trim(),
            pincode: ($('#custPincode').val() || '').trim(),
            instructions: ($('#custInstructions').val() || '').trim()
          },
          deliveryOption:
            deliveryType === 'express'
              ? 'Express Delivery (Demo - 1-2 Days)'
              : 'Standard Delivery (Demo - 3-5 Days)',
          deliveryType: deliveryType,
          estimatedWindow:
            deliveryType === 'express' ? '1–2 Business Days (Simulated)' : '3–5 Business Days (Simulated)',
          paymentMethod: paymentMethod,
          items: verifiedItems,
          totalQuantity: totals.totalQuantity,
          subtotal: totals.subtotal,
          deliveryFee: totals.deliveryFee,
          discount: totals.discount,
          grandTotal: totals.grandTotal
        };

        const orders = S.getOrders();
        orders.unshift(orderRecord);
        S.saveOrders(orders);

        // Save customer details to profile for convenience
        S.saveProfile({
          name: orderRecord.customer.name,
          mobile: orderRecord.customer.mobile,
          email: orderRecord.customer.email,
          address: orderRecord.customer.address,
          city: orderRecord.customer.city,
          state: orderRecord.customer.state,
          pincode: orderRecord.customer.pincode
        });

        // Update demo inventory and clear cart
        S.decrementStockForOrder(verifiedItems, catalog);
        S.clearCart();
        S.setPromoCode('');

        setTimeout(function () {
          window.location.href = `order-success.html?orderId=${encodeURIComponent(orderId)}`;
        }, 450);
      })
      .catch(function (err) {
        isSubmitting = false;
        $submitBtn.prop('disabled', false).text('Place Demo Order');
        window.MediCareApp.showToast(err.message || 'Unable to place order.', 'error');
      });
  }

  $(function () {
    prefillCustomerInfo();
    renderOrderSummary();
    $('input[name="deliveryOption"]').on('change', renderOrderSummary);
    $('#checkoutForm').on('submit', handlePlaceOrder);
  });

  return {};
})(window.jQuery);
