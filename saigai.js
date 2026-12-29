// てつたびナイト：自然災害の場面（台風・大雨・かみなり・たつまき・ひでり・大雪）。日本地図の上で、その地域に天気がやってくる。
// 絵と音の合図だけ（旅の計算には関わらない）。
// AOSAIGAI.start({ kind, title, at:[地域…], hits:[駅の番号…], who:[キャラ…], fast, calm, sfx }) → 毎こま step(dt, f, W, H, t) → stop()
window.AOSAIGAI = (() => {
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, ss = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, frac = x => x - Math.floor(x), rnd = k => frac(Math.sin(k * 127.1 + 11.7) * 43758.5453);
const LENS = { typhoon: 5.4, rain: 4.6, thunder: 4.6, tornado: 4.8, heat: 4.6, snow: 4.8 }, DR = () => window.TDRAW, M = () => window.TMAP;
const SKY = { typhoon: ['#1b2748', '#33507c'], rain: ['#1c2c4a', '#35567c'], thunder: ['#15142f', '#2c2a58'], tornado: ['#2d3142', '#59607a'], heat: ['#c2571d', '#f0a03a'], snow: ['#4b6488', '#a4bdd8'] };
const LAND = { typhoon: '#3f7558', rain: '#3b7259', thunder: '#34584f', tornado: '#5e7a55', heat: '#b9a04a', snow: '#dfeaf4' };
let o = null, T = 0, LEN = 4, did = {}, flash = 0, shake = 0, view = null;
const once = k => did[k] ? false : (did[k] = true), sfx = (k, a) => { const f = o && o.sfx && o.sfx[k]; if (f) f(a); };
function start(q) { stop(); o = q; T = 0; LEN = LENS[q.kind] || 4; did = {}; flash = 0; shake = 0; view = null; }
function stop() { o = null; }
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); }, oval = (g, x, y, a, b) => { g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, TAU); g.fill(); };
function look(W, H) {                                  // その地域が、画面のまん中に入るように
  const l = M().stations.filter(s => o.at.includes(s.area)), xs = l.map(s => s.x), ys = l.map(s => s.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { W, H, l, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: clamp(Math.min(W * 0.72 / (x1 - x0 + 60), H * 0.5 / (y1 - y0 + 60)), 0.16, 1.5) };
}
function cloud(g, x, y, r, c) { g.fillStyle = c; circ(g, x, y, r); circ(g, x - r * 0.9, y + r * 0.25, r * 0.7); circ(g, x + r * 0.9, y + r * 0.2, r * 0.75); circ(g, x + r * 0.35, y - r * 0.4, r * 0.72); oval(g, x, y + r * 0.45, r * 1.6, r * 0.5); }
function clouds(g, W, k, c, t, n = 9) { for (let i = 0; i < n; i++) cloud(g, frac(i / n + t * 0.012 + rnd(i) * 0.05) * (W + 160 * k) - 80 * k, (10 + rnd(i + 5) * 46) * k, (34 + rnd(i + 9) * 22) * k, c); }
function drops(g, W, H, t, n, slope, v, len, col, w) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < n; i++) { const u = frac(rnd(i) + t * v * (0.8 + rnd(i + 3) * 0.4)), x = rnd(i + 7) * (W + Math.abs(slope) * H) - (slope > 0 ? slope * H : 0) + u * H * slope, y = u * (H + len) - len; g.moveTo(x, y); g.lineTo(x + len * slope, y + len); } g.stroke(); }
const FX = {
  typhoon(c) {
    const { g, W, H, k, t } = c, u = ss((T - 0.2) / (LEN - 0.9)), x = mix(-W * 0.25, W * 1.05, u), y = mix(H * 0.98, H * 0.06, Math.pow(u, 0.9)), r = Math.min(W, H) * 0.44; if (once('w')) sfx('wind'); if (T > 2.2 && once('w2')) sfx('wind');
    shake = Math.max(shake, 3.4 * clamp(1 - Math.hypot(x - W / 2, y - H / 2) / (r * 1.6), 0, 1)); drops(g, W, H, t, 90, -0.9, 1.5, 26 * k, 'rgba(200,225,255,.42)', 1.6 * k);
    g.save(); g.translate(x, y); g.rotate(-t * 2.4); const q = g.createRadialGradient(0, 0, r * 0.06, 0, 0, r); q.addColorStop(0, 'rgba(255,255,255,.0)'); q.addColorStop(0.14, 'rgba(255,255,255,.86)'); q.addColorStop(0.55, 'rgba(226,236,255,.42)'); q.addColorStop(1, 'rgba(226,236,255,0)'); g.fillStyle = q; circ(g, 0, 0, r);
    g.lineCap = 'round'; for (let a = 0; a < 5; a++) for (const [w, col] of [[0.105, 'rgba(255,255,255,.75)'], [0.045, 'rgba(150,180,225,.55)']]) { g.strokeStyle = col; g.lineWidth = r * w; g.beginPath(); for (let i = 0; i <= 22; i++) { const s = i / 22, an = a * TAU / 5 + s * 2.7, d = r * (0.16 + s * 0.84); g[i ? 'lineTo' : 'moveTo'](Math.cos(an) * d, Math.sin(an) * d); } g.stroke(); }
    g.fillStyle = 'rgba(28,48,92,.85)'; circ(g, 0, 0, r * 0.105); g.restore();
  },
  rain(c) {
    const { g, W, H, k, t } = c; if (once('r')) sfx('rain'); const u = ss(T / 1.2); g.fillStyle = `rgba(30,80,150,${0.3 * ss(T / 3)})`; g.fillRect(-20, -20, W + 40, H + 40);
    g.strokeStyle = 'rgba(190,225,255,.5)'; g.lineWidth = 1.6 * k; for (let i = 0; i < 26; i++) { const p = frac(t * 1.3 + rnd(i)), n = Math.floor(t * 1.3 + rnd(i)); g.globalAlpha = c.al * (1 - p) * 0.8; g.beginPath(); g.ellipse(rnd(i * 7 + n) * W, H * (0.3 + rnd(i * 3 + n) * 0.66), 20 * k * p, 7 * k * p, 0, 0, TAU); g.stroke(); } g.globalAlpha = c.al;
    drops(g, W, H, t, Math.round(150 * u), -0.12, 2, 34 * k, 'rgba(190,220,255,.55)', 1.8 * k); clouds(g, W, k, '#2b3752', t); clouds(g, W, k * 0.8, '#445474', t + 9, 8);
  },
  thunder(c) {
    const { g, W, H, k, t } = c, at = o.hits.length ? o.hits : view.l.map(s => s.id), P = [0.7, 1.35, 2.0, 2.35, 3.0]; if (once('r')) sfx('rain'); drops(g, W, H, t, 60, -0.12, 1.9, 28 * k, 'rgba(180,200,255,.4)', 1.5 * k);
    P.forEach((p, i) => { const a = T - p; if (a < 0 || a > 0.55) return; const s = M().nodes[at[Math.floor(rnd(i * 13 + at.length) * at.length)]], x = c.X(s), y = c.Y(s); if (once('b' + i)) { sfx('thunder', i); flash = o.calm ? 0.2 : 0.75; shake = 9; }
      g.save(); g.globalAlpha = c.al * (a < 0.08 || (a > 0.14 && a < 0.4) ? 1 : 0.35) * clamp((0.55 - a) * 6, 0, 1); g.lineJoin = 'round'; g.lineCap = 'round'; for (const [w, col] of [[13, 'rgba(150,140,255,.45)'], [6, '#ffe27a'], [2.4, '#fff']]) { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); const n = 7; for (let j = 0; j <= n; j++) { const v = j / n; g[j ? 'lineTo' : 'moveTo'](mix(x + (rnd(i) - 0.5) * 120 * k, x, v) + (j && j < n ? (rnd(i * 9 + j) - 0.5) * 60 * k : 0), mix(40 * k, y, v)); } g.stroke(); } g.fillStyle = 'rgba(255,240,170,.8)'; oval(g, x, y, 34 * k * (0.4 + a), 12 * k * (0.4 + a)); g.restore(); });
    clouds(g, W, k, '#1f1d3d', t); clouds(g, W, k * 0.8, '#36345e', t + 9, 8);
  },
  tornado(c) {
    const { g, W, H, k, t } = c, u = ss(T / (LEN - 0.3)), x = mix(W * 0.1, W * 0.86, u) + Math.sin(T * 2.4) * W * 0.07, y1 = H * 0.76, y0 = 46 * k; if (once('w')) sfx('wind'); if (T > 2 && once('w2')) sfx('wind'); shake = Math.max(shake, 2.4);
    const px = v => x + Math.sin(T * 3.2 + v * 3) * 26 * k * v * (1 - v * 0.4) - (1 - v) * 40 * k, rw = v => (13 + Math.pow(1 - v, 1.5) * 128) * k;
    g.fillStyle = 'rgba(70,64,60,.5)'; oval(g, px(1), y1, 60 * k, 15 * k); for (let i = 0; i < 42; i++) { const v = i / 41; g.fillStyle = `rgba(${188 - v * 50},${190 - v * 56},${205 - v * 60},.36)`; oval(g, px(v), mix(y0, y1, v), rw(v), rw(v) * 0.22 + 4 * k); }
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2.4 * k; g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const v = frac(i / 16 - t * 0.5), a = t * 9 + i * 2; g.beginPath(); g.ellipse(px(v), mix(y0, y1, v), rw(v), rw(v) * 0.24, 0, a, a + 1.5); g.stroke(); }
    ['#ffe27a', '#ff8fb1', '#9be15d', '#8fd3ff', '#d9a066'].forEach((col, i) => { for (let j = 0; j < 3; j++) { const v = frac(rnd(i * 3 + j) - t * 0.22), a = t * 6 + i * 1.3 + j * 2, d = rw(v) + 22 * k; g.save(); g.translate(px(v) + Math.cos(a) * d, mix(y0, y1, v) + Math.sin(a) * d * 0.25); g.rotate(a * 1.4); g.fillStyle = col; g.fillRect(-6 * k, -4 * k, 12 * k, 8 * k); g.restore(); } }); clouds(g, W, k, '#3a3f52', t); clouds(g, W, k * 0.8, '#5a6078', t + 9, 8);
  },
  heat(c) {
    const { g, W, H, k, t } = c, x = W * 0.78, y = H * (W > H ? 0.24 : 0.3), r = Math.min(W, H) * 0.13 * (1 + Math.sin(t * 3) * 0.03); if (once('h')) sfx('heat'); g.save(); g.translate(x, y); g.rotate(t * 0.35); for (let i = 0; i < 14; i++) { g.rotate(TAU / 14); g.fillStyle = i % 2 ? 'rgba(255,214,90,.9)' : 'rgba(255,150,50,.85)'; g.beginPath(); g.moveTo(-r * 0.2, -r * 1.12); g.lineTo(0, -r * (1.75 + 0.12 * Math.sin(t * 5 + i))); g.lineTo(r * 0.2, -r * 1.12); g.fill(); } g.restore();
    DR().glow(g, '#fff0a0', x, y, r * 3, 0.6); g.fillStyle = '#ffd23e'; circ(g, x, y, r); g.fillStyle = '#ff9a3e'; circ(g, x - r * 0.34, y - r * 0.04, r * 0.09); circ(g, x + r * 0.34, y - r * 0.04, r * 0.09); g.strokeStyle = '#ff9a3e'; g.lineWidth = r * 0.09; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + r * 0.62, r * 0.3, Math.PI + 0.5, -0.5); g.stroke();
    g.lineWidth = 3 * k; for (let i = 0; i < 9; i++) { const u = frac(t * 0.3 + rnd(i)), bx = W * (0.08 + i * 0.105), by = H * (0.92 - u * 0.5); g.strokeStyle = `rgba(255,244,200,${0.55 * Math.sin(u * Math.PI)})`; g.beginPath(); for (let j = 0; j <= 10; j++) g[j ? 'lineTo' : 'moveTo'](bx + Math.sin(j * 0.9 + t * 4) * 7 * k, by - j * 7 * k); g.stroke(); }
  },
  snow(c) {
    const { g, W, H, k, t } = c; if (once('w')) sfx('wind'); g.fillStyle = `rgba(240,248,255,${0.34 * ss(T / 3)})`; g.fillRect(-20, -20, W + 40, H + 40); g.fillStyle = '#fff'; for (let i = 0; i < 170; i++) { const v = 0.22 + rnd(i) * 0.4, u = frac(rnd(i + 3) + t * v), x = frac(rnd(i + 8) - t * 0.12 * (0.6 + rnd(i)) + Math.sin(t * 2 + i) * 0.012) * W, r = (1.4 + rnd(i + 5) * 4.2) * k; g.globalAlpha = c.al * (0.55 + rnd(i) * 0.45); circ(g, x, u * (H + 20) - 10, r); } g.globalAlpha = c.al;
    const h = H * 0.13 * ss(T / 3.2); g.beginPath(); g.moveTo(-30, H + 30); for (let i = 0; i <= 12; i++) g.lineTo(-30 + (W + 60) * i / 12, H - h * (0.8 + 0.3 * Math.sin(i * 1.7))); g.lineTo(W + 30, H + 30); g.fillStyle = '#f4faff'; g.fill();
  },
};
function step(dt, g, W, H, t) {
  if (!o) return; dt = Math.min(dt, 0.05); T += dt * (o.fast ? 2 : 1); if (T >= LEN) return; if (!view || view.W !== W || view.H !== H) view = look(W, H);
  const wide = W > H, k = clamp(Math.min(W / 390, H / 560), 0.6, 2.2), al = clamp(T * 5, 0, 1) * clamp((LEN - T) * 4, 0, 1), z = view.z * mix(0.86, 1, ss(T / LEN)), ox = W / 2, oy = H * (wide ? 0.54 : 0.5), c = { g, W, H, k, t, al, X: s => ox + (s.x - view.x) * z, Y: s => oy + (s.y - view.y) * z };
  shake *= Math.pow(0.02, dt); flash *= Math.pow(0.004, dt); const D = DR(), sh = o.calm ? 0 : shake;
  g.save(); g.globalAlpha = al; const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, SKY[o.kind][0]); q.addColorStop(1, SKY[o.kind][1]); g.fillStyle = q; g.fillRect(0, 0, W, H); g.translate(Math.sin(t * 71) * sh, Math.cos(t * 83) * sh * 0.7);
  g.save(); g.translate(ox, oy); g.scale(z, z); g.translate(-view.x, -view.y); const P = D.landPath(); g.lineJoin = 'round'; g.strokeStyle = 'rgba(210,235,255,.55)'; g.lineWidth = 7; g.stroke(P.land); g.fillStyle = LAND[o.kind]; g.fill(P.land); g.fillStyle = SKY[o.kind][1]; g.fill(P.lake); g.restore();
  for (const s of view.l) { const x = c.X(s), y = c.Y(s), hit = o.hits.includes(s.id); if (hit) { const u = frac(t * 0.9 + s.id * 0.13); g.strokeStyle = `rgba(255,90,90,${1 - u})`; g.lineWidth = 3 * k; g.beginPath(); g.arc(x, y, (6 + u * 20) * k, 0, TAU); g.stroke(); } g.fillStyle = hit ? '#ff5a5a' : 'rgba(255,255,255,.85)'; circ(g, x, y, (hit ? 6 : 3.6) * k); }
  FX[o.kind](c);
  const n = o.who.length, sz = 0.5 * k * (wide ? 0.85 : 1); o.who.forEach((w, i) => HAI.who(g, w, W / 2 + (i - (n - 1) / 2) * 84 * k, H - (wide ? 12 : 60) * k, sz, 'cry', T, t + i, 'worry'));   // その地域にいる人
  if (flash > 0.01) { g.globalAlpha = al * flash; g.fillStyle = '#f2efff'; g.fillRect(-40, -40, W + 80, H + 80); g.globalAlpha = al; }
  const a = mix(1.6, 1, 1 - Math.pow(1 - clamp(T / 0.3, 0, 1), 3)), big = (s, x, y, size, col, max) => { g.save(); g.font = `800 ${size}px ${D.FONT}`; const w = g.measureText(s).width + size * 0.3, m = Math.min(1, max / w); g.translate(x, y); g.scale(m * a, m * a); D.outlined(g, s, 0, 0, size, col, 'rgba(10,14,40,.92)'); g.restore(); };
  big(o.title, wide ? W * 0.2 : W / 2, H * (wide ? 0.17 : 0.13), 35 * k, '#ffe27a', wide ? W * 0.36 : W * 0.92); big(o.at.join('・'), wide ? W * 0.2 : W / 2, H * (wide ? 0.3 : 0.195), 21 * k, '#fff', wide ? W * 0.36 : W * 0.86);
  g.restore(); g.globalAlpha = 1;
}
return { LENS, start, step, stop, get on() { return !!o; }, get T() { return T; }, get LEN() { return LEN; } };
})();
