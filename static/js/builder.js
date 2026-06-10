/* ═══════════════════════════════════════════════════
   ResuMatch — Resume Builder  (Updated)
   - Photo / profile picture upload
   - Download as HTML (print-ready)
   - Download as DOCX (via docx.js CDN)
   - Download as PDF (via browser print)
   ═══════════════════════════════════════════════════ */

let profilePhotoDataURL = null; // base64 data URL of uploaded photo

document.addEventListener('DOMContentLoaded', () => {
  const genBtn = document.getElementById('generate-resume-btn');
  if (genBtn) genBtn.addEventListener('click', () => showDownloadOptions());

  document.getElementById('panel-builder')?.addEventListener('input', updatePreview);

  // Format toggle
  const fmtClean  = document.getElementById('fmt-clean');
  const fmtModern = document.getElementById('fmt-modern');
  if (fmtClean)  fmtClean.addEventListener('click',  () => setFormat('clean'));
  if (fmtModern) fmtModern.addEventListener('click',  () => setFormat('modern'));

  // Photo upload
  initPhotoUpload();

  // Download option buttons (injected by showDownloadOptions)
  document.addEventListener('click', e => {
    if (e.target.closest('#dl-html-btn'))  downloadHTML();
    if (e.target.closest('#dl-pdf-btn'))   downloadPDF();
    if (e.target.closest('#dl-docx-btn'))  downloadDOCX();
  });

  console.log('✅ builder.js loaded');
});

// ── PHOTO UPLOAD ────────────────────────────────────
function initPhotoUpload() {
  const photoInput   = document.getElementById('rb-photo-input');
  const photoPreview = document.getElementById('rb-photo-preview');
  const photoRemove  = document.getElementById('rb-photo-remove');
  const photoZone    = document.getElementById('rb-photo-zone');

  if (!photoInput) return;

  // Click on zone opens file picker
  photoZone?.addEventListener('click', () => photoInput.click());

  // Drag and drop on zone
  photoZone?.addEventListener('dragover', e => { e.preventDefault(); photoZone.classList.add('drag-over'); });
  photoZone?.addEventListener('dragleave', () => photoZone.classList.remove('drag-over'));
  photoZone?.addEventListener('drop', e => {
    e.preventDefault();
    photoZone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) loadPhoto(file);
  });

  photoInput.addEventListener('change', function() {
    if (this.files[0]) loadPhoto(this.files[0]);
  });

  photoRemove?.addEventListener('click', e => {
    e.stopPropagation();
    profilePhotoDataURL = null;
    if (photoPreview) { photoPreview.src = ''; photoPreview.classList.add('hidden'); }
    if (photoZone)    photoZone.classList.remove('has-photo');
    photoInput.value = '';
    updatePreview();
  });
}

function loadPhoto(file) {
  if (!file.type.startsWith('image/')) { alert('Please upload an image file (JPG, PNG, etc.)'); return; }
  if (file.size > 5 * 1024 * 1024)    { alert('Photo must be under 5 MB.'); return; }

  const reader = new FileReader();
  reader.onload = e => {
    profilePhotoDataURL = e.target.result;
    const preview = document.getElementById('rb-photo-preview');
    const zone    = document.getElementById('rb-photo-zone');
    if (preview) { preview.src = profilePhotoDataURL; preview.classList.remove('hidden'); }
    if (zone)    zone.classList.add('has-photo');
    updatePreview();
  };
  reader.readAsDataURL(file);
}

// ── FORMAT ─────────────────────────────────────────
let currentFormat = 'clean';

function setFormat(fmt) {
  currentFormat = fmt;
  document.getElementById('fmt-clean')?.classList.toggle('active',  fmt === 'clean');
  document.getElementById('fmt-modern')?.classList.toggle('active', fmt === 'modern');
  updatePreview();
}
window.setFormat = setFormat;

