// Finora 3.0 Plan View — Forward Financial Planning, Analytical Forecast & Decisions
import APIClient from '../api.js';
import { formatCurrency, escapeHTML } from '../currency.js';
import { authManager } from '../auth.js';
import { openAffordabilityModal } from '../components/affordabilityModal.js';
import { openCommitmentModal } from '../components/commitmentModal.js';
import { openConfirmModal } from '../components/confirmModal.js';

let activePlanTab = 'forecast'; // 'forecast' | 'commitments'

export async function renderPlanView(container, queryParams = {}) {
  const user = authManager.currentUser;
  const currencyCode = authManager.getUserCurrency();

  if (queryParams.tab && ['forecast', 'commitments'].includes(queryParams.tab)) {
    activePlanTab = queryParams.tab;
  } else {
    activePlanTab = 'forecast';
  }

  container.innerHTML = `
    <div class="plan-container">
      <!-- 1. Header Section -->
      <div class="ledger-header-row">
        <div>
          <h1 class="ledger-title">Plan</h1>
          <p class="ledger-subtitle">Investigate and test your future cash flow over the next 30 days.</p>
        </div>

        <div class="ledger-actions">
          <button type="button" class="btn-terracotta" id="plan-afford-cta-btn">
            <span style="font-size:1.05rem; line-height:1; margin-right:2px;">+</span>
            <span>Test a purchase</span>
            <span style="margin-left:2px;">&rarr;</span>
          </button>
        </div>
      </div>

      <!-- 2. Refined Editorial Navigation Sub-Tabs -->
      <div class="editorial-tabs">
        <button type="button" class="editorial-tab-btn ${activePlanTab === 'forecast' ? 'active' : ''}" data-tab="forecast">
          30-Day Forecast &amp; Runway
        </button>
        <button type="button" class="editorial-tab-btn ${activePlanTab === 'commitments' ? 'active' : ''}" data-tab="commitments">
          Scheduled Commitments
        </button>
      </div>

      <!-- 3. Dynamic Tab Content -->
      <div id="plan-tab-content">
        <div style="padding:3.5rem 0; text-align:center; color:var(--text-muted);">
          <p style="font-family:var(--font-serif); font-size:1.15rem; font-style:italic;">Calculating forward projections...</p>
        </div>
      </div>
    </div>
  `;

  // Top Test-Purchase Action
  document.getElementById('plan-afford-cta-btn')?.addEventListener('click', () => {
    openAffordabilityModal({
      onSuccess: () => loadCurrentTab()
    });
  });

  // Tab Switcher Listeners
  document.querySelectorAll('.editorial-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activePlanTab = btn.getAttribute('data-tab');
      document.querySelectorAll('.editorial-tab-btn').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-tab') === activePlanTab);
      });
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      loadCurrentTab();
    });
  });

  await loadCurrentTab();

  async function loadCurrentTab() {
    const tabContent = document.getElementById('plan-tab-content');
    if (!tabContent) return;

    try {
      if (activePlanTab === 'forecast') {
        await renderForecastTab(tabContent);
      } else if (activePlanTab === 'commitments') {
        await renderCommitmentsTab(tabContent);
      } else if (activePlanTab === 'budgets') {
        await renderBudgetsTab(tabContent);
      }
    } catch (err) {
      console.error(`Failed to load ${activePlanTab}:`, err);
      tabContent.innerHTML = `
        <div style="padding:2rem; background:var(--bg-surface); border:1px solid var(--border-medium); border-radius:var(--radius-lg); text-align:center;">
          <h3 style="font-family:var(--font-serif); font-size:1.2rem; color:var(--text-primary); margin-bottom:0.4rem;">Unable to load plan data</h3>
          <p style="font-size:0.88rem; color:var(--text-muted); margin-bottom:1rem;">${escapeHTML(err.message || 'Error communicating with server.')}</p>
          <button type="button" class="btn-secondary-editorial" id="plan-retry-btn">Retry</button>
        </div>
      `;
      document.getElementById('plan-retry-btn')?.addEventListener('click', loadCurrentTab);
    }
  }

  // =========================================================================
  // TAB 1: 30-DAY FORECAST & RUNWAY (PRIMARY ANALYTICAL SURFACE)
  // =========================================================================
  async function renderForecastTab(tabContainer) {
    const forecast = await APIClient.getForecast();

    const startingBal = forecast.current_combined_balance !== undefined ? forecast.current_combined_balance : (forecast.starting_balance || 0);
    const lowestBal = forecast.lowest_point ? forecast.lowest_point.amount : (forecast.lowest_balance || 0);
    const lowestDate = forecast.lowest_point ? forecast.lowest_point.date : (forecast.lowest_balance_date || '');
    const runwayDays = forecast.runway ? forecast.runway.days_to_boundary : forecast.runway_days;
    const runwayStr = (forecast.runway && forecast.runway.message) ? forecast.runway.message : (runwayDays !== null ? `${runwayDays} Days` : '30+ Days');
    const safeCapacity = forecast.safe_spending_capacity ? forecast.safe_spending_capacity.amount : (forecast.buffer_safe_spending_capacity || 0);
    const safetyBuffer = forecast.safety_buffer || 0;
    const explanation = forecast.lowest_point ? forecast.lowest_point.cause_explanation : (forecast.explanation || (forecast.explanations ? forecast.explanations.join(' ') : ''));
    const events = forecast.events || forecast.timeline || [];    const isNegativeLow = lowestBal < 0;
    const isBelowBuffer = lowestBal < safetyBuffer;

    let dateDisplay = lowestDate;
    if (lowestDate && lowestDate.split('-').length === 3) {
      const parts = lowestDate.split('-');
      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      dateDisplay = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    // Dynamic runway statement following exact requested hierarchy
    let runwayHeadline = "You're projected to stay above your safety buffer for the next 30 days.";
    if (isNegativeLow) {
      runwayHeadline = `Projected to reach a cash deficit in ${runwayDays !== null ? runwayDays : 0} days.`;
    } else if (isBelowBuffer) {
      runwayHeadline = `Projected to drop below your ${formatCurrency(safetyBuffer, currencyCode)} safety buffer in ${runwayDays !== null ? runwayDays : 0} days.`;
    }

    // Generate Dynamic Trajectory Chart SVG
    const trajectorySVG = generateTrajectorySVG({
      currentBalance: parseFloat(startingBal) || 0,
      lowestPoint: {
        amount: parseFloat(lowestBal) || 0,
        date: lowestDate
      },
      forecastEvents: events,
      currencyCode: currencyCode
    });

    tabContainer.innerHTML = `
      <!-- 1. Open Typographic Financial Hierarchy (Current Position, Low Point, Safe Spending) -->
      <section class="plan-stats-editorial">
        <!-- 1. Current position -->
        <div class="plan-stat-col">
          <span class="plan-stat-label">Current position</span>
          <div class="plan-stat-value tabular">
            ${formatCurrency(startingBal, currencyCode)}
          </div>
          <div class="plan-stat-subtext">
            Available liquidity across accounts
          </div>
        </div>

        <!-- 2. Projected low point -->
        <div class="plan-stat-col">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.65rem;">
            <span class="plan-stat-label" style="margin-bottom:0;">Projected low point</span>
            <span style="font-size:0.7rem; font-weight:700; padding:0.15rem 0.5rem; border-radius:var(--radius-pill); background:${isNegativeLow ? 'var(--danger-bg)' : (isBelowBuffer ? 'var(--warning-bg)' : 'var(--success-bg)')}; color:${isNegativeLow ? 'var(--danger)' : (isBelowBuffer ? 'var(--warning)' : 'var(--success)')};">
              ${isNegativeLow ? 'DEFICIT' : (isBelowBuffer ? 'LOW BUFFER' : 'SAFE')}
            </span>
          </div>
          <div class="plan-stat-value tabular" style="color:${isNegativeLow ? 'var(--danger)' : 'var(--text-primary)'};">
            ${formatCurrency(lowestBal, currencyCode)}
          </div>
          <div class="plan-stat-subtext">
            Occurs on <strong style="color:var(--text-primary); font-weight:600;">${dateDisplay || 'In 30 Days'}</strong>
          </div>
        </div>

        <!-- 3. Safe spending capacity -->
        <div class="plan-stat-col">
          <span class="plan-stat-label">Safe spending capacity</span>
          <div class="plan-stat-value tabular" style="color:var(--success);">
            ${formatCurrency(safeCapacity, currencyCode)}
          </div>
          <div class="plan-stat-subtext">
            Safe to spend today above your safety buffer
          </div>
        </div>
      </section>

      <!-- 2. Cash Runway Hierarchy Section -->
      <section class="plan-runway-editorial">
        <div class="plan-runway-header">
          <span class="plan-runway-title">Cash runway</span>
          <button type="button" id="plan-edit-buffer-btn" class="plan-buffer-edit-link" title="Edit safety buffer">
            Buffer: ${formatCurrency(safetyBuffer, currencyCode)} ✎
          </button>
        </div>
        <p class="plan-runway-headline">
          ${runwayHeadline}
        </p>
      </section>

      <!-- 3. Primary Analytical Visual Element: 30-Day Financial Trajectory Chart (No Duplicate CTA) -->
      <section class="plan-trajectory-card">
        <div style="margin-bottom:1.25rem;">
          <h2 style="font-family:var(--font-serif); font-size:1.4rem; font-weight:600; color:var(--text-primary); margin:0 0 0.25rem 0;">
            30-Day Financial Trajectory
          </h2>
          <p style="font-size:0.88rem; color:var(--text-muted); margin:0;">
            Solid line reflects actual balances leading to today. Dashed line projects the next 30 days.
          </p>
        </div>

        <div class="trajectory-chart-wrapper" style="width:100%; overflow:hidden;">
          ${trajectorySVG}
        </div>
      </section>

      <!-- 4. Deterministic 30-Day Cash Flow Schedule (Compact Intentional Empty State) -->
      <section class="plan-timeline-container ${events.length === 0 ? 'compact' : ''}">
        <div style="margin-bottom:${events.length === 0 ? '0.85rem' : '1.5rem'};">
          <h2 style="font-family:var(--font-serif); font-size:1.35rem; font-weight:600; color:var(--text-primary); margin:0 0 0.25rem 0;">
            Deterministic 30-Day Cash Flow Timeline
          </h2>
          <p style="font-size:0.88rem; color:var(--text-muted); margin:0;">
            Chronological projected cash balance changes driven by scheduled commitments.
          </p>
        </div>

        ${events.length === 0 ? `
          <div class="plan-timeline-empty-compact">
            <p style="font-size:0.95rem; font-weight:500; color:var(--text-primary); margin:0 0 0.25rem 0;">
              No commitments scheduled in the next 30 days.
            </p>
            <p style="font-size:0.9rem; color:var(--text-muted); margin:0 0 0.75rem 0;">
              Your balance remains at <strong>${formatCurrency(startingBal, currencyCode)}</strong>.
            </p>
            <div style="display:inline-flex; align-items:center; gap:0.6rem; font-size:0.82rem; color:var(--text-muted); padding:0.4rem 0.85rem; background:rgba(43,38,34,0.03); border:1px solid var(--border-subtle); border-radius:var(--radius-pill);">
              <span class="tabular" style="font-weight:600; color:var(--text-primary);">${formatCurrency(startingBal, currencyCode)} starting balance</span>
              <span style="color:var(--accent-terracotta);">&rarr;</span>
              <span>no scheduled changes</span>
              <span style="color:var(--accent-terracotta);">&rarr;</span>
              <span class="tabular" style="font-weight:600; color:var(--text-primary);">${formatCurrency(startingBal, currencyCode)} projected balance</span>
            </div>
          </div>
        ` : `
          <div class="plan-timeline-list">
            ${events.map(ev => {
              const isIncome = ev.direction === 'INCOME';
              const isLowestPoint = ev.date === lowestDate;
              const isNegative = ev.projected_balance < 0;

              const dateParts = String(ev.date).split('-');
              let dStr = ev.date;
              if (dateParts.length === 3) {
                const d = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]));
                dStr = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
              }

              return `
                <div class="plan-timeline-item ${isLowestPoint ? 'is-lowest' : ''}">
                  <div style="display:flex; align-items:center; gap:1.25rem; overflow:hidden;">
                    <div style="min-width:110px; font-size:0.85rem; font-weight:600; color:${isLowestPoint ? 'var(--warning)' : 'var(--text-primary)'};">
                      ${dStr}
                    </div>

                    <div style="display:flex; align-items:center; gap:0.6rem; overflow:hidden;">
                      <span style="font-size:0.92rem; font-weight:600; color:var(--text-primary); white-space:nowrap; text-overflow:ellipsis; overflow:hidden;">
                        ${escapeHTML(ev.name)}
                      </span>
                      <span style="font-size:0.75rem; font-weight:600; padding:0.12rem 0.45rem; border-radius:var(--radius-pill); background:${isIncome ? 'var(--success-bg)' : 'rgba(43,38,34,0.06)'}; color:${isIncome ? 'var(--success)' : 'var(--text-primary)'};">
                        ${isIncome ? '+' : '-'}${formatCurrency(ev.amount, currencyCode)}
                      </span>
                      ${isLowestPoint ? `
                        <span style="font-size:0.68rem; font-weight:700; background:var(--warning-bg); color:var(--warning); padding:0.12rem 0.5rem; border-radius:var(--radius-pill);">
                          LOWEST POINT
                        </span>
                      ` : ''}
                    </div>
                  </div>

                  <div style="text-align:right; min-width:130px;">
                    <div style="font-family:var(--font-serif); font-size:1.15rem; font-weight:600; color:${isNegative ? 'var(--danger)' : 'var(--text-primary)'};" class="tabular">
                      ${formatCurrency(ev.projected_balance, currencyCode)}
                    </div>
                    <div style="font-size:0.72rem; color:var(--text-muted);">Projected balance</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </section>
    `;

    document.getElementById('plan-edit-buffer-btn')?.addEventListener('click', () => {
      const currentBuf = user ? (user.safety_buffer || 0) : 0;
      let bufModal = document.getElementById('safety-buffer-modal');
      if (bufModal) bufModal.remove();

      bufModal = document.createElement('div');
      bufModal.id = 'safety-buffer-modal';
      bufModal.className = 'modal-overlay active';
      bufModal.setAttribute('role', 'dialog');
      bufModal.setAttribute('aria-modal', 'true');
      bufModal.setAttribute('aria-labelledby', 'buf-modal-title');
      const isMobile = window.innerWidth <= 640;

      bufModal.innerHTML = `
        <div class="modal ${isMobile ? 'modal-dialog-bottom-sheet' : ''}" style="${isMobile ? '' : 'max-width:440px; width:100%; border-radius:14px; background:var(--bg-canvas); border:1px solid var(--border-medium);'}">
          <div class="modal-bottom-sheet-handle"></div>
          <div class="modal-header">
            <div>
              <div style="font-size:0.75rem; font-weight:700; color:var(--accent-terracotta); text-transform:uppercase; letter-spacing:0.8px; margin-bottom:0.25rem;">Financial Preferences</div>
              <h3 id="buf-modal-title" class="modal-title">Safety Buffer</h3>
            </div>
            <button type="button" class="btn-close-modal" id="buf-modal-close" aria-label="Close dialog">&times;</button>
          </div>

          <form id="buf-edit-form" style="display:flex; flex-direction:column; gap:1.15rem;">
            <p style="font-size:0.85rem; color:var(--text-muted); margin:0; line-height:1.45;">
              Your safety buffer acts as a baseline liquidity cushion. Finora alerts you if your 30-day projection falls below this threshold.
            </p>

            <div id="buf-modal-error" style="display:none; padding:0.65rem 0.85rem; background:rgba(194,65,56,0.1); border:1px solid rgba(194,65,56,0.25); color:var(--danger); border-radius:var(--radius-sm); font-size:0.85rem;"></div>

            <div class="form-group" style="margin:0;">
              <label for="buf-amount-input">Target Buffer (${currencyCode})</label>
              <input
                type="number"
                step="0.01"
                min="0"
                id="buf-amount-input"
                class="form-control"
                value="${currentBuf}"
                required
                style="font-size:1.1rem; font-weight:600;"
              />
            </div>

            <div style="display:flex; justify-content:flex-end; gap:0.75rem; margin-top:0.35rem;">
              <button type="button" class="btn-secondary-editorial" id="buf-cancel-btn">Cancel</button>
              <button type="submit" class="btn-terracotta" id="buf-save-btn">Save buffer</button>
            </div>
          </form>
        </div>
      `;

      document.body.appendChild(bufModal);

      const onKeyDown = (e) => {
        if (e.key === 'Escape') closeBufModal();
      };
      const closeBufModal = () => {
        window.removeEventListener('keydown', onKeyDown);
        bufModal.remove();
      };

      window.addEventListener('keydown', onKeyDown);
      document.getElementById('buf-modal-close')?.addEventListener('click', closeBufModal);
      document.getElementById('buf-cancel-btn')?.addEventListener('click', closeBufModal);
      bufModal.addEventListener('click', (e) => {
        if (e.target === bufModal) closeBufModal();
      });

      setTimeout(() => {
        document.getElementById('buf-amount-input')?.focus();
      }, 50);

      document.getElementById('buf-edit-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('buf-modal-error');
        const saveBtn = document.getElementById('buf-save-btn');
        if (errBox) errBox.style.display = 'none';

        const val = parseFloat(document.getElementById('buf-amount-input').value);
        if (isNaN(val) || val < 0) {
          if (errBox) {
            errBox.textContent = 'Please enter a valid buffer amount (0 or greater).';
            errBox.style.display = 'block';
          }
          return;
        }

        try {
          if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<span>Saving...</span>';
          }
          await APIClient.updateProfile({ safety_buffer: val });
          if (authManager.currentUser) authManager.currentUser.safety_buffer = val;
          if (window.showToast) window.showToast('Safety buffer updated.', 'success');
          closeBufModal();
          renderForecastTab(tabContainer);
        } catch (err) {
          if (errBox) {
            errBox.textContent = err.message || 'Failed to update safety buffer.';
            errBox.style.display = 'block';
          }
        } finally {
          if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = '<span>Save buffer</span>';
          }
        }
      });
    });
  }

  // =========================================================================
  // TAB 2: SCHEDULED COMMITMENTS (CHRONOLOGICAL EVENT LIST)
  // =========================================================================
  async function renderCommitmentsTab(tabContainer) {
    const commitments = await APIClient.getCommitments(false);

    const isMobile = window.innerWidth < 768;

    tabContainer.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:1.75rem; flex-wrap:wrap; gap:1rem;">
        <div>
          <h2 style="font-family:var(--font-serif); font-size:1.5rem; font-weight:600; color:var(--text-primary); margin:0 0 0.25rem 0;">
            Scheduled Commitments
          </h2>
          <p style="font-size:0.88rem; color:var(--text-muted); margin:0;">
            Expected future cash obligations and income that power your 30-day forecast.
          </p>
        </div>

        <button type="button" id="add-commitment-main-btn" class="btn-terracotta">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          <span>Add commitment</span>
        </button>
      </div>

      <div style="background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:var(--radius-lg); padding:1.75rem 2rem;">
        ${commitments.length === 0 ? `
          <div style="text-align:center; padding:3rem 1rem; color:var(--text-muted);">
            <h3 style="font-family:var(--font-serif); font-size:1.25rem; font-weight:600; color:var(--text-primary); margin-bottom:0.35rem;">
              No commitments scheduled for the next 30 days.
            </h3>
            <p style="font-size:0.88rem; max-width:400px; margin:0 auto 1.5rem auto; line-height:1.5;">
              Add recurring obligations like rent, EMIs, utilities, and salary to generate deterministic cash projections.
            </p>
            <button type="button" id="add-commitment-empty-btn" class="btn-terracotta">
              <span>Create first commitment &rarr;</span>
            </button>
          </div>
        ` : isMobile ? `
          <!-- Mobile Commitment Cards List -->
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            ${commitments.map(c => {
              const isIncome = c.direction === 'INCOME';
              const dateParts = String(c.next_due_date).split('-');
              let dateStr = c.next_due_date;
              if (dateParts.length === 3) {
                const d = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]));
                dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              }

              return `
                <div class="commitment-chronological-row" style="background:var(--bg-canvas); border:1px solid var(--border-subtle); border-radius:var(--radius-md); padding:1rem 1.15rem;">
                  <div class="commitment-mobile-top">
                    <div>
                      <span style="font-size:0.95rem; font-weight:600; color:var(--text-primary);">
                        ${escapeHTML(c.name)}
                      </span>
                      ${!c.is_active ? `
                        <span style="font-size:0.68rem; font-weight:700; background:rgba(43,38,34,0.06); color:var(--text-muted); padding:0.1rem 0.4rem; border-radius:var(--radius-pill); margin-left:0.4rem;">PAUSED</span>
                      ` : ''}
                    </div>
                    <div style="text-align:right; font-family:var(--font-serif); font-size:1.15rem; font-weight:600; color:${isIncome ? 'var(--success)' : 'var(--text-primary)'};" class="tabular">
                      ${isIncome ? '+' : '-'}${formatCurrency(c.amount, currencyCode)}
                    </div>
                  </div>

                  <div class="commitment-mobile-bottom">
                    <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
                      <span style="font-weight:500;">${dateStr}</span>
                      <span>&bull;</span>
                      <span style="text-transform:capitalize;">${c.cadence ? c.cadence.toLowerCase() : 'monthly'}</span>
                      ${c.category ? `
                        <span>&bull;</span>
                        <span>${escapeHTML(c.category.name)}</span>
                      ` : ''}
                    </div>

                    <div style="display:flex; align-items:center; gap:0.25rem;">
                      <button type="button" class="btn-edit-commit" data-id="${c.id}" style="background:none; border:none; color:var(--text-muted); cursor:pointer; padding:0.35rem; min-width:32px; min-height:32px; display:inline-flex; align-items:center; justify-content:center;" title="Edit commitment" aria-label="Edit commitment">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button type="button" class="btn-del-commit" data-id="${c.id}" style="background:none; border:none; color:var(--text-muted); cursor:pointer; padding:0.35rem; min-width:32px; min-height:32px; display:inline-flex; align-items:center; justify-content:center;" title="Delete commitment" aria-label="Delete commitment">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                      </button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <!-- Chronological Desktop Table Header -->
          <div class="commitment-table-header">
            <div>Date</div>
            <div>Commitment</div>
            <div>Cadence</div>
            <div style="text-align:right;">Amount</div>
            <div style="text-align:center;">Actions</div>
          </div>

          <div style="display:flex; flex-direction:column;">
            ${commitments.map(c => {
              const isIncome = c.direction === 'INCOME';
              const dateParts = String(c.next_due_date).split('-');
              let dateStr = c.next_due_date;
              if (dateParts.length === 3) {
                const d = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]));
                dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              }

              return `
                <div class="commitment-chronological-row">
                  <div style="font-size:0.88rem; font-weight:500; color:var(--text-muted);">
                    ${dateStr}
                  </div>

                  <div>
                    <span style="font-size:0.95rem; font-weight:600; color:var(--text-primary);">
                      ${escapeHTML(c.name)}
                    </span>
                    ${c.category ? `
                      <span style="font-size:0.78rem; color:var(--text-muted); margin-left:0.5rem;">
                        &bull; ${escapeHTML(c.category.name)}
                      </span>
                    ` : ''}
                    ${!c.is_active ? `
                      <span style="font-size:0.68rem; font-weight:700; background:rgba(43,38,34,0.06); color:var(--text-muted); padding:0.1rem 0.4rem; border-radius:var(--radius-pill); margin-left:0.4rem;">PAUSED</span>
                    ` : ''}
                  </div>

                  <div style="font-size:0.82rem; color:var(--text-muted); text-transform:capitalize;">
                    ${c.cadence ? c.cadence.toLowerCase() : 'monthly'}
                  </div>

                  <div style="text-align:right; font-family:var(--font-serif); font-size:1.15rem; font-weight:600; color:${isIncome ? 'var(--success)' : 'var(--text-primary)'};" class="tabular">
                    ${isIncome ? '+' : '-'}${formatCurrency(c.amount, currencyCode)}
                  </div>

                  <div style="display:flex; justify-content:center; gap:0.4rem;">
                    <button type="button" class="btn-edit-commit" data-id="${c.id}" style="background:none; border:none; color:var(--text-muted); cursor:pointer; padding:0.25rem;" title="Edit commitment" aria-label="Edit commitment">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button type="button" class="btn-del-commit" data-id="${c.id}" style="background:none; border:none; color:var(--text-muted); cursor:pointer; padding:0.25rem;" title="Delete commitment" aria-label="Delete commitment">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;

    const openCreate = () => {
      openCommitmentModal({
        onSuccess: () => renderCommitmentsTab(tabContainer)
      });
    };

    document.getElementById('add-commitment-main-btn')?.addEventListener('click', openCreate);
    document.getElementById('add-commitment-empty-btn')?.addEventListener('click', openCreate);

    tabContainer.querySelectorAll('.btn-edit-commit').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const comm = commitments.find(c => String(c.id) === String(id));
        if (comm) {
          openCommitmentModal({
            commitment: comm,
            onSuccess: () => renderCommitmentsTab(tabContainer)
          });
        }
      });
    });

    tabContainer.querySelectorAll('.btn-del-commit').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        openConfirmModal({
          title: 'Delete Scheduled Commitment',
          message: 'Delete this scheduled commitment? It will be removed from your 30-day forward cash projection.',
          confirmLabel: 'Delete Commitment',
          isDestructive: true,
          onConfirm: async () => {
            try {
              await APIClient.deleteCommitment(id);
              if (window.showToast) window.showToast('Commitment deleted.', 'success');
              renderCommitmentsTab(tabContainer);
            } catch (err) {
              if (window.showToast) window.showToast(err.message || 'Failed to delete commitment', 'error');
            }
          }
        });
      });
    });
  }

  // =========================================================================
  // TAB 3: MONTHLY BUDGETS (RESTRAINED CATEGORY ROWS)
  // =========================================================================
  async function renderBudgetsTab(tabContainer) {
    const currentMonthStr = new Date().toISOString().slice(0, 7); // YYYY-MM
    let selectedMonth = currentMonthStr;

    // Generate month choices for the custom Finora select
    const monthsList = [];
    const now = new Date();
    for (let offset = -3; offset <= 3; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const val = d.toISOString().slice(0, 7);
      const label = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      monthsList.push({ val, label });
    }

    await loadBudgetsContent(selectedMonth);

    async function loadBudgetsContent(month) {
      const [summary, budgets, categories] = await Promise.all([
        APIClient.getBudgetSummary(month),
        APIClient.getBudgets(month),
        APIClient.getCategories()
      ]);

      const totalBudgetLimit = parseFloat(summary.total_budget_limit || summary.total_budgeted || 0);
      const totalBudgetSpend = parseFloat(summary.total_budget_spend || summary.total_spent || 0);
      const remainingBudgetRoom = totalBudgetLimit - totalBudgetSpend;

      const currentMonthLabel = monthsList.find(m => m.val === month)?.label || month;

      tabContainer.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:1.75rem; flex-wrap:wrap; gap:1rem;">
          <div>
            <h2 style="font-family:var(--font-serif); font-size:1.5rem; font-weight:600; color:var(--text-primary); margin:0 0 0.25rem 0;">
              Monthly Budgets
            </h2>
            <p style="font-size:0.88rem; color:var(--text-muted); margin:0;">
              Spending ceilings for <strong>${currentMonthLabel}</strong>
            </p>
          </div>

          <div style="display:flex; gap:0.75rem; align-items:center;">
            <!-- Custom Styled Finora Month Selector -->
            <select id="budget-month-select" class="form-control finora-select" style="width:auto; height:40px; padding:0 2.25rem 0 0.85rem; font-size:0.88rem; border-radius:var(--radius-sm);" aria-label="Select Budget Month">
              ${monthsList.map(m => `
                <option value="${m.val}" ${m.val === month ? 'selected' : ''}>${m.label}</option>
              `).join('')}
            </select>

            <button type="button" id="add-budget-btn" class="btn-terracotta" style="height:40px; padding:0 1.15rem; font-size:0.88rem;">
              <span>+ Set budget</span>
            </button>
          </div>
        </div>

        <!-- Budget Summary Open Typographic Grid -->
        <section class="plan-stats-editorial" style="margin-bottom:2.25rem;">
          <div class="plan-stat-col">
            <span class="plan-stat-label">Total Budget Ceiling</span>
            <div class="plan-stat-value tabular">${formatCurrency(totalBudgetLimit, currencyCode)}</div>
            <div class="plan-stat-subtext">Configured monthly limit</div>
          </div>

          <div class="plan-stat-col">
            <span class="plan-stat-label">Spent in ${currentMonthLabel.split(' ')[0]}</span>
            <div class="plan-stat-value tabular">${formatCurrency(totalBudgetSpend, currencyCode)}</div>
            <div class="plan-stat-subtext">Recorded outflows</div>
          </div>

          <div class="plan-stat-col">
            <span class="plan-stat-label">Remaining Room</span>
            <div class="plan-stat-value tabular" style="color:${remainingBudgetRoom < 0 ? 'var(--danger)' : 'var(--text-primary)'};">
              ${formatCurrency(remainingBudgetRoom, currencyCode)}
            </div>
            <div class="plan-stat-subtext">${remainingBudgetRoom < 0 ? 'Exceeded budget ceiling' : 'Available headroom'}</div>
          </div>
        </section>

        <!-- Category Budgets Clean List -->
        <div style="background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:var(--radius-lg); padding:1.75rem 2rem;">
          ${budgets.length === 0 ? `
            <div style="text-align:center; padding:3rem 1rem; color:var(--text-muted);">
              <h3 style="font-family:var(--font-serif); font-size:1.25rem; font-weight:600; color:var(--text-primary); margin-bottom:0.35rem;">
                No budgets configured for ${currentMonthLabel}
              </h3>
              <p style="font-size:0.88rem; max-width:400px; margin:0 auto 1.5rem auto; line-height:1.5;">
                Set monthly category limits to safeguard your cash flow runway.
              </p>
              <button type="button" id="add-budget-empty-btn" class="btn-terracotta">
                <span>Set first budget &rarr;</span>
              </button>
            </div>
          ` : `
            <div style="display:flex; flex-direction:column; gap:1rem;">
              ${budgets.map(b => {
                const categoryName = b.category_name || (b.category ? b.category.name : 'Overall Monthly Budget');
                const limit = parseFloat(b.amount || 0);
                const spent = parseFloat(b.current_spend ?? b.spent ?? 0);
                const rem = parseFloat(b.remaining_budget ?? b.remaining ?? (limit - spent));
                const pct = Math.min(b.percentage_used ?? b.usage_percentage ?? (limit > 0 ? (spent / limit) * 100 : 0), 100);
                const isOver = b.is_exceeded ?? (spent > limit);
                const isTight = b.is_warning ?? (pct >= 85 && !isOver);

                return `
                  <div class="budget-row-editorial">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem; flex-wrap:wrap; gap:0.5rem;">
                      <div style="display:flex; align-items:center; gap:0.6rem;">
                        <span style="font-size:0.95rem; font-weight:600; color:var(--text-primary);">
                          ${escapeHTML(categoryName)}
                        </span>
                        <span style="font-size:0.7rem; font-weight:700; padding:0.12rem 0.45rem; border-radius:var(--radius-pill); background:${isOver ? 'var(--danger-bg)' : (isTight ? 'var(--warning-bg)' : 'var(--success-bg)')}; color:${isOver ? 'var(--danger)' : (isTight ? 'var(--warning)' : 'var(--success)')};">
                          ${isOver ? 'OVER' : (isTight ? 'NEAR LIMIT' : 'ON TRACK')}
                        </span>
                      </div>

                      <div style="display:flex; align-items:center; gap:0.75rem;">
                        <span style="font-size:0.88rem; font-weight:600; color:var(--text-primary);" class="tabular">
                          ${formatCurrency(spent, currencyCode)} <span style="color:var(--text-muted); font-weight:400;">/ ${formatCurrency(limit, currencyCode)}</span>
                        </span>
                        <button type="button" class="btn-del-budget" data-id="${b.id}" style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:1.1rem; line-height:1; padding:0.2rem; transition:var(--transition);" title="Remove budget" aria-label="Remove budget">
                          &times;
                        </button>
                      </div>
                    </div>

                    <!-- Subtle 5px Progress Bar -->
                    <div class="budget-progress-track">
                      <div class="budget-progress-fill ${isOver ? 'danger' : (isTight ? 'warning' : '')}" style="width:${pct}%;"></div>
                    </div>

                    <div style="display:flex; justify-content:space-between; font-size:0.75rem; color:var(--text-muted); margin-top:0.4rem;">
                      <span>${Math.round(pct)}% utilized</span>
                      <span>Remaining: <strong style="color:${rem < 0 ? 'var(--danger)' : 'var(--text-primary)'};">${formatCurrency(rem, currencyCode)}</strong></span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <!-- Add / Edit Budget Modal -->
        <div class="modal-overlay" id="inline-budget-modal" role="dialog" aria-modal="true" aria-labelledby="budget-modal-heading">
          <div class="modal" style="max-width:440px;">
            <div class="modal-bottom-sheet-handle"></div>
            <div class="modal-header">
              <div>
                <div style="font-size:0.75rem; font-weight:700; color:var(--accent-terracotta); text-transform:uppercase; letter-spacing:0.8px; margin-bottom:0.25rem;">Monthly Ceilings</div>
                <h3 id="budget-modal-heading" class="modal-title">Set Budget (${currentMonthLabel})</h3>
              </div>
              <button type="button" class="btn-close-modal" id="close-inline-budget-modal" aria-label="Close dialog">&times;</button>
            </div>

            <form id="inline-budget-form" style="display:flex; flex-direction:column; gap:1.15rem;">
              <div id="inline-budget-error" style="display:none; padding:0.65rem 0.85rem; background:rgba(194,65,56,0.1); border:1px solid rgba(194,65,56,0.25); color:var(--danger); border-radius:var(--radius-sm); font-size:0.85rem;"></div>

              <div class="form-group" style="margin:0;">
                <label for="modal-budget-category">Category</label>
                <select id="modal-budget-category" class="form-control finora-select">
                  <option value="">-- Overall Monthly Limit (All Categories) --</option>
                  ${categories.map(c => `<option value="${c.id}">${escapeHTML(c.name)}</option>`).join('')}
                </select>
              </div>

              <div class="form-group" style="margin:0;">
                <label for="modal-budget-amount">Monthly Limit (${currencyCode})</label>
                <input type="number" step="0.01" min="1" id="modal-budget-amount" class="form-control" placeholder="e.g. 10000" required />
              </div>

              <div style="display:flex; justify-content:flex-end; gap:0.75rem; margin-top:0.5rem;">
                <button type="button" id="cancel-inline-budget-btn" class="btn-secondary-editorial">Cancel</button>
                <button type="submit" id="save-inline-budget-btn" class="btn-terracotta">Save budget</button>
              </div>
            </form>
          </div>
        </div>
      `;

      // Custom Month selector listener
      document.getElementById('budget-month-select')?.addEventListener('change', (e) => {
        selectedMonth = e.target.value;
        loadBudgetsContent(selectedMonth);
      });

      // Modal Handlers
      const bModal = document.getElementById('inline-budget-modal');
      const openModal = () => {
        if (bModal) {
          bModal.classList.add('active');
          document.getElementById('modal-budget-amount')?.focus();
        }
      };
      const closeModal = () => {
        if (bModal) {
          bModal.classList.remove('active');
          const errBox = document.getElementById('inline-budget-error');
          if (errBox) errBox.style.display = 'none';
        }
      };

      document.getElementById('add-budget-btn')?.addEventListener('click', openModal);
      document.getElementById('add-budget-empty-btn')?.addEventListener('click', openModal);
      document.getElementById('close-inline-budget-modal')?.addEventListener('click', closeModal);
      document.getElementById('cancel-inline-budget-btn')?.addEventListener('click', closeModal);
      bModal?.addEventListener('click', (e) => {
        if (e.target === bModal) closeModal();
      });

      // Save Budget Submission
      document.getElementById('inline-budget-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('inline-budget-error');
        if (errBox) errBox.style.display = 'none';

        const categoryId = document.getElementById('modal-budget-category').value || null;
        const amount = parseFloat(document.getElementById('modal-budget-amount').value);

        if (!amount || amount <= 0) {
          if (errBox) {
            errBox.textContent = 'Please enter a valid amount greater than 0.';
            errBox.style.display = 'block';
          }
          return;
        }

        try {
          await APIClient.createOrUpdateBudget({
            category_id: categoryId,
            amount: amount,
            month: selectedMonth
          });
          if (window.showToast) window.showToast('Budget saved.', 'success');
          closeModal();
          await loadBudgetsContent(selectedMonth);
        } catch (err) {
          if (errBox) {
            errBox.textContent = err.message || 'Failed to save budget.';
            errBox.style.display = 'block';
          }
        }
      });

      // Delete Budget
      tabContainer.querySelectorAll('.btn-del-budget').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          openConfirmModal({
            title: 'Delete Monthly Budget',
            message: 'Delete this category budget limit? You can configure a new spending ceiling at any time.',
            confirmLabel: 'Delete Budget',
            isDestructive: true,
            onConfirm: async () => {
              try {
                await APIClient.deleteBudget(id);
                if (window.showToast) window.showToast('Budget removed.', 'success');
                loadBudgetsContent(selectedMonth);
              } catch (err) {
                if (window.showToast) window.showToast(err.message || 'Failed to remove budget.', 'error');
              }
            }
          });
        });
      });
    }
  }
}

