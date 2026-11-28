/**
 * MediCare Global Application Shell
 * Manages header chrome, sticky state, navigation active states, live badges,
 * global search redirect, mobile menu, and toast notifications.
 */
window.MediCareApp = (function ($) {
  const PLACEHOLDER_IMG = 'assets/images/icons/placeholder.svg';

  function showToast(message, type) {
    let $container = $('#toastContainer');
    if (!$container.length) {
      $('body').append('<div id="toastContainer" class="toast-container" aria-live="polite"></div>');
      $container = $('#toastContainer');
    }
    const toastClass =
      type === 'error'
        ? 'toast-error'
        : type === 'warning'
        ? 'toast-warning'
        : 'toast-success';

    const $toast = $(
      `<div class="toast ${toastClass}" role="status">
         <span>${window.MediCareStorage.escapeHtml(message)}</span>
         <button type="button" aria-label="Close notification" style="background:none;border:none;color:#fff;font-weight:700;">×</button>
       </div>`
    );

    $toast.find('button').on('click', function () {
      $toast.remove();
    });

    $container.append($toast);
    setTimeout(function () {
      $toast.remove();
    }, 3400);
  }

  function updateHeaderBadges() {
    const cartCount = window.MediCareStorage.getCartCount();
    const wishlistCount = window.MediCareStorage.getWishlist().length;

    $('.js-cart-count').each(function () {
      const $el = $(this);
      $el.text(cartCount);
      $el.toggleClass('is-zero', cartCount === 0);
    });

    $('.js-wishlist-count').each(function () {
      const $el = $(this);
      $el.text(wishlistCount);
      $el.toggleClass('is-zero', wishlistCount === 0);
    });
  }

  function markActiveNav() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    $('.main-nav .nav-link, .mobile-nav-list .nav-link').each(function () {
      const href = $(this).attr('href') || '';
      const target = href.split('?')[0];
      if (target === path) {
        $(this).addClass('active');
      }
    });
  }

  function handleHeaderSearch(query) {
    const q = (query || '').trim();
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    if (currentPage === 'shop.html' && $('#shopSearchInput').length) {
      $('#shopSearchInput').val(q).trigger('input');
      return;
    }
    const url = q ? `shop.html?search=${encodeURIComponent(q)}` : 'shop.html';
    window.location.href = url;
  }

  function setupBrokenImageFallback() {
    document.addEventListener(
      'error',
      function (e) {
        const target = e.target;
        if (target && target.tagName === 'IMG' && !target.dataset.fallbackApplied) {
          target.dataset.fallbackApplied = 'true';
          target.src = PLACEHOLDER_IMG;
        }
      },
      true
    );
  }

  function init() {
    updateHeaderBadges();
    markActiveNav();
    setupBrokenImageFallback();

    window.addEventListener('medicare:cart-updated', updateHeaderBadges);
    window.addEventListener('medicare:wishlist-updated', updateHeaderBadges);

    $(window).on('scroll', function () {
      const scrolled = $(window).scrollTop() > 12;
      $('.site-header').toggleClass('is-scrolled', scrolled);
    });

    $('#mobileMenuToggle').on('click', function () {
      const $drawer = $('#mobileDrawer');
      const isOpen = $drawer.hasClass('open');
      $drawer.toggleClass('open', !isOpen);
      $(this).attr('aria-expanded', String(!isOpen));
    });

    $('#headerSearchForm, #mobileSearchForm, #heroSearchForm').on('submit', function (e) {
      e.preventDefault();
      const q = $(this).find('input[type="search"], input[type="text"]').val();
      handleHeaderSearch(q);
    });
  }

  $(init);

  return {
    showToast,
    updateHeaderBadges,
    PLACEHOLDER_IMG
  };
})(window.jQuery);