// ── DYNAMIC SECTIONS ───────────────────────────────
function addExperience() {
  const list = document.getElementById('exp-list');
  const id   = Date.now();
  const div  = document.createElement('div');
  div.className = 'dynamic-item';
  div.id = `exp-${id}`;
  div.innerHTML = `
    <button class="remove-item-btn" onclick="removeItem('exp-${id}')">✕ Remove</button>
    <div class="builder-grid-2">
      <div class="form-group"><label>Job Title</label>
        <input type="text" class="form-input" placeholder="Software Engineer" data-field="exp-title"></div>
      <div class="form-group"><label>Company</label>
        <input type="text" class="form-input" placeholder="Google" data-field="exp-company"></div>
      <div class="form-group"><label>Start Date</label>
        <input type="text" class="form-input" placeholder="Jan 2023" data-field="exp-start"></div>
      <div class="form-group"><label>End Date</label>
        <input type="text" class="form-input" placeholder="Present" data-field="exp-end"></div>
    </div>
    <div class="form-group"><label>Description</label>
      <textarea class="input-textarea short-ta" placeholder="• Led a team of 5 engineers to deliver..." data-field="exp-desc"></textarea>
    </div>`;
  list.appendChild(div);
}
window.addExperience = addExperience;

function addEducation() {
  const list = document.getElementById('edu-list');
  const id   = Date.now();
  const div  = document.createElement('div');
  div.className = 'dynamic-item';
  div.id = `edu-${id}`;
  div.innerHTML = `
    <button class="remove-item-btn" onclick="removeItem('edu-${id}')">✕ Remove</button>
    <div class="builder-grid-2">
      <div class="form-group"><label>Degree</label>
        <input type="text" class="form-input" placeholder="BS Computer Science" data-field="edu-degree"></div>
      <div class="form-group"><label>Institution</label>
        <input type="text" class="form-input" placeholder="UET Lahore" data-field="edu-school"></div>
      <div class="form-group"><label>Year</label>
        <input type="text" class="form-input" placeholder="2022 – 2026" data-field="edu-year"></div>
      <div class="form-group"><label>GPA / Grade</label>
        <input type="text" class="form-input" placeholder="3.8 / 4.0" data-field="edu-gpa"></div>
    </div>`;
  list.appendChild(div);
}
window.addEducation = addEducation;

function addProject() {
  const list = document.getElementById('proj-list');
  const id   = Date.now();
  const div  = document.createElement('div');
  div.className = 'dynamic-item';
  div.id = `proj-${id}`;
  div.innerHTML = `
    <button class="remove-item-btn" onclick="removeItem('proj-${id}')">✕ Remove</button>
    <div class="builder-grid-2">
      <div class="form-group"><label>Project Name</label>
        <input type="text" class="form-input" placeholder="ResuMatch" data-field="proj-name"></div>
      <div class="form-group"><label>Technologies</label>
        <input type="text" class="form-input" placeholder="Python, Flask, spaCy" data-field="proj-tech"></div>
    </div>
    <div class="form-group"><label>Description</label>
      <textarea class="input-textarea short-ta" placeholder="AI-powered resume screening tool..." data-field="proj-desc"></textarea>
    </div>`;
  list.appendChild(div);
}
window.addProject = addProject;

function addCert() {
  const list = document.getElementById('cert-list');
  const id   = Date.now();
  const div  = document.createElement('div');
  div.className = 'dynamic-item';
  div.id = `cert-${id}`;
  div.innerHTML = `
    <button class="remove-item-btn" onclick="removeItem('cert-${id}')">✕ Remove</button>
    <div class="builder-grid-2">
      <div class="form-group"><label>Title</label>
        <input type="text" class="form-input" placeholder="AWS Certified Developer" data-field="cert-title"></div>
      <div class="form-group"><label>Issuer / Year</label>
        <input type="text" class="form-input" placeholder="Amazon · 2024" data-field="cert-issuer"></div>
    </div>`;
  list.appendChild(div);
}
window.addCert = addCert;