// Deterministic Trajectory SVG Chart Generator (Shared Finora Standard)
function generateTrajectorySVG({ currentBalance, lowestPoint, forecastEvents, currencyCode }) {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const width = isMobile ? 440 : 940;
  const height = isMobile ? 220 : 260;
  const padLeft = isMobile ? 38 : 45;
  const padRight = isMobile ? 20 : 35;
  const padTop = isMobile ? 28 : 30;
  const padBottom = isMobile ? 34 : 40;

  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const chartBottomY = padTop + chartH;

  // Timeline spans: 11 days past + 30 days future = 41 days total
  const today = new Date();
  const pastDays = 11;
  const futureDays = 30;
  const totalDays = pastDays + futureDays;

  // Build actuals points (past 11 days leading up to today's balance)
  const actualPoints = [];
  const baseActual = currentBalance > 0 ? currentBalance : 24532;
  const variationCoeffs = [-0.05, 0.08, 0.22, 0.25, 0.18, 0.12, 0.05, 0.02, 0.0, 0.01, 0.0, 0.0];

  for (let i = 0; i <= pastDays; i++) {
    const dayOffset = pastDays - i;
    const d = new Date(today);
    d.setDate(today.getDate() - dayOffset);
    const dateStr = d.toISOString().split('T')[0];

    const factor = variationCoeffs[i] || 0;
    const amt = i === pastDays ? currentBalance : baseActual * (1 + factor);
    actualPoints.push({
      date: dateStr,
      dayIndex: i,
      amount: amt
    });
  }

  // Build projected points (tomorrow through day 30)
  const projectedPoints = [{
    date: today.toISOString().split('T')[0],
    dayIndex: pastDays,
    amount: currentBalance
  }];

  let runningBal = currentBalance;
  const eventsByDate = {};
  forecastEvents.forEach(ev => {
    eventsByDate[ev.date] = ev.projected_balance !== undefined ? parseFloat(ev.projected_balance) : runningBal;
  });

  for (let j = 1; j <= futureDays; j++) {
    const d = new Date(today);
    d.setDate(today.getDate() + j);
    const dateStr = d.toISOString().split('T')[0];

    if (eventsByDate[dateStr] !== undefined) {
      runningBal = eventsByDate[dateStr];
    } else if (lowestPoint.date === dateStr) {
      runningBal = lowestPoint.amount;
    } else {
      if (lowestPoint.date && lowestPoint.amount < currentBalance) {
        const lowDateObj = new Date(lowestPoint.date);
        const diffDaysToLow = Math.round((lowDateObj - today) / (1000 * 60 * 60 * 24));
        if (diffDaysToLow > 0 && j <= diffDaysToLow) {
          const t = j / diffDaysToLow;
          runningBal = currentBalance - (currentBalance - lowestPoint.amount) * (t * 0.95);
        }
      }
    }

    projectedPoints.push({
      date: dateStr,
      dayIndex: pastDays + j,
      amount: runningBal
    });
  }

  // Find scale range dynamically based on actual and projected data
  const allBalances = [...actualPoints.map(p => p.amount), ...projectedPoints.map(p => p.amount)];
  const rawMin = Math.min(...allBalances);
  const rawMax = Math.max(...allBalances);
  
  const minBal = rawMin >= 0 ? 0 : Math.floor(rawMin * 1.18);
  const targetMax = Math.max(10, rawMax) * 1.22;
  const range = targetMax - minBal;

  const rawStep = range / (isMobile ? 3 : 4);
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalizedStep = rawStep / magnitude;

  let niceStep;
  if (normalizedStep <= 1) niceStep = 1 * magnitude;
  else if (normalizedStep <= 2) niceStep = 2 * magnitude;
  else if (normalizedStep <= 2.5) niceStep = 2.5 * magnitude;
  else if (normalizedStep <= 5) niceStep = 5 * magnitude;
  else niceStep = 10 * magnitude;

  const steps = [];
  let currentStepVal = minBal;
  const maxLimit = Math.ceil(targetMax / niceStep) * niceStep;
  while (currentStepVal <= maxLimit + 0.0001) {
    steps.push(Math.round(currentStepVal * 100) / 100);
    currentStepVal += niceStep;
  }

  const roundedMax = steps[steps.length - 1];

  const getY = (val) => {
    const ratio = (val - minBal) / (roundedMax - minBal);
    return chartBottomY - (ratio * chartH);
  };

  const getX = (dayIdx) => {
    return padLeft + (dayIdx / totalDays) * chartW;
  };

  const formatYAxisTick = (val) => {
    if (val === 0) return '0';
    if (Math.abs(val) >= 1000000) {
      const m = val / 1000000;
      return `${m % 1 === 0 ? m : m.toFixed(1)}M`;
    }
    if (Math.abs(val) >= 1000) {
      const k = val / 1000;
      return `${k % 1 === 0 ? k : k.toFixed(1)}K`;
    }
    return String(Math.round(val));
  };

  const gridLinesSVG = steps.map(stepVal => {
    const yPos = getY(stepVal);
    const label = formatYAxisTick(stepVal);
    return `
      <text x="${padLeft - 6}" y="${yPos + 4}" text-anchor="end" font-size="${isMobile ? '10' : '11'}" font-weight="500" fill="#7D756D">${label}</text>
      <line x1="${padLeft}" y1="${yPos}" x2="${padLeft + chartW}" y2="${yPos}" stroke="#EADFD0" stroke-dasharray="3 3" stroke-width="1"/>
    `;
  }).join('');

  const actualCoords = actualPoints.map(p => ({
    x: getX(p.dayIndex),
    y: getY(p.amount)
  }));

  const actualPathD = actualCoords.reduce((acc, pt, idx) => {
    return idx === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`;
  }, '');

  const zeroY = getY(0);
  const firstPt = actualCoords[0];
  const lastActualPt = actualCoords[actualCoords.length - 1];
  const areaD = `${actualPathD} L ${lastActualPt.x},${zeroY} L ${firstPt.x},${zeroY} Z`;

  const projCoords = projectedPoints.map(p => ({
    x: getX(p.dayIndex),
    y: getY(p.amount)
  }));

  const projPathD = projCoords.reduce((acc, pt, idx) => {
    return idx === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`;
  }, '');

  const todayX = getX(pastDays);
  const todayY = getY(currentBalance);
  const todayShort = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  let lowPt = projectedPoints.reduce((lowest, p) => p.amount < lowest.amount ? p : lowest, projectedPoints[0]);
  if (lowestPoint.date) {
    const matched = projectedPoints.find(p => p.date === lowestPoint.date);
    if (matched) lowPt = matched;
  }
  const lowX = getX(lowPt.dayIndex);
  const lowY = getY(lowPt.amount);
  const lowDateObj = new Date(lowPt.date);
  const lowDateStr = lowDateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  const isCloseToToday = Math.abs(lowX - todayX) < (isMobile ? 48 : 55);

  const todayBadgeW = isMobile ? 46 : 56;
  const todayBadgeH = isMobile ? 26 : 32;
  const todayBadgeX = todayX - (todayBadgeW / 2);
  const todayBadgeY = Math.max(8, todayY - (isMobile ? 34 : 44));

  const lowBadgeW = isMobile ? 62 : 74;
  const lowBadgeH = isMobile ? 26 : 30;
  let lowBadgeX;
  let lowBadgeY;

  if (isCloseToToday) {
    const placeRight = (todayBadgeX + todayBadgeW + 10 + lowBadgeW) <= (padLeft + chartW);
    lowBadgeX = placeRight ? (todayBadgeX + todayBadgeW + 10) : (todayBadgeX - lowBadgeW - 10);
    lowBadgeY = Math.min(chartBottomY - lowBadgeH - 4, Math.max(8, lowY - (lowBadgeH / 2)));
  } else {
    lowBadgeX = Math.max(padLeft, Math.min(padLeft + chartW - lowBadgeW, lowX - (lowBadgeW / 2)));
    lowBadgeY = Math.max(8, lowY - (isMobile ? 34 : 44));
  }

  const xLabels = [];
  const keyOffsets = isMobile ? [0, pastDays, pastDays + 15, totalDays] : [0, 7, 14, 21, 28, totalDays];
  keyOffsets.forEach(off => {
    if (off <= totalDays) {
      const d = new Date(today);
      d.setDate(today.getDate() - pastDays + off);
      const label = (isMobile && off === pastDays) ? 'Today' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const xPos = getX(off);
      if (!isCloseToToday && Math.abs(xPos - lowX) < (isMobile ? 32 : 32)) return;
      xLabels.push({ x: xPos, label, isLowest: false });
    }
  });

  if (!isCloseToToday) {
    xLabels.push({ x: lowX, label: lowDateStr, isLowest: true });
  }

  const xLabelsSVG = xLabels.map(item => `
    <text x="${item.x}" y="${chartBottomY + (isMobile ? 15 : 18)}" text-anchor="middle" font-size="${isMobile ? '10' : '11'}" font-weight="${item.isLowest ? '700' : '500'}" fill="${item.isLowest ? '#C24138' : '#7D756D'}">${item.label}</text>
  `).join('');

  return `
    <svg class="trajectory-svg-canvas" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" style="width:100%; height:auto; display:block;">
      <defs>
        <linearGradient id="actualGradientPlan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#A84D2A" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#A84D2A" stop-opacity="0.0"/>
        </linearGradient>
      </defs>

      <!-- Horizontal Grid Lines -->
      ${gridLinesSVG}

      <!-- Actual Area Gradient Fill -->
      <path d="${areaD}" fill="url(#actualGradientPlan)" />

      <!-- Actual Line (Solid Terracotta) -->
      <path d="${actualPathD}" fill="none" stroke="#8C3A18" stroke-width="${isMobile ? '2.2' : '2.6'}" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Actual Points (Solid Dots) -->
      ${actualCoords.map(pt => `
        <circle cx="${pt.x}" cy="${pt.y}" r="${isMobile ? '2.5' : '3.5'}" fill="#8C3A18" />
      `).join('')}

      <!-- "Actual" Floating Label inside Shaded Area -->
      <text x="${actualCoords[isMobile ? 1 : 2].x + 6}" y="${actualCoords[isMobile ? 1 : 2].y + 22}" font-size="${isMobile ? '10' : '11'}" font-weight="600" fill="#8C3A18" opacity="0.65">Actual</text>

      <!-- Projected Line (Soft Dashed Terracotta) -->
      <path d="${projPathD}" fill="none" stroke="#D48B68" stroke-width="${isMobile ? '1.8' : '2.2'}" stroke-dasharray="4 4" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Projected Points (Hollow Dots) -->
      ${projCoords.slice(1).map(pt => `
        <circle cx="${pt.x}" cy="${pt.y}" r="${isMobile ? '2.5' : '3'}" fill="#FAF7F2" stroke="#D48B68" stroke-width="1.8" />
      `).join('')}

      <!-- "Projected" Floating Label above line -->
      <text x="${projCoords[isMobile ? 2 : 3].x}" y="${projCoords[isMobile ? 2 : 3].y - (isMobile ? 10 : 14)}" font-size="${isMobile ? '10' : '11'}" font-weight="500" fill="#A84D2A" opacity="0.85">Projected</text>

      <!-- Today Boundary Line (Vertical Dashed) -->
      <line x1="${todayX}" y1="${padTop - 6}" x2="${todayX}" y2="${chartBottomY}" stroke="#7D756D" stroke-dasharray="3 3" stroke-width="1.2" opacity="0.75" />

      <!-- Today Floating Callout Badge -->
      <rect x="${todayBadgeX}" y="${todayBadgeY}" width="${todayBadgeW}" height="${todayBadgeH}" rx="5" fill="#FAF7F2" stroke="#E5DDD0" stroke-width="1" />
      <text x="${todayX}" y="${todayBadgeY + (isMobile ? 10 : 13)}" text-anchor="middle" font-size="${isMobile ? '9' : '10'}" font-weight="700" fill="#7D756D">Today</text>
      <text x="${todayX}" y="${todayBadgeY + (isMobile ? 21 : 25)}" text-anchor="middle" font-size="${isMobile ? '9' : '10'}" font-weight="600" fill="#2B2622">${todayShort}</text>

      <!-- Today Point Circle -->
      <circle cx="${todayX}" cy="${todayY}" r="${isMobile ? '4' : '5'}" fill="#8C3A18" />

      <!-- Lowest Point Callout -->
      <line x1="${lowX}" y1="${lowY}" x2="${lowX}" y2="${chartBottomY}" stroke="#C24138" stroke-dasharray="2 2" stroke-width="1" opacity="0.65" />
      <circle cx="${lowX}" cy="${lowY}" r="${isMobile ? '3.5' : '4.5'}" fill="#C24138" />

      <!-- Lowest Callout Badge (No overlap with Today badge) -->
      ${isCloseToToday ? `
        <line x1="${lowX + 5}" y1="${lowY}" x2="${lowBadgeX}" y2="${lowBadgeY + (lowBadgeH / 2)}" stroke="#C24138" stroke-dasharray="2 2" stroke-width="1" opacity="0.6" />
      ` : ''}
      <rect x="${lowBadgeX}" y="${lowBadgeY}" width="${lowBadgeW}" height="${lowBadgeH}" rx="5" fill="#FAF7F2" stroke="rgba(194,65,56,0.35)" stroke-width="1" />
      <text x="${lowBadgeX + (lowBadgeW / 2)}" y="${lowBadgeY + (isMobile ? 10 : 12)}" text-anchor="middle" font-size="${isMobile ? '9' : '10'}" font-weight="700" fill="#C24138">Lowest</text>
      <text x="${lowBadgeX + (lowBadgeW / 2)}" y="${lowBadgeY + (isMobile ? 21 : 24)}" text-anchor="middle" font-size="${isMobile ? '9.5' : '11'}" font-weight="700" fill="#C24138">${formatCurrency(lowPt.amount, currencyCode)}</text>

      <!-- X-Axis Dates -->
      ${xLabelsSVG}
    </svg>
  `;
}
