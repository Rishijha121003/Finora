import { authManager } from '../auth.js';

export function renderLandingView(container, targetSection = 'landing') {
  const isLoggedIn = authManager.isAuthenticated();

  container.innerHTML = `
    <div class="landing-page">
      <!-- Public Header Navigation -->
      <header class="landing-header">
        <div class="landing-nav-container">
          <a href="${isLoggedIn ? '#overview' : '#hero'}" class="brand">
            <svg width="28" height="28" viewBox="0 0 32 36" fill="none">
              <path d="M6 28C6 28 8 16 18 8C28 0 30 2 30 2C30 2 30 14 20 22C10 30 6 28 6 28Z" fill="#8C3A18"/>
              <path d="M6 28C12 22 20 16 28 4" stroke="#FAF7F2" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
            <span>Finora</span>
          </a>

          <nav class="landing-nav-links" id="landing-nav-menu">
            <a href="#how-it-works" class="landing-nav-item">How it works</a>
            <a href="#principles" class="landing-nav-item">Principles</a>
          </nav>

          <div class="landing-nav-actions">
            ${isLoggedIn ? `
              <a href="#overview" class="btn-terracotta" style="padding:0.5rem 1.15rem; font-size:0.88rem;">Go to Dashboard &rarr;</a>
            ` : `
              <a href="#login" class="btn-secondary-editorial" style="padding:0.5rem 1.15rem; font-size:0.88rem;">Sign In</a>
              <a href="#register" class="btn-terracotta" style="padding:0.5rem 1.25rem; font-size:0.88rem;">Get Started</a>
            `}
          </div>

          <!-- Mobile Nav Hamburger Button -->
          <button class="landing-mobile-toggle" id="landing-mobile-toggle" aria-label="Open mobile navigation menu">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
        </div>
      </header>

      <!-- Mobile Navigation Slide-in Drawer & Backdrop -->
      <div class="landing-drawer-overlay" id="landing-drawer-overlay"></div>

      <aside class="landing-drawer" id="landing-drawer" aria-hidden="true" role="dialog" aria-label="Mobile Navigation Menu">
        <div class="landing-drawer-header" style="display:flex; justify-content:space-between; align-items:center; padding:1.25rem 1.5rem; border-bottom:1px solid var(--border-subtle);">
          <div class="brand">
            <svg width="26" height="26" viewBox="0 0 32 36" fill="none">
              <path d="M6 28C6 28 8 16 18 8C28 0 30 2 30 2C30 2 30 14 20 22C10 30 6 28 6 28Z" fill="#8C3A18"/>
              <path d="M6 28C12 22 20 16 28 4" stroke="#FAF7F2" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
            <span>Finora</span>
          </div>
          <button class="landing-drawer-close" id="landing-drawer-close" aria-label="Close menu" style="background:none; border:none; font-size:1.6rem; color:var(--text-muted); cursor:pointer;">&times;</button>
        </div>

        <nav class="landing-drawer-nav" style="display:flex; flex-direction:column; padding:1.5rem; gap:1.25rem;">
          <a href="#how-it-works" class="landing-drawer-link" style="font-size:1.05rem; font-weight:500; color:var(--text-primary);">
            <span>How it works</span>
          </a>
          <a href="#principles" class="landing-drawer-link" style="font-size:1.05rem; font-weight:500; color:var(--text-primary);">
            <span>Principles</span>
          </a>
        </nav>

        <div style="height:1px; background:var(--border-subtle); margin:0 1.5rem;"></div>

        <div class="landing-drawer-actions" style="padding:1.5rem; display:flex; flex-direction:column; gap:0.75rem;">
          ${isLoggedIn ? `
            <a href="#overview" class="btn-terracotta" style="justify-content:center;">Go to Dashboard</a>
          ` : `
            <a href="#login" class="btn-secondary-editorial" style="justify-content:center;">Sign In</a>
            <a href="#register" class="btn-terracotta" style="justify-content:center;">Get Started</a>
          `}
        </div>
      </aside>

      <!-- Hero Section -->
      <section id="hero" class="landing-section hero-section">
        <div class="hero-badge">Forward-Looking Cash Flow &bull; Clear Decisions</div>
        <h1 class="hero-title">Know where your money is going before you spend it.</h1>
        <p class="hero-subtitle">
          An authoritative multi-account ledger, deterministic 30-day cash flow projections, and the clarity you need before making financial commitments.
        </p>

        <div class="hero-cta-group">
          ${isLoggedIn ? `
            <a href="#overview" class="btn-terracotta" style="padding:0.75rem 1.75rem; font-size:1rem;">Go to Your Dashboard &rarr;</a>
          ` : `
            <a href="#register" class="btn-terracotta" style="padding:0.75rem 1.75rem; font-size:1rem;">Get started &rarr;</a>
            <a href="#how-it-works" class="btn-secondary-editorial" style="padding:0.75rem 1.5rem; font-size:1rem;">See how it works</a>
          `}
        </div>

        <!-- Visual Flow: CURRENT → UPCOMING COMMITMENTS → PROJECTED -->
        <div class="flow-showcase-card" id="how-it-works">
          <div class="flow-showcase-title">The Finora Cash Flow Trajectory</div>
          <div class="flow-showcase-desc">Deterministic foresight based on your actual accounts and upcoming obligations.</div>

          <div class="flow-progression-grid">
            <!-- Step 1: Current -->
            <div class="flow-step-block">
              <div class="flow-step-label">Current Position</div>
              <div class="flow-step-value">₹24,500</div>
              <div class="flow-step-meta">Liquid across 3 accounts</div>
            </div>

            <!-- Separator 1 -->
            <div class="flow-arrow-separator">&rarr;</div>

            <!-- Step 2: Upcoming Commitments -->
            <div class="flow-step-block">
              <div class="flow-step-label">Upcoming Commitments</div>
              <div class="flow-step-value" style="color: var(--accent-terracotta);">-₹9,200</div>
              <div class="flow-step-meta">Rent &amp; utilities in 14 days</div>
            </div>

            <!-- Separator 2 -->
            <div class="flow-arrow-separator">&rarr;</div>

            <!-- Step 3: Projected Trajectory -->
            <div class="flow-step-block">
              <div class="flow-step-label">Projected Low Point</div>
              <div class="flow-step-value" style="color: var(--success);">₹15,300</div>
              <div class="flow-step-meta">Safe floor, zero cash crunches</div>
            </div>
          </div>
        </div>
      </section>

      <!-- Three Core Principles Section -->
      <section id="principles" class="principles-section">
        <div style="text-align:center; max-width:640px; margin:0 auto 1rem;">
          <h2 style="font-family:var(--font-serif); font-size:2.2rem; font-weight:500; color:var(--text-primary); letter-spacing:-0.02em; margin-bottom:0.5rem;">
            Three questions. Calm answers.
          </h2>
          <p style="font-size:1rem; color:var(--text-muted); line-height:1.6;">
            Finora is built around the three decisions that matter to personal financial peace.
          </p>
        </div>

        <div class="principles-grid">
          <div class="principle-item">
            <div class="principle-question">Where am I now?</div>
            <div class="principle-answer">
              An authoritative ledger tracks your true available liquidity across banks, cash, and digital wallets with precision and complete data ownership.
            </div>
          </div>

          <div class="principle-item">
            <div class="principle-question">What is coming next?</div>
            <div class="principle-answer">
              Scheduled commitments project your cash flow over the next 30 days so you see balance dips and low points long before they happen.
            </div>
          </div>

          <div class="principle-item">
            <div class="principle-question">What happens if I spend this?</div>
            <div class="principle-answer">
              Test any hypothetical purchase against your existing trajectory to see its exact impact on your lowest balance and safety buffer before committing.
            </div>
          </div>
        </div>
      </section>

      <!-- Minimal Landing Footer -->
      <footer class="landing-footer">
        <div class="footer-container">
          <div class="footer-brand">
            <svg width="22" height="22" viewBox="0 0 32 36" fill="none">
              <path d="M6 28C6 28 8 16 18 8C28 0 30 2 30 2C30 2 30 14 20 22C10 30 6 28 6 28Z" fill="#8C3A18"/>
              <path d="M6 28C12 22 20 16 28 4" stroke="#FAF7F2" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
            <span>Finora</span>
          </div>

          <div class="footer-links">
            <a href="#hero">Home</a>
            <a href="#how-it-works">How it works</a>
            <a href="#principles">Principles</a>
            <a href="#privacy">Privacy</a>
            <a href="#terms">Terms</a>
          </div>

          <div class="footer-copy">
            Finora v3.0 &bull; &copy; 2026 All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  `;

  // Attach drawer event listeners
  const toggleBtn = document.getElementById('landing-mobile-toggle');
  const drawer = document.getElementById('landing-drawer');
  const overlay = document.getElementById('landing-drawer-overlay');
  const closeBtn = document.getElementById('landing-drawer-close');

  const openDrawer = () => {
    if (drawer && overlay) {
      drawer.style.display = 'block';
      overlay.style.display = 'block';
      setTimeout(() => {
        drawer.classList.add('open');
        overlay.classList.add('active');
        drawer.setAttribute('aria-hidden', 'false');
      }, 10);
    }
  };

  const closeDrawer = () => {
    if (drawer && overlay) {
      drawer.classList.remove('open');
      overlay.classList.remove('active');
      drawer.setAttribute('aria-hidden', 'true');
      setTimeout(() => {
        drawer.style.display = 'none';
        overlay.style.display = 'none';
      }, 300);
    }
  };

  toggleBtn?.addEventListener('click', openDrawer);
  closeBtn?.addEventListener('click', closeDrawer);
  overlay?.addEventListener('click', closeDrawer);

  drawer?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeDrawer);
  });
}
