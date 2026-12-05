import { authManager } from './auth.js';
import { renderAuthView } from './views/authView.js';
import { renderOverviewView } from './views/overviewView.js';
import { renderTransactionsView } from './views/transactionsView.js';
import { renderAccountsView } from './views/accountsView.js';
import { renderPlanView } from './views/planView.js';
import { renderProfileView } from './views/profileView.js';
import { renderCategoriesView } from './views/categoriesView.js';
import { renderLandingView } from './views/landingView.js';
import { renderLegalView } from './views/legalView.js';
import APIClient from './api.js';
class App {
  constructor() {
    this.appContainer = document.getElementById('app');
    this.selectedRating = 5;
  }

  async init() {
    // Disable automatic browser scroll restoration on page reload
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }

    // Check authentication
    await authManager.init();

    // Listen for hash routing
    window.addEventListener('hashchange', () => this.handleRoute());
    window.addEventListener('auth:unauthorized', () => {
      authManager.logout();
    });

    // Initialize PWA Offline Banner Handler
    this.initOfflineHandler();

    // Close mobile menu dropdown on outside click
    document.addEventListener('click', (e) => {
      const dropdown = document.getElementById('mobile-menu-dropdown');
      const toggleBtn = document.getElementById('mobile-menu-toggle');
      if (dropdown && dropdown.classList.contains('active')) {
        if (!dropdown.contains(e.target) && !toggleBtn.contains(e.target)) {
          dropdown.classList.remove('active');
        }
      }
    });

