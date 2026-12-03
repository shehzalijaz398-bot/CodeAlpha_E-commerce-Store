const ANIME_MASCOT_SVG = `
  <svg width="26" height="16" viewBox="0 0 26 16" fill="none" aria-hidden="true">
    <path d="M4 15C4 9.5 7.5 5 13 5C18.5 5 22 9.5 22 15H4Z" fill="var(--btn-bg)" stroke="var(--accent)" stroke-width="1.2"/>
    <path d="M5 7L3 1L9 4.5Z" fill="var(--btn-bg)" stroke="var(--accent)" stroke-width="1"/>
    <path d="M21 7L23 1L17 4.5Z" fill="var(--btn-bg)" stroke="var(--accent)" stroke-width="1"/>
    <circle cx="10" cy="10.5" r="1.3" fill="var(--accent)"/>
    <circle cx="16" cy="10.5" r="1.3" fill="var(--accent)"/>
  </svg>
`;

const MEGA_MENUS = {
  Men: {
    col1Title: 'Outerwear',
    col1Links: [
      ['Puffer Jackets', 'products.html?gender=Men&category=Puffer%20Jackets'],
      ['Leather Jackets', 'products.html?gender=Men&category=Leather%20Jackets'],
      ['Denim Jackets', 'products.html?gender=Men&category=Denim%20Jackets'],
      ['Winter Coats', 'products.html?gender=Men&category=Winter%20Coats'],
      ['Wool Coats', 'products.html?gender=Men&category=Wool%20Coats'],
    ],
    col2Title: 'Knitwear & Fleece',
    col2Links: [
      ["Men's Hoodies", "products.html?gender=Men&category=Men's%20Hoodies"],
      ['Merino Sweaters', 'products.html?gender=Men&category=Sweaters'],
      ['Sweatshirts', 'products.html?gender=Men&category=Sweatshirts'],
      ['Thermal Wear', 'products.html?gender=Men&category=Thermal%20Wear'],
    ],
    image: 'assets/images/puffer-black.jpg',
    caption: "Explore Men's Winter Edit",
    href: 'products.html?gender=Men',
  },
  Women: {
    col1Title: 'Coats & Jackets',
    col1Links: [
      ['Winter Coats', 'products.html?gender=Women&category=Winter%20Coats'],
      ['Wool Coats', 'products.html?gender=Women&category=Wool%20Coats'],
      ['Puffer Jackets', 'products.html?gender=Women&category=Puffer%20Jackets'],
      ['Leather Jackets', 'products.html?gender=Women&category=Leather%20Jackets'],
      ['Denim Jackets', 'products.html?gender=Women&category=Denim%20Jackets'],
    ],
    col2Title: 'Layers & Knitwear',
    col2Links: [
      ["Women's Hoodies", "products.html?gender=Women&category=Women's%20Hoodies"],
      ['Cashmere Sweaters', 'products.html?gender=Women&category=Sweaters'],
      ['Sweatshirts', 'products.html?gender=Women&category=Sweatshirts'],
      ['Thermal Wear', 'products.html?gender=Women&category=Thermal%20Wear'],
    ],
    image: 'assets/images/coat-camel.jpg',
    caption: "Explore Women's Winter Edit",
    href: 'products.html?gender=Women',
  },
  Accessories: {
    col1Title: 'Cold-Weather Essentials',
    col1Links: [
      ['Beanies', 'products.html?category=Beanies'],
      ['Gloves', 'products.html?category=Gloves'],
      ['Scarves', 'products.html?category=Scarves'],
      ['Winter Accessories', 'products.html?category=Winter%20Accessories'],
    ],
    col2Title: 'Curated Sets',
    col2Links: [
      ['Expedition Gift Kits', 'products.html?category=Winter%20Accessories'],
      ['On Winter Sale', 'products.html?discounted=true'],
      ['All Accessories', 'products.html?category=Winter%20Accessories'],
    ],
    image: 'assets/images/accessories-beige.jpg',
    caption: 'Explore Winter Accessories',
    href: 'products.html?category=Winter%20Accessories',
  },
};

