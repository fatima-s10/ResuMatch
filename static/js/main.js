/* ═══════════════════════════════════════════════════
   ResuMatch — Main JS
   ═══════════════════════════════════════════════════ */

// ── STATE ──────────────────────────────────────────
let currentMode = 'candidate';
let recruiterResults = [];
let scoreRingChart   = null;
let donutChartInst   = null;
let radarChartInst   = null;
let barChartInst     = null;

// ── INIT ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initNavTabs();
  initInputToggles();   // file / paste toggles only (not builder format buttons)
  initDropzones();
  initFileInputs();
  initAnalyzeButtons();
  initExportBtn();
  addErrorBanner();     // inline error div instead of alert()
});

// ── NAV TABS ───────────────────────────────────────
function initNavTabs() {
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => showMode(tab.dataset.mode));
  });
}

// ── SHOW MODE (also called from hero CTA buttons) ──
function showMode(mode) {
  currentMode = mode;

  document.querySelectorAll('.nav-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.mode === mode));

  document.querySelectorAll('.mode-panel').forEach(p => {
    p.classList.remove('active');
    p.classList.add('hidden');
  });

  const panel = document.getElementById(`panel-${mode}`);
  if (panel) {
    panel.classList.remove('hidden');
    panel.classList.add('active');
  }

  document.querySelector('.app-main').scrollIntoView({ behavior: 'smooth' });
}
window.showMode = showMode;

// ── INPUT TOGGLES (File / Paste) ───────────────────
// Only wire up toggle buttons that are inside .input-card-header
function initInputToggles() {
  document.querySelectorAll('.input-card-header .toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.target;
      const type   = btn.dataset.type;
      if (!target) return;  // skip if no target (e.g. format buttons)

      // deactivate siblings in same header
      btn.closest('.input-card-header')
         .querySelectorAll('.toggle-btn')
         .forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const fileArea = document.getElementById(`${target}-file-area`);
      const textArea = document.getElementById(`${target}-text-area`);

      if (type === 'file') {
        fileArea?.classList.remove('hidden');
        textArea?.classList.add('hidden');
      } else {
        fileArea?.classList.add('hidden');
        textArea?.classList.remove('hidden');
      }
    });
  });
}

