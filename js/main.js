/**
 * Research Dashboard - Main UI Interactions
 */

const GOOGLE_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSd-example-placeholder/viewform';

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initActiveNavLink();
  initContactForm();
  initHomeStats();
  initFilterUINote();
});

function initNavbar() {
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.querySelector('.nav-menu');

  if (!toggle || !menu) return;

  toggle.addEventListener('click', () => {
    const isOpen = menu.classList.toggle('open');
    toggle.setAttribute('aria-expanded', isOpen);
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menu.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('click', (e) => {
    if (!toggle.contains(e.target) && !menu.contains(e.target)) {
      menu.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
}

function initActiveNavLink() {
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-menu a, .sidebar-nav a').forEach((link) => {
    const href = link.getAttribute('href');
    const isLogin = currentPage === 'login.html' && href === 'login.html';
    const isAdmin = currentPage === 'admin.html' && (href === 'login.html' || href === 'admin.html');
    if (href === currentPage || isLogin || isAdmin || (currentPage === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });
}

function initHomeStats() {
  const totalEl = document.getElementById('stat-total-home');
  const lkEl = document.getElementById('stat-lk-home');
  const sgEl = document.getElementById('stat-sg-home');
  const noteEl = document.getElementById('stats-note');

  if (!totalEl) return;

  const stats = typeof ResearchData !== 'undefined' ? ResearchData.getSummaryStats() : null;

  if (stats) {
    totalEl.textContent = stats.total;
    lkEl.textContent = stats.sriLanka;
    sgEl.textContent = stats.singapore;
    if (noteEl) noteEl.textContent = 'Statistics from admin-uploaded dataset.';
  } else {
    totalEl.textContent = '—';
    lkEl.textContent = '—';
    sgEl.textContent = '—';
    if (noteEl) noteEl.textContent = 'Upload CSV via Admin Panel to populate statistics.';
  }
}

function initContactForm() {
  const form = document.getElementById('contact-form');
  const alert = document.getElementById('form-alert');

  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = form.querySelector('#name')?.value.trim();
    const email = form.querySelector('#email')?.value.trim();
    const message = form.querySelector('#message')?.value.trim();

    if (!name || !email || !message) {
      showAlert(alert, 'Please fill in all required fields.', false);
      return;
    }

    if (!isValidEmail(email)) {
      showAlert(alert, 'Please enter a valid email address.', false);
      return;
    }

    showAlert(alert, 'Thank you! Your message has been recorded (demo mode — no backend).', true);
    form.reset();
  });
}

function showAlert(element, message, success) {
  if (!element) return;
  element.textContent = message;
  element.className = 'alert show ' + (success ? 'alert-success' : '');
  element.style.background = success ? '' : '#fde8e8';
  element.style.color = success ? '' : '#9b2c2c';
  element.style.border = success ? '' : '1px solid #f5c6c6';
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function initFilterUINote() {
  const note = document.querySelector('.filter-note');
  if (!note || typeof ResearchData === 'undefined') return;
  if (ResearchData.hasDataset()) {
    note.textContent = 'Filters apply to the uploaded dataset stored in this browser.';
  }
}
