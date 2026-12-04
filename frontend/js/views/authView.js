import { authManager } from '../auth.js';

export function renderAuthView(container, isRegister = false) {
  const brandSvg = `
    <svg width="36" height="36" viewBox="0 0 32 36" fill="none">
      <path d="M6 28C6 28 8 16 18 8C28 0 30 2 30 2C30 2 30 14 20 22C10 30 6 28 6 28Z" fill="#8C3A18"/>
      <path d="M6 28C12 22 20 16 28 4" stroke="#FAF7F2" stroke-width="1.8" stroke-linecap="round"/>
    </svg>
  `;

  if (isRegister) {
    container.innerHTML = `
      <div class="auth-page-container">
        <div class="auth-form-card">
          <div class="auth-header">
            <div class="auth-brand-leaf">${brandSvg}</div>
            <h2>Create an account</h2>
            <p>Begin with calm, deterministic financial foresight</p>
          </div>

          <div id="register-error" style="display:none; padding:0.75rem; background:rgba(194,65,56,0.1); border:1px solid rgba(194,65,56,0.3); color:var(--danger); border-radius:var(--radius-sm); margin-bottom:1.25rem; font-size:0.88rem; text-align:center;"></div>

          <form id="register-form" autocomplete="off">
            <div class="form-group">
              <label for="register-name-input">Full Name</label>
              <input type="text" id="register-name-input" autocomplete="name" class="form-control" placeholder="Rishi Kumar" required />
            </div>

            <div class="form-group">
              <label for="register-email-input">Email Address</label>
              <input type="email" id="register-email-input" autocomplete="email" class="form-control" placeholder="name@example.com" required />
            </div>

            <div class="form-group">
              <label for="register-password-input">Password (min 8 characters)</label>
              <div class="password-input-wrapper">
                <input type="password" id="register-password-input" autocomplete="new-password" minlength="8" class="form-control" placeholder="••••••••" required />
                <button type="button" class="password-toggle-btn" aria-label="Toggle password visibility" data-target="register-password-input">
                  <svg class="eye-show" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                  <svg class="eye-hide" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none;">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                  </svg>
                </button>
              </div>
            </div>

            <div class="form-group">
              <label for="register-currency-input">Primary Currency Preference</label>
              <select id="register-currency-input" class="form-control">
                <option value="INR" selected>INR (₹) — Indian Rupee</option>
                <option value="USD">USD ($) — US Dollar</option>
                <option value="EUR">EUR (€) — Euro</option>
                <option value="GBP">GBP (£) — British Pound</option>
              </select>
            </div>

            <button type="submit" id="btn-register-submit" class="btn-terracotta" style="width:100%; padding:0.75rem; font-size:0.95rem; margin-top:0.5rem;">
              <span>Create Account &rarr;</span>
            </button>
          </form>

          <div style="text-align:center; margin-top:1.5rem; font-size:0.88rem; color:var(--text-muted);">
            Already have an account? <a href="#login" style="color:var(--accent-terracotta); font-weight:600;">Sign in &rarr;</a>
          </div>

          <div style="text-align:center; margin-top:1rem;">
            <a href="#landing" style="font-size:0.82rem; color:var(--text-muted);">&larr; Back to Finora</a>
          </div>
        </div>
      </div>
    `;
  } else {
    container.innerHTML = `
      <div class="auth-page-container">
        <div class="auth-form-card">
          <div class="auth-header">
            <div class="auth-brand-leaf">${brandSvg}</div>
            <h2>Welcome back</h2>
            <p>Sign in to your Finora cash flow platform</p>
          </div>

          <div id="login-error" style="display:none; padding:0.75rem; background:rgba(194,65,56,0.1); border:1px solid rgba(194,65,56,0.3); color:var(--danger); border-radius:var(--radius-sm); margin-bottom:1.25rem; font-size:0.88rem; text-align:center;"></div>

          <form id="login-form">
            <div class="form-group">
              <label for="login-email-input">Email Address</label>
              <input type="email" id="login-email-input" autocomplete="username" class="form-control" placeholder="name@example.com" required />
            </div>

            <div class="form-group">
              <label for="login-password-input">Password</label>
              <div class="password-input-wrapper">
                <input type="password" id="login-password-input" autocomplete="current-password" class="form-control" placeholder="••••••••" required />
                <button type="button" class="password-toggle-btn" aria-label="Toggle password visibility" data-target="login-password-input">
                  <svg class="eye-show" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                  <svg class="eye-hide" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none;">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                  </svg>
                </button>
              </div>
            </div>

            <button type="submit" id="btn-login-submit" class="btn-terracotta" style="width:100%; padding:0.75rem; font-size:0.95rem; margin-top:0.5rem;">
              <span>Sign In &rarr;</span>
            </button>
          </form>

          <div style="text-align:center; margin-top:1.5rem; font-size:0.88rem; color:var(--text-muted);">
            Don't have an account yet? <a href="#register" style="color:var(--accent-terracotta); font-weight:600;">Create one &rarr;</a>
          </div>

          <div style="text-align:center; margin-top:1rem;">
            <a href="#landing" style="font-size:0.82rem; color:var(--text-muted);">&larr; Back to Finora</a>
          </div>
        </div>
      </div>
    `;
  }

  // Password visibility toggle handlers
  container.querySelectorAll('.password-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      const eyeShow = btn.querySelector('.eye-show');
      const eyeHide = btn.querySelector('.eye-hide');
      if (input) {
        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';
        if (eyeShow && eyeHide) {
          eyeShow.style.display = isPassword ? 'none' : 'block';
          eyeHide.style.display = isPassword ? 'block' : 'none';
        }
      }
    });
  });

  const navigateToDashboard = () => {
    window.location.hash = '#overview';
  };

  // Login submission
  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorDiv = document.getElementById('login-error');
    errorDiv.style.display = 'none';

    const email = document.getElementById('login-email-input').value.trim();
    const password = document.getElementById('login-password-input').value;
    const btn = document.getElementById('btn-login-submit');

    try {
      btn.disabled = true;
      btn.innerHTML = `<span>Signing In...</span>`;
      await authManager.login(email, password);
      navigateToDashboard();
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = `<span>Sign In &rarr;</span>`;
      errorDiv.textContent = err.message || 'Authentication failed. Please check your credentials.';
      errorDiv.style.display = 'block';
    }
  });

  // Register submission
  document.getElementById('register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorDiv = document.getElementById('register-error');
    errorDiv.style.display = 'none';

    const name = document.getElementById('register-name-input').value.trim();
    const email = document.getElementById('register-email-input').value.trim();
    const password = document.getElementById('register-password-input').value;
    const currency = document.getElementById('register-currency-input').value;
    const btn = document.getElementById('btn-register-submit');

    try {
      btn.disabled = true;
      btn.innerHTML = `<span>Creating Account...</span>`;
      await authManager.register(name, email, password, currency);
      navigateToDashboard();
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = `<span>Create Account &rarr;</span>`;
      errorDiv.textContent = err.message || 'Registration failed.';
      errorDiv.style.display = 'block';
    }
  });
}