// ── DROPZONES ──────────────────────────────────────
function initDropzones() {
  document.querySelectorAll('.dropzone').forEach(dz => {
    dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('drag-over'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
    dz.addEventListener('drop', e => {
      e.preventDefault();
      dz.classList.remove('drag-over');
      const inputEl = dz.querySelector('input[type=file]');
      if (!inputEl || !e.dataTransfer.files.length) return;
      const dt = new DataTransfer();
      Array.from(e.dataTransfer.files).forEach(f => dt.items.add(f));
      inputEl.files = dt.files;
      inputEl.dispatchEvent(new Event('change'));
    });
  });
}

// ── FILE INPUTS ────────────────────────────────────
function initFileInputs() {
  document.getElementById('cand-resume-file')?.addEventListener('change', function () {
    if (this.files[0]) showFileChip('cand-resume-chip', this.files[0].name);
  });
  document.getElementById('cand-jd-file')?.addEventListener('change', function () {
    if (this.files[0]) showFileChip('cand-jd-chip', this.files[0].name);
  });
  document.getElementById('rec-jd-file')?.addEventListener('change', function () {
    if (this.files[0]) showFileChip('rec-jd-chip', this.files[0].name);
  });
  document.getElementById('rec-resumes-files')?.addEventListener('change', function () {
    showFileList('rec-file-list', this.files);
  });
}

function showFileChip(chipId, filename) {
  const chip = document.getElementById(chipId);
  if (!chip) return;
  chip.innerHTML = `<span>📎</span> ${filename}
    <span style="margin-left:auto;cursor:pointer;color:var(--text-3)"
          onclick="clearChip('${chipId}')">✕</span>`;
  chip.classList.remove('hidden');
}
function clearChip(chipId) {
  document.getElementById(chipId)?.classList.add('hidden');
}
function showFileList(listId, files) {
  const list = document.getElementById(listId);
  if (!list) return;
  list.innerHTML = Array.from(files).map(f => `
    <div class="file-list-item">
      <span>📄</span> <span>${f.name}</span>
      <span class="remove-file" style="margin-left:auto;cursor:pointer;color:var(--text-3)">✕</span>
    </div>`).join('');
}

// ── ANALYZE BUTTONS ────────────────────────────────
function initAnalyzeButtons() {
  document.getElementById('cand-analyze-btn')?.addEventListener('click', runCandidateAnalysis);
  document.getElementById('rec-analyze-btn')?.addEventListener('click', runRecruiterAnalysis);
}

async function runCandidateAnalysis() {
  hideErrorBanner();

  // Determine which input mode is active for resume
  const resumeFileArea = document.getElementById('cand-resume-file-area');
  const resumeUsingFile = resumeFileArea && !resumeFileArea.classList.contains('hidden');

  const resumeFile = resumeUsingFile ? document.getElementById('cand-resume-file')?.files[0] : null;
  const resumeText = !resumeUsingFile ? (document.getElementById('cand-resume-text')?.value || '') : '';

  // Determine which input mode is active for JD
  const jdFileArea = document.getElementById('cand-jd-file-area');
  const jdUsingFile = jdFileArea && !jdFileArea.classList.contains('hidden');

  const jdFile = jdUsingFile ? document.getElementById('cand-jd-file')?.files[0] : null;
  const jdText = !jdUsingFile ? (document.getElementById('cand-jd-text')?.value || '') : '';

  if (!resumeFile && !resumeText.trim()) {
    showError('Please upload your resume or paste its text.'); return;
  }
  if (!jdFile && !jdText.trim()) {
    showError('Please provide the job description.'); return;
  }

  const formData = new FormData();
  if (resumeFile) formData.append('resume_file', resumeFile);
  else            formData.append('resume_text', resumeText);
  if (jdFile)     formData.append('jd_file', jdFile);
  else            formData.append('jd_text', jdText);

  showLoading(true);
  try {
    const res  = await fetch('/api/candidate', { method: 'POST', body: formData });
    const data = await res.json();
    if (data.error) { showError(data.error); return; }
    renderCandidateResults(data);
  } catch (e) {
    showError('Could not reach the server. Make sure Flask (app.py) is running on port 5000.');
  } finally {
    showLoading(false);
  }
}

async function runRecruiterAnalysis() {
  hideErrorBanner();

  const jdFileArea  = document.getElementById('rec-jd-file-area');
  const jdUsingFile = jdFileArea && !jdFileArea.classList.contains('hidden');
  const jdFile      = jdUsingFile ? document.getElementById('rec-jd-file')?.files[0] : null;
  const jdText      = !jdUsingFile ? (document.getElementById('rec-jd-text')?.value || '') : '';
  const resumeFiles = document.getElementById('rec-resumes-files')?.files;

  if (!jdFile && !jdText.trim()) { showError('Please provide the job description.'); return; }
  if (!resumeFiles?.length)       { showError('Please upload at least one candidate resume.'); return; }

  const formData = new FormData();
  if (jdFile) formData.append('jd_file', jdFile);
  else        formData.append('jd_text', jdText);
  Array.from(resumeFiles).forEach(f => formData.append('resume_files', f));

  showLoading(true);
  try {
    const res  = await fetch('/api/recruiter', { method: 'POST', body: formData });
    const data = await res.json();
    if (data.error) { showError(data.error); return; }
    recruiterResults = data.results;
    renderRecruiterResults(data);
  } catch (e) {
    showError('Could not reach the server. Make sure Flask (app.py) is running on port 5000.');
  } finally {
    showLoading(false);
  }
}

// ── RENDER CANDIDATE RESULTS ───────────────────────
function renderCandidateResults(data) {
  const section = document.getElementById('cand-results');
  section.classList.remove('hidden');
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });

  document.getElementById('cand-timestamp').textContent =
    'Generated at ' + new Date().toLocaleTimeString();

  document.getElementById('score-display').textContent     = data.score_pct + '%';
  document.getElementById('score-label-display').textContent = data.label;
  document.getElementById('kw-pct-display').textContent    = data.kw_pct + '%';
  document.getElementById('kw-count-display').textContent  = `${data.match_count} / ${data.total_jd_count}`;

  document.getElementById('score-display').className = 'score-number ' + getScoreClass(data.score_pct);

  drawScoreRing(data.score_pct, data.color);
  drawDonut(data.donut);
  drawRadar(data.radar);
  renderKeywordBadges(data.matched, data.missing);
  renderExtraSkills(data.extra);
  renderSuggestions(data.suggestions);
}

