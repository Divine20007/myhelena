/* Helena · 18 · Remastered
   Every feature of the original, rebuilt — plus new ones.
   No browser storage is used: all state lives in memory. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const wait = ms => new Promise(r => setTimeout(r, ms));
const isTouch = matchMedia('(hover: none)').matches;
const isSmall = () => innerWidth < 700;
const DPR = () => Math.min(window.devicePixelRatio || 1, isSmall() ? 1.5 : 2);
const PAL = ['#ff4fa3', '#ff8cc6', '#b46bff', '#5fd4ff', '#ffd36b', '#7dffc9', '#ffffff'];

const state = { entered: false, whisperActive: false, secretOpen: false, eggOpen: false, typing: false, muted: false };

/* ================= TOAST ================= */
const toastEl = $('#toast'); let toastT = 0;
function toast(msg, ms = 2600) {
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), ms);
}

/* ================= AUDIO CORE ================= */
let AC = null, master, sfx, musicBus, musicGain, noiseBuf;
const MUSIC_BASE = 0.42;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return AC; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  AC = new C();
  master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
  sfx = AC.createGain(); sfx.gain.value = 0.8; sfx.connect(master);
  musicGain = AC.createGain(); musicGain.gain.value = MUSIC_BASE; musicGain.connect(master);
  musicBus = AC.createGain(); musicBus.gain.value = 1;
  const delay = AC.createDelay(1.5); delay.delayTime.value = 0.34;
  const fb = AC.createGain(); fb.gain.value = 0.28;
  const wet = AC.createGain(); wet.gain.value = 0.26;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
  musicBus.connect(musicGain); musicBus.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(wet); wet.connect(musicGain);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.4, AC.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return AC;
}
function chime(freq, dur = 1.4, vol = 0.12, when = 0, type = 'sine') {
  const a = audio(); if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq; o2.type = 'sine'; o2.frequency.value = freq * 2.01;
  const g2 = a.createGain(); g2.gain.value = 0.25;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(sfx);
  o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
}
const chord = (fs, step = 0.08, vol = 0.1, dur = 1.8) => fs.forEach((f, i) => chime(f, dur, vol, i * step));
function penScratch(len = 0.2, vol = 0.04) {
  const a = audio(); if (!a || !noiseBuf) return;
  const s = a.createBufferSource(); s.buffer = noiseBuf;
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rand(2500, 4000); bp.Q.value = 1.5;
  const g = a.createGain(); const t = a.currentTime;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(bp); bp.connect(g); g.connect(sfx); s.start(t, rand(0, 0.15)); s.stop(t + len + 0.02);
}
function whoosh(dur = 0.6, vol = 0.12, from = 400, to = 2400) {
  const a = audio(); if (!a || !noiseBuf) return;
  const s = a.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2;
  const t = a.currentTime; bp.frequency.setValueAtTime(from, t); bp.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(bp); bp.connect(g); g.connect(sfx); s.start(t); s.stop(t + dur + 0.05);
}
function pop() { const a = audio(); if (!a) return; const t = a.currentTime; const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.12); g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.connect(g); g.connect(sfx); o.start(t); o.stop(t + 0.2); }

/* ================= BACKGROUND MUSIC (hb) ================= */
const NOTE = (() => { const m = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }; return n => { const k = n.match(/^([A-G])(#|b)?(\d)$/); let s = m[k[1]] + (k[2] === '#' ? 1 : k[2] === 'b' ? -1 : 0) + (parseInt(k[3]) - 4) * 12; return 440 * Math.pow(2, s / 12); }; })();
function trumpet(f, t, dur, vel = 0.11) {
  const a = AC; const o = a.createOscillator(), o2 = a.createOscillator(), lp = a.createBiquadFilter(), g = a.createGain();
  o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = f; o2.frequency.value = f * 1.003;
  const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.25, dur));
  lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
  lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(2600, t + 0.06); lp.frequency.linearRampToValueAtTime(1700, t + dur);
  const g2 = a.createGain(); g2.gain.value = 0.35;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.04); g.gain.setValueAtTime(vel * 0.85, t + Math.max(0.05, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
  o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(musicBus);
  [o, o2, lfo].forEach(x => { x.start(t); x.stop(t + dur + 0.2); });
}
function piano(f, t, dur = 1.6, vel = 0.08) {
  const a = AC; const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), g2 = a.createGain();
  o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.value = 0.18;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.006); g.gain.exponentialRampToValueAtTime(vel * 0.3, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.1);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(musicBus);
  o.start(t); o2.start(t); o.stop(t + dur + 1.2); o2.stop(t + dur + 1.2);
}
const hb = (() => {
  let timer = 0, running = false, t0 = 0, queue = [], ambient = null, ducked = false;
  const BEAT = 0.56;
  const MEL = [['G4',.75],['G4',.25],['A4',1],['G4',1],['C5',1],['B4',2],['G4',.75],['G4',.25],['A4',1],['G4',1],['D5',1],['C5',2],['G4',.75],['G4',.25],['G5',1],['E5',1],['C5',1],['B4',1],['A4',2],['F5',.75],['F5',.25],['E5',1],['C5',1],['D5',1],['C5',3]];
  const CH = [[['C3','E4','G4'],1,3],[['G2','D4','B4'],4,3],[['G2','F4','B4'],7,3],[['C3','E4','G4'],10,3],[['C3','E4','G4'],13,3],[['F2','A4','C5'],16,3],[['C3','E4','G4'],19,3],[['G2','D4','F4'],22,1],[['C3','E4','G4','C5'],23,3]];
  const PROG = [['C3',['C4','E4','G4','B4','D5','G5']],['A2',['A3','C4','E4','G4','B4','E5']],['F2',['F3','A3','C4','E4','A4','C5']],['G2',['G3','B3','D4','E4','A4','D5']]];
  function buildHB(start) {
    let b = 0; MEL.forEach(([n, d]) => { queue.push({ t: start + b * BEAT, fn: tt => trumpet(NOTE(n), tt, d * BEAT * 0.92) }); b += d; });
    CH.forEach(([ns, at, d]) => ns.forEach(n => queue.push({ t: start + at * BEAT, fn: tt => piano(NOTE(n), tt, d * BEAT, 0.06) })));
    return start + b * BEAT + 0.6;
  }
  function schedule() {
    const now = AC.currentTime, ahead = now + 1.2;
    queue = queue.filter(q => { if (q.t < ahead) { q.fn(Math.max(q.t, now)); return false; } return true; });
    if (ambient && ambient.t < ahead) {
      while (ambient.t < ahead) {
        const [root, tones] = PROG[ambient.bar % 4], E = 0.42, t = ambient.t;
        if (ambient.step === 0) { piano(NOTE(root), t, 3.2, 0.09); piano(NOTE(root) * 2, t, 3.2, 0.035); }
        const pat = [0, 2, 1, 3, 2, 4, 3, 5];
        piano(NOTE(tones[pat[ambient.step]]), t, 1.4, 0.045 + Math.random() * 0.02);
        if (Math.random() < 0.16) piano(NOTE(pick(tones)) * 4, t + E / 2, 0.9, 0.018);
        ambient.step++; ambient.t += E;
        if (ambient.step === 8) { ambient.step = 0; ambient.bar++; }
      }
    }
  }
  return {
    start() {
      const a = audio(); if (!a || running) return; running = true;
      t0 = a.currentTime + 0.1; const end = buildHB(t0);
      ambient = { t: end + 0.4, bar: 0, step: 0 };
      schedule(); timer = setInterval(schedule, 150);
    },
    stop() { running = false; clearInterval(timer); queue = []; ambient = null; },
    duck() { if (!AC) return; ducked = true; musicGain.gain.setTargetAtTime(0.03, AC.currentTime, 0.25); },
    unduck() { if (!AC) return; ducked = false; musicGain.gain.setTargetAtTime(MUSIC_BASE, AC.currentTime, 0.6); },
    get running() { return running; }, get ducked() { return ducked; }
  };
})();
window.__hb = hb;

const muteBtn = $('#muteBtn');
muteBtn.addEventListener('click', () => {
  state.muted = !state.muted; muteBtn.classList.toggle('off', state.muted);
  if (AC) master.gain.setTargetAtTime(state.muted ? 0 : 0.9, AC.currentTime, 0.1);
  toast(state.muted ? 'Music muted' : 'Music back on ♪', 1400);
});

/* ================= MIC (shared) ================= */
let micP = null, micAn = null, micBuf = null;
function getMic() {
  if (micP) return micP;
  micP = (async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no mic');
    const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
    const a = audio(); const src = a.createMediaStreamSource(st);
    micAn = a.createAnalyser(); micAn.fftSize = 256; micAn.smoothingTimeConstant = 0.6; src.connect(micAn);
    micBuf = new Uint8Array(micAn.frequencyBinCount); return micAn;
  })();
  micP.catch(() => { micP = null; });
  return micP;
}
function micLevel(bins = 22) { if (!micAn) return 0; micAn.getByteFrequencyData(micBuf); let s = 0; for (let i = 0; i < bins; i++) s += micBuf[i]; return s / bins; }

/* ================= RAF LOOP ================= */
const drawers = new Set(); let lastT = performance.now();
function loop(t) { const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t; drawers.forEach(f => f(dt, t / 1000)); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
function visibleFlag(el, cb) { const io = new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { rootMargin: '120px' }); io.observe(el); }
function fitCanvas(cv) { const r = cv.getBoundingClientRect(), d = DPR(); cv.width = Math.max(1, r.width * d); cv.height = Math.max(1, r.height * d); const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); return { w: r.width, h: r.height, c }; }

