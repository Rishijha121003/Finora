// Finora 3.0 Transaction Modal — Warm Neutral Editorial
import APIClient from '../api.js';
import { authManager } from '../auth.js';
import { escapeHTML } from '../currency.js';

export async function openTransactionModal({ transaction = null, initialData = null, onSuccess = null } = {}) {
  const currencyCode = authManager.getUserCurrency();
  let modalEl = document.getElementById('global-tx-modal');
  if (modalEl) modalEl.remove();

  let categories = [];
  let accounts = [];

  try {
    [categories, accounts] = await Promise.all([
      APIClient.getCategories(),
      APIClient.getAccounts()
    ]);
  } catch (err) {
    console.error('Failed to fetch transaction modal data:', err);
  }

  const isMobile = window.innerWidth <= 640;
  const isEdit = !!transaction;
  const editingTxId = transaction ? transaction.id : null;
  const prefill = transaction || initialData;

  modalEl = document.createElement('div');
  modalEl.id = 'global-tx-modal';
  modalEl.className = 'modal-overlay active';
  modalEl.setAttribute('role', 'dialog');
  modalEl.setAttribute('aria-modal', 'true');
  modalEl.setAttribute('aria-labelledby', 'gtx-modal-title');

  modalEl.innerHTML = `
    <div class="modal ${isMobile ? 'modal-dialog-bottom-sheet' : ''}" style="${isMobile ? '' : 'max-width:520px; width:100%; border-radius:14px; background:var(--bg-canvas); border:1px solid var(--border-medium);'}">
      <div class="modal-bottom-sheet-handle"></div>
      <div class="modal-header" style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:1.25rem;">
        <div>
          <div style="font-size:0.75rem; font-weight:700; color:var(--accent-terracotta); text-transform:uppercase; letter-spacing:0.8px; margin-bottom:0.25rem;">Money & Ledger</div>
          <h3 id="gtx-modal-title" class="modal-title" style="font-family:var(--font-serif); font-size:1.45rem; font-weight:600; color:var(--text-primary); margin:0;">${isEdit ? 'Edit Transaction' : (initialData ? 'Quick Add Transaction' : 'Record Transaction')}</h3>
        </div>
        <button type="button" class="btn-close-modal" id="gtx-close-btn" aria-label="Close dialog">&times;</button>
      </div>

      <form id="gtx-form" style="display:flex; flex-direction:column; gap:1rem;">
        <div id="gtx-error" style="display:none; padding:0.65rem 0.85rem; background:rgba(194,65,56,0.1); border:1px solid rgba(194,65,56,0.25); color:#C24138; border-radius:8px; font-size:0.85rem;"></div>

        <div class="modal-grid-2col">
          <div class="form-group">
            <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Type</label>
            <select id="gtx-type" class="form-control finora-select" required style="width:100%; padding:0.65rem 2.25rem 0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary);">
              <option value="EXPENSE">Expense (Outflow)</option>
              <option value="INCOME">Income (Inflow)</option>
            </select>
          </div>

          <div class="form-group">
            <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Amount (${currencyCode})</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              id="gtx-amount"
              class="form-control"
              placeholder="0.00"
              value="${prefill ? prefill.amount : ''}"
              required
              style="width:100%; padding:0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary); font-weight:600;"
            />
          </div>
        </div>

        <div class="modal-grid-2col">
          <div class="form-group">
            <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Account</label>
            <select id="gtx-account" class="form-control finora-select" required style="width:100%; padding:0.65rem 2.25rem 0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary);">
              ${accounts.map(acc => `<option value="${acc.id}" ${prefill && prefill.account_id === acc.id ? 'selected' : ''}>${escapeHTML(acc.name)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Category</label>
            <select id="gtx-category" class="form-control finora-select" required style="width:100%; padding:0.65rem 2.25rem 0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary);"></select>
          </div>
        </div>

        <div class="modal-grid-2col">
          <div class="form-group">
            <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Date</label>
            <input
              type="date"
              id="gtx-date"
              class="form-control"
              value="${transaction ? transaction.transaction_date : (prefill && prefill.date ? prefill.date : new Date().toISOString().split('T')[0])}"
              required
              style="width:100%; padding:0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary);"
            />
          </div>

          <div class="form-group">
            <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Payment Method</label>
            <select id="gtx-payment" class="form-control finora-select" required style="width:100%; padding:0.65rem 2.25rem 0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary);">
              <option value="UPI">UPI</option>
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Note / Description (Optional)</label>
          <input
            type="text"
            id="gtx-note"
            class="form-control"
            placeholder="e.g. Dinner with friends, Salary credit"
            value="${prefill ? escapeHTML(prefill.note || prefill.name || '') : ''}"
            style="width:100%; padding:0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary);"
          />
        </div>

        <div style="display:flex; justify-content:flex-end; gap:0.75rem; margin-top:0.75rem;">
          <button type="button" class="btn-secondary-editorial" id="gtx-cancel-btn">Cancel</button>
          <button type="submit" class="btn-terracotta" id="gtx-submit-btn">
            ${isEdit ? 'Save Changes' : 'Record Transaction'}
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modalEl);

  const typeSelect = document.getElementById('gtx-type');
  const catSelect = document.getElementById('gtx-category');
  const paymentSelect = document.getElementById('gtx-payment');

  if (prefill) {
    typeSelect.value = prefill.type || 'EXPENSE';
    paymentSelect.value = prefill.payment_method || 'UPI';
  } else {
    typeSelect.value = 'EXPENSE';
    paymentSelect.value = 'UPI';
  }

  const updateCategoryOptions = (selectedType) => {
    const filtered = categories.filter(c => c.type === selectedType);
    catSelect.innerHTML = filtered.map(c => `<option value="${c.id}">${escapeHTML(c.name)}</option>`).join('');
    if (prefill && prefill.category_id) {
      catSelect.value = prefill.category_id;
    }
  };

  updateCategoryOptions(typeSelect.value);

  typeSelect.addEventListener('change', (e) => {
    updateCategoryOptions(e.target.value);
  });

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      closeFn();
    }
  };

  const closeFn = () => {
    window.removeEventListener('keydown', onKeyDown);
    modalEl.remove();
  };

  window.addEventListener('keydown', onKeyDown);
  modalEl.onclick = (e) => { if (e.target === modalEl) closeFn(); };
  document.getElementById('gtx-close-btn').onclick = closeFn;
  document.getElementById('gtx-cancel-btn').onclick = closeFn;

  // Autofocus amount
  setTimeout(() => {
    document.getElementById('gtx-amount')?.focus();
  }, 50);

  const form = document.getElementById('gtx-form');
  const submitBtn = document.getElementById('gtx-submit-btn');

  form.onsubmit = async (e) => {
    e.preventDefault();
    const errorDiv = document.getElementById('gtx-error');
    errorDiv.style.display = 'none';

    const payload = {
      type: document.getElementById('gtx-type').value,
      amount: parseFloat(document.getElementById('gtx-amount').value),
      category_id: document.getElementById('gtx-category').value,
      account_id: document.getElementById('gtx-account').value,
      transaction_date: document.getElementById('gtx-date').value,
      payment_method: document.getElementById('gtx-payment').value,
      note: document.getElementById('gtx-note').value.trim()
    };

    if (!payload.amount || payload.amount <= 0) {
      errorDiv.textContent = 'Please enter a valid amount greater than 0.';
      errorDiv.style.display = 'block';
      return;
    }

    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span>Saving...</span>`;

      if (editingTxId) {
        await APIClient.updateTransaction(editingTxId, payload);
        if (window.showToast) window.showToast('Transaction updated successfully', 'success');
      } else {
        await APIClient.createTransaction(payload);
        if (window.showToast) window.showToast('Transaction recorded successfully', 'success');
      }
      closeFn();
      if (onSuccess) await onSuccess();
    } catch (err) {
      errorDiv.textContent = err.message || 'Failed to save transaction.';
      errorDiv.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span>${isEdit ? 'Save Changes' : 'Record Transaction'}</span>`;
    }
  };
}