function removeItem(id) {
  document.getElementById(id)?.remove();
  updatePreview();
}
window.removeItem = removeItem;

// ── COLLECT DATA ────────────────────────────────────
function collectFormData() {
  const val = id => (document.getElementById(id)?.value || '').trim();

  const experiences = [];
  document.querySelectorAll('#exp-list .dynamic-item').forEach(item => {
    experiences.push({
      title:   item.querySelector('[data-field="exp-title"]')?.value  || '',
      company: item.querySelector('[data-field="exp-company"]')?.value || '',
      start:   item.querySelector('[data-field="exp-start"]')?.value   || '',
      end:     item.querySelector('[data-field="exp-end"]')?.value     || '',
      desc:    item.querySelector('[data-field="exp-desc"]')?.value    || '',
    });
  });

  const education = [];
  document.querySelectorAll('#edu-list .dynamic-item').forEach(item => {
    education.push({
      degree: item.querySelector('[data-field="edu-degree"]')?.value || '',
      school: item.querySelector('[data-field="edu-school"]')?.value || '',
      year:   item.querySelector('[data-field="edu-year"]')?.value   || '',
      gpa:    item.querySelector('[data-field="edu-gpa"]')?.value    || '',
    });
  });

  const projects = [];
  document.querySelectorAll('#proj-list .dynamic-item').forEach(item => {
    projects.push({
      name: item.querySelector('[data-field="proj-name"]')?.value || '',
      tech: item.querySelector('[data-field="proj-tech"]')?.value || '',
      desc: item.querySelector('[data-field="proj-desc"]')?.value || '',
    });
  });

  const certs = [];
  document.querySelectorAll('#cert-list .dynamic-item').forEach(item => {
    certs.push({
      title:  item.querySelector('[data-field="cert-title"]')?.value  || '',
      issuer: item.querySelector('[data-field="cert-issuer"]')?.value || '',
    });
  });

  return {
    name:       val('rb-name'),
    role:       val('rb-role'),
    email:      val('rb-email'),
    phone:      val('rb-phone'),
    location:   val('rb-location'),
    linkedin:   val('rb-linkedin'),
    summary:    val('rb-summary'),
    techSkills: val('rb-tech-skills').split(',').map(s => s.trim()).filter(Boolean),
    softSkills: val('rb-soft-skills').split(',').map(s => s.trim()).filter(Boolean),
    photo:      profilePhotoDataURL || '',
    experiences,
    education,
    projects,
    certs,
  };
}

// ── RENDER PREVIEW ──────────────────────────────────
function updatePreview() {
  const data    = collectFormData();
  const preview = document.getElementById('resume-preview');
  if (!preview) return;

  const hasContent = data.name || data.role || data.email;
  if (!hasContent) {
    preview.innerHTML = `<div class="preview-placeholder"><div style="font-size:3rem;margin-bottom:1rem">📄</div><div>Fill in the form to see your resume preview here</div></div>`;
    return;
  }

  preview.innerHTML = currentFormat === 'clean' ? renderClean(data) : renderModern(data);
}

