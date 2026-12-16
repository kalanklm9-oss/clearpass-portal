(function () {
  const ROLES = [
    { file: 'index.html', label: 'Portal Home' },
    { file: 'student.html', label: 'Student Dashboard' },
    { file: 'faculty-advisor.html', label: 'Faculty Advisor' },
    { file: 'hod.html', label: 'HOD Clearance' },
    { file: 'library.html', label: 'Library Staff' },
    { file: 'lab.html', label: 'Lab Staff' },
    { file: 'accounts.html', label: 'Accounts & Finance' },
    { file: 'sports.html', label: 'Sports Staff' },
    { file: 'vice-principal.html', label: 'Vice Principal' },
    { file: 'principal.html', label: 'Principal' },
    { file: 'admin.html', label: 'Admin Console' },
    { file: 'developer.html', label: 'Developer Admin' },
    { file: 'nodue-slip.html', label: 'No-Due Slip (Seal)' }
  ];

  function currentFile() {
    const path = window.location.pathname;
    const name = path.substring(path.lastIndexOf('/') + 1) || 'index.html';
    return name;
  }

  function showToast(message, isError = false) {
    const existing = document.querySelector('.cp-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'cp-toast';
    if (isError) toast.style.borderLeftColor = '#BA1A1A';
    toast.innerHTML = `<span>${isError ? '⚠️' : '✅'}</span><span>${message}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  function applyTheme(theme) {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('clearpass_theme', theme);
  }

  function initTheme() {
    const saved = localStorage.getItem('clearpass_theme') || 'light';
    applyTheme(saved);
  }

  function injectPortalDock() {
    const file = currentFile();
    if (file === 'index.html') return; // Portal home has its own full navigation

    const dock = document.createElement('div');
    dock.className = 'cp-portal-dock no-print';

    const select = document.createElement('select');
    select.title = 'Switch ClearPass Role View';
    ROLES.forEach((r) => {
      const opt = document.createElement('option');
      opt.value = r.file;
      opt.textContent = r.label;
      if (r.file === file) opt.selected = true;
      select.appendChild(opt);
    });
    select.addEventListener('change', (e) => {
      window.location.href = e.target.value;
    });

    const homeLink = document.createElement('a');
    homeLink.href = 'index.html';
    homeLink.className = 'cp-btn-ghost';
    homeLink.textContent = 'Home';

    const slipLink = document.createElement('a');
    slipLink.href = 'nodue-slip.html';
    slipLink.className = 'cp-btn-primary';
    slipLink.textContent = 'No-Due Slip';

    const themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.className = 'cp-btn-ghost';
    themeBtn.textContent = document.documentElement.classList.contains('dark') ? '☀️' : '🌙';
    themeBtn.title = 'Toggle Dark/Light Mode';
    themeBtn.addEventListener('click', () => {
      const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      applyTheme(next);
      themeBtn.textContent = next === 'dark' ? '☀️' : '🌙';
    });

    dock.appendChild(homeLink);
    dock.appendChild(select);
    dock.appendChild(slipLink);
    dock.appendChild(themeBtn);
    document.body.appendChild(dock);
  }

  function bindInteractiveButtons() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('button, a');
      if (!btn || btn.closest('.cp-portal-dock')) return;

      const text = (btn.textContent || '').trim().toLowerCase();
      if (text.includes('no-due') || text.includes('nodue') || text.includes('certificate') || text.includes('download slip')) {
        if (btn.tagName === 'BUTTON' || btn.getAttribute('href') === '#') {
          e.preventDefault();
          window.location.href = 'nodue-slip.html';
        }
        return;
      }

      if (text === 'approve' || text === 'clear' || text === 'verify' || text === 'issue') {
        e.preventDefault();
        btn.disabled = true;
        btn.textContent = 'Approved ✓';
        btn.classList.add('opacity-75');
        showToast('Clearance status updated and logged to ClearPass.');
      } else if (text.includes('flag') || text.includes('reject') || text.includes('hold')) {
        e.preventDefault();
        showToast('Item flagged for student action.', true);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    injectPortalDock();
    bindInteractiveButtons();
  });

  window.ClearPassApp = { showToast, applyTheme };
})();
