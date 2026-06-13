import { getFolderHandle, clearFolderHandle } from './db.js';
      import { showToast } from './toast.js';
      import { copyToClipboard, openOptions } from './popup.js';

      // State
      let localHandle = null;
      let localFiles = [];

      // DOM Elements
      const localConfigState = document.getElementById('local-config-state');
      const localPermissionState = document.getElementById('local-permission-state');
      const localExplorerState = document.getElementById('local-explorer-state');
      const localSelectBtn = document.getElementById('local-select-btn');
      const localGrantBtn = document.getElementById('local-grant-btn');
      const localDisconnectBtn = document.getElementById('local-disconnect-btn');
      const localChangeBtnPerm = document.getElementById('local-change-btn-perm');
      const localPathIndicator = document.getElementById('local-path-indicator');
      const localSearch = document.getElementById('local-search');
      const localFileList = document.getElementById('local-file-list');
      const localPermissionFolderName = document.getElementById('local-permission-folder-name');

      // Initialize local module listeners
      if (localSelectBtn && localGrantBtn && localDisconnectBtn && localChangeBtnPerm && localSearch) {
        localSelectBtn.addEventListener('click', openOptions);
        localGrantBtn.addEventListener('click', grantLocalPermission);
        localDisconnectBtn.addEventListener('click', disconnectLocalFolder);
        localChangeBtnPerm.addEventListener('click', openOptions);
        localSearch.addEventListener('input', filterLocalFiles);
      }

      /**
       * Initializes local folder configuration and checks permissions.
       */
      export async function initLocalFolder() {
        try {
          localHandle = await getFolderHandle();
          if (!localHandle) {
            showLocalState('config');
            return;
          }

          // Check if permission is already granted
          const hasPermission = await checkLocalPermission(localHandle, false);
          if (hasPermission) {
            showLocalState('explorer');
            if (localPathIndicator) localPathIndicator.textContent = `📂 ${localHandle.name}`;
            await loadLocalFiles();
          } else {
            if (localPermissionFolderName) {
              localPermissionFolderName.textContent = `Grant permission to view files in "${localHandle.name}".`;
            }
            showLocalState('permission');
          }
        } catch (err) {
          console.error('Error initializing local folder:', err);
          showToast('Failed to load local folder configurations.', true);
          showLocalState('config');
        }
      }

      async function checkLocalPermission(handle, shouldRequest) {
        const opts = { mode: 'read' };
        if ((await handle.queryPermission(opts)) === 'granted') {
          return true;
        }
        if (shouldRequest) {
          if ((await handle.requestPermission(opts)) === 'granted') {
            return true;
          }
        }
        return false;
      }

      /**
       * Prompts the user to grant access to the folder.
       */
      export async function grantLocalPermission() {
        if (!localHandle) return;
        try {
          const granted = await checkLocalPermission(localHandle, true);
          if (granted) {
            showToast('Folder permission granted!');
            showLocalState('explorer');
            if (localPathIndicator) localPathIndicator.textContent = `📂 ${localHandle.name}`;
            await loadLocalFiles();
          } else {
            showToast('Access permission was denied.', true);
          }
        } catch (err) {
          console.error('Permission request failed in popup context:', err);
          showToast('Chrome blocked prompt in popup. Opening Settings to authorize...', true);
          setTimeout(openOptions, 1500);
        }
      }

      /**
       * Disconnects the local folder handle.
       */
      export async function disconnectLocalFolder() {
        try {
          await clearFolderHandle();
          localHandle = null;
          localFiles = [];
          if (localFileList) localFileList.innerHTML = '';
          showToast('Local folder disconnected.');
          await initLocalFolder();
        } catch (err) {
          console.error(err);
          showToast('Failed to disconnect folder.', true);
        }
      }

      async function loadLocalFiles() {
        if (!localHandle) return;
        
        if (localFileList) {
          localFileList.innerHTML = '<li class="file-item"><div class="file-info"><span class="file-name">Loading files...</span></div></li>';
        }
        localFiles = [];

        try {
          for await (const entry of localHandle.values()) {
            if (entry.kind === 'file' && entry.name.toLowerCase().endsWith('.txt')) {
              localFiles.push(entry);
            }
          }

          localFiles.sort((a, b) => a.name.localeCompare(b.name));
          renderLocalFiles(localFiles);
        } catch (err) {
          console.error('Error reading directory entries:', err);
          showToast('Failed to read files in folder. Re-grant permission.', true);
          showLocalState('permission');
        }
      }

      function renderLocalFiles(files) {
        if (!localFileList) return;
        localFileList.innerHTML = '';
        
        if (files.length === 0) {
          localFileList.innerHTML = '<li class="file-item"><div class="file-info"><span class="file-name" style="color: var(--text-muted)">No .txt files found</span></div></li>';
          return;
        }

        files.forEach(async (entry) => {
          const li = document.createElement('li');
          li.className = 'file-item';
          
          let sizeText = '...';
          try {
            const file = await entry.getFile();
            sizeText = formatBytes(file.size);
          } catch (e) {
            sizeText = '';
          }

          li.innerHTML = `
            <div class="file-info">
              <svg class="file-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10 9 9 9 8 9"></polyline>
              </svg>
              <span class="file-name" title="${entry.name}">${entry.name}</span>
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
            try {
              const file = await entry.getFile();
              const text = await file.text();
              await copyToClipboard(text, entry.name);
            } catch (err) {
              console.error('Failed to read local file content:', err);
              showToast('Error reading file content.', true);
            }
          });

          localFileList.appendChild(li);
        });
      }

      function filterLocalFiles(e) {
        const query = e.target.value.toLowerCase().trim();
        const filtered = localFiles.filter(entry => entry.name.toLowerCase().includes(query));
        renderLocalFiles(filtered);
      }

      function showLocalState(state) {
        if (localConfigState) localConfigState.style.display = state === 'config' ? 'flex' : 'none';
        if (localPermissionState) localPermissionState.style.display = state === 'permission' ? 'flex' : 'none';
        if (localExplorerState) localExplorerState.style.display = state === 'explorer' ? 'flex' : 'none';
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