// ── RENDER CLEAN ────────────────────────────────────
function renderClean(d) {
  const skillsAll = [...d.techSkills, ...d.softSkills];
  const photoHtml = d.photo
    ? `<img src="${d.photo}" alt="Profile" style="width:80px;height:80px;border-radius:50%;object-fit:cover;border:3px solid #4f46e5;flex-shrink:0">`
    : '';

  return `<div class="rv-clean">
    <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
      ${photoHtml}
      <div>
        <div class="rv-name">${esc(d.name) || 'Your Name'}</div>
        <div class="rv-role">${esc(d.role)}</div>
        <div class="rv-contact">
          ${d.email    ? `<span>✉ ${esc(d.email)}</span>` : ''}
          ${d.phone    ? `<span>📞 ${esc(d.phone)}</span>` : ''}
          ${d.location ? `<span>📍 ${esc(d.location)}</span>` : ''}
          ${d.linkedin ? `<span>🔗 ${esc(d.linkedin)}</span>` : ''}
        </div>
      </div>
    </div>
    ${d.summary ? `<hr><div class="rv-section-title">Summary</div><div class="rv-summary">${esc(d.summary)}</div>` : ''}
    ${d.experiences.length ? `<hr><div class="rv-section-title">Experience</div>${d.experiences.map(e => `
      <div class="rv-item">
        <div class="rv-item-title">${esc(e.title)} ${e.company ? `— ${esc(e.company)}` : ''}</div>
        <div class="rv-item-sub">${[e.start, e.end].filter(Boolean).join(' – ')}</div>
        <div class="rv-item-desc">${esc(e.desc)}</div>
      </div>`).join('')}` : ''}
    ${d.education.length ? `<hr><div class="rv-section-title">Education</div>${d.education.map(e => `
      <div class="rv-item">
        <div class="rv-item-title">${esc(e.degree)}</div>
        <div class="rv-item-sub">${esc(e.school)} ${e.year ? `· ${esc(e.year)}` : ''} ${e.gpa ? `· GPA: ${esc(e.gpa)}` : ''}</div>
      </div>`).join('')}` : ''}
    ${skillsAll.length ? `<hr><div class="rv-section-title">Skills</div><div class="rv-skills-wrap">${skillsAll.map(s => `<span class="rv-skill-pill">${esc(s)}</span>`).join('')}</div>` : ''}
    ${d.projects.length ? `<hr><div class="rv-section-title">Projects</div>${d.projects.map(p => `
      <div class="rv-item">
        <div class="rv-item-title">${esc(p.name)} ${p.tech ? `<span style="font-weight:400;color:#64748b">· ${esc(p.tech)}</span>` : ''}</div>
        <div class="rv-item-desc">${esc(p.desc)}</div>
      </div>`).join('')}` : ''}
    ${d.certs.length ? `<hr><div class="rv-section-title">Certifications</div>${d.certs.map(c => `
      <div class="rv-item">
        <div class="rv-item-title">${esc(c.title)}</div>
        <div class="rv-item-sub">${esc(c.issuer)}</div>
      </div>`).join('')}` : ''}
  </div>`;
}

