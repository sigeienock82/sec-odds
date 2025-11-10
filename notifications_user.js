// js/notifications_user.js
document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('userNotifContainer');

  function getCurrentUser() {
    const raw = localStorage.getItem('currentUser') || localStorage.getItem('loggedUser');
    return raw ? JSON.parse(raw) : null;
  }

  function render() {
    const user = getCurrentUser();
    if (!user) { container.innerHTML = '<p>Please login to see notifications.</p>'; return; }

    container.innerHTML = '';
    const notifs = JSON.parse(localStorage.getItem('notifications') || '[]');
    const replies = notifs.filter(n => n.type === 'admin_reply' && n.to === user.email);
    const sys = notifs.filter(n => (!n.to || n.to === user.email) && n.type !== 'admin_reply');

    if (replies.length === 0 && sys.length === 0) { container.innerHTML = '<p>No notifications.</p>'; return; }

    if (replies.length) {
      const wrap = document.createElement('div'); wrap.className = 'post-card'; wrap.innerHTML = '<h2>Messages from Admin</h2>';
      replies.forEach(r => {
        const dd = document.createElement('div'); dd.style.marginTop = '10px';
        dd.innerHTML = `<p>${r.body}</p><p style="opacity:0.8">${new Date(r.createdAt).toLocaleString()}</p>`;
        wrap.appendChild(dd);
      });
      container.appendChild(wrap);
    }

    if (sys.length) {
      const wrap2 = document.createElement('div'); wrap2.className = 'post-card'; wrap2.innerHTML = '<h2>System notifications</h2>';
      sys.forEach(n => {
        const dd = document.createElement('div'); dd.style.marginTop = '10px';
        dd.innerHTML = `<p>${n.body || n.type}</p><p style="opacity:0.8">${new Date(n.createdAt).toLocaleString()}</p>`;
        wrap2.appendChild(dd);
      });
      container.appendChild(wrap2);
    }
  }

  render();
  window.addEventListener('storage', () => render());
});
