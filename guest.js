/* =====================================================================
   VISITOR LAYER (JS). Load AFTER app.js. Nothing in app.js / data.js is edited.
   Helena, Cee and Divine see the full site. Anyone else gets visitor mode.
   To remove the whole feature: delete the two lines that load guest.js and guest.css.
   ===================================================================== */
(function () {
'use strict';

/* The three names that see everything (lowercase). */
const FAMILY = ['helena18', 'cee19', 'divine19'];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const rand = (a, b) => a + Math.random() * (b - a);
const norm = s => String(s || '').toLowerCase().replace(/^@/, '').replace(/\s+/g, ' ').trim();
const wdify = t => t.split(/(\s+)/).map(w => !w ? '' : /^\s+$/.test(w) ? ' ' : '<span class="wd">' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>').join('');
const safe = (n, fn) => { try { fn(); } catch (e) { console.error('[visitor layer] ' + n + ' failed:', e); } };

let verified = false, guest = false, visitor = '';

/* ================= 1. WHO'S VISITING? ================= */
const gate = document.createElement('div');
gate.className = 'gate'; gate.id = 'gate'; gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-labelledby', 'gateTitle');
gate.innerHTML =
  '<div class="gate-card">' +
    '<p class="gate-k">✦ guest book ✦</p>' +
    '<h2 class="gate-t chrome" id="gateTitle">Who\'s visiting?</h2>' +
    '<p class="gate-s">Tell me your name and I\'ll show you around.</p>' +
    '<input class="gate-in" id="gateName" type="text" maxlength="30" placeholder="Your name" autocomplete="off" spellcheck="false" aria-label="Your name">' +
    '<p class="gate-err" id="gateErr" aria-live="polite"></p>' +
    '<button class="btn btn-candy" id="gateGo" type="button"><span>Continue</span></button>' +
  '</div>';
document.body.appendChild(gate);
const gateName = $('#gateName'), gateErr = $('#gateErr'), gateCard = $('.gate-card', gate);

function openGate() {
  gate.classList.add('show');
  setTimeout(() => gateName.focus({ preventScroll: true }), 450);
}
function submitGate() {
  const raw = gateName.value.trim();
  if (!raw) { gateErr.textContent = 'Type your name first 🙂'; gateCard.classList.remove('shake'); void gateCard.offsetWidth; gateCard.classList.add('shake'); return; }
  visitor = raw.slice(0, 30);
  verified = true;
  guest = !FAMILY.includes(norm(raw));
  if (guest) safe('applyGuest', applyGuest);
  gate.classList.remove('show');
  $('#beginBtn').click();                       // carry on exactly as if BEGIN had just been pressed
}
$('#gateGo').addEventListener('click', submitGate);
gateName.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); submitGate(); } });
gateName.addEventListener('input', () => { gateErr.textContent = ''; });

/* Catch BEGIN before the site's own handler runs. */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#beginBtn');
  if (!b || verified) return;
  e.stopImmediatePropagation(); e.preventDefault();
  openGate();
}, true);

/* ================= 2. LOCKED NOTICE POPUP ================= */
const notice = document.createElement('div');
notice.className = 'gnotice'; notice.id = 'gnotice'; notice.setAttribute('role', 'dialog'); notice.setAttribute('aria-modal', 'true');
notice.innerHTML =
  '<div class="gn-card">' +
    '<div class="gn-lock" aria-hidden="true">🔒</div>' +
    '<p class="gn-k" id="gnK">visitor access</p>' +
    '<p class="gn-t" id="gnT"></p>' +
    '<p class="gn-b" id="gnB"></p>' +
    '<button class="btn btn-candy" id="gnOk" type="button"><span>Okay</span></button>' +
  '</div>';
