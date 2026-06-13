import { showToast } from './toast.js';
import { copyToClipboard, openOptions } from './popup.js';

// State
let gdriveFiles = [];

// DOM Elements
const gdriveConfigState = document.getElementById('gdrive-config-state');
const gdriveAuthState = document.getElementById('gdrive-auth-state');
const gdriveExplorerState = document.getElementById('gdrive-explorer-state');
const gdriveSetupBtn = document.getElementById('gdrive-setup-btn');
const gdriveLoginBtn = document.getElementById('gdrive-login-btn');
const gdriveLogoutBtn = document.getElementById('gdrive-logout-btn');
const gdriveUserIndicator = document.getElementById('gdrive-user-indicator');
const gdriveSearch = document.getElementById('gdrive-search');
const gdriveFileList = document.getElementById('gdrive-file-list');

// Initialize event listeners
if (gdriveSetupBtn && gdriveLoginBtn && gdriveLogoutBtn && gdriveSearch) {
  gdriveSetupBtn.addEventListener('click', openOptions);
  gdriveLoginBtn.addEventListener('click', loginGDrive);
  gdriveLogoutBtn.addEventListener('click', logoutGDrive);
  gdriveSearch.addEventListener('input', filterGDriveFiles);
}

/**
 * Initializes Google Drive state by checking Client ID configurations and cached tokens.
 */
export async function initGDrive() {
  const settings = await chrome.storage.local.get(['gdrive_client_id', 'gdrive_access_token', 'gdrive_token_expires']);
  
  if (!settings.gdrive_client_id) {
    showGDriveState('config');
    return;
  }

  // Check if token is valid
  if (settings.gdrive_access_token && settings.gdrive_token_expires && Date.now() < settings.gdrive_token_expires) {
    showGDriveState('explorer');
    await loadGDriveFiles(settings.gdrive_access_token);
  } else {
    showGDriveState('auth');
  }
}

/**
 * Initiates the Google OAuth2.0 flow inside the extension popup context.
 */
export async function loginGDrive() {
  const settings = await chrome.storage.local.get(['gdrive_client_id']);
  if (!settings.gdrive_client_id) {
    showToast('Client ID is missing. Configure it in settings.', true);
    return;
  }

  const clientId = settings.gdrive_client_id;
  const redirectUri = chrome.identity.getRedirectURL();
  const scope = 'https://www.googleapis.com/auth/drive.readonly';
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&response_type=token&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scope)}`;

  showToast('Connecting to Google Drive...');

  chrome.identity.launchWebAuthFlow({
    url: authUrl,
    interactive: true
  }, async (responseUrl) => {
    if (chrome.runtime.lastError || !responseUrl) {
      console.error(chrome.runtime.lastError);
      showToast('Authentication failed or was cancelled.', true);
      return;
    }

    try {
      const hash = new URL(responseUrl).hash;
      const params = new URLSearchParams(hash.substring(1));
      const token = params.get('access_token');
      const expiresIn = params.get('expires_in');
      
      if (!token) {
        showToast('OAuth flow succeeded but no token was returned.', true);
        return;
      }

      const expiresAt = Date.now() + (parseInt(expiresIn, 10) * 1000);

      await chrome.storage.local.set({
        gdrive_access_token: token,
        gdrive_token_expires: expiresAt
      });

      showToast('Connected to Google Drive!');
      showGDriveState('explorer');
      await loadGDriveFiles(token);
    } catch (err) {
      console.error('Error parsing token:', err);
      showToast('Failed to parse connection token.', true);
    }
  });
}

/**
 * Clears saved Google Drive connection tokens.
 */
export async function logoutGDrive() {
  await chrome.storage.local.remove(['gdrive_access_token', 'gdrive_token_expires']);
  if (gdriveFileList) gdriveFileList.innerHTML = '';
  gdriveFiles = [];
  showToast('Signed out of Google Drive.');
  showGDriveState('auth');
}

async function loadGDriveFiles(token) {
  if (!gdriveFileList) return;
  
  gdriveFileList.innerHTML = '<li class="file-item"><div class="file-info"><span class="file-name">Fetching files from Drive...</span></div></li>';
  gdriveFiles = [];

  const query = encodeURIComponent("(mimeType = 'text/plain' or name contains '.txt') and trashed = false");
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,size,mimeType)&orderBy=name`;

  try {
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (response.status === 401) {
      await logoutGDrive();
      showToast('Session expired. Please sign in again.', true);
      return;
    }

    if (!response.ok) {
      throw new Error(`Drive API responded with ${response.status}`);
    }

    const data = await response.json();
    gdriveFiles = data.files || [];
    renderGDriveFiles(gdriveFiles, token);
  } catch (err) {
    console.error('Error fetching files from Google Drive:', err);
    showToast('Failed to fetch files from Google Drive.', true);
    gdriveFileList.innerHTML = '<li class="file-item"><div class="file-info"><span class="file-name" style="color: var(--accent-color)">Failed to load files.</span></div></li>';
  }
}

function renderGDriveFiles(files, token) {
  if (!gdriveFileList) return;
  gdriveFileList.innerHTML = '';

  if (files.length === 0) {
    gdriveFileList.innerHTML = '<li class="file-item"><div class="file-info"><span class="file-name" style="color: var(--text-muted)">No text files found in Drive</span></div></li>';
    return;
  }

  files.forEach(file => {
    const li = document.createElement('li');
    li.className = 'file-item';
    
    const sizeText = file.size ? formatBytes(file.size) : '';

    li.innerHTML = `
      <div class="file-info">
        <svg class="file-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #10b981;">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
          <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
          <line x1="12" y1="22.08" x2="12" y2="12"></line>
        </svg>
        <span class="file-name" title="${file.name}">${file.name}</span>
      </div>
      <div class="flex-row">
        <span class="file-size">${sizeText}</span>
        <svg class="copy-indicator" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
      </div>
    `;

    li.addEventListener('click', async () => {
      showToast('Downloading file...');
      try {
        const fileContent = await downloadGDriveFile(file.id, token);
        await copyToClipboard(fileContent, file.name);
      } catch (err) {
        console.error('Failed to download Google Drive file:', err);
        showToast('Failed to download file content.', true);
      }
    });

    gdriveFileList.appendChild(li);
  });
}

async function downloadGDriveFile(fileId, token) {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!response.ok) {
    throw new Error(`Drive file download returned status ${response.status}`);
  }

  return await response.text();
}

function filterGDriveFiles(e) {
  const query = e.target.value.toLowerCase().trim();
  const filtered = gdriveFiles.filter(file => file.name.toLowerCase().includes(query));
  
  chrome.storage.local.get(['gdrive_access_token'], (settings) => {
    renderGDriveFiles(filtered, settings.gdrive_access_token);
  });
}

function showGDriveState(state) {
  if (gdriveConfigState) gdriveConfigState.style.display = state === 'config' ? 'flex' : 'none';
  if (gdriveAuthState) gdriveAuthState.style.display = state === 'auth' ? 'flex' : 'none';
  if (gdriveExplorerState) gdriveExplorerState.style.display = state === 'explorer' ? 'flex' : 'none';
}

function formatBytes(bytes) {
  if (bytes === undefined || bytes === null || bytes === '') return '';
  const b = parseInt(bytes, 10);
  if (isNaN(b) || b === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return parseFloat((b / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}