    // Handle initial route
    this.handleRoute();
  }

  renderNavbar() {
    const user = authManager.currentUser;
    if (!user) return '';

    const currentHash = window.location.hash || '#overview';
    const userInitial = user.name ? user.name.charAt(0).toUpperCase() : 'U';
    const userFirstName = user.name ? user.name.split(' ')[0] : 'User';

    const isOverview = currentHash.startsWith('#overview') || currentHash.startsWith('#dashboard') || currentHash === '';
    const isPlan = currentHash.startsWith('#plan') || currentHash.startsWith('#budgets') || currentHash.startsWith('#goals') || currentHash.startsWith('#commitments');
    const isTx = currentHash.startsWith('#transactions') || currentHash.startsWith('#money');
    const isAccounts = currentHash.startsWith('#accounts');
    const isProfile = currentHash.startsWith('#profile') || currentHash.startsWith('#settings');

    return `
      <!-- Desktop Left Sidebar (>= 1024px) -->
      <aside class="sidebar-editorial" id="desktop-sidebar">
        <!-- Brand Section -->
        <div class="sidebar-brand">
          <div class="sidebar-brand-leaf">
            <svg width="30" height="30" viewBox="0 0 32 36" fill="none">
              <path d="M6 28C6 28 8 16 18 8C28 0 30 2 30 2C30 2 30 14 20 22C10 30 6 28 6 28Z" fill="#8C3A18"/>
              <path d="M6 28C12 22 20 16 28 4" stroke="#FAF7F2" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="sidebar-brand-title">Finora</div>
          <div class="sidebar-brand-tagline">A calmer tomorrow.</div>
        </div>

        <!-- Navigation (Editorial Table-of-Contents) -->
        <nav class="sidebar-nav">
          <a href="#overview" class="sidebar-link ${isOverview ? 'active' : ''}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            <span>Overview</span>
          </a>

          <a href="#transactions" class="sidebar-link ${isTx ? 'active' : ''}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
            <span>Money</span>
          </a>

          <a href="#accounts" class="sidebar-link ${isAccounts ? 'active' : ''}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            <span>Vault</span>
          </a>

          <a href="#plan" class="sidebar-link ${isPlan ? 'active' : ''}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            <span>Plan</span>
          </a>
        </nav>

        <!-- Bottom User Profile Area -->
        <div class="sidebar-bottom">
          <div class="sidebar-user-block">
            <div class="sidebar-avatar">${userInitial}</div>
            <div class="sidebar-user-meta">
              <div class="sidebar-user-name">${this.escapeHTML(userFirstName)}</div>
              <div class="sidebar-user-tag">Plan today. Live tomorrow.</div>
            </div>
          </div>

          <a href="#profile" class="sidebar-link sidebar-profile-link ${isProfile ? 'active' : ''}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            <span>Profile</span>
          </a>
        </div>
      </aside>

      <!-- Mobile Top Bar (< 1024px) -->
      <header class="mobile-top-bar">
        <a href="#overview" class="mobile-brand">
          <svg width="24" height="24" viewBox="0 0 32 36" fill="none">
            <path d="M6 28C6 28 8 16 18 8C28 0 30 2 30 2C30 2 30 14 20 22C10 30 6 28 6 28Z" fill="#8C3A18"/>
            <path d="M6 28C12 22 20 16 28 4" stroke="#FAF7F2" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
          <span>Finora</span>
        </a>
        <div class="mobile-top-actions">
          <a href="#profile" class="mobile-avatar-btn" aria-label="Profile">${userInitial}</a>
        </div>
      </header>

      <!-- Fixed Mobile Bottom Navigation Bar (< 1024px) -->
      <nav class="mobile-bottom-nav">
        <a href="#overview" class="mobile-bottom-nav-item ${isOverview ? 'active' : ''}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <span>Overview</span>
        </a>

        <a href="#transactions" class="mobile-bottom-nav-item ${isTx ? 'active' : ''}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
          <span>Money</span>
        </a>

        <a href="#accounts" class="mobile-bottom-nav-item ${isAccounts ? 'active' : ''}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
          <span>Vault</span>
        </a>

        <a href="#plan" class="mobile-bottom-nav-item ${isPlan ? 'active' : ''}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          <span>Plan</span>
        </a>
      </nav>

      <!-- Feedback Modal -->
      <div class="modal-overlay" id="feedback-modal">
        <div class="modal">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.2rem;">
            <h3 style="font-size:1.25rem; font-weight:700; color:var(--text-main); margin:0;">Send Feedback</h3>
            <button type="button" class="btn" id="btn-close-feedback-modal" style="padding:0.2rem 0.5rem; font-size:1.3rem; border:none; background:transparent; color:var(--text-muted); cursor:pointer;">&times;</button>
          </div>
          <div id="feedback-alert" style="display:none; padding:0.75rem; border-radius:var(--radius-sm); margin-bottom:1rem; font-size:0.88rem;"></div>
          <form id="feedback-form">
            <div style="margin-bottom:1rem;">
              <label class="form-label" style="display:block; font-size:0.85rem; font-weight:600; color:var(--text-muted); margin-bottom:0.4rem;">Overall Rating (1 - 5)</label>
              <div class="rating-selector" id="feedback-rating-selector">
                <button type="button" class="rating-btn" data-val="1">★ 1</button>
                <button type="button" class="rating-btn" data-val="2">★ 2</button>
                <button type="button" class="rating-btn" data-val="3">★ 3</button>
                <button type="button" class="rating-btn" data-val="4">★ 4</button>
                <button type="button" class="rating-btn active" data-val="5">★ 5</button>
              </div>
            </div>
            <div style="margin-bottom:1rem;">
              <label class="form-label" style="display:block; font-size:0.85rem; font-weight:600; color:var(--text-muted); margin-bottom:0.4rem;">Feedback Type</label>
              <select id="feedback-type" class="form-control" style="width:100%;" required>
                <option value="GENERAL">General Feedback</option>
                <option value="BUG">Bug Report</option>
                <option value="FEATURE_REQUEST">Feature Request</option>
              </select>
            </div>
            <div style="margin-bottom:1rem;">
              <label class="form-label" style="display:block; font-size:0.85rem; font-weight:600; color:var(--text-muted); margin-bottom:0.4rem;">Message</label>
              <textarea id="feedback-msg" class="form-control" style="width:100%; resize:none;" rows="4" placeholder="Tell us what you think or what we can improve..." minlength="5" maxlength="2000" required></textarea>
            </div>
            <div style="margin-bottom:1.2rem;">
              <label class="form-label" style="display:block; font-size:0.85rem; font-weight:600; color:var(--text-muted); margin-bottom:0.4rem;">Would you use Finora again?</label>
              <select id="feedback-again" class="form-control" style="width:100%;" required>
                <option value="YES">Yes, absolutely</option>
                <option value="MAYBE">Maybe</option>
                <option value="NO">No</option>
              </select>
            </div>
            <button type="submit" id="btn-submit-feedback-form" class="btn btn-primary btn-block" style="padding:0.65rem; font-weight:600;">Submit Feedback</button>
          </form>
        </div>
      </div>

      <!-- About Finora Modal -->
      <div class="modal-overlay" id="about-modal">
        <div class="modal" style="max-width:380px; text-align:center;">
          <div style="display:flex; justify-content:flex-end;">
            <button type="button" class="btn" id="btn-close-about-modal" style="padding:0.2rem 0.5rem; font-size:1.3rem; border:none; background:transparent; color:var(--text-muted); cursor:pointer;">&times;</button>
          </div>
          <div style="width:56px; height:56px; background:linear-gradient(135deg, var(--primary), #059669); border-radius:14px; display:inline-flex; align-items:center; justify-content:center; color:#fff; font-size:1.6rem; font-weight:800; margin-bottom:0.75rem; box-shadow:0 4px 16px rgba(16,185,129,0.4);">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
          </div>
          <h3 style="font-size:1.35rem; font-weight:800; color:var(--text-main); margin-bottom:0.2rem;">Finora</h3>
          <p style="font-size:0.85rem; font-weight:600; color:var(--primary); margin-bottom:0.75rem;">Forward-Looking Cash Flow & Decision Platform</p>
          <div style="display:inline-block; font-size:0.75rem; font-weight:700; color:var(--text-main); background:rgba(255,255,255,0.08); border:1px solid var(--glass-border); padding:0.25rem 0.75rem; border-radius:20px; margin-bottom:1rem;">
            Version v3.0.0
          </div>
          <p style="font-size:0.85rem; color:var(--text-muted); line-height:1.5; margin-bottom:1.2rem;">
            Authoritative multi-account ledger, deterministic 30-day cash flow forecast, scheduled commitments, and forward financial decisions.
          </p>
          <button type="button" class="btn btn-primary" id="btn-done-about-modal" style="width:100%; padding:0.6rem; font-weight:700; border-radius:10px;">Close</button>
        </div>
      </div>
    `;
  }

  async handleRoute() {
    let rawHash = window.location.hash;
    if (!rawHash || rawHash === '#') {
      rawHash = authManager.isAuthenticated() ? '#overview' : '#landing';
    }

    const [hash, queryString] = rawHash.split('?');
    const queryParams = {};
    if (queryString) {
      const urlParams = new URLSearchParams(queryString);
      for (const [key, value] of urlParams.entries()) {
        queryParams[key] = value;
      }
    }

    const isLandingSection = ['#landing', '#hero', '#features', '#about'].includes(hash);
    const isLegalSection = ['#privacy', '#terms'].includes(hash);
    const isPublicRoute = isLandingSection || isLegalSection || ['#login', '#register'].includes(hash);

    if (!authManager.isAuthenticated() && !isPublicRoute) {
      window.location.hash = '#landing';
      return;
    }

    if (authManager.isAuthenticated() && ['#login', '#register'].includes(hash)) {
      window.location.hash = '#overview';
      return;
    }


    // Render App Navigation & Modal when authenticated and on an app route
    const showAppNavbar = authManager.isAuthenticated() && !isLandingSection;
    const navbarHTML = showAppNavbar ? this.renderNavbar() : '';

    if (showAppNavbar) {
      this.appContainer.innerHTML = `
        <div class="app-shell-editorial">
          ${navbarHTML}
          <main class="main-content-canvas" id="main-content"></main>
        </div>
      `;
    } else {
      this.appContainer.innerHTML = `
        <main id="main-content"></main>
      `;
    }

    const mainContent = document.getElementById('main-content');

    // Attach Event Handlers for Authenticated User Navigation & Feedback Modal
    if (authManager.isAuthenticated() && showAppNavbar) {
      // Desktop Logout & Mobile Logout
      document.getElementById('btn-logout')?.addEventListener('click', () => authManager.logout());
      document.getElementById('btn-mobile-logout')?.addEventListener('click', () => authManager.logout());

      // Toggle Mobile Profile Dropdown Menu
      const mobileToggleBtn = document.getElementById('mobile-menu-toggle');
      const mobileDropdown = document.getElementById('mobile-menu-dropdown');
      if (mobileToggleBtn && mobileDropdown) {
        mobileToggleBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          mobileDropdown.classList.toggle('active');
        });
      }

      // Currency Select Change Handler (Desktop & Mobile)
      const handleCurrencyChange = async (newCurrency) => {
        const previousCurrency = authManager.getUserCurrency();
        const headerSelect = document.getElementById('header-currency-select');
        const mobileSelect = document.getElementById('mobile-currency-select');

        // Keep UI dropdowns synchronized immediately
        if (headerSelect) headerSelect.value = newCurrency;
        if (mobileSelect) mobileSelect.value = newCurrency;

        try {
          await APIClient.updateProfile({ currency_code: newCurrency });
          authManager.currentUser.currency_code = newCurrency;
          if (window.showToast) window.showToast(`Currency changed to ${newCurrency}`, 'success');
          this.handleRoute(); // Refresh view with new currency symbol
        } catch (err) {
          // Revert both dropdowns to previous persisted currency on failure
          if (headerSelect) headerSelect.value = previousCurrency;
          if (mobileSelect) mobileSelect.value = previousCurrency;
          if (window.showToast) window.showToast('Failed to update currency preference, reverting...', 'error');
        }
      };

      document.getElementById('header-currency-select')?.addEventListener('change', (e) => handleCurrencyChange(e.target.value));
      document.getElementById('mobile-currency-select')?.addEventListener('change', (e) => handleCurrencyChange(e.target.value));

      // Feedback Modal Controls
      const feedbackModal = document.getElementById('feedback-modal');
      const openFeedbackModal = () => {
        if (mobileDropdown) mobileDropdown.classList.remove('active');
        if (feedbackModal) {
          const dialog = feedbackModal.querySelector('.modal-dialog') || feedbackModal.querySelector('.modal');
          if (dialog) {
            if (window.innerWidth <= 640) dialog.classList.add('modal-dialog-bottom-sheet');
            else dialog.classList.remove('modal-dialog-bottom-sheet');
          }
          feedbackModal.classList.add('active');
        }
      };
      const closeFeedbackModal = () => {
        if (feedbackModal) feedbackModal.classList.remove('active');
        const alertBox = document.getElementById('feedback-alert');
        if (alertBox) alertBox.style.display = 'none';
      };

      // Feedback Modal Controls
      if (feedbackModal) {
        feedbackModal.classList.remove('active');
      }
      document.getElementById('btn-feedback')?.addEventListener('click', openFeedbackModal);
      document.getElementById('btn-mobile-feedback')?.addEventListener('click', openFeedbackModal);
      document.getElementById('btn-close-feedback-modal')?.addEventListener('click', (e) => {
        e?.preventDefault();
        closeFeedbackModal();
      });

      // Close modal on backdrop click
      feedbackModal?.addEventListener('click', (e) => {
        if (e.target === feedbackModal) closeFeedbackModal();
      });

      // About Modal Controls
      const aboutModal = document.getElementById('about-modal');
      const closeAboutModal = (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        if (aboutModal) {
          aboutModal.classList.remove('active');
        }
      };

      // Always guarantee closed by default on load
      if (aboutModal) {
        aboutModal.classList.remove('active');
      }

      document.getElementById('btn-close-about-modal')?.addEventListener('click', closeAboutModal);
      document.getElementById('btn-done-about-modal')?.addEventListener('click', closeAboutModal);
      aboutModal?.addEventListener('click', (e) => {
        if (e.target === aboutModal) closeAboutModal(e);
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (aboutModal?.classList.contains('active')) closeAboutModal(e);
          if (feedbackModal?.classList.contains('active')) closeFeedbackModal();
        }
      });

      // Rating selector behavior
      const ratingBtns = document.querySelectorAll('#feedback-rating-selector .rating-btn');
      ratingBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          ratingBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.selectedRating = parseInt(btn.getAttribute('data-val'), 10);
        });
      });

      // Feedback Form Submission
      const feedbackForm = document.getElementById('feedback-form');
      feedbackForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const alertBox = document.getElementById('feedback-alert');
        const submitBtn = document.getElementById('btn-submit-feedback-form');

        const rating = this.selectedRating || 5;
        const feedback_type = document.getElementById('feedback-type').value;
        const message = document.getElementById('feedback-msg').value.trim();
        const would_use_again = document.getElementById('feedback-again').value;

        if (message.length < 5) {
          alertBox.style.display = 'block';
          alertBox.style.background = 'rgba(244, 63, 94, 0.15)';
          alertBox.style.color = '#F43F5E';
          alertBox.style.border = '1px solid #F43F5E';
          alertBox.textContent = 'Feedback message must be at least 5 characters long.';
          if (window.showToast) window.showToast('Feedback message must be at least 5 characters.', 'warning');
          return;
        }

        try {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Submitting...';
          alertBox.style.display = 'none';

          await APIClient.submitFeedback({
            rating,
            feedback_type,
            message,
            would_use_again
          });

          if (window.showToast) window.showToast('Thank you! Your feedback has been submitted.', 'success');
          alertBox.style.display = 'block';
          alertBox.style.background = 'rgba(16, 185, 129, 0.15)';
          alertBox.style.color = '#10b981';
          alertBox.style.border = '1px solid #10b981';
          alertBox.textContent = 'Thank you! Your feedback has been submitted successfully.';

          feedbackForm.reset();
          this.selectedRating = 5;
          ratingBtns.forEach(b => b.classList.remove('active'));
          document.querySelector('#feedback-rating-selector .rating-btn[data-val="5"]')?.classList.add('active');

          setTimeout(() => {
            closeFeedbackModal();
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Feedback';
          }, 1500);
        } catch (err) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Feedback';
          alertBox.style.display = 'block';
          alertBox.style.background = 'rgba(244, 63, 94, 0.15)';
          alertBox.style.color = '#F43F5E';
          alertBox.style.border = '1px solid #F43F5E';
          alertBox.textContent = err.message || 'Failed to submit feedback. Please try again.';
          if (window.showToast) window.showToast(err.message || 'Failed to submit feedback.', 'error');
        }
      });
    }

    // Route Switcher
    switch (hash) {
      case '#landing':
      case '#hero':
      case '#features':
      case '#about':
        renderLandingView(mainContent, hash.replace('#', ''));
        break;
      case '#register':
        renderAuthView(mainContent, true);
        break;
      case '#login':
        renderAuthView(mainContent, false);
        break;
      case '#privacy':
      case '#terms':
        mainContent.innerHTML = renderLegalView(hash);
        break;

      case '#overview':
      case '#dashboard':
        await renderOverviewView(mainContent);
        break;
      case '#plan':
        await renderPlanView(mainContent, queryParams);
        break;
      case '#budgets':
        await renderPlanView(mainContent, { ...queryParams, tab: 'budgets' });
        break;
      case '#commitments':
      case '#goals':
        await renderPlanView(mainContent, { ...queryParams, tab: 'commitments' });
        break;
      case '#transactions':
        await renderTransactionsView(mainContent, queryParams);
        break;
      case '#accounts':
        await renderAccountsView(mainContent);
        break;
      case '#categories':
        await renderCategoriesView(mainContent);
        break;
      case '#profile':
      case '#settings':
        await renderProfileView(mainContent);
        break;
      case '#pulse':
      case '#insights':
      case '#reports':
        window.location.hash = '#overview';
        break;
      default:
        if (authManager.isAuthenticated()) {
          await renderOverviewView(mainContent);
        } else {
          renderLandingView(mainContent, 'landing');
        }
        break;
    }
  }

  initOfflineHandler() {
    let banner = document.getElementById('pwa-offline-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'pwa-offline-banner';
      banner.className = 'pwa-offline-banner';
      banner.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="1" y1="1" x2="23" y2="23"/>
          <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/>
          <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/>
          <path d="M10.71 5.05A16 16 0 0 1 22.58 9"/>
          <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/>
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0"/>
          <line x1="12" y1="20" x2="12.01" y2="20"/>
        </svg>
        <span>You are currently offline. Connect to the internet to update financial data.</span>
      `;
      document.body.appendChild(banner);
    }

    const updateStatus = () => {
      if (!navigator.onLine) {
        banner.classList.add('active');
      } else {
        banner.classList.remove('active');
      }
    };

    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    updateStatus();
  }

  static showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const iconMap = {
      success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--income)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
      error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--expense)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
      warning: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    };

    toast.innerHTML = `${iconMap[type] || iconMap.success}<span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(1rem)';
      toast.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  escapeHTML(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}

window.showToast = App.showToast;
window.escapeHTML = (str) => String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();

  // Register Service Worker for PWA Capability
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then((reg) => {
          console.log('[Finora PWA] Service Worker registered successfully scope:', reg.scope);
          reg.update();
        })
        .catch((err) => {
          console.warn('[Finora PWA] Service Worker registration failed:', err);
        });
    });
  }

  // Handle PWA Install Prompt
  window.deferredPWAInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.deferredPWAInstallPrompt = e;
    window.dispatchEvent(new Event('pwa:installable'));
  });
});
