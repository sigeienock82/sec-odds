// js/packages.js
// Handles package buying, unlocked state, auto expiry checks and viewing package photo

document.addEventListener('DOMContentLoaded', () => {
  // element refs
  const buy1 = document.getElementById('buy1');
  const buy3 = document.getElementById('buy3');
  const buy7 = document.getElementById('buy7');
  const buy30 = document.getElementById('buy30');

  const status1 = document.getElementById('status1');
  const status3 = document.getElementById('status3');
  const status7 = document.getElementById('status7');
  const status30 = document.getElementById('status30');

  const modal = document.getElementById('pkgPhotoModal');
  const closePkgPhoto = document.getElementById('closePkgPhoto');
  const pkgModalImage = document.getElementById('pkgModalImage');
  const pkgModalDate = document.getElementById('pkgModalDate');

  // prices
  const PRICES = { 1: 400, 3: 1350, 7: 2000, 30: 1000 };

  // helper: get current user
  function getCurrentUser() {
    const raw = localStorage.getItem('currentUser') || localStorage.getItem('loggedUser');
    return raw ? JSON.parse(raw) : null;
  }

  // helper: save current user and reflect to users array
  function saveCurrentUser(user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
    localStorage.setItem('loggedUser', JSON.stringify(user));
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const idx = users.findIndex(u => u.email === user.email);
    if (idx >= 0) { users[idx] = user; localStorage.setItem('users', JSON.stringify(users)); }
  }

  // function: update status elements (shows "Status: Unlocked until {expiry}" if active)
  function updateStatuses() {
    const user = getCurrentUser();
    resetStatusElements();
    if (!user) return;

    const now = new Date();
    const expiry = user.premiumExpiry ? new Date(user.premiumExpiry) : null;
    const pkg = user.premiumType ? Number(user.premiumType) : null;

    // set each based on whether the currently active package matches it and still active
    [1,3,7,30].forEach(days => {
      const el = document.getElementById('status' + days);
      if (expiry && expiry > now && pkg === days) {
        el.innerHTML = `Status: Unlocked until ${expiry.toLocaleString()}`;
        // optional: disable buy button or keep it clickable to view
        const btn = document.getElementById('buy' + days);
        btn.disabled = false; // still clickable to view
        btn.style.cursor = 'pointer';
      } else {
        el.innerHTML = '';
      }
    });
  }

  function resetStatusElements() {
    [status1, status3, status7, status30].forEach(s => { s.innerHTML = ''; });
    [buy1,buy3,buy7,buy30].forEach(b => {
      b.disabled = false;
      b.style.opacity = '1';
      b.style.pointerEvents = 'auto';
      b.textContent = b.getAttribute('data-original') || b.textContent;
    });
  }

  // save the original button labels (in case CSS or JS changed)
  [buy1,buy3,buy7,buy30].forEach(b => {
    b.setAttribute('data-original', b.textContent);
  });

  // buy process: tries immediate wallet deduction; if insufficient, redirect to deposit with pendingPackage
  function buyPackage(days) {
    const user = getCurrentUser();
    if (!user) { alert('Please login to buy packages'); window.location.href = 'login.html'; return; }

    const now = new Date();
    if (user.premiumExpiry) {
      const expiry = new Date(user.premiumExpiry);
      if (expiry > now && Number(user.premiumType) === Number(days)) {
        // Already active same package — per your choice, clicking unlock should open package photo modal
        openPackagePhoto(days);
        return;
      }
    }

    // if user has sufficient balance, deduct and activate
    user.balance = Number(user.balance || 0);
    const price = PRICES[days];
    if (user.balance >= price) {
      user.balance = user.balance - price;
      const expiry = new Date(); expiry.setDate(expiry.getDate() + Number(days));
      user.premiumExpiry = expiry.toISOString();
      user.premiumType = days;
      saveCurrentUser(user);
      // create a purchase record for admin to view (optional)
      addPurchaseRecord(user, days, price, expiry);
      alert('Purchase successful. Premium active until ' + expiry.toLocaleString());
      updateStatuses();
      // broadcast storage change
      window.dispatchEvent(new Event('storage'));
      return;
    }

    // else not enough balance: prompt deposit flow
    if (confirm('Insufficient balance. Go to Deposit and simulate payment?')) {
      localStorage.setItem('pendingPackage', JSON.stringify({ days, price }));
      window.location.href = 'deposit.html';
    }
  }

  // add a purchases array record
  function addPurchaseRecord(user, days, price, expiry) {
    const purchases = JSON.parse(localStorage.getItem('purchases') || '[]');
    purchases.unshift({
      id: 'p_' + Date.now(),
      userEmail: user.email,
      userName: user.full_name || (user.firstName + ' ' + user.lastName),
      phone: user.phone,
      packageDays: days,
      amount: price,
      expiry: expiry.toISOString(),
      createdAt: new Date().toISOString()
    });
    localStorage.setItem('purchases', JSON.stringify(purchases));
  }

  // open package photo modal for the given package (opens latest posted photo that has attachPackage === days)
  function openPackagePhoto(days) {
    const posts = JSON.parse(localStorage.getItem('postList') || '[]');
    // find premium posts that were attached to this package
    let related = posts.filter(p => p.type === 'premium' && String(p.attachPackage) === String(days));
    // sort newest first
    related.sort((a,b) => new Date(b.date) - new Date(a.date));
    if (!related.length) {
      alert('No photo posted for this package yet.');
      return;
    }
    const latest = related[0];
    pkgModalImage.src = latest.photo;
    pkgModalDate.textContent = latest.date || '';
    modal.style.display = 'flex';
  }

  // modal close
  closePkgPhoto && (closePkgPhoto.onclick = () => { modal.style.display = 'none'; });

  // wire buy buttons
  buy1 && (buy1.onclick = () => buyPackage(1));
  buy3 && (buy3.onclick = () => buyPackage(3));
  buy7 && (buy7.onclick = () => buyPackage(7));
  buy30 && (buy30.onclick = () => buyPackage(30));

  // when page loads set statuses
  updateStatuses();

  // auto expiry checker: re-evaluate every 60 seconds
  setInterval(() => {
    // reload current user from storage to check expiry
    const user = getCurrentUser();
    if (!user) return;
    if (user.premiumExpiry) {
      const expiry = new Date(user.premiumExpiry);
      if (expiry <= new Date()) {
        // expired — clear premium info
        user.premiumExpiry = null;
        user.premiumType = null;
        saveCurrentUser(user);
      }
    }
    updateStatuses();
  }, 60 * 1000); // 60 seconds

  // listen for storage changes to update statuses
  window.addEventListener('storage', (e) => {
    if (['currentUser', 'loggedUser', 'purchases', 'postList'].includes(e.key)) updateStatuses();
  });

  // Also update status on focus (in case something changed elsewhere)
  window.addEventListener('focus', updateStatuses);

});