function getScoreClass(pct) {
  if (pct >= 75) return 'score-excellent';
  if (pct >= 55) return 'score-good';
  if (pct >= 35) return 'score-moderate';
  if (pct >= 20) return 'score-weak';
  return 'score-poor';
}

function drawScoreRing(pct, color) {
  const ctx = document.getElementById('scoreRing').getContext('2d');
  if (scoreRingChart) scoreRingChart.destroy();
  scoreRingChart = new Chart(ctx, {
    type: 'doughnut',
    data: { datasets: [{ data: [pct, 100 - pct],
      backgroundColor: [color, 'rgba(255,255,255,0.05)'],
      borderWidth: 0, borderRadius: 4 }] },
    options: {
      cutout: '78%',
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      animation: { duration: 800, easing: 'easeOutQuart' }
    }
  });
}

function drawDonut(donut) {
  const ctx = document.getElementById('donutChart').getContext('2d');
  if (donutChartInst) donutChartInst.destroy();
  const colors = ['#22d1a0', '#ff5e7d', '#7c6dfa'];
  const labels = ['Matched', 'Missing', 'Extra'];
  donutChartInst = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{
      data: [donut.matched, donut.missing, donut.extra],
      backgroundColor: colors.map(c => c + '33'),
      borderColor: colors, borderWidth: 2, borderRadius: 4 }] },
    options: {
      cutout: '65%',
      plugins: { legend: { display: false },
        tooltip: { callbacks: { label: c => ` ${c.label}: ${c.parsed}` } } },
      animation: { duration: 700 }
    }
  });
  document.getElementById('donut-legend').innerHTML = labels.map((l, i) => `
    <div class="legend-item">
      <div class="legend-dot" style="background:${colors[i]}"></div>${l}
    </div>`).join('');
}

function drawRadar(radar) {
  const ctx = document.getElementById('radarChart').getContext('2d');
  if (radarChartInst) radarChartInst.destroy();
  radarChartInst = new Chart(ctx, {
    type: 'radar',
    data: { labels: radar.categories, datasets: [
      { label: 'Job Description', data: radar.jd,
        borderColor: '#00d4aa', backgroundColor: 'rgba(0,212,170,0.1)',
        borderWidth: 2, pointBackgroundColor: '#00d4aa', pointRadius: 3 },
      { label: 'Your Resume', data: radar.resume,
        borderColor: '#7c6dfa', backgroundColor: 'rgba(124,109,250,0.1)',
        borderWidth: 2, pointBackgroundColor: '#7c6dfa', pointRadius: 3 }
    ]},
    options: {
      scales: { r: {
        grid: { color: 'rgba(255,255,255,0.06)' },
        angleLines: { color: 'rgba(255,255,255,0.06)' },
        pointLabels: { color: '#9ba3b8', font: { size: 9, family: 'DM Sans' } },
        ticks: { display: false, stepSize: 1 }, suggestedMin: 0
      }},
      plugins: { legend: { labels: {
        color: '#9ba3b8', font: { size: 10, family: 'DM Sans' }, boxWidth: 10 }
      }},
      animation: { duration: 700 }
    }
  });
}

function renderKeywordBadges(matched, missing) {
  renderCategoryBadges('matched-badges', matched, 'badge-matched');
  renderCategoryBadges('missing-badges', missing, 'badge-missing');
}

function renderCategoryBadges(containerId, data, badgeClass) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  const cats = Object.keys(data || {});
  if (!cats.length) {
    container.innerHTML = '<span style="color:var(--text-3);font-size:0.82rem">None detected</span>';
    return;
  }
  cats.forEach(cat => {
    const lbl = document.createElement('div');
    lbl.className = 'badge-cat-label';
    lbl.textContent = formatCatLabel(cat);
    container.appendChild(lbl);
    (data[cat] || []).forEach(skill => {
      const b = document.createElement('span');
      b.className = `skill-badge ${badgeClass}`;
      b.textContent = skill;
      container.appendChild(b);
    });
  });
}

