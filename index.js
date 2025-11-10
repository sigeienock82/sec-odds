// Handle side menu toggling
document.addEventListener('DOMContentLoaded', () => {
  const openMenuBtn = document.getElementById('openMenu');
  const closeMenuBtn = document.getElementById('closeMenu');
  const sideMenu = document.getElementById('sideMenu');

  if(openMenuBtn) openMenuBtn.onclick = () => sideMenu.classList.add('open');
  if(closeMenuBtn) closeMenuBtn.onclick = () => sideMenu.classList.remove('open');

  const themeBtn = document.getElementById('themeToggleMenu');
  if(themeBtn) themeBtn.onclick = () => document.body.classList.toggle('light-theme');
});