/* ================= BACKGROUND ================= */
(() => {
  const cv = $('#bg'); let W, H, c, stars = [], bokeh = [], shooters = [], nextShoot = 2, lastScroll = scrollY, vel = 0;
  const sprite = (col, r) => { const s = document.createElement('canvas'); s.width = s.height = r * 2; const x = s.getContext('2d'); const g = x.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); return s; };
  const BOK = ['rgba(255,79,163,.5)', 'rgba(180,107,255,.45)', 'rgba(95,212,255,.4)', 'rgba(255,211,107,.35)'].map(c => sprite(c, 64));
  function size() {
    ({ w: W, h: H, c } = fitCanvas(cv));
    const n = Math.min(isSmall() ? 160 : 340, (W * H) / 4200 | 0);
    stars = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H * 1.6, r: Math.random() ** 2 * 1.6 + 0.3, tw: Math.random() * 6.28, sp: rand(0.6, 2.4), z: rand(0.05, 0.4), four: Math.random() < 0.08 }));
    bokeh = Array.from({ length: isSmall() ? 8 : 16 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: rand(30, 110), s: pick(BOK), vy: rand(-8, -20), vx: rand(-5, 5), ph: Math.random() * 6 }));
  }
  size(); addEventListener('resize', size);
  drawers.add((dt, t) => {
    const sy = scrollY; vel += ((sy - lastScroll) - vel) * 0.1; lastScroll = sy;
    c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    bokeh.forEach(b => { b.y += b.vy * dt - vel * 0.02; b.x += b.vx * dt + Math.sin(t * 0.3 + b.ph) * 0.2; if (b.y < -b.r * 2) { b.y = H + b.r; b.x = Math.random() * W; } if (b.y > H + b.r * 2) b.y = -b.r; c.globalAlpha = 0.5 + 0.3 * Math.sin(t + b.ph); c.drawImage(b.s, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); });
    c.globalAlpha = 1;
    stars.forEach(s => {
      let y = (s.y - sy * s.z) % (H * 1.6); if (y < 0) y += H * 1.6; if (y > H) return;
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.sp + s.tw));
      const stretch = clamp(Math.abs(vel) * s.z * 0.5, 0, 20);
      c.fillStyle = `rgba(255,240,250,${a})`;
      if (stretch > 1.5) { c.fillRect(s.x - s.r / 2, y - stretch / 2, s.r, stretch); return; }
      if (s.four) { const L = s.r * 5 * a; c.strokeStyle = `rgba(255,220,240,${a * 0.8})`; c.lineWidth = 0.8; c.beginPath(); c.moveTo(s.x - L, y); c.lineTo(s.x + L, y); c.moveTo(s.x, y - L); c.lineTo(s.x, y + L); c.stroke(); }
      c.beginPath(); c.arc(s.x, y, s.r, 0, 6.283); c.fill();
    });
    nextShoot -= dt;
    if (nextShoot < 0) { nextShoot = rand(2.5, 7); shooters.push({ x: rand(W * 0.2, W), y: rand(0, H * 0.5), vx: -rand(500, 900), vy: rand(180, 380), life: 1 }); }
    shooters = shooters.filter(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 1.1; if (s.life <= 0) return false;
      const g = c.createLinearGradient(s.x, s.y, s.x - s.vx * 0.12, s.y - s.vy * 0.12); g.addColorStop(0, `rgba(255,255,255,${s.life})`); g.addColorStop(1, 'rgba(255,140,198,0)');
      c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 0.12, s.y - s.vy * 0.12); c.stroke(); return true; });
    c.globalCompositeOperation = 'source-over';
  });
})();

/* ================= FX PARTICLES ================= */
const FX = (() => {
  const cv = $('#fx'); let W, H, c; let P = [], rockets = [];
  function size() { ({ w: W, h: H, c } = fitCanvas(cv)); } size(); addEventListener('resize', size);
  const heartPath = (x, y, s) => { c.beginPath(); c.moveTo(x, y + s * 0.3); c.bezierCurveTo(x, y, x - s * 0.5, y - s * 0.1, x - s * 0.5, y + s * 0.25); c.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s); c.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.25); c.bezierCurveTo(x + s * 0.5, y - s * 0.1, x, y, x, y + s * 0.3); c.fill(); };
  const add = p => { if (P.length < 1400) P.push(p); };
  const api = {
    confetti(x = W / 2, y = H * 0.4, n = 140, spread = 1) {
      for (let i = 0; i < n; i++) { const a = rand(-Math.PI, 0) * spread - (spread < 1 ? Math.PI / 2 * (1 - spread) : 0), v = rand(300, 900); add({ k: 'c', x, y, vx: Math.cos(a) * v * rand(.4, 1), vy: Math.sin(a) * v, g: 900, d: 0.985, life: rand(2.4, 4), max: 4, col: pick(PAL), w: rand(6, 11), h: rand(3, 6), rot: rand(0, 6), vr: rand(-12, 12) }); }
    },
    rain(n = 160) { for (let i = 0; i < n; i++) add({ k: 'c', x: rand(0, W), y: rand(-H * 0.6, -10), vx: rand(-60, 60), vy: rand(60, 220), g: 120, d: 0.995, life: rand(4, 7), max: 7, col: pick(PAL), w: rand(6, 11), h: rand(3, 6), rot: rand(0, 6), vr: rand(-10, 10) }); },
    burst(x, y, n = 40, cols = PAL, sp = 260, size = 2.4) { for (let i = 0; i < n; i++) { const a = rand(0, 6.283), v = rand(sp * 0.3, sp); add({ k: 's', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 60, d: 0.94, life: rand(0.6, 1.4), max: 1.4, col: pick(cols), r: rand(size * 0.5, size * 1.4) }); } },
    sparkle(x, y, n = 2, cols = ['#ffd36b', '#ffffff', '#ff8cc6']) { for (let i = 0; i < n; i++) add({ k: 's', x: x + rand(-4, 4), y: y + rand(-4, 4), vx: rand(-40, 40), vy: rand(-70, 10), g: 80, d: 0.95, life: rand(0.4, 0.9), max: 0.9, col: pick(cols), r: rand(0.8, 2.2) }); },
    hearts(n = 120) { for (let i = 0; i < n; i++) add({ k: 'h', x: rand(0, W), y: rand(-H, -20), vx: rand(-30, 30), vy: rand(80, 260), g: 30, d: 0.999, life: rand(4, 7), max: 7, col: pick(['#ff4fa3', '#ff8cc6', '#ff2d6f', '#ffd1ea', '#b46bff']), s: rand(12, 30), rot: rand(-.4, .4), vr: rand(-1, 1) }); },
    heartBurst(x, y, n = 70) { for (let i = 0; i < n; i++) { const t = (i / n) * 6.283; const hx = 16 * Math.sin(t) ** 3, hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); add({ k: 's', x, y, vx: hx * 22, vy: hy * 22, g: 20, d: 0.95, life: 1.8, max: 1.8, col: pick(['#ff4fa3', '#ff8cc6', '#ffd36b', '#fff']), r: rand(1.6, 3.2) }); } },
    firework(x, y) { rockets.push({ x: x ?? rand(W * 0.15, W * 0.85), y: H + 10, ty: y ?? rand(H * 0.15, H * 0.45), vy: -rand(700, 950), col: pick(PAL) }); },
    get size() { return { W, H }; }
  };
  drawers.add(dt => {
    if (!P.length && !rockets.length) { if (cv._dirty) { c.clearRect(0, 0, W, H); cv._dirty = false; } return; }
    cv._dirty = true; c.clearRect(0, 0, W, H);
    rockets = rockets.filter(r => { r.y += r.vy * dt; r.vy += 500 * dt; api.sparkle(r.x, r.y, 1, ['#fff1b8', '#ffd36b']);
      if (r.y <= r.ty || r.vy >= -40) { const cols = [r.col, '#ffffff', pick(PAL)]; for (let i = 0; i < 70; i++) { const a = (i / 70) * 6.283, v = rand(180, 340); add({ k: 's', x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 140, d: 0.955, life: rand(1, 1.8), max: 1.8, col: pick(cols), r: rand(1.4, 2.8) }); } return false; } return true; });
    c.globalCompositeOperation = 'lighter';
    P = P.filter(p => {
      p.life -= dt; if (p.life <= 0) return false;
      p.vx *= p.d; p.vy *= p.d; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = clamp(p.life / p.max * 1.6, 0, 1);
      if (p.k === 'c') { if (c.globalCompositeOperation !== 'source-over') c.globalCompositeOperation = 'source-over'; p.rot += p.vr * dt; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.abs(Math.cos(p.rot * 1.3)) + 0.15); c.globalAlpha = a; c.fillStyle = p.col; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.restore(); }
      else if (p.k === 'h') { c.globalCompositeOperation = 'source-over'; p.rot += p.vr * dt; c.save(); c.translate(p.x, p.y); c.rotate(p.rot + Math.sin(p.life * 3) * 0.2); c.globalAlpha = a; c.fillStyle = p.col; heartPath(0, -p.s / 2, p.s); c.restore(); }
      else { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.fill(); c.globalAlpha = a * 0.25; c.beginPath(); c.arc(p.x, p.y, p.r * 3, 0, 6.283); c.fill(); }
      return p.y < H + 60;
    });
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  });
  return api;
})();

/* cursor / touch sparkle trail */
(() => { let lt = 0;
  addEventListener('pointermove', e => { const n = performance.now(); if (n - lt < (e.pointerType === 'mouse' ? 28 : 45)) return; lt = n; FX.sparkle(e.clientX, e.clientY, e.pointerType === 'mouse' ? 1 : 2); }, { passive: true });
  addEventListener('pointerdown', e => { if (state.entered) FX.burst(e.clientX, e.clientY, 10, PAL, 140, 1.6); }, { passive: true });
})();

/* ================= POLISH: reveal, split titles, magnetic, ripple, spotlight, progress ================= */
$$('.title.split').forEach(h => {
  const walk = (node) => { Array.from(node.childNodes).forEach(n => {
    if (n.nodeType === 3) { const frag = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) frag.appendChild(document.createTextNode(w)); else { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; frag.appendChild(s); } }); n.replaceWith(frag); }
    else if (n.nodeType === 1 && n.tagName === 'EM') { n.classList.add('w'); }
  }); };
  walk(h); $$('.w', h).forEach((w, i) => w.style.transitionDelay = (i * 0.09) + 's');
});
const revealIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
const observeReveals = (root = document) => $$('.reveal, .title.split', root).forEach(el => revealIO.observe(el));
observeReveals();