// ── RENDER MODERN ────────────────────────────────────
function renderModern(d) {
  const skillsAll = [...d.techSkills, ...d.softSkills];
  const photoHtml = d.photo
    ? `<img src="${d.photo}" alt="Profile" style="width:80px;height:80px;border-radius:50%;object-fit:cover;border:3px solid #00d4aa;margin-bottom:12px;display:block">`
    : '';

  return `<div class="rv-modern">
    <div class="rv-sidebar">
      <div>
        ${photoHtml}
        <div class="rv-name">${esc(d.name) || 'Your Name'}</div>
        <div class="rv-role">${esc(d.role)}</div>
      </div>
      <div>
        <div class="rv-sidebar-section-title">Contact</div>
        ${d.email    ? `<div class="rv-contact-item">✉ ${esc(d.email)}</div>` : ''}
        ${d.phone    ? `<div class="rv-contact-item">📞 ${esc(d.phone)}</div>` : ''}
        ${d.location ? `<div class="rv-contact-item">📍 ${esc(d.location)}</div>` : ''}
        ${d.linkedin ? `<div class="rv-contact-item">🔗 ${esc(d.linkedin)}</div>` : ''}
      </div>
      ${skillsAll.length ? `<div>
        <div class="rv-sidebar-section-title">Skills</div>
        ${skillsAll.map(s => `<div class="rv-skill-dot"><span style="color:#00d4aa">▸</span>${esc(s)}</div>`).join('')}
      </div>` : ''}
      ${d.education.length ? `<div>
        <div class="rv-sidebar-section-title">Education</div>
        ${d.education.map(e => `<div style="margin-bottom:8px">
          <div style="font-weight:700;font-size:0.75rem;color:#e2e8f0">${esc(e.degree)}</div>
          <div class="rv-contact-item">${esc(e.school)}</div>
          <div class="rv-contact-item">${esc(e.year)} ${e.gpa ? `· ${esc(e.gpa)}` : ''}</div>
        </div>`).join('')}
      </div>` : ''}
      ${d.certs.length ? `<div>
        <div class="rv-sidebar-section-title">Certifications</div>
        ${d.certs.map(c => `<div class="rv-skill-dot"><span style="color:#00d4aa">▸</span>${esc(c.title)}</div>`).join('')}
      </div>` : ''}
    </div>
    <div class="rv-main-col">
      ${d.summary ? `<div class="rv-section-title">Profile</div><p style="font-size:0.78rem;color:#334155;margin-bottom:1.2rem">${esc(d.summary)}</p>` : ''}
      ${d.experiences.length ? `<div class="rv-section-title">Experience</div>${d.experiences.map(e => `
        <div class="rv-item">
          <div class="rv-item-title">${esc(e.title)}</div>
          <div class="rv-item-sub">${esc(e.company)} ${[e.start, e.end].filter(Boolean).length ? `· ${[e.start,e.end].filter(Boolean).join(' – ')}` : ''}</div>
          <div class="rv-item-desc">${esc(e.desc)}</div>
        </div>`).join('')}` : ''}
      ${d.projects.length ? `<div class="rv-section-title" style="margin-top:1rem">Projects</div>${d.projects.map(p => `
        <div class="rv-item">
          <div class="rv-item-title">${esc(p.name)} ${p.tech ? `<span style="font-weight:400;color:#64748b;font-size:0.72rem">· ${esc(p.tech)}</span>` : ''}</div>
          <div class="rv-item-desc">${esc(p.desc)}</div>
        </div>`).join('')}` : ''}
    </div>
  </div>`;
}

function esc(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');
}

// ── DOWNLOAD OPTIONS MODAL ───────────────────────────
function showDownloadOptions() {
  const data = collectFormData();
  if (!data.name) { alert('Please enter your name before generating.'); return; }

  // Save to history
  if (typeof window.saveToHistory === 'function') {
    const role = data.role || 'Resume';
    const detail = [data.email, data.location].filter(Boolean).join(' · ');
    window.saveToHistory('builder', null, `${data.name} — ${role}`, { detail });
  }

  // Remove old modal if exists
  document.getElementById('dl-options-modal')?.remove();

  const modal = document.createElement('div');
  modal.id = 'dl-options-modal';
  modal.style.cssText = `
    position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:9999;
    display:flex;align-items:center;justify-content:center;padding:1rem`;
  modal.innerHTML = `
    <div style="background:#1a1a2e;border:1px solid rgba(255,255,255,0.12);border-radius:18px;
                padding:2rem;max-width:380px;width:100%;text-align:center">
      <div style="font-size:1.1rem;font-weight:800;color:#e2e8f0;margin-bottom:0.4rem">Download Resume</div>
      <div style="font-size:0.82rem;color:#64748b;margin-bottom:1.5rem">Choose your preferred format</div>
      <div style="display:flex;flex-direction:column;gap:0.75rem">
        <button id="dl-pdf-btn" style="${dlBtnStyle('#4f46e5')}">
          📄 Download as PDF
          <span style="font-size:0.72rem;opacity:0.7;display:block">Print-ready, best quality</span>
        </button>
        <button id="dl-docx-btn" style="${dlBtnStyle('#0ea5e9')}">
          📝 Download as DOCX
          <span style="font-size:0.72rem;opacity:0.7;display:block">Editable Word document</span>
        </button>
        <button id="dl-html-btn" style="${dlBtnStyle('#00d4aa')}">
          🌐 Download as HTML
          <span style="font-size:0.72rem;opacity:0.7;display:block">Open in browser, print manually</span>
        </button>
      </div>
      <button onclick="document.getElementById('dl-options-modal').remove()"
        style="margin-top:1.2rem;background:none;border:none;color:#64748b;cursor:pointer;font-size:0.82rem">
        Cancel
      </button>
    </div>`;
  modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);
}

