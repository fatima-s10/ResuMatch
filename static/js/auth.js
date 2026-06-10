
const GOOGLE_CLIENT_ID = '42533190846-c5h6a85rrqsl6csl0nof8bjjdj8lk02s.apps.googleusercontent.com'; // <-- paste your Client ID here

let currentUser = null;

// ── openAuthModal defined IMMEDIATELY so onclick in HTML works ──
function openAuthModal(tab) {
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.classList.remove('hidden');
    switchAuthTab(tab || 'login');
  }
}
window.openAuthModal = openAuthModal;

function closeModal() {
  document.getElementById('auth-modal')?.classList.add('hidden');
}
window.closeModal = closeModal;

function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.auth === tab));
  document.querySelectorAll('.auth-panel').forEach(p =>
    p.classList.remove('active'));
  document.getElementById(tab === 'login' ? 'auth-login' : 'auth-signup')
    ?.classList.add('active');
  document.getElementById('login-error')?.classList.add('hidden');
  document.getElementById('signup-error')?.classList.add('hidden');
}
window.switchAuthTab = switchAuthTab;

// ── Check for Google token in URL hash on every page load ──
// (Google redirects back with #access_token=... after login)
(function handleGoogleRedirectReturn() {
  const hash = window.location.hash;
  if (!hash.includes('access_token=')) return;

  const params = new URLSearchParams(hash.replace('#', ''));
  const token  = params.get('access_token');
  if (!token) return;

  // Clean the ugly hash from URL immediately
  window.history.replaceState({}, document.title, window.location.pathname);

  // Fetch user profile from Google using the token
  fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: 'Bearer ' + token }
  })
  .then(r => r.json())
  .then(profile => {
    doLogin({
      name:   profile.name  || profile.email,
      email:  profile.email,
      avatar: profile.picture || '',
      uid:    'g-' + profile.sub,
      method: 'google'
    });
  })
  .catch(() => {
    
  });
})();

// ── Wire everything after DOM ready ──────────────
document.addEventListener('DOMContentLoaded', () => {
  restoreSession();
  initModalControls();
  initEmailAuth();
  initGoogleButtons();
  initLogout();
  initAvatarDropdown();
  refreshHistoryPanel();
});

// ── MODAL CONTROLS ──────────────────────────────
function initModalControls() {
  document.getElementById('auth-modal-close')?.addEventListener('click', closeModal);
  document.getElementById('auth-modal')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
}

// ── GOOGLE BUTTONS ───────────────────────────────
function initGoogleButtons() {
  document.getElementById('google-login-btn')?.addEventListener('click', startGoogleOAuth);
  document.getElementById('google-signup-btn')?.addEventListener('click', startGoogleOAuth);
}

function startGoogleOAuth() {
  if (!GOOGLE_CLIENT_ID) {
    // No Client ID set — show a helpful alert instead of silent demo mode
    const confirmed = confirm(
      '⚠️ Google Client ID not set.\n\n' +
      'To enable real Google login:\n' +
      '1. Go to console.cloud.google.com\n' +
      '2. Create OAuth 2.0 Web Client ID\n' +
      '3. Add http://localhost:5000 to Authorised Origins & Redirect URIs\n' +
      '4. Paste the Client ID in auth.js → GOOGLE_CLIENT_ID\n\n' +
      'Click OK to continue as Demo User instead.'
    );
    return;
  }

  // Implicit Flow — Google redirects back to this page with #access_token in URL
  // No backend needed, token arrives in URL hash
  const params = new URLSearchParams({
    client_id:     GOOGLE_CLIENT_ID,
    redirect_uri:  window.location.origin + window.location.pathname, // same page
    response_type: 'token',          // implicit flow — token in URL hash
    scope:         'openid email profile',
    prompt:        'select_account', // always show account chooser
  });

  window.location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + params;
}

