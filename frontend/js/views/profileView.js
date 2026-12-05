// Finora 3.0 Settings & Profile View — Quiet, Minimal Editorial Layout
import APIClient from '../api.js';
import { authManager } from '../auth.js';
import { escapeHTML, CURRENCY_SYMBOLS } from '../currency.js';

export async function renderProfileView(container) {
  const user = authManager.currentUser;
  if (!user) return;

  const userName = user.name || 'User';
  const userEmail = user.email || '';
  const currencyCode = user.currency_code || 'INR';
  const currencySymbol = CURRENCY_SYMBOLS[currencyCode] || currencyCode;
  const safetyBuffer = (user.safety_buffer !== undefined && user.safety_buffer !== null) ? user.safety_buffer : '0.00';

  container.innerHTML = `
    <div class="profile-editorial-container">
      <!-- 1. Header Section -->
      <header class="ledger-header-row profile-header-row">
        <div>
          <h1 class="ledger-title">Settings &amp; Profile</h1>
          <p class="ledger-subtitle">Manage your account credentials, financial preferences, and security.</p>
        </div>
      </header>

      <div class="profile-sections-flow">
        <!-- ===================================================================
             SECTION 1: YOUR ACCOUNT (STATIC EDITORIAL INFORMATION)
             =================================================================== -->
        <section class="profile-section" aria-labelledby="section-account-title">
          <div class="profile-section-meta">
            <h2 id="section-account-title" class="profile-section-heading">Your account</h2>
            <p class="profile-section-subheading">Personal details and sign-in credentials associated with this workspace.</p>
          </div>

          <div class="profile-section-content">
            <div class="profile-editorial-surface">
              <div class="profile-static-row">
                <span class="profile-static-label">Full name</span>
                <span class="profile-static-value" id="profile-display-name">${escapeHTML(userName)}</span>
              </div>
              <div class="profile-static-divider"></div>
              <div class="profile-static-row">
                <span class="profile-static-label">Email address</span>
                <span class="profile-static-value" id="profile-display-email">${escapeHTML(userEmail)}</span>
              </div>
            </div>
          </div>
        </section>

        <!-- ===================================================================
             SECTION 2: FINANCIAL PREFERENCES
             =================================================================== -->
        <section class="profile-section" aria-labelledby="section-preferences-title">
          <div class="profile-section-meta">
            <h2 id="section-preferences-title" class="profile-section-heading">Financial preferences</h2>
            <p class="profile-section-subheading">Set your global display currency and establish the cash reserve threshold for your runway projections.</p>
          </div>

          <div class="profile-section-content">
            <form id="preferences-form" novalidate>
              <div class="profile-editorial-surface">
                <!-- Display Currency Row -->
                <div class="profile-control-row">
                  <div class="profile-control-meta">
                    <label for="profile-currency" class="profile-control-title">Display currency</label>
                    <span class="profile-control-desc">Primary currency code for balances, accounts, and projections.</span>
                  </div>
                  <div class="profile-control-input-wrap">
                    <select id="profile-currency" class="form-control finora-select profile-select" aria-label="Display currency">
                      <option value="INR" ${currencyCode === 'INR' ? 'selected' : ''}>INR (₹)</option>
                      <option value="USD" ${currencyCode === 'USD' ? 'selected' : ''}>USD ($)</option>
                      <option value="EUR" ${currencyCode === 'EUR' ? 'selected' : ''}>EUR (€)</option>
                      <option value="GBP" ${currencyCode === 'GBP' ? 'selected' : ''}>GBP (£)</option>
                    </select>
                  </div>
                </div>

                <div class="profile-static-divider"></div>

                <!-- Minimum Safety Buffer Row -->
                <div class="profile-control-row">
                  <div class="profile-control-meta">
                    <label for="profile-safety-buffer" class="profile-control-title">Minimum safety buffer</label>
                    <span class="profile-control-desc">Runway projections flag a warning when your balance dips below this floor.</span>
                  </div>
                  <div class="profile-control-input-wrap">
                    <div class="input-currency-box">
                      <span class="currency-prefix-tag" id="buffer-currency-tag">${currencySymbol}</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        id="profile-safety-buffer"
                        class="form-control profile-buffer-input"
                        value="${safetyBuffer}"
                        placeholder="0.00"
                        aria-label="Minimum safety buffer"
                      />
                    </div>
                    <div id="safety-buffer-error" class="profile-inline-error" style="display:none;" role="alert"></div>
                  </div>
                </div>
              </div>

              <!-- Primary Save Action Row -->
              <div class="profile-action-bar">
                <div id="preferences-status" class="profile-status-message" style="display:none;" role="status"></div>
                <button type="submit" id="btn-save-preferences" class="btn-terracotta">
                  <span>Save changes</span>
                </button>
              </div>
            </form>
          </div>
        </section>

        <!-- ===================================================================
             SECTION 3: SECURITY (STEPWISE VISUAL PROGRESSION)
             =================================================================== -->
        <section class="profile-section" aria-labelledby="section-security-title">
          <div class="profile-section-meta">
            <h2 id="section-security-title" class="profile-section-heading">Security</h2>
            <p class="profile-section-subheading">Update your password with a progressive verification sequence to protect your account.</p>
          </div>

          <div class="profile-section-content">
            <form id="security-form" novalidate>
              <div class="profile-editorial-surface">
                <!-- Step 1: Current Password -->
                <div class="profile-security-row">
                  <div class="profile-security-header">
                    <span class="security-step-badge">1</span>
                    <div>
                      <label for="pwd-current" class="profile-control-title">Current password</label>
                      <span class="profile-control-desc">Verify your existing account credentials.</span>
                    </div>
                  </div>
                  <div class="profile-security-field">
                    <div class="password-input-wrapper">
                      <input
                        type="password"
                        id="pwd-current"
                        class="form-control profile-pwd-input"
                        placeholder="Enter current password"
                        autocomplete="current-password"
                        required
                      />
                      <button type="button" class="password-toggle-btn btn-toggle-pwd" data-target="pwd-current" aria-label="Toggle password visibility">
                        <svg class="eye-show" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        <svg class="eye-hide" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:none;"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      </button>
                    </div>
                    <div id="pwd-current-error" class="profile-inline-error" style="display:none;" role="alert"></div>
                  </div>
                </div>

                <div class="profile-static-divider"></div>

                <!-- Step 2: New Password -->
                <div class="profile-security-row">
                  <div class="profile-security-header">
                    <span class="security-step-badge">2</span>
                    <div>
                      <label for="pwd-new" class="profile-control-title">New password</label>
                      <span class="profile-control-desc">Must be at least 8 characters long.</span>
                    </div>
                  </div>
                  <div class="profile-security-field">
                    <div class="password-input-wrapper">
                      <input
                        type="password"
                        id="pwd-new"
                        class="form-control profile-pwd-input"
                        placeholder="Create new password"
                        minlength="8"
                        autocomplete="new-password"
                        required
                      />
                      <button type="button" class="password-toggle-btn btn-toggle-pwd" data-target="pwd-new" aria-label="Toggle password visibility">
                        <svg class="eye-show" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        <svg class="eye-hide" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:none;"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      </button>
                    </div>
                    <div id="pwd-new-error" class="profile-inline-error" style="display:none;" role="alert"></div>
                  </div>
                </div>

                <div class="profile-static-divider"></div>

                <!-- Step 3: Confirm New Password -->
                <div class="profile-security-row">
                  <div class="profile-security-header">
                    <span class="security-step-badge">3</span>
                    <div>
                      <label for="pwd-confirm" class="profile-control-title">Confirm new password</label>
                      <span class="profile-control-desc">Repeat new password to confirm.</span>
                    </div>
                  </div>
                  <div class="profile-security-field">
                    <div class="password-input-wrapper">
                      <input
                        type="password"
                        id="pwd-confirm"
                        class="form-control profile-pwd-input"
                        placeholder="Repeat new password"
                        minlength="8"
                        autocomplete="new-password"
                        required
                      />
                      <button type="button" class="password-toggle-btn btn-toggle-pwd" data-target="pwd-confirm" aria-label="Toggle password visibility">
                        <svg class="eye-show" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        <svg class="eye-hide" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:none;"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      </button>
                    </div>
                    <div id="pwd-confirm-error" class="profile-inline-error" style="display:none;" role="alert"></div>
                  </div>
                </div>
              </div>

              <!-- Security Action Row -->
              <div class="profile-action-bar">
                <div id="security-status" class="profile-status-message" style="display:none;" role="status"></div>
                <button type="submit" id="btn-update-password" class="btn-secondary-editorial">
                  <span>Update password</span>
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  `;

  // =========================================================================
  // INTERACTIVE BEHAVIORS & EVENT LISTENERS
  // =========================================================================

  // 1. Live Currency Prefix Update on Dropdown Change
  const currencySelect = document.getElementById('profile-currency');
  const bufferCurrencyTag = document.getElementById('buffer-currency-tag');
  currencySelect?.addEventListener('change', (e) => {
    const code = e.target.value;
    const sym = CURRENCY_SYMBOLS[code] || code;
    if (bufferCurrencyTag) {
      bufferCurrencyTag.textContent = sym;
    }
  });

  // 2. Password Visibility Toggles
  container.querySelectorAll('.btn-toggle-pwd').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      const eyeShow = btn.querySelector('.eye-show');
      const eyeHide = btn.querySelector('.eye-hide');
      if (input) {
        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';
        btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
        if (eyeShow && eyeHide) {
          eyeShow.style.display = isPassword ? 'none' : 'block';
          eyeHide.style.display = isPassword ? 'block' : 'none';
        }
      }
    });
  });

  // 3. Financial Preferences Submit Handler
  document.getElementById('preferences-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById('btn-save-preferences');
    const statusMsg = document.getElementById('preferences-status');
    const bufferErr = document.getElementById('safety-buffer-error');
    const bufferInput = document.getElementById('profile-safety-buffer');

    // Reset error & status states
    if (bufferErr) {
      bufferErr.style.display = 'none';
      bufferErr.textContent = '';
    }
    if (statusMsg) {
      statusMsg.style.display = 'none';
      statusMsg.className = 'profile-status-message';
      statusMsg.textContent = '';
    }

    const currency_code = currencySelect ? currencySelect.value : 'INR';
    const rawBufferVal = bufferInput ? bufferInput.value.trim() : '0';
    const safety_buffer = parseFloat(rawBufferVal);

    if (isNaN(safety_buffer) || safety_buffer < 0) {
      if (bufferErr) {
        bufferErr.textContent = 'Safety buffer must be a non-negative amount.';
        bufferErr.style.display = 'block';
      }
      bufferInput?.focus();
      return;
    }

    try {
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<span>Saving...</span>';
      }

      await APIClient.updateProfile({
        currency_code,
        safety_buffer,
        name: user.name || ''
      });

      // Update current user state
      if (authManager.currentUser) {
        authManager.currentUser.currency_code = currency_code;
        authManager.currentUser.safety_buffer = safety_buffer;
      }

      // Synchronize topbar / mobile currency dropdowns if present
      const headerSelect = document.getElementById('header-currency-select');
      const mobileSelect = document.getElementById('mobile-currency-select');
      if (headerSelect) headerSelect.value = currency_code;
      if (mobileSelect) mobileSelect.value = currency_code;

      if (statusMsg) {
        statusMsg.textContent = 'Preferences saved successfully.';
        statusMsg.className = 'profile-status-message success';
        statusMsg.style.display = 'block';
        setTimeout(() => {
          if (statusMsg) statusMsg.style.display = 'none';
        }, 4000);
      }

      if (window.showToast) {
        window.showToast('Preferences saved.', 'success');
      }
    } catch (err) {
      if (statusMsg) {
        statusMsg.textContent = err.message || 'Failed to save preferences.';
        statusMsg.className = 'profile-status-message error';
        statusMsg.style.display = 'block';
      }
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.innerHTML = '<span>Save changes</span>';
      }
    }
  });

  // 4. Security (Change Password) Submit Handler
  document.getElementById('security-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById('btn-update-password');
    const secStatus = document.getElementById('security-status');
    const curErr = document.getElementById('pwd-current-error');
    const newErr = document.getElementById('pwd-new-error');
    const confErr = document.getElementById('pwd-confirm-error');

    const curInput = document.getElementById('pwd-current');
    const newInput = document.getElementById('pwd-new');
    const confInput = document.getElementById('pwd-confirm');

    // Reset all error elements
    [curErr, newErr, confErr].forEach(el => {
      if (el) {
        el.style.display = 'none';
        el.textContent = '';
      }
    });
    if (secStatus) {
      secStatus.style.display = 'none';
      secStatus.className = 'profile-status-message';
      secStatus.textContent = '';
    }

    const currentPwd = curInput ? curInput.value : '';
    const newPwd = newInput ? newInput.value : '';
    const confirmPwd = confInput ? confInput.value : '';

    let hasValidationError = false;

    if (!currentPwd) {
      if (curErr) {
        curErr.textContent = 'Please enter your current password.';
        curErr.style.display = 'block';
      }
      hasValidationError = true;
    }

    if (!newPwd) {
      if (newErr) {
        newErr.textContent = 'Please enter a new password.';
        newErr.style.display = 'block';
      }
      hasValidationError = true;
    } else if (newPwd.length < 8) {
      if (newErr) {
        newErr.textContent = 'New password must be at least 8 characters long.';
        newErr.style.display = 'block';
      }
      hasValidationError = true;
    } else if (currentPwd && newPwd === currentPwd) {
      if (newErr) {
        newErr.textContent = 'New password must be different from current password.';
        newErr.style.display = 'block';
      }
      hasValidationError = true;
    }

    if (!confirmPwd) {
      if (confErr) {
        confErr.textContent = 'Please confirm your new password.';
        confErr.style.display = 'block';
      }
      hasValidationError = true;
    } else if (newPwd && confirmPwd && newPwd !== confirmPwd) {
      if (confErr) {
        confErr.textContent = 'New password and confirmation do not match.';
        confErr.style.display = 'block';
      }
      hasValidationError = true;
    }

    if (hasValidationError) {
      return;
    }

    try {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Updating...</span>';
      }

      await APIClient.changePassword({
        current_password: currentPwd,
        new_password: newPwd
      });

      // Clear input fields on success
      document.getElementById('security-form')?.reset();

      // Reset password toggle icons back to hidden state
      container.querySelectorAll('.btn-toggle-pwd').forEach(btn => {
        const targetId = btn.getAttribute('data-target');
        const input = document.getElementById(targetId);
        const eyeShow = btn.querySelector('.eye-show');
        const eyeHide = btn.querySelector('.eye-hide');
        if (input) input.type = 'password';
        if (eyeShow) eyeShow.style.display = 'block';
        if (eyeHide) eyeHide.style.display = 'none';
      });

      if (secStatus) {
        secStatus.textContent = 'Password updated successfully.';
        secStatus.className = 'profile-status-message success';
        secStatus.style.display = 'block';
        setTimeout(() => {
          if (secStatus) secStatus.style.display = 'none';
        }, 4000);
      }

      if (window.showToast) {
        window.showToast('Password updated.', 'success');
      }
    } catch (err) {
      if (secStatus) {
        secStatus.textContent = err.message || 'Failed to update password. Check your current password.';
        secStatus.className = 'profile-status-message error';
        secStatus.style.display = 'block';
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span>Update password</span>';
      }
    }
  });
}
