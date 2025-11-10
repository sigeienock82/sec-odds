document.addEventListener('DOMContentLoaded', () => {
  const openMenuBtn = document.getElementById('openMenu');
  const closeMenuBtn = document.getElementById('closeMenu');
  const sideMenu = document.getElementById('sideMenu');
  const themeBtn = document.getElementById('themeToggleMenu');
  const sendBtn = document.getElementById('sendMsg');

  if(openMenuBtn) openMenuBtn.onclick = () => sideMenu.classList.add('open');
  if(closeMenuBtn) closeMenuBtn.onclick = () => sideMenu.classList.remove('open');
  if(themeBtn) themeBtn.onclick = () => document.body.classList.toggle('light-theme');

  // Handle sending message
  sendBtn.onclick = () => {
    const name = document.getElementById('msgName').value.trim();
    const contact = document.getElementById('msgContact').value.trim();
    const body = document.getElementById('msgBody').value.trim();

    if(!name || !contact || !body){
      alert('Please fill in all fields.');
      return;
    }

    // Save message to localStorage as notifications for admin
    const messages = JSON.parse(localStorage.getItem('adminMessages') || '[]');
    messages.push({
      id: Date.now(),
      name,
      contact,
      body,
      time: new Date().toLocaleString(),
      read: false
    });
    localStorage.setItem('adminMessages', JSON.stringify(messages));

    alert('Message sent to admin.');
    document.getElementById('msgName').value = '';
    document.getElementById('msgContact').value = '';
    document.getElementById('msgBody').value = '';
  };
});
