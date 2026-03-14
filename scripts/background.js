// Kairo Extension — Background Service Worker

const DEFAULT_BASE_URL = 'https://kairo.up.railway.app';

// ── Storage helpers ──────────────────────────────────────────────────────────
async function getConfig() {
  return new Promise(resolve => {
    chrome.storage.local.get(['kairo_base_url', 'kairo_session', 'kairo_user'], data => {
      resolve({
        baseUrl: data.kairo_base_url || DEFAULT_BASE_URL,
        session: data.kairo_session || null,
        user: data.kairo_user || null
      });
    });
  });
}

async function setConfig(updates) {
  return new Promise(resolve => chrome.storage.local.set(updates, resolve));
}

// ── API wrapper ──────────────────────────────────────────────────────────────
async function kairoFetch(path, options = {}) {
  const { baseUrl } = await getConfig();
  const url = `${baseUrl}${path}`;
  const defaults = {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' }
  };
  const merged = { ...defaults, ...options, headers: { ...defaults.headers, ...(options.headers || {}) } };
  const res = await fetch(url, merged);
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data: json };
}

// ── Message handlers ─────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  handleMessage(msg).then(sendResponse).catch(err => sendResponse({ ok: false, error: err.message }));
  return true; // keep channel open for async
});

async function handleMessage(msg) {
  switch (msg.type) {

    case 'CHECK_AUTH': {
      const res = await kairoFetch('/api/auth/me');
      if (res.ok) {
        await setConfig({ kairo_user: res.data });
        return { ok: true, user: res.data };
      }
      return { ok: false };
    }

    case 'LOGIN': {
      const res = await kairoFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: msg.email, password: msg.password })
      });
      if (res.ok) {
        await setConfig({ kairo_user: res.data });
        return { ok: true, user: res.data };
      }
      return { ok: false, error: res.data?.error || 'Login failed' };
    }

    case 'LOGOUT': {
      await kairoFetch('/api/auth/logout', { method: 'POST' });
      await setConfig({ kairo_user: null, kairo_session: null });
      return { ok: true };
    }

    case 'GET_PROFILE': {
      const res = await kairoFetch('/api/profile');
      return res;
    }

    case 'GET_RESUMES': {
      const res = await kairoFetch('/api/resumes');
      return res;
    }

    case 'GENERATE_RESUME': {
      const res = await kairoFetch('/api/generate-resume', {
        method: 'POST',
        body: JSON.stringify({ job_description: msg.jd, job_title: msg.jobTitle, company: msg.company })
      });
      return res;
    }

    case 'FETCH_JD': {
      const res = await kairoFetch('/api/fetch-jd', {
        method: 'POST',
        body: JSON.stringify({ url: msg.url })
      });
      return res;
    }

    case 'GET_CREDITS': {
      const res = await kairoFetch('/api/credits');
      return res;
    }

    case 'SCRAPE_JD_FROM_TAB': {
      // Ask content script to extract JD from active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      return new Promise(resolve => {
        chrome.tabs.sendMessage(tab.id, { type: 'EXTRACT_JD' }, response => {
          resolve(response || { ok: false, error: 'No response from page' });
        });
      });
    }

    case 'SHOW_NOTIFICATION': {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: msg.title || 'Kairo',
        message: msg.message
      });
      return { ok: true };
    }

    default:
      return { ok: false, error: `Unknown message type: ${msg.type}` };
  }
}

// ── Install / update ─────────────────────────────────────────────────────────
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    chrome.tabs.create({ url: 'pages/onboarding.html' });
  }
});