$$('.glass, .paper').forEach(g => { const s = document.createElement('span'); s.className = 'spot'; g.prepend(s); g.addEventListener('pointermove', e => { const r = g.getBoundingClientRect(); g.style.setProperty('--mx', (e.clientX - r.left) + 'px'); g.style.setProperty('--my', (e.clientY - r.top) + 'px'); }); });
document.addEventListener('click', e => { const b = e.target.closest('.btn'); if (!b) return; const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height); const sp = document.createElement('span'); sp.className = 'rip'; sp.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`; b.appendChild(sp); setTimeout(() => sp.remove(), 700); });
if (!isTouch) $$('.magnetic').forEach(b => { b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px,${(e.clientY - r.top - r.height / 2) * 0.35}px)`; }); b.addEventListener('pointerleave', () => b.style.transform = ''); });
const prog = $('#progress');
addEventListener('scroll', () => { const h = document.documentElement.scrollHeight - innerHeight; prog.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; }, { passive: true });

/* hero parallax */
const heroInner = $('#heroInner');
addEventListener('scroll', () => { const y = scrollY; if (y < innerHeight * 1.2) { heroInner.style.transform = `translateY(${y * 0.25}px)`; heroInner.style.opacity = String(1 - y / (innerHeight * 0.95)); } }, { passive: true });
if (!isTouch) addEventListener('pointermove', e => { const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5; $$('.hero-stickers .stk').forEach((s, i) => s.style.marginLeft = (x * (12 + i * 8)) + 'px'); $$('.hero-stickers .stk').forEach((s, i) => s.style.marginTop = (y * (12 + i * 8)) + 'px'); }, { passive: true });

/* ================= EASTER EGG ================= */
const egg = $('#egg');
function openEgg() { if (state.eggOpen) return; state.eggOpen = true; egg.classList.add('show'); chord([523, 659, 784, 1047, 1319], 0.09, 0.1); FX.hearts(120); }
egg.addEventListener('click', () => { egg.classList.remove('show'); state.eggOpen = false; });
function tapCounter(el, n, fn) { let c = 0, t = 0; el.addEventListener('click', e => { e.stopPropagation(); const now = Date.now(); c = now - t < 1200 ? c + 1 : 1; t = now; if (c >= n) { c = 0; fn(); } }); }

/* ================= QUILL WRITER (word-by-word pen) ================= */
function prepQuill(root) {
  $$('p', root).forEach(p => {
    const walk = n => Array.from(n.childNodes).forEach(ch => {
      if (ch.nodeType === 3) { const f = document.createDocumentFragment(); ch.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) f.appendChild(document.createTextNode(' ')); else { const s = document.createElement('span'); s.className = 'wd'; s.textContent = w; f.appendChild(s); } }); ch.replaceWith(f); }
      else if (ch.nodeType === 1) walk(ch);
    }); walk(p);
  });
}
function quill(root, host, { speed = 42, sound = true, onDone } = {}) {
  const words = $$('.wd', root), nib = $('.nib', host);
  let i = 0, done = false, tm = 0;
  host.classList.add('writing'); nib && nib.classList.add('on');
  const finish = () => { if (done) return; done = true; clearTimeout(tm); words.forEach(w => w.classList.add('on')); host.classList.remove('writing'); nib && nib.classList.remove('on'); onDone && onDone(); };
  host.addEventListener('click', finish, { once: true });
  const step = () => {
    if (done) return;
    if (i >= words.length) return finish();
    const w = words[i++]; w.classList.add('on');
    if (nib) { const hr = host.getBoundingClientRect(), wr = w.getBoundingClientRect(); nib.style.transform = `translate(${wr.right - hr.left - 4}px,${wr.top - hr.top - 22}px)`; }
    if (sound && i % 5 === 1) penScratch(0.16, 0.035);
    if (i % 3 === 0) { const wr = w.getBoundingClientRect(); FX.sparkle(wr.right, wr.bottom - 4, 1, ['#ff8cc6', '#b46bff', '#ffd36b']); }
    const end = /[.!?;:]$/.test(w.textContent) ? 260 : /,$/.test(w.textContent) ? 120 : 0;
    const paraEnd = w === w.closest('p').querySelectorAll('.wd')[w.closest('p').querySelectorAll('.wd').length - 1] ? 380 : 0;
    tm = setTimeout(step, speed + end + paraEnd);
  };
  step();
  return finish;
}

/* ================= GIFT INTRO ================= */
const gift = $('#gift'), giftBox = $('#giftBox'), giftStage = $('#giftStage'), giftReveal = $('#giftReveal');
let giftOpened = false;
giftBox.addEventListener('click', () => {
  if (giftOpened) return; giftOpened = true; audio();
  $('#giftHint').textContent = 'here it comes...';
  giftBox.classList.add('wiggle'); whoosh(0.5, 0.08, 600, 2000); chime(784, 1, 0.08);
  setTimeout(() => { giftBox.classList.add('untie'); chime(988, 1, 0.08); }, 420);
  setTimeout(() => {
    giftBox.classList.add('open'); giftStage.classList.add('lit'); pop(); chord([523, 659, 784, 1047], 0.06, 0.09);
    const r = giftBox.getBoundingClientRect(); FX.confetti(r.left + r.width / 2, r.top + 40, 160, 1); FX.burst(r.left + r.width / 2, r.top + 40, 60, ['#ffd36b', '#fff', '#ff8cc6'], 420, 2.6);
  }, 1100);
  setTimeout(() => { giftStage.classList.add('done'); $('#giftKicker').style.opacity = 0; giftReveal.classList.add('show'); chime(1319, 2.4, 0.06); }, 2300);
});
tapCounter($('#curtainName'), 5, openEgg);
const introPopup = $('#introPopup'); const introText = $('#introText'); prepQuill(introPopup);
$('#beginBtn').addEventListener('click', () => {
  audio(); chime(659, 1.2, 0.08);
  gift.classList.add('gone'); introPopup.classList.add('show'); introPopup.setAttribute('aria-hidden', 'false');
  setTimeout(() => quill(introPopup, introPopup.querySelector('.sticky'), { speed: 55 }), 700);
});
$('#finalEnterBtn').addEventListener('click', () => {
  audio(); introPopup.classList.remove('show'); introPopup.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('locked'); document.body.classList.add('entered'); state.entered = true;
  scrollTo(0, 0); muteBtn.hidden = false;
  FX.rain(120);
  setTimeout(() => hb.start(), 1200);
  setTimeout(() => { showWhisper(); setInterval(showWhisper, 35000); }, 35000);
});

/* ================= AGE TICKER + COUNTDOWN ================= */
const BIRTH_Y = 2008, JKT = 7 * 3600e3;
const annivUTC = y => Date.UTC(y, 10, 30, 17); // Dec 1 00:00 in Jakarta
const ageEls = { Y: $('#ageY'), D: $('#ageD'), H: $('#ageH'), M: $('#ageM'), S: $('#ageS') };
const pad = (n, l = 2) => String(n).padStart(l, '0');
let bdayCelebrated = false;
function setFlap(el, v) { if (el.textContent !== v) { el.textContent = v; el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); } }
function tickAge() {
  const now = Date.now(), j = new Date(now + JKT);
  let years = j.getUTCFullYear() - BIRTH_Y; if (now < annivUTC(j.getUTCFullYear())) years--;
  const last = annivUTC(BIRTH_Y + years), next = annivUTC(BIRTH_Y + years + 1);
  let d = now - last; const days = Math.floor(d / 864e5); d -= days * 864e5; const h = Math.floor(d / 36e5); d -= h * 36e5; const m = Math.floor(d / 6e4); d -= m * 6e4; const s = Math.floor(d / 1e3);
  setFlap(ageEls.Y, String(years)); setFlap(ageEls.D, pad(days, 3)); setFlap(ageEls.H, pad(h)); setFlap(ageEls.M, pad(m)); setFlap(ageEls.S, pad(s));
  $('#ageBar').style.width = ((s + (d % 1000) / 1000) / 60 * 100) + '%';
  const isToday = j.getUTCMonth() === 11 && j.getUTCDate() === 1;
  $('#ageCaption').textContent = isToday ? "It's today. 🎉 Every second of it is yours." : 'Every second of it is yours.';
  const cl = $('#countLine'); let left = next - now;
  if (isToday) { cl.textContent = years === 18 ? '✦ eighteen is officially here ✦' : '✦ happy birthday ✦'; if (!bdayCelebrated && state.entered) { bdayCelebrated = true; FX.rain(200); } }
  else { const dd = Math.floor(left / 864e5); left -= dd * 864e5; const hh = Math.floor(left / 36e5); left -= hh * 36e5; const mm = Math.floor(left / 6e4); const ss = Math.floor((left - mm * 6e4) / 1000); cl.textContent = `${years + 1} in ${dd}d ${pad(hh)}h ${pad(mm)}m ${pad(ss)}s`; }
}
tickAge(); setInterval(tickAge, 1000);

/* ================= WISH (quill) ================= */
const wishBody = $('#wishBody'), wishPaper = $('#wishPaper'); prepQuill(wishBody);
new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); setTimeout(() => quill(wishBody, wishPaper, { speed: 40, onDone: () => $('.sign', wishPaper).classList.add('on') }), 600); } }), { threshold: 0.3 }).observe(wishPaper);

