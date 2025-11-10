// js/login.js
document.addEventListener('DOMContentLoaded', () => {
  // menu functions come from global.js (openMenu/closeMenu/toggleTheme)

  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const identifier = (document.getElementById('loginIdentifier').value || '').trim().toLowerCase();
    const password = (document.getElementById('loginPassword').value || '');

    // admin shortcut (keeps admin login separate later)
    if (identifier === 'sigeienock83@gmail.com' && password === 'Sigei365') {
      localStorage.setItem('adminLoggedIn', 'true');
      window.location.href = 'admin.html';
      return;
    }

    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find(u => (u.email === identifier || u.phone === identifier) && u.password === password);

    if (!user) { alert('Invalid credentials'); return; }

    // Save current user & navigate to dashboard
    localStorage.setItem('currentUser', JSON.stringify(user));
    localStorage.setItem('loggedUser', JSON.stringify(user));
    localStorage.setItem('isLoggedIn', 'true');

    window.location.href = 'dashboard.html';
  });
});
