// Kairo Extension — Popup Script

const $ = id => document.getElementById(id);

let currentUser = null;
let currentJobDetails = null;

document.addEventListener('DOMContentLoaded', async () => {
  chrome.storage.local.get(['kairo_base_url'], ({ kairo_base_url }) => {
    $('settings-url').value = kairo_base_url || 'https://kairo.up.railway.app';
  });
  const res = await msg({ type: 'CHECK_AUTH' });
  if (res?.ok && res.user) {
    showMainScreen(res.user);
  } else {
    showScreen('auth');
  }
});

// Auth
$('btn-login').addEventListener('click', async () => {
  const email    = $('auth-email').value.trim();
  const password = $('auth-password').value.trim();
  if (!email || !password) { showAuthError('Please enter email and password'); return; }
  $('btn-login').disabled = true;
  $('btn-login').textContent = 'Signing in…';
  const res = await msg({ type: 'LOGIN', email, password });
  $('btn-login').disabled = false;
  $('btn-login').textContent = 'Sign In / Register';
  if (res?.ok) {
    showMainScreen(res.user);
  } else {
    showAuthError(res?.error || 'Login failed. Check your credentials.');
  }
});
$('auth-email').addEventListener('keydown',    e => { if (e.key === 'Enter') $('auth-password').focus(); });
$('auth-password').addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-login').click(); });

// Main screen
async function showMainScreen(user) {
  currentUser = user;
  showScreen('main');
  const name = user?.name || user?.email?.split('@')[0] || 'there';
  $('user-greeting').textContent = `Hello, ${name}`;
  loadCredits();
  loadResumes();
  detectCurrentTabJob();
}

async function loadCredits() {
  const res = await msg({ type: 'GET_CREDITS' });
  if (res?.ok) $('credits-count').textContent = res.data?.balance ?? '—';
}

async function loadResumes() {
  const res = await msg({ type: 'GET_RESUMES' });
  const list = $('resumes-list');

  // API returns array directly, not {resumes:[]}
  const resumes = Array.isArray(res?.data) ? res.data : (res?.data?.resumes || []);

  if (!res?.ok || !resumes.length) {
    list.innerHTML = '<div class="empty-row">No saved resumes yet.</div>';
    return;
  }
  list.innerHTML = resumes.slice(0, 4).map(r => {
    const title = r.job_title || (r.job_description ? r.job_description.slice(0, 40) + '…' : 'Resume');
    const date  = new Date(r.created_at).toLocaleDateString('en-IN', { day:'numeric', month:'short' });
    return `
    <div class="resume-row" data-id="${r.id}">
      <div class="resume-row-icon">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
        </svg>
      </div>
      <div class="resume-row-body">
        <div class="resume-row-title">${title}</div>
        <div class="resume-row-meta">${r.company || ''} ${r.company ? '·' : ''} ${date}</div>
      </div>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#c9a84c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.5;flex-shrink:0">
        <polyline points="9 18 15 12 9 6"/>
      </svg>
    </div>`;
  }).join('');

  list.querySelectorAll('.resume-row').forEach(row => {
    row.addEventListener('click', () => openKairoPage('/resume'));
  });
}

async function detectCurrentTabJob() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const supportedHosts = ['naukri.com','internshala.com','linkedin.com','indeed.com',
      'unstop.com','wellfound.com','greenhouse.io','lever.co','hirist.tech'];
    const isSupported = supportedHosts.some(h => tab.url?.includes(h));
    if (!isSupported) { showNoJob(); return; }

    const res = await msg({ type: 'SCRAPE_JD_FROM_TAB' });
    if (res?.ok && (res.title || res.jd)) {
      currentJobDetails = res;
      $('popup-job-title').textContent = res.title || 'Job Posting';
      $('popup-source').textContent    = res.source || 'Web';
      $('popup-company').textContent   = res.company || '';
      $('section-job').style.display  = 'block';
      $('section-no-job').style.display = 'none';
    } else { showNoJob(); }
  } catch (_) { showNoJob(); }
}