/* ================= VAULT ================= */
const voiceLock = $('#voiceLock'), nameInput = $('#nameInput'), lockError = $('#lockError');
function tryUnlock() {
  audio(); const v = nameInput.value.trim().toLowerCase();
  if (v === 'divine') {
    lockError.textContent = ''; [523, 659, 784, 1047].forEach((f, i) => chime(f, 1.6, 0.1, i * 0.12)); toast('Access Granted ✦');
    voiceLock.classList.add('open'); const r = $('#padlock').getBoundingClientRect();
    setTimeout(() => { FX.heartBurst(r.left + r.width / 2, r.top + r.height / 2, 80); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 60, PAL, 380, 2.6); }, 900);
    setTimeout(() => voiceLock.classList.add('gone'), 1700);
    setTimeout(() => { voiceLock.style.display = 'none'; const vc = $('#voiceContent'); vc.hidden = false; vc.animate([{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)' }); startOrb(); }, 2500);
  } else {
    lockError.textContent = "That's not it. Try again. 🥹"; voiceLock.classList.remove('shake'); void voiceLock.offsetWidth; voiceLock.classList.add('shake');
    chime(220, 0.4, 0.08, 0, 'triangle'); chime(196, 0.5, 0.08, 0.12, 'triangle'); nameInput.value = '';
  }
}
$('#unlockBtn').addEventListener('click', tryUnlock);
nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') tryUnlock(); });

/* ================= VOICE ORB ================= */
let orbStarted = false, orbMicOn = false;
function startOrb() {
  if (orbStarted) return; orbStarted = true;
  const cv = $('#waveCanvas'); let W, H, c, vis = true, lvl = 0;
  const size = () => ({ w: W, h: H, c } = fitCanvas(cv)); size(); addEventListener('resize', size);
  visibleFlag(cv, v => vis = v);
  const COLS = [['255,79,163'], ['180,107,255'], ['95,212,255'], ['255,211,107']];
  drawers.add((dt, t) => {
    if (!vis) return;
    let target;
    if (orbMicOn && micAn) target = clamp(micLevel(40) / 90, 0, 1.4);
    else target = 0.35 + 0.3 * Math.abs(Math.sin(t * 1.7) * Math.sin(t * 0.63 + 1)) + 0.15 * Math.max(0, Math.sin(t * 4.1));
    lvl += (target - lvl) * 0.12;
    c.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2 - 10, R = Math.min(W, H) * 0.24;
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 2.2); g.addColorStop(0, 'rgba(255,79,163,.25)'); g.addColorStop(1, 'rgba(255,79,163,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      for (let i = 0; i <= 140; i++) {
        const th = (i / 140) * 6.283;
        const r = R * (0.9 + k * 0.07) + lvl * R * 0.22 * (Math.sin(th * 3 + t * (1.1 + k * .3) + k) * 0.5 + Math.sin(th * 5 - t * (1.9 - k * .2) + k * 2) * 0.32 + Math.sin(th * 9 + t * 3.1) * 0.18);
        const x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r; i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.closePath(); c.fillStyle = `rgba(${COLS[k]},0.16)`; c.fill(); c.strokeStyle = `rgba(${COLS[k]},0.85)`; c.lineWidth = 1.6; c.stroke();
    }
    for (let i = 0; i < 72; i++) {
      const th = (i / 72) * 6.283, a = 0.5 + 0.5 * Math.sin(t * 3 + i * 0.7), L = 6 + lvl * 26 * a;
      const r0 = R * 1.36; c.strokeStyle = `rgba(255,${180 + (i % 3) * 25},230,${0.25 + a * 0.5})`; c.lineWidth = 2;
      c.beginPath(); c.moveTo(cx + Math.cos(th) * r0, cy + Math.sin(th) * r0); c.lineTo(cx + Math.cos(th) * (r0 + L), cy + Math.sin(th) * (r0 + L)); c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(255,255,255,.9)'; c.font = `italic 600 ${Math.round(R * 0.32)}px Fraunces, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Helena', cx, cy);
  });
}
$('#orbMic').addEventListener('click', async e => {
  const b = e.currentTarget;
  if (orbMicOn) { orbMicOn = false; b.classList.remove('on'); b.textContent = '♪ let it hear you'; return; }
  try { await getMic(); orbMicOn = true; b.classList.add('on'); b.textContent = '♪ listening — say something'; toast('Now it moves with your voice ✦'); }
  catch { toast('Mic not available — the orb keeps imagining ✦'); }
});

/* ================= GLOBE ================= */
(() => {
  const cv = $('#globeCanvas'), wrap = cv.parentElement; let W, H, c, vis = false;
  const size = () => ({ w: W, h: H, c } = fitCanvas(cv)); size(); addEventListener('resize', size);
  visibleFlag(cv, v => vis = v);
  const LAND = [[5,20,32,30],[26,12,28,13],[52,18,22,11],[60,60,40,14],[45,95,50,20],[22,78,9,12],[15,104,10,10],[-3,114,18,5],[-25,134,17,11],[48,-100,32,18],[64,-130,22,8],[18,-96,10,7],[-15,-60,14,20],[-38,-66,6,10],[72,-42,10,6],[-5,140,6,3]];
  const isLand = (la, lo) => LAND.some(([a, b, rx, ry]) => { let dl = lo - b; if (dl > 180) dl -= 360; if (dl < -180) dl += 360; return (dl / rx) ** 2 + ((la - a) / ry) ** 2 < 1; });
  const N = isSmall() ? 1500 : 2600, pts = [];
  for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996; const la = Math.asin(y) * 57.3, lo = Math.atan2(Math.sin(th) * r, Math.cos(th) * r) * 57.3; pts.push({ la, lo, land: isLand(la, lo), tw: Math.random() * 6 }); }
  const D = Math.PI / 180, LG = [6.52, 3.38], JK = [-6.21, 106.85];
  const vec = ([la, lo]) => [Math.cos(la * D) * Math.cos(lo * D), Math.sin(la * D), Math.cos(la * D) * Math.sin(lo * D)];
  const A = vec(LG), B = vec(JK), dot = A[0] * B[0] + A[1] * B[1] + A[2] * B[2], om = Math.acos(dot);
  const slerp = t => { const s = Math.sin(om), a = Math.sin((1 - t) * om) / s, b = Math.sin(t * om) / s; return [A[0] * a + B[0] * b, A[1] * a + B[1] * b, A[2] * a + B[2] * b]; };
  let yaw = -55 * D, pitch = 0.18, vyaw = 0.12, drag = null, tpitch = 0.18;
  const proj = (v, R, cx, cy, lift = 1) => { // v in xyz with lon measured from x toward z
    const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw);
    let x = v[0] * cy_ - v[2] * sy_, z = v[0] * sy_ + v[2] * cy_, y = v[1];
    const cp = Math.cos(pitch), sp = Math.sin(pitch); const y2 = y * cp - z * sp, z2 = y * sp + z * cp;
    return { x: cx + z * 0 + x * R * lift, y: cy - y2 * R * lift, z: z2 };
  };
  // we want lon to increase to the right: use x' = -sin(lon+yaw) style mapping via swapping
  const toV = (la, lo) => [Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D), Math.cos(la * D) * Math.cos(lo * D)];
  const VA = toV(...LG), VB = toV(...JK);
  const sl = t => { const s = Math.sin(om), a = Math.sin((1 - t) * om) / s, b = Math.sin(t * om) / s; return [VA[0] * a + VB[0] * b, VA[1] * a + VB[1] * b, VA[2] * a + VB[2] * b]; };
  pts.forEach(p => p.v = toV(p.la, p.lo));
  const P = (v, R, cx, cy, lift = 1) => { const cY = Math.cos(yaw), sY = Math.sin(yaw); const x = v[0] * cY + v[2] * sY, z = -v[0] * sY + v[2] * cY, y = v[1]; const cp = Math.cos(pitch), sp = Math.sin(pitch); const y2 = y * cp - z * sp, z2 = y * sp + z * cp; return { x: cx + x * R * lift, y: cy - y2 * R * lift, z: z2 }; };
  wrap.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw, t: performance.now() }; wrap.setPointerCapture(e.pointerId); });
  wrap.addEventListener('pointermove', e => { if (!drag) { if (e.pointerType === 'mouse') { const r = wrap.getBoundingClientRect(); tpitch = 0.18 + ((e.clientY - r.top) / r.height - 0.5) * 0.4; } return; } const dx = e.clientX - drag.x; yaw = drag.yaw - dx * 0.008; vyaw = -(e.movementX || 0) * 0.4; });
  const end = () => { drag = null; }; wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', end);
  const tagL = $('.t-l', wrap), tagI = $('.t-i', wrap);
  let pingT = 0;
  drawers.add((dt, t) => {
    if (!vis) return;
    if (!drag) { yaw += vyaw * dt; vyaw += (-0.12 - vyaw) * 0.02; // drift back toward a gentle spin, keep thread side visible
      const target = -55 * D; const diff = Math.atan2(Math.sin(target - yaw), Math.cos(target - yaw)); if (Math.abs(diff) > 1.4) yaw += diff * 0.004; }
    pitch += (tpitch - pitch) * 0.05;
    c.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.4;
    const atm = c.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.35); atm.addColorStop(0, 'rgba(180,107,255,.35)'); atm.addColorStop(0.5, 'rgba(255,79,163,.12)'); atm.addColorStop(1, 'rgba(255,79,163,0)'); c.fillStyle = atm; c.beginPath(); c.arc(cx, cy, R * 1.35, 0, 6.283); c.fill();
    const body = c.createRadialGradient(cx - R * 0.4, cy - R * 0.4, R * 0.1, cx, cy, R); body.addColorStop(0, '#2c2170'); body.addColorStop(1, '#0d0a2c'); c.fillStyle = body; c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.fill();
    for (const p of pts) { const q = P(p.v, R, cx, cy); if (q.z < 0) continue; const a = q.z;
      if (p.land) { c.fillStyle = `rgba(255,${170 + 60 * Math.sin(t + p.tw) | 0},225,${0.35 + a * 0.65})`; c.beginPath(); c.arc(q.x, q.y, 1.1 + a * 1.1, 0, 6.283); c.fill(); }
      else if ((p.tw * 10 | 0) % 4 === 0) { c.fillStyle = `rgba(95,212,255,${a * 0.22})`; c.fillRect(q.x, q.y, 1, 1); } }
    // arc
    const segs = 80, path = []; for (let i = 0; i <= segs; i++) { const u = i / segs; path.push(P(sl(u), R, cx, cy, 1 + 0.28 * Math.sin(Math.PI * u))); }
    c.lineWidth = 2.4; c.lineCap = 'round';
    for (let i = 0; i < segs; i++) { const a = path[i], b = path[i + 1]; if (a.z < -0.25 && b.z < -0.25) continue; c.strokeStyle = `rgba(255,${120 + i},${200 - i},${a.z < 0 ? 0.25 : 0.95})`; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    const u = (t * 0.22) % 1, hp = P(sl(u), R, cx, cy, 1 + 0.28 * Math.sin(Math.PI * u));
    for (let k = 1; k < 10; k++) { const uu = Math.max(0, u - k * 0.012), q = P(sl(uu), R, cx, cy, 1 + 0.28 * Math.sin(Math.PI * uu)); c.fillStyle = `rgba(255,211,107,${0.5 - k * 0.05})`; c.beginPath(); c.arc(q.x, q.y, 3.5 - k * 0.3, 0, 6.283); c.fill(); }
    c.fillStyle = '#fff'; c.shadowColor = '#ff4fa3'; c.shadowBlur = 18; c.font = '18px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ff4fa3'; c.fillText('♥', hp.x, hp.y); c.shadowBlur = 0;
    pingT += dt;
    [[VA, '#ffd36b', tagL], [VB, '#5fd4ff', tagI]].forEach(([v, col, tag], k) => { const q = P(v, R, cx, cy);
      if (q.z > -0.05) { const ph = ((pingT + k * 0.6) % 1.8) / 1.8; c.strokeStyle = col; c.globalAlpha = 1 - ph; c.lineWidth = 2; c.beginPath(); c.arc(q.x, q.y, 4 + ph * 22, 0, 6.283); c.stroke(); c.globalAlpha = 1; c.fillStyle = col; c.beginPath(); c.arc(q.x, q.y, 5, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(q.x, q.y, 2, 0, 6.283); c.fill(); }
      tag.style.opacity = q.z > 0.05 ? 1 : 0; tag.style.left = clamp(q.x + 10, 0, W - tag.offsetWidth - 4) + 'px'; tag.style.top = (q.y - (k ? -8 : 30)) + 'px'; });
  });
})();

