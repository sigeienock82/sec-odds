// js/deposit.js
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('depositForm');

  // preload pendingPackage if user came from packages buy
  (function preload() {
    const p = localStorage.getItem('pendingPackage');
    if (!p) return;
    try {
      const obj = JSON.parse(p);
      if (obj && obj.days) document.getElementById('depPackage').value = String(obj.days);
      if (obj && obj.price) document.getElementById('depAmount').value = Number(obj.price);
      localStorage.removeItem('pendingPackage');
    } catch (e) {}
  })();

  form.onsubmit = (e) => {
    e.preventDefault();
    const phone = (document.getElementById('depPhone').value || '').trim();
    const amount = Number(document.getElementById('depAmount').value || 0);
    const pkg = document.getElementById('depPackage').value || '';

    if (!phone.match(/^\+254\d{9}$|^\+255\d{9}$|^\+267\d{7}$/)) {
      alert('Phone format invalid. Use +254, +255 or +267.');
      return;
    }
    if (!amount || amount <= 0) {
      alert('Enter a valid amount.');
      return;
    }

    const userRaw = localStorage.getItem('currentUser') || localStorage.getItem('loggedUser');
    if (!userRaw) { alert('Please login before depositing'); location.href = 'login.html'; return; }
    const user = JSON.parse(userRaw);

    const pending = JSON.parse(localStorage.getItem('pendingDeposits') || '[]');
    const dep = {
      id: 'dep_' + Date.now(),
      userEmail: user.email,
      phone,
      amount,
      packageDays: pkg ? Number(pkg) : null,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    pending.unshift(dep);
    localStorage.setItem('pendingDeposits', JSON.stringify(pending));
    // add a system notification for admin
    const notifs = JSON.parse(localStorage.getItem('notifications') || '[]');
    notifs.unshift({ id: 'n_' + Date.now(), type: 'deposit_pending', body: `Deposit KES ${amount} by ${user.email}`, read: false, createdAt: new Date().toISOString() });
    localStorage.setItem('notifications', JSON.stringify(notifs));

    alert('Simulated M-Pesa prompt created and saved as PENDING. Admin must approve.');
    // navigate back to dashboard
    window.location.href = 'dashboard.html';
  };
});
