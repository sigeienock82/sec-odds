document.addEventListener('DOMContentLoaded', () => {
  const logoutBtn = document.getElementById('adminLogout');
  const postedGamesContainer = document.getElementById('postedGamesContainer');
  const usersContainer = document.getElementById('usersContainer');
  const purchasesContainer = document.getElementById('purchasesContainer');
  const changePasswordContainer = document.getElementById('changePasswordContainer');

  const btnPostedGames = document.getElementById('btnPostedGames');
  const btnUsers = document.getElementById('btnUsers');
  const btnPurchases = document.getElementById('btnPurchases');
  const btnChangePassword = document.getElementById('btnChangePassword');

  logoutBtn.onclick = () => {
    localStorage.removeItem('adminLoggedIn');
    location.href = 'adminlogin.html';
  };

  // Toggle sections
  function hideAll() {
    postedGamesContainer.style.display = 'none';
    usersContainer.style.display = 'none';
    purchasesContainer.style.display = 'none';
    changePasswordContainer.style.display = 'none';
  }

  btnPostedGames.onclick = () => { hideAll(); postedGamesContainer.style.display = 'block'; loadGames(); };
  btnUsers.onclick = () => { hideAll(); usersContainer.style.display = 'block'; loadUsers(); };
  btnPurchases.onclick = () => { hideAll(); purchasesContainer.style.display = 'block'; loadPurchases(); };
  btnChangePassword.onclick = () => { hideAll(); changePasswordContainer.style.display = 'block'; };

  // Load posted games
  function loadGames() {
    const gamesList = document.getElementById('postedGamesList');
    const games = JSON.parse(localStorage.getItem('postedGames')) || [];
    gamesList.innerHTML = '';
    games.forEach((g, i) => {
      const div = document.createElement('div');
      div.className = 'post-card';
      div.innerHTML = `
        <strong>${g.title}</strong><br>
        Package: ${g.packageType}<br>
        Photo: ${g.photo ? `<img src="${g.photo}" style="max-width:200px;border-radius:8px">` : 'No photo'}<br>
        <button onclick="deleteGame(${i})" class="big-btn" style="margin-top:6px">Delete</button>
      `;
      gamesList.appendChild(div);
    });
  }

  window.deleteGame = function(index){
    let games = JSON.parse(localStorage.getItem('postedGames')) || [];
    games.splice(index, 1);
    localStorage.setItem('postedGames', JSON.stringify(games));
    loadGames();
  };

  document.getElementById('addGameBtn').onclick = () => {
    const title = prompt('Game title:');
    const pkg = prompt('Package type (1,3,7,30):');
    const photo = prompt('Photo URL (optional):');
    if(title && pkg){
      const games = JSON.parse(localStorage.getItem('postedGames')) || [];
      games.push({title: title, packageType: pkg, photo: photo || null});
      localStorage.setItem('postedGames', JSON.stringify(games));
      loadGames();
    }
  };

  // Load registered users
  function loadUsers() {
    const usersList = document.getElementById('usersList');
    const users = JSON.parse(localStorage.getItem('users')) || [];
    usersList.innerHTML = '';
    users.forEach((u, i) => {
      const div = document.createElement('div');
      div.className = 'post-card';
      div.innerHTML = `
        <strong>${u.name}</strong><br>
        Email: ${u.email}<br>
        Phone: ${u.phone}<br>
        Password: ${u.password}<br>
        Wallet: KES ${u.wallet || 0}
      `;
      usersList.appendChild(div);
    });
  }

  // Load purchases
  function loadPurchases() {
    const purchasesList = document.getElementById('purchasesList');
    const purchases = JSON.parse(localStorage.getItem('purchases')) || [];
    purchasesList.innerHTML = '';
    purchases.forEach((p, i) => {
      const div = document.createElement('div');
      div.className = 'post-card';
      div.innerHTML = `
        User: ${p.user}<br>
        Package: ${p.packageType}-Day VIP<br>
        Expiry: ${new Date(p.expiry).toLocaleString()}<br>
        Status: ${p.approved ? 'Approved' : 'Pending'}
        ${!p.approved ? `<br><button onclick="approvePurchase(${i})" class="big-btn" style="margin-top:6px">Approve</button>` : ''}
      `;
      purchasesList.appendChild(div);
    });
  }

  window.approvePurchase = function(index){
    let purchases = JSON.parse(localStorage.getItem('purchases')) || [];
    const p = purchases[index];
    p.approved = true;
    localStorage.setItem('purchases', JSON.stringify(purchases));

    // Reflect in user wallet & packages
    let users = JSON.parse(localStorage.getItem('users')) || [];
    let user = users.find(u => u.email === p.user || u.phone === p.user);
    if(user){
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + Number(p.packageType));
      if(!user.packages) user.packages = [];
      user.packages.push({days: Number(p.packageType), expiry: expiry.toISOString()});
      localStorage.setItem('users', JSON.stringify(users));
    }

    loadPurchases();
  };

  // Admin change password
  document.getElementById('changeAdminPassBtn').onclick = () => {
    const cur = document.getElementById('adminCurPass').value;
    const newPass = document.getElementById('adminNewPass').value;
    const confirmPass = document.getElementById('adminConfirmPass').value;
    const storedPass = localStorage.getItem('adminPass') || 'admin123';

    if(cur !== storedPass) return alert('Current password incorrect.');
    if(newPass !== confirmPass) return alert('Passwords do not match.');
    localStorage.setItem('adminPass', newPass);
    alert('Password changed!');
    document.getElementById('adminCurPass').value = '';
    document.getElementById('adminNewPass').value = '';
    document.getElementById('adminConfirmPass').value = '';
  };
});
