// posts.js
document.addEventListener('DOMContentLoaded', ()=>{
  const container = document.getElementById('allPosts') || document.getElementById('postGallery');
  if(!container) return;
  const posts = JSON.parse(localStorage.getItem('posts')||'[]').slice().reverse();
  if(posts.length===0) { container.innerHTML = '<p>No posts yet</p>'; return; }
  container.innerHTML = posts.map(p=>`
    <div class="post" style="margin-bottom:12px">
      <img src="${p.images[0]||''}" alt="">
      <div><strong>${p.title}</strong><br><small>${p.timestamp}</small></div>
    </div>
  `).join('');
});
