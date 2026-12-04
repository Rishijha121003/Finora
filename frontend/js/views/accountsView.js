// Finora 3.0 Accounts View — Calm Financial Vault
import APIClient from '../api.js';
import { formatCurrency, escapeHTML, CURRENCY_SYMBOLS } from '../currency.js';
import { authManager } from '../auth.js';

export async function renderAccountsView(container) {
  const currencyCode = authManager.getUserCurrency() || 'INR';
  const currencySymbol = CURRENCY_SYMBOLS[currencyCode] || currencyCode;
  let accounts = [];
  let editingAccountId = null;
  let deletingAccountId = null;

  container.innerHTML = `
    <div class="accounts-container">
      <!-- 1. Header Section -->
      <div class="ledger-header-row">
        <div>
          <h1 class="ledger-title">Vault</h1>
          <p class="ledger-subtitle">Organize your bank accounts, cash, and digital wallets in one place</p>
        </div>

        <div class="ledger-actions">
          <button type="button" class="btn-secondary-editorial" id="btn-open-transfer">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="7" y1="17" x2="17" y2="7"/>
              <polyline points="7 7 17 7 17 17"/>
            </svg>
            <span>Transfer money</span>
          </button>

          <button type="button" class="btn-terracotta" id="btn-open-add-account">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            <span>Add account</span>
          </button>
        </div>
      </div>

      <!-- 2. Restrained Typographic Summary of Total Position -->
      <div id="accounts-summary-container">
        <div style="padding:2.5rem 0; text-align:center; color:var(--text-muted);">
          <p style="font-family:var(--font-serif); font-size:1.15rem; font-style:italic;">Reading vault position...</p>
        </div>
      </div>

      <!-- 3. Accounts List / Grid -->
      <div id="accounts-grid-container"></div>

      <!-- 4. Add / Edit Account Modal -->
      <div class="modal-overlay" id="account-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="account-modal-title">
        <div class="modal" style="max-width:440px;">
          <div class="modal-bottom-sheet-handle"></div>
          <div class="modal-header">
            <div>
              <div style="font-size:0.75rem; font-weight:700; color:var(--accent-terracotta); text-transform:uppercase; letter-spacing:0.8px; margin-bottom:0.25rem;">Vault & Accounts</div>
              <h3 class="modal-title" id="account-modal-title">Add Account</h3>
            </div>
            <button type="button" class="btn-close-modal" id="account-modal-close" aria-label="Close dialog">&times;</button>
          </div>

          <form id="account-form" style="display:flex; flex-direction:column; gap:1.15rem;" novalidate>
            <div id="account-form-error" style="display:none; padding:0.65rem 0.85rem; background:rgba(194,65,56,0.1); border:1px solid rgba(194,65,56,0.25); color:var(--danger); border-radius:var(--radius-sm); font-size:0.85rem; line-height:1.4;"></div>

            <div class="form-group" style="margin:0;">
              <label for="acc-name">Account Name</label>
              <input type="text" id="acc-name" class="form-control" placeholder="e.g. HDFC Checking" required maxlength="100" />
            </div>

            <div class="form-group" style="margin:0;">
              <label for="acc-type">Account Type</label>
              <select id="acc-type" class="form-control finora-select" required>
                <option value="BANK">Bank Account</option>
                <option value="CASH">Cash</option>
                <option value="WALLET">Digital Wallet</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div class="form-group" id="opening-balance-group" style="margin:0;">
              <label for="acc-opening-balance" id="acc-opening-balance-label">Opening Balance <span id="acc-currency-display">(${currencySymbol})</span></label>
              <input type="number" step="0.01" id="acc-opening-balance" class="form-control" placeholder="0.00" value="0.00" required />
              <div style="font-size:0.78rem; color:var(--text-muted); margin-top:0.35rem; line-height:1.4;">Balance in this account when you start tracking it.</div>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:0.75rem; margin-top:0.5rem;">
              <button type="button" class="btn-secondary-editorial" id="btn-cancel-account">Cancel</button>
              <button type="submit" class="btn-terracotta" id="btn-save-account">Save account</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 5. Transfer Money Modal -->
      <div class="modal-overlay" id="transfer-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="transfer-modal-heading">
        <div class="modal" style="max-width:440px;">
          <div class="modal-bottom-sheet-handle"></div>
          <div class="modal-header">
            <div>
              <div style="font-size:0.75rem; font-weight:700; color:var(--accent-terracotta); text-transform:uppercase; letter-spacing:0.8px; margin-bottom:0.25rem;">Internal Transfer</div>
              <h3 id="transfer-modal-heading" class="modal-title">Transfer Money</h3>
            </div>
            <button type="button" class="btn-close-modal" id="transfer-modal-close" aria-label="Close dialog">&times;</button>
          </div>

          <form id="transfer-form" style="display:flex; flex-direction:column; gap:1.15rem;">
            <p style="font-size:0.84rem; color:var(--text-muted); line-height:1.45; margin:0;">
              Move funds between your accounts. Internal transfers reallocate funds without changing your total combined balance.
            </p>

            <div id="transfer-form-error" style="display:none; padding:0.65rem 0.85rem; background:rgba(194,65,56,0.1); border:1px solid rgba(194,65,56,0.25); color:var(--danger); border-radius:var(--radius-sm); font-size:0.85rem;"></div>

            <div class="form-group" style="margin:0;">
              <label for="transfer-from">Source Account (From)</label>
              <select id="transfer-from" class="form-control finora-select" required></select>
            </div>

            <div style="display:flex; align-items:center; justify-content:center; margin:-0.35rem 0; color:var(--text-muted);">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <polyline points="19 12 12 19 5 12"/>
              </svg>
            </div>

            <div class="form-group" style="margin:0;">
              <label for="transfer-to">Destination Account (To)</label>
              <select id="transfer-to" class="form-control finora-select" required></select>
            </div>

            <div class="form-group" style="margin:0;">
              <label for="transfer-amount">Amount (${currencyCode})</label>
              <input type="number" step="0.01" min="0.01" id="transfer-amount" class="form-control" placeholder="0.00" required />
            </div>

            <div class="form-group" style="margin:0;">
              <label for="transfer-note">Note (Optional)</label>
              <input type="text" id="transfer-note" class="form-control" placeholder="e.g. ATM cash withdrawal, Savings transfer" />
            </div>

            <div style="display:flex; justify-content:flex-end; gap:0.75rem; margin-top:0.5rem;">
              <button type="button" class="btn-secondary-editorial" id="btn-cancel-transfer">Cancel</button>
              <button type="submit" class="btn-terracotta" id="btn-submit-transfer">Confirm transfer</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 6. Delete Account Confirmation Modal -->
      <div class="modal-overlay" id="delete-account-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="delete-modal-heading">
        <div class="modal" style="max-width:440px;">
          <div class="modal-bottom-sheet-handle"></div>
          <div class="modal-header">
            <div>
              <div style="font-size:0.75rem; font-weight:700; color:var(--danger); text-transform:uppercase; letter-spacing:0.8px; margin-bottom:0.25rem;">Confirm Deletion</div>
              <h3 id="delete-modal-heading" class="modal-title">Delete Account</h3>
            </div>
            <button type="button" class="btn-close-modal" id="delete-account-modal-close" aria-label="Close dialog">&times;</button>
          </div>

          <div style="display:flex; flex-direction:column; gap:1.15rem;">
            <p style="font-size:0.92rem; color:var(--text-primary); line-height:1.5; margin:0;">
              Are you sure you want to delete <strong id="delete-account-name" style="font-weight:600;"></strong>?
            </p>
            <p style="font-size:0.84rem; color:var(--text-muted); line-height:1.45; margin:0; padding:0.75rem 0.9rem; background:rgba(43,38,34,0.03); border-radius:var(--radius-sm); border:1px solid var(--border-subtle);">
              Associated transactions will remain preserved in your financial ledger history.
            </p>
            <div id="delete-account-error" style="display:none; padding:0.65rem 0.85rem; background:rgba(194,65,56,0.1); border:1px solid rgba(194,65,56,0.25); color:var(--danger); border-radius:var(--radius-sm); font-size:0.85rem;"></div>

            <div style="display:flex; justify-content:flex-end; gap:0.75rem; margin-top:0.25rem;">
              <button type="button" class="btn-secondary-editorial" id="btn-cancel-delete-account">Cancel</button>
              <button type="button" class="btn-terracotta" id="btn-confirm-delete-account" style="background:var(--danger); border-color:var(--danger);">Delete account</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Attach Modal Open & Close Listeners
  const accModal = document.getElementById('account-modal-overlay');
  const transferModal = document.getElementById('transfer-modal-overlay');
  const deleteModal = document.getElementById('delete-account-modal-overlay');

  const closeAccountModal = () => {
    if (accModal) accModal.classList.remove('active');
    editingAccountId = null;
  };

  const closeTransferModal = () => {
    if (transferModal) transferModal.classList.remove('active');
  };

  const closeDeleteModal = () => {
    if (deleteModal) deleteModal.classList.remove('active');
    deletingAccountId = null;
  };

  document.getElementById('account-modal-close')?.addEventListener('click', closeAccountModal);
  document.getElementById('btn-cancel-account')?.addEventListener('click', closeAccountModal);
  accModal?.addEventListener('click', (e) => {
    if (e.target === accModal) closeAccountModal();
  });

  document.getElementById('transfer-modal-close')?.addEventListener('click', closeTransferModal);
  document.getElementById('btn-cancel-transfer')?.addEventListener('click', closeTransferModal);
  transferModal?.addEventListener('click', (e) => {
    if (e.target === transferModal) closeTransferModal();
  });

  document.getElementById('delete-account-modal-close')?.addEventListener('click', closeDeleteModal);
  document.getElementById('btn-cancel-delete-account')?.addEventListener('click', closeDeleteModal);
  deleteModal?.addEventListener('click', (e) => {
    if (e.target === deleteModal) closeDeleteModal();
  });

  document.getElementById('btn-confirm-delete-account')?.addEventListener('click', async () => {
    if (!deletingAccountId) return;
    const confirmBtn = document.getElementById('btn-confirm-delete-account');
    const errEl = document.getElementById('delete-account-error');
    if (confirmBtn) confirmBtn.disabled = true;
    try {
      await APIClient.archiveAccount(deletingAccountId);
      if (window.showToast) window.showToast('Account deleted.', 'success');
      closeDeleteModal();
      loadAccounts();
    } catch (err) {
      if (errEl) {
        errEl.textContent = err.message || 'Failed to delete account.';
        errEl.style.display = 'block';
      }
    } finally {
      if (confirmBtn) confirmBtn.disabled = false;
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAccountModal();
      closeTransferModal();
      closeDeleteModal();
    }
  });

  // Open Add Account
  document.getElementById('btn-open-add-account')?.addEventListener('click', () => {
    editingAccountId = null;
    const curr = authManager.getUserCurrency() || 'INR';
    const sym = CURRENCY_SYMBOLS[curr] || curr;
    const currDisplay = document.getElementById('acc-currency-display');
    if (currDisplay) currDisplay.textContent = `(${sym})`;

    document.getElementById('account-modal-title').textContent = 'Add Account';
    const saveBtn = document.getElementById('btn-save-account');
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save account';
    }
    document.getElementById('acc-name').value = '';
    document.getElementById('acc-type').value = 'BANK';
    const opBal = document.getElementById('acc-opening-balance');
    if (opBal) {
      opBal.value = '0.00';
      opBal.setAttribute('required', 'required');
    }
    document.getElementById('opening-balance-group').style.display = 'block';
    const errBox = document.getElementById('account-form-error');
    if (errBox) errBox.style.display = 'none';
    if (accModal) accModal.classList.add('active');
    setTimeout(() => document.getElementById('acc-name')?.focus(), 50);
  });

  // Open Edit Account Helper
  const openEditAccountModal = (acc) => {
    if (!acc) return;
    editingAccountId = acc.id;
    document.getElementById('account-modal-title').textContent = 'Edit Account';
    const saveBtn = document.getElementById('btn-save-account');
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save changes';
    }
    document.getElementById('acc-name').value = acc.name || '';
    document.getElementById('acc-type').value = acc.account_type || 'BANK';
    const opBal = document.getElementById('acc-opening-balance');
    if (opBal) {
      opBal.removeAttribute('required');
    }
    document.getElementById('opening-balance-group').style.display = 'none';
    const errBox = document.getElementById('account-form-error');
    if (errBox) errBox.style.display = 'none';
    if (accModal) accModal.classList.add('active');
    setTimeout(() => document.getElementById('acc-name')?.focus(), 50);
  };

  // Open Delete Account Helper
  const openDeleteAccountModal = (acc) => {
    if (!acc) return;
    deletingAccountId = acc.id;
    const nameEl = document.getElementById('delete-account-name');
    if (nameEl) nameEl.textContent = `“${acc.name}”`;
    const errEl = document.getElementById('delete-account-error');
    if (errEl) errEl.style.display = 'none';
    if (deleteModal) deleteModal.classList.add('active');
  };

  // Delegated Card Actions on Grid Container (Bulletproof interaction handling)
  document.getElementById('accounts-grid-container')?.addEventListener('click', (e) => {
    const editBtn = e.target.closest('.btn-edit-account');
    if (editBtn) {
      const id = editBtn.getAttribute('data-id');
      const acc = accounts.find(a => String(a.id) === String(id));
      if (acc) openEditAccountModal(acc);
      return;
    }

    const deleteBtn = e.target.closest('.btn-delete-account');
    if (deleteBtn) {
      const id = deleteBtn.getAttribute('data-id');
      const acc = accounts.find(a => String(a.id) === String(id));
      if (acc) openDeleteAccountModal(acc);
      return;
    }
  });

  // Open Transfer Modal
  document.getElementById('btn-open-transfer')?.addEventListener('click', () => {
    if (accounts.length < 2) {
      if (window.showToast) {
        window.showToast('You need at least two accounts to transfer money between them.', 'warning');
      }
      return;
    }
    const fromSelect = document.getElementById('transfer-from');
    const toSelect = document.getElementById('transfer-to');
    if (fromSelect && toSelect) {
      fromSelect.innerHTML = accounts.map(a => `<option value="${a.id}">${escapeHTML(a.name)} (${formatCurrency(a.current_balance, currencyCode)})</option>`).join('');
      toSelect.innerHTML = accounts.map((a, idx) => `<option value="${a.id}" ${idx === 1 ? 'selected' : ''}>${escapeHTML(a.name)}</option>`).join('');
    }
    document.getElementById('transfer-amount').value = '';
    document.getElementById('transfer-note').value = '';
    document.getElementById('transfer-form-error').style.display = 'none';
    if (transferModal) transferModal.classList.add('active');
  });

  // Account Form Submit & Validation UX
  document.getElementById('account-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('account-form-error');
    if (errBox) errBox.style.display = 'none';

    const nameInput = document.getElementById('acc-name');
    const name = nameInput ? nameInput.value.trim() : '';

    if (!name) {
      if (errBox) {
        errBox.textContent = 'Please enter an account name.';
        errBox.style.display = 'block';
      }
      nameInput?.focus();
      return;
    }

    const account_type = document.getElementById('acc-type')?.value || 'BANK';
    let opening_balance = 0;

    if (!editingAccountId) {
      const balanceInput = document.getElementById('acc-opening-balance');
      const rawBalance = balanceInput ? balanceInput.value.trim() : '';
      if (rawBalance === '' || isNaN(Number(rawBalance))) {
        if (errBox) {
          errBox.textContent = 'Please enter a valid opening balance (e.g. 0.00).';
          errBox.style.display = 'block';
        }
        balanceInput?.focus();
        return;
      }
      opening_balance = parseFloat(rawBalance);
    }

    const saveBtn = document.getElementById('btn-save-account');
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = editingAccountId ? 'Saving...' : 'Saving account...';
    }

    try {
      if (editingAccountId) {
        await APIClient.updateAccount(editingAccountId, { name, account_type });
        if (window.showToast) window.showToast('Account updated.', 'success');
      } else {
        await APIClient.createAccount({ name, account_type, opening_balance });
        if (window.showToast) window.showToast('Account created.', 'success');
      }
      closeAccountModal();
      loadAccounts();
    } catch (err) {
      if (errBox) {
        errBox.textContent = err.message || 'Failed to save account. Please check your inputs and try again.';
        errBox.style.display = 'block';
      }
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = editingAccountId ? 'Save changes' : 'Save account';
      }
    }
  });

  // Clear errors when typing in inputs
  document.getElementById('acc-name')?.addEventListener('input', () => {
    const errBox = document.getElementById('account-form-error');
    if (errBox) errBox.style.display = 'none';
  });
  document.getElementById('acc-opening-balance')?.addEventListener('input', () => {
    const errBox = document.getElementById('account-form-error');
    if (errBox) errBox.style.display = 'none';
  });

  // Transfer Form Submit
  document.getElementById('transfer-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('transfer-form-error');
    errBox.style.display = 'none';

    const from_account_id = document.getElementById('transfer-from').value;
    const to_account_id = document.getElementById('transfer-to').value;
    const amount = parseFloat(document.getElementById('transfer-amount').value);
    const note = document.getElementById('transfer-note').value.trim() || undefined;

    if (from_account_id === to_account_id) {
      errBox.textContent = 'Source and destination accounts must be different.';
      errBox.style.display = 'block';
      return;
    }

    if (!amount || amount <= 0) {
      errBox.textContent = 'Please enter an amount greater than 0.';
      errBox.style.display = 'block';
      return;
    }

    try {
      await APIClient.createTransfer({
        from_account_id,
        to_account_id,
        amount,
        transfer_date: new Date().toISOString().split('T')[0],
        note
      });
      if (window.showToast) window.showToast('Transfer completed successfully.', 'success');
      closeTransferModal();
      loadAccounts();
    } catch (err) {
      errBox.textContent = err.message || 'Failed to complete transfer.';
      errBox.style.display = 'block';
    }
  });

  await loadAccounts();

  async function loadAccounts() {
    const summaryContainer = document.getElementById('accounts-summary-container');
    const gridContainer = document.getElementById('accounts-grid-container');
    if (!summaryContainer || !gridContainer) return;

    try {
      const [accList, summaryData] = await Promise.all([
        APIClient.getAccounts(),
        APIClient.getAccountSummary().catch(() => [])
      ]);

      accounts = accList || [];

      // Calculate totals
      const totalBalance = accounts.reduce((sum, a) => sum + (parseFloat(a.current_balance) || 0), 0);
      const totalIncome = (summaryData || []).reduce((sum, s) => sum + (parseFloat(s.income) || 0), 0);
      const totalExpense = (summaryData || []).reduce((sum, s) => sum + (parseFloat(s.expense) || 0), 0);

      // 1. Restrained Typographic Summary (Calm Vault, zero dark navy)
      summaryContainer.innerHTML = `
        <div class="accounts-summary-editorial">
          <div class="accounts-stat-block">
            <div class="accounts-stat-label">Total Balance</div>
            <div class="accounts-stat-value tabular">${formatCurrency(totalBalance, currencyCode)}</div>
            <div style="font-size:0.8rem; color:var(--text-muted); margin-top:0.25rem;">Combined balance across your accounts</div>
          </div>

          <div class="accounts-stat-block">
            <div class="accounts-stat-label">Active Accounts</div>
            <div class="accounts-stat-value">${accounts.length}</div>
            <div style="font-size:0.8rem; color:var(--text-muted); margin-top:0.25rem;">Banks, cash, and digital wallets</div>
          </div>

          <div class="accounts-stat-block">
            <div class="accounts-stat-label">Recorded Cash Flow</div>
            <div style="font-family:var(--font-serif); font-size:1.4rem; font-weight:600; color:var(--text-primary); margin-top:0.15rem;" class="tabular">
              <span style="color:var(--success);">+${formatCurrency(totalIncome, currencyCode)}</span> / 
              <span style="color:var(--text-primary);">-${formatCurrency(totalExpense, currencyCode)}</span>
            </div>
            <div style="font-size:0.8rem; color:var(--text-muted); margin-top:0.25rem;">Total inflows and outflows</div>
          </div>
        </div>
      `;

      // 2. Accounts Grid / Empty State
      if (accounts.length === 0) {
        gridContainer.innerHTML = `
          <div style="padding:3.5rem 1.5rem; text-align:center; background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:var(--radius-lg);">
            <div style="font-family:var(--font-serif); font-size:1.35rem; color:var(--text-primary); margin-bottom:0.4rem;">
              No accounts established
            </div>
            <p style="font-size:0.9rem; color:var(--text-muted); max-width:380px; margin:0 auto 1.5rem auto; line-height:1.5;">
              Create your liquid bank, cash, or wallet accounts to establish your authoritative starting balance.
            </p>
            <button type="button" class="btn-terracotta" id="empty-add-account-btn">
              <span>Create first account &rarr;</span>
            </button>
          </div>
        `;
        document.getElementById('empty-add-account-btn')?.addEventListener('click', () => {
          document.getElementById('btn-open-add-account')?.click();
        });
        return;
      }

      gridContainer.innerHTML = `
        <div class="accounts-grid">
          ${accounts.map(acc => {
            const rawType = (acc.account_type || 'BANK').toUpperCase();
            const typeLabels = {
              BANK: 'Bank Account',
              CASH: 'Cash Reserve',
              WALLET: 'Digital Wallet',
              OTHER: 'Other'
            };
            const typeLabel = typeLabels[rawType] || 'Bank Account';
            const bal = parseFloat(acc.current_balance) || 0;

            return `
              <div class="account-card-editorial">
                <div>
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:1.15rem;">
                    <div>
                      <h3 style="font-family:var(--font-serif); font-size:1.35rem; font-weight:600; color:var(--text-primary); margin:0 0 0.35rem 0;">
                        ${escapeHTML(acc.name)}
                      </h3>
                      <span class="account-type-pill">${typeLabel}</span>
                    </div>

                    <div style="display:flex; gap:0.25rem;">
                      <button type="button" class="btn-edit-account" data-id="${acc.id}" title="Edit account" aria-label="Edit account">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button type="button" class="btn-delete-account" data-id="${acc.id}" title="Delete account" aria-label="Delete account">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                      </button>
                    </div>
                  </div>

                  <div style="margin-top:1.5rem;">
                    <div style="font-size:0.75rem; font-weight:600; text-transform:uppercase; letter-spacing:0.04em; color:var(--text-muted); margin-bottom:0.25rem;">Available Balance</div>
                    <div style="font-family:var(--font-serif); font-size:2rem; font-weight:600; color:var(--text-primary);" class="tabular">
                      ${formatCurrency(bal, currencyCode)}
                    </div>
                  </div>
                </div>

                <div style="margin-top:1.75rem; padding-top:1rem; border-top:1px solid var(--border-subtle); display:flex; justify-content:space-between; align-items:center; font-size:0.82rem; color:var(--text-muted);">
                  <span>Authoritative ledger account</span>
                  <a href="#transactions?account_id=${acc.id}" style="color:var(--accent-terracotta); font-weight:600;">View transactions &rarr;</a>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      // Attach Card Action Listeners
      gridContainer.querySelectorAll('.btn-edit-account').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const acc = accounts.find(a => String(a.id) === String(id));
          if (acc) openEditAccountModal(acc);
        });
      });

      gridContainer.querySelectorAll('.btn-delete-account').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const acc = accounts.find(a => String(a.id) === String(id));
          if (acc) openDeleteAccountModal(acc);
        });
      });

    } catch (err) {
      console.error('Failed to load accounts view:', err);
      summaryContainer.innerHTML = '';
      gridContainer.innerHTML = `
        <div style="padding:2rem; background:var(--bg-surface); border:1px solid var(--border-medium); border-radius:var(--radius-lg); text-align:center;">
          <h3 style="font-family:var(--font-serif); font-size:1.2rem; color:var(--text-primary); margin-bottom:0.4rem;">Unable to load accounts</h3>
          <p style="font-size:0.88rem; color:var(--text-muted); margin-bottom:1rem;">${escapeHTML(err.message || 'Error communicating with server.')}</p>
          <button type="button" class="btn-secondary-editorial" id="acc-retry-btn">Retry</button>
        </div>
      `;
      document.getElementById('acc-retry-btn')?.addEventListener('click', loadAccounts);
    }
  }
}