/* ================= CLOCKS ================= */
function tz(offsetH) { const d = new Date(Date.now() + offsetH * 3600e3); return { h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds() }; }
function setClock(el, { h, m, s }) { $('.h', el).style.transform = `rotate(${(h % 12) * 30 + m * 0.5}deg)`; $('.m', el).style.transform = `rotate(${m * 6 + s * 0.1}deg)`; $('.s', el).style.transform = `rotate(${s * 6}deg)`; }
function mood(h) {
  if (h < 5) return "It's the middle of the night for you. If you're awake reading this, hi. Go sleep soon, okay? 🌙";
  if (h < 9) return "It's early morning on your side. I hope you woke up feeling like the birthday girl. ☀️";
  if (h < 12) return "Late morning where you are. I hope the day is already being kind to you.";
  if (h < 15) return "It's the afternoon in Indonesia. Hopefully you've eaten something good. 🍜";
  if (h < 18) return "Golden hour is coming for you soon. Look outside for a second.";
  if (h < 21) return "Evening on your side. The best part of the day, honestly.";
  return "It's night where you are. Same sky, six hours later. ✨";
}
function tickClocks() { const L = tz(1), J = tz(7); setClock($('#clockL'), L); setClock($('#clockJ'), J); $('#time-lagos').textContent = `${pad(L.h)}:${pad(L.m)}`; $('#time-indonesia').textContent = `${pad(J.h)}:${pad(J.m)}`; $('#tzMood').textContent = `Right now it's ${pad(J.h)}:${pad(J.m)} for you. ` + mood(J.h); }
tickClocks(); setInterval(tickClocks, 1000);

/* ================= CAKE ================= */
const cake = $('#cake3d'), cakeStage = $('#cakeStage'), candles = $$('.candle', cake), windFill = $('#windFill'), windPct = $('#windPct'), cakeDone = $('#cakeDone');
let wind = 0, holding = false, blown = false, micForCake = false;
cakeStage.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = cakeStage.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; cake.style.transform = `rotateY(${x * 22}deg) rotateX(${-y * 12}deg)`; });
cakeStage.addEventListener('pointerleave', () => cake.style.transform = '');
candles.forEach((cd, i) => cd.addEventListener('click', () => { chime([659, 784, 880, 1047][i], 1.2, 0.09); const f = $('.flame', cd).getBoundingClientRect(); FX.sparkle(f.left + f.width / 2, f.top + 6, 8); }));
const blowBtn = $('#blowBtn');
const startHold = e => { e.preventDefault(); audio(); holding = true; blowBtn.classList.add('active'); };
const endHold = () => { holding = false; blowBtn.classList.remove('active'); };
blowBtn.addEventListener('pointerdown', startHold); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => blowBtn.addEventListener(ev, endHold));
blowBtn.addEventListener('contextmenu', e => e.preventDefault());
$('#micBtn').addEventListener('click', async () => { try { await getMic(); micForCake = true; $('#micBtn span').textContent = 'Mic on — blow!'; toast('Mic on. Blow gently into it ✦'); } catch { toast('Mic not available — hold the button instead'); } });
setInterval(() => {
  if (blown) return;
  let add = 0;
  if (holding) add += 6.5;
  if (micForCake && micAn) { const lv = micLevel(22); if (lv > 42) add += (lv - 42) * 0.18; }
  wind = clamp(wind + (add > 0 ? add : -5), 0, 100);
  windFill.style.width = wind + '%'; windPct.textContent = Math.round(wind) + '%';
  candles.forEach((cd, i) => { cd.style.setProperty('--sway', (wind * 0.35 * (i % 2 ? 1 : -1)).toFixed(1)); cd.style.setProperty('--fs', (1 - wind / 160).toFixed(2)); });
  if (wind > 10 && Math.random() < wind / 300) { const cd = pick(candles), f = $('.flame', cd).getBoundingClientRect(); FX.sparkle(f.left + f.width / 2, f.top + 8, 2, ['#ffd36b', '#ff9a3c']); }
  if (wind >= 100) blowOut();
}, 40);
function blowOut() {
  blown = true; holding = false;
  candles.forEach((cd, i) => setTimeout(() => cd.classList.add('out'), i * 90)); cakeStage.classList.add('out');
  whoosh(0.7, 0.12, 2400, 300);
  const fl = document.createElement('div'); fl.className = 'flash'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 1300);
  chord([523, 659, 784, 1047, 1319], 0.1, 0.1, 2.2);
  const r = cake.getBoundingClientRect(); FX.confetti(r.left + r.width / 2, r.top, 220, 1); setTimeout(() => FX.firework(r.left + r.width / 2, r.top - 60), 300);
  cakeDone.classList.add('show'); toast('Wish sent ✨');
  setTimeout(() => playTrack(3, true), 700);
}
$('#relightBtn').addEventListener('click', () => {
  blown = false; wind = 0; candles.forEach(cd => cd.classList.remove('out')); cakeStage.classList.remove('out'); cakeDone.classList.remove('show');
  $('#slice').classList.remove('cut'); $('#cutBtn').disabled = false; chord([392, 523, 659], 0.07, 0.07); toast('Candles relit — make another wish');
});
$('#cutBtn').addEventListener('click', e => {
  const s = $('#slice'); if (s.classList.contains('cut')) return; s.classList.add('cut'); e.currentTarget.disabled = true;
  whoosh(0.45, 0.14, 3000, 600); setTimeout(() => { const r = s.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 40, ['#ff8cc6', '#fff', '#ffd36b'], 240); chime(1047, 1, 0.08); }, 500);
  toast('First slice is yours 🍰');
});

/* ================= PARTY MATCH ================= */
const PM_EMOJI = [['🎂','cake'],['🎁','gift'],['🎈','balloon'],['🎉','party popper'],['🥂','champagne'],['🌸','blossom'],['💌','love letter'],['🕯️','candle']];
const pmGrid = $('#pmGrid'); let pmOpen = [], pmMoves = 0, pmMatched = 0, pmLock = false, pmStart = 0, pmTimer = 0, pmBest = null;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = s => `${Math.floor(s / 60)}:${pad(s % 60)}`;
function pmBuild() {
  pmGrid.innerHTML = ''; pmOpen = []; pmMoves = 0; pmMatched = 0; pmLock = false; clearInterval(pmTimer); pmStart = 0;
  $('#pmMoves').textContent = '0'; $('#pmTime').textContent = '0:00'; $('#pmWin').classList.remove('show');
  shuffle([].concat(PM_EMOJI, PM_EMOJI)).forEach(([e, name], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pm-cell'; b.dataset.k = name; b.setAttribute('aria-label', 'Hidden card');
    b.innerHTML = `<span class="pm-face pm-back"></span><span class="pm-face pm-front">${e}</span>`;
    b.style.animation = `pinIn .6s cubic-bezier(.34,1.56,.64,1) ${i * 0.035}s both`;
    b.addEventListener('animationend', ev => { if (ev.animationName === 'pinIn') b.style.animation = ''; }); b.addEventListener('click', () => pmFlip(b)); pmGrid.appendChild(b);
  });
}
function pmFlip(b) {
  if (pmLock || b.classList.contains('flip') || b.classList.contains('matched')) return;
  audio(); if (!pmStart) { pmStart = Date.now(); pmTimer = setInterval(() => $('#pmTime').textContent = fmt(Math.floor((Date.now() - pmStart) / 1000)), 500); }
  b.classList.add('flip'); b.setAttribute('aria-label', b.dataset.k); chime(620 + pmOpen.length * 120, 0.4, 0.05); pmOpen.push(b);
  if (pmOpen.length === 2) {
    pmMoves++; $('#pmMoves').textContent = pmMoves; const [x, y] = pmOpen;
    if (x.dataset.k === y.dataset.k) {
      pmOpen = []; setTimeout(() => { [x, y].forEach(c => { c.classList.add('matched'); const r = c.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 16, PAL, 160); }); chord([784, 1047], 0.06, 0.07, 1); }, 350);
      if (++pmMatched === PM_EMOJI.length) setTimeout(pmWin, 900);
    } else { pmLock = true; setTimeout(() => { [x, y].forEach(c => { c.classList.add('nope'); }); chime(260, 0.3, 0.05, 0, 'triangle'); }, 500); setTimeout(() => { [x, y].forEach(c => c.classList.remove('flip', 'nope')); pmOpen = []; pmLock = false; }, 1000); }
  }
}
function pmWin() {
  clearInterval(pmTimer); const secs = Math.floor((Date.now() - pmStart) / 1000);
  if (pmBest === null || pmMoves < pmBest) pmBest = pmMoves; $('#pmBest').textContent = pmBest;
  $('#pmWinLine').textContent = `${pmMoves} moves in ${fmt(secs)}. Happy birthday again, Helena. 🎉`; $('#pmWin').classList.add('show');
  chord([523, 659, 784, 1047, 1319], 0.08, 0.09); const r = pmGrid.getBoundingClientRect(); FX.confetti(r.left + r.width / 2, r.top + r.height / 2, 200, 1);
}
$('#pmReset').addEventListener('click', () => { pmBuild(); chime(523, 0.5, 0.06); });
pmBuild();

