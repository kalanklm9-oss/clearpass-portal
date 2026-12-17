(function () {
  const API_BASE = window.location.origin.startsWith('http') ? '' : 'http://localhost:5000';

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

  function getSessionUser() {
    try {
      const raw = sessionStorage.getItem('clearpass_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async function apiRequest(path, options = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function detectRoleFromPage() {
    const map = {
      'faculty-advisor.html': 'faculty_advisor',
      'library.html': 'library',
      'lab.html': 'lab',
      'sports.html': 'sports',
      'accounts.html': 'accounts',
      'hod.html': 'hod',
      'principal.html': 'principal'
    };
    return map[currentFile()] || null;
  }

  function bindLoginForm() {
    if (currentFile() !== 'login.html') return;
    const form = document.querySelector('form');
    const idInput = document.getElementById('login-identifier');
    const passInput = document.getElementById('login-password');
    if (!form || !idInput) return;

    form.removeAttribute('onsubmit');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const identifier = (idInput.value || '').trim();
      const password = passInput ? passInput.value : '';

      if (!identifier || !password) {
        showToast('Please enter your College ID/Email and Password.', true);
        return;
      }

      try {
        const data = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier, password })
        });
        sessionStorage.setItem('clearpass_user', JSON.stringify(data.user));
        showToast(`Welcome, ${data.user.full_name}!`);
        window.location.href = data.redirect;
      } catch (err) {
        showToast(err.message || 'Invalid credentials', true);
      }
    });
  }

  function bindDashboardActions() {
    const roleKey = detectRoleFromPage();
    const user = getSessionUser();

    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('button, a');
      if (!btn) return;

      const text = (btn.textContent || '').trim().toLowerCase();

      if (text.includes('no-due') || text.includes('nodue') || text.includes('certificate') || text.includes('download slip')) {
        if (btn.tagName === 'BUTTON' || btn.getAttribute('href') === '#') {
          e.preventDefault();
          window.location.href = 'nodue-slip.html';
        }
        return;
      }

      if (roleKey && (text === 'approve' || text === 'clear' || text === 'verify' || text === 'issue')) {
        e.preventDefault();
        const requestId = Number(btn.dataset.requestId || 1);
        try {
          await apiRequest('/api/clearance/approvals', {
            method: 'PATCH',
            body: JSON.stringify({
              requestId,
              authorityRole: roleKey,
              officerId: user ? user.id : null,
              status: 'CLEARED',
              dueAmount: 0,
              remarks: 'Cleared by department officer'
            })
          });
          btn.disabled = true;
          btn.textContent = 'Cleared ✓';
          btn.classList.add('opacity-75');
          showToast('Department clearance saved to database.');
        } catch (err) {
          showToast(err.message, true);
        }
      } else if (roleKey && (text.includes('flag') || text.includes('reject') || text.includes('hold'))) {
        e.preventDefault();
        const requestId = Number(btn.dataset.requestId || 1);
        try {
          await apiRequest('/api/clearance/approvals', {
            method: 'PATCH',
            body: JSON.stringify({
              requestId,
              authorityRole: roleKey,
              officerId: user ? user.id : null,
              status: 'FLAGGED',
              dueAmount: 250,
              remarks: 'Flagged with pending dues'
            })
          });
          showToast('Student flagged with dues in database.', true);
        } catch (err) {
          showToast(err.message, true);
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindLoginForm();
    bindDashboardActions();
  });

  window.ClearPassAPI = {
    getSessionUser,
    apiRequest,
    showToast
  };
})();
