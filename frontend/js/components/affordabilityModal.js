// Finora 3.0 "Test a Purchase" Affordability Modal — Deterministic Foresight
import APIClient from '../api.js';
import { formatCurrency, escapeHTML } from '../currency.js';
import { authManager } from '../auth.js';
import { openTransactionModal } from './transactionModal.js';

export async function openAffordabilityModal({ initialAmount = '', initialDate = '', initialCategoryId = null, onSuccess = null } = {}) {
  const currencyCode = authManager.getUserCurrency();
  let modalEl = document.getElementById('affordability-modal');
  if (modalEl) modalEl.remove();

  let categories = [];
  try {
    categories = await APIClient.getCategories();
  } catch (err) {
    console.error('Failed to load categories for affordability check:', err);
  }

  const today = new Date().toISOString().split('T')[0];
  const maxDateObj = new Date();
  maxDateObj.setDate(maxDateObj.getDate() + 30);
  const maxDate = maxDateObj.toISOString().split('T')[0];

  const defaultDate = initialDate || today;
  const isMobile = window.innerWidth <= 640;

  modalEl = document.createElement('div');
  modalEl.id = 'affordability-modal';
  modalEl.className = 'modal-overlay active';
  modalEl.setAttribute('role', 'dialog');
  modalEl.setAttribute('aria-modal', 'true');
  modalEl.setAttribute('aria-labelledby', 'afford-modal-title');

  modalEl.innerHTML = `
    <div class="modal ${isMobile ? 'modal-dialog-bottom-sheet' : ''}" style="${isMobile ? '' : 'max-width:540px; width:100%; border-radius:14px; background:var(--bg-canvas); border:1px solid var(--border-medium);'}">
      <div class="modal-bottom-sheet-handle"></div>
      <div class="modal-header">
        <div>
          <div style="font-size:0.75rem; font-weight:700; color:var(--accent-terracotta); text-transform:uppercase; letter-spacing:0.8px; margin-bottom:0.25rem;">
            Decision Foresight
          </div>
          <h3 id="afford-modal-title" class="modal-title">Test a Purchase</h3>
          <p style="font-size:0.85rem; color:var(--text-muted); margin:0.25rem 0 0 0;">
            Simulate a discretionary expense against your 30-day cash projection and safety buffer.
          </p>
        </div>
        <button type="button" class="btn-close-modal" id="afford-close-btn" aria-label="Close dialog">&times;</button>
      </div>

      <form id="afford-form" style="display:flex; flex-direction:column; gap:1rem;">
        <div id="afford-error" style="display:none; padding:0.65rem 0.85rem; background:rgba(194,65,56,0.1); border:1px solid rgba(194,65,56,0.25); color:var(--danger); border-radius:var(--radius-sm); font-size:0.85rem;"></div>

        <div class="modal-grid-2col">
          <div class="form-group" style="margin:0;">
            <label for="afford-amount">Purchase Amount (${currencyCode})</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              id="afford-amount"
              class="form-control"
              placeholder="e.g. 8000"
              value="${initialAmount || ''}"
              required
              style="font-size:1.05rem; font-weight:600;"
            />
          </div>

          <div class="form-group" style="margin:0;">
            <label for="afford-date">Planned Date</label>
            <input
              type="date"
              id="afford-date"
              class="form-control"
              min="${today}"
              max="${maxDate}"
              value="${defaultDate}"
              required
            />
          </div>
        </div>

        <div class="modal-grid-2col">
          <div class="form-group" style="margin:0;">
            <label for="afford-category">Category (Optional)</label>
            <select id="afford-category" class="form-control finora-select">
              <option value="">-- None selected --</option>
              ${categories.map(c => `<option value="${c.id}" ${initialCategoryId === c.id ? 'selected' : ''}>${escapeHTML(c.name)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group" style="margin:0;">
            <label for="afford-note">Description (Optional)</label>
            <input type="text" id="afford-note" class="form-control" placeholder="e.g. Weekend getaway, New tablet" />
          </div>
        </div>

        <button type="submit" id="afford-submit-btn" class="btn-terracotta" style="padding:0.75rem; font-size:0.95rem; width:100%; margin-top:0.35rem;">
          <span>Test impact on 30-day projection &rarr;</span>
        </button>
      </form>

      <!-- Results Container (Baseline vs Hypothetical) -->
      <div id="afford-result-shell" style="display:none; margin-top:1.5rem;"></div>
    </div>
  `;

  document.body.appendChild(modalEl);

  const closeBtn = document.getElementById('afford-close-btn');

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
  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) closeModal();
  });

  // Autofocus amount input
  setTimeout(() => {
    document.getElementById('afford-amount')?.focus();
  }, 50);

  const form = document.getElementById('afford-form');
  const errorEl = document.getElementById('afford-error');
  const submitBtn = document.getElementById('afford-submit-btn');
  const resultShell = document.getElementById('afford-result-shell');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.style.display = 'none';

    const amountVal = parseFloat(document.getElementById('afford-amount').value);
    const dateVal = document.getElementById('afford-date').value;
    const categoryVal = document.getElementById('afford-category').value || null;
    const noteVal = document.getElementById('afford-note').value.trim();

    if (!amountVal || amountVal <= 0) {
      errorEl.textContent = 'Please enter an amount greater than 0.';
      errorEl.style.display = 'block';
      return;
    }

    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span>Simulating Cash Trajectory...</span>`;

      const payload = {
        amount: amountVal,
        date: dateVal,
        category_id: categoryVal
      };

      const result = await APIClient.checkAffordability(payload);
      renderResult(result, { ...payload, note: noteVal });
    } catch (err) {
      errorEl.textContent = err.message || 'Failed to analyze affordability. Please try again.';
      errorEl.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span>Re-test Impact &rarr;</span>`;
    }
  });

  function renderResult(res, req) {
    resultShell.style.display = 'block';

    const statusConfig = {
      SAFE: {
        badgeText: 'SAFE TO SPEND',
        badgeBg: 'var(--success-bg)',
        badgeColor: 'var(--success)',
        borderColor: 'rgba(61, 107, 79, 0.3)'
      },
      TIGHT: {
        badgeText: 'LOW BUFFER WARNING',
        badgeBg: 'var(--warning-bg)',
        badgeColor: 'var(--warning)',
        borderColor: 'rgba(180, 83, 9, 0.3)'
      },
      AT_RISK: {
        badgeText: 'PROJECTED DEFICIT',
        badgeBg: 'var(--danger-bg)',
        badgeColor: 'var(--danger)',
        borderColor: 'rgba(194, 65, 56, 0.3)'
      }
    };

    const cfg = statusConfig[res.status] || statusConfig.SAFE;

    const lowestBefore = res.baseline_lowest_point ? res.baseline_lowest_point.amount : (res.lowest_balance_before || 0);
    const lowestAfter = res.hypothetical_lowest_point ? res.hypothetical_lowest_point.amount : (res.lowest_balance_after || 0);
    const lowestDate = res.hypothetical_lowest_point ? res.hypothetical_lowest_point.date : (res.lowest_balance_date || '');
    const consequence = res.consequence_summary || res.explanation || '';

    let dateFormatted = lowestDate;
    if (lowestDate && lowestDate.split('-').length === 3) {
      const p = lowestDate.split('-');
      const d = new Date(parseInt(p[0]), parseInt(p[1]) - 1, parseInt(p[2]));
      dateFormatted = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    resultShell.innerHTML = `
      <div style="background:var(--bg-surface); border:1px solid ${cfg.borderColor}; border-radius:var(--radius-md); padding:1.25rem;">
        <!-- Status Badge -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
          <span style="font-size:0.75rem; font-weight:700; background:${cfg.badgeBg}; color:${cfg.badgeColor}; padding:0.25rem 0.65rem; border-radius:var(--radius-pill); letter-spacing:0.04em;">
            ${cfg.badgeText}
          </span>
          <span style="font-size:0.78rem; color:var(--text-muted);">
            Evaluation Date: ${dateFormatted || 'In 30 Days'}
          </span>
        </div>

        <!-- Baseline vs Hypothetical Comparison Grid -->
        <div style="display:grid; grid-template-columns:1fr auto 1fr; align-items:center; gap:0.75rem; background:var(--bg-canvas); border:1px solid var(--border-subtle); border-radius:var(--radius-md); padding:1rem; margin-bottom:1rem;">
          <div>
            <div style="font-size:0.72rem; font-weight:600; text-transform:uppercase; letter-spacing:0.04em; color:var(--text-muted); margin-bottom:0.2rem;">
              Current Low Point
            </div>
            <div style="font-family:var(--font-serif); font-size:1.35rem; font-weight:600; color:var(--text-primary);" class="tabular">
              ${formatCurrency(lowestBefore, currencyCode)}
            </div>
            <div style="font-size:0.72rem; color:var(--text-muted); margin-top:0.15rem;">Baseline projection</div>
          </div>

          <div style="font-size:1.25rem; color:var(--accent-terracotta); font-weight:700;">&rarr;</div>

          <div>
            <div style="font-size:0.72rem; font-weight:600; text-transform:uppercase; letter-spacing:0.04em; color:var(--text-muted); margin-bottom:0.2rem;">
              New Low Point
            </div>
            <div style="font-family:var(--font-serif); font-size:1.35rem; font-weight:600; color:${lowestAfter < 0 ? 'var(--danger)' : 'var(--text-primary)'};" class="tabular">
              ${formatCurrency(lowestAfter, currencyCode)}
            </div>
            <div style="font-size:0.72rem; color:${lowestAfter < 0 ? 'var(--danger)' : 'var(--text-muted)'}; margin-top:0.15rem;">
              After ${formatCurrency(req.amount, currencyCode)} purchase
            </div>
          </div>
        </div>

        <!-- Deterministic Consequence Explanation -->
        <p style="font-size:0.88rem; color:var(--text-primary); margin:0 0 1rem 0; line-height:1.5; font-weight:500;">
          ${escapeHTML(consequence)}
        </p>

        ${res.budget_impact ? `
          <div style="font-size:0.82rem; color:var(--text-muted); background:var(--bg-canvas); padding:0.6rem 0.85rem; border-radius:var(--radius-sm); margin-bottom:1.25rem; border:1px solid var(--border-subtle);">
            <strong>Category Note:</strong> ${escapeHTML(res.budget_impact)}
          </div>
        ` : ''}

        <!-- Actions -->
        <div style="display:flex; gap:0.75rem; justify-content:flex-end; flex-wrap:wrap;">
          <button type="button" id="afford-done-btn" class="btn-secondary-editorial">
            Done
          </button>
          <button type="button" id="afford-record-tx-btn" class="btn-terracotta">
            <span>Record as actual transaction &rarr;</span>
          </button>
        </div>
      </div>
    `;

    document.getElementById('afford-done-btn')?.addEventListener('click', closeModal);

    document.getElementById('afford-record-tx-btn')?.addEventListener('click', () => {
      closeModal();
      openTransactionModal({
        initialData: {
          amount: req.amount,
          date: req.date,
          category_id: req.category_id,
          note: req.note || `Simulated purchase`
        },
        onSuccess: () => {
          if (onSuccess) onSuccess();
        }
      });
    });
  }

  // If initialAmount passed, trigger check immediately
  if (initialAmount && parseFloat(initialAmount) > 0) {
    form.dispatchEvent(new Event('submit'));
  }
}