/* ================= CONSTELLATION ================= */
(() => {
  const cv = $('#starCanvas'); let W, H, c, vis = false;
  const HEART = [[.5,.85],[.25,.5],[.15,.25],[.35,.15],[.5,.35],[.65,.15],[.85,.25],[.75,.5]];
  const NAMES = ['Ara', 'Lyra', 'Vela', 'Nova', 'Hela', 'Mira', 'Sol', 'Eighteen'];
  let tapped = 0, lineProg = [], dust = [], ripples = [], glow = 0, finalT = -1;
  const size = () => { ({ w: W, h: H, c } = fitCanvas(cv)); dust = Array.from({ length: isSmall() ? 90 : 160 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.2 + 0.2, t: Math.random() * 6 })); };
  size(); addEventListener('resize', size); visibleFlag(cv, v => vis = v);
  const pos = i => { const pw = Math.min(W, H * 1.3), ox = (W - pw) / 2; return { x: ox + HEART[i][0] * pw, y: H * 0.08 + HEART[i][1] * H * 0.84 }; };
  cv.addEventListener('click', e => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let hit = -1, best = isTouch ? 44 : 32;
    for (let i = 0; i < 8; i++) { const p = pos(i), d = Math.hypot(p.x - x, p.y - y); if (d < best) { best = d; hit = i; } }
    if (hit < 0) { ripples.push({ x, y, t: 0, col: '255,255,255' }); return; }
    if (hit < tapped) { ripples.push({ ...pos(hit), t: 0, col: '255,211,107' }); chime(880, 0.6, 0.04); return; }
    if (state.typing) { toast('Let the note finish writing first ✦'); return; }
    if (hit !== tapped) { toast('Tap the glowing star first ✦'); return; }
    audio(); const p = pos(hit); tapped++;
    ripples.push({ ...p, t: 0, col: '255,79,163' }, { ...p, t: -0.2, col: '255,211,107' });
    FX.burst(r.left + p.x, r.top + p.y, 36, ['#ffd36b', '#fff', '#ff8cc6'], 240);
    const scale = [523, 587, 659, 698, 784, 880, 988, 1047]; chime(scale[hit], 1.8, 0.1); chime(scale[hit] * 1.5, 1.4, 0.04, 0.05);
    if (hit > 0) lineProg[hit - 1] = 0;
    $('#constCounter').textContent = `${tapped} / 8 stars tapped`;
    showNote(hit);
    if (tapped === 8) { lineProg[7] = 0; finalT = 0; setTimeout(() => { chord([523, 659, 784, 1047, 1319, 1568], 0.12, 0.09, 2.6); FX.confetti(r.left + W / 2, r.top + H / 2, 220, 1); FX.heartBurst(r.left + W / 2, r.top + H * 0.45, 120); toast('You found them all ✦'); }, 700); }
  });
  drawers.add((dt, t) => {
    if (!vis) return;
    c.clearRect(0, 0, W, H);
    dust.forEach(d => { c.fillStyle = `rgba(255,255,255,${0.2 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.5 + d.t))})`; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 6.283); c.fill(); });
    c.lineCap = 'round';
    for (let i = 0; i < 8; i++) { if (lineProg[i] === undefined) continue; lineProg[i] = Math.min(1, lineProg[i] + dt * 1.4); const a = pos(i), b = pos((i + 1) % 8), k = lineProg[i];
      const g = c.createLinearGradient(a.x, a.y, b.x, b.y); g.addColorStop(0, 'rgba(255,211,107,.9)'); g.addColorStop(1, 'rgba(255,79,163,.9)');
      c.strokeStyle = g; c.lineWidth = finalT >= 0 ? 2.6 + Math.sin(t * 3) * 0.8 : 2; c.shadowColor = '#ff8cc6'; c.shadowBlur = 12; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k); c.stroke(); c.shadowBlur = 0; }
    if (finalT >= 0) { finalT += dt; c.globalAlpha = clamp(finalT * 0.4, 0, 0.35); c.fillStyle = '#ff4fa3'; c.beginPath(); for (let i = 0; i < 8; i++) { const p = pos(i); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.closePath(); c.fill(); c.globalAlpha = 1; }
    for (let i = 0; i < 8; i++) { const p = pos(i), done = i < tapped, next = i === tapped;
      const R = done ? 6 : next ? 7 + Math.sin(t * 4) * 1.5 : 3.2;
      const halo = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, R * (next ? 7 : 5)); halo.addColorStop(0, done ? 'rgba(255,211,107,.6)' : next ? 'rgba(255,79,163,.7)' : 'rgba(200,190,255,.25)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = halo; c.beginPath(); c.arc(p.x, p.y, R * (next ? 7 : 5), 0, 6.283); c.fill();
      if (done || next) { const L = R * (done ? 3.2 : 2.6) * (0.85 + 0.15 * Math.sin(t * 3 + i)); c.strokeStyle = done ? 'rgba(255,240,200,.9)' : 'rgba(255,190,220,.9)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(p.x - L, p.y); c.lineTo(p.x + L, p.y); c.moveTo(p.x, p.y - L); c.lineTo(p.x, p.y + L); c.stroke(); }
      c.fillStyle = done ? '#fff6d6' : next ? '#fff' : 'rgba(230,220,255,.6)'; c.beginPath(); c.arc(p.x, p.y, R * 0.55, 0, 6.283); c.fill();
      if (done || next) { c.font = '600 10px "Space Mono", monospace'; c.textAlign = 'center'; c.fillStyle = done ? 'rgba(255,211,107,.8)' : 'rgba(255,140,198,.95)'; c.fillText(next ? `tap · ${NAMES[i]}` : NAMES[i], p.x, p.y + R + 20); }
    }
    ripples = ripples.filter(rp => { rp.t += dt; if (rp.t < 0) return true; if (rp.t > 1.2) return false; c.strokeStyle = `rgba(${rp.col},${1 - rp.t / 1.2})`; c.lineWidth = 2; c.beginPath(); c.arc(rp.x, rp.y, 6 + rp.t * 60, 0, 6.283); c.stroke(); return true; });
  });
})();
const starNote = $('#starNote'), noteTitle = $('#noteTitle'), noteBody = $('#noteBody'), noteKicker = $('#noteKicker');
const backStars = $('#backStars');
backStars.addEventListener('click', () => { const sky = document.querySelector('#starSection .sky-wrap'); if (sky) sky.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
async function showNote(i) {
  const n = window.STAR_NOTES[i]; state.typing = true; backStars.classList.remove('show');
  starNote.classList.add('show'); noteKicker.textContent = i === 7 ? 'star 8 of 8 · the last one' : `star ${i + 1} of 8`; noteTitle.textContent = n.title; noteBody.innerHTML = '';
  const r = starNote.getBoundingClientRect(); if (r.top > innerHeight * 0.85) scrollBy({ top: Math.min(r.top - innerHeight * 0.5, 400), behavior: 'smooth' });
  const tpl = document.createElement('div'); tpl.innerHTML = n.body;
  const cur = document.createElement('span'); cur.className = 'type-cursor';
  let k = 0;
  async function typeInto(src, dst) {
    for (const node of Array.from(src.childNodes)) {
      if (node.nodeType === 3) {
        const tn = document.createTextNode(''); dst.appendChild(tn); dst.appendChild(cur);
        for (const ch of node.textContent) {
          while (state.whisperActive) await wait(120);
          tn.textContent += ch; k++;
          if (k % 4 === 0) { const cr = cur.getBoundingClientRect(); if (cr.top > 0 && cr.top < innerHeight) FX.sparkle(cr.left, cr.top + cr.height / 2, 1); }
          if (k % 40 === 0) penScratch(0.1, 0.015);
          await wait(/[.!?]/.test(ch) ? 90 : 25);
        }
      } else if (node.nodeType === 1) { const el = document.createElement(node.tagName); dst.appendChild(el); await typeInto(node, el); }
    }
  }
  for (const p of Array.from(tpl.children)) { const np = document.createElement('p'); noteBody.appendChild(np); await typeInto(p, np); await wait(400); }
  cur.remove(); const s = document.createElement('div'); s.className = 'note-sign'; s.textContent = '— Cee'; noteBody.appendChild(s);
  state.typing = false; chime(1175, 1, 0.05);
backStars.classList.add('show');
}

/* ================= REASONS JAR ================= */
(() => {
  const R = window.REASONS, jar = $('#jar'), jarNotes = $('#jarNotes'), wall = $('#reasonsWrap'), count = $('#jarCount');
  const TINTS = ['#fff7c2', '#ffd0e6', '#ddd0ff', '#c9f1ff', '#d4ffe9', '#ffe0c7'], PINS = ['#ff4fa3', '#5fd4ff', '#ffd36b', '#b46bff', '#7dffc9'];
  let pulled = 0, busy = false;
  const notes = R.map((_, i) => { const n = document.createElement('i'); const col = TINTS[i % TINTS.length]; n.style.background = col; n.dataset.col = col;
    const row = Math.floor(i / 4), colI = i % 4; n.style.left = (10 + colI * 22 + rand(-4, 4)) + '%'; n.style.bottom = (6 + row * 12 + rand(-2, 3)) + '%'; n.style.transform = `rotate(${rand(-35, 35)}deg)`; jarNotes.appendChild(n); return n; });
  const empty = document.createElement('div'); empty.className = 'wall-empty'; empty.textContent = 'the notes you pull out will pin themselves here'; wall.appendChild(empty);
  function pull() {
    if (busy || pulled >= R.length) return Promise.resolve(); busy = true; audio();
    const i = pulled++, src = notes[notes.length - i - 1 - 0] || notes[i]; const sr = src.getBoundingClientRect();
    jar.classList.remove('shake'); void jar.offsetWidth; jar.classList.add('shake'); src.style.opacity = 0;
    if (empty.parentNode) empty.remove();
    const card = document.createElement('div'); card.className = 'reason'; card.style.background = src.dataset.col; card.style.setProperty('--pin', PINS[i % PINS.length]);
    card.innerHTML = `<span class="rn">REASON ${pad(i + 1)}</span>${R[i].text}`; card.style.visibility = 'hidden'; card.style.rotate = rand(-3, 3) + 'deg'; wall.appendChild(card);
    if (isSmall()) wall.scrollTo({ left: card.offsetLeft - 20, behavior: 'smooth' });
    tilt(card);
    const fly = document.createElement('div'); fly.className = 'fly-note'; fly.style.background = src.dataset.col; fly.style.left = sr.left + 'px'; fly.style.top = sr.top + 'px'; document.body.appendChild(fly);
    whoosh(0.5, 0.06, 800, 2600); chime(660 + i * 30, 0.8, 0.05);
    return new Promise(res => setTimeout(() => {
      const tr = card.getBoundingClientRect(), jr = jar.getBoundingClientRect();
      const anim = fly.animate([
        { transform: 'translate(0,0) rotate(0deg) scale(1)' },
        { transform: `translate(${jr.left + jr.width / 2 - sr.left - 21}px,${jr.top - sr.top - 80}px) rotate(200deg) scale(1.4)`, offset: 0.4 },
        { transform: `translate(${tr.left - sr.left}px,${tr.top - sr.top}px) rotate(360deg) scale(${tr.width / 42},${tr.height / 26})`, opacity: 0.6 }
      ], { duration: 900, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
      anim.onfinish = () => { fly.remove(); card.style.visibility = ''; const r = card.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + 10, 14, PAL, 120); chime(1047 + i * 20, 0.6, 0.04); busy = false;
        count.textContent = pulled < R.length ? `${pulled} of ${R.length} pulled. ${R.length - pulled} still folded.` : 'Every note is out. All 14 are true.';
        if (pulled === R.length) { jar.disabled = true; $('#jarAll').disabled = true; toast('All fourteen, pinned ✦'); }
        res(); };
    }, 60));
  }
  function tilt(el) { if (isTouch) return; el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = `perspective(700px) rotateY(${x * 16}deg) rotateX(${-y * 16}deg) translateZ(10px)`; }); el.addEventListener('pointerleave', () => el.style.transform = ''); }
  jar.addEventListener('click', pull);
  $('#jarAll').addEventListener('click', async () => { while (pulled < R.length) { await pull(); await wait(120); } });
})();

/* ================= PLAYLIST ================= */
const SONGS = [
  { title: 'All In You', artist: 'Luh Kel', why: 'For the way you make me want to be present and how easily you end up on my mind without trying.', file: './songs/song1.mp3', link: 'https://www.youtube.com/results?search_query=Luh+Kel+All+In+You' },
  { title: 'Good Days', artist: 'SZA', why: "Eighteen is a new chapter. Put this on when you're stepping into lighter days and feeling good about where you're headed.", file: './songs/song2.mp3', link: 'https://www.youtube.com/results?search_query=SZA+Good+Days' },
  { title: '6 For 6', artist: 'Central Cee', why: "You're growing up, moving on your own terms, and stacking your own wins. A little confidence and edge on purpose.", file: './songs/song3.mp3', link: 'https://www.youtube.com/results?search_query=Central+Cee+6+For+6' },
  { title: 'Pink + White', artist: 'Frank Ocean', why: 'Slowed down and warm for the end of the night. Quiet appreciation, good energy, and letting the day wind down easy.', file: './songs/song4.mp3', link: 'https://www.youtube.com/results?search_query=Frank+Ocean+Pink+White' }
];
const PLAY_SVG = '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>', PAUSE_SVG = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
const playlist = $('#playlist'), turntable = $('#turntable');
const audios = SONGS.map((s, i) => {
  const a = new Audio(); a.preload = i === 3 ? 'auto' : 'none'; a.src = s.file;
  const el = document.createElement('div'); el.className = 'track';
  el.innerHTML = `<button class="track-play" type="button" aria-label="Play ${s.title}">${PLAY_SVG}</button><div><span class="track-num">TRACK 0${i + 1}</span><p class="track-title">${s.title}</p><span class="track-artist">${s.artist}</span><p class="track-why">${s.why}</p><a class="track-fallback" href="${s.link}" target="_blank" rel="noopener">Can't play here? listen on YouTube ↗</a></div><span class="track-bar"></span>`;
  playlist.appendChild(el);
  const btn = $('.track-play', el), bar = $('.track-bar', el);
  btn.addEventListener('click', () => { if (!a.paused) a.pause(); else playTrack(i); });
  a.addEventListener('play', () => { el.classList.add('playing'); btn.innerHTML = PAUSE_SVG; turntable.classList.add('playing'); $('#vTitle').textContent = s.title; $('#vArtist').textContent = s.artist; hb.duck(); });
  a.addEventListener('pause', () => { el.classList.remove('playing'); btn.innerHTML = PLAY_SVG; settle(); });
  a.addEventListener('timeupdate', () => { if (a.duration) bar.style.width = (a.currentTime / a.duration * 100) + '%'; });
  a.addEventListener('ended', () => { bar.style.width = '0%'; if (i === 3) startAfterparty(); });
  a.addEventListener('error', () => { $('.track-fallback', el).classList.add('show'); });
  return { a, el };
});
function settle() { setTimeout(() => { const any = audios.some(x => !x.a.paused) || (party && !party.paused); if (!any) { turntable.classList.remove('playing'); hb.unduck(); } }, 50); }
function playTrack(i, auto = false) {
  stopAfterparty(); audios.forEach((x, j) => { if (j !== i && !x.a.paused) x.a.pause(); });
  const { a, el } = audios[i]; audio();
  a.play().catch(() => { $('.track-fallback', el).classList.add('show'); if (!auto) toast("This one can't play here — try the YouTube link"); });
}
let party = null, partyIdx = 0, partyFails = 0;
const PARTY = ['./songs/song2.mp3', './songs/popcorn.mp3', './songs/popcorn2.mp3', './songs/popcorn3.mp3', './songs/popcorn4.mp3', './songs/popcorn5.mp3', './songs/song4.mp3'];
// what the record label shows for each song above (same order): [title, artist]
const PARTY_NAMES = [['Good Days', 'SZA'], ['Hold on Love', 'Dan Balan'], ['Toxic', 'Kehlani'], ['Soon we\'ll be found', 'Sia'], ['Don\'t Wait', 'Mapei'], ['Avalon', 'Amethystium'], ['Pink + White', 'Frank Ocean']];

PARTY.slice(0, 2).forEach(f => { const p = new Audio(); p.preload = 'auto'; p.src = f; });

function startAfterparty() {
  toast('Now playing the afterparty... 🍿'); party = new Audio(); partyIdx = 0; partyFails = 0;
  const next = () => { if (!party) return; const pi = partyIdx % PARTY.length; party.src = PARTY[pi]; partyIdx++; { const nx = new Audio(); nx.preload = 'auto'; nx.src = PARTY[partyIdx % PARTY.length]; } party.play().then(() => { partyFails = 0; turntable.classList.add('playing'); $('#vTitle').textContent = PARTY_NAMES[pi][0]; $('#vArtist').textContent = PARTY_NAMES[pi][1]; hb.duck(); }).catch(() => { if (++partyFails < PARTY.length) next(); else stopAfterparty(); }); };
  party.addEventListener('ended', next); party.addEventListener('error', () => { if (++partyFails < PARTY.length) next(); else stopAfterparty(); });
  next();
}
function stopAfterparty() { if (party) { party.pause(); party = null; settle(); } }

/* ================= LETTER ================= */
const env = $('#theEnvelope'), wax = $('#waxSeal'), ring = $('.wax-ring circle'), envHint = $('#envHint');
let holdRaf = 0, holdStart = 0, envOpened = false, sizzleT = 0;
function holdTick() {
  const k = clamp((performance.now() - holdStart) / 1100, 0, 1); ring.style.strokeDashoffset = String(100 - k * 100);
  if (performance.now() - sizzleT > 90) { sizzleT = performance.now(); chime(300 + k * 700, 0.15, 0.03, 0, 'triangle'); const r = wax.getBoundingClientRect(); FX.sparkle(r.left + r.width / 2 + rand(-30, 30), r.top + r.height / 2 + rand(-30, 30), 1, ['#ffd36b', '#ff6a8f']); }
  if (k >= 1) { wax.classList.remove('holding'); openEnvelope(); return; }
  holdRaf = requestAnimationFrame(holdTick);
}
wax.addEventListener('pointerdown', e => { if (envOpened) return; e.preventDefault(); audio(); holdStart = performance.now(); wax.classList.add('holding'); envHint.textContent = 'keep holding... the wax is melting'; holdRaf = requestAnimationFrame(holdTick); });
const cancelHold = () => { if (envOpened) return; cancelAnimationFrame(holdRaf); wax.classList.remove('holding'); ring.style.transition = 'stroke-dashoffset .4s'; ring.style.strokeDashoffset = '100'; setTimeout(() => ring.style.transition = '', 400); envHint.textContent = 'Press & hold the seal to melt it open'; };
['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => wax.addEventListener(ev, cancelHold));
wax.addEventListener('contextmenu', e => e.preventDefault());
wax.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEnvelope(); } });
function openEnvelope() {
  if (envOpened) return; envOpened = true; cancelAnimationFrame(holdRaf);
  [392, 523, 659].forEach((f, i) => chime(f, 2, 0.1, i * 0.1)); pop();
  const r = wax.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 50, ['#ff6a8f', '#ffd36b', '#fff'], 300);
  env.classList.add('cracked'); envHint.textContent = 'it\'s opening...';
  setTimeout(() => { env.classList.add('flapopen'); whoosh(0.6, 0.07, 500, 1800); }, 500);
  setTimeout(() => { env.classList.add('paperup'); chime(1047, 1.4, 0.06); const er = env.getBoundingClientRect(); FX.burst(er.left + er.width / 2, er.top, 40, PAL, 260); }, 1300);
  setTimeout(() => { env.classList.add('away'); envHint.style.opacity = 0; }, 2400);
  setTimeout(() => {
    $('#envelopeWrapper').style.display = 'none'; const lc = $('#letterContent'); lc.hidden = false;
    lc.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const lb = $('#letterBody'); prepQuill(lb);
    setTimeout(() => quill(lb, $('#letterPaper'), { speed: 32, onDone: () => $('#letterPaper .sign').classList.add('on') }), 1900);
  }, 3100);
}

