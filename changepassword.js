// js/changepassword.js
document.addEventListener('DOMContentLoaded', () => {
  const changeBtn = document.getElementById('changeBtn');

  changeBtn.addEventListener('click', () => {
    const cur = (document.getElementById('curPass').value || '').trim();
    const np = (document.getElementById('newPass').value || '').trim();
    const cp = (document.getElementById('confirmPass').value || '').trim();

    if (!cur || !np || !cp) { alert('Please fill all fields'); return; }
    if (np.length < 5 || !/[A-Za-z]/.test(np)) { alert('New password must be at least 5 chars and include a letter'); return; }
    if (np !== cp) { alert('New passwords do not match'); return; }

    const currentRaw = localStorage.getItem('currentUser') || localStorage.getItem('loggedUser');
    if (!currentRaw) { alert('You must be logged in to change password'); window.location.href = 'login.html'; return; }
    const current = JSON.parse(currentRaw);

    if (current.password !== cur) { alert('Current password incorrect'); return; }

    // update password in users array
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const idx = users.findIndex(u => u.email === current.email);
    if (idx === -1) { alert('User not found'); return; }

    users[idx].password = np;
    localStorage.setItem('users', JSON.stringify(users));

    // update current user and force re-login
    localStorage.removeItem('currentUser');
    localStorage.removeItem('loggedUser');
    localStorage.removeItem('isLoggedIn');

    alert('Password changed. Please login again.');
    window.location.href = 'login.html';
  });
});
