let allLoadedProducts = [];
let facetsLoaded = false;

const filterState = {
  search: '',
  category: 'all',
  gender: 'all',
  size: 'all',
  color: 'all',
  priceRange: 'all',
  inStock: false,
  discounted: false,
  newArrival: false,
  sort: 'featured',
};

const dropdownControllers = {};

function createCustomDropdown(containerId, options, initialValue, onChange) {
  const root = document.getElementById(containerId);
  if (!root) return null;

  const searchable = root.dataset.searchable === 'true';
  let currentValue = initialValue;
  let currentOptions = options;

  const getLabel = (val) => {
    const found = currentOptions.find((o) => o.value === val);
    return found ? found.label : currentOptions[0]?.label || 'Select';
  };

  const renderMenu = (query = '') => {
    const filtered = query
      ? currentOptions.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
      : currentOptions;

    return filtered
      .map(
        (opt) => `
      <div class="custom-select-option ${opt.value === currentValue ? 'selected' : ''}" data-value="${window.escapeHtml(opt.value)}">
        <span>${window.escapeHtml(opt.label)}</span>
        ${opt.value === currentValue ? '<span>&#10003;</span>' : ''}
      </div>
    `
      )
      .join('');
  };

  const render = () => {
    root.innerHTML = `
      <button type="button" class="custom-select-trigger" aria-expanded="false">
        <span class="custom-select-label">${window.escapeHtml(getLabel(currentValue))}</span>
        <i data-lucide="chevron-down" style="width:16px;height:16px;"></i>
      </button>
      <div class="custom-select-menu">
        ${searchable ? '<input type="text" class="custom-select-search" placeholder="Search..." />' : ''}
        <div class="custom-select-options">${renderMenu()}</div>
      </div>
    `;

    const trigger = root.querySelector('.custom-select-trigger');
    const searchBox = root.querySelector('.custom-select-search');
    const optionsList = root.querySelector('.custom-select-options');

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasOpen = root.classList.contains('open');
      document.querySelectorAll('.custom-select.open').forEach((el) => el.classList.remove('open'));
      if (!wasOpen) {
        root.classList.add('open');
        trigger.setAttribute('aria-expanded', 'true');
        if (searchBox) searchBox.focus();
      }
    });

    if (searchBox) {
      searchBox.addEventListener('click', (e) => e.stopPropagation());
      searchBox.addEventListener('input', () => {
        optionsList.innerHTML = renderMenu(searchBox.value);
      });
    }

    optionsList.addEventListener('click', (e) => {
      const optEl = e.target.closest('.custom-select-option');
      if (!optEl) return;
      currentValue = optEl.dataset.value;
      root.classList.remove('open');
      trigger.setAttribute('aria-expanded', 'false');
      root.querySelector('.custom-select-label').textContent = getLabel(currentValue);
      optionsList.innerHTML = renderMenu(searchBox ? searchBox.value : '');
      onChange(currentValue);
    });

    window.refreshIcons();
  };

  render();

  return {
    setValue(val) {
      currentValue = val;
      const labelEl = root.querySelector('.custom-select-label');
      if (labelEl) labelEl.textContent = getLabel(val);
      const optionsList = root.querySelector('.custom-select-options');
      if (optionsList) optionsList.innerHTML = renderMenu();
    },
    setOptions(newOptions, val) {
      currentOptions = newOptions;
      if (val !== undefined) currentValue = val;
      render();
    },
  };
}

function getPriceBounds(rangeKey) {
  switch (rangeKey) {
    case 'under_5000':
      return { maxPrice: 5000 };
    case '5000_12000':
      return { minPrice: 5000, maxPrice: 12000 };
    case '12000_20000':
      return { minPrice: 12000, maxPrice: 20000 };
    case 'above_20000':
      return { minPrice: 20000 };
    default:
      return {};
  }
}

function renderActiveChips() {
  const container = document.getElementById('activeFilterChips');
  if (!container) return;

  const chips = [];
  if (filterState.search) chips.push({ key: 'search', label: `Search: "${filterState.search}"` });
  if (filterState.category !== 'all') chips.push({ key: 'category', label: filterState.category });
  if (filterState.gender !== 'all') chips.push({ key: 'gender', label: filterState.gender });
  if (filterState.size !== 'all') chips.push({ key: 'size', label: `Size: ${filterState.size}` });
  if (filterState.color !== 'all') chips.push({ key: 'color', label: `Color: ${filterState.color}` });
  if (filterState.priceRange !== 'all') chips.push({ key: 'priceRange', label: `Price: ${filterState.priceRange.replace('_', ' - ')}` });
  if (filterState.inStock) chips.push({ key: 'inStock', label: 'In Stock Only' });
  if (filterState.discounted) chips.push({ key: 'discounted', label: 'On Winter Sale' });
  if (filterState.newArrival) chips.push({ key: 'newArrival', label: 'New Arrivals' });

  container.innerHTML = chips
    .map(
      (chip) => `
      <button type="button" class="filter-chip" data-clear-key="${chip.key}">
        <span>${window.escapeHtml(chip.label)}</span>
        <span aria-hidden="true">&times;</span>
      </button>
    `
    )
    .join('');
}