function renderExtraSkills(extra) {
  const section   = document.getElementById('extra-section');
  const container = document.getElementById('extra-badges');
  const cats = Object.keys(extra || {});
  if (!cats.length) { section.classList.add('hidden'); return; }
  section.classList.remove('hidden');
  container.innerHTML = '';
  cats.forEach(cat => {
    const lbl = document.createElement('div');
    lbl.className = 'badge-cat-label';
    lbl.textContent = formatCatLabel(cat);
    container.appendChild(lbl);
    (extra[cat] || []).forEach(skill => {
      const b = document.createElement('span');
      b.className = 'skill-badge badge-extra';
      b.textContent = skill;
      container.appendChild(b);
    });
  });
}

function renderSuggestions(suggestions) {
  const list = document.getElementById('suggestions-list');
  list.innerHTML = (suggestions || []).map((s, i) => `
    <div class="suggestion-item">
      <div class="suggestion-num">${i + 1}</div>
      <div>${s}</div>
    </div>`).join('');
}

// ── RENDER RECRUITER RESULTS ───────────────────────
function renderRecruiterResults(data) {
  const section = document.getElementById('rec-results');
  section.classList.remove('hidden');
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const s = data.stats;
  document.getElementById('rec-stats').innerHTML = [
    { label: 'Screened',       value: s.total },
    { label: 'Top Score',      value: s.top_score + '%' },
    { label: 'Avg Score',      value: s.avg_score + '%' },
    { label: 'Strong Matches', value: s.above_50 },
  ].map(x => `<div class="stat-card">
    <div class="stat-label">${x.label}</div>
    <div class="stat-value">${x.value}</div>
  </div>`).join('');

  drawBarChart(data.results);
  renderLeaderboard(data.results);
}

function drawBarChart(results) {
  const canvas = document.getElementById('barChart');
  const ctx    = canvas.getContext('2d');
  if (barChartInst) barChartInst.destroy();
  barChartInst = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: results.map(r => r.name.slice(0, 22)),
      datasets: [{ data: results.map(r => r.score_pct),
        backgroundColor: results.map(r => r.color + 'cc'),
        borderColor: results.map(r => r.color),
        borderWidth: 1, borderRadius: 6 }]
    },
    options: {
      indexAxis: 'y',
      plugins: { legend: { display: false },
        tooltip: { callbacks: { label: c => ` ${c.parsed.x}% — ${results[c.dataIndex].label}` } } },
      scales: {
        x: { max: 115, grid: { color: 'rgba(255,255,255,0.04)' },
             ticks: { color: '#9ba3b8', font: { family: 'DM Sans' } } },
        y: { grid: { display: false },
             ticks: { color: '#e8eaf0', font: { family: 'DM Sans', size: 12 } } }
      },
      animation: { duration: 600 }
    }
  });
}

function renderLeaderboard(results) {
  const lb = document.getElementById('leaderboard');
  lb.innerHTML = '';
  results.forEach((r, i) => {
    const rank      = i + 1;
    const rankClass = rank <= 3 ? `rank-${rank}` : 'rank-other';
    const rankEmoji = { 1: '🥇', 2: '🥈', 3: '🥉' }[rank] || rank;
    const matched   = Object.values(r.matched || {}).flat();
    const missing   = Object.values(r.missing || {}).flat();

    const card = document.createElement('div');
    card.className = 'candidate-card';
    card.innerHTML = `
      <div class="candidate-card-header" onclick="toggleCard(this)">
        <div class="rank-badge ${rankClass}">${rankEmoji}</div>
        <div class="candidate-name">${r.name}</div>
        <div class="candidate-score-pill"
             style="background:${r.color}22;color:${r.color};border:1px solid ${r.color}55">
          ${r.score_pct}%
        </div>
        <div class="candidate-label-pill">${r.label}</div>
        <div class="expand-icon">▼</div>
      </div>
      <div class="candidate-card-body">
        <div>
          <div class="mini-label">✅ Matched Skills</div>
          <div class="mini-badge-group">
            ${matched.length
              ? matched.map(s => `<span class="skill-badge badge-matched">${s}</span>`).join('')
              : '<span style="color:var(--text-3);font-size:0.78rem">None</span>'}
          </div>
        </div>
        <div>
          <div class="mini-label">❌ Missing Skills</div>
          <div class="mini-badge-group">
            ${missing.length
              ? missing.map(s => `<span class="skill-badge badge-missing">${s}</span>`).join('')
              : '<span style="color:var(--text-3);font-size:0.78rem">None</span>'}
          </div>
          <div style="margin-top:10px;font-size:0.75rem;color:var(--text-3)">
            ${r.match_count} of ${r.total_jd_count} JD keywords matched
          </div>
        </div>
      </div>`;
    lb.appendChild(card);
  });
  lb.querySelector('.candidate-card')?.classList.add('expanded');
}

