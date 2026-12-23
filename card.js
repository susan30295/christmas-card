const $ = s => document.querySelector(s);
const book = $('#card'), reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const phase = p => document.body.dataset.phase = p;

/* ---------- 文字 ---------- */
$('#to').textContent = CARD.to;
$('#from').textContent = CARD.from;
CARD.letter.forEach(t => { const p = document.createElement('p'); p.textContent = t; $('#body').append(p); });
const coverArt = '<svg viewBox="0 0 500 710"><use href="#art-back"/></svg>';

/* ---------- 雪 ---------- */
const cv = $('#snow'), cx = cv.getContext('2d');
let flakes = [], W, H;
function size() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
  flakes = Array.from({ length: Math.min(110, W / 7) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: .7 + Math.random() * 2.2, p: Math.random() * 6 }));
  if (reduced) drawSnow(0);
}
function drawSnow(t) {
  cx.clearRect(0, 0, W, H); cx.fillStyle = '#e9edf0bb'; cx.beginPath();
  for (const f of flakes) {
    f.y += f.r * .35; f.x += Math.sin(t / 1600 + f.p) * .3; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
    cx.moveTo(f.x + f.r, f.y); cx.arc(f.x, f.y, f.r, 0, 7);
  }
  cx.fill(); if (!reduced) requestAnimationFrame(drawSnow);
}
addEventListener('resize', size); size(); if (!reduced) requestAnimationFrame(drawSnow);

/* ---------- 音樂盒：平安夜（公有領域） ---------- */
let ac, out, muted = false, tune;
const N = { C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77 };
const A = 'G4 1.5 A4 .5 G4 1 E4 3 ', B = 'A4 2 A4 1 C5 1.5 B4 .5 A4 1 ';
const SONG = (A + A + 'D5 2 D5 1 B4 3 C5 2 C5 1 G4 3 ' + B + A + B + A + 'D5 2 D5 1 F5 1.5 D5 .5 B4 1 C5 3 E5 3 C5 1.5 G4 .5 E4 1 G4 1.5 F4 .5 D4 1 C4 6').trim().split(/\s+/);
function note(midi, at = 0, vol = .16) {
  if (!ac) return;
  const t = ac.currentTime + at, f = 440 * 2 ** ((midi - 69) / 12);
  [[1, 1], [3.01, .22]].forEach(([m, v]) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + 1.9);
    o.connect(g).connect(out); o.start(t); o.stop(t + 2);
  });
}
function play(i = 0) {
  clearTimeout(tune);
  note(N[SONG[i]] + 12, 0, .09);
  tune = setTimeout(play, SONG[i + 1] * 520, (i + 2) % SONG.length);
}
function sound() {
  if (ac) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : 1; out.connect(ac.destination);
}
$('#mute').onclick = e => {
  muted = !muted; if (out) out.gain.value = muted ? 0 : 1;
  e.target.textContent = muted ? '開啟聲音' : '關閉聲音'; e.target.setAttribute('aria-pressed', muted);
};
document.addEventListener('visibilitychange', () => ac && (document.hidden ? ac.suspend() : ac.resume()));

/* ---------- 玻璃卡牌：隨指標傾斜 ---------- */
let aimX = 0, aimY = 0, nowX = 0, nowY = 0, touched = -1e9;
const sheens = document.querySelectorAll('.glass i');
addEventListener('pointermove', e => { aimX = e.clientX / W * 2 - 1; aimY = e.clientY / H * 2 - 1; touched = performance.now(); });
function tilt(t) {
  if (t - touched > 2600) { aimX = Math.sin(t / 1700) * .55; aimY = Math.cos(t / 2300) * .4; }
  nowX += (aimX - nowX) * .07; nowY += (aimY - nowY) * .07;
  if (book.classList.contains('show')) {
    $('#tilt').style.transform = `rotateX(${(-nowY * 9).toFixed(2)}deg) rotateY(${(nowX * 15).toFixed(2)}deg)`;
    sheens.forEach((s, i) => s.style.transform = `translate(${(nowX * (i ? -34 : 26)).toFixed(1)}%,${(nowY * 9).toFixed(1)}%)`);
  }
  requestAnimationFrame(tilt);
}
if (!reduced) requestAnimationFrame(tilt);