// ── EMAIL AUTH ───────────────────────────────────
function initEmailAuth() {
  document.getElementById('login-btn')?.addEventListener('click', () => {
    const email = document.getElementById('login-email').value.trim();
    const pass  = document.getElementById('login-password').value;
    const err   = document.getElementById('login-error');

    if (!email || !pass) { showErr(err, 'Please enter your email and password.'); return; }
    if (!validEmail(email)) { showErr(err, 'Enter a valid email address.'); return; }

    const accounts = getAccounts();
    if (!accounts[email]) {
      showErr(err, 'No account found.');
      // Append a clickable "Sign up" link inside the error element
      const link = document.createElement('span');
      link.innerHTML = ' <a href="#" style="color:var(--teal);text-decoration:underline" onclick="event.preventDefault();switchAuthTab(\'signup\')">Sign up instead?</a>';
      err.appendChild(link);
      return;
    }
    if (accounts[email].password !== hashPass(pass)) { showErr(err, 'Incorrect password.'); return; }

    hideErr(err);
    doLogin({ name: accounts[email].name, email, avatar: '', uid: 'u-' + email, method: 'email' });
  });

  document.getElementById('signup-btn')?.addEventListener('click', () => {
    const name  = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const pass  = document.getElementById('signup-password').value;
    const err   = document.getElementById('signup-error');

    if (!name || !email || !pass) { showErr(err, 'Please fill in all fields.'); return; }
    if (!validEmail(email)) { showErr(err, 'Enter a valid email address.'); return; }
    if (pass.length < 6)   { showErr(err, 'Password must be at least 6 characters.'); return; }

    const accounts = getAccounts();
    if (accounts[email]) { showErr(err, 'Account already exists. Please sign in.'); return; }

    accounts[email] = { name, password: hashPass(pass) };
    saveAccounts(accounts);
    hideErr(err);
    doLogin({ name, email, avatar: '', uid: 'u-' + email, method: 'email' });
  });

  document.getElementById('continue-guest-btn')?.addEventListener('click', closeModal);
}

// ── SESSION ──────────────────────────────────────
function doLogin(user) {
  currentUser = user;
  try { sessionStorage.setItem('rm_user', JSON.stringify(user)); } catch(_) {}
  try { localStorage.setItem('rm_session', JSON.stringify({ user, ts: Date.now() })); } catch(_) {}
  updateNav(user);
  closeModal();
  refreshHistoryPanel();
}

function restoreSession() {
  try {
    const s = sessionStorage.getItem('rm_user');
    if (s) { currentUser = JSON.parse(s); updateNav(currentUser); return; }
    const ls = localStorage.getItem('rm_session');
    if (ls) {
      const { user, ts } = JSON.parse(ls);
      if (Date.now() - ts < 7 * 24 * 60 * 60 * 1000) {
        currentUser = user;
        sessionStorage.setItem('rm_user', JSON.stringify(user));
        updateNav(user);
      } else { localStorage.removeItem('rm_session'); }
    }
  } catch(_) {}
}

function initAvatarDropdown() {
  const wrap = document.getElementById('nav-avatar-wrap');
  if (!wrap) return;
  wrap.addEventListener('click', (e) => {
    e.stopPropagation();
    wrap.classList.toggle('open');
  });
  document.addEventListener('click', () => {
    wrap.classList.remove('open');
  });
}

function initLogout() {
  document.getElementById('logout-btn')?.addEventListener('click', () => {
    currentUser = null;
    try { sessionStorage.removeItem('rm_user'); localStorage.removeItem('rm_session'); } catch(_) {}
    document.getElementById('nav-guest-btns')?.classList.remove('hidden');
    document.getElementById('nav-user-area')?.classList.add('hidden');
    refreshHistoryPanel();
  });
}

// ── NAV UI ───────────────────────────────────────
function updateNav(user) {
  document.getElementById('nav-guest-btns')?.classList.add('hidden');
  document.getElementById('nav-user-area')?.classList.remove('hidden');

  const img      = document.getElementById('nav-avatar-img');
  const initials = document.getElementById('nav-avatar-initials');
  if (img && initials) {
    if (user.avatar) {
      img.src = user.avatar; img.style.display = 'block'; initials.style.display = 'none';
    } else {
      initials.textContent = user.name.split(' ').map(w => w[0]).slice(0,2).join('').toUpperCase();
      initials.style.display = 'block'; img.style.display = 'none';
    }
  }
  const dn = document.getElementById('dropdown-name');
  const de = document.getElementById('dropdown-email');
  if (dn) dn.textContent = user.name;
  if (de) de.textContent = user.email;
}

