/**
 * MediCare Shop Search, Filter, & Sort Module
 * Performs live AJAX-backed filtering, debounced search, sorting,
 * availability filtering, and price range filtering on shop.html.
 */
window.MediCareSearch = (function ($) {
  if (!$('#shopProductsGrid').length) {
    return {};
  }

  const state = {
    search: '',
    category: 'All',
    sort: 'featured',
    availability: 'all',
    priceRange: 'all',
    maxPrice: 2000
  };

  let allProducts = [];
  let debounceTimer = null;

  function readUrlParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('category')) {
      state.category = params.get('category');
    }
    if (params.get('search')) {
      state.search = params.get('search');
      $('#shopSearchInput').val(state.search);
    }
    if (params.get('simulateError') === '1') {
      return 'data/missing-products.json';
    }
    return 'data/products.json';
  }

  function renderCategoryFilters(categories) {
    const $list = $('#categoryFilterList');
    if (!$list.length) return;
    const S = window.MediCareStorage;

    const buttons = [
      `<button type="button" class="filter-chip-btn ${state.category === 'All' ? 'active' : ''}" data-category="All">
         <span>All Categories</span>
         <span>${allProducts.length}</span>
       </button>`
    ];

    categories.forEach(function (cat) {
      const count = allProducts.filter((p) => p.category === cat.name).length;
      const active = state.category === cat.name ? 'active' : '';
      buttons.push(
        `<button type="button" class="filter-chip-btn ${active}" data-category="${S.escapeHtml(cat.name)}">
           <span>${S.escapeHtml(cat.name)}</span>
           <span>${count}</span>
         </button>`
      );
    });

    $list.html(buttons.join(''));
  }

  function matchesPriceRange(price) {
    if (price > state.maxPrice) return false;
    switch (state.priceRange) {
      case 'under-100':
        return price < 100;
      case '100-500':
        return price >= 100 && price <= 500;
      case '500-1000':
        return price > 500 && price <= 1000;
      case 'above-1000':
        return price > 1000;
      default:
        return true;
    }
  }

  function applyFiltersAndRender() {
    const $grid = $('#shopProductsGrid');
    const S = window.MediCareStorage;
    const query = state.search.trim().toLowerCase();

    $('#clearSearchBtn').toggleClass('visible', query.length > 0);

    let filtered = allProducts.filter(function (p) {
      if (state.category !== 'All' && p.category !== state.category) {
        return false;
      }
      if (state.availability === 'in-stock' && Number(p.stock) <= 0) {
        return false;
      }
      if (state.availability === 'out-of-stock' && Number(p.stock) > 0) {
        return false;
      }
      if (!matchesPriceRange(Number(p.price))) {
        return false;
      }
      if (query) {
        const haystack = [
          p.name,
          p.brand,
          p.category,
          p.description,
          Array.isArray(p.keywords) ? p.keywords.join(' ') : ''
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    // Sort
    filtered = filtered.slice().sort(function (a, b) {
      switch (state.sort) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'rating-desc':
          return b.rating - a.rating;
        case 'featured':
        default:
          return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.id - b.id;
      }
    });

    $('#resultsCountText').text(
      `Showing ${filtered.length} of ${allProducts.length} healthcare products`
    );

    if (!filtered.length) {
      $grid.html(`
        <div class="empty-state" style="grid-column:1/-1;">
          <h3>No matching healthcare products found</h3>
          <p class="text-muted">Try adjusting your search keywords, category, or price filters.</p>
          <button type="button" id="resetShopFiltersBtn" class="btn btn-secondary">Reset All Filters</button>
        </div>
      `);
      return;
    }

    $grid.html(filtered.map(window.MediCareProducts.renderProductCard).join(''));
    $('#shopLoadingIndicator').hide();
  }

  function triggerAjaxSearch() {
    $('#shopLoadingIndicator').show();
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      // Re-query JSON via jQuery AJAX for dynamic product updates
      $.ajax({
        url: 'data/products.json',
        method: 'GET',
        dataType: 'json',
        success: function (data) {
          allProducts = window.MediCareStorage.mergeCatalogWithLocalChanges(data);
          applyFiltersAndRender();
          $('#shopLoadingIndicator').hide();
        },
        error: function () {
          $('#shopLoadingIndicator').hide();
          applyFiltersAndRender();
        }
      });
    }, 220);
  }

  function resetAllFilters() {
    state.search = '';
    state.category = 'All';
    state.sort = 'featured';
    state.availability = 'all';
    state.priceRange = 'all';
    state.maxPrice = 2000;

    $('#shopSearchInput').val('');
    $('#sortSelect').val('featured');
    $('#availabilitySelect').val('all');
    $('#priceRangeSelect').val('all');
    $('#priceSlider').val(2000);
    $('#priceSliderVal').text(window.MediCareStorage.formatINR(2000));
    $('.filter-chip-btn').removeClass('active');
    $('.filter-chip-btn[data-category="All"]').addClass('active');

    applyFiltersAndRender();
  }

  function initShop() {
    const productUrl = readUrlParams();
    const $grid = $('#shopProductsGrid');
    $grid.html(
      '<div class="loading-state" style="grid-column:1/-1;"><div class="spinner"></div><p>Loading healthcare catalog via AJAX...</p></div>'
    );

    Promise.all([
      window.MediCareProducts.fetchProducts({ url: productUrl }),
      window.MediCareProducts.fetchCategories().catch(() => [])
    ])
      .then(function ([products, categories]) {
        allProducts = products;
        renderCategoryFilters(categories);
        applyFiltersAndRender();
      })
      .catch(function (err) {
        $grid.html(`
          <div class="alert alert-error" style="grid-column:1/-1;">
            <div>
              <strong>Products could not be loaded.</strong><br/>
              <span>${window.MediCareStorage.escapeHtml(err.message)}</span>
            </div>
          </div>
        `);
      });

    $('#shopSearchInput').on('input', function () {
      state.search = $(this).val();
      triggerAjaxSearch();
    });

    $('#clearSearchBtn').on('click', function () {
      state.search = '';
      $('#shopSearchInput').val('').focus();
      applyFiltersAndRender();
    });

    $('#categoryFilterList').on('click', '.filter-chip-btn', function () {
      state.category = $(this).data('category');
      $('.filter-chip-btn').removeClass('active');
      $(this).addClass('active');
      applyFiltersAndRender();
    });

    $('#sortSelect').on('change', function () {
      state.sort = $(this).val();
      applyFiltersAndRender();
    });

    $('#availabilitySelect').on('change', function () {
      state.availability = $(this).val();
      applyFiltersAndRender();
    });

    $('#priceRangeSelect').on('change', function () {
      state.priceRange = $(this).val();
      applyFiltersAndRender();
    });

    $('#priceSlider').on('input', function () {
      state.maxPrice = Number($(this).val());
      $('#priceSliderVal').text(window.MediCareStorage.formatINR(state.maxPrice));
      applyFiltersAndRender();
    });

    $(document).on('click', '#resetShopFiltersBtn, #sidebarResetBtn', resetAllFilters);
  }

  $(initShop);

  return {
    resetAllFilters
  };
})(window.jQuery);
