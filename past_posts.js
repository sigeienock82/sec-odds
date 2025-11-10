// js/past_posts.js
document.addEventListener('DOMContentLoaded', () => {
  const gallery = document.getElementById('gallery');
  function loadPosts(filter){
    const posts = JSON.parse(localStorage.getItem('postList') || '[]');
    if(!posts || posts.length === 0){ gallery.innerHTML = '<p>No posts yet.</p>'; return; }
    // sort newest -> oldest by saved date (we saved using toLocaleString earlier; to be safe, use Date.parse of date field)
    posts.sort((a,b) => {
      return new Date(b.date) - new Date(a.date);
    });

    let list = posts.slice();
    if(filter && filter !== 'all'){
      if(filter === 'free') list = list.filter(p=>p.type==='free');
      else if(filter === 'premium') list = list.filter(p=>p.type==='premium');
      else list = list.filter(p => String(p.attachPackage) === String(filter));
    }

    gallery.innerHTML = '';
    list.forEach(p => {
      const card = document.createElement('div'); card.className = 'post-card';
      const attachLabel = p.attachPackage ? `<small style="opacity:0.9">Package: ${p.attachPackage}d</small>` : '';
      card.innerHTML = `<div style="height:140px;overflow:hidden;border-radius:10px"><img src="${p.photo}" style="width:100%;height:100%;object-fit:cover" /></div>
                        <p style="margin-top:8px;font-weight:700">${p.desc || ''}</p>
                        <p style="opacity:0.8">${p.date} ${attachLabel}</p>
                        <button class="big-btn viewBtn">View</button>`;
      gallery.appendChild(card);

      card.querySelector('.viewBtn').onclick = () => {
        const overlay = document.createElement('div'); overlay.className='photo-modal-overlay';
        overlay.innerHTML = `<div class="photo-modal-content"><button class="close-photo">×</button><img src="${p.photo}"></div>`;
        document.body.appendChild(overlay);
        overlay.querySelector('.close-photo').onclick = ()=> document.body.removeChild(overlay);
      };
    });
  }

  document.getElementById('filterAll').onclick = ()=> loadPosts('all');
  document.getElementById('filterFree').onclick = ()=> loadPosts('free');
  document.getElementById('filterPremium').onclick = ()=> loadPosts('premium');
  document.getElementById('filter1').onclick = ()=> loadPosts('1');
  document.getElementById('filter3').onclick = ()=> loadPosts('3');
  document.getElementById('filter7').onclick = ()=> loadPosts('7');
  document.getElementById('filter30').onclick = ()=> loadPosts('30');

  loadPosts('all');
});
