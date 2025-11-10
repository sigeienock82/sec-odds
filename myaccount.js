// js/myaccount.js
document.addEventListener('DOMContentLoaded', () => {
  const accName = document.getElementById('accName');
  const accEmail = document.getElementById('accEmail');
  const accPhone = document.getElementById('accPhone');
  const accBalance = document.getElementById('accBalance');
  const accPremium = document.getElementById('accPremium');
  const accExpiry = document.getElementById('accExpiry');

  function getCurrentUser() {
    const raw = localStorage.getItem('currentUser') || localStorage.getItem('loggedUser');
    return raw ? JSON.parse(raw) : null;
  }

  function fmtKES(x) { return 'KES ' + Number(x || 0).toLocaleString(); }

  function refresh() {
    const user = getCurrentUser();
    if (!user) { alert('Please login'); location.href = 'login.html'; return; }
    accName.textContent = user.full_name || (user.firstName + ' ' + (user.lastName || ''));
    accEmail.textContent = user.email || '—';
    accPhone.textContent = user.phone || '—';
    accBalance.textContent = fmtKES(user.balance || 0);

    if (user.premiumExpiry && new Date(user.premiumExpiry) > new Date()) {
      accPremium.textContent = 'Active';
      accExpiry.textContent = new Date(user.premiumExpiry).toLocaleString();
    } else {
      accPremium.textContent = 'Free';
      accExpiry.textContent = 'None';
    }
  }

  refresh();
  window.addEventListener('storage', (e) => {
    if (['currentUser', 'loggedUser', 'users'].includes(e.key)) refresh();
  });
});
