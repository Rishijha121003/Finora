// Finora 3.0 Scheduled Commitment Modal — Warm Neutral Editorial
import APIClient from '../api.js';
import { authManager } from '../auth.js';
import { escapeHTML } from '../currency.js';

export async function openCommitmentModal({ commitment = null, onSuccess = null } = {}) {
  const currencyCode = authManager.getUserCurrency();
  let modalEl = document.getElementById('global-commitment-modal');
  if (modalEl) modalEl.remove();

  let categories = [];
  let accounts = [];

  try {
    [categories, accounts] = await Promise.all([
      APIClient.getCategories(),
      APIClient.getAccounts()
    ]);
  } catch (err) {
    console.error('Failed to load metadata for commitment modal:', err);
  }

  const isMobile = window.innerWidth <= 640;
  const isEdit = !!commitment;
  const today = new Date().toISOString().split('T')[0];

  modalEl = document.createElement('div');
  modalEl.id = 'global-commitment-modal';
  modalEl.className = 'modal-overlay active';
  modalEl.setAttribute('role', 'dialog');
  modalEl.setAttribute('aria-modal', 'true');
  modalEl.setAttribute('aria-labelledby', 'commit-modal-title');

  modalEl.innerHTML = `
    <div class="modal ${isMobile ? 'modal-dialog-bottom-sheet' : ''}" style="${isMobile ? '' : 'max-width:520px; width:100%; border-radius:14px; background:var(--bg-canvas); border:1px solid var(--border-medium);'}">
      <div class="modal-bottom-sheet-handle"></div>
      <div class="modal-header" style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:1.25rem;">
        <div>
          <div style="font-size:0.75rem; font-weight:700; color:var(--accent-terracotta); text-transform:uppercase; letter-spacing:0.8px; margin-bottom:0.25rem;">Plan & Commitments</div>
          <h3 id="commit-modal-title" class="modal-title" style="font-family:var(--font-serif); font-size:1.45rem; font-weight:600; color:var(--text-primary); margin:0;">${isEdit ? 'Edit Scheduled Commitment' : 'Add Scheduled Commitment'}</h3>
        </div>
        <button type="button" class="btn-close-modal" id="commit-close-btn" aria-label="Close dialog">&times;</button>
      </div>

      <form id="commit-form" style="display:flex; flex-direction:column; gap:1rem;">
        <div id="commit-error" style="display:none; padding:0.65rem 0.85rem; background:rgba(194,65,56,0.1); border:1px solid rgba(194,65,56,0.25); color:#C24138; border-radius:8px; font-size:0.85rem;"></div>

        <div class="form-group">
          <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Commitment Name</label>
          <input
            type="text"
            id="commit-name"
            class="form-control"
            placeholder="e.g. Apartment Rent, Monthly Salary, Gym Membership"
            value="${commitment ? escapeHTML(commitment.name) : ''}"
            required
            style="width:100%; padding:0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary);"
          />
        </div>

        <div class="modal-grid-2col">
          <div class="form-group">
            <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Direction</label>
            <select id="commit-direction" class="form-control finora-select" required style="width:100%; padding:0.65rem 2.25rem 0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary);">
              <option value="EXPENSE" ${commitment && commitment.direction === 'EXPENSE' ? 'selected' : ''}>Expense (Outflow)</option>
              <option value="INCOME" ${commitment && commitment.direction === 'INCOME' ? 'selected' : ''}>Income (Inflow)</option>
            </select>
          </div>

          <div class="form-group">
            <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Amount (${currencyCode})</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              id="commit-amount"
              class="form-control"
              placeholder="0.00"
              value="${commitment ? commitment.amount : ''}"
              required
              style="width:100%; padding:0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary); font-weight:600;"
            />
          </div>
        </div>

        <div class="modal-grid-2col">
          <div class="form-group">
            <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Cadence</label>
            <select id="commit-cadence" class="form-control finora-select" required style="width:100%; padding:0.65rem 2.25rem 0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary);">
              <option value="MONTHLY" ${!commitment || commitment.cadence === 'MONTHLY' ? 'selected' : ''}>Monthly</option>
              <option value="WEEKLY" ${commitment && commitment.cadence === 'WEEKLY' ? 'selected' : ''}>Weekly</option>
              <option value="BIWEEKLY" ${commitment && commitment.cadence === 'BIWEEKLY' ? 'selected' : ''}>Bi-weekly (Every 2 wks)</option>
              <option value="QUARTERLY" ${commitment && commitment.cadence === 'QUARTERLY' ? 'selected' : ''}>Quarterly</option>
              <option value="ANNUALLY" ${commitment && commitment.cadence === 'ANNUALLY' ? 'selected' : ''}>Annually</option>
              <option value="ONCE" ${commitment && commitment.cadence === 'ONCE' ? 'selected' : ''}>One-time</option>
            </select>
          </div>

          <div class="form-group">
            <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Next Due Date</label>
            <input
              type="date"
              id="commit-due-date"
              class="form-control"
              value="${commitment ? commitment.next_due_date : today}"
              required
              style="width:100%; padding:0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary);"
            />
          </div>
        </div>

        <div class="modal-grid-2col">
          <div class="form-group">
            <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Category (Optional)</label>
            <select id="commit-category" class="form-control finora-select" style="width:100%; padding:0.65rem 2.25rem 0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary);">
              <option value="">-- None --</option>
              ${categories.map(c => `<option value="${c.id}" ${commitment && commitment.category_id === c.id ? 'selected' : ''}>${escapeHTML(c.name)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label style="display:block; font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:0.35rem;">Target Account (Optional)</label>
            <select id="commit-account" class="form-control finora-select" style="width:100%; padding:0.65rem 2.25rem 0.65rem 0.85rem; border-radius:8px; background:var(--bg-surface); border:1px solid var(--border-subtle); color:var(--text-primary);">
              <option value="">-- Any / Combined --</option>
              ${accounts.map(a => `<option value="${a.id}" ${commitment && commitment.account_id === a.id ? 'selected' : ''}>${escapeHTML(a.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        ${isEdit ? `
          <div class="form-group" style="display:flex; align-items:center; gap:0.6rem; padding:0.25rem 0;">
            <input type="checkbox" id="commit-active" ${commitment.is_active ? 'checked' : ''} style="width:17px; height:17px; cursor:pointer;" />
            <label for="commit-active" style="font-size:0.85rem; font-weight:500; color:var(--text-primary); cursor:pointer;">Commitment is active in forecast</label>
          </div>
        ` : ''}

        <div style="display:flex; justify-content:flex-end; gap:0.75rem; margin-top:0.75rem;">
          <button type="button" class="btn-secondary-editorial" id="commit-cancel-btn">Cancel</button>
          <button type="submit" class="btn-terracotta" id="commit-submit-btn">
            ${isEdit ? 'Save Changes' : 'Create Commitment'}
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modalEl);

  const closeBtn = document.getElementById('commit-close-btn');
  const cancelBtn = document.getElementById('commit-cancel-btn');

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      closeModal();
    }
  };

  const closeModal = () => {
    window.removeEventListener('keydown', onKeyDown);
    modalEl.remove();
  };

  window.addEventListener('keydown', onKeyDown);
  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) closeModal();
  });

  // Autofocus name field
  setTimeout(() => {
    document.getElementById('commit-name')?.focus();
  }, 50);

  const form = document.getElementById('commit-form');
  const errorEl = document.getElementById('commit-error');
  const submitBtn = document.getElementById('commit-submit-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.style.display = 'none';

    const name = document.getElementById('commit-name').value.trim();
    const direction = document.getElementById('commit-direction').value;
    const amount = parseFloat(document.getElementById('commit-amount').value);
    const cadence = document.getElementById('commit-cadence').value;
    const next_due_date = document.getElementById('commit-due-date').value;
    const category_id = document.getElementById('commit-category').value || null;
    const account_id = document.getElementById('commit-account').value || null;
    const is_active = isEdit ? document.getElementById('commit-active').checked : true;

    if (!name) {
      errorEl.textContent = 'Commitment name is required.';
      errorEl.style.display = 'block';
      return;
    }

    if (!amount || amount <= 0) {
      errorEl.textContent = 'Amount must be greater than 0.';
      errorEl.style.display = 'block';
      return;
    }

    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span>Saving...</span>`;

      const payload = {
        name,
        direction,
        amount,
        cadence,
        next_due_date,
        category_id,
        account_id,
        is_active
      };

      if (isEdit) {
        await APIClient.updateCommitment(commitment.id, payload);
        if (window.showToast) window.showToast('Commitment updated successfully', 'success');
      } else {
        await APIClient.createCommitment(payload);
        if (window.showToast) window.showToast('Commitment created successfully', 'success');
      }

      closeModal();
      if (onSuccess) onSuccess();
    } catch (err) {
      errorEl.textContent = err.message || 'Failed to save commitment.';
      errorEl.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span>${isEdit ? 'Save Changes' : 'Create Commitment'}</span>`;
    }
  });
}