function toggleCard(header) {
  header.closest('.candidate-card').classList.toggle('expanded');
}

// ── EXPORT CSV ─────────────────────────────────────
function initExportBtn() {
  // Use event delegation — button might be hidden initially
  document.addEventListener('click', async e => {
    if (!e.target.closest('#export-csv-btn')) return;
    if (!recruiterResults.length) return;
    try {
      const res  = await fetch('/api/export-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ results: recruiterResults })
      });
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url; a.download = `ResuMatch_Report_${Date.now()}.csv`;
      a.click(); URL.revokeObjectURL(url);
    } catch (_) {
      showError('Export failed — make sure Flask is running.');
    }
  });
}

// ── ERROR BANNER ───────────────────────────────────
function addErrorBanner() {
  const banner = document.createElement('div');
  banner.id = 'error-banner';
  banner.style.cssText = `
    display:none; position:fixed; top:80px; left:50%; transform:translateX(-50%);
    background:#1a0a10; border:1px solid #ff5e7d; color:#ff5e7d;
    padding:12px 24px 12px 18px; border-radius:10px; font-size:0.88rem;
    z-index:999; max-width:520px; text-align:center;
    box-shadow:0 4px 24px rgba(255,94,125,0.2); line-height:1.5;`;
  document.body.appendChild(banner);
}

function showError(msg) {
  showLoading(false);
  const banner = document.getElementById('error-banner');
  if (banner) { banner.textContent = '⚠️ ' + msg; banner.style.display = 'block';
    setTimeout(() => banner.style.display = 'none', 6000); }
}

function hideErrorBanner() {
  const b = document.getElementById('error-banner');
  if (b) b.style.display = 'none';
}

// ── LOADING OVERLAY ────────────────────────────────
function showLoading(show) {
  document.getElementById('loading-overlay')?.classList.toggle('hidden', !show);
}

// ── HELPERS ────────────────────────────────────────
function formatCatLabel(cat) {
  return cat.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}
// ── IMPROVE RESUME (AI - HF via Flask server) ──────
let lastMissingKeywords = [];
let lastScorePct = 0;

const _origRenderCandidateResults = renderCandidateResults;
window.renderCandidateResults = function(data) {
  _origRenderCandidateResults(data);
  document.getElementById('improve-resume-btn')?.classList.remove('hidden');
  document.getElementById('improved-resume-section')?.classList.add('hidden');
  document.getElementById('improved-resume-text').textContent = '';
  lastMissingKeywords = Object.values(data.missing || {}).flat();
  lastScorePct = data.score_pct;
};

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('improve-resume-btn')?.addEventListener('click', runImproveResume);
});

