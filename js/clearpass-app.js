(function () {
  const STORAGE_KEY = 'clearpass_workflow_v2';

  const AUTHORITIES = [
    { key: 'faculty_advisor', label: 'Faculty Advisor', officer: 'Prof. Meera Nair' },
    { key: 'library', label: 'Library', officer: 'Ramesh Varma' },
    { key: 'lab', label: 'Lab', officer: 'Suresh Babu' },
    { key: 'sports', label: 'Sports', officer: 'Coach Rajesh Kumar' },
    { key: 'accounts', label: 'Accounts', officer: 'Anitha Menon' },
    { key: 'hod', label: 'HOD', officer: 'Dr. Vishnu Prasad' },
    { key: 'principal', label: 'Principal', officer: 'Dr. K. Jayakumar' }
  ];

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

  function defaultState() {
    const approvals = {};
    AUTHORITIES.forEach((a) => {
      approvals[a.key] = {
        status: 'PENDING',
        dueAmount: 0,
        remarks: 'Awaiting officer review',
        verifiedAt: null
      };
    });
    return {
      studentId: 'UKF21CS042',
      studentName: 'Aarav Krishnan',
      purpose: 'End-Semester Examination',
      overallStatus: 'PENDING',
      certificateToken: null,
      approvals
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return JSON.parse(raw);
    } catch {
      return defaultState();
    }
  }

  function evaluateState(state) {
    const values = Object.values(state.approvals);
    const allCleared = values.every((v) => v.status === 'CLEARED');
    const anyFlagged = values.some((v) => v.status === 'FLAGGED');

    if (allCleared) {
      state.overallStatus = 'CLEARED';
      if (!state.certificateToken) {
        state.certificateToken = `CP-UKF-2026-042-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      }
    } else if (anyFlagged) {
      state.overallStatus = 'FLAGGED';
      state.certificateToken = null;
    } else {
      state.overallStatus = 'PENDING';
      state.certificateToken = null;
    }
    return state;
  }

  function saveState(state) {
    evaluateState(state);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return state;
  }

  function submitRequest(purpose) {
    const state = defaultState();
    state.purpose = purpose || 'End-Semester Examination';
    saveState(state);
    showToast(`Clearance request submitted (${state.purpose}). 7 approvals set to PENDING.`);
    return state;
  }

  function setAuthorityStatus(authorityKey, status, dueAmount = 0, remarks = '') {
    const state = loadState();
    if (!state.approvals[authorityKey]) return state;
    state.approvals[authorityKey] = {
      status,
      dueAmount: Number(dueAmount) || 0,
      remarks: remarks || (status === 'CLEARED' ? 'Cleared by officer' : 'Flagged with dues'),
      verifiedAt: new Date().toISOString().split('T')[0]
    };
    saveState(state);

    if (state.overallStatus === 'CLEARED') {
      showToast(`All 7 cleared! Token generated: ${state.certificateToken}`);
    } else if (status === 'FLAGGED') {
      showToast(`${authorityKey.replace('_', ' ')} flagged with dues. Student must clear dues.`, true);
    } else {
      showToast(`${authorityKey.replace('_', ' ')} marked ${status}.`);
    }
    return state;
  }

  function currentFile() {
    const path = window.location.pathname;
    return path.substring(path.lastIndexOf('/') + 1) || 'index.html';
  }

  function showToast(message, isError = false) {
    const existing = document.querySelector('.cp-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'cp-toast';
    if (isError) toast.style.borderLeftColor = '#BA1A1A';
    toast.innerHTML = `<span>${isError ? '⚠️' : '✅'}</span><span>${message}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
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
    applyTheme(localStorage.getItem('clearpass_theme') || 'light');
  }

  function injectPortalDock() {
    const file = currentFile();
    if (file === 'index.html') return;

    const state = loadState();
    const clearedCount = Object.values(state.approvals).filter((a) => a.status === 'CLEARED').length;

    const dock = document.createElement('div');
    dock.className = 'cp-portal-dock no-print';

    const statusBadge = document.createElement('span');
    statusBadge.style.cssText = 'font-size:11px;font-weight:700;padding:3px 8px;border-radius:999px;background:' +
      (state.overallStatus === 'CLEARED' ? '#146C2E' : state.overallStatus === 'FLAGGED' ? '#BA1A1A' : '#4D4DB3') + ';color:#fff;';
    statusBadge.textContent = `${clearedCount}/7 ${state.overallStatus}`;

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

    dock.appendChild(statusBadge);
    dock.appendChild(homeLink);
    dock.appendChild(select);
    dock.appendChild(slipLink);
    dock.appendChild(themeBtn);
    document.body.appendChild(dock);
  }

  function detectRoleFromPage() {
    const file = currentFile();
    const map = {
      'faculty-advisor.html': 'faculty_advisor',
      'library.html': 'library',
      'lab.html': 'lab',
      'sports.html': 'sports',
      'accounts.html': 'accounts',
      'hod.html': 'hod',
      'principal.html': 'principal'
    };
    return map[file] || null;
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

      const roleKey = detectRoleFromPage();
      if (text === 'approve' || text === 'clear' || text === 'verify' || text === 'issue') {
        e.preventDefault();
        btn.disabled = true;
        btn.textContent = 'Cleared ✓';
        btn.classList.add('opacity-75');
        if (roleKey) {
          setAuthorityStatus(roleKey, 'CLEARED', 0, 'Cleared via officer dashboard');
        } else {
          showToast('Clearance status updated.');
        }
      } else if (text.includes('flag') || text.includes('reject') || text.includes('hold')) {
        e.preventDefault();
        if (roleKey) {
          setAuthorityStatus(roleKey, 'FLAGGED', 250, 'Flagged with pending dues');
        } else {
          showToast('Item flagged with dues.', true);
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    injectPortalDock();
    bindInteractiveButtons();
  });

  window.ClearPassApp = {
    AUTHORITIES,
    loadState,
    submitRequest,
    setAuthorityStatus,
    showToast,
    applyTheme
  };
})();
