// js/register.js
document.addEventListener('DOMContentLoaded', () => {
  // menu wiring
  // global openMenu/closeMenu/toggleTheme from js/global.js are used

  const form = document.getElementById('registerForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const first = (document.getElementById('regFirstName').value || '').trim();
    const last = (document.getElementById('regLastName').value || '').trim();
    const email = (document.getElementById('regEmail').value || '').trim().toLowerCase();
    const phone = (document.getElementById('regPhone').value || '').trim();
    const password = (document.getElementById('regPassword').value || '');
    const confirm = (document.getElementById('regConfirmPassword').value || '');

    if (!first || !last) { alert('Please enter your names'); return; }

    // password rules: at least 5 chars, at least one letter
    if (password.length < 5 || !/[A-Za-z]/.test(password)) {
      alert('Password must be at least 5 characters long and contain a letter');
      return;
    }
    if (password !== confirm) { alert('Passwords do not match'); return; }

    // phone validation: accept +254XXXXXXXXX, +255XXXXXXXXX, +267XXXXXXX
    if (!phone.match(/^\+254\d{9}$|^\+255\d{9}$|^\+267\d{7}$/)) {
      alert('Phone format invalid. Use +254, +255 or +267 formats.');
      return;
    }

    const users = JSON.parse(localStorage.getItem('users') || '[]');

    if (users.some(u => u.email === email)) { alert('Email already registered'); return; }
    if (users.some(u => u.phone === phone)) { alert('Phone already registered'); return; }

    const newUser = {
      id: 'u_' + Date.now(),
      firstName: first,
      lastName: last,
      full_name: `${first} ${last}`.trim(),
      email,
      phone,
      password,
      balance: 0,
      premiumExpiry: null,
      premiumType: null
    };

    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));

    alert('Registration successful. Please log in.');
    window.location.href = 'login.html';
  });
});