async function runImproveResume() {
  const resumeFileArea = document.getElementById('cand-resume-file-area');
  const resumeUsingFile = resumeFileArea && !resumeFileArea.classList.contains('hidden');
  const resumeFile = resumeUsingFile ? document.getElementById('cand-resume-file')?.files[0] : null;
  const resumeTextRaw = !resumeUsingFile ? (document.getElementById('cand-resume-text')?.value || '') : '';

  const jdFileArea = document.getElementById('cand-jd-file-area');
  const jdUsingFile = jdFileArea && !jdFileArea.classList.contains('hidden');
  const jdFile = jdUsingFile ? document.getElementById('cand-jd-file')?.files[0] : null;
  const jdTextRaw = !jdUsingFile ? (document.getElementById('cand-jd-text')?.value || '') : '';

  let resumeText = resumeTextRaw;
  let jdText = jdTextRaw;

  showImproveLoading(true);

  // Step 1: Extract text from files via local Flask
  if (resumeFile || jdFile) {
    try {
      const fd = new FormData();
      if (resumeFile) fd.append('resume_file', resumeFile);
      else fd.append('resume_text', resumeTextRaw);
      if (jdFile) fd.append('jd_file', jdFile);
      else fd.append('jd_text', jdTextRaw);

      const res = await fetch('/api/extract-text', { method: 'POST', body: fd });
      const extracted = await res.json();
      if (extracted.error) { showError(extracted.error); showImproveLoading(false); return; }
      resumeText = extracted.resume_text;
      jdText = extracted.jd_text;
    } catch (e) {
      showError('Could not extract text from files.');
      showImproveLoading(false);
      return;
    }
  }

  // Step 2: Send to Flask which calls HF API server-side
  try {
    const res = await fetch('/api/improve-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resume_text: resumeText,
        jd_text: jdText,
        missing_keywords: lastMissingKeywords,
        score_pct: lastScorePct
      })
    });
    const data = await res.json();
    if (data.error) { showError('AI Error: ' + data.error); return; }
    displayImprovedResume(data.improved_resume);
  } catch (e) {
    showError('Server error: ' + e.message);
  } finally {
    showImproveLoading(false);
  }
}

function showImproveLoading(show) {
  const section = document.getElementById('improved-resume-section');
  const loading = document.getElementById('improved-resume-loading');
  const text    = document.getElementById('improved-resume-text');
  if (show) {
    section.classList.remove('hidden');
    loading.classList.remove('hidden');
    text.textContent = '';
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    loading.classList.add('hidden');
  }
}

function displayImprovedResume(text) {
  const section = document.getElementById('improved-resume-section');
  const textEl  = document.getElementById('improved-resume-text');
  section.classList.remove('hidden');
  textEl.textContent = text;
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function copyImprovedResume() {
  const text = document.getElementById('improved-resume-text')?.textContent;
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.querySelector('.copy-resume-btn');
    if (btn) { btn.textContent = '✅ Copied!'; setTimeout(() => btn.textContent = '📋 Copy', 2000); }
  });
}

async function downloadImprovedResume() {
  const text = document.getElementById('improved-resume-text')?.textContent;
  if (!text) return;

  // Wait up to 5s for docx library to load (CDN in <head>)
  let waited = 0;
  while (typeof docx === 'undefined' && waited < 5000) {
    await new Promise(r => setTimeout(r, 100));
    waited += 100;
  }
  if (typeof docx === 'undefined') {
    alert('DOCX library failed to load. Check your internet connection and try again.');
    return;
  }

  const { Document, Packer, Paragraph, TextRun, HeadingLevel, BorderStyle } = docx;

  const lines = text.split('\n');
  const children = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      children.push(new Paragraph({ text: '' }));
      continue;
    }

    // Section headers: ALL CAPS lines (SUMMARY, EXPERIENCE, SKILLS etc.)
    const isHeader = /^[A-Z][A-Z\s&\/\-]{3,}$/.test(line);

    if (isHeader) {
      children.push(new Paragraph({
        text: line,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 80 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '00b4a0' } }
      }));
    } else if (/^[•\-\*]/.test(line)) {
      children.push(new Paragraph({
        bullet: { level: 0 },
        children: [new TextRun({ text: line.replace(/^[•\-\*]\s*/, ''), size: 22 })],
        spacing: { after: 40 }
      }));
    } else {
      children.push(new Paragraph({
        children: [new TextRun({ text: line, size: 22 })],
        spacing: { after: 60 }
      }));
    }
  }

  const doc = new Document({
    creator: 'ResuMatch',
    title: 'ATS-Optimized Resume',
    sections: [{
      properties: {
        page: { margin: { top: 720, bottom: 720, left: 900, right: 900 } }
      },
      children
    }]
  });

  const blob = await Packer.toBlob(doc);
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `ResuMatch_Improved_Resume_${Date.now()}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}