export function createRiskSummary(data) {
  const card = document.createElement('div');
  card.className = 'card slide-up stagger-1';
  card.id = 'risk-summary';

  const score = data.riskScore || 0;
  const category = data.riskCategory || 'LOW';
  const circumference = 2 * Math.PI * 80;
  const offset = circumference - (score / 100) * circumference;

  const colorMap = { LOW: '#10b981', MEDIUM: '#f59e0b', HIGH: '#ef4444', CRITICAL: '#ef4444' };
  const strokeColor = colorMap[category] || '#10b981';

  const breakdown = data.allFindings ? {
    visual: data.allFindings.filter(f => f.layer === 'visual').length,
    semantic: data.allFindings.filter(f => f.layer === 'semantic').length,
    crossref: data.allFindings.filter(f => f.layer === 'crossref').length
  } : { visual: 0, semantic: 0, crossref: 0 };

  const layerBreakdown = data.layers ? `
    <div class="layer-bars" style="margin-top:20px;">
      ${makeLayerBar('📷 Visual Forensics', breakdown.visual * 12, breakdown.visual)}
      ${makeLayerBar('📝 Semantic Logic', breakdown.semantic * 15, breakdown.semantic)}
      ${makeLayerBar('🔍 Cross-Reference', breakdown.crossref * 15, breakdown.crossref)}
    </div>
  ` : '';

  card.innerHTML = `
    <div class="card__header">
      <div class="card__title">🎯 Risk Assessment</div>
      <span class="risk-badge risk-badge--${category}">${category}</span>
    </div>
    <div class="card__body">
      <div class="risk-gauge">
        <div class="risk-gauge__circle">
          <svg class="risk-gauge__svg" viewBox="0 0 180 180">
            <circle class="risk-gauge__bg" cx="90" cy="90" r="80" />
            <circle class="risk-gauge__fill" cx="90" cy="90" r="80"
              stroke="${strokeColor}"
              stroke-dasharray="${circumference}"
              stroke-dashoffset="${offset}"
              id="risk-gauge-fill" />
          </svg>
          <div class="risk-gauge__value">
            <span class="risk-gauge__number" style="color:${strokeColor}" id="risk-score-num">0</span>
            <span class="risk-gauge__label">Risk Score</span>
          </div>
        </div>
      </div>
      ${layerBreakdown}
    </div>
  `;

  // Animate score count-up
  setTimeout(() => {
    const numEl = card.querySelector('#risk-score-num');
    if (numEl) animateNumber(numEl, 0, score, 1500);
  }, 300);

  return card;
}

function makeLayerBar(name, score, count) {
  const s = Math.min(100, score);
  const cls = s > 50 ? 'high' : s > 20 ? 'med' : 'low';
  return `
    <div class="layer-bar">
      <div class="layer-bar__header">
        <span class="layer-bar__name">${name}</span>
        <span class="layer-bar__score">${count} finding${count !== 1 ? 's' : ''}</span>
      </div>
      <div class="layer-bar__track">
        <div class="layer-bar__fill layer-bar__fill--${cls}" style="width:${s}%"></div>
      </div>
    </div>
  `;
}

function animateNumber(el, from, to, duration) {
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(from + (to - from) * ease);
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function createRiskSummaryText(data) {
  const card = document.createElement('div');
  card.className = 'card slide-up stagger-2';
  card.id = 'risk-summary-text';
  card.innerHTML = `
    <div class="card__header">
      <div class="card__title">📋 Risk Summary</div>
    </div>
    <div class="card__body">
      <div class="risk-summary__text">${data.riskSummary || 'No summary available.'}</div>
    </div>
  `;
  return card;
}
