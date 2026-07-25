# Chrome Extension — LinkedIn Import

Load this extension to import LinkedIn profiles into your DevLumiq ATS with one click.

## Install (developer / self-hosted)

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select this folder: `ats/chrome-extension/`
5. Pin the extension from the puzzle icon in the toolbar

## Configure

1. Click the extension icon in Chrome
2. Enter your **ATS URL** (e.g. `http://localhost:3001` or `https://ats.yourdomain.com`)
3. Enter your **Extension API key** from ATS dashboard → Settings → Integrations
   - Or set `EXTENSION_API_KEY` in your ATS `.env` and use that value

## Usage

1. Open any LinkedIn profile (`linkedin.com/in/...`)
2. Click the extension icon → **Import to ATS**
3. The candidate appears in your ATS pipeline

## Icons

Icons are included in `icons/` (16, 48, 128 px PNG).

## Permissions

- `activeTab` — read the current LinkedIn profile page
- `storage` — save your ATS URL and API key locally
- Host permissions for LinkedIn and your ATS domain

## Publishing to Chrome Web Store

Replace placeholder branding in `manifest.json` if you rebrand the product, then follow [Chrome Web Store developer docs](https://developer.chrome.com/docs/webstore/publish/).
