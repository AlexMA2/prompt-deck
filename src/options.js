// Options Page JavaScript
import { getFolderHandle, saveFolderHandle, clearFolderHandle } from './db.js';
import { showToast } from './toast.js';

document.addEventListener('DOMContentLoaded', async () => {
  // Local Folder Elements
  const localSelectBtn = document.getElementById('local-select-btn');
  const localDisconnectBtn = document.getElementById('local-disconnect-btn');
  const localStatusDot = document.getElementById('local-status-dot');
  const localStatusText = document.getElementById('local-status-text');
  const localGrantContainer = document.getElementById('local-grant-container');
  const localGrantBtn = document.getElementById('local-grant-btn');

  // Google Drive Elements
  const clientIdInput = document.getElementById('client-id-input');
  const saveBtn = document.getElementById('save-btn');
  const redirectUrlInput = document.getElementById('redirect-url-input');
  const copyRedirectBtn = document.getElementById('copy-redirect-btn');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');

  // Initialize Redirect URI
  const redirectUri = chrome.identity.getRedirectURL();
  redirectUrlInput.value = redirectUri;

  // Initialize Views
  await updateLocalFolderStatus();
  await loadGoogleSettings();

  // Event Listeners
  localSelectBtn.addEventListener('click', selectLocalFolder);
  localDisconnectBtn.addEventListener('click', disconnectLocalFolder);
  localGrantBtn.addEventListener('click', grantLocalFolderPermission);

  saveBtn.addEventListener('click', saveGoogleSettings);
  copyRedirectBtn.addEventListener('click', copyRedirectUrl);

  // ==========================================
  // LOCAL FOLDER LOGIC
  // ==========================================

  async function updateLocalFolderStatus() {
    try {
      const handle = await getFolderHandle();
      if (handle) {
        localDisconnectBtn.style.display = 'inline-flex';
        // Verify current permission state
        const opts = { mode: 'read' };
        const hasPermission = (await handle.queryPermission(opts)) === 'granted';
        
        if (hasPermission) {
          localStatusDot.className = 'status-indicator success';
          localStatusText.textContent = `Linked folder: "${handle.name}" (Access Active)`;
          localGrantContainer.style.display = 'none';
        } else {
          localStatusDot.className = 'status-indicator error';
          localStatusText.textContent = `Linked folder: "${handle.name}" (Permission Required)`;
          localGrantContainer.style.display = 'inline-flex';
        }
      } else {
        localDisconnectBtn.style.display = 'none';
        localStatusDot.className = 'status-indicator';
        localStatusText.textContent = 'No folder selected.';
        localGrantContainer.style.display = 'none';
      }
    } catch (err) {
      console.error(err);
      localStatusText.textContent = 'Error checking folder status.';
    }
  }

  async function selectLocalFolder() {
    if (typeof window.showDirectoryPicker !== 'function') {
      let isBrave = false;
      try {
        if (navigator.brave && typeof navigator.brave.isBrave === 'function') {
          isBrave = await navigator.brave.isBrave();
        }
      } catch (e) {
        console.error(e);
      }

      if (isBrave) {
        showToast("Error: File System Access API is disabled in Brave. To enable: Go to brave://flags, search for 'File System Access API', set it to 'Enabled' and relaunch. Or use Google Drive instead.", true);
      } else {
        showToast("Error: File System Access API is not supported or is disabled in your browser. Check your browser flags or use Google Drive instead.", true);
      }
      return;
    }
    
    try {
      const handle = await window.showDirectoryPicker();
      await saveFolderHandle(handle);
      showToast(`Folder "${handle.name}" linked successfully!`);
      await updateLocalFolderStatus();
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error(err);
        showToast(`Error selecting folder: ${err.message || err.toString()}`, true);
      }
    }
  }

  async function disconnectLocalFolder() {
    try {
      await clearFolderHandle();
      showToast('Local folder disconnected.');
      await updateLocalFolderStatus();
    } catch (err) {
      console.error(err);
      showToast('Error disconnecting folder.', true);
    }
  }

  async function grantLocalFolderPermission() {
    const handle = await getFolderHandle();
    if (!handle) return;
    try {
      const opts = { mode: 'read' };
      const result = await handle.requestPermission(opts);
      if (result === 'granted') {
        showToast('Folder permission granted!');
      } else {
        showToast('Permission was denied.', true);
      }
      await updateLocalFolderStatus();
    } catch (err) {
      console.error(err);
      showToast('Failed to request permission.', true);
    }
  }

  // ==========================================
  // GOOGLE DRIVE LOGIC
  // ==========================================

  async function loadGoogleSettings() {
    const settings = await chrome.storage.local.get(['gdrive_client_id']);
    if (settings.gdrive_client_id) {
      clientIdInput.value = settings.gdrive_client_id;
      updateGoogleStatus(true);
    } else {
      updateGoogleStatus(false);
    }
  }

  async function saveGoogleSettings() {
    const clientId = clientIdInput.value.trim();
    if (clientId) {
      await chrome.storage.local.set({ gdrive_client_id: clientId });
      updateGoogleStatus(true);
      showToast('Settings saved successfully!');
    } else {
      await chrome.storage.local.remove(['gdrive_client_id', 'gdrive_access_token', 'gdrive_token_expires']);
      updateGoogleStatus(false);
      showToast('Settings cleared.', true);
    }
  }

  async function copyRedirectUrl() {
    try {
      await navigator.clipboard.writeText(redirectUri);
      showToast('Redirect URL copied!');
    } catch (err) {
      // Fallback
      redirectUrlInput.select();
      document.execCommand('copy');
      showToast('Redirect URL copied!');
    }
  }

  function updateGoogleStatus(isConfigured) {
    if (isConfigured) {
      statusDot.className = 'status-indicator success';
      statusText.textContent = 'Client ID is configured.';
    } else {
      statusDot.className = 'status-indicator error';
      statusText.textContent = 'Client ID is not configured.';
    }
  }
});
