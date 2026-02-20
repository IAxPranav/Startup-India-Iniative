// messages.js — renders conversation list and message threads, allows sending messages
// messages.js — renders conversation list and message threads, allows sending messages
(async function(){
  try{
  console.log('messages.js loaded');
  const convList = document.getElementById('msg-list-items');
  const detailPanel = document.getElementById('msg-detail-panel');
  const convBadge = document.getElementById('conv-badge');

  async function loadConversations(){
    convList.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><span>Loading...</span></div>';
    try{
      const res = await fetch('/api/conversations');
      const json = await res.json();
      if(!json.success) { convList.innerHTML = '<div class="empty">No conversations</div>'; return; }
      renderConversations(json.conversations || []);
    }catch(e){ convList.innerHTML = '<div class="empty">Failed to load</div>'; }
  }

  function renderConversations(list){
    convList.innerHTML = '';
    convBadge.textContent = list.length;
    if(!list.length){ convList.innerHTML = '<div class="empty">No conversations yet</div>'; return; }
    list.forEach(c=>{
      const el = document.createElement('div'); el.className = 'conv-item';
      el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><div>
        <div style="font-weight:700">${c.startup_name}</div>
        <div class="small-muted">${c.sector} • Founder: ${c.founder_name}</div>
        </div><div style="text-align:right"><div class="small-muted">${c.last_at? new Date(c.last_at).toLocaleString():''}</div></div></div>`;
      el.addEventListener('click', ()=>openConversation(c.id));
      convList.appendChild(el);
    });
  }

  async function openConversation(id){
    detailPanel.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><span>Loading...</span></div>';
    try{
      const res = await fetch(`/api/conversations/${id}/messages`);
      const json = await res.json();
      if(!json.success){ detailPanel.innerHTML = '<div class="empty">Unable to load messages</div>'; return; }
      renderThread(id, json.messages || []);
    }catch(e){ detailPanel.innerHTML = '<div class="empty">Failed</div>'; }
  }

  function renderThread(convId, messages){
    detailPanel.innerHTML = '';
    const header = document.createElement('div'); header.className='msg-thread-header'; header.innerHTML = '<div style="font-weight:700">Conversation</div>';
    const thread = document.createElement('div'); thread.className='msg-thread'; thread.style.padding='12px'; thread.style.display='flex'; thread.style.flexDirection='column'; thread.style.gap='8px'; thread.style.maxHeight='420px'; thread.style.overflow='auto';
    messages.forEach(m=>{
      const me = document.createElement('div'); me.className = 'message'+(m.sender_role==='investor'? ' self':''); me.textContent = m.message; me.style.padding='10px'; me.style.borderRadius='8px'; me.style.background = m.sender_role==='investor'? '#dbeafe':'#eef2ff'; me.style.alignSelf = m.sender_role==='investor'? 'flex-end':'flex-start'; thread.appendChild(me);
    });
    const inputWrap = document.createElement('div'); inputWrap.style.display='flex'; inputWrap.style.gap='8px'; inputWrap.style.marginTop='12px';
    const input = document.createElement('input'); input.type='text'; input.placeholder='Type a message…'; input.style.flex='1'; input.style.padding='10px'; input.style.borderRadius='8px'; input.style.border='1px solid #e6eefc';
    const send = document.createElement('button'); send.className='btn btn-primary'; send.textContent='Send';
    send.addEventListener('click', async ()=>{
      const text = input.value.trim(); if(!text) return; send.disabled=true;
      const r = await fetch(`/api/conversations/${convId}/messages`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text})});
      const j = await r.json(); send.disabled=false; if(j.success){
        thread.appendChild((()=>{const d=document.createElement('div'); d.className='message self'; d.textContent=text; d.style.padding='10px'; d.style.borderRadius='8px'; d.style.background='#dbeafe'; d.style.alignSelf='flex-end'; return d; })());
        input.value=''; thread.scrollTop = thread.scrollHeight;
      } else alert('Send failed');
    });
    inputWrap.appendChild(input); inputWrap.appendChild(send);

    detailPanel.appendChild(header); detailPanel.appendChild(thread); detailPanel.appendChild(inputWrap);
  }

  // initial
  loadConversations();
  // expose openConversation for other UI parts
  window.openConversation = openConversation;
  }catch(err){ console.error('Error initializing messages.js', err); }
})();