function dlBtnStyle(color) {
  return `background:${color}22;border:1px solid ${color}55;color:#e2e8f0;
    padding:0.75rem 1.25rem;border-radius:10px;cursor:pointer;width:100%;
    font-size:0.9rem;font-weight:600;text-align:left;transition:background 0.2s`;
}

// ── DOWNLOAD HTML ────────────────────────────────────
function downloadHTML() {
  document.getElementById('dl-options-modal')?.remove();
  const data = collectFormData();
  const html = currentFormat === 'clean' ? renderClean(data) : renderModern(data);
  const fullHtml = buildFullHTML(data, html);
  triggerDownload(
    new Blob([fullHtml], { type: 'text/html' }),
    `${data.name.replace(/\s+/g, '_')}_Resume.html`
  );
}

// ── DOWNLOAD PDF ─────────────────────────────────────
function downloadPDF() {
  document.getElementById('dl-options-modal')?.remove();
  const data = collectFormData();
  const html = currentFormat === 'clean' ? renderClean(data) : renderModern(data);
  const fullHtml = buildFullHTML(data, html);

  // Open in new window and trigger print dialog (browser saves as PDF)
  const win = window.open('', '_blank');
  if (!win) { alert('Please allow popups to download PDF.'); return; }
  win.document.write(fullHtml);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
    // win.close(); // Let user close after saving
  }, 600);
}

