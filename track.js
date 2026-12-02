/* Visit alerts: tells Cee on Telegram who came in and how long they stayed.
   Replaces the old Formspree script. Needs guest.js (it calls window.__visitor once a name is typed). */
(function () {
  const URL = 'https://bkuipfnuvrlegiucoejl.supabase.co/functions/v1/helena-notify';
  const sid = Math.random().toString(36).slice(2, 10);
  const V = { name: '', kind: '' };
  let start = 0, acc = 0, on = false, lastSent = -10;

  function send(p) {
    try {
      fetch(URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(Object.assign({ sid: sid, kind: V.kind, name: V.name }, p)), keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  function total() { return Math.floor((acc + (on ? Date.now() - start : 0)) / 1000); }
  function leave() {
    if (!V.kind) return;
    if (on) { acc += Date.now() - start; on = false; }
    const t = Math.floor(acc / 1000);
    if (t < 3 || t - lastSent < 5) return;          // too short, or nothing new since the last alert
    lastSent = t; send({ event: 'left', seconds: t });
  }

  // guest.js calls this the moment a name is accepted at the "Who's visiting?" box
  window.__visitor = function (kind, name) {
    if (V.kind) return;
    V.kind = kind; V.name = String(name || '').slice(0, 30);
    start = Date.now(); on = true;
    send({ event: 'entered' });
  };

  document.addEventListener('visibilitychange', function () {
    if (!V.kind) return;
    if (document.visibilityState === 'hidden') leave();
    else if (!on) { start = Date.now(); on = true; }
  });
  window.addEventListener('pagehide', leave);
})();