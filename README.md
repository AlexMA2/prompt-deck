# PromptDeck: LLM Context Copier Chrome Extension

PromptDeck is a lightweight, premium, and zero-dependency Chrome Extension (built in Manifest V3) designed to help you quickly search, select, and copy `.txt` file contents directly to your clipboard. It is built specifically to package context files, prompt templates, and codebase snippets to send to LLM chats (like ChatGPT, Claude, or Gemini) so you never have to repeat yourself.

It offers two storage sources:

1. **Local Folder**: Instantly access and list files from any folder on your computer using the native browser **File System Access API**.
2. **Google Drive**: Query and list files from your cloud Google Drive storage using the **Google Drive API** and secure OAuth2.0 authentication.

---

## Key Features

* **Tabs Switcher**: Clean, interactive UI tab interface to switch between Local Folder and Google Drive files.
* **Search Filters**: Instant desktop-like search bar to filter `.txt` files in real-time.
* **Copy Toast Feedbacks**: High-contrast, floating glassmorphic success and warning toast notifications.
* **Fallback Copy Panel**: In case Chrome blocks automatic background clipboard writes, a collapsible text-preview pane with a manual Copy button opens immediately.
* **Private & Secure**: Stored local handles reside inside Chrome's IndexedDB, and credentials remain inside local Chrome storage.

---

## Installation Guide (Unpacked Developer Mode)

To install and run this extension locally:

1. Clone or download this repository to a folder on your computer (e.g., `D:\chrome-extensions\llm_skills`).
2. Open Google Chrome and navigate to `chrome://extensions`.
3. In the top-right corner of the Extensions page, turn on the **Developer mode** toggle.
4. In the top-left corner, click **Load unpacked**.
5. Select the `prompt-deck` root directory where `manifest.json` is located.
6. The **PromptDeck: LLM Context Copier** extension will appear in your list. Pin it to your Chrome toolbar for easy access!

---

## Configuration & Usage

### 1. Local Folder Configuration (Zero Configuration Setup)

No internet, accounts, or configurations are required!

* Click the **PromptDeck** icon in your toolbar.
* Select the **Local Folder** tab.
* Click **Configure in Settings**. This opens the Settings page in a standard browser tab.
* Under **Local Folder Configuration**, click **Select Local Folder** and choose any directory containing `.txt` files.
* *How it works*: The extension stores a secure `FileSystemDirectoryHandle` in `IndexedDB`.
* *Security Prompt*: When Chrome is restarted or idle for a while, opening the popup will display a request for permission. Click **Grant Access** to authorize it, or click **Open Settings** if Chrome blocks popups. Once authorized, the file listing is restored immediately!
* Click any `.txt` file in the list. The contents will be read and copied to the clipboard automatically, ready to paste into your LLM prompt!

---

### 2. Google Drive Configuration (OAuth 2.0 Client ID)

To access your Google Drive, you need to configure a free Google OAuth Client ID:

1. Click the **Settings** gear icon in the top-right of the PromptDeck popup. This opens the Settings page.
2. Locate your unique **OAuth Redirect URI** shown on the page (e.g., `https://<extension-id>.chromiumapp.org/`) and copy it.
3. Go to the [Google Cloud Console](https://console.cloud.google.com/).
4. Create a new project (e.g. `PromptDeck-Extension`).
5. Navigate to **APIs & Services** > **OAuth consent screen**:
    * Select **User Type**: **External** and click Create.
    * Enter an **App name** (e.g., `PromptDeck`) and support email.
    * Add your developer email under contact information.
    * Under **Scopes**, click Add Scopes and find `.../auth/drive.readonly` (Read-only access to files).
    * In the **Test Users** section, add your Google account email address.
6. Navigate to **APIs & Services** > **Credentials**:
    * Click **+ Create Credentials** and select **OAuth client ID**.
    * Select **Application type**: **Web application**.
    * Under **Authorized redirect URIs**, click **ADD URI** and paste the **OAuth Redirect URI** you copied in Step 2.
    * Click **Create**.
7. Copy the generated **Client ID**, return to the PromptDeck Settings page, paste it into the **Google OAuth Client ID** input, and click **Save**.
8. Open the PromptDeck popup, switch to the **Google Drive** tab, click **Sign in with Google**, log in, and authorize reading files.
9. Now, all `.txt` files on your Google Drive will be listed and copyable!

---

## File Structure

```text
llm_skills/
├── manifest.json       # Chrome Extension configuration (V3)
├── popup.html          # Main popup UI
├── options.html        # Settings UI page
├── README.md           # Project documentation
├── src/                # Project JavaScript logic and style source
│   ├── popup.js        # Coordinator script (tab switching, clipboard copying)
│   ├── local.js        # Local Folder UI controller and file query module
│   ├── gdrive.js       # Google Drive authentication and query controller
│   ├── toast.js        # Shared toast notifications handler (copying/closing actions)
│   ├── db.js           # IndexedDB folder handle database store
│   ├── options.js      # Settings controller logic
│   └── style.css       # Premium glassmorphic theme stylesheet
└── assets/             # Extension icon assets
    ├── icon16.png      # Action icon (16x16)
    ├── icon48.png      # Detail list icon (48x48)
    └── icon128.png     # Installation card icon (128x128)
```
