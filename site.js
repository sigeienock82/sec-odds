/* js/site.js
   Unified initializer for Sec Odds (localStorage version)
   - Single integration file that wires menu/theme/auth/admin/user flows.
   - Intended to replace/augment page-specific small scripts; safe to include on every page.
*/

(function () {
  'use strict';

  /* --------------------------
     Storage helpers & schema
  ---------------------------*/
  const LS = {
    get(key, fallback = null) {
      try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
      catch (e) { return fallback; }
    },
    set(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
    rawGet(key) { return localStorage.getItem(key); },
    remove(key) { localStorage.removeItem(key); }
  };

  // canonical keys used across the app
  const KEYS = {
    USERS: 'users',
    LOGGED_USER: 'loggedUser',
    CURRENT_USER: 'currentUser',
    ADMIN_LOGGED: 'adminLoggedIn',
    POSTS: 'posts',           // admin-created posts (with images)
    POST_LIST: 'postList',    // posts shown to users (free/premium items with photo,date,desc,type,attachPackage)
    MESSAGES: 'messages',
    NOTIFICATIONS: 'notifications',
    PENDING_DEPOSITS: 'pendingDeposits',
    SITE_BG: 'siteBackground',
    PURCHASES: 'purchases'
  };

  /* --------------------------
     Utility functions
  ---------------------------*/
  function q(id) { return document.getElementById(id); }
  function on(el, ev, fn) { if (!el) return; el.addEventListener(ev, fn); }

  function getCurrentUser() {
    const raw = LS.rawGet(KEYS.CURRENT_USER) || LS.rawGet(KEYS.LOGGED_USER);
    return raw ? JSON.parse(raw) : null;
  }
  function saveCurrentUser(user) {
    if (!user) return;
    localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
    localStorage.setItem(KEYS.LOGGED_USER, JSON.stringify(user));
    window.dispatchEvent(new Event('accountUpdated'));
  }
  function loadUsers() { return LS.get(KEYS.USERS, []); }
  function saveUsers(users) { LS.set(KEYS.USERS, users || []); }

  function formatKES(v) { return 'KES ' + (Number(v || 0)).toLocaleString(); }

  function isAdminLogged() { return localStorage.getItem(KEYS.ADMIN_LOGGED) === 'true'; }

  /* --------------------------
     Menu + click-outside behavior
  ---------------------------*/
  function bindMenu() {
    const sideMenu = q('sideMenu') || document.querySelector('.side-menu');
    // accept both openMenu and menuToggle or #openMenu / #menuToggle
    const openBtns = Array.from(document.querySelectorAll('#openMenu, #menuToggle, .menu-toggle'));
    const closeBtns = Array.from(document.querySelectorAll('#closeMenu, .close-menu'));

    openBtns.forEach(btn => btn && btn.addEventListener('click', () => sideMenu && sideMenu.classList.add('open')));
    closeBtns.forEach(btn => btn && btn.addEventListener('click', () => sideMenu && sideMenu.classList.remove('open')));

    document.addEventListener('click', (e) => {
      if (!sideMenu) return;
      const anyOpenBtn = openBtns.find(b => b && b.contains(e.target));
      if (!sideMenu.contains(e.target) && !anyOpenBtn) sideMenu.classList.remove('open');
    }, { capture: true });
  }

  /* --------------------------
     Theme handling
  ---------------------------*/
  function applyStoredTheme() {
    const t = localStorage.getItem('theme') || 'dark';
    if (t === 'light') document.body.classList.add('light-theme');
    else document.body.classList.remove('light-theme');
  }
  function bindThemeToggles() {
    document.querySelectorAll('#themeToggleMenu, #themeToggle, .theme-toggle').forEach(btn => {
      if (!btn) return;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        document.body.classList.toggle('light-theme');
        localStorage.setItem('theme', document.body.classList.contains('light-theme') ? 'light' : 'dark');
      });
    });
  }

  /* --------------------------
     Background image (site-wide)
  ---------------------------*/
  function applySiteBackground() {
    const bg = localStorage.getItem(KEYS.SITE_BG);
    if (bg) {
      document.body.style.backgroundImage = `url('${bg}')`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'center';
    } else {
      document.body.style.backgroundImage = '';
    }
  }
  function bindSiteBackgroundControls() {
    const bgInput = q('siteBackgroundInput');
    const removeBtn = q('removeBackgroundBtn');
    const bgPreview = q('bgPreview');

    function loadPreview() {
      if (!bgPreview) return;
      bgPreview.innerHTML = '';
      const bg = localStorage.getItem(KEYS.SITE_BG);
      if (bg) {
        const img = document.createElement('img');
        img.src = bg;
        img.style.maxWidth = '220px';
        img.style.borderRadius = '8px';
        img.style.boxShadow = '0 8px 20px rgba(0,0,0,0.4)';
        bgPreview.appendChild(img);
      } else bgPreview.textContent = 'No site background set.';
    }

    if (bgInput) {
      on(bgInput, 'change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const r = new FileReader();
        r.onload = (ev) => {
          localStorage.setItem(KEYS.SITE_BG, ev.target.result);
          applySiteBackground();
          loadPreview();
          alert('Site background set.');
        };
        r.readAsDataURL(file);
      });
    }
    if (removeBtn) {
      on(removeBtn, 'click', () => {
        if (!localStorage.getItem(KEYS.SITE_BG)) return alert('No site background set.');
        if (!confirm('Remove site background?')) return;
        localStorage.removeItem(KEYS.SITE_BG);
        applySiteBackground();
        loadPreview();
        alert('Background removed.');
      });
    }

    loadPreview();
  }

  /* --------------------------
     Notifications counter (header badge)
  ---------------------------*/
  function refreshNotifCount() {
    const el = q('notifCount');
    if (!el) return;
    const messages = LS.get(KEYS.MESSAGES, []);
    const unreadMsgs = messages.filter(m => !m.readByAdmin).length;
    const notifs = LS.get(KEYS.NOTIFICATIONS, []);
    const user = getCurrentUser();
    const userEmail = user?.email;
    const unreadNotifs = notifs.filter(n => !n.read && (!n.to || n.to === userEmail)).length;
    el.textContent = unreadMsgs + unreadNotifs;
  }

  /* --------------------------
     Admin: Post creation & management
     (works if page contains #postOddsForm or #postedGamesList)
  ---------------------------*/
  function adminWirePosts() {
    const postForm = q('postOddsForm');
    const imagesInput = q('gameImages');
    const imagesPreview = q('imagesPreview');
    const postsListEl = q('postedGamesList');

    // helper to render admin posts
    function renderAdminPosts() {
      const posts = LS.get(KEYS.POSTS, []);
      if (!postsListEl) return;
      postsListEl.innerHTML = '';
      if (!posts.length) { postsListEl.textContent = 'No posts yet.'; return; }
      posts.slice().reverse().forEach((p, revIdx) => {
        const idx = posts.length - 1 - revIdx;
        const card = document.createElement('div');
        card.className = 'post-card';
        const imagesHtml = (p.images || []).map(src => `<img src="${src}" style="width:80px;height:56px;object-fit:cover;border-radius:6px">`).join('');
        card.innerHTML = `
          <div style="flex:1">
            <strong>${escapeHtml(p.gameName || p.title || '')}</strong>
            <div style="margin-top:6px">Odds: ${escapeHtml(p.gameOdds||p.odds||'')} • <em>${escapeHtml(p.type||'')}</em></div>
            <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">${imagesHtml}</div>
            <div style="margin-top:8px;font-size:12px;color:rgba(255,255,255,0.8)">Posted: ${p.timestamp || p.date || ''}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end">
            <button class="backBtn delete-post-btn" data-index="${idx}" style="width:auto;padding:8px 12px">Delete</button>
          </div>`;
        postsListEl.appendChild(card);
      });
    }

    // image preview
    if (imagesInput && imagesPreview) {
      on(imagesInput, 'change', (e) => {
        imagesPreview.innerHTML = '';
        const files = Array.from(e.target.files || []);
        files.forEach(file => {
          const r = new FileReader();
          r.onload = (ev) => {
            const img = document.createElement('img');
            img.src = ev.target.result;
            img.style.width = '100px';
            img.style.height = '70px';
            img.style.objectFit = 'cover';
            img.style.borderRadius = '6px';
            imagesPreview.appendChild(img);
          };
          r.readAsDataURL(file);
        });
      });
    }

    // submit form
    if (postForm) {
      on(postForm, 'submit', (ev) => {
        ev.preventDefault();
        const name = (q('gameName')?.value || '').trim();
        const odds = (q('gameOdds')?.value || '').trim();
        const type = (q('oddType')?.value || 'premium');
        const files = Array.from(imagesInput?.files || []);
        if (!name || !odds) return alert('Enter game name and odds.');

        // read images
        const readers = files.map(f => new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.onerror = rej;
          r.readAsDataURL(f);
        }));

        Promise.all(readers).then(imagesBase64 => {
          const posts = LS.get(KEYS.POSTS, []);
          const post = {
            gameName: name,
            gameOdds: odds,
            images: imagesBase64,
            timestamp: new Date().toLocaleString(),
            type
          };
          posts.push(post);
          LS.set(KEYS.POSTS, posts);

          // Also publish to postList so users can see it (simple mapping)
          const postList = LS.get(KEYS.POST_LIST, []);
          // convert to postList item (simple)
          const listItem = {
            date: new Date().toLocaleString(),
            photo: imagesBase64[0] || '',
            desc: `${name} • Odds: ${odds}`,
            type,
            attachPackage: type === 'premium' ? null : null
          };
          postList.push(listItem);
          LS.set(KEYS.POST_LIST, postList);

          renderAdminPosts();
          postForm.reset();
          if (imagesPreview) imagesPreview.innerHTML = '';
          applySiteBackground();
          alert('Post created.');
          window.dispatchEvent(new Event('storage')); // try to notify other listeners
        }).catch(err => { console.error(err); alert('Error reading images'); });
      });
    }

    // delete (delegated)
    if (postsListEl) {
      on(postsListEl, 'click', (e) => {
        const btn = e.target.closest('.delete-post-btn');
        if (!btn) return;
        const idx = Number(btn.dataset.index);
        if (!Number.isFinite(idx)) return;
        if (!confirm('Delete this post?')) return;
        const posts = LS.get(KEYS.POSTS, []);
        posts.splice(idx, 1);
        LS.set(KEYS.POSTS, posts);
        renderAdminPosts();
        alert('Post deleted');
      });
    }

    renderAdminPosts();
  }

  /* --------------------------
     Render free odds on dashboard (freeOddsList)
  ---------------------------*/
  function renderFreeOddsList() {
    const el = q('freeOddsList');
    if (!el) return;
    const list = LS.get(KEYS.POST_LIST, []).filter(p => p.type === 'free' || !p.type);
    el.innerHTML = '';
    if (!list.length) { el.innerHTML = '<p>No free odds yet.</p>'; return; }
    list.slice().reverse().forEach(p => {
      const d = document.createElement('div');
      d.className = 'post-card';
      d.innerHTML = `<strong>${escapeHtml(p.date || '')}</strong><p style="margin-top:6px">${escapeHtml(p.desc || '')}</p>`;
      el.appendChild(d);
    });
  }

  /* --------------------------
     Past posts gallery
  ---------------------------*/
  function bindPastPosts() {
    const gallery = q('gallery');
    if (!gallery) return;
    function loadPosts(filter = 'all') {
      let posts = LS.get(KEYS.POST_LIST, []).slice();
      if (!posts.length) { gallery.innerHTML = '<p>No posts yet.</p>'; return; }
      posts.sort((a, b) => new Date(b.date) - new Date(a.date));
      if (filter !== 'all') {
        if (filter === 'free' || filter === 'premium') posts = posts.filter(p => p.type === filter);
        else posts = posts.filter(p => String(p.attachPackage) === String(filter));
      }
      gallery.innerHTML = '';
      posts.forEach(p => {
        const card = document.createElement('div');
        card.className = 'post-card';
        const attachLabel = p.attachPackage ? `<small style="opacity:0.9">Package: ${p.attachPackage}d</small>` : '';
        card.innerHTML = `<div style="height:140px;overflow:hidden;border-radius:10px"><img src="${p.photo}" style="width:100%;height:100%;object-fit:cover" /></div>
                          <p style="margin-top:8px;font-weight:700">${escapeHtml(p.desc||'')}</p>
                          <p style="opacity:0.8">${escapeHtml(p.date||'')} ${attachLabel}</p>
                          <button class="big-btn viewBtn">View</button>`;
        gallery.appendChild(card);
        card.querySelector('.viewBtn').onclick = () => {
          openViewer(p.photo || '');
        };
      });
    }

    q('filterAll')?.addEventListener('click', () => loadPosts('all'));
    q('filterFree')?.addEventListener('click', () => loadPosts('free'));
    q('filterPremium')?.addEventListener('click', () => loadPosts('premium'));
    q('filter1')?.addEventListener('click', () => loadPosts('1'));
    q('filter3')?.addEventListener('click', () => loadPosts('3'));
    q('filter7')?.addEventListener('click', () => loadPosts('7'));
    q('filter30')?.addEventListener('click', () => loadPosts('30'));

    loadPosts('all');
  }

  /* --------------------------
     Post viewer (simple modal)
  ---------------------------*/
  function openViewer(src) {
    if (!src) return alert('No image to view');
    // if page has photoModal overlay (dashboard), use it
    const modal = q('photoModal') || document.getElementById('photoViewer') || null;
    if (modal) {
      // modal format differences: try modal-image id's
      const img = q('modalImage') || q('viewerImageGallery') || modal.querySelector('img');
      if (img) img.src = src;
      modal.style.display = 'flex';
      modal.style.zIndex = 5000;
      return;
    }
    // fallback: open new tab
    window.open(src, '_blank');
  }
  function closeViewer() {
    const modal = q('photoModal') || document.getElementById('photoViewer') || null;
    if (modal) modal.style.display = 'none';
  }
  window.openViewer = openViewer;
  window.closeViewer = closeViewer;

  /* --------------------------
     Posts listing (front pages)
  ---------------------------*/
  function populatePostsGallery() {
    const container = q('allPosts') || q('postGallery') || q('postGallery');
    if (!container) return;
    const posts = LS.get(KEYS.POSTS, []).slice().reverse();
    if (!posts.length) { container.innerHTML = '<p>No posts yet</p>'; return; }
    container.innerHTML = posts.map(p => `
      <div class="post" style="margin-bottom:12px">
        <img src="${p.images && p.images[0] ? p.images[0] : ''}" alt="">
        <div><strong>${escapeHtml(p.gameName || p.title || '')}</strong><br><small>${escapeHtml(p.timestamp||'')}</small></div>
      </div>
    `).join('');
  }

  /* --------------------------
     Messages & notifications (admin and user)
  ---------------------------*/
  function bindAdminMessages() {
    const container = q('adminMessagesContainer');
    if (!container) return;
    function render() {
      const messages = LS.get(KEYS.MESSAGES, []);
      container.innerHTML = '';
      if (!messages.length) { container.innerHTML = '<p>No messages.</p>'; return; }
      messages.forEach(m => {
        const div = document.createElement('div');
        div.className = 'post-card';
        div.innerHTML = `<strong>${escapeHtml(m.fromName)} • ${escapeHtml(new Date(m.createdAt).toLocaleString())}</strong>
                         <p>${escapeHtml(m.body)}</p>
                         <p style="opacity:0.8">Contact: ${escapeHtml(m.fromContact)} • ${escapeHtml(m.fromEmail)}</p>
                         <div style="margin-top:8px">
                           <button class="dashboard-btn markRead" data-id="${escapeHtml(m.id)}">${m.readByAdmin ? 'Read' : 'Mark Read'}</button>
                           <button class="backBtn replyBtn" data-email="${escapeHtml(m.fromEmail)}" style="margin-left:8px">Reply</button>
                         </div>`;
        container.appendChild(div);
      });

      // attach handlers
      container.querySelectorAll('.markRead').forEach(btn => {
        btn.onclick = () => {
          const id = btn.dataset.id;
          const msgs = LS.get(KEYS.MESSAGES, []);
          const idx = msgs.findIndex(x => x.id === id);
          if (idx >= 0) { msgs[idx].readByAdmin = true; LS.set(KEYS.MESSAGES, msgs); render(); }
        };
      });
      container.querySelectorAll('.replyBtn').forEach(btn => {
        btn.onclick = () => {
          const email = btn.dataset.email;
          const reply = prompt('Type reply to user (this will be stored in notifications for the user):');
          if (!reply) return;
          const notifs = LS.get(KEYS.NOTIFICATIONS, []);
          notifs.unshift({ id: 'n_' + Date.now(), type: 'admin_reply', to: email, body: reply, read: false, createdAt: new Date().toISOString() });
          LS.set(KEYS.NOTIFICATIONS, notifs);
          alert('Reply saved as notification for the user.');
        };
      });
    }
    render();
    window.addEventListener('storage', render);
  }

  function bindUserNotifications() {
    const container = q('userNotifContainer');
    if (!container) return;
    function render() {
      container.innerHTML = '';
      const user = getCurrentUser();
      const notifs = LS.get(KEYS.NOTIFICATIONS, []);
      const replies = notifs.filter(n => n.type === 'admin_reply' && user && n.to === user.email);
      const sysNot = notifs.filter(n => !n.to || (user && n.to === user.email));
      if (!replies.length && !sysNot.length) { container.innerHTML = '<p>No notifications.</p>'; return; }
      if (replies.length) {
        const wrap = document.createElement('div'); wrap.className = 'post-card'; wrap.innerHTML = '<h2>Messages from Admin</h2>';
        replies.forEach(r => {
          const d = document.createElement('div'); d.style.marginTop = '10px';
          d.innerHTML = `<p><strong>Admin replied:</strong> ${escapeHtml(r.body)}</p><p style="opacity:0.8">${escapeHtml(new Date(r.createdAt).toLocaleString())}</p>`;
          wrap.appendChild(d);
        });
        container.appendChild(wrap);
      }
      if (sysNot.length) {
        const wrap2 = document.createElement('div'); wrap2.className = 'post-card'; wrap2.innerHTML = '<h2>System notifications</h2>';
        sysNot.forEach(n => {
          const d = document.createElement('div'); d.style.marginTop = '10px';
          d.innerHTML = `<p>${escapeHtml(n.type)} - ${escapeHtml(n.body || '')}</p><p style="opacity:0.8">${escapeHtml(new Date(n.createdAt).toLocaleString())}</p>`;
          wrap2.appendChild(d);
        });
        container.appendChild(wrap2);
      }
    }
    render();
    window.addEventListener('storage', render);
  }

  /* --------------------------
     Contact form binding (contact page)
  ---------------------------*/
  function bindContactForm() {
    const sendBtn = q('sendMsg') || q('sendMessage') || null;
    if (!sendBtn) return;
    sendBtn.addEventListener('click', () => {
      const name = (q('msgName')?.value || '').trim();
      const contact = (q('msgContact')?.value || '').trim();
      const body = (q('msgBody')?.value || '').trim();
      if (!body) return alert('Please enter a message');
      const current = getCurrentUser();
      const authorEmail = current ? (current.email || current.user_email) : (contact || 'anonymous');
      const messages = LS.get(KEYS.MESSAGES, []);
      const msg = {
        id: 'msg_' + Date.now(),
        fromName: name || (current && (current.full_name || current.firstName)) || 'Anonymous',
        fromContact: contact || (current && (current.phone || current.email)) || '',
        fromEmail: authorEmail,
        body,
        createdAt: new Date().toISOString(),
        readByAdmin: false
      };
      messages.unshift(msg);
      LS.set(KEYS.MESSAGES, messages);

      const notifs = LS.get(KEYS.NOTIFICATIONS, []);
      notifs.unshift({ id: 'n_' + Date.now(), type: 'message_sent', messageId: msg.id, read: false, createdAt: new Date().toISOString() });
      LS.set(KEYS.NOTIFICATIONS, notifs);

      alert('Message sent. Admin will receive it shortly.');
      // clear
      if (q('msgBody')) q('msgBody').value = '';
      if (q('msgName')) q('msgName').value = '';
      if (q('msgContact')) q('msgContact').value = '';
      window.dispatchEvent(new Event('messagesUpdated'));
      window.location.href = 'dashboard.html';
    });
  }

  /* --------------------------
     Deposit flow
  ---------------------------*/
  function bindDepositForm() {
    const form = q('depositForm');
    if (!form) return;
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const phone = (q('depPhone')?.value || '').trim();
      const amount = Number(q('depAmount')?.value || 0);
      const pkg = q('depPackage')?.value || '';
      if (!phone.match(/^\+254\d{9}$|^\+255\d{9}$|^\+267\d{7}$/)) return alert('Phone format invalid. Use +254, +255, or +267.');
      if (!amount || amount <= 0) return alert('Enter a valid amount');
      const user = getCurrentUser();
      if (!user) { alert('Please login first'); location.href = 'login.html'; return; }

      const ok = confirm(`Simulate M-Pesa prompt on ${phone} to pay KES ${amount}? Press OK to create a pending deposit.`);
      if (!ok) return;
      const dep = {
        id: 'dep_' + Date.now(),
        userEmail: user.email || user.user_email || user.username || 'unknown',
        phone,
        amount,
        packageDays: pkg ? Number(pkg) : null,
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      const arr = LS.get(KEYS.PENDING_DEPOSITS, []);
      arr.unshift(dep);
      LS.set(KEYS.PENDING_DEPOSITS, arr);
      localStorage.setItem('lastPendingDeposit', JSON.stringify({ id: dep.id, ts: Date.now() }));
      alert('Deposit simulated and saved as PENDING. Admin must approve it.');
      window.dispatchEvent(new Event('accountUpdated'));
      location.href = 'dashboard.html';
    });
  }

  /* --------------------------
     Packages purchase flow
  ---------------------------*/
  function bindPackageButtons() {
    // buyPackage is defined below so pages can call it from HTML onclick
    window.buyPackage = function (days, price) {
      const raw = LS.rawGet(KEYS.CURRENT_USER) || LS.rawGet(KEYS.LOGGED_USER);
      if (!raw) { alert('Please login'); location.href = 'login.html'; return; }
      const user = JSON.parse(raw);
      const now = new Date();
      if (user.premiumExpiry) {
        const expiry = new Date(user.premiumExpiry);
        if (expiry > now && user.premiumType && Number(user.premiumType) === Number(days)) {
          alert('You already have this package active.');
          return;
        }
      }
      user.balance = Number(user.balance || 0);
      if (user.balance >= price) {
        user.balance = user.balance - Number(price);
        const expiry = new Date(); expiry.setDate(expiry.getDate() + Number(days));
        user.premiumExpiry = expiry.toISOString();
        user.premiumType = days;
        saveCurrentUser(user);
        // update users array
        const users = LS.get(KEYS.USERS, []);
        const idx = users.findIndex(u => u.email === user.email);
        if (idx >= 0) { users[idx] = user; LS.set(KEYS.USERS, users); }
        alert('Purchase successful. Premium active until ' + expiry.toLocaleString());
        window.dispatchEvent(new Event('accountUpdated'));
        location.href = 'dashboard.html';
        return;
      }
      if (confirm('Insufficient balance. Deposit now?')) {
        LS.set('pendingPackage', JSON.stringify({ days, price }));
        location.href = 'deposit.html';
      }
    };
  }

  /* --------------------------
     Register & Login handling
  ---------------------------*/
  function bindRegister() {
    const form = q('registerForm') || null;
    // some register pages used different IDs/inputs; support both heavy and simple cases
    if (!form && document.querySelector('.auth-card input[placeholder="Full Name"]')) {
      // fallback simple page: we created earlier in conversation — can't guarantee IDs so do nothing
      return;
    }
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const first = q('regFirstName')?.value?.trim() || q('regName')?.value?.trim() || '';
      const last = q('regLastName')?.value?.trim() || '';
      const fullName = (first + ' ' + last).trim() || q('regName')?.value?.trim() || '';
      const email = (q('regEmail')?.value || '').trim().toLowerCase();
      const phone = (q('regPhone')?.value || '').trim();
      const password = q('regPassword')?.value || q('regPass')?.value || '';
      const confirm = q('regConfirmPassword')?.value || '';

      if (password.length < 5 || !/[A-Za-z]/.test(password)) return alert('Password must be at least 5 chars and contain a letter');
      if (password !== confirm) return alert('Passwords do not match');
      if (!phone.match(/^\+254\d{9}$|^\+255\d{9}$|^\+267\d{7}$/)) return alert('Phone format invalid');

      const users = LS.get(KEYS.USERS, []);
      if (users.some(u => u.email === email || u.phone === phone)) return alert('User already exists');
      const newUser = { full_name: fullName, firstName: first, lastName: last, email, phone, password, balance: 0 };
      users.push(newUser);
      LS.set(KEYS.USERS, users);
      alert('Registration successful — please login.');
      window.location.href = 'login.html';
    });
  }

  function bindLogin() {
    const form = q('loginForm');
    if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const id = (q('loginIdentifier')?.value || '').trim().toLowerCase();
      const password = q('loginPassword')?.value || '';
      // admin shortcut
      if (id === 'sigeienock83@gmail.com' && password === 'Sigei365') {
        localStorage.setItem(KEYS.ADMIN_LOGGED, 'true');
        location.href = 'admin.html';
        return;
      }
      const users = LS.get(KEYS.USERS, []);
      const user = users.find(u => ((u.email === id) || (u.phone === id)) && (u.password === password));
      if (!user) return alert('Invalid credentials');
      saveCurrentUser(user);
      localStorage.setItem('userEmail', user.email || '');
      localStorage.setItem('isLoggedIn', 'true');
      alert('Login successful');
      location.href = 'dashboard.html';
    });
  }

  /* --------------------------
     Change password page
  ---------------------------*/
  function bindChangePassword() {
    const btn = q('changeBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const cur = (q('curPass')?.value || '').trim();
      const np = (q('newPass')?.value || '').trim();
      const cp = (q('confirmPass')?.value || '').trim();
      if (np.length < 5 || !/[A-Za-z]/.test(np)) return alert('New password must be at least 5 chars and include a letter');
      if (np !== cp) return alert('New passwords do not match');

      const userRaw = LS.rawGet(KEYS.CURRENT_USER) || LS.rawGet(KEYS.LOGGED_USER);
      if (!userRaw) return alert('Not logged in.'); // optionally redirect
      const user = JSON.parse(userRaw);
      if ((user.password || user.pass || user.password) !== cur) return alert('Current password incorrect');

      user.password = np; user.pass = np;
      // update users array
      const users = LS.get(KEYS.USERS, []);
      const idx = users.findIndex(u => (u.email && user.email && u.email === user.email) || (u.phone && user.phone && u.phone === user.phone));
      if (idx >= 0) { users[idx].password = np; LS.set(KEYS.USERS, users); }
      saveCurrentUser(user);
      alert('Password changed. Please login again.');
      LS.remove(KEYS.CURRENT_USER); LS.remove(KEYS.LOGGED_USER); LS.remove('isLoggedIn');
      location.href = 'login.html';
    });
  }

  /* --------------------------
     My Account page
  ---------------------------*/
  function bindMyAccount() {
    if (!q('accName')) return;
    function refreshAccountUI() {
      const user = getCurrentUser();
      if (!user) { setTimeout(() => location.href = 'login.html', 700); return; }
      q('accName').textContent = user.full_name || (user.firstName || '') + ' ' + (user.lastName || '');
      q('accEmail').textContent = user.email || 'N/A';
      q('accPhone').textContent = user.phone || 'N/A';
      q('accBalance').textContent = formatKES(user.balance || 0);
      const expiryRaw = user.premiumExpiry || null;
      if (expiryRaw) {
        const expiryDate = new Date(expiryRaw);
        if (!isNaN(expiryDate)) {
          q('accPremium').textContent = expiryDate > new Date() ? 'Active' : 'Expired';
          q('accExpiry').textContent = expiryDate.toLocaleString();
        } else { q('accPremium').textContent = 'Free'; q('accExpiry').textContent = 'None'; }
      } else { q('accPremium').textContent = 'Free'; q('accExpiry').textContent = 'None'; }
    }
    // expose utility functions used by pages
    window.openMenu = () => document.querySelector('.side-menu')?.classList.add('open');
    window.closeMenu = () => document.querySelector('.side-menu')?.classList.remove('open');
    window.toggleTheme = () => { document.body.classList.toggle('light-theme'); localStorage.setItem('theme', document.body.classList.contains('light-theme') ? 'light' : 'dark'); };
    window.logoutUser = () => { LS.remove(KEYS.LOGGED_USER); LS.remove(KEYS.CURRENT_USER); LS.remove('isLoggedIn'); location.href = 'login.html'; };

    refreshAccountUI();
    window.addEventListener('storage', refreshAccountUI);
    window.addEventListener('accountUpdated', refreshAccountUI);
  }

  /* --------------------------
     Dashboard rendering (free/premium)
  ---------------------------*/
  function bindDashboard() {
    if (!q('freeOddsList') && !q('premiumStatus')) return;

    // free list
    renderFreeOddsList();

    // notifications count
    refreshNotifCount();

    // view free photo button
    q('viewFreePhoto')?.addEventListener('click', () => {
      const posts = LS.get(KEYS.POST_LIST, []);
      const free = posts.filter(p => p.type === 'free');
      if (!free.length) return alert('No free photo');
      openViewer(free[0].photo || '');
    });

    // premium check
    function checkPremiumStatus() {
      const user = getCurrentUser();
      const statusEl = q('premiumStatus');
      const viewBtn = q('viewPackagePhoto');
      if (viewBtn) viewBtn.style.display = 'none';
      if (!statusEl) return;
      if (!user) { statusEl.textContent = 'No active premium'; return; }
      const expiry = user.premiumExpiry ? new Date(user.premiumExpiry) : null;
      if (expiry && expiry > new Date()) {
        statusEl.textContent = `Premium active until ${expiry.toLocaleString()}`;
        if (user.premiumType) {
          const posts = LS.get(KEYS.POST_LIST, []);
          const related = posts.filter(p => p.type === 'premium' && String(p.attachPackage) === String(user.premiumType));
          if (related.length && viewBtn) {
            viewBtn.style.display = 'inline-block';
            viewBtn.onclick = () => openViewer(related.sort((a,b)=>new Date(b.date)-new Date(a.date))[0].photo);
          } else {
            const anyPremium = posts.filter(p => p.type === 'premium');
            if (anyPremium.length && viewBtn) {
              viewBtn.style.display = 'inline-block';
              viewBtn.onclick = () => openViewer(anyPremium.sort((a,b)=>new Date(b.date)-new Date(a.date))[0].photo);
            }
          }
        }
      } else { statusEl.textContent = 'No active premium'; }
    }
    checkPremiumStatus();
    window.addEventListener('storage', () => { renderFreeOddsList(); checkPremiumStatus(); refreshNotifCount(); });
  }

  /* --------------------------
     Utilities
  ---------------------------*/
  function escapeHtml(s) {
    if (!s && s !== 0) return '';
    return String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  /* --------------------------
     Initialization - run on DOM ready
  ---------------------------*/
  document.addEventListener('DOMContentLoaded', () => {
    applyStoredTheme();
    bindMenu();
    bindThemeToggles();
    bindSiteBackgroundControls();
    applySiteBackground();
    bindSiteBackgroundControls(); // safe to call twice (idempotent)
    bindAdminPosts();
    adminWirePosts();        // admin posting handling
    bindPastPosts();
    bindDepositForm();
    bindPackageButtons();
    bindRegister();
    bindLogin();
    bindChangePassword();
    bindMyAccount();
    bindDashboard();
    populatePostsGallery();
    bindAdminMessages();
    bindUserNotifications();
    bindContactForm();
    bindPackageButtons();
    bindPastPosts();

    // global listeners
    window.addEventListener('storage', () => {
      // update notif count & maybe UI parts
      refreshNotifCount();
    });

    // wire simple elements if present
    q('adminLogout')?.addEventListener('click', () => { LS.remove(KEYS.ADMIN_LOGGED); location.href = 'adminlogin.html'; });
    q('smallLogout')?.addEventListener('click', () => { LS.remove(KEYS.CURRENT_USER); LS.remove(KEYS.LOGGED_USER); LS.remove('isLoggedIn'); location.href = 'index.html'; });
  });

})();