function getActiveTabKey() {
  const path = window.location.pathname;
  const params = new URLSearchParams(window.location.search);
  if (path.endsWith('index.html') || path === '/' || path.endsWith('/public/')) return 'home';
  if (params.get('newArrival') === 'true') return 'new';
  if (params.get('gender') === 'Men') return 'men';
  if (params.get('gender') === 'Women') return 'women';
  if (['Puffer Jackets', 'Winter Jackets', 'Leather Jackets', 'Denim Jackets'].includes(params.get('category'))) return 'jackets';
  if (["Men's Hoodies", "Women's Hoodies"].includes(params.get('category'))) return 'hoodies';
  if (['Winter Accessories', 'Beanies', 'Gloves', 'Scarves'].includes(params.get('category'))) return 'accessories';
  return 'home';
}

function renderAnimeNavbar() {
  const host = document.getElementById('siteNavbar');
  if (!host) return;

  const activeKey = getActiveTabKey();
  const tabs = [
    { key: 'home', label: 'Home', href: 'index.html', icon: 'home' },
    { key: 'new', label: 'New Arrivals', href: 'products.html?newArrival=true', icon: 'sparkles' },
    { key: 'men', label: 'Men', href: 'products.html?gender=Men', icon: 'user', mega: 'Men' },
    { key: 'women', label: 'Women', href: 'products.html?gender=Women', icon: 'heart', mega: 'Women' },
    { key: 'jackets', label: 'Jackets', href: 'products.html?category=Puffer%20Jackets', icon: 'cloud-snow' },
    { key: 'hoodies', label: 'Hoodies', href: "products.html?category=Men's%20Hoodies", icon: 'layers' },
    { key: 'accessories', label: 'Accessories', href: 'products.html?category=Winter%20Accessories', icon: 'gift', mega: 'Accessories' },
  ];

  const megaHTML = Object.entries(MEGA_MENUS)
    .map(
      ([name, cfg]) => `
    <div class="mega-menu" id="mega-${name}" data-mega-panel="${name}">
      <div>
        <div class="mega-col-title">${cfg.col1Title}</div>
        <ul class="mega-links">
          ${cfg.col1Links.map(([lbl, url]) => `<li><a href="${url}">${lbl}</a></li>`).join('')}
        </ul>
      </div>
      <div>
        <div class="mega-col-title">${cfg.col2Title}</div>
        <ul class="mega-links">
          ${cfg.col2Links.map(([lbl, url]) => `<li><a href="${url}">${lbl}</a></li>`).join('')}
        </ul>
      </div>
      <a href="${cfg.href}" class="mega-feature-card">
        <img src="${cfg.image}" alt="${cfg.caption}" />
        <div class="mega-feature-caption">${cfg.caption} &rarr;</div>
      </a>
    </div>
  `
    )
    .join('');

  host.className = 'anime-nav-wrap';
  host.innerHTML = `
    <nav class="anime-nav-pill" aria-label="Main navigation">
      <a href="index.html" class="brand-logo">
        <span class="brand-logo-mark"><i data-lucide="snowflake" style="width:15px;height:15px;"></i></span>
        <span>WINTERWEAR</span>
      </a>

      <ul class="anime-nav-tabs" id="navLinks">
        <div class="anime-active-indicator" id="animeIndicator">
          <div class="anime-mascot">${ANIME_MASCOT_SVG}</div>
        </div>
        ${tabs
          .map(
            (t) => `
          <li class="anime-nav-item" ${t.mega ? `data-mega="${t.mega}"` : ''}>
            <a
              href="${t.href}"
              class="anime-nav-link ${t.key === activeKey ? 'active' : ''}"
              data-tab-key="${t.key}"
              aria-label="${t.label}"
            >
              <i data-lucide="${t.icon}" class="tab-icon"></i>
              <span class="tab-label">${t.label}</span>
            </a>
          </li>
        `
          )
          .join('')}
      </ul>

      <div class="nav-actions">
        <button type="button" id="openSearchBtn" class="icon-btn" aria-label="Search products">
          <i data-lucide="search" style="width:16px;height:16px;"></i>
        </button>
        <button type="button" id="openWishlistBtn" class="icon-btn" aria-label="Saved Wishlist">
          <i data-lucide="heart" style="width:16px;height:16px;"></i>
          <span class="icon-badge" id="wishlistCountBadge">0</span>
        </button>
        <span id="authNavItem">
          <a href="login.html" class="icon-btn" aria-label="Account Login">
            <i data-lucide="user" style="width:16px;height:16px;"></i>
          </a>
        </span>
        <a href="cart.html" id="openCartDrawerBtn" class="icon-btn" aria-label="Shopping Cart">
          <i data-lucide="shopping-bag" style="width:16px;height:16px;"></i>
          <span class="icon-badge" id="cartCountBadge">0</span>
        </a>
        <button type="button" id="themeToggleBtn" class="icon-btn theme-toggle-btn" aria-label="Toggle theme"></button>
        <button type="button" class="icon-btn mobile-menu-btn" id="mobileMenuBtn" aria-label="Toggle Menu">
          <i data-lucide="menu" style="width:17px;height:17px;"></i>
        </button>
      </div>

      ${megaHTML}
    </nav>
  `;

  // Sliding Anime Active Tab Indicator + Mascot
  const tabsRoot = document.getElementById('navLinks');
  const indicator = document.getElementById('animeIndicator');

  const moveIndicatorTo = (linkEl) => {
    if (!tabsRoot || !indicator || !linkEl) return;
    const parentRect = tabsRoot.getBoundingClientRect();
    const linkRect = linkEl.getBoundingClientRect();
    if (linkRect.width === 0) return;
    indicator.style.left = `${linkRect.left - parentRect.left}px`;
    indicator.style.width = `${linkRect.width}px`;
    indicator.style.opacity = '1';
  };

  const getActiveLink = () => tabsRoot?.querySelector('.anime-nav-link.active') || tabsRoot?.querySelector('.anime-nav-link');

  requestAnimationFrame(() => moveIndicatorTo(getActiveLink()));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => moveIndicatorTo(getActiveLink()));
  }
  window.addEventListener('resize', () => moveIndicatorTo(getActiveLink()));

  tabsRoot?.querySelectorAll('.anime-nav-link').forEach((link) => {
    link.addEventListener('mouseenter', () => moveIndicatorTo(link));
  });
  tabsRoot?.addEventListener('mouseleave', () => moveIndicatorTo(getActiveLink()));

  // Mega Menu Hover / Click / Escape
  let megaCloseTimer;
  const closeAllMegas = () => {
    host.querySelectorAll('.mega-menu').forEach((m) => {
      m.style.opacity = '';
      m.style.transform = '';
      m.style.pointerEvents = '';
    });
  };

  const showMega = (name) => {
    clearTimeout(megaCloseTimer);
    closeAllMegas();
    const panel = document.getElementById(`mega-${name}`);
    if (panel) {
      panel.style.opacity = '1';
      panel.style.transform = 'translateY(0)';
      panel.style.pointerEvents = 'auto';
    }
  };

  const scheduleCloseMega = () => {
    megaCloseTimer = setTimeout(closeAllMegas, 160);
  };

  host.querySelectorAll('[data-mega]').forEach((item) => {
    item.addEventListener('mouseenter', () => showMega(item.dataset.mega));
    item.addEventListener('mouseleave', scheduleCloseMega);
  });

  host.querySelectorAll('.mega-menu').forEach((panel) => {
    panel.addEventListener('mouseenter', () => clearTimeout(megaCloseTimer));
    panel.addEventListener('mouseleave', scheduleCloseMega);
  });

  document.addEventListener('click', (e) => {
    if (!host.contains(e.target)) closeAllMegas();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllMegas();
  });
}

renderAnimeNavbar();