/* ================= FINAL REVEAL ================= */
const finalReveal = $('#finalReveal'), lanterns = $('#lanterns'); let finalDone = false, lanternsOn = false;
function lantern(x, big = false) {
  const l = document.createElement('div'); l.className = 'lantern';
  const s = big ? rand(1.2, 1.6) : rand(0.6, 1.2); l.style.left = (x ?? rand(10, 90)) + (typeof x === 'number' ? 'px' : '%');
  l.style.setProperty('--s', s); l.style.setProperty('--dx', rand(-60, 60) + 'px'); l.style.setProperty('--dur', rand(10, 15) + 's');
  lanterns.appendChild(l); setTimeout(() => l.remove(), 16000);
}
new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting && !finalDone) { finalDone = true; o.disconnect();
  finalReveal.classList.add('darkened');
  setTimeout(() => { $('#finalLine1').classList.add('show'); chime(523, 2, 0.06); }, 500);
  setTimeout(() => { $('#finalLine2').classList.add('show'); chime(659, 2.4, 0.07); chime(784, 2.4, 0.05, 0.1); }, 2500);
  setTimeout(() => { $('#finalSign').classList.add('show'); chime(1047, 2, 0.05); }, 4500);
  setTimeout(() => { lanternsOn = true; lantern('50', true); for (let i = 0; i < 6; i++) setTimeout(() => lantern(), 400 + i * 500); [784, 988, 1175, 1568].forEach((f, i) => chime(f, 2.4, 0.06, i * 0.25)); $('#lanternHint').classList.add('show'); }, 6000);
} }), { threshold: 0.5 }).observe(finalReveal);
finalReveal.addEventListener('click', e => { if (!lanternsOn) return; const r = finalReveal.getBoundingClientRect(); lantern(e.clientX - r.left - 17); chime(pick([784, 880, 988, 1175, 1319]), 1.6, 0.05); FX.sparkle(e.clientX, e.clientY, 8, ['#ffd36b', '#ffb35c', '#fff']); });
tapCounter($('#finalSign'), 5, openEgg);

