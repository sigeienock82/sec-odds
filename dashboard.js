// js/dashboard.js
document.addEventListener('DOMContentLoaded', () => {
  // UI elements
  const sideMenu = document.getElementById('sideMenu');
  const openMenuBtn = document.querySelector('.menu-toggle');
  const notifBtn = document.getElementById('notifBtn');
  const notifCountEl = document.getElementById('notifCount');
  const logoutBtn = document.getElementById('smallLogout');

  // Wiring (openMenu/closeMenu/toggleTheme from global.js)
  openMenuBtn && (openMenuBtn.onclick = () => openMenu());
  document.querySelector('.close-menu') && (document.querySelector('.close-menu').onclick = () => closeMenu());
  notifBtn && (notifBtn.onclick = () => window.location.href = 'notifications.html');
  logoutBtn && (logoutBtn.onclick = () => { localStorage.removeItem('currentUser'); localStorage.removeItem('loggedUser'); localStorage.removeItem('isLoggedIn'); window.location.href = 'index.html'; });

  // helpers
  function getCurrentUser() {
    const raw = localStorage.getItem('currentUser') || localStorage.getItem('loggedUser');
    return raw ? JSON.parse(raw) : null;
  }

  // Notifications count: unread admin replies + system notifs for user
  function loadNotificationsCount() {
    const user = getCurrentUser();
    const messages = JSON.parse(localStorage.getItem('messages') || '[]');
    const unreadMsgs = messages.filter(m => !m.readByAdmin && user && (m.fromEmail === (user.email))).length; // user's own sent messages not necessarily unread by user; keep simple: count admin replies later
    // count admin replies for this user
    const notifs = JSON.parse(localStorage.getItem('notifications') || '[]');
    const adminReplies = notifs.filter(n => n.type === 'admin_reply' && user && n.to === user.email && !n.read).length;
    // generic notifs addressed to user
    const userNotifs = notifs.filter(n => n.to === user.email && !n.read).length;
    const total = adminReplies + userNotifs;
    notifCountEl.textContent = total;
  }

  loadNotificationsCount();

  // Load free odds list
  function loadFreeOdds() {
    const posts = JSON.parse(localStorage.getItem('postList') || '[]');
    const free = posts.filter(p => p.type === 'free');
    const freeList = document.getElementById('freeOddsList');
    freeList.innerHTML = '';
    if (!free.length) {
      freeList.innerHTML = '<p>No free odds yet.</p>';
      return;
    }
    free.forEach(p => {
      const d = document.createElement('div');
      d.className = 'post-card';
      d.innerHTML = `<strong>${p.date}</strong><p>${p.desc || ''}</p>`;
      freeList.appendChild(d);
    });
  }
  loadFreeOdds();

  // Show latest free photo
  document.getElementById('viewFreePhoto').onclick = () => {
    const posts = JSON.parse(localStorage.getItem('postList') || '[]');
    const free = posts.filter(p => p.type === 'free');
    if (!free.length) { alert('No free photo available'); return; }
    showPhoto(free[0].photo, free[0].date);
  };

  // Premium status and viewPackagePhoto
  function checkPremium() {
    const user = getCurrentUser();
    const statusEl = document.getElementById('premiumStatus');
    const viewBtn = document.getElementById('viewPackagePhoto');
    viewBtn.style.display = 'none';

    if (!user) { statusEl.textContent = 'No active premium'; return; }
    const expiry = user.premiumExpiry ? new Date(user.premiumExpiry) : null;
    if (expiry && expiry > new Date()) {
      statusEl.textContent = `Premium active until ${expiry.toLocaleString()}`;
      // show view button only for the package the user bought (premiumType)
      if (user.premiumType) {
        const posts = JSON.parse(localStorage.getItem('postList') || '[]');
        // find latest post with attachPackage == user's premiumType
        const related = posts.filter(p => p.type === 'premium' && String(p.attachPackage) === String(user.premiumType));
        if (related.length) {
          related.sort((a,b) => new Date(b.date) - new Date(a.date));
          viewBtn.style.display = 'inline-block';
          viewBtn.onclick = () => showPhoto(related[0].photo, related[0].date);
        } else {
          // if none for that package, try any premium post
          const anyPremium = posts.filter(p => p.type === 'premium' && !p.attachPackage);
          if (anyPremium.length) {
            anyPremium.sort((a,b) => new Date(b.date) - new Date(a.date));
            viewBtn.style.display = 'inline-block';
            viewBtn.onclick = () => showPhoto(anyPremium[0].photo, anyPremium[0].date);
          }
        }
      }
    } else {
      statusEl.textContent = 'No active premium';
    }
  }
  checkPremium();

  // Photo modal helpers
  const photoModal = document.getElementById('photoModal');
  const modalImage = document.getElementById('modalImage');
  const modalDate = document.getElementById('modalDate');
  const closePhoto = document.getElementById('closePhoto');
  closePhoto && (closePhoto.onclick = () => { photoModal.style.display = 'none'; });

  function showPhoto(src, date) {
    modalImage.src = src;
    modalDate.textContent = date || '';
    photoModal.style.display = 'flex';
    // "best-effort" screenshot deterrent
    window.addEventListener('keydown', blockPrint);
  }
  function blockPrint(e) { if (e.key === 'PrintScreen') { e.preventDefault(); alert('Screenshots disabled for premium content'); } }

  // listen to storage changes
  window.addEventListener('storage', (e) => {
    if (['postList', 'currentUser', 'loggedUser', 'notifications'].includes(e.key)) {
      loadFreeOdds(); checkPremium(); loadNotificationsCount();
    }
  });

});
