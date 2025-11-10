// js/theme.js
(function(){
  const saved = localStorage.getItem('theme') || '';
  if(saved === 'light') document.body.classList.add('light-theme');

  // helper to toggle and persist
  window.toggleTheme = function(){
    document.body.classList.toggle('light-theme');
    const isLight = document.body.classList.contains('light-theme');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
  };

  // apply toggle buttons (if present)
  document.addEventListener('DOMContentLoaded', ()=>{
    document.querySelectorAll('#themeToggleMenu, .theme-toggle').forEach(btn=>{
      btn.addEventListener('click', (e)=>{
        e.preventDefault();
        toggleTheme();
      });
    });
  });
})();
