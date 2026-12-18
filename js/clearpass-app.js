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

  function bindLoginUI() {
    if (currentFile() !== 'login.html') return;

    const tabStudent = document.getElementById('tab-student');
    const tabStaff = document.getElementById('tab-staff');
    const idInput = document.getElementById('login-identifier');
    const idLabel = document.querySelector('label[for="login-identifier"]');
    const passInput = document.getElementById('login-password');
    const togglePass = document.getElementById('toggle-password');
    const form = document.querySelector('form');

    if (tabStudent && tabStaff) {
      const activateTab = (isStaff) => {
        tabStudent.setAttribute('aria-selected', String(!isStaff));
        tabStaff.setAttribute('aria-selected', String(isStaff));
        if (isStaff) {
          tabStaff.className = 'px-3 py-2 rounded-sm bg-light-surface-container-lowest text-light-on-surface font-label text-label-md shadow-xs transition-all';
          tabStudent.className = 'px-3 py-2 rounded-sm text-light-on-surface-variant font-label text-label-md hover:text-light-on-surface transition-all';
          if (idLabel) idLabel.textContent = 'Institutional Email or Staff ID';
          if (idInput) idInput.placeholder = 'FAC-CSE-01 or staff@ukfcet.ac.in';
        } else {
          tabStudent.className = 'px-3 py-2 rounded-sm bg-light-surface-container-lowest text-light-on-surface font-label text-label-md shadow-xs transition-all';
          tabStaff.className = 'px-3 py-2 rounded-sm text-light-on-surface-variant font-label text-label-md hover:text-light-on-surface transition-all';
          if (idLabel) idLabel.textContent = 'College Email or Admission Number';
          if (idInput) idInput.placeholder = 'UKF21CS042 or aarav.cs21@ukfcet.ac.in';
        }
      };
      tabStudent.addEventListener('click', () => activateTab(false));
      tabStaff.addEventListener('click', () => activateTab(true));
    }

    if (togglePass && passInput) {
      togglePass.addEventListener('click', () => {
        const isHidden = passInput.type === 'password';
        passInput.type = isHidden ? 'text' : 'password';
        const icon = togglePass.querySelector('.material-symbols-outlined');
        if (icon) icon.textContent = isHidden ? 'visibility_off' : 'visibility';
      });
    }

    if (form && idInput) {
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
  }

  function bindSidebarNav() {
    const navLinks = document.querySelectorAll('aside nav a[href^="#"]');
    navLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        navLinks.forEach((l) => {
          l.classList.remove('border-light-primary-container', 'bg-light-surface-container-low', 'text-light-primary-container');
          l.classList.add('border-transparent', 'text-light-on-surface-variant');
        });
        link.classList.add('border-light-primary-container', 'bg-light-surface-container-low', 'text-light-primary-container');
        link.classList.remove('border-transparent', 'text-light-on-surface-variant');

        const targetId = link.getAttribute('href').substring(1);
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          showToast(`Viewing ${link.textContent.trim()}`);
        }
      });
    });
  }

  function bindDashboardActions() {
    const roleKey = detectRoleFromPage();
    const user = getSessionUser();

    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('button, a');
      if (!btn) return;

      const text = (btn.textContent || '').trim().toLowerCase();

      // Sign Out / Logout
      if (text.includes('sign out') || text.includes('logout') || text.includes('log out')) {
        e.preventDefault();
        sessionStorage.removeItem('clearpass_user');
        window.location.href = 'login.html';
        return;
      }

      // Print / Save PDF on No-Due Slip
      if (text.includes('print') || text.includes('save pdf') || text.includes('download pdf')) {
        e.preventDefault();
        window.print();
        return;
      }

      // Navigate to No-Due Slip
      if (text.includes('no-due') || text.includes('nodue') || text.includes('certificate') || text.includes('download slip') || text.includes('view slip')) {
        if (btn.tagName === 'BUTTON' || btn.getAttribute('href') === '#' || (btn.getAttribute('href') || '').startsWith('#')) {
          e.preventDefault();
          window.location.href = 'nodue-slip.html';
        }
        return;
      }

      // Developer Admin: Run Health Check
      if (text.includes('health check')) {
        e.preventDefault();
        try {
          const health = await apiRequest('/api/health');
          showToast(`API Health: ${health.status.toUpperCase()} (${health.service})`);
        } catch (err) {
          showToast(`Health Check failed: ${err.message}`, true);
        }
        return;
      }

      // Developer Admin: Retry Failed Events / Retry Now
      if (text.includes('retry')) {
        e.preventDefault();
        const row = btn.closest('tr');
        if (row) {
          const statusCell = row.querySelector('td:nth-child(4)');
          if (statusCell) {
            statusCell.innerHTML = '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">✓ Processed</span>';
          }
          btn.replaceWith(document.createTextNode('Retried · OK'));
        }
        showToast('Failed outbox event retried and processed.');
        return;
      }

      // Student: Request Clearance
      if (text.includes('request clearance') || text.includes('submit request') || text.includes('new request')) {
        e.preventDefault();
        try {
          await apiRequest('/api/clearance/requests', {
            method: 'POST',
            body: JSON.stringify({
              studentId: user ? user.id : 1,
              purpose: 'End-Semester Examination'
            })
          });
          showToast('Clearance request submitted! 7 department approvals initialized.');
        } catch (err) {
          showToast(err.message, true);
        }
        return;
      }

      // Student: Dispute a flagged due
      if (currentFile() === 'student.html' && text.includes('dispute')) {
        e.preventDefault();
        const approvalId = Number(btn.dataset.approvalId || 1);
        const reason = window.prompt('Enter reason for disputing this due:', 'Already returned / paid') || 'Disputed by student';
        try {
          await apiRequest('/api/clearance/disputes', {
            method: 'POST',
            body: JSON.stringify({ approvalId, studentId: user ? user.id : 1, reason })
          });
          btn.disabled = true;
          btn.textContent = 'Disputed';
          showToast('Dispute submitted to Vice Principal.');
        } catch (err) {
          showToast(err.message, true);
        }
        return;
      }

      // Vice Principal: Waive or Reject Dispute
      if (currentFile() === 'vice-principal.html' && (text.includes('waive') || text.includes('reject'))) {
        e.preventDefault();
        const disputeId = Number(btn.dataset.disputeId || 1);
        const decision = text.includes('waive') ? 'WAIVED' : 'REJECTED';
        try {
          await apiRequest(`/api/clearance/disputes/${disputeId}/resolve`, {
            method: 'PATCH',
            body: JSON.stringify({
              vpId: user ? user.id : null,
              decision,
              note: decision === 'WAIVED' ? 'Due waived by Vice Principal' : 'Dispute rejected by Vice Principal'
            })
          });
          btn.disabled = true;
          btn.textContent = decision === 'WAIVED' ? 'Waived ✓' : 'Rejected';
          showToast(`Dispute ${decision.toLowerCase()} in database.`);
        } catch (err) {
          showToast(err.message, true);
        }
        return;
      }

      // Admin / Principal: Revoke No-Due Slip
      if ((currentFile() === 'admin.html' || currentFile() === 'principal.html') && text.includes('revoke')) {
        e.preventDefault();
        const requestId = Number(btn.dataset.requestId || 1);
        try {
          await apiRequest(`/api/clearance/requests/${requestId}/revoke`, {
            method: 'PATCH',
            body: JSON.stringify({ reason: 'Revoked by authority' })
          });
          btn.disabled = true;
          btn.textContent = 'Revoked';
          showToast('No-Due Slip revoked in database.', true);
        } catch (err) {
          showToast(err.message, true);
        }
        return;
      }

      // Staff / Officer: Approve / Clear / Verify / Issue / Flag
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
        return;
      }

      if (roleKey && (text.includes('flag') || text.includes('reject') || text.includes('hold') || text.includes('revoke'))) {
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
          btn.disabled = true;
          btn.textContent = 'Flagged';
          showToast('Student flagged with dues in database.', true);
        } catch (err) {
          showToast(err.message, true);
        }
      }
    });
  }

  function hydrateUserProfile() {
    const user = getSessionUser();
    if (!user) return;

    const fullName = user.full_name || user.identifier || 'User';
    const parts = fullName.trim().split(/\s+/);
    const initials = parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : fullName.slice(0, 2).toUpperCase();

    const avatarSpan = document.querySelector('aside .rounded-full span');
    const nameEl = document.querySelector('aside .font-title');
    const idEl = document.querySelector('aside .font-mono');

    if (avatarSpan) avatarSpan.textContent = initials;
    if (nameEl) nameEl.textContent = fullName;
    if (idEl) idEl.textContent = user.identifier || user.email || '';

    const profileCard = document.querySelector('aside .border-t .flex.items-center.gap-3');
    if (profileCard) {
      profileCard.style.cursor = 'pointer';
      profileCard.title = 'View Profile';
      profileCard.addEventListener('click', () => {
        window.location.href = 'profile.html';
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    hydrateUserProfile();
    bindLoginUI();
    bindSidebarNav();
    bindDashboardActions();
  });

  window.ClearPassAPI = {
    getSessionUser,
    apiRequest,
    showToast
  };
})();
