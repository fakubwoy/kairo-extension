# Kairo Chrome Extension

> One-click tailored resume generation from any job posting. Built to work alongside the [Kairo](https://kairo.up.railway.app) AI career platform.

---

## What it does

The Kairo extension sits in your browser and activates whenever you're on a job board. It reads the job description from the page, sends it to your Kairo profile, and generates a custom ATS-optimised resume in seconds — without you leaving the page.

**Key features:**
- Detects job title, company, and full JD automatically on supported sites
- One-click tailored resume generation using your Kairo profile
- Paste any JD manually for unsupported sites
- View your saved resumes directly from the popup
- Quick links to Dashboard, Profile Builder, and Presence Audit
- Live credit balance display
- Floating action button injected on job portals

---

## File Structure

```
kairo-extension/
├── manifest.json               # Extension config (Manifest V3)
├── icons/
│   ├── icon16.png              # Toolbar icon (16×16)
│   ├── icon48.png              # Extensions page icon (48×48)
│   └── icon128.png             # Chrome Web Store icon (128×128)
├── pages/
│   ├── popup.html              # Main popup UI (320px)
│   └── onboarding.html         # First-install welcome screen
├── scripts/
│   ├── background.js           # Service worker — all API calls to Kairo backend
│   ├── content.js              # Injected into job portals — JD scraping + floating button + side panel
│   └── popup.js                # Popup logic — auth, resume loading, job detection
└── styles/
    ├── popup.css               # Popup styles
    └── content.css             # Injected UI styles (FAB + side panel)
```

---

## Supported Job Portals

The floating Kairo button and automatic JD extraction work on:

| Portal | Auto-extraction |
|--------|----------------|
| Naukri | Yes |
| Internshala | Yes |
| LinkedIn Jobs | Yes |
| Indeed | Yes |
| Unstop | Yes |
| Wellfound | Yes |
| Greenhouse | Yes |
| Lever | Yes |
| Hirist | Yes |

For any other site, use the **Paste JD** option in the popup.

---

## Installation (Developer / Unpacked)

### 1. Download and extract

Download the zip and extract the `kairo-extension/` folder somewhere permanent (e.g. `~/kairo-extension`). Do not delete this folder — Chrome loads the extension from it directly.

### 2. Load in Brave / Chrome

1. Go to `brave://extensions` (or `chrome://extensions`)
2. Enable **Developer mode** using the toggle in the top-right
3. Click **Load unpacked**
4. Select the `kairo-extension/` folder

The Kairo icon (gold **K**) will appear in your toolbar.

### 3. Configure the server URL

The extension points to `https://kairo.up.railway.app` by default.

If you're running Kairo locally or on a different deployment:
1. Click the Kairo toolbar icon
2. Click the **settings (⚙)** icon in the top-right of the popup
3. Update the URL (e.g. `http://localhost:5000`)
4. Click **Save Settings**

---

## First Use

1. Click the Kairo icon in the toolbar
2. Sign in with your VIT email and password — new accounts are created automatically
3. If you haven't built your profile yet, click **Profile Builder** to start the AI interview on the Kairo site
4. Once your profile is built, navigate to any job posting and click the **Kairo** button that appears in the bottom-right corner of the page
5. Click **Generate Tailored Resume** — the resume will be saved to your Kairo account
6. Click **Open Kairo Dashboard** in the side panel to edit, download, or compare resume versions

---

## How Resume Generation Works

1. The content script scrapes the job title, company, location, and full job description from the current page
2. Clicking **Generate Tailored Resume** calls `POST /api/generate-resume` on the Kairo backend with the JD and your job title
3. The backend uses your stored profile (built during the AI interview) and the JD to generate a tailored, ATS-optimised resume via Groq (Llama 3.3 70B)
4. The resume is saved to your account and costs **5 credits**
5. You are redirected to `/resume` on the Kairo site to edit, download as PDF, or view version history

---

## Credit Costs (via Kairo backend)

| Action | Credits |
|--------|---------|
| Generate resume | −5 |
| Chat message (profile builder) | −1 |
| Document upload | −2 |
| Intro script | −3 |
| Mock interview | −10 |

New accounts start with **50 free credits**. Earn more by referring friends with your referral code.

---

## Backend Requirements

The extension communicates with the Kairo Flask backend. For it to work:

### CORS configuration

Your `app.py` must allow the extension origin. Add `EXTENSION_ORIGIN` to your Railway environment variables:

```
EXTENSION_ORIGIN=chrome-extension://YOUR_EXTENSION_ID_HERE
```

Get the extension ID from `brave://extensions` — it's the 32-character string shown under the extension name after loading it unpacked.

Your `app.py` CORS block should look like this (already done if you used the updated `app.py`):

```python
_ALLOWED_ORIGINS = [
    'https://kairo.up.railway.app',
    'http://localhost:5000',
]
_ext_origin = os.environ.get('EXTENSION_ORIGIN', '').strip()
if _ext_origin:
    _ALLOWED_ORIGINS.append(_ext_origin)

CORS(
    app,
    origins=_ALLOWED_ORIGINS,
    supports_credentials=True,
    allow_headers=['Content-Type'],
    methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
)
```

### Session cookie

`SESSION_COOKIE_SAMESITE` must be set to `'None'` (not `'Lax'`) so the extension can send credentialed cross-origin requests:

```python
app.config['SESSION_COOKIE_SAMESITE'] = 'None'
app.config['SESSION_COOKIE_SECURE']   = True   # Railway enforces HTTPS
```

---

## Publishing to Chrome Web Store

When you publish the extension, Chrome assigns a new permanent extension ID. You must:

1. Note the new ID from the Chrome Developer Dashboard after uploading
2. Update `EXTENSION_ORIGIN` in your Railway Variables to the new ID:
   ```
   EXTENSION_ORIGIN=chrome-extension://NEW_PERMANENT_ID_HERE
   ```
3. Redeploy on Railway (or it will auto-deploy on the next push)

---

## Troubleshooting

**Extension won't load**
Make sure you're selecting the `kairo-extension/` folder itself (the one containing `manifest.json`), not the parent zip folder.

**"Sign in failed" or network error**
- Check that the server URL in settings matches your deployment (default: `https://kairo.up.railway.app`)
- Check that `EXTENSION_ORIGIN` is set correctly in Railway Variables

**Resumes not showing**
You need at least one generated resume saved on your account. Generate one first from any job posting.

**JD not detected on a job page**
Some portals (LinkedIn, Greenhouse, Lever) render content client-side — the extension cannot scrape these automatically. Use the **Paste JD** button in the popup instead, or use the Kairo side panel's **Edit description** option after the button appears.

**Credits showing "—"**
This usually means the session cookie isn't being sent. Ensure `EXTENSION_ORIGIN` is set in Railway and the `app.py` CORS config is updated as described above.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Extension | Chrome Manifest V3 |
| UI | Vanilla HTML/CSS/JS |
| Fonts | Playfair Display + DM Sans (Google Fonts) |
| Icons | Feather Icons (inline SVG) |
| Backend | Flask (Python) on Railway |
| LLM | Llama 3.3 70B via Groq |

---

## Related

- [Kairo Web App](https://kairo.up.railway.app) — the full platform
- [Kairo GitHub](https://github.com/fakubwoy/kairo) — source code for the Flask backend