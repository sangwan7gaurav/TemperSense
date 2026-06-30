export function createHeader() {
  const header = document.createElement('header');
  header.className = 'header';
  header.id = 'app-header';
  header.innerHTML = `
    <a href="/" class="header__brand" id="header-brand">
      <div class="header__logo">🛡️</div>
      <div>
        <div class="header__title">TamperSense</div>
        <div class="header__subtitle">AI Forensic Engine</div>
      </div>
    </a>
    <div class="header__nav">
      <div class="header__status" id="header-status">
        <span class="header__status-dot"></span>
        Engine Online
      </div>
    </div>
  `;
  return header;
}
