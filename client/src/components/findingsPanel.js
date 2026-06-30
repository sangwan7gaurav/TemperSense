export function createFindingsPanel(data) {
  const card = document.createElement('div');
  card.className = 'card slide-up stagger-4';
  card.id = 'findings-panel';

  const findings = data.allFindings || [];
  const layers = ['all', 'visual', 'semantic', 'crossref'];
  const severities = ['all', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  const layerLabels = { all: 'All Layers', visual: '📷 Visual', semantic: '📝 Semantic', crossref: '🔍 Cross-Ref' };
  const sevLabels = { all: 'All', CRITICAL: '🔴 Critical', HIGH: '🟠 High', MEDIUM: '🟡 Medium', LOW: '🔵 Low' };

  card.innerHTML = `
    <div class="card__header">
      <div class="card__title">🔎 Detailed Findings</div>
      <span style="font-size:0.75rem;color:var(--text-muted)">${findings.length} total</span>
    </div>
    <div class="filters" id="findings-filters">
      ${layers.map(l => `<button class="filter-btn ${l === 'all' ? 'filter-btn--active' : ''}" data-filter="layer" data-value="${l}">${layerLabels[l]}</button>`).join('')}
      <span style="width:1px;background:var(--border-glass);margin:0 4px;"></span>
      ${severities.map(s => `<button class="filter-btn ${s === 'all' ? 'filter-btn--active' : ''}" data-filter="severity" data-value="${s}">${sevLabels[s]}</button>`).join('')}
    </div>
    <div class="card__body">
      <div class="findings" id="findings-list">
        ${findings.length === 0 ? '<p style="color:var(--text-muted);text-align:center;padding:20px;">No findings to display.</p>' : ''}
        ${findings.map(f => renderFinding(f)).join('')}
      </div>
    </div>
  `;

  // Filter logic
  setTimeout(() => {
    let activeLayer = 'all';
    let activeSeverity = 'all';
    const filterBtns = card.querySelectorAll('.filter-btn');
    const list = card.querySelector('#findings-list');

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const filterType = btn.dataset.filter;
        const value = btn.dataset.value;
        
        filterBtns.forEach(b => {
          if (b.dataset.filter === filterType) b.classList.remove('filter-btn--active');
        });
        btn.classList.add('filter-btn--active');

        if (filterType === 'layer') activeLayer = value;
        if (filterType === 'severity') activeSeverity = value;

        const filtered = findings.filter(f => {
          const layerMatch = activeLayer === 'all' || f.layer === activeLayer;
          const sevMatch = activeSeverity === 'all' || f.severity === activeSeverity;
          return layerMatch && sevMatch;
        });

        list.innerHTML = filtered.length === 0
          ? '<p style="color:var(--text-muted);text-align:center;padding:20px;">No findings match the selected filters.</p>'
          : filtered.map(f => renderFinding(f)).join('');
      });
    });
  }, 100);

  return card;
}

function renderFinding(f) {
  const layerLabel = { visual: 'VISUAL', semantic: 'SEMANTIC', crossref: 'CROSS-REF' }[f.layer] || f.layer;
  return `
    <div class="finding-card finding-card--${f.severity}">
      <div class="finding-card__header">
        <span class="finding-card__severity finding-card__severity--${f.severity}">${f.severity}</span>
        <span class="finding-card__layer">${layerLabel}</span>
      </div>
      <div class="finding-card__title">${f.title || 'Finding'}</div>
      <div class="finding-card__desc">${f.description || ''}</div>
    </div>
  `;
}