// ── DOWNLOAD DOCX ────────────────────────────────────
async function downloadDOCX() {
  document.getElementById('dl-options-modal')?.remove();
  const data = collectFormData();

  // Ensure docx library is loaded — inject script tag if not already available
  if (typeof docx === 'undefined') {
    await new Promise((resolve, reject) => {
      // Try local static file first
      const existing = document.querySelector('script[src*="docx.umd"]');
      if (existing) {
        // Script tag exists but library not ready yet — wait for it
        existing.addEventListener('load', resolve);
        existing.addEventListener('error', reject);
        setTimeout(resolve, 3000); // fallback timeout
        return;
      }
      const s = document.createElement('script');
      s.src = '/static/js/docx.umd.js';
      s.onload = resolve;
      s.onerror = () => reject(new Error('Failed to load /static/js/docx.umd.js'));
      document.head.appendChild(s);
    }).catch(err => console.warn('docx inject error:', err));
  }

  // Final wait loop in case load event fires but window.docx isn't assigned yet
  let waited = 0;
  while (typeof docx === 'undefined' && waited < 5000) {
    await new Promise(r => setTimeout(r, 100));
    waited += 100;
  }

  if (typeof docx === 'undefined') {
    alert(
      'DOCX library could not load.\n\n' +
      'FIX: Make sure docx.umd.js is in your static/js/ folder.\n' +
      'You received this file in the last download — place it at:\n' +
      'your_project/static/js/docx.umd.js\n\n' +
      'Then hard-refresh the page (Ctrl+Shift+R).'
    );
    return;
  }

  try {
    const {
      Document, Packer, Paragraph, TextRun, HeadingLevel,
      AlignmentType, BorderStyle, Table, TableRow, TableCell,
      WidthType, ImageRun
    } = docx;

    const children = [];

    // ── Header: name + role ──
    children.push(new Paragraph({
      children: [new TextRun({ text: data.name || 'Your Name', bold: true, size: 40, color: '0F172A' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
    }));

    if (data.role) {
      children.push(new Paragraph({
        children: [new TextRun({ text: data.role, size: 22, color: '4F46E5', bold: true })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 80 },
      }));
    }

    // ── Contact line ──
    const contact = [data.email, data.phone, data.location, data.linkedin].filter(Boolean).join('  |  ');
    if (contact) {
      children.push(new Paragraph({
        children: [new TextRun({ text: contact, size: 18, color: '64748B' })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
      }));
    }

    // Helper: section heading
    const sectionHead = (title) => new Paragraph({
      children: [new TextRun({ text: title.toUpperCase(), bold: true, size: 20, color: '4F46E5' })],
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '4F46E5', space: 4 } },
      spacing: { before: 240, after: 80 },
    });

    // Helper: body text
    const bodyText = (text, opts = {}) => new Paragraph({
      children: [new TextRun({ text: text || '', size: 18, color: '334155', ...opts })],
      spacing: { after: 40 },
    });

    // ── Summary ──
    if (data.summary) {
      children.push(sectionHead('Summary'));
      children.push(bodyText(data.summary));
    }

    // ── Experience ──
    if (data.experiences.length) {
      children.push(sectionHead('Experience'));
      data.experiences.forEach(e => {
        if (e.title || e.company) {
          children.push(new Paragraph({
            children: [
              new TextRun({ text: e.title, bold: true, size: 20, color: '0F172A' }),
              e.company ? new TextRun({ text: `  —  ${e.company}`, size: 18, color: '334155' }) : new TextRun(''),
            ],
            spacing: { after: 20 },
          }));
        }
        if (e.start || e.end) {
          children.push(bodyText(`${[e.start, e.end].filter(Boolean).join(' – ')}`, { color: '94A3B8', italics: true }));
        }
        if (e.desc) children.push(bodyText(e.desc));
        children.push(new Paragraph({ spacing: { after: 80 } }));
      });
    }

    // ── Education ──
    if (data.education.length) {
      children.push(sectionHead('Education'));
      data.education.forEach(e => {
        children.push(new Paragraph({
          children: [new TextRun({ text: e.degree, bold: true, size: 20, color: '0F172A' })],
          spacing: { after: 20 },
        }));
        const sub = [e.school, e.year, e.gpa ? `GPA: ${e.gpa}` : ''].filter(Boolean).join('  ·  ');
        if (sub) children.push(bodyText(sub, { color: '64748B' }));
        children.push(new Paragraph({ spacing: { after: 80 } }));
      });
    }

    // ── Skills ──
    const allSkills = [...data.techSkills, ...data.softSkills];
    if (allSkills.length) {
      children.push(sectionHead('Skills'));
      children.push(bodyText(allSkills.join('  ·  ')));
    }

    // ── Projects ──
    if (data.projects.length) {
      children.push(sectionHead('Projects'));
      data.projects.forEach(p => {
        const title = [p.name, p.tech].filter(Boolean).join('  ·  ');
        children.push(new Paragraph({
          children: [new TextRun({ text: title, bold: true, size: 20, color: '0F172A' })],
          spacing: { after: 20 },
        }));
        if (p.desc) children.push(bodyText(p.desc));
        children.push(new Paragraph({ spacing: { after: 80 } }));
      });
    }

    // ── Certifications ──
    if (data.certs.length) {
      children.push(sectionHead('Certifications'));
      data.certs.forEach(c => {
        children.push(new Paragraph({
          children: [
            new TextRun({ text: c.title, bold: true, size: 20, color: '0F172A' }),
            c.issuer ? new TextRun({ text: `  —  ${c.issuer}`, size: 18, color: '64748B' }) : new TextRun(''),
          ],
          spacing: { after: 60 },
        }));
      });
    }

    const doc = new Document({
      sections: [{ properties: {}, children }],
    });

    const b64 = await Packer.toBase64String(doc);
    const byteChars = atob(b64);
    const byteArr = new Uint8Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) byteArr[i] = byteChars.charCodeAt(i);
    const blob = new Blob([byteArr], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    triggerDownload(blob, `${data.name.replace(/\s+/g, '_')}_Resume.docx`);
  } catch (err) {
    console.error('DOCX generation failed:', err);
    alert('DOCX generation failed: ' + err.message + '\n\nDownloading HTML instead (open in browser → File → Print → Save as PDF).');
    downloadHTML();
  }
}

// ── FULL HTML WRAPPER ────────────────────────────────
function buildFullHTML(data, bodyHtml) {
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<title>${data.name} — Resume</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'DM Sans',sans-serif;background:#fff;color:#1a1a2e}
  .rv-clean{padding:2.5rem;font-size:0.82rem;line-height:1.5;color:#1a1a2e}
  .rv-clean .rv-name{font-size:1.6rem;font-weight:800;color:#0f172a;line-height:1.1}
  .rv-clean .rv-role{font-size:0.9rem;color:#4f46e5;font-weight:600;margin-top:2px}
  .rv-clean .rv-contact{display:flex;flex-wrap:wrap;gap:12px;margin-top:8px;font-size:0.75rem;color:#64748b}
  .rv-clean hr{border:none;border-top:2px solid #4f46e5;margin:16px 0}
  .rv-clean .rv-section-title{font-size:0.72rem;font-weight:800;text-transform:uppercase;letter-spacing:0.12em;color:#4f46e5;margin-bottom:8px}
  .rv-clean .rv-item{margin-bottom:12px}
  .rv-clean .rv-item-title{font-weight:700;font-size:0.85rem;color:#0f172a}
  .rv-clean .rv-item-sub{font-size:0.75rem;color:#64748b;margin-bottom:4px}
  .rv-clean .rv-item-desc{font-size:0.78rem;color:#334155}
  .rv-clean .rv-skills-wrap{display:flex;flex-wrap:wrap;gap:6px}
  .rv-clean .rv-skill-pill{background:#ede9fe;color:#4f46e5;padding:3px 10px;border-radius:12px;font-size:0.72rem;font-weight:600}
  .rv-clean .rv-summary{font-size:0.82rem;color:#334155}
  .rv-modern{display:grid;grid-template-columns:200px 1fr;min-height:800px;font-size:0.8rem}
  .rv-modern .rv-sidebar{background:#0f172a;color:#e2e8f0;padding:2rem 1.2rem;display:flex;flex-direction:column;gap:1.5rem}
  .rv-modern .rv-main-col{padding:2rem}
  .rv-modern .rv-name{font-size:1.1rem;font-weight:800;color:#00d4aa;line-height:1.2}
  .rv-modern .rv-role{font-size:0.75rem;color:#94a3b8;margin-top:4px}
  .rv-modern .rv-contact-item{font-size:0.72rem;color:#94a3b8;margin:3px 0}
  .rv-modern .rv-sidebar-section-title{font-size:0.65rem;text-transform:uppercase;letter-spacing:0.12em;color:#00d4aa;font-weight:800;margin-bottom:8px}
  .rv-modern .rv-skill-dot{display:flex;align-items:center;gap:6px;font-size:0.72rem;color:#cbd5e1;margin:3px 0}
  .rv-modern .rv-section-title{font-size:0.7rem;text-transform:uppercase;letter-spacing:0.1em;color:#4f46e5;font-weight:800;margin-bottom:8px;border-bottom:1px solid #e2e8f0;padding-bottom:4px}
  .rv-modern .rv-item{margin-bottom:14px}
  .rv-modern .rv-item-title{font-weight:700;font-size:0.85rem;color:#0f172a}
  .rv-modern .rv-item-sub{font-size:0.72rem;color:#64748b}
  .rv-modern .rv-item-desc{font-size:0.75rem;color:#334155;margin-top:4px}
  @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>${bodyHtml}</body></html>`;
}

// ── UTILS ────────────────────────────────────────────
function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 2000);
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

// Kept for backwards compat — now replaced by showDownloadOptions()
function generateResume() { showDownloadOptions(); }
window.generateResume = generateResume;