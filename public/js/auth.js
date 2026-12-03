let currentUser = null;
let authSessionPromise = null;
let lastSessionError = null;

async function fetchCurrentUser(forceRefresh = false) {
  if (authSessionPromise && !forceRefresh) {
    return authSessionPromise;
  }

  lastSessionError = null;
  authSessionPromise = (async () => {
    try {
      const res = await window.apiRequest('/auth/session', { method: 'GET' });
      currentUser = res.authenticated && res.user ? res.user : null;
      if (!currentUser) {
        window.clearAuthToken();
      }
      return currentUser;
    } catch (err) {
      lastSessionError = err;
      currentUser = null;
      return null;
    }
  })();

  return authSessionPromise;
}

function updateAuthNavbar(user) {
  const authNavItem = document.getElementById('authNavItem');
  if (!authNavItem) return;

  if (user) {
    authNavItem.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;">
        <a href="orders.html" class="user-pill" title="View My Orders">
          <i data-lucide="package"></i>
          ${window.escapeHtml(user.name.split(' ')[0])}
        </a>
        <button type="button" id="logoutBtn" class="btn btn-ghost btn-sm">Logout</button>
      </div>
    `;

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        logoutBtn.disabled = true;
        try {
          await window.apiRequest('/auth/logout', { method: 'POST' });
        } catch {
          // Always clear local session even if server request fails
        }
        window.clearAuthToken();
        currentUser = null;
        authSessionPromise = null;
        lastSessionError = null;
        window.showToast('Logged out successfully');
        updateAuthNavbar(null);
        if (window.location.pathname.includes('checkout.html')) {
          window.saveAuthRedirect('checkout.html');
          window.location.replace('login.html?redirect=checkout.html');
        } else if (window.location.pathname.includes('orders.html')) {
          window.saveAuthRedirect('orders.html');
          window.location.replace('login.html?redirect=orders.html');
        }
      });
    }
  } else {
    authNavItem.innerHTML = `<a href="login.html" class="icon-btn" aria-label="Account Login"><i data-lucide="user" style="width:16px;height:16px;"></i></a>`;
  }

  window.refreshIcons();
}

function showAuthAlert(message, type = 'error') {
  const alertBox = document.getElementById('authAlert');
  if (!alertBox) return;
  alertBox.className = `alert alert-${type} show`;
  alertBox.textContent = message;
}

function clearAuthAlert() {
  const alertBox = document.getElementById('authAlert');
  if (!alertBox) return;
  alertBox.className = 'alert alert-error';
  alertBox.textContent = '';
}

function preserveRedirectOnAuthLinks() {
  const target = window.getAuthRedirect ? window.getAuthRedirect() : 'index.html';
  if (!target || target === 'index.html') return;

  window.saveAuthRedirect(target);
  const encoded = encodeURIComponent(target);
  document.querySelectorAll('a[href="register.html"], a[href="login.html"]').forEach((link) => {
    const base = link.getAttribute('href').split('?')[0];
    link.setAttribute('href', `${base}?redirect=${encoded}`);
  });
}

function initPasswordToggles() {
  const buttons = document.querySelectorAll('.password-toggle-btn[data-toggle-target]');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.toggleTarget);
      if (!input) return;

      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(isHidden));
      btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
      btn.innerHTML = `<i data-lucide="${isHidden ? 'eye-off' : 'eye'}"></i>`;
      window.refreshIcons();
    });
  });
}

function initPasswordStrengthMeter() {
  const passwordInput = document.getElementById('password');
  const fill = document.getElementById('passwordStrengthFill');
  const text = document.getElementById('passwordStrengthText');
  if (!passwordInput || !fill || !text) return;

  passwordInput.addEventListener('input', () => {
    const val = passwordInput.value;
    let score = 0;
    if (val.length >= 6) score += 1;
    if (val.length >= 10) score += 1;
    if (/[A-Z]/.test(val) && /[0-9]/.test(val)) score += 1;
    if (/[^A-Za-z0-9]/.test(val)) score += 1;

    const states = [
      { width: '0%', color: 'var(--border-strong)', label: 'Use at least 6 characters with letters & numbers.' },
      { width: '25%', color: 'var(--danger)', label: 'Weak — add numbers or uppercase letters.' },
      { width: '55%', color: 'var(--warning)', label: 'Fair — could be stronger.' },
      { width: '80%', color: 'var(--accent-strong)', label: 'Good password strength.' },
      { width: '100%', color: 'var(--success)', label: 'Strong password.' },
    ];

    const state = val.length === 0 ? states[0] : states[Math.max(1, score)];
    fill.style.width = state.width;
    fill.style.backgroundColor = state.color;
    text.textContent = state.label;
    text.style.color = val.length === 0 ? 'var(--text-secondary)' : state.color;
  });
}

function completeAuthRedirect(res) {
  if (res.token) window.setAuthToken(res.token);
  currentUser = res.user;
  authSessionPromise = Promise.resolve(res.user);
  lastSessionError = null;
  updateAuthNavbar(res.user);

  const target = window.getAuthRedirect ? window.getAuthRedirect() : 'index.html';
  if (window.clearAuthRedirect) window.clearAuthRedirect();
  window.location.replace(target);
}

function initLoginForm() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAuthAlert();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const submitBtn = document.getElementById('loginSubmitBtn');

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      showAuthAlert('Please enter a valid email address.');
      return;
    }
    if (!password) {
      showAuthAlert('Please enter your password.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';

    try {
      const res = await window.apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      showAuthAlert('Signed in successfully. Redirecting...', 'success');
      completeAuthRedirect(res);
    } catch (err) {
      showAuthAlert(err.message || 'Invalid email or password.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    }
  });
}

function initRegisterForm() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAuthAlert();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const submitBtn = document.getElementById('registerSubmitBtn');

    if (name.length < 2) {
      showAuthAlert('Full name must be at least 2 characters.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      showAuthAlert('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      showAuthAlert('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      showAuthAlert('Passwords do not match.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';

    try {
      const res = await window.apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });

      if (res.success) {
        showAuthAlert('Account created! Redirecting...', 'success');
        completeAuthRedirect(res);
      }
    } catch (err) {
      showAuthAlert(err.message || 'Registration failed. Please try again.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Account';
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  initPasswordToggles();
  initPasswordStrengthMeter();
  preserveRedirectOnAuthLinks();

  const user = await fetchCurrentUser();
  updateAuthNavbar(user);

  const path = window.location.pathname;
  if (user && (path.includes('login.html') || path.includes('register.html'))) {
    const target = window.getAuthRedirect ? window.getAuthRedirect() : 'index.html';
    if (window.clearAuthRedirect) window.clearAuthRedirect();
    showAuthAlert(`You are already signed in as ${user.name}. Redirecting...`, 'success');
    window.location.replace(target);
    return;
  }

  initLoginForm();
  initRegisterForm();
});

window.fetchCurrentUser = fetchCurrentUser;
window.getCurrentUser = () => currentUser;
window.getLastSessionError = () => lastSessionError;
