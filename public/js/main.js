const CATEGORY_ICONS = {
  'Puffer Jackets': 'cloud-snow',
  'Leather Jackets': 'shield',
  'Winter Coats': 'shirt',
  'Winter Jackets': 'wind',
  "Men's Hoodies": 'layers',
  "Women's Hoodies": 'sparkles',
  Sweaters: 'sun-snow',
  Sweatshirts: 'shirt',
  'Thermal Wear': 'thermometer',
  Beanies: 'crown',
  Scarves: 'ribbon',
  Gloves: 'hand',
  'Winter Accessories': 'gift',
};

async function loadHomepageSections() {
  const categoriesGrid = document.getElementById('categoriesGrid');
  const trendingGrid = document.getElementById('trendingProductsGrid');
  const jacketsGrid = document.getElementById('jacketsProductsGrid');
  const hoodiesGrid = document.getElementById('hoodiesProductsGrid');
  const newArrivalsGrid = document.getElementById('newArrivalsGrid');

  [trendingGrid, jacketsGrid, hoodiesGrid, newArrivalsGrid].forEach((grid) => {
    if (grid) window.renderLoadingSkeletons(grid, 4);
  });

  try {
    const data = await window.apiRequest('/products');
    const products = data.products || [];

    if (categoriesGrid) {
      const counts = products.reduce((acc, p) => {
        acc[p.category] = (acc[p.category] || 0) + 1;
        return acc;
      }, {});

      categoriesGrid.innerHTML = Object.entries(counts)
        .slice(0, 6)
        .map(([category, count]) => {
          const icon = CATEGORY_ICONS[category] || 'snowflake';
          return `
            <a href="products.html?category=${encodeURIComponent(category)}" class="category-card">
              <div class="category-icon"><i data-lucide="${icon}"></i></div>
              <div class="category-name">${window.escapeHtml(category)}</div>
              <div class="category-count">${count} piece${count === 1 ? '' : 's'}</div>
            </a>
          `;
        })
        .join('');
    }

    if (trendingGrid) {
      const trending = products.filter((p) => p.featured).slice(0, 4);
      const list = trending.length ? trending : products.slice(0, 4);
      trendingGrid.innerHTML = list.map(window.createProductCardHTML).join('');
      window.bindProductCardActions(trendingGrid, list);
    }

    if (jacketsGrid) {
      const jackets = products
        .filter((p) =>
          ['Puffer Jackets', 'Leather Jackets', 'Winter Jackets', 'Winter Coats'].includes(p.category)
        )
        .slice(0, 4);
      jacketsGrid.innerHTML = jackets.map(window.createProductCardHTML).join('');
      window.bindProductCardActions(jacketsGrid, jackets);
    }

    if (hoodiesGrid) {
      const hoodies = products
        .filter((p) => ["Men's Hoodies", "Women's Hoodies", 'Sweatshirts', 'Sweaters'].includes(p.category))
        .slice(0, 4);
      hoodiesGrid.innerHTML = hoodies.map(window.createProductCardHTML).join('');
      window.bindProductCardActions(hoodiesGrid, hoodies);
    }

    if (newArrivalsGrid) {
      const arrivals = products.filter((p) => p.newArrival).slice(0, 4);
      const list = arrivals.length ? arrivals : products.slice(0, 4);
      newArrivalsGrid.innerHTML = list.map(window.createProductCardHTML).join('');
      window.bindProductCardActions(newArrivalsGrid, list);
    }

    window.refreshIcons();
  } catch (err) {
    if (trendingGrid) {
      trendingGrid.innerHTML = `<p style="color:var(--danger);grid-column:1 / -1;">Unable to load winter catalog: ${window.escapeHtml(err.message)}</p>`;
    }
  }
}

function initNewsletterForm() {
  const form = document.getElementById('newsletterForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const emailInput = document.getElementById('newsletterEmail');
    const btn = document.getElementById('newsletterBtn');
    const email = emailInput.value.trim();

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      window.showToast('Please enter a valid email address.', 'error');
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Subscribing...';

    try {
      const res = await window.apiRequest('/newsletter/subscribe', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      window.showToast(res.message || 'Subscribed to WINTERWEAR!');
      emailInput.value = '';
    } catch (err) {
      window.showToast(err.message || 'Subscription failed.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Subscribe';
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  loadHomepageSections();
  initNewsletterForm();
});
