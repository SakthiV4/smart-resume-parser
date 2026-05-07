// ─── State ───────────────────────────────────────────────────────────
let selectedFiles = [];
let parsedCandidates = [];

// ─── DOM Refs ─────────────────────────────────────────────────────────
const dropZone      = document.getElementById('drop-zone');
const fileInput     = document.getElementById('file-input');
const fileQueue     = document.getElementById('file-queue');
const fileList      = document.getElementById('file-list');
const queueCount    = document.getElementById('queue-count');
const clearQueueBtn = document.getElementById('clear-queue-btn');
const parseBtn      = document.getElementById('parse-btn');
const progressWrap  = document.getElementById('progress-wrap');
const progressBar   = document.getElementById('progress-bar');
const progressLabel = document.getElementById('progress-label');
const resultsSection= document.getElementById('results-section');
const resultsGrid   = document.getElementById('results-grid');
const rankSection   = document.getElementById('rank-section');
const exportBtn     = document.getElementById('export-btn');
const clearResBtn   = document.getElementById('clear-results-btn');
const rankBtn       = document.getElementById('rank-btn');
const rankPanel     = document.getElementById('rank-results-panel');
const rankList      = document.getElementById('rank-list');
const jobSkillsWrap = document.getElementById('job-skills-wrap');
const jobDesc       = document.getElementById('job-desc');
const toast         = document.getElementById('toast');
const modalOverlay  = document.getElementById('modal-overlay');
const modalContent  = document.getElementById('modal-content');
const modalClose    = document.getElementById('modal-close');
const statParsed    = document.getElementById('stat-parsed');

// ─── Drag & Drop ──────────────────────────────────────────────────────
['dragenter','dragover'].forEach(e => {
  dropZone.addEventListener(e, ev => { ev.preventDefault(); dropZone.classList.add('drag-over'); });
});
['dragleave','drop'].forEach(e => {
  dropZone.addEventListener(e, ev => { ev.preventDefault(); dropZone.classList.remove('drag-over'); });
});
dropZone.addEventListener('drop', ev => addFiles(ev.dataTransfer.files));
dropZone.addEventListener('click', e => {
  if (e.target.id !== 'browse-btn') fileInput.click();
});
fileInput.addEventListener('change', () => addFiles(fileInput.files));

function addFiles(fileListObj) {
  Array.from(fileListObj).forEach(f => {
    const ext = f.name.split('.').pop().toLowerCase();
    if (!['pdf','docx'].includes(ext)) {
      showToast(`${f.name}: unsupported format`, 'error'); return;
    }
    if (!selectedFiles.find(sf => sf.name === f.name)) selectedFiles.push(f);
  });
  renderFileQueue();
}

function renderFileQueue() {
  fileList.innerHTML = '';
  selectedFiles.forEach((f, i) => {
    const div = document.createElement('div');
    div.className = 'file-item';
    div.innerHTML = `
      <span class="file-item-icon">${f.name.endsWith('.pdf') ? '📄' : '📝'}</span>
      <span class="file-item-name">${f.name}</span>
      <span class="file-item-size">${formatBytes(f.size)}</span>
      <button class="file-item-remove" data-idx="${i}">✕</button>
    `;
    fileList.appendChild(div);
  });
  fileList.querySelectorAll('.file-item-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedFiles.splice(+btn.dataset.idx, 1);
      renderFileQueue();
    });
  });
  queueCount.textContent = `${selectedFiles.length} file${selectedFiles.length !== 1 ? 's' : ''} selected`;
  fileQueue.style.display = selectedFiles.length ? 'block' : 'none';
}

clearQueueBtn.addEventListener('click', () => {
  selectedFiles = []; renderFileQueue();
});

// ─── Parse ────────────────────────────────────────────────────────────
parseBtn.addEventListener('click', async () => {
  if (!selectedFiles.length) return;

  const formData = new FormData();
  selectedFiles.forEach(f => formData.append('files', f));

  parseBtn.disabled = true;
  progressWrap.style.display = 'block';
  animateProgress();

  try {
    const res = await fetch('/api/parse', { method: 'POST', body: formData });
    const data = await res.json();

    progressBar.style.width = '100%';
    progressLabel.textContent = 'Done!';

    setTimeout(() => {
      progressWrap.style.display = 'none';
      progressBar.style.width = '0%';
    }, 800);

    data.results.forEach(r => {
      if (!parsedCandidates.find(c => c.filename === r.filename)) {
        parsedCandidates.push(r);
      }
    });

    renderResults();
    selectedFiles = []; renderFileQueue();
    showToast(`✅ Parsed ${data.results.length} resume(s)`, 'success');
  } catch(e) {
    showToast('Parse failed: ' + e.message, 'error');
  } finally {
    parseBtn.disabled = false;
  }
});

