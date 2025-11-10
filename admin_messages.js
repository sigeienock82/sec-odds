// js/admin_messages.js
document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('adminMessagesContainer');

  function render(){
    const messages = JSON.parse(localStorage.getItem('messages') || '[]');
    container.innerHTML = '';
    if(messages.length === 0){ container.innerHTML = '<p>No messages.</p>'; return; }
    messages.forEach(m => {
      const div = document.createElement('div'); div.className='post-card';
      div.innerHTML = `<strong>${m.fromName} • ${new Date(m.createdAt).toLocaleString()}</strong>
                       <p>${m.body}</p>
                       <p style="opacity:0.8">Contact: ${m.fromContact} • ${m.fromEmail}</p>
                       <div style="margin-top:8px">
                         <button class="dashboard-btn markRead" data-id="${m.id}">${m.readByAdmin ? 'Read' : 'Mark Read'}</button>
                         <button class="backBtn replyBtn" data-email="${m.fromEmail}" style="margin-left:8px">Reply</button>
                       </div>`;
      container.appendChild(div);
    });

    container.querySelectorAll('.markRead').forEach(btn=>{
      btn.onclick = ()=> {
        const id = btn.dataset.id;
        const messages = JSON.parse(localStorage.getItem('messages') || '[]');
        const idx = messages.findIndex(x=>x.id===id);
        if(idx>=0){ messages[idx].readByAdmin = true; localStorage.setItem('messages', JSON.stringify(messages)); render(); }
      };
    });

    container.querySelectorAll('.replyBtn').forEach(btn=>{
      btn.onclick = ()=> {
        const email = btn.dataset.email;
        const reply = prompt('Type reply to user (this will be stored in notifications for the user):');
        if(!reply) return;
        const notifs = JSON.parse(localStorage.getItem('notifications') || '[]');
        notifs.unshift({ id:'n_'+Date.now(), type:'admin_reply', to: email, body:reply, read:false, createdAt: new Date().toISOString() });
        localStorage.setItem('notifications', JSON.stringify(notifs));
        alert('Reply saved as notification to user.');
      };
    });
  }

  render();
  window.addEventListener('storage', (e)=> render());
});