function showNoJob() {
  $('section-job').style.display    = 'none';
  $('section-no-job').style.display = 'block';
}

// Generate resume from detected job
$('btn-generate-resume').addEventListener('click', async () => {
  if (!currentJobDetails?.jd) { setStatus('No JD detected on this page.', 'error'); return; }
  await doGenerateResume(currentJobDetails.jd, currentJobDetails.title, currentJobDetails.company);
});

// Paste JD flow
$('btn-paste-jd').addEventListener('click', () => {
  $('section-no-job').style.display   = 'none';
  $('section-paste-jd').style.display = 'block';
  $('paste-jd-text').focus();
});
$('btn-close-paste').addEventListener('click', () => {
  $('section-paste-jd').style.display = 'none';
  $('section-no-job').style.display   = 'block';
});
$('btn-paste-generate').addEventListener('click', async () => {
  const jd      = $('paste-jd-text').value.trim();
  const title   = $('paste-job-title').value.trim();
  const company = $('paste-company').value.trim();
  if (jd.length < 50) { setStatus('Please paste a longer job description.', 'error'); return; }
  await doGenerateResume(jd, title, company);
});

async function doGenerateResume(jd, jobTitle, company) {
  setStatus('Generating your tailored resume…', 'loading');
  $('btn-generate-resume').disabled = true;
  $('btn-paste-generate').disabled  = true;
  const res = await msg({ type: 'GENERATE_RESUME', jd, jobTitle, company });
  $('btn-generate-resume').disabled = false;
  $('btn-paste-generate').disabled  = false;
  if (res?.ok) {
    setStatus('Resume generated — opening Kairo…', 'success');
    loadCredits();
    loadResumes();
    setTimeout(() => { openKairoPage('/resume'); setStatus('', ''); }, 1400);
  } else {
    setStatus(res?.data?.error || res?.data?.message || 'Failed. Check your credits.', 'error');
  }
}

// Quick actions
$('btn-go-dashboard').addEventListener('click', () => openKairoPage('/dashboard'));
$('btn-go-interview').addEventListener('click', () => openKairoPage('/interview'));
$('btn-go-presence').addEventListener('click',  () => openKairoPage('/presence'));
$('btn-view-all-resumes').addEventListener('click', () => openKairoPage('/resume'));

// Top bar
$('btn-logout').addEventListener('click', async () => {
  await msg({ type: 'LOGOUT' });
  currentUser = null;
  showScreen('auth');
});
$('btn-settings').addEventListener('click', () => showScreen('settings'));
$('btn-settings-back').addEventListener('click', () => showScreen('main'));
$('btn-save-settings').addEventListener('click', () => {
  const url = $('settings-url').value.trim().replace(/\/$/, '');
  chrome.storage.local.set({ kairo_base_url: url }, () => {
    $('settings-saved').style.display = 'block';
    setTimeout(() => $('settings-saved').style.display = 'none', 2000);
  });
});

// Helpers
function showScreen(name) {
  ['auth','main','settings'].forEach(s => {
    $(`screen-${s}`).style.display = (s === name) ? 'flex' : 'none';
  });
}
function showAuthError(message) {
  const el = $('auth-error');
  el.textContent = message;
  el.style.display = 'block';
}
function setStatus(text, type) {
  const el = $('popup-status');
  if (!text) { el.style.display = 'none'; return; }
  el.className = `popup-status status-${type}`;
  el.textContent = text;
  el.style.display = 'block';
  if (type === 'success') setTimeout(() => el.style.display = 'none', 3500);
}
async function openKairoPage(path) {
  const { kairo_base_url } = await chrome.storage.local.get(['kairo_base_url']);
  const base = kairo_base_url || 'https://kairo.up.railway.app';
  chrome.tabs.create({ url: `${base}${path}` });
}
function msg(payload) {
  return new Promise(resolve => chrome.runtime.sendMessage(payload, resolve));
}
