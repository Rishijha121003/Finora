// Finora 3.0 — Shared Accessible Confirmation Modal
// Replaces disruptive browser confirm() with an intentional, calm editorial confirmation dialog

export function openConfirmModal({
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmText = 'Delete',
  confirmStyle = 'danger', // 'danger' | 'primary'
  cancelText = 'Cancel',
  onConfirm = null,
  onCancel = null
} = {}) {
  let existing = document.getElementById('global-confirm-modal');
  if (existing) existing.remove();

  const isMobile = window.innerWidth <= 640;
  const modalEl = document.createElement('div');
  modalEl.id = 'global-confirm-modal';
  modalEl.className = 'modal-overlay active';
  modalEl.setAttribute('role', 'dialog');
  modalEl.setAttribute('aria-modal', 'true');
  modalEl.setAttribute('aria-labelledby', 'confirm-modal-title');

  modalEl.innerHTML = `
    <div class="modal ${isMobile ? 'modal-dialog-bottom-sheet' : ''}" style="${isMobile ? '' : 'max-width:440px; width:100%; border-radius:14px; background:var(--bg-canvas); border:1px solid var(--border-medium);'}">
      <div class="modal-header" style="margin-bottom:0.75rem;">
        <div>
          <div style="font-size:0.72rem; font-weight:700; color:${confirmStyle === 'danger' ? 'var(--danger)' : 'var(--accent-terracotta)'}; text-transform:uppercase; letter-spacing:0.8px; margin-bottom:0.25rem;">
            Confirmation
          </div>
          <h3 class="modal-title" id="confirm-modal-title" style="font-family:var(--font-serif); font-size:1.35rem; font-weight:600; color:var(--text-primary); margin:0;">
            ${title}
          </h3>
        </div>
        <button type="button" class="btn-close-modal" id="confirm-close-btn" aria-label="Close dialog">&times;</button>
      </div>

      <p style="font-size:0.88rem; color:var(--text-muted); line-height:1.5; margin:0 0 1.5rem 0;" id="confirm-modal-desc">
        ${message}
      </p>

      <div style="display:flex; justify-content:flex-end; gap:0.75rem;">
        <button type="button" class="btn-secondary-editorial" id="confirm-cancel-btn">
          ${cancelText}
        </button>
        <button type="button" class="btn-terracotta" id="confirm-action-btn" style="${confirmStyle === 'danger' ? 'background:var(--danger); border-color:var(--danger);' : ''}">
          <span>${confirmText}</span>
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modalEl);

  const closeBtn = document.getElementById('confirm-close-btn');
  const cancelBtn = document.getElementById('confirm-cancel-btn');
  const actionBtn = document.getElementById('confirm-action-btn');

  const previouslyFocused = document.activeElement;

  const closeModal = () => {
    window.removeEventListener('keydown', handleKeyDown);
    modalEl.remove();
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      previouslyFocused.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      closeModal();
      if (onCancel) onCancel();
    } else if (e.key === 'Tab') {
      // Trap focus within modal
      const focusables = modalEl.querySelectorAll('button:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  window.addEventListener('keydown', handleKeyDown);

  closeBtn?.addEventListener('click', () => {
    closeModal();
    if (onCancel) onCancel();
  });

  cancelBtn?.addEventListener('click', () => {
    closeModal();
    if (onCancel) onCancel();
  });

  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) {
      closeModal();
      if (onCancel) onCancel();
    }
  });

  actionBtn?.addEventListener('click', async () => {
    if (actionBtn) {
      actionBtn.disabled = true;
      actionBtn.innerHTML = '<span>Processing...</span>';
    }
    try {
      if (onConfirm) await onConfirm();
      closeModal();
    } catch (err) {
      if (actionBtn) {
        actionBtn.disabled = false;
        actionBtn.innerHTML = `<span>${confirmText}</span>`;
      }
      const desc = document.getElementById('confirm-modal-desc');
      if (desc) {
        desc.textContent = err.message || 'Operation failed. Please try again.';
        desc.style.color = 'var(--danger)';
      }
    }
  });

  // Autofocus action or cancel button
  cancelBtn?.focus();
}
