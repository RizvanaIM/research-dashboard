/**
 * Admin authentication (frontend-only, sessionStorage)
 */

(function guardAdminPage() {
  const page = window.location.pathname.split('/').pop() || '';
  if (page === 'admin.html' && sessionStorage.getItem(ResearchData.AUTH_KEY) !== 'true') {
    window.location.replace('login.html');
  }
})();

const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: 'admin123'
};

document.addEventListener('DOMContentLoaded', () => {
  initLoginForm();
  initLogout();
});

function isAuthenticated() {
  return sessionStorage.getItem(ResearchData.AUTH_KEY) === 'true';
}

function setAuthenticated(value) {
  if (value) {
    sessionStorage.setItem(ResearchData.AUTH_KEY, 'true');
  } else {
    sessionStorage.removeItem(ResearchData.AUTH_KEY);
  }
}

function initLoginForm() {
  const form = document.getElementById('login-form');
  const errorEl = document.getElementById('login-error');

  if (!form) return;

  if (isAuthenticated()) {
    window.location.href = 'admin.html';
    return;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = form.querySelector('#username')?.value.trim();
    const password = form.querySelector('#password')?.value;

    if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
      setAuthenticated(true);
      window.location.href = 'admin.html';
    } else if (errorEl) {
      errorEl.textContent = 'Invalid username or password. Please try again.';
      errorEl.classList.add('show');
    }
  });
}

function initLogout() {
  const btn = document.getElementById('logout-btn');
  if (!btn) return;

  btn.addEventListener('click', () => {
    setAuthenticated(false);
    window.location.href = 'login.html';
  });
}
