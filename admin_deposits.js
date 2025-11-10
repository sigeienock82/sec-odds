// js/admin_deposits.js
(function(){
  // Helper to ensure only admin access this page (simple check)
  document.addEventListener('DOMContentLoaded', () => {
    const adminFlag = localStorage.getItem('adminLoggedIn');
    if (!adminFlag) {
      // optional: redirect to admin login or show message
      alert('Admin not logged in. Please login as admin.');
      window.location.href = 'adminlogin.html' || 'login.html';
      return;
    }

    const container = document.getElementById('depositsContainer');
    const refreshBtn = document.getElementById('refreshBtn');
    refreshBtn && (refreshBtn.onclick = render);

    // Render deposits list
    function render() {
      const deposits = JSON.parse(localStorage.getItem('pendingDeposits') || '[]');
      if (!deposits.length) {
        container.innerHTML = '<p>No pending deposits.</p>';
        return;
      }

      // sort newest first
      deposits.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

      container.innerHTML = '';
      deposits.forEach(dep => {
        const div = document.createElement('div');
        div.style.margin = '8px 0';
        div.style.padding = '12px';
        div.style.borderRadius = '8px';
        div.style.background = 'rgba(255,255,255,0.02)';
        div.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:start;gap:12px">
            <div>
              <strong>${dep.userEmail || dep.phone || 'Unknown'}</strong><br>
              <small style="opacity:0.9">${new Date(dep.createdAt).toLocaleString()}</small>
              <p style="margin-top:8px">${dep.packageDays ? 'Intended package: ' + dep.packageDays + ' day(s)' : 'Wallet deposit'}</p>
            </div>
            <div style="text-align:right">
              <p style="font-weight:900">KES ${Number(dep.amount).toLocaleString()}</p>
              <p style="opacity:0.8">Phone: ${dep.phone || '—'}</p>
              <p style="opacity:0.8">Status: <strong>${dep.status || 'pending'}</strong></p>
            </div>
          </div>

          <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
            <button class="dashboard-btn approveBtn" data-id="${dep.id}">Approve</button>
            <button class="backBtn rejectBtn" data-id="${dep.id}">Reject</button>
            <button class="backBtn deleteBtn" data-id="${dep.id}">Delete</button>
            <button class="header-btn viewUserBtn" data-email="${dep.userEmail || ''}">Open User</button>
          </div>
        `;
        container.appendChild(div);
      });

      // wire actions
      container.querySelectorAll('.approveBtn').forEach(btn => {
        btn.onclick = () => handleApprove(btn.dataset.id);
      });
      container.querySelectorAll('.rejectBtn').forEach(btn => {
        btn.onclick = () => handleReject(btn.dataset.id);
      });
      container.querySelectorAll('.deleteBtn').forEach(btn => {
        btn.onclick = () => handleDelete(btn.dataset.id);
      });
      container.querySelectorAll('.viewUserBtn').forEach(btn => {
        btn.onclick = () => openUserProfile(btn.dataset.email);
      });
    }

    // Approve handler
    function handleApprove(id) {
      const deposits = JSON.parse(localStorage.getItem('pendingDeposits') || '[]');
      const idx = deposits.findIndex(d => d.id === id);
      if (idx === -1) { alert('Deposit not found'); return; }
      const dep = deposits[idx];
      if (dep.status === 'approved') { alert('Already approved'); return; }

      if (!confirm(`Approve deposit of KES ${dep.amount} from ${dep.userEmail || dep.phone}?`)) return;

      // find user
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const uidx = users.findIndex(u => u.email === dep.userEmail || u.phone === dep.phone);
      if (uidx === -1) {
        alert('User not found. Please verify the user before approving.');
        return;
      }

      // credit user's balance
      users[uidx].balance = Number(users[uidx].balance || 0) + Number(dep.amount || 0);

      // if deposit included packageDays, activate package immediately (admin-approved)
      if (dep.packageDays) {
        const days = Number(dep.packageDays);
        const expiry = new Date();
        expiry.setDate(expiry.getDate() + days);
        users[uidx].premiumExpiry = expiry.toISOString();
        users[uidx].premiumType = days;

        // create purchase record
        const purchases = JSON.parse(localStorage.getItem('purchases') || '[]');
        purchases.unshift({
          id: 'p_' + Date.now(),
          userEmail: users[uidx].email,
          userName: users[uidx].full_name || (users[uidx].firstName + ' ' + users[uidx].lastName),
          phone: users[uidx].phone,
          packageDays: days,
          amount: dep.amount,
          expiry: expiry.toISOString(),
          createdAt: new Date().toISOString(),
          approvedBy: 'admin'
        });
        localStorage.setItem('purchases', JSON.stringify(purchases));
      }

      // update deposit record status
      deposits[idx].status = 'approved';
      deposits[idx].approvedAt = new Date().toISOString();
      deposits[idx].approvedBy = 'admin';

      // save users and deposits
      localStorage.setItem('users', JSON.stringify(users));
      localStorage.setItem('pendingDeposits', JSON.stringify(deposits));

      // notify the user
      const notifs = JSON.parse(localStorage.getItem('notifications') || '[]');
      notifs.unshift({
        id: 'n_' + Date.now(),
        type: 'deposit_approved',
        to: users[uidx].email,
        body: `Your deposit of KES ${dep.amount} has been approved.`,
        createdAt: new Date().toISOString(),
        read: false
      });
      // if package was activated, add a second notification
      if (dep.packageDays) {
        notifs.unshift({
          id: 'n_' + (Date.now()+1),
          type: 'package_activated',
          to: users[uidx].email,
          body: `Your ${dep.packageDays}-day package has been activated until ${new Date(users[uidx].premiumExpiry).toLocaleString()}.`,
          createdAt: new Date().toISOString(),
          read: false
        });
      }
      localStorage.setItem('notifications', JSON.stringify(notifs));

      // success
      alert('Deposit approved and user updated.');
      // update UI
      render();
      // send storage event
      window.dispatchEvent(new Event('storage'));
    }

    function handleReject(id) {
      const deposits = JSON.parse(localStorage.getItem('pendingDeposits') || '[]');
      const idx = deposits.findIndex(d => d.id === id);
      if (idx === -1) { alert('Deposit not found'); return; }
      if (!confirm('Reject this deposit?')) return;
      deposits[idx].status = 'rejected';
      deposits[idx].rejectedAt = new Date().toISOString();
      localStorage.setItem('pendingDeposits', JSON.stringify(deposits));

      // notify user
      const dep = deposits[idx];
      const notifs = JSON.parse(localStorage.getItem('notifications') || '[]');
      notifs.unshift({
        id: 'n_' + Date.now(),
        type: 'deposit_rejected',
        to: dep.userEmail,
        body: `Your deposit of KES ${dep.amount} has been rejected by admin.`,
        createdAt: new Date().toISOString(),
        read: false
      });
      localStorage.setItem('notifications', JSON.stringify(notifs));

      alert('Deposit marked as rejected.');
      render();
      window.dispatchEvent(new Event('storage'));
    }

    function handleDelete(id) {
      if (!confirm('Delete this deposit record permanently?')) return;
      let deposits = JSON.parse(localStorage.getItem('pendingDeposits') || '[]');
      deposits = deposits.filter(d => d.id !== id);
      localStorage.setItem('pendingDeposits', JSON.stringify(deposits));
      alert('Deposit deleted.');
      render();
      window.dispatchEvent(new Event('storage'));
    }

    function openUserProfile(email) {
      if (!email) { alert('No user email available'); return; }
      // store a quick pointer and navigate to admin_users.html (if you have it)
      localStorage.setItem('admin_view_user', email);
      // try to navigate to admin_users.html if exists, otherwise alert user details
      if (confirm('Open user profile page?')) {
        window.location.href = 'admin_users.html';
      } else {
        // show quick info
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const user = users.find(u => u.email === email);
        if (!user) { alert('User not found'); return; }
        alert(`User: ${user.full_name || user.email}\nPhone: ${user.phone}\nBalance: KES ${user.balance}`);
      }
    }

    // initial render
    render();

    // also re-render when storage changes
    window.addEventListener('storage', (e) => {
      if (['pendingDeposits','users','notifications','purchases'].includes(e.key)) render();
    });
  });
})();
