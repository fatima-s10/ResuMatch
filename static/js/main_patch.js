/* ═══════════════════════════════════════════════════
   ResuMatch — main_patch.js
   APPEND this code at the END of main.js

   What it does:
   1. Auto-saves candidate & recruiter results to history
      (calls window.saveToHistory defined in auth.js)
   2. Removes "sign in to continue" prompt from history tab
      (auth.js already handles the gate logic)
   ═══════════════════════════════════════════════════ */

// ── HOOK: Save candidate result to history ──────────
// Wraps the existing renderCandidateResults (already wrapped once in main.js for AI)
(function() {
  const _prev = window.renderCandidateResults || renderCandidateResults;
  window.renderCandidateResults = function(data) {
    _prev(data);
    // Save to history for the logged-in user
    if (typeof window.saveToHistory === 'function') {
      const role = (document.getElementById('cand-jd-text')?.value || '').split('\n')[0].slice(0, 60)
        || 'Resume Analysis';
      const matched = Object.values(data.matched || {}).flat().length;
      const total   = data.total_jd_count || 0;
      const detail  = `${data.kw_pct}% keyword match · ${matched}/${total} skills`;
      window.saveToHistory('candidate', data.score_pct, role, { detail });
    }
  };
})();

// ── HOOK: Save recruiter result to history ──────────
(function() {
  const _origRecruiter = window.renderRecruiterResults || (typeof renderRecruiterResults !== 'undefined' ? renderRecruiterResults : null);
  if (_origRecruiter) {
    window.renderRecruiterResults = function(data) {
      _origRecruiter(data);
      const results = Array.isArray(data) ? data : (data.results || []);
      if (typeof window.saveToHistory === 'function' && results.length) {
        const avg = Math.round(results.reduce((s, r) => s + (r.score_pct || 0), 0) / results.length);
        const role = (document.getElementById('rec-jd-text')?.value || '').split('\n')[0].slice(0, 60)
          || 'Recruiter Screen';
        const detail = `${results.length} candidates screened · Avg ${avg}%`;
        window.saveToHistory('recruiter', avg, role, { detail });
      }
    };
  }
})();

// ── HOOK: Save AI-generated resume to history ───────
(function() {
  const _origDisplay = window.displayImprovedResume || (typeof displayImprovedResume !== 'undefined' ? displayImprovedResume : null);
  if (_origDisplay) {
    window.displayImprovedResume = function(text) {
      _origDisplay(text);
      if (typeof window.saveToHistory === 'function') {
        const jdSnippet = (document.getElementById('cand-jd-text')?.value || '').split('\n')[0].slice(0, 60)
          || 'AI Resume Improvement';
        const scoreRef = typeof lastScorePct !== 'undefined' ? lastScorePct : null;
        window.saveToHistory('ai_resume', scoreRef, jdSnippet, {
          detail: `Improved from ${scoreRef != null ? scoreRef + '% match score' : 'analysis'}`
        });
      }
    };
  }
})();

// ── HISTORY TAB: hide sign-in prompt immediately ────
// When user clicks the History tab, auth.js refreshHistoryIfLoggedIn() handles it.
// This listener ensures the panel shows correctly on first click too.
document.addEventListener('DOMContentLoaded', () => {
  const historyTab = document.querySelector('[data-mode="history"]');
  historyTab?.addEventListener('click', () => {
    // Give auth.js a tick to restore session first
    setTimeout(() => {
      if (typeof refreshHistoryIfLoggedIn === 'function') {
        refreshHistoryIfLoggedIn();
      }
    }, 50);
  });

  // Also hide the static "sign in to continue" prompt on load
  const staticPrompt = document.getElementById('history-login-prompt');
  if (staticPrompt) staticPrompt.classList.add('hidden');
});