/* ================= SECRET OVERLAY ================= */
const secret = $('#secretLetterOverlay');
$('#writeBackBtn').addEventListener('click', openSecret);
function openSecret() {
  if (state.secretOpen) return; state.secretOpen = true; audio();
  secret.classList.add('show'); document.body.style.overflow = 'hidden';
  const cv = $('#secretBgCanvas'); let { w: W, h: H, c } = fitCanvas(cv);
  const stars = Array.from({ length: isSmall() ? 1400 : 2600 }, () => { const arm = (Math.random() * 3) | 0, d = Math.random() ** 0.7; return { arm, d, off: rand(-0.35, 0.35) * (1 - d * 0.5), col: pick(['255,79,163', '180,107,255', '255,140,198', '95,212,255', '255,255,255']), s: rand(0.4, 1.8) }; });
  let alive = true; const draw = (dt, t) => { if (!alive) return; c.fillStyle = 'rgba(7,5,26,.28)'; c.fillRect(0, 0, W, H); const cx = W / 2, cy = H / 2, R = Math.max(W, H) * 0.62;
    c.globalCompositeOperation = 'lighter';
    for (const s of stars) { const ang = s.arm * 2.094 + s.d * 5.2 + s.off - t * 0.12 * (1.4 - s.d); const r = s.d * R; const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r * 0.62; c.fillStyle = `rgba(${s.col},${0.85 - s.d * 0.6})`; c.fillRect(x, y, s.s, s.s); }
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 0.25); g.addColorStop(0, 'rgba(255,200,230,.35)'); g.addColorStop(1, 'rgba(255,79,163,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; };
  drawers.add(draw);
  chord([392, 494, 587, 740], 0.15, 0.07, 2.4);
  const box = $('#beforeGoBox'); setTimeout(() => box.classList.add('show'), 300);
  setTimeout(() => { box.style.transition = 'all .8s'; box.style.opacity = 0; box.style.transform = 'scale(1.3)'; whoosh(0.8, 0.1, 300, 3000); flyLetters(); }, 2400);
}
function flyLetters() {
  const TEXT = 'I ADORE YOU', cont = $('#flyingLettersContainer'), row = $('#adoreRow');
  row.innerHTML = ''; const slots = [];
  for (const ch of TEXT) { const s = document.createElement('span'); s.className = 'slot' + (ch === ' ' ? ' sp' : ''); s.textContent = ch === ' ' ? '' : ch; row.appendChild(s); if (ch !== ' ') slots.push(s); }
  const W = innerWidth, H = innerHeight;
  const L = slots.map((s, i) => { const d = document.createElement('div'); d.className = 'fly'; d.textContent = s.textContent; cont.appendChild(d); return { d, x: rand(0, W), y: rand(0, H), vx: rand(-500, 500), vy: rand(-500, 500), rot: rand(0, 360), vr: rand(-400, 400), ph: Math.random() * 6 }; });
  let t = 0, phase = 'chaos';
  const step = (dt) => { if (phase !== 'chaos') return; t += dt;
    L.forEach(l => { l.vx += Math.sin(t * 3 + l.ph) * 900 * dt; l.vy += Math.cos(t * 2.4 + l.ph) * 900 * dt; l.vx += (W / 2 - l.x) * 0.6 * dt; l.vy += (H / 2 - l.y) * 0.6 * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.rot += l.vr * dt;
      if (l.x < 0 || l.x > W - 60) l.vx *= -1; if (l.y < 0 || l.y > H - 80) l.vy *= -1; l.d.style.transform = `translate(${l.x}px,${l.y}px) rotate(${l.rot}deg)`; });
    if (Math.random() < 0.15) { const l = pick(L); FX.sparkle(l.x + 30, l.y + 40, 2, ['#ff8cc6', '#b46bff', '#fff']); }
  };
  drawers.add(step);
  setTimeout(() => {
    phase = 'snap'; drawers.delete(step);
    const notes = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
    L.forEach((l, i) => { const r = slots[i].getBoundingClientRect();
      setTimeout(() => { l.d.animate([{ transform: `translate(${l.x}px,${l.y}px) rotate(${l.rot}deg) scale(1.4)` }, { transform: `translate(${r.left}px,${r.top}px) rotate(${Math.round(l.rot / 360) * 360}deg) scale(1)` }], { duration: 900, easing: 'cubic-bezier(.34,1.4,.64,1)', fill: 'forwards' }).onfinish = () => { chime(notes[i % notes.length], 1.6, 0.08); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 18, ['#ff8cc6', '#fff', '#ffd36b'], 160); }; }, i * 110);
    });
    const tEnd = L.length * 110 + 1000;
    setTimeout(() => { chord([523, 659, 784, 1047], 0.1, 0.08, 2.4); FX.heartBurst(innerWidth / 2, innerHeight / 2 - 40, 100); $('#alotText').classList.add('show'); }, tEnd);
    setTimeout(() => $('#doneBtn').classList.add('show'), tEnd + 1400);
  }, 3500);
}

/* ================= WHISPERS ================= */
const whisperEl = $('#whisper'), wText = $('#screenWhisperText'), wTyping = $('#nTyping'); let wIdx = 0;
function showWhisper() {
  if (state.secretOpen || state.eggOpen || state.whisperActive || document.hidden) return;
  const W = window.WHISPERS; const msg = W[wIdx++ % W.length];
  state.whisperActive = true; wText.textContent = msg; wText.classList.remove('on'); wTyping.classList.remove('off');
  whisperEl.classList.add('show'); chime(880, 0.8, 0.07);
  for (let i = 0; i < 5; i++) setTimeout(() => FX.firework(), 300 + i * 450);
  setTimeout(() => { wTyping.classList.add('off'); wText.classList.add('on'); chime(1046, 1.2, 0.07); }, 900);
  setTimeout(() => { whisperEl.classList.remove('show'); }, 900 + 2900);
  setTimeout(() => { state.whisperActive = false; }, 900 + 3400);
}

})();
