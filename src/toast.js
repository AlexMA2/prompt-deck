// Shared Toast Notification Module

const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');
const toastIcon = document.getElementById('toast-icon');
const toastCopyBtn = document.getElementById('toast-copy-btn');
const toastCloseBtn = document.getElementById('toast-close-btn');

let toastTimeout = null;

// Initialize listeners if elements are present
if (toastCopyBtn && toastCloseBtn) {
  toastCopyBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(toastMessage.textContent);
      toastCopyBtn.innerHTML = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
      setTimeout(() => {
        toastCopyBtn.innerHTML = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
      }, 1500);
    } catch (err) {
      console.error('Failed to copy toast text:', err);
    }
  });

  toastCloseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toast.classList.remove('visible');
  });
}

/**
 * Displays a toast notification.
 * @param {string} message 
 * @param {boolean} isError 
 */
export function showToast(message, isError = false) {
  if (!toast || !toastMessage) return;
  if (toastTimeout) clearTimeout(toastTimeout);
  
  toastMessage.textContent = message;
  
  if (isError) {
    toast.classList.add('error');
    if (toastIcon) toastIcon.innerHTML = `<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>`;
    if (toastCopyBtn) toastCopyBtn.style.display = 'inline-block';
  } else {
    toast.classList.remove('error');
    if (toastIcon) toastIcon.innerHTML = `<polyline points="20 6 9 17 4 12"></polyline>`;
    if (toastCopyBtn) toastCopyBtn.style.display = 'none';
  }
  
  toast.classList.add('visible');
  
  // Auto-hide only successes. Errors must be manually closed.
  if (!isError) {
    toastTimeout = setTimeout(() => {
      toast.classList.remove('visible');
    }, 3000);
  }
}