/* ---------- 開場：碎片拼成卡背 ---------- */
// 五片剛好拼滿封面（座標為封面的百分比）
const SHARDS = [
  { p: [[0, 0], [55, 0], [48, 40], [0, 50]], icon: 'i-button' },
  { p: [[55, 0], [100, 0], [100, 45], [48, 40]], icon: 'doll' },
  { p: [[0, 50], [48, 40], [55, 68], [40, 100], [0, 100]], icon: 'i-machine' },
  { p: [[55, 68], [100, 45], [100, 100], [40, 100]], icon: 'i-window' },
  { p: [[48, 40], [100, 45], [55, 68]], icon: 'i-letter' }
];
let shards, skipping, wake;
const sleep = ms => skipping ? Promise.resolve() : new Promise(r => { const t = setTimeout(r, ms); wake = () => { clearTimeout(t); r(); }; });
const real = ms => new Promise(r => setTimeout(r, ms));
function makeShards() {
  $('#shards').innerHTML = `<svg id="slots" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${SHARDS.map(({ p }) => `<polygon points="${p.join(' ')}"/>`).join('')}</svg>`;
  shards = SHARDS.map(({ p, icon }, i) => {
    const mx = p.reduce((s, q) => s + q[0], 0) / p.length, my = p.reduce((s, q) => s + q[1], 0) / p.length;
    const el = document.createElement('div'); el.className = 'shard'; el.style.transformOrigin = `${mx}% ${my}%`;
    el.innerHTML = `<div class="cut" style="clip-path:polygon(${p.map(q => q.map(n => n + '%').join(' ')).join()})"><div class="face">${coverArt}</div><div class="mem"><svg style="left:${mx}%;top:${my}%"><use href="#${icon}"/></svg></div></div>`;
    const a = i / 5 * Math.PI * 2 - 2.2;
    el.rest = `translate(${Math.cos(a) * 33}vw,${Math.sin(a) * 27}svh) rotate(${i * 47 - 80}deg) scale(.55)`;
    el.focus = `translate(${50 - mx}%,${42 - my}%) rotate(${i % 2 ? 5 : -5}deg) scale(1.75)`;
    el.mx = mx; el.my = my; el.hole = $('#slots').children[i]; draggable(el);
    el.style.transform = el.rest; $('#shards').append(el); return el;
  });
}
/* 拼圖：碎片散在書框四周，拖到正確位置附近會吸附 */
let solved;
function put(el, x, y, scale = 1) { el.x = x; el.y = y; el.style.transform = `translate(${x}px,${y}px) scale(${scale})`; }
function scatter() {
  const box = $('#shards'), w = box.offsetWidth, h = box.offsetHeight, tall = W < w * 2.1;
  const up = -(h / 2 + (H * .45 - h / 2) / 2), down = h / 2 + (H * .35 - h / 2) / 2;
  const far = Math.min(w * 1.25, W / 2 - w * .28), near = Math.min(w * .95, far);
  // 刻意和正確位置錯開
  const spots = tall ? [[W * .3, down], [-W * .25, up], [W * .22, up], [-W * .31, down], [0, down]]
    : [[near, h * .27], [-near, h * .36], [near, -h * .27], [-near, -h * .36], [-far, 0]];
  shards.forEach((el, i) => {
    if (el.classList.contains('joined')) return;
    put(el, spots[i][0] - (el.mx - 50) / 100 * w, spots[i][1] - (el.my - 50) / 100 * h, tall ? .65 : .8);
  });
}
function snap(el) {
  if (el.classList.contains('joined')) return;
  el.classList.remove('drag'); el.classList.add('joined'); el.hole.classList.remove('hint'); el.removeAttribute('tabindex');
  put(el, 0, 0); el.style.zIndex = '';
  const n = shards.filter(s => s.classList.contains('joined')).length;
  note([72, 76, 79, 84, 88][n - 1], 0, .13); note([72, 76, 79, 84, 88][n - 1] + 7, .09, .08);
  $('#line').textContent = n < 5 ? `找回 ${n}／5 片回憶` : '回憶，完整了。';
  if (n === 5) solved?.();
}
function draggable(el) {
  let id = null, sx, sy, ox, oy;
  const active = () => document.body.dataset.phase === 'puzzle' && !el.classList.contains('joined');
  el.addEventListener('pointerdown', e => {
    if (!active() || id !== null || e.button) return;
    e.preventDefault(); id = e.pointerId; el.setPointerCapture(id);
    sx = e.clientX; sy = e.clientY; ox = el.x; oy = el.y;
    shards.forEach(s => s.style.zIndex = s === el ? 9 : ''); el.classList.add('drag'); el.hole.classList.add('hint'); put(el, ox, oy);
  });
  el.addEventListener('pointermove', e => { if (e.pointerId === id && active()) put(el, ox + e.clientX - sx, oy + e.clientY - sy); });
  const drop = e => {
    if (e.pointerId !== id) return; id = null;
    el.classList.remove('drag'); el.hole.classList.remove('hint'); if (!active()) return;
    const box = $('#shards'), w = box.offsetWidth, h = box.offsetHeight;
    if (Math.hypot(el.x, el.y) < Math.max(38, w * .17)) return snap(el);
    // 不讓碎片掉出畫面
    const cx0 = (el.mx - 50) / 100 * w, cy0 = (el.my - 50) / 100 * h, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    put(el, clamp(el.x + cx0, 40 - W / 2, W / 2 - 40) - cx0, clamp(el.y + cy0, 40 - H * .45, H * .55 - 70) - cy0);
  };
  el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  el.addEventListener('keydown', e => { if (active() && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); snap(el); } });
}
addEventListener('resize', () => { if (document.body.dataset.phase === 'puzzle') scatter(); });
async function say(t) { const l = $('#line'); l.classList.add('swap'); await sleep(300); l.textContent = t; l.classList.remove('swap'); }

