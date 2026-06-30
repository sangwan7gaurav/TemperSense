import './styles/index.css';
import { createHeader } from './components/header.js';
import { createUploadZone } from './components/uploadZone.js';
import { createDocumentViewer } from './components/documentViewer.js';
import { createRiskSummary, createRiskSummaryText } from './components/riskSummary.js';
import { createAnalysisTimeline, createResultsTimeline } from './components/analysisTimeline.js';
import { createFindingsPanel } from './components/findingsPanel.js';
import { analyzeDocument, checkHealth } from './utils/api.js';

const app = document.getElementById('app');

function renderApp() {
  app.innerHTML = '';
  app.appendChild(createHeader());

  const main = document.createElement('main');
  main.className = 'main';
  main.id = 'main-content';
  app.appendChild(main);

  showUploadView(main);
}

function showUploadView(main) {
  main.innerHTML = '';
  const uploadZone = createUploadZone(handleFileSelected);
  main.appendChild(uploadZone);
}

async function handleFileSelected(file) {
  const main = document.getElementById('main-content');
  main.innerHTML = '';

  // Show scanning animation
  const timeline = createAnalysisTimeline();
  main.appendChild(timeline);

  try {
    const data = await analyzeDocument(file);

    // Clear scanning and show results
    if (timeline._clearInterval) timeline._clearInterval();
    main.innerHTML = '';

    // Top bar with filename + new analysis btn
    const topBar = document.createElement('div');
    topBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;';
    topBar.innerHTML = `
      <div>
        <h2 style="font-size:1.25rem;font-weight:700;">Analysis Results</h2>
        <p style="color:var(--text-muted);font-size:0.8rem;">${data.filename} • ${(data.fileSize / 1024).toFixed(1)} KB • ${data.analysisTime}</p>
      </div>
    `;
    const newBtn = document.createElement('button');
    newBtn.className = 'btn-new';
    newBtn.textContent = '+ New Analysis';
    newBtn.addEventListener('click', () => showUploadView(main));
    topBar.appendChild(newBtn);
    main.appendChild(topBar);

    // Dashboard grid
    const dashboard = document.createElement('div');
    dashboard.className = 'dashboard';

    // Risk gauge
    dashboard.appendChild(createRiskSummary(data));

    // Risk summary text
    dashboard.appendChild(createRiskSummaryText(data));

    // Document viewer removed as per user request
    // const viewerWrap = document.createElement('div');
    // viewerWrap.className = 'dashboard__full';
    // viewerWrap.appendChild(createDocumentViewer(data));
    // dashboard.appendChild(viewerWrap);

    // Analysis layers timeline
    dashboard.appendChild(createResultsTimeline(data));

    // Metadata card
    dashboard.appendChild(createMetadataCard(data));

    // Findings panel (full width)
    const findingsWrap = document.createElement('div');
    findingsWrap.className = 'dashboard__full';
    findingsWrap.appendChild(createFindingsPanel(data));
    dashboard.appendChild(findingsWrap);

    main.appendChild(dashboard);

  } catch (error) {
    if (timeline._clearInterval) timeline._clearInterval();
    main.innerHTML = `
      <div class="card fade-in" style="text-align:center;padding:48px;">
        <div style="font-size:48px;margin-bottom:16px;">❌</div>
        <h3 style="margin-bottom:8px;">Analysis Failed</h3>
        <p style="color:var(--text-secondary);margin-bottom:24px;">${error.message}</p>
        <button class="btn-new" id="retry-btn">Try Again</button>
      </div>
    `;
    document.getElementById('retry-btn')?.addEventListener('click', () => showUploadView(main));
  }
}

function createMetadataCard(data) {
  const meta = data.layers?.visualForensics?.metadata || {};
  const card = document.createElement('div');
  card.className = 'card slide-up stagger-3';
  card.id = 'metadata-card';

  const items = [
    ['Author', meta.author || 'Unknown'],
    ['Creator', meta.creator || 'Unknown'],
    ['Producer', meta.producer || 'Unknown'],
    ['Pages', meta.pageCount || 'N/A'],
    ['Created', meta.creationDate ? new Date(meta.creationDate).toLocaleDateString() : 'Unknown'],
    ['Modified', meta.modificationDate ? new Date(meta.modificationDate).toLocaleDateString() : 'Unknown'],
    ['File Size', `${((meta.fileSize || data.fileSize || 0) / 1024).toFixed(1)} KB`],
    ['PDF Version', meta.pdfVersion || 'N/A']
  ];

  card.innerHTML = `
    <div class="card__header">
      <div class="card__title">📎 Document Metadata</div>
    </div>
    <div class="card__body">
      <div class="meta-grid">
        ${items.map(([label, value]) => `
          <div class="meta-item">
            <div class="meta-item__label">${label}</div>
            <div class="meta-item__value">${value}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  return card;
}

// Init
renderApp();

// Health check
checkHealth().then(ok => {
  const dot = document.querySelector('.header__status');
  if (dot && !ok) {
    dot.innerHTML = '<span class="header__status-dot" style="background:var(--danger)"></span>Engine Offline';
    dot.style.borderColor = 'rgba(239,68,68,0.3)';
    dot.style.background = 'rgba(239,68,68,0.1)';
    dot.style.color = 'var(--danger)';
  }
});
