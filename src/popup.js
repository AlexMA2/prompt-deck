import { initLocalFolder } from './local.js';
import { initGDrive } from './gdrive.js';
import { showToast } from './toast.js';

// State Management
let currentTab = 'local';
let activePreviewText = '';

// DOM Elements
const settingsBtn = document.getElementById('settings-btn');
const tabLocal = document.getElementById('tab-local');
const tabGDrive = document.getElementById('tab-gdrive');
const localPane = document.getElementById('local-pane');
const gdrivePane = document.getElementById('gdrive-pane');

// Preview Panel DOM
const previewPanel = document.getElementById('preview-panel');
const previewFilename = document.getElementById('preview-filename');
const previewText = document.getElementById('preview-text');
const previewCopyBtn = document.getElementById('preview-copy-btn');
const previewCloseBtn = document.getElementById('preview-close-btn');

document.addEventListener('DOMContentLoaded', async () => {
  // Event listeners for tabs
  tabLocal.addEventListener('click', () => switchTab('local'));
  tabGDrive.addEventListener('click', () => switchTab('gdrive'));
  settingsBtn.addEventListener('click', openOptions);

  // Event listeners for preview fallback
  previewCloseBtn.addEventListener('click', closePreview);
  previewCopyBtn.addEventListener('click', copyPreviewText);

  // Load saved tab preference if any
  const storage = await chrome.storage.local.get(['active_tab']);
  if (storage.active_tab) {
    switchTab(storage.active_tab);
  } else {
    switchTab('local');
  }

  // Initialize modular controllers
  await initLocalFolder();
  await initGDrive();
});

/**
 * Redirects the user to the standalone extension Options page.
 */
export function openOptions() {
  chrome.runtime.openOptionsPage();
}

async function switchTab(tabName) {
  currentTab = tabName;
  await chrome.storage.local.set({ active_tab: tabName });

  if (tabName === 'local') {
    tabLocal.classList.add('active');
    tabGDrive.classList.remove('active');
    localPane.classList.add('active');
    gdrivePane.classList.remove('active');
  } else {
    tabLocal.classList.remove('active');
    tabGDrive.classList.add('active');
    localPane.classList.remove('active');
    gdrivePane.classList.add('active');
  }
}

/**
 * Attempts to copy the text to the clipboard. On failure, triggers the manual fallback preview container.
 * @param {string} text 
 * @param {string} filename 
 */
export async function copyToClipboard(text, filename) {
  activePreviewText = text;
  previewFilename.textContent = filename;
  previewText.value = text;

  try {
    // Attempt modern clipboard API write
    await navigator.clipboard.writeText(text);
    showToast(`Copied ${filename}!`);
    closePreview();
  } catch (err) {
    console.error('Clipboard API write failed, opening manual preview fallback.', err);
    showToast('Auto-copy blocked. Use the manual Copy button.', true);
    openPreview();
  }
}

function openPreview() {
  if (previewPanel) previewPanel.classList.add('visible');
}

function closePreview() {
  if (previewPanel) previewPanel.classList.remove('visible');
  if (previewText) previewText.value = '';
  activePreviewText = '';
}

async function copyPreviewText() {
  if (!previewText) return;
  try {
    await navigator.clipboard.writeText(previewText.value);
    showToast('Copied to clipboard!');
    closePreview();
  } catch (err) {
    // Final fallback using selection and execCommand
    previewText.select();
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        showToast('Copied to clipboard!');
        closePreview();
      } else {
        showToast('Failed to copy. Please select and copy manually.', true);
      }
    } catch (e) {
      showToast('Failed to copy. Please select and copy manually.', true);
    }
  }
}
