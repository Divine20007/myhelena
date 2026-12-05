/* Message box: lets Helena leave you a note after the secret message, straight to Discord/Telegram.
   Loads after guest.js. Only shows itself once the secret-mode reveal (the letter) has finished. */
(function () {
  const FN = 'https://bkuipfnuvrlegiucoejl.supabase.co/functions/v1/helena-notify';
  const REST = 'https://bkuipfnuvrlegiucoejl.supabase.co/rest/v1/helena_messages?select=sender,body,at&order=at.asc&limit=200';
  const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJrdWlwZm51dnJsZWdpdWNvZWpsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwMjczMjksImV4cCI6MjExMTYwMzMyOX0.xBxkM6VlMOvaqJAXbg0XvUj53lciz53afhzQf2jPQ8c';
  function post(body) { return fetch(FN, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) }).then(r => r.json()).catch(() => ({ ok: false })); }

  function build() {
    const wrap = document.createElement('div');
    wrap.id = 'mbWrap'; wrap.className = 'mb-wrap';
    wrap.innerHTML =
      '<p class="mb-k">Want to leave a msg?</p>' +
      '<textarea id="mbText" class="mb-area" maxlength="1200" placeholder="Say whatever you want, I\'ll see it."></textarea>' +
      '<button class="btn btn-candy mb-send" id="mbSend" type="button"><span>Send</span></button>' +
      '<p class="mb-note" id="mbNote"></p>';
    const actions = document.getElementById('smActions');
    if (actions && actions.parentNode) actions.parentNode.insertBefore(wrap, actions.nextSibling);
    else document.getElementById('smPaper').appendChild(wrap);

    const ta = wrap.querySelector('#mbText'), note = wrap.querySelector('#mbNote'), btn = wrap.querySelector('#mbSend');
    let busy = false;
    loadThread(wrap);
    btn.addEventListener('click', async () => {
      const body = ta.value.trim();
      if (!body) { note.textContent = 'Type something first.'; return; }
      if (busy) return; busy = true; btn.disabled = true; note.textContent = '';
      const r = await post({ action: 'message', body });
      busy = false; btn.disabled = false;
      if (r && r.ok) { ta.value = ''; note.textContent = 'Sent. 🤍'; }
      else { note.textContent = "Didn't send, try again in a sec."; }
    });
  }

  function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
  async function loadThread(wrap) {
    try {
      const res = await fetch(REST, { headers: { apikey: ANON, Authorization: 'Bearer ' + ANON } });
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length) return;
      const t = document.createElement('div'); t.className = 'mb-thread';
      t.innerHTML = rows.map(m => `<div class="mb-msg ${m.sender}"><b>${m.sender === 'helena' ? 'You' : 'Cee'}</b>${esc(m.body)}</div>`).join('');
      wrap.insertBefore(t, wrap.firstChild.nextSibling);
    } catch (e) {}
  }

  // Wait for the reveal to actually finish (smActions gets the 'on' class), so the box appears
  // right after the letter, not before she's even read it.
  const actions = document.getElementById('smActions');
  if (!actions) return;
  const mo = new MutationObserver(() => {
    if (actions.classList.contains('on') && !document.getElementById('mbWrap')) build();
  });
  mo.observe(actions, { attributes: true, attributeFilter: ['class'] });
  if (actions.classList.contains('on')) build();
})();