async function start() {
  sound(); ac?.resume(); clearTimeout(tune);
  skipping = false; hits = 0; misses = 0;
  book.className = ''; makeShards(); phase('memory'); $('#line').textContent = '';
  $('#shards').style.visibility = ''; $('#skip').textContent = '略過動畫';
  await sleep(500);
  for (let i = 0; i < 5; i++) {
    const s = shards[i]; s.style.opacity = 1; s.style.zIndex = 5; s.style.transform = s.focus;
    [72, 76, 79, 81, 84].slice(0, i + 1).forEach((n, k) => !skipping && note(n, k * .13, .07));
    await say(CARD.memories[i] || ''); await sleep(2500);
    s.style.zIndex = ''; s.style.transform = s.rest;
  }
  skipping = false; phase('puzzle'); $('#skip').textContent = '自動拼好';
  shards.forEach((s, i) => { s.style.opacity = 1; s.tabIndex = 0; s.setAttribute('role', 'button'); s.setAttribute('aria-label', `第 ${i + 1} 片回憶碎片，按 Enter 放回原位`); });
  const done = new Promise(r => solved = r);
  scatter(); $('#line').classList.remove('swap'); $('#line').textContent = '把碎片拖回卡片，拼回這段回憶';
  await done;
  await real(reduced ? 300 : 1900);
  [72, 76, 79, 84, 88].forEach((n, k) => note(n, k * .07, .09));
  book.classList.add('show'); $('#shards').style.visibility = 'hidden'; phase('open');
  await real(700);
  play(); book.classList.add('open'); await real(reduced ? 50 : 1700);
  book.classList.add('up'); await real(reduced ? 50 : 1900);
  phase('decode'); $('#status').textContent = '破譯進度 0／3'; newZone(); last = 0; requestAnimationFrame(spin);
  $('#dial').focus({ preventScroll: true });
}
$('#begin').onclick = start; $('#replay').onclick = start;
$('#skip').onclick = () => {
  if (document.body.dataset.phase === 'puzzle') return shards.forEach((s, i) => setTimeout(snap, i * 180, s));
  skipping = true; wake?.();
};

/* ---------- 破譯校準 ---------- */
let hits = 0, misses = 0, angle = 0, zone = 0, width = 60, last = 0, busy = false;
const pt = a => { const r = (a - 90) * Math.PI / 180; return `${60 + 50 * Math.cos(r)} ${60 + 50 * Math.sin(r)}`; };
function newZone() {
  width = Math.min(130, 62 + misses * 16); zone = (angle + 130 + Math.random() * 120) % 360;
  $('#zone').setAttribute('d', `M${pt(zone)}A50 50 0 0 1 ${pt(zone + width)}`); busy = false;
}
function spin(t) {
  if (document.body.dataset.phase !== 'decode') return;
  if (last && !busy) angle = (angle + Math.min(t - last, 50) * .15) % 360;
  last = t; $('#needle').setAttribute('transform', `rotate(${angle} 60 60)`); $('#needle').style.transformOrigin = '0 0';
  requestAnimationFrame(spin);
}
async function hit() {
  if (busy || document.body.dataset.phase !== 'decode') return;
  busy = true;
  const d = (angle - zone + 360) % 360;
  // 前後各多給 5 度，手機點擊較不會誤判
  if (d <= width + 5 || d >= 355) {
    hits++; book.classList.add('l' + hits); [76, 79, 84].forEach((n, k) => note(n + hits, k * .08, .12));
    $('#status').textContent = hits < 3 ? `完美校準！${hits}／3` : '破譯完成！';
    if (hits === 3) { await real(2300); phase('done'); $('#letter').showModal(); return; }
  } else {
    misses++; note(40, 0, .2); note(41, .03, .2); $('#status').textContent = '炸機了！再試一次';
    book.classList.add('oops'); setTimeout(() => book.classList.remove('oops'), 450);
  }
  await real(650); newZone();
}
$('#dial').addEventListener('pointerdown', e => { e.preventDefault(); hit(); });
$('#dial').addEventListener('click', e => { if (e.detail === 0) hit(); }); // 鍵盤操作
$('#close').onclick = () => $('#letter').close();
$('#reread').onclick = () => $('#letter').showModal();
