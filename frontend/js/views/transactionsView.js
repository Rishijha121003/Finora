// Finora 3.0 Money View — Calm Editorial Financial Ledger
import APIClient from '../api.js';
import { formatCurrency, escapeHTML } from '../currency.js';
import { authManager } from '../auth.js';
import { openTransactionModal } from '../components/transactionModal.js';
import { openConfirmModal } from '../components/confirmModal.js';

let currentPage = 1;
let currentType = '';
let currentCategories = [];
let currentAccounts = [];

export async function renderTransactionsView(container, queryParams = {}) {
  const currencyCode = authManager.getUserCurrency();
  currentPage = queryParams.page ? parseInt(queryParams.page, 10) : 1;
  currentType = queryParams.type || '';

  container.innerHTML = `
    <div class="ledger-container">
      <!-- 1. Header Section -->
      <div class="ledger-header-row">
        <div>
          <h1 class="ledger-title">Money</h1>
          <p class="ledger-subtitle">Track and manage your financial activity.</p>
        </div>

        <div class="ledger-actions">
          <button type="button" class="btn-secondary-editorial" id="btn-export-csv" title="Export Ledger as CSV">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            <span>Export CSV</span>
          </button>

          <button type="button" class="btn-terracotta" id="btn-add-tx">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            <span>Add transaction</span>
          </button>
        </div>
      </div>

      <!-- 2. Clean Unified Search & Filter Control Row -->
      <div class="ledger-controls-bar">
        <div class="ledger-search-box">
          <svg class="ledger-search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input type="text" id="ledger-search-input" class="form-control ledger-search-input" placeholder="Search transactions..." />
        </div>

        <select id="ledger-filter-type" class="form-control finora-select ledger-filter-select" aria-label="Filter by Type">
          <option value="" ${currentType === '' ? 'selected' : ''}>All types</option>
          <option value="INCOME" ${currentType === 'INCOME' ? 'selected' : ''}>Income only</option>
          <option value="EXPENSE" ${currentType === 'EXPENSE' ? 'selected' : ''}>Expenses only</option>
        </select>

        <select id="ledger-filter-category" class="form-control finora-select ledger-filter-select" aria-label="Filter by Category">
          <option value="">All categories</option>
        </select>

        <select id="ledger-filter-account" class="form-control finora-select ledger-filter-select" aria-label="Filter by Account">
          <option value="">All accounts</option>
        </select>

        <button type="button" id="ledger-clear-filters-btn" class="btn-secondary-editorial" style="height:40px; padding:0 0.85rem; font-size:0.84rem; display:none;" title="Clear search and filters">
          <span>Clear</span>
        </button>
      </div>

      <!-- 3. Dynamic Ledger Content Area -->
      <div id="ledger-content-area">
        <div style="padding:3.5rem 0; text-align:center; color:var(--text-muted);">
          <p style="font-family:var(--font-serif); font-size:1.15rem; font-style:italic;">Reading financial ledger...</p>
        </div>
      </div>

      <!-- 4. Pagination Area -->
      <div id="ledger-pagination-area" style="display:flex; justify-content:space-between; align-items:center; margin-top:1.5rem; padding-top:1rem; border-top:1px solid var(--border-subtle); font-size:0.88rem; color:var(--text-muted); flex-wrap:wrap; gap:1rem;"></div>
    </div>
  `;

  // Fetch categories and accounts for dropdowns
  try {
    const [cats, accs] = await Promise.all([
      APIClient.getCategories(),
      APIClient.getAccounts()
    ]);
    currentCategories = cats || [];
    currentAccounts = accs || [];

    const catSelect = document.getElementById('ledger-filter-category');
    if (catSelect) {
      catSelect.innerHTML = '<option value="">All categories</option>' +
        currentCategories.map(c => `<option value="${c.id}">${escapeHTML(c.name)}</option>`).join('');
    }

    const accSelect = document.getElementById('ledger-filter-account');
    if (accSelect) {
      accSelect.innerHTML = '<option value="">All accounts</option>' +
        currentAccounts.map(a => `<option value="${a.id}">${escapeHTML(a.name)}</option>`).join('');
    }
  } catch (err) {
    console.error('Failed to load filter options:', err);
  }

  // Event Listeners
  document.getElementById('btn-add-tx')?.addEventListener('click', () => {
    openTransactionModal({
      onSuccess: () => loadTransactions(currentPage)
    });
  });

  document.getElementById('btn-export-csv')?.addEventListener('click', async () => {
    try {
      const search = document.getElementById('ledger-search-input')?.value.trim();
      const accountId = document.getElementById('ledger-filter-account')?.value;
      const categoryId = document.getElementById('ledger-filter-category')?.value;
      await APIClient.exportTransactionsCsv({
        search,
        type: currentType,
        account_id: accountId,
        category_id: categoryId
      });
      if (window.showToast) window.showToast('CSV export started successfully.', 'success');
    } catch (err) {
      if (window.showToast) window.showToast(err.message || 'Failed to export CSV.', 'error');
    }
  });

  // Type filter dropdown
  document.getElementById('ledger-filter-type')?.addEventListener('change', (e) => {
    currentType = e.target.value;
    currentPage = 1;
    updateClearFiltersVisibility();
    loadTransactions(1);
  });

  // Category filter dropdown
  document.getElementById('ledger-filter-category')?.addEventListener('change', () => {
    currentPage = 1;
    updateClearFiltersVisibility();
    loadTransactions(1);
  });

  // Account filter dropdown
  document.getElementById('ledger-filter-account')?.addEventListener('change', () => {
    currentPage = 1;
    updateClearFiltersVisibility();
    loadTransactions(1);
  });

  // Debounced search
  let searchTimeout = null;
  document.getElementById('ledger-search-input')?.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      currentPage = 1;
      updateClearFiltersVisibility();
      loadTransactions(1);
    }, 280);
  });

  // Clear filters button
  document.getElementById('ledger-clear-filters-btn')?.addEventListener('click', () => {
    const searchInput = document.getElementById('ledger-search-input');
    const typeSelect = document.getElementById('ledger-filter-type');
    const catSelect = document.getElementById('ledger-filter-category');
    const accSelect = document.getElementById('ledger-filter-account');
    if (searchInput) searchInput.value = '';
    if (typeSelect) typeSelect.value = '';
    if (catSelect) catSelect.value = '';
    if (accSelect) accSelect.value = '';
    currentType = '';
    currentPage = 1;
    updateClearFiltersVisibility();
    loadTransactions(1);
  });

  function updateClearFiltersVisibility() {
    const searchVal = document.getElementById('ledger-search-input')?.value.trim();
    const typeVal = document.getElementById('ledger-filter-type')?.value;
    const catVal = document.getElementById('ledger-filter-category')?.value;
    const accVal = document.getElementById('ledger-filter-account')?.value;
    const clearBtn = document.getElementById('ledger-clear-filters-btn');
    if (clearBtn) {
      clearBtn.style.display = (searchVal || typeVal || catVal || accVal) ? 'inline-flex' : 'none';
    }
  }

  // Viewport resize listener: Re-render table vs mobile cards when crossing 768px breakpoint
  let lastIsMobile = window.innerWidth < 768;
  window.addEventListener('resize', () => {
    const isMobile = window.innerWidth < 768;
    if (isMobile !== lastIsMobile) {
      lastIsMobile = isMobile;
      loadTransactions(currentPage);
    }
  });

  await loadTransactions(currentPage);

  async function loadTransactions(page) {
    const contentEl = document.getElementById('ledger-content-area');
    const paginationEl = document.getElementById('ledger-pagination-area');
    if (!contentEl) return;

    const params = {
      page,
      limit: 15,
      search: document.getElementById('ledger-search-input')?.value.trim() || '',
      type: currentType || '',
      account_id: document.getElementById('ledger-filter-account')?.value || '',
      category_id: document.getElementById('ledger-filter-category')?.value || ''
    };

    try {
      const data = await APIClient.getTransactions(params);
      const txList = data.transactions || [];
      const total = data.pagination ? data.pagination.total : txList.length;
      const totalPages = data.pagination ? data.pagination.total_pages : 1;

      if (txList.length === 0) {
        contentEl.innerHTML = `
          <div style="padding:3.5rem 1.5rem; text-align:center; background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:var(--radius-lg);">
            <div style="font-family:var(--font-serif); font-size:1.35rem; color:var(--text-primary); margin-bottom:0.4rem;">
              No transactions yet.
            </div>
            <p style="font-size:0.9rem; color:var(--text-muted); max-width:380px; margin:0 auto 1.5rem auto; line-height:1.5;">
              ${params.search || params.type || params.account_id || params.category_id ? 'No transactions match the selected filters. Try clearing your search or filters.' : 'Your financial ledger is clear. Record your first transaction to track cash flow.'}
            </p>
            <button type="button" class="btn-terracotta" id="empty-add-tx-btn">
              <span>Add transaction &rarr;</span>
            </button>
          </div>
        `;
        document.getElementById('empty-add-tx-btn')?.addEventListener('click', () => {
          openTransactionModal({ onSuccess: () => loadTransactions(1) });
        });
        if (paginationEl) paginationEl.innerHTML = '';
        return;
      }

      const isMobile = window.innerWidth < 768;

      if (isMobile) {
        // Mobile Only: Compact readable ledger row cards (NO desktop table in DOM)
        contentEl.innerHTML = `
          <div class="ledger-mobile-list">
            ${txList.map(tx => {
              const isIncome = tx.type === 'INCOME';
              const dateObj = new Date(tx.transaction_date);
              const dateStr = !isNaN(dateObj) ? dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : tx.transaction_date;

              return `
                <div class="ledger-mobile-item" data-id="${tx.id}">
                  <div class="ledger-mobile-top">
                    <div class="ledger-mobile-title">
                      ${tx.note ? escapeHTML(tx.note) : `<span style="color:var(--text-muted); font-size:0.88rem; font-style:italic;">No description</span>`}
                    </div>
                    <div class="ledger-mobile-amount ${isIncome ? 'ledger-amount-income' : 'ledger-amount-expense'}">
                      ${isIncome ? '+' : '-'}${formatCurrency(tx.amount, currencyCode)}
                    </div>
                  </div>

                  <div class="ledger-mobile-bottom">
                    <div class="ledger-mobile-meta">
                      <span class="ledger-mobile-cat" style="color:${isIncome ? 'var(--success)' : 'var(--text-primary)'};">
                        <span class="ledger-cat-dot" style="background:${tx.category_color || 'var(--accent-terracotta)'};"></span>
                        ${escapeHTML(tx.category_name || 'General')}
                      </span>
                      <span>&bull;</span>
                      <span>${escapeHTML(tx.account_name || 'Main')}</span>
                      <span>&bull;</span>
                      <span>${dateStr}</span>
                    </div>

                    <div class="ledger-mobile-actions">
                      <button type="button" class="btn-edit-ledger-row" data-id="${tx.id}" title="Edit transaction" aria-label="Edit transaction">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button type="button" class="btn-delete-ledger-row" data-id="${tx.id}" title="Delete transaction" aria-label="Delete transaction">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                      </button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      } else {
        // Desktop Only: Clean authoritative ledger table (NO mobile cards in DOM)
        contentEl.innerHTML = `
          <div class="ledger-table-wrap">
            <table class="ledger-table">
              <thead>
                <tr>
                  <th style="width: 135px; white-space: nowrap;">Date</th>
                  <th style="min-width: 160px; max-width: 280px;">Description</th>
                  <th style="width: 235px; white-space: nowrap;">Category</th>
                  <th style="width: 130px; white-space: nowrap;">Account</th>
                  <th style="width: 90px; white-space: nowrap;">Type</th>
                  <th style="width: 130px; text-align: right; white-space: nowrap;">Amount</th>
                  <th style="width: 85px; text-align: center; white-space: nowrap;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${txList.map(tx => {
                  const isIncome = tx.type === 'INCOME';
                  const dateObj = new Date(tx.transaction_date);
                  const dateStr = !isNaN(dateObj) ? dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : tx.transaction_date;

                  return `
                    <tr>
                      <td style="color:var(--text-muted); font-size:0.88rem; white-space:nowrap;">${dateStr}</td>
                      <td style="max-width:280px; overflow:hidden; text-overflow:ellipsis;">
                        ${tx.note ? `<span style="font-weight:500; color:var(--text-primary);">${escapeHTML(tx.note)}</span>` : `<span style="color:var(--text-muted); font-size:0.86rem; font-style:italic;">No description</span>`}
                      </td>
                      <td style="white-space:nowrap;">
                        <span style="display:inline-flex; align-items:center; gap:0.45rem; white-space:nowrap;">
                          <span style="width:6px; height:6px; border-radius:50%; background:${tx.category_color || 'var(--accent-terracotta)'}; flex-shrink:0;"></span>
                          <span>${escapeHTML(tx.category_name || 'Uncategorized')}</span>
                        </span>
                      </td>
                      <td style="color:var(--text-muted); white-space:nowrap;">${escapeHTML(tx.account_name || '—')}</td>
                      <td>
                        <span style="font-size:0.75rem; font-weight:600; text-transform:uppercase; letter-spacing:0.04em; color:${isIncome ? 'var(--success)' : 'var(--text-muted)'}; white-space:nowrap;">
                          ${isIncome ? 'Income' : 'Expense'}
                        </span>
                      </td>
                      <td class="ledger-col-amount ${isIncome ? 'ledger-amount-income' : 'ledger-amount-expense'}">
                        ${isIncome ? '+' : '-'}${formatCurrency(tx.amount, currencyCode)}
                      </td>
                      <td style="text-align: center;">
                        <div class="ledger-row-actions">
                          <button type="button" class="btn-edit-ledger-row" data-id="${tx.id}" title="Edit transaction" aria-label="Edit transaction">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </button>
                          <button type="button" class="btn-delete-ledger-row" data-id="${tx.id}" title="Delete transaction" aria-label="Delete transaction">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `;
      }

      // Attach row action listeners
      contentEl.querySelectorAll('.btn-edit-ledger-row').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = parseInt(btn.getAttribute('data-id'), 10);
          const tx = txList.find(t => t.id === id);
          if (tx) {
            openTransactionModal({
              transaction: tx,
              onSuccess: () => loadTransactions(currentPage)
            });
          }
        });
      });

      contentEl.querySelectorAll('.btn-delete-ledger-row').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = parseInt(btn.getAttribute('data-id'), 10);
          openConfirmModal({
            title: 'Delete Transaction',
            message: 'Delete this transaction? Your balances and 30-day forecast will update immediately.',
            confirmLabel: 'Delete Transaction',
            isDestructive: true,
            onConfirm: async () => {
              try {
                await APIClient.deleteTransaction(id);
                if (window.showToast) window.showToast('Transaction deleted.', 'success');
                loadTransactions(currentPage);
              } catch (err) {
                if (window.showToast) window.showToast(err.message || 'Failed to delete transaction.', 'error');
              }
            }
          });
        });
      });

      // Pagination rendering
      if (paginationEl) {
        if (totalPages > 1) {
          paginationEl.innerHTML = `
            <div style="font-size:0.84rem; color:var(--text-muted);">Showing page ${page} of ${totalPages} (${total} transaction${total === 1 ? '' : 's'})</div>
            <div style="display:flex; gap:0.5rem;">
              <button type="button" class="btn-secondary-editorial" id="ledger-prev-page" ${page <= 1 ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''}>
                &larr; Previous
              </button>
              <button type="button" class="btn-secondary-editorial" id="ledger-next-page" ${page >= totalPages ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''}>
                Next &rarr;
              </button>
            </div>
          `;
          document.getElementById('ledger-prev-page')?.addEventListener('click', () => {
            if (currentPage > 1) {
              currentPage--;
              loadTransactions(currentPage);
            }
          });
          document.getElementById('ledger-next-page')?.addEventListener('click', () => {
            if (currentPage < totalPages) {
              currentPage++;
              loadTransactions(currentPage);
            }
          });
        } else {
          paginationEl.innerHTML = `<div style="font-size:0.84rem; color:var(--text-muted);">${total} transaction${total === 1 ? '' : 's'}</div>`;
        }
      }

    } catch (err) {
      console.error('Failed to load transactions:', err);
      contentEl.innerHTML = `
        <div style="padding:2rem; background:var(--bg-surface); border:1px solid var(--border-medium); border-radius:var(--radius-lg); text-align:center;">
          <h3 style="font-family:var(--font-serif); font-size:1.2rem; color:var(--text-primary); margin-bottom:0.4rem;">Unable to load ledger</h3>
          <p style="font-size:0.88rem; color:var(--text-muted); margin-bottom:1rem;">${escapeHTML(err.message || 'Error communicating with server.')}</p>
          <button type="button" class="btn-secondary-editorial" id="ledger-retry-btn">Retry</button>
        </div>
      `;
      document.getElementById('ledger-retry-btn')?.addEventListener('click', () => loadTransactions(page));
    }
  }
}