function animateProgress() {
  let w = 0;
  const iv = setInterval(() => {
    w += Math.random() * 8;
    if (w > 85) { clearInterval(iv); return; }
    progressBar.style.width = w + '%';
    progressLabel.textContent = `Parsing... ${Math.round(w)}%`;
  }, 200);
}

// ─── Render Results ───────────────────────────────────────────────────
function renderResults() {
  if (!parsedCandidates.length) {
    resultsSection.style.display = 'none';
    rankSection.style.display = 'none';
    return;
  }
  resultsSection.style.display = 'block';
  rankSection.style.display = 'block';
  statParsed.textContent = parsedCandidates.length;

  resultsGrid.innerHTML = '';
  parsedCandidates.forEach((c, i) => renderCard(c, i));

  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderCard(c, i) {
  const card = document.createElement('div');
  card.className = 'result-card' + (c.error ? ' error-card' : '');

  const initials = c.name
    ? c.name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()
    : '?';

  const skills = Array.isArray(c.skills) ? c.skills : [];
  const displaySkills = skills.slice(0, 6);
  const extraSkills = skills.length > 6 ? `+${skills.length - 6}` : '';

  card.innerHTML = `
    <div class="card-header">
      <div class="card-avatar">${c.error ? '⚠️' : initials}</div>
      <div class="card-meta">
        <div class="card-name">${c.name || (c.error ? 'Parse Error' : 'Unknown')}</div>
      </div>
      <div class="card-filename">${c.filename}</div>
    </div>
    ${c.error ? '' : `
    <div class="card-fields">
      <div class="field-row">
        <span class="field-key">Experience</span>
        <span class="field-val">${c.total_experience != null
          ? `<span class="exp-badge">⏱ ${c.total_experience} mo</span>` : '—'}</span>
      </div>
      <div class="field-row">
        <span class="field-key">College</span>
        <span class="field-val">${(Array.isArray(c.college_name) ? c.college_name.join(', ') : c.college_name) || '—'}</span>
      </div>
      <div class="field-row">
        <span class="field-key">Degree</span>
        <span class="field-val">${(Array.isArray(c.degree) ? c.degree[0] : c.degree) || '—'}</span>
      </div>
    </div>
    <div class="skills-wrap">
      ${displaySkills.map(s => `<span class="skill-tag">${s}</span>`).join('')}
      ${extraSkills ? `<span class="skill-tag" style="opacity:0.6">${extraSkills} more</span>` : ''}
    </div>
    <div class="card-footer">
      <span class="card-pages">${c.no_of_pages} page${c.no_of_pages > 1 ? 's' : ''}</span>
      <span class="card-parsed">${c.parsed_at}</span>
    </div>
    `}
  `;

  if (!c.error) {
    card.addEventListener('click', () => openModal(c));
  }
  resultsGrid.appendChild(card);
}

// ─── Modal ────────────────────────────────────────────────────────────
function openModal(c) {
  const skills = Array.isArray(c.skills) ? c.skills : [];
  const designation = Array.isArray(c.designation) ? c.designation : [];
  const companies = Array.isArray(c.company_names) ? c.company_names : [];
  const experience = Array.isArray(c.experience) ? c.experience : [];

  modalContent.innerHTML = `
    <div class="modal-name">${c.name || 'Unknown'}</div>
    <div class="modal-section">
      <h4>Contact</h4>
      <div class="modal-kv"><span class="modal-k">Email</span><span class="modal-v">${c.email || '—'}</span></div>
      <div class="modal-kv"><span class="modal-k">Phone</span><span class="modal-v">${c.mobile_number || '—'}</span></div>
    </div>
    <div class="modal-section">
      <h4>Education</h4>
      <div class="modal-kv"><span class="modal-k">College</span><span class="modal-v">${(Array.isArray(c.college_name) ? c.college_name.join(', ') : c.college_name) || '—'}</span></div>
      <div class="modal-kv"><span class="modal-k">Degree</span><span class="modal-v">${(Array.isArray(c.degree) ? c.degree.join(', ') : c.degree) || '—'}</span></div>
    </div>
    <div class="modal-section">
      <h4>Experience</h4>
      <div class="modal-kv"><span class="modal-k">Total</span><span class="modal-v">${c.total_experience != null ? c.total_experience + ' months' : '—'}</span></div>
      <div class="modal-kv"><span class="modal-k">Designations</span><span class="modal-v">${designation.join(', ') || '—'}</span></div>
      <div class="modal-kv"><span class="modal-k">Companies</span><span class="modal-v">${companies.join(', ') || '—'}</span></div>
    </div>
    ${experience.length ? `
    <div class="modal-section">
      <h4>Experience Details</h4>
      <ul class="exp-list">
        ${experience.slice(0,8).map(e => `<li>${e}</li>`).join('')}
      </ul>
    </div>` : ''}
    <div class="modal-section">
      <h4>Skills (${skills.length})</h4>
      <div class="skills-wrap">
        ${skills.map(s => `<span class="skill-tag">${s}</span>`).join('')}
      </div>
    </div>
    <div class="modal-section" style="margin-top:1rem;font-size:0.78rem;color:var(--text3);">
      File: ${c.filename} &nbsp;·&nbsp; ${c.no_of_pages} page(s) &nbsp;·&nbsp; Parsed: ${c.parsed_at}
    </div>
  `;
  modalOverlay.style.display = 'flex';
}

modalClose.addEventListener('click', () => { modalOverlay.style.display = 'none'; });
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) modalOverlay.style.display = 'none'; });

