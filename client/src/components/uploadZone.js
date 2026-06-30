export function createUploadZone(onFileSelected) {
  const zone = document.createElement('div');
  zone.className = 'upload-zone fade-in';
  zone.id = 'upload-zone';
  zone.innerHTML = `
    <div class="upload-zone__icon">📄</div>
    <h2 class="upload-zone__title">Upload Document for Analysis</h2>
    <p class="upload-zone__subtitle">Drag & drop a document or click to browse. Our AI engine will scan it across 3 forensic layers.</p>
    <div class="upload-zone__formats">
      <span class="upload-zone__badge">PDF</span>
      <span class="upload-zone__badge">JPEG</span>
      <span class="upload-zone__badge">PNG</span>
      <span class="upload-zone__badge">TIFF</span>
      <span class="upload-zone__badge">WebP</span>
    </div>
    <input type="file" class="upload-zone__input" id="file-input"
      accept=".pdf,.jpg,.jpeg,.png,.tiff,.tif,.webp" />
  `;

  const input = zone.querySelector('#file-input');

  zone.addEventListener('click', () => input.click());

  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('upload-zone--active');
  });

  zone.addEventListener('dragleave', () => {
    zone.classList.remove('upload-zone--active');
  });

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('upload-zone--active');
    const file = e.dataTransfer.files[0];
    if (file) onFileSelected(file);
  });

  input.addEventListener('change', () => {
    const file = input.files[0];
    if (file) onFileSelected(file);
  });

  return zone;
}
