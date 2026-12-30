// てつたびナイト：夢の大事業の絵と、完成の場面。絵と音の合図だけ（旅の計算には関わらない）。
// AOYUME.art(g, key, x, y, z, t, prog) … (x, y)＝足もとのまん中。高さはおよそ120。prog＝できあがり（0〜1）。1より小さい時は、下からできていき、足場とクレーンが出る
// AOYUME.start({ key, name, owner, char, col, others:[キャラ…], fast, calm, sfx }) → 毎こま step(dt, g, W, H, t) → stop()
window.AOYUME = (() => {
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, ss = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, frac = x => x - Math.floor(x), rnd = k => frac(Math.sin(k * 91.7 + 4.3) * 43758.5453), DR = () => window.TDRAW;
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); }, oval = (g, x, y, a, b) => { g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, TAU); g.fill(); }, poly = (g, ...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const box = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); };
const lin = (g, y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; }, apple = (g, x, y, r, c = '#ff5a6e') => { g.fillStyle = c; circ(g, x - r * 0.4, y, r * 0.8); circ(g, x + r * 0.4, y, r * 0.8); g.strokeStyle = '#6a4320'; g.lineWidth = r * 0.22; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - r * 0.5); g.lineTo(x + r * 0.15, y - r * 1.2); g.stroke(); g.fillStyle = '#7bd45a'; g.beginPath(); g.ellipse(x + r * 0.6, y - r * 1.05, r * 0.45, r * 0.22, -0.4, 0, TAU); g.fill(); };
const fish = (g, x, y, z, c, d) => { g.save(); g.translate(x, y); g.scale(z * d, z); g.fillStyle = c; oval(g, 0, 0, 7, 4); poly(g, -5, 0, -12, -4, -12, 4); g.fillStyle = '#fff'; circ(g, 4, -1, 1.2); g.restore(); };
const PIC = {
  loop(g, t) {                                         // リニアの環状線：空中の輪を、列車がまわる
    const ring = (a0, a1) => { for (const [w, c] of [[11, '#33407c'], [7, '#dfe8ff'], [2.4, '#6fd8ff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(0, -62, 54, 20, 0, a0, a1); g.stroke(); } };
    const cars = back => { for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const a = t * 1.1 + k * Math.PI - i * 0.17; if ((Math.sin(a) < 0) !== back) continue; g.fillStyle = i ? '#fff' : ['#ff6b8b', '#4aa8ff'][k]; g.save(); g.translate(Math.cos(a) * 54, -67 + Math.sin(a) * 20); g.scale(back ? 0.75 : 1, back ? 0.75 : 1); box(g, -6, -5, 12, 9, 3); g.fillStyle = '#2a3a78'; g.fillRect(-4, -3, 8, 3); g.restore(); } };
    ring(Math.PI, TAU); cars(true); g.fillStyle = lin(g, -100, 0, '#f4f7ff', '#a9b6e6'); poly(g, -17, 0, -11, -92, 11, -92, 17, 0); g.fillStyle = '#6fd8ff'; for (let i = 0; i < 6; i++) g.fillRect(-7, -84 + i * 13, 14, 5); g.fillStyle = '#ff6b8b'; g.beginPath(); g.arc(0, -92, 15, Math.PI, TAU); g.fill(); apple(g, 0, -112, 6);
    g.fillStyle = '#7f8cc4'; g.fillRect(-44, -48, 5, 48); g.fillRect(39, -48, 5, 48); ring(0, Math.PI); cars(false); g.fillStyle = '#5a68a8'; box(g, -30, -12, 60, 12, 4); g.fillStyle = '#ffe27a'; for (let i = 0; i < 5; i++) g.fillRect(-24 + i * 11, -9, 6, 6);
  },
  park(g, t) {                                         // 海の上の遊園地：観覧車とテント
    g.fillStyle = '#3aa6e8'; oval(g, 0, 0, 62, 13); g.fillStyle = 'rgba(255,255,255,.5)'; oval(g, 0, -2, 56, 9); g.fillStyle = '#f0d49a'; oval(g, 0, -5, 52, 8); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(-10, -5); g.lineTo(14, -62); g.lineTo(38, -5); g.stroke();
    g.save(); g.translate(14, -66); g.strokeStyle = '#ffe27a'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 38, 0, TAU); g.stroke(); g.lineWidth = 1.4; for (let i = 0; i < 8; i++) { const a = t * 0.35 + i * TAU / 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 38, Math.sin(a) * 38); g.stroke(); } for (let i = 0; i < 8; i++) { const a = t * 0.35 + i * TAU / 8; apple(g, Math.cos(a) * 38, Math.sin(a) * 38 + 4, 5.5, ['#ff5a6e', '#7bd45a', '#ffb52e', '#6fb8ff'][i % 4]); } g.fillStyle = '#ff6b8b'; circ(g, 0, 0, 6); g.restore();
    for (const [x, c, h] of [[-36, '#ff6b8b', 34], [-14, '#4aa8ff', 26]]) { g.fillStyle = '#fff8ea'; g.fillRect(x - 11, -5 - h * 0.45, 22, h * 0.45); g.fillStyle = c; poly(g, x - 15, -5 - h * 0.45, x, -5 - h, x + 15, -5 - h * 0.45); g.fillStyle = '#ffe27a'; poly(g, x, -5 - h, x, -13 - h, x + 8, -9 - h); }
  },
  lab(g, t) {                                          // 大王ごきげん研究所：王冠の屋根と、窓からのぞく影
    g.fillStyle = lin(g, -60, 0, '#e9e2ff', '#a493e0'); box(g, -50, -44, 100, 44, 6); g.fillStyle = lin(g, -96, -44, '#c9b8ff', '#7a5fd0'); g.beginPath(); g.arc(0, -44, 38, Math.PI, TAU); g.fill(); g.fillStyle = '#ffd65a'; poly(g, -20, -78, -22, -102, -10, -90, 0, -108, 10, -90, 22, -102, 20, -78); g.fillStyle = '#ff6b8b'; circ(g, 0, -86, 3.4);
    g.fillStyle = '#2a1c50'; circ(g, 0, -54, 16); const b = Math.sin(t * 1.7) > 0.96 ? 0.15 : 1; g.fillStyle = '#ffe27a'; oval(g, -6 + Math.sin(t) * 2, -56, 3.2, 4 * b); oval(g, 6 + Math.sin(t) * 2, -56, 3.2, 4 * b); g.strokeStyle = '#ffb3c8'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.arc(Math.sin(t) * 2, -51, 5, 0.3, Math.PI - 0.3); g.stroke();
    g.fillStyle = '#fff'; for (const x of [-38, 26]) box(g, x, -32, 12, 14, 3); g.fillStyle = '#6a55b8'; box(g, -8, -24, 16, 24, 4); for (let i = 0; i < 3; i++) { const u = frac(t * 0.35 + i / 3); g.fillStyle = `rgba(255,150,200,${0.8 * (1 - u)})`; const x = 34 + Math.sin(t * 2 + i) * 4, y = -46 - u * 44, r = 4 + u * 3; circ(g, x - r * 0.45, y, r * 0.6); circ(g, x + r * 0.45, y, r * 0.6); poly(g, x - r, y + r * 0.2, x + r, y + r * 0.2, x, y + r * 1.3); }
  },
  sky(g, t) {                                          // 天空の水族館：雲の上の、大きなガラスの水そう
    const y = Math.sin(t * 1.2) * 2; g.save(); g.translate(0, y); g.fillStyle = lin(g, -116, -30, '#9beaff', '#2a86d8'); circ(g, 0, -70, 43); g.save(); g.beginPath(); g.arc(0, -70, 42, 0, TAU); g.clip(); for (let i = 0; i < 7; i++) { const d = i % 2 ? 1 : -1, u = frac(t * (0.07 + rnd(i) * 0.05) + rnd(i + 3)); fish(g, d * mix(-54, 54, u), -100 + i * 10 + Math.sin(t * 2 + i) * 2, 0.8 + rnd(i + 9) * 0.5, ['#ffb52e', '#ff6b8b', '#ffe27a', '#b8f27a'][i % 4], d); }
    g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 8; i++) circ(g, -26 + rnd(i) * 52, -34 - frac(t * 0.25 + rnd(i + 5)) * 74, 1.8); g.fillStyle = '#ff8fb1'; for (let i = 0; i < 5; i++) { g.fillRect(-28 + i * 12, -42 - (i % 2) * 6, 4, 16); circ(g, -26 + i * 12, -42 - (i % 2) * 6, 4); } g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(0, -70, 43, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-17, -90, 8, 15, 0.6, 0, TAU); g.fill(); g.fillStyle = '#fff'; for (const [x, yy, r] of [[-40, -18, 16], [-18, -24, 20], [10, -24, 21], [36, -18, 17], [0, -13, 22]]) circ(g, x, yy, r); g.fillStyle = '#dfe9ff'; oval(g, 0, -6, 50, 7); g.restore();
  },
  city(g, t) {                                         // 海底都市：海の中のドームと、光る町
    g.fillStyle = lin(g, -100, 0, '#1b5fae', '#0c2f6e'); g.beginPath(); g.arc(0, -34, 60, 0, TAU); g.fill(); g.save(); g.beginPath(); g.arc(0, -34, 60, 0, TAU); g.clip(); g.fillStyle = '#d9b777'; oval(g, 0, 16, 76, 24); g.fillStyle = 'rgba(160,240,255,.35)'; g.beginPath(); g.arc(0, -4, 44, Math.PI, TAU); g.fill();
    for (const [x, w, h, c] of [[-32, 12, 20, '#ff9db4'], [-18, 13, 32, '#b7a4ff'], [-3, 14, 40, '#8ff0ff'], [13, 12, 28, '#ffe27a'], [26, 10, 18, '#b8f27a']]) { g.fillStyle = c; box(g, x, -4 - h, w, h, 3); g.fillStyle = 'rgba(20,30,80,.6)'; for (let i = 0; i < Math.floor(h / 8); i++) g.fillRect(x + 3, -h + i * 8, w - 6, 3); }
    g.strokeStyle = '#dff8ff'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, -4, 44, Math.PI, TAU); g.stroke(); g.fillStyle = '#eafaff'; g.fillRect(-46, -5, 92, 4); fish(g, mix(-70, 70, frac(t * 0.09)), -66, 1.3, '#ffb52e', 1); fish(g, mix(70, -70, frac(t * 0.07 + 0.4)), -80, 1, '#ff6b8b', -1); g.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 9; i++) circ(g, -46 + rnd(i) * 92, 10 - frac(t * 0.2 + rnd(i + 4)) * 100, 1.5 + rnd(i) * 1.5); g.restore();
    g.strokeStyle = 'rgba(200,240,255,.8)'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, -34, 60, 0, TAU); g.stroke();
  },
  lift(g, t) {                                         // 宇宙エレベーター：空の上の駅まで、かごがのぼる
    g.fillStyle = lin(g, -24, 0, '#e8edff', '#8b98d0'); poly(g, -34, 0, -16, -24, 16, -24, 34, 0); g.fillStyle = '#ffe27a'; for (let i = 0; i < 4; i++) g.fillRect(-19 + i * 11, -14, 6, 6); g.strokeStyle = '#c7d4ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(-5, -24); g.lineTo(-5, -104); g.moveTo(5, -24); g.lineTo(5, -104); g.stroke(); g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 10; i++) { g.moveTo(-5, -26 - i * 8); g.lineTo(5, -34 - i * 8); } g.stroke();
    const u = 0.5 - 0.5 * Math.cos(t * 0.8); g.fillStyle = '#ff6b8b'; box(g, -9, mix(-40, -100, u), 18, 14, 4); g.fillStyle = '#fff'; g.fillRect(-6, mix(-36, -96, u), 12, 5); g.fillStyle = '#5a68c8'; oval(g, 0, -108, 34, 8); g.fillStyle = '#dfe6ff'; oval(g, 0, -111, 34, 7); g.fillStyle = '#8ff0ff'; g.beginPath(); g.arc(0, -112, 16, Math.PI, TAU); g.fill(); g.fillStyle = '#ffe27a'; for (let i = 0; i < 6; i++) if (Math.sin(t * 4 + i) > -0.2) circ(g, -26 + i * 10.4, -108, 1.9);
  },
  moon(g, t) {                                         // 月のりんご駅
    g.fillStyle = 'rgba(255,240,170,.25)'; circ(g, 0, -58, 62); g.fillStyle = lin(g, -112, 0, '#fff6c8', '#e8c860'); circ(g, 0, -58, 52); g.fillStyle = 'rgba(190,150,50,.35)'; for (const [x, y, r] of [[-26, -84, 9], [22, -92, 6], [32, -56, 8], [-34, -48, 6], [-6, -20, 8]]) circ(g, x, y, r);
    g.fillStyle = '#ff5a6e'; circ(g, -10, -58, 20); circ(g, 10, -58, 20); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-16, -67, 4, 8, 0.5, 0, TAU); g.fill(); g.strokeStyle = '#6a4320'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -74); g.lineTo(3, -88); g.stroke(); g.fillStyle = '#7bd45a'; g.beginPath(); g.ellipse(13, -86, 10, 5, -0.4, 0, TAU); g.fill(); g.fillStyle = '#fff'; box(g, -9, -52, 18, 14, 4); g.fillStyle = '#4a5ac0'; box(g, -5, -49, 10, 11, 3);
    const a = t * 0.9; g.save(); g.translate(Math.cos(a) * 58, -58 + Math.sin(a) * 22); g.fillStyle = '#fff'; box(g, -10, -5, 20, 10, 5); g.fillStyle = '#4aa8ff'; g.fillRect(-5, -3, 10, 4); g.restore();
  },
};
function art(g, key, x, y, z, t, prog = 1) {
  const f = PIC[key]; if (!f) return; g.save(); g.translate(x, y); g.scale(z, z); if (prog >= 1) { f(g, t); g.restore(); return; }
  g.save(); g.globalAlpha *= 0.2; f(g, 0); g.restore(); const h = 122 * clamp(prog, 0, 1); g.save(); g.beginPath(); g.rect(-70, -h, 140, h + 30); g.clip(); f(g, t); g.restore();   // できた所まで、下から見える。のこりは うすい完成図
  g.strokeStyle = '#ffb52e'; g.lineWidth = 3; g.beginPath(); g.moveTo(-60, 4); g.lineTo(-60, -112); g.lineTo(20, -112); g.moveTo(-60, -100); g.lineTo(-46, -112); g.stroke(); const cx = -14 + Math.sin(t * 0.8) * 22, cy = -Math.max(h, 18) - 4 + Math.sin(t * 1.3) * 3; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, -112); g.lineTo(cx, Math.min(cy, -40) - 6); g.stroke(); g.fillStyle = '#ff8f3a'; g.fillRect(cx - 6, Math.min(cy, -40) - 6, 12, 8);
  g.fillStyle = '#ffe27a'; g.fillRect(-52, -5, 104, 5); g.fillStyle = '#333'; for (let i = 0; i < 9; i++) poly(g, -50 + i * 12, 0, -45 + i * 12, -5, -41 + i * 12, -5, -46 + i * 12, 0); g.restore();
}
// ---------- 完成の場面 ----------
const LEN = 6.2; let o = null, T = 0, did = {}, bits = [];
const once = k => did[k] ? false : (did[k] = true), sfx = (k, ...a) => { const f = o && o.sfx && o.sfx[k]; if (f) f(...a); };
function start(q) { o = q; T = 0; did = {}; bits = Array.from({ length: q.calm ? 0 : 90 }, (_, i) => [rnd(i), rnd(i + 50), rnd(i + 99), ['#ff6b8b', '#ffe27a', '#8ff0ff', '#b8f27a', '#c79aff'][i % 5]]); }
function stop() { o = null; }
function step(dt, g, W, H, t) {
  if (!o) return; dt = Math.min(dt, 0.05); T += dt * (o.fast ? 2 : 1); if (T >= LEN) return;
  const D = DR(), wide = W > H, k = clamp(Math.min(W / 390, H / 620), 0.55, 2.2), al = clamp(T * 5, 0, 1) * clamp((LEN - T) * 4, 0, 1), up = ss((T - 0.5) / 2.1), fin = T > 2.7, gy = H * (wide ? 0.88 : 0.72), z = (wide ? H * 0.0058 : Math.min(W * 0.0062, H * 0.0036)), x = wide ? W * 0.6 : W / 2;
  if (once('a')) sfx('roll'); if (T > 1 && once('b')) sfx('up'); if (fin && once('c')) { sfx('fan'); sfx('bang', 0.5, 0); }
  g.save(); g.globalAlpha = al; const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, fin ? '#17205c' : '#0c1238'); q.addColorStop(0.6, fin ? '#5a4aa8' : '#28306a'); q.addColorStop(1, fin ? '#ff9a7a' : '#46508a'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { g.globalAlpha = al * (0.3 + 0.5 * Math.abs(Math.sin(t * 1.5 + i))); circ(g, rnd(i) * W, rnd(i + 40) * gy * 0.75, 1.3 * k); } g.globalAlpha = al;
  if (fin) { g.save(); g.translate(x, gy - 60 * z); for (let i = 0; i < 14; i++) { g.rotate(TAU / 14); g.fillStyle = `rgba(255,240,170,${o.calm ? 0.08 : 0.1 + 0.05 * Math.sin(t * 2 + i)})`; poly(g, 0, 0, -26 * k, -Math.max(W, H), 26 * k, -Math.max(W, H)); } g.restore(); D.glow(g, '#fff0b0', x, gy - 60 * z, 110 * z, 0.5); }
  g.fillStyle = '#1c2450'; g.beginPath(); g.moveTo(-10, H + 10); g.lineTo(-10, gy + 4 * k); for (let i = 0; i <= 14; i++) g.lineTo(W * i / 14, gy + (i % 2 ? -5 : 4) * k); g.lineTo(W + 10, H + 10); g.fill(); g.fillStyle = '#2d3a78'; g.fillRect(0, gy + 6 * k, W, H);
  if (!fin && !o.calm) for (let i = 0; i < 12; i++) { const u = frac(t * 1.2 + rnd(i)); g.fillStyle = `rgba(220,215,240,${0.4 * (1 - u)})`; circ(g, x + (rnd(i + 7) - 0.5) * 150 * z, gy - u * 26 * k, (6 + u * 20) * k); }
  const hop = fin ? 1 + 0.06 * Math.exp(-(T - 2.7) * 4) * Math.sin((T - 2.7) * 18) : 1; art(g, o.key, x, gy, z * hop, t, fin ? 1 : up * 0.98);
  if (fin) {
    if (!o.calm) for (const [a, b, c, col] of bits) { const u = (T - 2.7) * (0.35 + b * 0.3), yy = -20 + u * H * 1.1; if (yy > H) continue; g.save(); g.translate(a * W + Math.sin(t * 2 + c * 9) * 14 * k, yy); g.rotate(t * 4 * (c - 0.5) + c * 6); g.fillStyle = col; g.fillRect(-4 * k, -2.5 * k, 8 * k, 5 * k); g.restore(); }
    const s = 0.62 * k * (wide ? 0.95 : 1); if (o.char != null) HAI.who(g, o.char, wide ? W * 0.2 : W / 2, H - (wide ? 10 : 34) * k, s * 1.5, 'cheer', T, t, 'joy'); if (!wide) (o.others || []).slice(0, 3).forEach((w, i) => HAI.who(g, w, W * [0.14, 0.31, 0.86][i] , H - 26 * k, s * 0.85, 'dance', T, t + i, 'joy'));
  }
  const tx = wide ? W * 0.24 : W / 2, mw = wide ? W * 0.44 : W * 0.92, big = (s, y, size, col) => { g.save(); g.font = `800 ${size}px ${D.FONT}`; const m = Math.min(1, mw / (g.measureText(s).width + size * 0.3)); g.translate(tx, y); g.scale(m, m); D.outlined(g, s, 0, 0, size, col, 'rgba(10,14,40,.92)'); g.restore(); };
  big(fin ? '夢の大事業 完成！' : 'いよいよ 完成のとき…', H * (wide ? 0.14 : 0.085), 27 * k, '#ffe27a'); big(o.name, H * (wide ? 0.27 : 0.145), 32 * k, '#fff'); if (fin && o.owner) big(`持ち主は ${o.owner}さん！`, H * (wide ? 0.4 : 0.2), 23 * k, o.col || '#8ff0ff');
  g.restore(); g.globalAlpha = 1;
}
// 地図の上：それぞれの場所に、できた建物（工事中は とちゅうまで）を置く。持ち主の色の旗が立つ。OFF＝その駅からのずれ
const OFF = { loop: [118, 178], park: [150, 196], lab: [-84, -150], sky: [124, 66], city: [104, 122], lift: [84, 60], moon: [118, 152] };   // どれも、線路や駅にかさならない海の上
function marks(g, S, t, vis) {
  if (!S || !S.big) return; const E = window.TETSU, M = window.TMAP, D = DR();
  for (const b of S.big) { const B = E.BIG[b.k], n = M.nodes[B.st], f = OFF[B.key], x = n.x + f[0], y = n.y + f[1]; if (!vis({ x, y })) continue; art(g, B.key, x, y, 0.72, t, b.own >= 0 ? 1 : E.bigSum(b) / b.cost); if (b.own >= 0) { g.fillStyle = '#fff'; g.fillRect(x + 38, y - 40, 3, 42); g.fillStyle = D.COL[b.own]; poly(g, x + 41, y - 40, x + 62, y - 32, x + 41, y - 24); } }
}
return { LEN, OFF, art, start, stop, step, marks, get on() { return !!o; }, get T() { return T; } };
})();
