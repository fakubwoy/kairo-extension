// Kairo Extension — Content Script
// Runs on supported job portals. Extracts JD text and can auto-fill forms.

(function () {
  'use strict';

  // ── JD Extraction ────────────────────────────────────────────────────────
  function extractJobDetails() {
    const host = window.location.hostname;

    if (host.includes('naukri.com')) return extractNaukri();
    if (host.includes('internshala.com')) return extractInternshala();
    if (host.includes('linkedin.com')) return extractLinkedIn();
    if (host.includes('indeed.com')) return extractIndeed();
    if (host.includes('unstop.com')) return extractUnstop();
    if (host.includes('wellfound.com')) return extractWellfound();
    if (host.includes('greenhouse.io')) return extractGreenhouse();
    if (host.includes('lever.co')) return extractLever();

    // Generic fallback
    return extractGeneric();
  }

  function extractNaukri() {
    return {
      title: qs('h1.jd-header-title')?.innerText?.trim() || qs('.jd-header-title')?.innerText?.trim() || '',
      company: qs('.jd-header-comp-name')?.innerText?.trim() || qs('[class*="comp-name"]')?.innerText?.trim() || '',
      location: qs('.locWdth')?.innerText?.trim() || qs('[class*="location"]')?.innerText?.trim() || '',
      jd: qs('.job-desc')?.innerText?.trim() || qs('#job_description')?.innerText?.trim() || extractGeneric().jd,
      url: window.location.href,
      source: 'Naukri'
    };
  }

  function extractInternshala() {
    return {
      title: qs('.profile')?.innerText?.trim() || qs('h1')?.innerText?.trim() || '',
      company: qs('.company-name a')?.innerText?.trim() || qs('.company_name')?.innerText?.trim() || '',
      location: qs('.location_link')?.innerText?.trim() || '',
      jd: qs('#about_internship_details')?.innerText?.trim() || qs('.internship_details')?.innerText?.trim() || extractGeneric().jd,
      url: window.location.href,
      source: 'Internshala'
    };
  }

  function extractLinkedIn() {
    return {
      title: qs('.job-details-jobs-unified-top-card__job-title')?.innerText?.trim()
          || qs('h1.t-24')?.innerText?.trim() || '',
      company: qs('.job-details-jobs-unified-top-card__company-name')?.innerText?.trim()
             || qs('.jobs-unified-top-card__company-name')?.innerText?.trim() || '',
      location: qs('.job-details-jobs-unified-top-card__bullet')?.innerText?.trim() || '',
      jd: qs('.jobs-description__content')?.innerText?.trim()
       || qs('.jobs-box__html-content')?.innerText?.trim() || extractGeneric().jd,
      url: window.location.href,
      source: 'LinkedIn'
    };
  }

  function extractIndeed() {
    return {
      title: qs('[data-testid="jobsearch-JobInfoHeader-title"]')?.innerText?.trim()
          || qs('h1.jobsearch-JobInfoHeader-title')?.innerText?.trim() || '',
      company: qs('[data-testid="inlineHeader-companyName"]')?.innerText?.trim() || '',
      location: qs('[data-testid="job-location"]')?.innerText?.trim() || '',
      jd: qs('#jobDescriptionText')?.innerText?.trim() || extractGeneric().jd,
      url: window.location.href,
      source: 'Indeed'
    };
  }

  function extractUnstop() {
    return {
      title: qs('.opportunity-title')?.innerText?.trim() || qs('h1')?.innerText?.trim() || '',
      company: qs('.org-name')?.innerText?.trim() || '',
      location: qs('.opportunity-location')?.innerText?.trim() || '',
      jd: qs('.description-container')?.innerText?.trim() || extractGeneric().jd,
      url: window.location.href,
      source: 'Unstop'
    };
  }

  function extractWellfound() {
    return {
      title: qs('h1[class*="title"]')?.innerText?.trim() || qs('h1')?.innerText?.trim() || '',
      company: qs('[class*="startup-link"]')?.innerText?.trim() || '',
      location: qs('[class*="location"]')?.innerText?.trim() || '',
      jd: qs('[class*="job-description"]')?.innerText?.trim()
       || qs('[class*="description"]')?.innerText?.trim() || extractGeneric().jd,
      url: window.location.href,
      source: 'Wellfound'
    };
  }

  function extractGreenhouse() {
    return {
      title: qs('h1.app-title')?.innerText?.trim() || qs('.job__title')?.innerText?.trim() || '',
      company: qs('.company-name')?.innerText?.trim() || '',
      location: qs('.location')?.innerText?.trim() || '',
      jd: qs('#content')?.innerText?.trim() || extractGeneric().jd,
      url: window.location.href,
      source: 'Greenhouse'
    };
  }

  function extractLever() {
    return {
      title: qs('.posting-headline h2')?.innerText?.trim() || qs('h2')?.innerText?.trim() || '',
      company: document.title?.split(' at ')?.[1]?.trim() || '',
      location: qs('.sort-by-time')?.innerText?.trim() || qs('[class*="location"]')?.innerText?.trim() || '',
      jd: qs('.posting-description')?.innerText?.trim() || extractGeneric().jd,
      url: window.location.href,
      source: 'Lever'
    };
  }

  function extractGeneric() {
    // Try common patterns on unknown pages
    const candidateSelectors = [
      '[class*="job-desc"]', '[class*="job_desc"]', '[id*="job-desc"]',
      '[class*="description"]', '[id*="description"]',
      'article', 'main', '.content', '#content'
    ];
    let jdText = '';
    for (const sel of candidateSelectors) {
      const el = document.querySelector(sel);
      if (el && el.innerText?.length > 200) {
        jdText = el.innerText.trim();
        break;
      }
    }
    if (!jdText) jdText = document.body.innerText.trim().slice(0, 5000);
    return {
      title: document.querySelector('h1')?.innerText?.trim() || document.title || '',
      company: '',
      location: '',
      jd: jdText,
      url: window.location.href,
      source: 'Web'
    };
  }

  function qs(selector) {
    return document.querySelector(selector);
  }

  // ── Floating Kairo Button ────────────────────────────────────────────────
  function injectFloatingButton() {
    if (document.getElementById('kairo-fab')) return;
    const btn = document.createElement('div');
    btn.id = 'kairo-fab';
    btn.innerHTML = `
      <div class="kairo-fab-inner">
        <div class="kairo-fab-k">K</div>
        <span><span style="color:#c9a84c">Kai</span><span style="color:#f5f0e8">ro</span></span>
      </div>
    `;
    btn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'CHECK_AUTH' }, res => {
        if (!res?.ok) {
          // Not logged in — show badge
          showToast('Sign in to Kairo first', 'warning');
          return;
        }
        showKairoPanel();
      });
    });
    document.body.appendChild(btn);
  }

  // ── Kairo side panel ─────────────────────────────────────────────────────
  function showKairoPanel() {
    if (document.getElementById('kairo-panel')) {
      document.getElementById('kairo-panel').style.display = 'flex';
      return;
    }

    const jobDetails = extractJobDetails();

    const panel = document.createElement('div');
    panel.id = 'kairo-panel';
    panel.innerHTML = `
      <div class="kp-header">
        <div class="kp-logo">
          <div class="kp-logo-k">K</div>
          <span style="color:#c9a84c">Kai</span><span style="color:#f5f0e8">ro</span>
        </div>
        <button class="kp-close" id="kairo-panel-close">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      <div class="kp-job-info">
        <div class="kp-job-title" id="kp-job-title">${jobDetails.title || 'Job Title'}</div>
        <div class="kp-job-meta">
          <span class="kp-badge">${jobDetails.source}</span>
          ${jobDetails.company ? `<span class="kp-company">${jobDetails.company}</span>` : ''}
          ${jobDetails.location ? `<span class="kp-location">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;margin-right:2px"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            ${jobDetails.location}</span>` : ''}
        </div>
      </div>

      <div class="kp-jd-preview" id="kp-jd-preview">
        <div class="kp-jd-label">Detected Job Description</div>
        <div class="kp-jd-text" id="kp-jd-text">${jobDetails.jd ? jobDetails.jd.slice(0, 300) + '…' : 'No JD detected on this page.'}</div>
        <button class="kp-link" id="kp-edit-jd">Edit description</button>
      </div>

      <div id="kp-jd-edit" style="display:none">
        <textarea class="kp-textarea" id="kp-jd-textarea" rows="6" placeholder="Paste or edit the job description…">${jobDetails.jd || ''}</textarea>
        <button class="kp-link" id="kp-save-jd">Save changes</button>
      </div>

      <div class="kp-credits-bar" id="kp-credits-bar">
        <span class="kp-credits-label">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#c9a84c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
          Credits
        </span>
        <span class="kp-credits-val" id="kp-credits-val">…</span>
      </div>

      <div class="kp-actions">
        <button class="kp-btn kp-btn-primary" id="kp-gen-resume">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
            <line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>
          </svg>
          Generate Tailored Resume
          <small>(5 credits)</small>
        </button>
        <button class="kp-btn kp-btn-secondary" id="kp-view-resumes">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
          View Saved Resumes
        </button>
        <button class="kp-btn kp-btn-ghost" id="kp-open-dashboard">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
            <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
          Open Kairo Dashboard
        </button>
      </div>

      <div id="kp-status" class="kp-status" style="display:none"></div>
      <div id="kp-resumes-list" style="display:none" class="kp-resumes-list"></div>
    `;
    document.body.appendChild(panel);

    // Wire events
    document.getElementById('kairo-panel-close').addEventListener('click', () => panel.style.display = 'none');

    document.getElementById('kp-edit-jd').addEventListener('click', () => {
      document.getElementById('kp-jd-preview').style.display = 'none';
      document.getElementById('kp-jd-edit').style.display = 'block';
    });

    document.getElementById('kp-save-jd').addEventListener('click', () => {
      const newJD = document.getElementById('kp-jd-textarea').value.trim();
      jobDetails.jd = newJD;
      document.getElementById('kp-jd-text').innerText = newJD.slice(0, 300) + (newJD.length > 300 ? '...' : '');
      document.getElementById('kp-jd-preview').style.display = 'block';
      document.getElementById('kp-jd-edit').style.display = 'none';
    });

    document.getElementById('kp-gen-resume').addEventListener('click', async () => {
      const jd = document.getElementById('kp-jd-textarea').value || jobDetails.jd;
      if (!jd || jd.length < 50) {
        setStatus('Please provide a longer job description.', 'error');
        return;
      }
      setStatus('Generating your tailored resume…', 'loading');
      document.getElementById('kp-gen-resume').disabled = true;
      chrome.runtime.sendMessage({
        type: 'GENERATE_RESUME',
        jd,
        jobTitle: document.getElementById('kp-job-title').innerText,
        company: jobDetails.company
      }, res => {
        document.getElementById('kp-gen-resume').disabled = false;
        if (res?.ok) {
          setStatus('✅ Resume generated! Opening Kairo…', 'success');
          setTimeout(() => {
            chrome.runtime.sendMessage({ type: 'SHOW_NOTIFICATION', title: 'Kairo', message: 'Your tailored resume is ready!' });
            window.open(`${res.data?.redirect || '#'}`, '_blank');
          }, 1000);
        } else {
          setStatus(res?.data?.error || 'Failed to generate resume. Check credits.', 'error');
        }
      });
    });

    document.getElementById('kp-view-resumes').addEventListener('click', async () => {
      const list = document.getElementById('kp-resumes-list');
      if (list.style.display !== 'none') { list.style.display = 'none'; return; }
      list.innerHTML = '<div class="kp-loading">Loading…</div>';
      list.style.display = 'block';
      chrome.runtime.sendMessage({ type: 'GET_RESUMES' }, res => {
        if (!res?.ok || !res.data?.resumes?.length) {
          list.innerHTML = '<div class="kp-empty">No saved resumes yet.</div>';
          return;
        }
        list.innerHTML = res.data.resumes.slice(0, 5).map(r => `
          <div class="kp-resume-item">
            <div class="kp-resume-title">${r.job_title || 'Resume'}</div>
            <div class="kp-resume-meta">${r.company || ''} · ${new Date(r.created_at).toLocaleDateString()}</div>
          </div>
        `).join('');
      });
    });

    document.getElementById('kp-open-dashboard').addEventListener('click', () => {
      chrome.storage.local.get(['kairo_base_url'], ({ kairo_base_url }) => {
        const base = kairo_base_url || 'https://kairo.up.railway.app';
        window.open(`${base}/dashboard`, '_blank');
      });
    });

    // Load credits
    chrome.runtime.sendMessage({ type: 'GET_CREDITS' }, res => {
      if (res?.ok) {
        document.getElementById('kp-credits-val').innerText = res.data?.balance ?? '—';
      }
    });

    function setStatus(msg, type) {
      const el = document.getElementById('kp-status');
      el.style.display = 'block';
      el.className = `kp-status kp-status-${type}`;
      el.innerText = msg;
      if (type === 'success') setTimeout(() => el.style.display = 'none', 3000);
    }
  }

  // ── Toast notification ──────────────────────────────────────────────────
  function showToast(message, type = 'info') {
    const t = document.createElement('div');
    t.className = `kairo-toast kairo-toast-${type}`;
    t.innerText = message;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('kairo-toast-show'), 10);
    setTimeout(() => { t.classList.remove('kairo-toast-show'); setTimeout(() => t.remove(), 300); }, 3000);
  }

  // ── Message listener from background ─────────────────────────────────────
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === 'EXTRACT_JD') {
      const details = extractJobDetails();
      sendResponse({ ok: true, ...details });
    }
    if (msg.type === 'SHOW_TOAST') {
      showToast(msg.message, msg.style);
    }
    return true;
  });

  // ── Init ─────────────────────────────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectFloatingButton);
  } else {
    injectFloatingButton();
  }

})();
