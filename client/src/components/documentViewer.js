export function createDocumentViewer(data) {
  const card = document.createElement('div');
  card.className = 'card slide-up stagger-2';
  card.id = 'document-viewer';

  const hasPages = data.pageImages && data.pageImages.length > 0;
  const hasEla = data.elaImages && data.elaImages.length > 0;
  const tamperCoords = (data.allFindings || [])
    .filter(f => f.coordinates)
    .map(f => f.coordinates);

  card.innerHTML = `
    <div class="doc-viewer">
      <div class="doc-viewer__tabs">
        <button class="doc-viewer__tab doc-viewer__tab--active" data-view="original" id="tab-original">📄 Original</button>
        ${hasEla ? '<button class="doc-viewer__tab" data-view="ela" id="tab-ela">🔬 ELA Heatmap</button>' : ''}
        <button class="doc-viewer__tab" data-view="annotated" id="tab-annotated">🎯 Annotated</button>
      </div>
      <div class="doc-viewer__canvas-wrap" id="viewer-canvas-wrap">
        ${hasPages
          ? `<div style="position:relative;display:inline-block;" id="viewer-image-wrap">
              <img src="${data.pageImages[0]}" alt="Document page" id="viewer-image" />
              <div id="tamper-overlays"></div>
            </div>`
          : '<div class="doc-viewer__empty">📋 Document preview not available for this file type</div>'}
      </div>
    </div>
  `;

  // Tab switching
  setTimeout(() => {
    const tabs = card.querySelectorAll('.doc-viewer__tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('doc-viewer__tab--active'));
        tab.classList.add('doc-viewer__tab--active');

        const view = tab.dataset.view;
        const img = card.querySelector('#viewer-image');
        const overlays = card.querySelector('#tamper-overlays');
        if (!img) return;

        if (view === 'original' && hasPages) {
          img.src = data.pageImages[0];
          if (overlays) overlays.style.display = 'none';
        } else if (view === 'ela' && hasEla) {
          img.src = data.elaImages[0];
          if (overlays) overlays.style.display = 'none';
        } else if (view === 'annotated' && hasPages) {
          img.src = data.pageImages[0];
          if (overlays) {
            overlays.style.display = 'block';
            renderTamperBoxes(overlays, tamperCoords, img);
          }
        }
      });
    });

    // Render initial tamper boxes on annotated view
    if (tamperCoords.length > 0 && hasPages) {
      const img = card.querySelector('#viewer-image');
      const overlays = card.querySelector('#tamper-overlays');
      if (img && overlays) {
        img.addEventListener('load', () => renderTamperBoxes(overlays, tamperCoords, img), { once: false });
      }
    }
  }, 100);

  return card;
}

function renderTamperBoxes(container, coords, img) {
  container.innerHTML = '';
  if (!img.naturalWidth) return;

  const scaleX = img.clientWidth / (coords[0]?.imageWidth || img.naturalWidth);
  const scaleY = img.clientHeight / (coords[0]?.imageHeight || img.naturalHeight);

  coords.forEach((c, i) => {
    const box = document.createElement('div');
    box.className = 'tamper-box';
    box.style.left = `${c.x * scaleX}px`;
    box.style.top = `${c.y * scaleY}px`;
    box.style.width = `${c.width * scaleX}px`;
    box.style.height = `${c.height * scaleY}px`;
    box.style.animationDelay = `${i * 0.2}s`;
    container.appendChild(box);
  });
}