document.body.appendChild(notice);
const NOTICES = {
  cake:   { k: 'locked for visitors', t: 'These candles are Helena\'s', b: 'Blowing them out is her own little ceremony, so it stays locked for visitors. You can still enjoy the glow. 🕯️' },
  letter: { k: 'sealed for helena',   t: 'This letter is only for her',  b: 'The wax stays shut for anyone who isn\'t Helena, because the words inside were written for her eyes only. 💌' },
};
let noticeAt = 0;
function showNotice(kind) {
  if (performance.now() - noticeAt < 700) return; noticeAt = performance.now();
  const n = NOTICES[kind]; if (!n) return;
  $('#gnK').textContent = n.k; $('#gnT').textContent = n.t; $('#gnB').textContent = n.b;
  notice.classList.add('show');
}
const closeNotice = () => notice.classList.remove('show');
$('#gnOk').addEventListener('click', closeNotice);
notice.addEventListener('click', e => { if (e.target === notice) closeNotice(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeNotice(); });

/* ================= 3. VISITOR RESTRICTIONS ================= */
function applyGuest() {
  document.body.classList.add('guest');

  /* (1) "Before you step inside" explains why some parts are hidden */
  safe('intro', () => {
    const t = $('#introText');
    t.innerHTML = wdify('Hi ' + visitor + '! A few parts of this site were written privately for Helena, so some things will be hidden or locked for you, like certain notes, the letter and the candles. Everything else is open, so take your time and enjoy it. 🤍');
  });

  /* (2) birthday wish stops after "oh. There she is." */
  safe('wish', () => {
    const ps = $$('#wishBody p');
    if (ps.length >= 5) {
      ps[3].className = 'type-line wish-lock'; ps[3].innerHTML = wdify('🔒 The rest of this wish is only for Helena.');
      ps[4].className = 'type-line wish-dots';  ps[4].innerHTML = wdify('· · · · · · · · · · · · · ·');
    }
  });

  /* (5) stars: hide the very personal notes (6 and the last one), keep the warm ones */
  safe('stars', () => {
    const LOCKED = [5, 7];
    LOCKED.forEach(i => {
      window.STAR_NOTES[i] = {
        title: 'Just for Helena 🔒',
        body: '<p>This star holds words that were written only for Helena, so it stays dark for visitors.</p><p>Tap another star and keep going. ✦</p>'
      };
    });
    const nt = $('#noteTitle'), sn = $('#starNote');
    new MutationObserver(() => { sn.dataset.locked = /Just for Helena/.test(nt.textContent) ? '1' : ''; }).observe(nt, { childList: true, characterData: true, subtree: true });
  });

  /* (8) whispers: keep only the warm, everyday ones */
  safe('whispers', () => {
    const KEEP = [1, 2, 3, 4, 5, 6, 7, 13, 15, 19, 21, 23];
    window.WHISPERS = KEEP.map(i => window.WHISPERS[i]).filter(Boolean);
  });

  /* (6) keep the wax-seal hint honest */
  safe('envHint', () => {
    const h = $('#envHint'), LOCKTXT = 'Sealed for Helena only 🔒';
    const set = () => { if (h.textContent !== LOCKTXT) h.textContent = LOCKTXT; };
    set(); new MutationObserver(set).observe(h, { childList: true, characterData: true, subtree: true });
  });
}

/* (3) the secret vault: even the right name is refused */
function vaultDenied(e) {
  if (!guest) return;
  e.stopImmediatePropagation(); e.preventDefault();
  const v = $('#voiceLock'), err = $('#lockError');
  err.textContent = 'No access. This vault is only for Helena. 🔒';
  v.classList.remove('shake'); void v.offsetWidth; v.classList.add('shake');
  $('#nameInput').value = '';
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#unlockBtn')) vaultDenied(e); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'nameInput') vaultDenied(e); }, true);

/* (4) the cake: blowing and the mic button */
document.addEventListener('pointerdown', e => {
  if (!guest) return;
  if (e.target.closest && e.target.closest('#blowBtn')) { e.stopImmediatePropagation(); e.preventDefault(); showNotice('cake'); }
}, true);
document.addEventListener('click', e => {
  if (!guest) return;
  if (e.target.closest && e.target.closest('#micBtn')) { e.stopImmediatePropagation(); e.preventDefault(); showNotice('cake'); }
}, true);

/* (6) the 18th letter: the seal won't melt */
document.addEventListener('pointerdown', e => {
  if (!guest) return;
  if (e.target.closest && e.target.closest('#waxSeal')) { e.stopImmediatePropagation(); e.preventDefault(); showNotice('letter'); }
}, true);
document.addEventListener('keydown', e => {
  if (!guest) return;
  if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.id === 'waxSeal') { e.stopImmediatePropagation(); e.preventDefault(); showNotice('letter'); }
}, true);

/* ================= 4. THE "NOT YOU" PAGE (replaces I ADORE YOU) ================= */
const nh = document.createElement('div');
nh.className = 'secret'; nh.id = 'notHelena'; nh.setAttribute('aria-live', 'polite');
nh.innerHTML =
  '<canvas id="nhBg"></canvas>' +
  '<div class="before-go" id="nhBox">Hold on a second 🕵️</div>' +
  '<div id="nhFly"></div>' +
  '<span class="nh-stamp" id="nhStamp">NOT HELENA</span>' +
  '<div class="final3d">' +
    '<div class="adore-row" id="nhRow"></div>' +
    '<p class="alot" id="nhSub"></p>' +
    '<p class="nh-gag" id="nhGag"></p>' +
    '<button class="btn btn-candy done-link" id="nhBack" type="button"><span>Take me back</span></button>' +
  '</div>';
document.body.appendChild(nh);

const GAGS = [
  'Security has been notified. Security is Cee. Cee is asleep. 😴',
  'Ten out of ten for effort though. 👏',
  'This page has exactly one fan, and she is turning eighteen.',
  'Please keep your hands, feelings and snacks inside the vehicle. 🎢',
  'Plot twist: the real one is way cuter. And it is not for sale. 💅',
];
let nhRaf = 0, nhTimers = [], nhOpen = false, nhActx = null;
const later = (fn, ms) => { const t = setTimeout(fn, ms); nhTimers.push(t); return t; };

function womp() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    nhActx = nhActx || new AC(); const a = nhActx; if (a.state === 'suspended') a.resume();
    [[392, 0], [349, 0.22], [311, 0.44], [233, 0.7]].forEach(([f, d]) => {
      const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = f;
      const t = a.currentTime + d; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + (d > 0.6 ? 0.9 : 0.3));
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 1);
    });
  } catch (e) {}
}
function tada() {
  try {
    const a = nhActx; if (!a) return;
    [523, 659, 784, 1047].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f; const t = a.currentTime + i * 0.09; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 1.3); });
  } catch (e) {}
}