// ── HISTORY PANEL ────────────────────────────────
function refreshHistoryPanel() {
  document.getElementById('history-login-prompt')?.classList.add('hidden');
  const list = document.getElementById('history-list');
  if (!list) return;
  list.classList.remove('hidden');

  if (!currentUser) {
    list.innerHTML = `<div style="text-align:center;padding:3rem 1rem;color:var(--text-3)">
      <div style="font-size:2.5rem;margin-bottom:.75rem">🔒</div>
      <div style="font-size:1rem;font-weight:600;margin-bottom:.4rem;color:var(--text-1)">Sign in to view history</div>
      <div style="font-size:.82rem;margin-bottom:1.25rem">Your analyses are saved per account.</div>
      <button onclick="openAuthModal('login')" style="background:var(--teal);color:#000;font-weight:700;border:none;padding:10px 24px;border-radius:8px;cursor:pointer;font-size:.88rem">Sign In to Continue</button>
    </div>`;
    return;
  }

  const history = getHistory();
  if (!history.length) {
    list.innerHTML = `<div style="text-align:center;padding:3rem 1rem;color:var(--text-3)">
      <div style="font-size:2.5rem;margin-bottom:.75rem">📋</div>
      <div style="font-size:1rem;font-weight:600;margin-bottom:.4rem">No analyses yet, ${esc(currentUser.name.split(' ')[0])}!</div>
      <div style="font-size:.82rem">Run a candidate or recruiter analysis, build a resume, or generate an AI resume to see results here.</div></div>`;
    return;
  }

  const modeIcon = {
  candidate: '🎯',
  recruiter: '📋',
  builder: '🏗️',
  ai_resume: '✨'
};

const modeLabel = {
  candidate: 'Candidate Analysis',
  recruiter: 'Recruiter Screen',
  builder: 'Resume Builder',
  ai_resume: 'AI-Generated Resume'
};

list.innerHTML = history.map((item, i) => {
  const icon = modeIcon[item.mode] || '📄';
  const label = modeLabel[item.mode] || item.mode;

  const hasScore = item.score != null;

  const scoreCircle = hasScore
    ? `<div style="width:52px;height:52px;border-radius:50%;flex-shrink:0;
        background:conic-gradient(var(--teal,#00d4aa) ${item.score}%,#2d2d44 0);
        display:flex;align-items:center;justify-content:center;font-weight:800;font-size:.8rem;color:var(--text-1)">
        ${item.score}%</div>`
    : `<div style="width:52px;height:52px;border-radius:50%;flex-shrink:0;
        background:var(--surface-2,#2d2d44);
        display:flex;align-items:center;justify-content:center;font-size:1.5rem">
        ${icon}
      </div>`;

  const detail = item.detail
    ? `<div style="font-size:.76rem;color:var(--text-3);margin-top:2px;max-width:320px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
        ${esc(item.detail)}
      </div>`
    : '';

  return `
    <div style="background:var(--surface);border:1px solid var(--border);border-radius:14px;
      padding:1.25rem 1.5rem;margin-bottom:1rem;display:flex;align-items:center;gap:1.2rem;flex-wrap:wrap">

      <div style="flex:1;min-width:160px">

        <div style="display:flex;align-items:center;gap:.4rem;margin-bottom:2px">
          <span style="font-size:.8rem;background:var(--surface-2,#2d2d44);
            padding:2px 8px;border-radius:20px;color:var(--text-3)">
            ${icon} ${label}
          </span>
        </div>

        <div style="font-weight:700;font-size:.92rem;color:var(--text-1)">
          ${esc(item.role)}
        </div>

        ${detail}

        <div style="font-size:.78rem;color:var(--text-3);margin-top:3px">
          ${new Date(item.ts).toLocaleString()}
        </div>

      </div>

      ${scoreCircle}

      <button onclick="deleteHistory(${i})"
        style="background:none;border:1px solid rgba(255,94,125,.3);
        color:#ff5e7d;padding:4px 10px;border-radius:6px;
        cursor:pointer;font-size:.72rem">
        ✕
      </button>

    </div>`;
}).join('');
}
window.refreshHistoryIfLoggedIn = refreshHistoryPanel;

function getHistory() {
  if (!currentUser) return [];
  try { return JSON.parse(localStorage.getItem('rm_hist_' + currentUser.uid) || '[]'); } catch(_) { return []; }
}
window.saveToHistory = function(mode, score, role, extra) {
  if (!currentUser) return;
  const h = getHistory();
  h.unshift({
    mode,
    score: score != null ? Math.round(score) : null,
    role: role || 'Analysis',
    ts: Date.now(),
    ...(extra || {})
  });
  try {
    localStorage.setItem('rm_hist_' + currentUser.uid, JSON.stringify(h.slice(0, 50)));
  } catch (_) {}
};
window.deleteHistory = function(i) {
  const h = getHistory(); h.splice(i, 1);
  try { localStorage.setItem('rm_hist_' + currentUser.uid, JSON.stringify(h)); } catch(_) {}
  refreshHistoryPanel();
};

// ── ACCOUNT STORAGE ──────────────────────────────
function getAccounts() {
  try { return JSON.parse(localStorage.getItem('rm_accounts') || '{}'); } catch(_) { return {}; }
}
function saveAccounts(a) {
  try { localStorage.setItem('rm_accounts', JSON.stringify(a)); } catch(_) {}
}

// ── HELPERS ──────────────────────────────────────
function hashPass(p) {
  let h = 0;
  for (let i = 0; i < p.length; i++) { h = ((h<<5)-h) + p.charCodeAt(i); h |= 0; }
  return 'h' + Math.abs(h).toString(36);
}
function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
function showErr(el, msg) { if (el) { el.textContent = msg; el.classList.remove('hidden'); } }
function hideErr(el) { el?.classList.add('hidden'); }
function esc(s) { return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
window.getCurrentUser = () => currentUser;
