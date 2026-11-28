/**
 * MediCare Centralized Storage & Utility Module
 * Handles LocalStorage/SessionStorage safely with corruption recovery.
 */
window.MediCareStorage = (function () {
  const KEYS = {
    CART: 'medicare_cart',
    WISHLIST: 'medicare_wishlist',
    ORDERS: 'medicare_orders',
    PROFILE: 'medicare_profile',
    STOCK_OVERRIDES: 'medicare_stock_overrides',
    ADMIN_CUSTOM_PRODUCTS: 'medicare_admin_custom_products',
    ADMIN_EDITED_PRODUCTS: 'medicare_admin_edited_products',
    ADMIN_DELETED_IDS: 'medicare_admin_deleted_ids',
    PROMO_CODE: 'medicare_promo_code'
  };

  const TRACKING_STAGES = [
    'Order Placed',
    'Order Confirmed',
    'Preparing Your Order',
    'Ready for Delivery',
    'Delivered'
  ];

  function safeGet(storage, key, fallback) {
    try {
      const raw = storage.getItem(key);
      if (raw === null || raw === undefined || raw === '') {
        return fallback;
      }
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (err) {
      console.warn('Recovering corrupted storage key:', key, err);
      try {
        storage.removeItem(key);
      } catch (e) {
        // Ignore storage removal errors
      }
      return fallback;
    }
  }

  function safeSet(storage, key, value) {
    try {
      storage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error('Unable to persist storage key:', key, err);
      return false;
    }
  }

  // Cart helpers
  function getCart() {
    const items = safeGet(localStorage, KEYS.CART, []);
    if (!Array.isArray(items)) return [];
    return items.filter(
      (item) =>
        item &&
        typeof item.id === 'number' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0
    );
  }

  function saveCart(items) {
    const valid = Array.isArray(items) ? items : [];
    safeSet(localStorage, KEYS.CART, valid);
    window.dispatchEvent(new CustomEvent('medicare:cart-updated', { detail: valid }));
  }

  function clearCart() {
    saveCart([]);
  }

  function getCartCount() {
    return getCart().reduce((sum, item) => sum + item.quantity, 0);
  }

  // Wishlist helpers
  function getWishlist() {
    const ids = safeGet(localStorage, KEYS.WISHLIST, []);
    if (!Array.isArray(ids)) return [];
    return ids.filter((id) => typeof id === 'number');
  }

  function saveWishlist(ids) {
    const unique = Array.from(new Set((Array.isArray(ids) ? ids : []).filter((id) => typeof id === 'number')));
    safeSet(localStorage, KEYS.WISHLIST, unique);
    window.dispatchEvent(new CustomEvent('medicare:wishlist-updated', { detail: unique }));
  }

  function isInWishlist(productId) {
    return getWishlist().includes(Number(productId));
  }

  // Promo code helper (session or local)
  function getPromoCode() {
    return safeGet(sessionStorage, KEYS.PROMO_CODE, '');
  }

  function setPromoCode(code) {
    safeSet(sessionStorage, KEYS.PROMO_CODE, (code || '').trim().toUpperCase());
  }

  // Orders helpers
  function getOrders() {
    const orders = safeGet(localStorage, KEYS.ORDERS, []);
    return Array.isArray(orders) ? orders : [];
  }

  function saveOrders(orders) {
    safeSet(localStorage, KEYS.ORDERS, Array.isArray(orders) ? orders : []);
  }

  function getOrderById(orderId) {
    return getOrders().find((o) => o.orderId === orderId) || null;
  }

  function generateUniqueOrderId() {
    const existingIds = new Set(getOrders().map((o) => o.orderId));
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const prefix = `MC-${y}${m}${d}-`;

    let seq = getOrders().length + 1;
    let candidate = `${prefix}${String(seq).padStart(3, '0')}`;
    while (existingIds.has(candidate)) {
      seq += 1;
      candidate = `${prefix}${String(seq).padStart(3, '0')}`;
    }
    return candidate;
  }

  // Profile helpers
  function getProfile() {
    const defaultProfile = {
      name: 'Aarav Sharma',
      email: 'aarav.demo@medicare.edu',
      mobile: '9876543210',
      address: '42 Green Park Avenue',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
      loggedIn: true
    };
    const stored = safeGet(localStorage, KEYS.PROFILE, defaultProfile);
    return Object.assign({}, defaultProfile, stored || {});
  }

  function saveProfile(profile) {
    const current = getProfile();
    const updated = Object.assign({}, current, profile);
    safeSet(localStorage, KEYS.PROFILE, updated);
    return updated;
  }

  // Demo stock & admin product overrides
  function getStockOverrides() {
    const data = safeGet(localStorage, KEYS.STOCK_OVERRIDES, {});
    return data && typeof data === 'object' ? data : {};
  }

  function setStockOverride(productId, stock) {
    const overrides = getStockOverrides();
    overrides[String(productId)] = Math.max(0, Number(stock) || 0);
    safeSet(localStorage, KEYS.STOCK_OVERRIDES, overrides);
  }

  function decrementStockForOrder(items, catalog) {
    items.forEach((item) => {
      const prod = catalog.find((p) => p.id === item.id);
      if (prod) {
        const nextStock = Math.max(0, Number(prod.stock) - Number(item.quantity));
        setStockOverride(prod.id, nextStock);
      }
    });
  }

  function getAdminCustomProducts() {
    const list = safeGet(localStorage, KEYS.ADMIN_CUSTOM_PRODUCTS, []);
    return Array.isArray(list) ? list : [];
  }

  function saveAdminCustomProducts(list) {
    safeSet(localStorage, KEYS.ADMIN_CUSTOM_PRODUCTS, Array.isArray(list) ? list : []);
  }

  function getAdminEditedProducts() {
    const obj = safeGet(localStorage, KEYS.ADMIN_EDITED_PRODUCTS, {});
    return obj && typeof obj === 'object' ? obj : {};
  }

  function saveAdminEditedProducts(obj) {
    safeSet(localStorage, KEYS.ADMIN_EDITED_PRODUCTS, obj || {});
  }

  function getAdminDeletedIds() {
    const ids = safeGet(localStorage, KEYS.ADMIN_DELETED_IDS, []);
    return Array.isArray(ids) ? ids : [];
  }

  function saveAdminDeletedIds(ids) {
    safeSet(localStorage, KEYS.ADMIN_DELETED_IDS, Array.isArray(ids) ? ids : []);
  }

  function mergeCatalogWithLocalChanges(baseProducts) {
    const deleted = new Set(getAdminDeletedIds());
    const edited = getAdminEditedProducts();
    const stockOverrides = getStockOverrides();
    const custom = getAdminCustomProducts();

    const merged = (Array.isArray(baseProducts) ? baseProducts : [])
      .filter((p) => !deleted.has(p.id))
      .map((p) => {
        const patch = edited[String(p.id)] || {};
        const item = Object.assign({}, p, patch);
        if (Object.prototype.hasOwnProperty.call(stockOverrides, String(item.id))) {
          item.stock = stockOverrides[String(item.id)];
        }
        return item;
      });

    custom.forEach((cp) => {
      if (!deleted.has(cp.id)) {
        const item = Object.assign({}, cp);
        if (Object.prototype.hasOwnProperty.call(stockOverrides, String(item.id))) {
          item.stock = stockOverrides[String(item.id)];
        }
        merged.push(item);
      }
    });

    return merged;
  }

  // Formatting utilities
  function formatINR(amount) {
    const num = Number(amount) || 0;
    return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 0 });
  }

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTime(isoString) {
    try {
      const date = new Date(isoString);
      return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return isoString || '';
    }
  }

  function calculateDiscountPercent(price, originalPrice) {
    if (!originalPrice || originalPrice <= price) return 0;
    return Math.round(((originalPrice - price) / originalPrice) * 100);
  }

  function calculateTotals(cartItems, deliveryType, promoCode) {
    const subtotal = cartItems.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    );
    const totalQuantity = cartItems.reduce((sum, item) => sum + Number(item.quantity), 0);

    let deliveryFee = 0;
    if (subtotal > 0) {
      if (deliveryType === 'express') {
        deliveryFee = 99;
      } else {
        deliveryFee = subtotal >= 499 ? 0 : 49;
      }
    }

    let discount = 0;
    const normalizedCode = (promoCode || '').trim().toUpperCase();
    if (subtotal > 0 && normalizedCode === 'HEALTH10') {
      discount = Math.round(subtotal * 0.1);
    }

    const grandTotal = Math.max(0, subtotal + deliveryFee - discount);
    return {
      subtotal,
      totalQuantity,
      deliveryFee,
      discount,
      grandTotal,
      promoApplied: normalizedCode === 'HEALTH10' && discount > 0
    };
  }

  return {
    KEYS,
    TRACKING_STAGES,
    getCart,
    saveCart,
    clearCart,
    getCartCount,
    getWishlist,
    saveWishlist,
    isInWishlist,
    getPromoCode,
    setPromoCode,
    getOrders,
    saveOrders,
    getOrderById,
    generateUniqueOrderId,
    getProfile,
    saveProfile,
    setStockOverride,
    decrementStockForOrder,
    getAdminCustomProducts,
    saveAdminCustomProducts,
    getAdminEditedProducts,
    saveAdminEditedProducts,
    getAdminDeletedIds,
    saveAdminDeletedIds,
    mergeCatalogWithLocalChanges,
    formatINR,
    escapeHtml,
    formatDateTime,
    calculateDiscountPercent,
    calculateTotals
  };
})();
