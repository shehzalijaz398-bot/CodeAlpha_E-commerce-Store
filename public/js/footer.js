const SITE_CONFIG = {
  brandName: 'WINTERWEAR',
  tagline: 'Winter Looks Better On You.',
  description:
    'Thoughtfully constructed outerwear, merino knitwear, and cold-weather essentials in timeless tones.',
  email: 'support@winterwear.pk',
  location: 'Islamabad, Pakistan',
  socials: [
    { platform: 'instagram', label: 'WINTERWEAR on Instagram', url: 'https://www.instagram.com/winterwear.pk' },
    { platform: 'facebook', label: 'WINTERWEAR on Facebook', url: 'https://www.facebook.com/winterwear.pk' },
    { platform: 'tiktok', label: 'WINTERWEAR on TikTok', url: 'https://www.tiktok.com/@winterwear.pk' },
    { platform: 'youtube', label: 'WINTERWEAR on YouTube', url: 'https://www.youtube.com/@winterwearpk' },
  ],
};

const SOCIAL_SVGS = {
  facebook:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5H16.7V5c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.3v3H10v8h3.5z"/></svg>',
  instagram:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  tiktok:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.27 8.27 0 0 0 4.84 1.55V6.79a4.85 4.85 0 0 1-1.07-.1z"/></svg>',
  youtube:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z"/></svg>',
};

function renderSiteFooter() {
  const footer = document.getElementById('siteFooter');
  if (!footer) return;

  const configuredSocials = SITE_CONFIG.socials.filter((s) => s && s.url);
  const socialLinksHTML = [
    ...configuredSocials.map(
      (s) => `
      <a href="${window.escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="footer-social-btn" data-platform="${window.escapeHtml(s.platform)}" aria-label="${window.escapeHtml(s.label || s.platform)}">
        ${SOCIAL_SVGS[s.platform] || ''}
      </a>`
    ),
    `<a href="mailto:${window.escapeHtml(SITE_CONFIG.email)}" class="footer-social-btn" data-platform="email" aria-label="Email ${window.escapeHtml(SITE_CONFIG.brandName)}">
      <i data-lucide="mail" style="width:16px;height:16px;"></i>
    </a>`,
  ].join('');

  footer.className = 'footer halftone-footer reveal visible';
  footer.innerHTML = `
    <div class="container">
      <div class="footer-grid-4">
        <div>
          <a href="index.html" class="brand-logo">
            <span class="brand-logo-mark"><i data-lucide="snowflake" style="width:16px;height:16px;"></i></span>
            <span>${window.escapeHtml(SITE_CONFIG.brandName)}</span>
          </a>
          <p class="footer-tagline">${window.escapeHtml(SITE_CONFIG.tagline)}</p>
          <p style="font-size:0.88rem;color:var(--text-secondary);max-width:300px;">
            ${window.escapeHtml(SITE_CONFIG.description)}
          </p>
          <div class="footer-socials" aria-label="Connect links">
            ${socialLinksHTML}
          </div>
        </div>

        <div>
          <h4 class="footer-heading">Shop</h4>
          <ul class="footer-links">
            <li><a href="products.html?gender=Men">Men</a></li>
            <li><a href="products.html?gender=Women">Women</a></li>
            <li><a href="products.html?category=Men's%20Hoodies">Hoodies</a></li>
            <li><a href="products.html?category=Puffer%20Jackets">Jackets</a></li>
            <li><a href="products.html?category=Sweaters">Sweaters</a></li>
            <li><a href="products.html?category=Winter%20Accessories">Accessories</a></li>
            <li><a href="products.html?newArrival=true">New Arrivals</a></li>
          </ul>
        </div>

        <div>
          <h4 class="footer-heading">Customer Support</h4>
          <ul class="footer-links">
            <li><a href="mailto:${window.escapeHtml(SITE_CONFIG.email)}">Contact Us</a></li>
            <li><a href="cart.html">Shopping Bag</a></li>
            <li><a href="orders.html">Track &amp; Manage Orders</a></li>
            <li><a href="checkout.html">Shipping &amp; Cash on Delivery</a></li>
            <li><a href="products.html?inStock=true">In-Stock Guarantee</a></li>
            <li><a href="products.html?discounted=true">Winter Sale</a></li>
            <li><a href="login.html">My Account</a></li>
          </ul>
        </div>

        <div>
          <h4 class="footer-heading">Connect With Us</h4>
          <p style="font-size:0.86rem;color:var(--text-secondary);margin-bottom:6px;">
            Email: <a href="mailto:${window.escapeHtml(SITE_CONFIG.email)}" style="color:var(--text-primary);font-weight:600;">${window.escapeHtml(SITE_CONFIG.email)}</a>
          </p>
          <p style="font-size:0.86rem;color:var(--text-secondary);margin-bottom:14px;">
            Studio: ${window.escapeHtml(SITE_CONFIG.location)}
          </p>
          <form id="footerNewsletterForm" style="display:flex;gap:8px;" novalidate>
            <input type="email" id="footerNewsletterEmail" class="form-control" placeholder="Join Winter Dispatch" aria-label="Newsletter email" required />
            <button type="submit" id="footerNewsletterBtn" class="btn btn-primary btn-sm">Join</button>
          </form>
        </div>
      </div>

      <div class="footer-bottom-bar">
        <span>&copy; 2026 ${window.escapeHtml(SITE_CONFIG.brandName)} &mdash; CodeAlpha_EcommerceStore. Cash on Delivery Supported.</span>
        <button type="button" id="footerBackToTopBtn" class="footer-top-btn" aria-label="Back to top">
          <span>Back to Top</span>
          <i data-lucide="arrow-up" style="width:15px;height:15px;"></i>
        </button>
      </div>
    </div>

    <div class="halftone-canvas-wrap" id="halftoneWrap" aria-hidden="true">
      <canvas id="halftoneWordmarkCanvas"></canvas>
    </div>
  `;

  document.getElementById('footerBackToTopBtn')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  const nlForm = document.getElementById('footerNewsletterForm');
  nlForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('footerNewsletterEmail');
    const btn = document.getElementById('footerNewsletterBtn');
    const email = input.value.trim();

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      window.showToast('Please enter a valid email address.', 'error');
      return;
    }

    btn.disabled = true;
    btn.textContent = '...';
    try {
      const res = await window.apiRequest('/newsletter/subscribe', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      window.showToast(res.message || 'Subscribed!');
      input.value = '';
    } catch (err) {
      window.showToast(err.message || 'Subscription failed.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Join';
    }
  });

  window.refreshIcons();
  initHalftoneWordmark();
}