async function fetchAndRenderProducts() {
  const grid = document.getElementById('productsGrid');
  const countText = document.getElementById('productsCountText');
  if (!grid) return;

  window.renderLoadingSkeletons(grid, 6);
  renderActiveChips();

  const params = new URLSearchParams();
  if (filterState.search) params.set('search', filterState.search);
  if (filterState.category !== 'all') params.set('category', filterState.category);
  if (filterState.gender !== 'all') params.set('gender', filterState.gender);
  if (filterState.size !== 'all') params.set('size', filterState.size);
  if (filterState.color !== 'all') params.set('color', filterState.color);
  if (filterState.inStock) params.set('inStock', 'true');
  if (filterState.discounted) params.set('discounted', 'true');
  if (filterState.newArrival) params.set('newArrival', 'true');
  if (filterState.sort) params.set('sort', filterState.sort);

  const bounds = getPriceBounds(filterState.priceRange);
  if (bounds.minPrice !== undefined) params.set('minPrice', String(bounds.minPrice));
  if (bounds.maxPrice !== undefined) params.set('maxPrice', String(bounds.maxPrice));

  try {
    const data = await window.apiRequest(`/products?${params.toString()}`);
    allLoadedProducts = data.products || [];

    if (!facetsLoaded && data.facets) {
      facetsLoaded = true;
      dropdownControllers.category?.setOptions(
        [{ value: 'all', label: 'All Categories' }, ...data.facets.categories.map((c) => ({ value: c, label: c }))],
        filterState.category
      );
      dropdownControllers.gender?.setOptions(
        [{ value: 'all', label: 'All Genders' }, ...data.facets.genders.map((g) => ({ value: g, label: g }))],
        filterState.gender
      );
      dropdownControllers.size?.setOptions(
        [{ value: 'all', label: 'All Sizes' }, ...data.facets.sizes.map((s) => ({ value: s, label: s }))],
        filterState.size
      );
      dropdownControllers.color?.setOptions(
        [{ value: 'all', label: 'All Colors' }, ...data.facets.colors.map((c) => ({ value: c, label: c }))],
        filterState.color
      );
    }

    if (countText) {
      countText.textContent = `Showing ${allLoadedProducts.length} winter piece${allLoadedProducts.length === 1 ? '' : 's'}`;
    }

    if (allLoadedProducts.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon"><i data-lucide="search-x"></i></div>
          <h2 style="margin-bottom:8px;">No matching winter pieces</h2>
          <p style="color:var(--text-secondary);margin-bottom:18px;">
            Try adjusting or clearing your active filters.
          </p>
          <button type="button" id="emptyResetBtn" class="btn btn-primary">Clear All Filters</button>
        </div>
      `;
      document.getElementById('emptyResetBtn')?.addEventListener('click', resetAllFilters);
      window.refreshIcons();
      return;
    }

    grid.innerHTML = allLoadedProducts.map(window.createProductCardHTML).join('');
    window.bindProductCardActions(grid, allLoadedProducts);
    window.refreshIcons();
  } catch (err) {
    grid.innerHTML = `<p style="color:var(--danger);grid-column:1 / -1;">Failed to load products: ${window.escapeHtml(err.message)}</p>`;
  }
}

function resetAllFilters() {
  filterState.search = '';
  filterState.category = 'all';
  filterState.gender = 'all';
  filterState.size = 'all';
  filterState.color = 'all';
  filterState.priceRange = 'all';
  filterState.inStock = false;
  filterState.discounted = false;
  filterState.newArrival = false;
  filterState.sort = 'featured';

  const searchInput = document.getElementById('searchInput');
  const inStockCb = document.getElementById('inStockCheckbox');
  const discountedCb = document.getElementById('discountedCheckbox');
  const newArrivalCb = document.getElementById('newArrivalCheckbox');

  if (searchInput) searchInput.value = '';
  if (inStockCb) inStockCb.checked = false;
  if (discountedCb) discountedCb.checked = false;
  if (newArrivalCb) newArrivalCb.checked = false;

  dropdownControllers.category?.setValue('all');
  dropdownControllers.gender?.setValue('all');
  dropdownControllers.size?.setValue('all');
  dropdownControllers.color?.setValue('all');
  dropdownControllers.priceRange?.setValue('all');
  dropdownControllers.sort?.setValue('featured');

  fetchAndRenderProducts();
}

document.addEventListener('click', () => {
  document.querySelectorAll('.custom-select.open').forEach((el) => el.classList.remove('open'));
});

document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  filterState.category = urlParams.get('category') || 'all';
  filterState.gender = urlParams.get('gender') || 'all';
  filterState.sort = urlParams.get('sort') || 'featured';
  filterState.search = urlParams.get('search') || '';
  filterState.inStock = urlParams.get('inStock') === 'true';
  filterState.discounted = urlParams.get('discounted') === 'true';
  filterState.newArrival = urlParams.get('newArrival') === 'true';

  const searchInput = document.getElementById('searchInput');
  const inStockCb = document.getElementById('inStockCheckbox');
  const discountedCb = document.getElementById('discountedCheckbox');
  const newArrivalCb = document.getElementById('newArrivalCheckbox');
  const chipsContainer = document.getElementById('activeFilterChips');
  const mobileFilterBtn = document.getElementById('mobileFilterBtn');
  const filterSidebar = document.getElementById('filterSidebar');

  if (searchInput) searchInput.value = filterState.search;
  if (inStockCb) inStockCb.checked = filterState.inStock;
  if (discountedCb) discountedCb.checked = filterState.discounted;
  if (newArrivalCb) newArrivalCb.checked = filterState.newArrival;

  dropdownControllers.category = createCustomDropdown(
    'categoryDropdown',
    [{ value: 'all', label: 'All Categories' }],
    filterState.category,
    (val) => { filterState.category = val; fetchAndRenderProducts(); }
  );

  dropdownControllers.gender = createCustomDropdown(
    'genderDropdown',
    [{ value: 'all', label: 'All Genders' }],
    filterState.gender,
    (val) => { filterState.gender = val; fetchAndRenderProducts(); }
  );

  dropdownControllers.size = createCustomDropdown(
    'sizeDropdown',
    [{ value: 'all', label: 'All Sizes' }],
    filterState.size,
    (val) => { filterState.size = val; fetchAndRenderProducts(); }
  );

  dropdownControllers.color = createCustomDropdown(
    'colorDropdown',
    [{ value: 'all', label: 'All Colors' }],
    filterState.color,
    (val) => { filterState.color = val; fetchAndRenderProducts(); }
  );

  dropdownControllers.priceRange = createCustomDropdown(
    'priceDropdown',
    [
      { value: 'all', label: 'Any Price' },
      { value: 'under_5000', label: 'Under PKR 5,000' },
      { value: '5000_12000', label: 'PKR 5,000 - 12,000' },
      { value: '12000_20000', label: 'PKR 12,000 - 20,000' },
      { value: 'above_20000', label: 'Above PKR 20,000' },
    ],
    filterState.priceRange,
    (val) => { filterState.priceRange = val; fetchAndRenderProducts(); }
  );

  dropdownControllers.sort = createCustomDropdown(
    'sortDropdown',
    [
      { value: 'featured', label: 'Sort: Featured' },
      { value: 'newest', label: 'Sort: Newest' },
      { value: 'price_asc', label: 'Price: Low to High' },
      { value: 'price_desc', label: 'Price: High to Low' },
      { value: 'bestseller', label: 'Best Selling' },
    ],
    filterState.sort,
    (val) => { filterState.sort = val; fetchAndRenderProducts(); }
  );

  let debounceTimer;
  searchInput?.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      filterState.search = searchInput.value.trim();
      fetchAndRenderProducts();
    }, 260);
  });

  inStockCb?.addEventListener('change', () => { filterState.inStock = inStockCb.checked; fetchAndRenderProducts(); });
  discountedCb?.addEventListener('change', () => { filterState.discounted = discountedCb.checked; fetchAndRenderProducts(); });
  newArrivalCb?.addEventListener('change', () => { filterState.newArrival = newArrivalCb.checked; fetchAndRenderProducts(); });

  document.getElementById('clearFiltersBtn')?.addEventListener('click', resetAllFilters);
  mobileFilterBtn?.addEventListener('click', () => filterSidebar?.classList.toggle('open'));

  chipsContainer?.addEventListener('click', (e) => {
    const chip = e.target.closest('.filter-chip');
    if (!chip) return;
    const key = chip.dataset.clearKey;
    if (key === 'inStock' || key === 'discounted' || key === 'newArrival') {
      filterState[key] = false;
      if (key === 'inStock' && inStockCb) inStockCb.checked = false;
      if (key === 'discounted' && discountedCb) discountedCb.checked = false;
      if (key === 'newArrival' && newArrivalCb) newArrivalCb.checked = false;
    } else if (key === 'search') {
      filterState.search = '';
      if (searchInput) searchInput.value = '';
    } else {
      filterState[key] = 'all';
      dropdownControllers[key]?.setValue('all');
    }
    fetchAndRenderProducts();
  });

  fetchAndRenderProducts();
});