function openNotHelena() {
  if (nhOpen) return; nhOpen = true;
  const box = $('#nhBox'), fly = $('#nhFly'), row = $('#nhRow'), sub = $('#nhSub'), gag = $('#nhGag'), back = $('#nhBack'), stamp = $('#nhStamp'), cv = $('#nhBg');
  box.style.cssText = ''; box.classList.remove('show'); fly.innerHTML = ''; row.innerHTML = ''; sub.classList.remove('show'); gag.classList.remove('on'); gag.textContent = ''; back.classList.remove('show'); stamp.classList.remove('on');
  sub.textContent = 'Nice try, ' + visitor + '. This page only says it to Helena.';
  nh.classList.add('show'); document.body.style.overflow = 'hidden';
  womp();

  /* swirling galaxy background (same look as the real page) */
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5), W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const COLS = ['255,79,163', '180,107,255', '255,140,198', '95,212,255', '255,255,255'];
  const stars = Array.from({ length: W < 700 ? 1100 : 2200 }, () => ({ arm: (Math.random() * 3) | 0, d: Math.random() ** 0.7, off: rand(-0.35, 0.35), col: COLS[(Math.random() * COLS.length) | 0], s: rand(0.4, 1.8) }));
  const t0 = performance.now();
  const draw = now => {
    if (!nhOpen) return; const t = (now - t0) / 1000;
    c.fillStyle = 'rgba(7,5,26,.28)'; c.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, R = Math.max(W, H) * 0.62; c.globalCompositeOperation = 'lighter';
    for (const s of stars) { const ang = s.arm * 2.094 + s.d * 5.2 + s.off * (1 - s.d * 0.5) - t * 0.12 * (1.4 - s.d), r = s.d * R; c.fillStyle = 'rgba(' + s.col + ',' + (0.85 - s.d * 0.6).toFixed(2) + ')'; c.fillRect(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r * 0.62, s.s, s.s); }
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 0.25); g.addColorStop(0, 'rgba(255,200,230,.35)'); g.addColorStop(1, 'rgba(255,79,163,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    nhRaf = requestAnimationFrame(draw);
  };
  nhRaf = requestAnimationFrame(draw);

  later(() => box.classList.add('show'), 300);
  later(() => { box.style.transition = 'all .8s'; box.style.opacity = 0; box.style.transform = 'scale(1.3)'; flyLetters(); }, 2300);

  function flyLetters() {
    const TEXT = 'NOT YOU', slots = [];
    for (const ch of TEXT) { const s = document.createElement('span'); s.className = 'slot' + (ch === ' ' ? ' sp' : ''); s.textContent = ch === ' ' ? '' : ch; row.appendChild(s); if (ch !== ' ') slots.push(s); }
    const L = slots.map(s => { const d = document.createElement('div'); d.className = 'fly'; d.textContent = s.textContent; fly.appendChild(d); return { d, x: rand(0, W), y: rand(0, H), vx: rand(-500, 500), vy: rand(-500, 500), rot: rand(0, 360), vr: rand(-400, 400), ph: Math.random() * 6 }; });
    let last = performance.now(), chaos = true;
    const step = now => {
      if (!chaos || !nhOpen) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
      L.forEach(l => { l.vx += Math.sin(now / 330 + l.ph) * 900 * dt; l.vy += Math.cos(now / 410 + l.ph) * 900 * dt; l.vx += (W / 2 - l.x) * 0.6 * dt; l.vy += (H / 2 - l.y) * 0.6 * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.rot += l.vr * dt;
        if (l.x < 0 || l.x > W - 60) l.vx *= -1; if (l.y < 0 || l.y > H - 80) l.vy *= -1; l.d.style.transform = 'translate(' + l.x + 'px,' + l.y + 'px) rotate(' + l.rot + 'deg)'; });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    later(() => {
      chaos = false;
      L.forEach((l, i) => {
        const r = slots[i].getBoundingClientRect();
        later(() => { l.d.animate([{ transform: 'translate(' + l.x + 'px,' + l.y + 'px) rotate(' + l.rot + 'deg) scale(1.4)' }, { transform: 'translate(' + r.left + 'px,' + r.top + 'px) rotate(' + Math.round(l.rot / 360) * 360 + 'deg) scale(1)' }], { duration: 900, easing: 'cubic-bezier(.34,1.4,.64,1)', fill: 'forwards' }); }, i * 110);
      });
      const tEnd = L.length * 110 + 1000;
      later(() => { stamp.classList.add('on'); tada(); sub.classList.add('show'); startGags(); }, tEnd);
      later(() => back.classList.add('show'), tEnd + 1300);
    }, 3300);
  }
  function startGags() {
    let i = 0; const next = () => {
      if (!nhOpen) return; gag.classList.remove('on');
      later(() => { gag.textContent = GAGS[i++ % GAGS.length]; gag.classList.add('on'); later(next, 3400); }, 450);
    };
    next();
  }
}
function closeNotHelena() {
  nhOpen = false; cancelAnimationFrame(nhRaf); nhTimers.forEach(clearTimeout); nhTimers = [];
  nh.classList.remove('show'); document.body.style.overflow = '';
}
$('#nhBack').addEventListener('click', closeNotHelena);

/* (9) "Check in here": visitors get the "Not you" page instead of "I adore you" */
document.addEventListener('click', e => {
  if (!guest) return;
  if (e.target.closest && e.target.closest('#writeBackBtn')) { e.stopImmediatePropagation(); e.preventDefault(); openNotHelena(); }
}, true);

})();