function initHalftoneWordmark() {
  const wrap = document.getElementById('halftoneWrap');
  const canvas = document.getElementById('halftoneWordmarkCanvas');
  if (!wrap || !canvas) return;

  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let dots = [];
  let shockwaves = [];
  let mouse = { x: -9999, y: -9999, active: false };
  let rafId = null;

  const buildDots = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = wrap.clientWidth;
    const height = wrap.clientHeight;
    if (width === 0 || height === 0) return;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const offCtx = off.getContext('2d');

    const fontSize = Math.max(54, Math.min(width * 0.145, height * 1.18));
    offCtx.fillStyle = '#000000';
    offCtx.font = `800 ${fontSize}px Inter, sans-serif`;
    offCtx.textAlign = 'center';
    offCtx.textBaseline = 'alphabetic';
    // Partially cropped by bottom edge for editorial halftone look
    offCtx.fillText(SITE_CONFIG.brandName, width / 2, height * 1.03);

    const imgData = offCtx.getImageData(0, 0, width, height).data;
    const step = width < 640 ? 6 : 8;
    dots = [];

    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const alpha = imgData[(y * width + x) * 4 + 3];
        if (alpha > 90) {
          dots.push({
            ox: x,
            oy: y,
            x,
            y,
            vx: 0,
            vy: 0,
            r: (step * 0.36) * (0.75 + (alpha / 255) * 0.35),
          });
        }
      }
    }
  };

  const getDotColor = () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return isDark ? 'rgba(245, 245, 242, 0.24)' : 'rgba(23, 25, 29, 0.18)';
  };

  const drawFrame = () => {
    const width = wrap.clientWidth;
    const height = wrap.clientHeight;
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = getDotColor();

    for (let i = shockwaves.length - 1; i >= 0; i -= 1) {
      shockwaves[i].radius += 9;
      shockwaves[i].alpha *= 0.94;
      if (shockwaves[i].alpha < 0.02) shockwaves.splice(i, 1);
    }

    for (let i = 0; i < dots.length; i += 1) {
      const d = dots[i];
      if (!reducedMotion) {
        if (mouse.active) {
          const dx = d.x - mouse.x;
          const dy = d.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          const radius = 95;
          if (dist < radius && dist > 0.1) {
            const force = ((radius - dist) / radius) * 2.4;
            d.vx += (dx / dist) * force;
            d.vy += (dy / dist) * force;
          }
        }

        for (let s = 0; s < shockwaves.length; s += 1) {
          const sw = shockwaves[s];
          const dx = d.x - sw.x;
          const dy = d.y - sw.y;
          const dist = Math.hypot(dx, dy);
          if (Math.abs(dist - sw.radius) < 28 && dist > 0.1) {
            const push = sw.alpha * 3.2;
            d.vx += (dx / dist) * push;
            d.vy += (dy / dist) * push;
          }
        }

        d.vx += (d.ox - d.x) * 0.08;
        d.vy += (d.oy - d.y) * 0.08;
        d.vx *= 0.84;
        d.vy *= 0.84;
        d.x += d.vx;
        d.y += d.vy;
      }

      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!reducedMotion) {
      rafId = requestAnimationFrame(drawFrame);
    }
  };

  const onMouseMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = true;
  };

  const onMouseLeave = () => {
    mouse.active = false;
  };

  const onClick = (e) => {
    if (reducedMotion) return;
    const rect = canvas.getBoundingClientRect();
    shockwaves.push({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      radius: 4,
      alpha: 1,
    });
  };

  const onResize = () => {
    buildDots();
    if (reducedMotion) drawFrame();
  };

  buildDots();
  drawFrame();

  wrap.addEventListener('mousemove', onMouseMove);
  wrap.addEventListener('mouseleave', onMouseLeave);
  wrap.addEventListener('click', onClick);
  window.addEventListener('resize', onResize);

  window.addEventListener('beforeunload', () => {
    if (rafId) cancelAnimationFrame(rafId);
    wrap.removeEventListener('mousemove', onMouseMove);
    wrap.removeEventListener('mouseleave', onMouseLeave);
    wrap.removeEventListener('click', onClick);
    window.removeEventListener('resize', onResize);
  });
}

document.addEventListener('DOMContentLoaded', renderSiteFooter);
window.SITE_CONFIG = SITE_CONFIG;
