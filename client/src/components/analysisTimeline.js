export function createAnalysisTimeline(status = 'pending') {
  const container = document.createElement('div');
  container.className = 'scanning-overlay fade-in';
  container.id = 'analysis-timeline';

  const steps = [
    { icon: '📷', title: 'Visual Forensics', desc: 'Analyzing pixels, metadata & compression...' },
    { icon: '📝', title: 'Semantic Logic', desc: 'Extracting text via OCR & verifying logic...' },
    { icon: '🔍', title: 'Cross-Reference', desc: 'Checking entities against databases...' },
    { icon: '📊', title: 'Risk Engine', desc: 'Computing risk score & generating summary...' }
  ];

  container.innerHTML = `
    <div class="scanning-ring">
      <svg class="scanning-ring__svg" viewBox="0 0 120 120">
        <circle class="scanning-ring__circle" cx="60" cy="60" r="50" />
      </svg>
      <div class="scanning-ring__inner">🔬</div>
    </div>
    <h3 class="scanning__title">Analyzing Document...</h3>
    <p class="scanning__step" id="scanning-step">Initializing forensic engine</p>
    <div class="timeline" id="analysis-steps">
      ${steps.map((s, i) => `
        <div class="timeline__item" id="step-${i}">
          <div class="timeline__dot timeline__dot--${i === 0 ? 'running' : 'pending'}">${s.icon}</div>
          <div class="timeline__content">
            <div class="timeline__title">${s.title}</div>
            <div class="timeline__desc">${s.desc}</div>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  // Animate through steps
  let currentStep = 0;
  const interval = setInterval(() => {
    currentStep++;
    if (currentStep >= steps.length) {
      clearInterval(interval);
      return;
    }
    const prevDot = container.querySelector(`#step-${currentStep - 1} .timeline__dot`);
    const currDot = container.querySelector(`#step-${currentStep} .timeline__dot`);
    const stepText = container.querySelector('#scanning-step');

    if (prevDot) { prevDot.classList.remove('timeline__dot--running'); prevDot.classList.add('timeline__dot--done'); }
    if (currDot) { currDot.classList.remove('timeline__dot--pending'); currDot.classList.add('timeline__dot--running'); }
    if (stepText) stepText.textContent = steps[currentStep].desc;
  }, 1200);

  container._clearInterval = () => clearInterval(interval);
  return container;
}

export function createResultsTimeline(data) {
  const container = document.createElement('div');
  container.className = 'card slide-up stagger-3';
  container.id = 'results-timeline';

  const layers = [
    { icon: '📷', title: 'Visual Forensics (Pixel Check)', key: 'visualForensics', findings: data.layers?.visualForensics?.findings || [] },
    { icon: '📝', title: 'Semantic Logic (Context Check)', key: 'semanticLogic', findings: data.layers?.semanticLogic?.findings || [] },
    { icon: '🔍', title: 'Cross-Reference (Database Check)', key: 'crossReference', findings: data.layers?.crossReference?.findings || [] }
  ];

  container.innerHTML = `
    <div class="card__header">
      <div class="card__title">⏱️ Analysis Layers</div>
      <span style="font-size:0.75rem;color:var(--text-muted)">${data.analysisTime || ''}</span>
    </div>
    <div class="card__body">
      <div class="timeline">
        ${layers.map(l => {
          const count = l.findings.length;
          const hasCritical = l.findings.some(f => f.severity === 'CRITICAL' || f.severity === 'HIGH');
          const cls = hasCritical ? 'danger' : count > 0 ? 'warning' : 'safe';
          return `
            <div class="timeline__item">
              <div class="timeline__dot timeline__dot--done">${l.icon}</div>
              <div class="timeline__content">
                <div class="timeline__title">${l.title}</div>
                <div class="timeline__desc">${count} finding${count !== 1 ? 's' : ''} detected</div>
                ${count > 0 ? `<span class="timeline__findings timeline__findings--${cls}">${hasCritical ? '⚠️' : 'ℹ️'} ${count} issue${count !== 1 ? 's' : ''}</span>` : '<span class="timeline__findings timeline__findings--safe">✓ Clear</span>'}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
  return container;
}