// ─── Export ───────────────────────────────────────────────────────────
exportBtn.addEventListener('click', async () => {
  if (!parsedCandidates.length) return;
  try {
    const res = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidates: parsedCandidates })
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'parsed-resumes.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('✅ CSV exported!', 'success');
  } catch(e) { showToast('Export error: ' + e.message, 'error'); }
});

// ─── Clear Results ────────────────────────────────────────────────────
clearResBtn.addEventListener('click', async () => {
  parsedCandidates = [];
  await fetch('/api/clear', { method: 'POST' });
  renderResults();
  rankPanel.style.display = 'none';
  showToast('Results cleared', '');
});

// ─── Rank ─────────────────────────────────────────────────────────────
rankBtn.addEventListener('click', async () => {
  const desc = jobDesc.value.trim();
  if (!desc) { showToast('Please enter a job description', 'error'); return; }
  if (!parsedCandidates.length) { showToast('Parse some resumes first', 'error'); return; }

  rankBtn.disabled = true;
  rankBtn.textContent = 'Ranking...';

  try {
    const res = await fetch('/api/rank', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_description: desc, candidates: parsedCandidates })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    renderRanked(data.ranked, data.job_skills);
    showToast('🏆 Candidates ranked!', 'success');
  } catch(e) { showToast('Rank error: ' + e.message, 'error'); }
  finally {
    rankBtn.disabled = false;
    rankBtn.innerHTML = '<span class="btn-icon">🏆</span> Rank Candidates';
  }
});

function renderRanked(ranked, jobSkills) {
  rankPanel.style.display = 'block';

  jobSkillsWrap.innerHTML = `
    <p style="font-size:0.75rem;color:var(--text3);margin-bottom:6px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">
      Job Skills Detected (${jobSkills.length})
    </p>
    ${jobSkills.map(s => `<span class="job-skill-chip">${s}</span>`).join('')}
  `;

  rankList.innerHTML = '';
  ranked.forEach((c, i) => {
    const scoreClass = c.score >= 60 ? 'score-high' : c.score >= 30 ? 'score-mid' : 'score-low';
    const matched = c.matched_skills || [];
    const div = document.createElement('div');
    div.className = 'rank-item';
    div.innerHTML = `
      <span class="rank-number">#${i+1}</span>
      <div class="score-badge ${scoreClass}">${c.score}%</div>
      <div class="rank-item-info">
        <div class="rank-name">${c.name || c.filename}</div>
        <div class="rank-matched">
          ${matched.slice(0,5).map(s => `<span class="skill-tag matched">${s}</span>`).join('')}
          ${matched.length > 5 ? `<span class="skill-tag" style="opacity:0.5">+${matched.length-5}</span>` : ''}
          ${!matched.length ? `<span style="font-size:0.75rem;color:var(--text3);">No matching skills</span>` : ''}
        </div>
      </div>
    `;
    div.addEventListener('click', () => openModal(c));
    rankList.appendChild(div);
  });

  rankPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ─── Toast ────────────────────────────────────────────────────────────
let toastTimer;
function showToast(msg, type = '') {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  toastTimer = setTimeout(() => { toast.classList.remove('show'); }, 3500);
}

// ─── Utils ────────────────────────────────────────────────────────────
function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024*1024) return (bytes/1024).toFixed(1) + ' KB';
  return (bytes/1024/1024).toFixed(1) + ' MB';
}
