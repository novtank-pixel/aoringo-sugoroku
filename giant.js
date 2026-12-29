// てつたびナイト：影の大王の「巨大化」。画面いっぱいの登場・大あばれ9種・おわりの場面と、地図の上の巨大な姿。
// 絵と音の合図だけ（旅の計算には関わらない）。場面も動きも、このゲーム用に作ったもの。
// AOGIANT.start({ kind, char, col, seats:[キャラ…], seat, to:[…], title, n, hits, level, fast, calm, sfx }) → 毎こま step(dt, f, W, H, t) → stop()
window.AOGIANT = (() => {
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, rnd = (a, b) => a + Math.random() * (b - a), ease = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3), ss = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const LENS = { on: 6.2, mini: 6.2, drum: 3.8, parade: 4, swallow: 3.8, cards: 3.4, wheel: 4, cup: 3.8, steps: 3.6, leap: 3.4, quake: 3.4, magic: 3, stop: 2.8, off: 3.6 };
let o = null, T = 0, LEN = 3, did = {}, bits = [], shake = 0, flash = 0;
const once = k => did[k] ? false : (did[k] = true), DR = () => window.TDRAW;
function start(q) { stop(); o = q; T = 0; LEN = q.calm ? Math.min(2.2, LENS[q.kind] || 3) : LENS[q.kind] || 3; if (q.calm) T = 0; }
function stop() { o = null; did = {}; bits = []; shake = 0; flash = 0; }
const oval = (g, x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); }, circ = (g, x, y, r) => oval(g, x, y, r, r);

// ---------- 巨大な大王 ----------  足もとが (x, y)、背の高さ約 112*z。h＝左右の手の場所（からだの中心から。上がマイナス）
function king(g, x, y, z, t, h, al = 1) {
  g.save(); g.globalAlpha *= al; g.translate(x, y); g.scale(z, z); g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 9; i++) {                        // からだのまわりで、ゆれる影のほのお
    const a = Math.PI * (1.02 + i * 0.12), w = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.9), r = 44 + w * 16, bx = Math.cos(a) * 36, by = -52 + Math.sin(a) * 42;
    g.fillStyle = i % 2 ? 'rgba(255,58,106,.30)' : 'rgba(138,60,255,.34)'; g.beginPath(); g.moveTo(bx - 11, by + 10); g.quadraticCurveTo(bx + Math.sin(t * 3 + i) * 8, by - 12, Math.cos(a) * (r + 16), -56 + Math.sin(a) * (r + 22)); g.quadraticCurveTo(bx + 12, by - 4, bx + 11, by + 10); g.fill();
  }
  DR().tanuki(g, 0, 0, 1, t, true);
  const p = h || [[-52 + Math.sin(t * 2.2) * 4, -66 + Math.sin(t * 2.7) * 7], [52 + Math.sin(t * 2.4 + 1) * 4, -66 + Math.sin(t * 2.9 + 2) * 7]];
  p.forEach(([hx, hy], i) => {
    const s = i ? 1 : -1, sx = s * 31, sy = -56, ex = (sx + hx) / 2 + s * 14, ey = (sy + hy) / 2 + 9;
    for (const [w, c] of [[14, 'rgba(255,120,160,.9)'], [11, '#2b0f42']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(ex, ey, hx, hy); g.stroke(); }
    const a = Math.atan2(hy - ey, hx - ex);
    for (const [r, l, c] of [[10.2, 4, 'rgba(255,120,160,.9)'], [8.8, 2.8, '#3a1656']]) { g.fillStyle = c; g.strokeStyle = c; circ(g, hx, hy, r); g.lineWidth = l * 2; for (const d of [-0.85, -0.28, 0.28, 0.85]) { g.beginPath(); g.moveTo(hx + Math.cos(a + d) * 6, hy + Math.sin(a + d) * 6); g.lineTo(hx + Math.cos(a + d) * 14, hy + Math.sin(a + d) * 14); g.stroke(); } }
  });
  g.restore();
}
function onMap(g, x, y, z, t, al = 0.94) {            // 地図の上：コマの後ろにそびえる（行き先を選ぶ時は、丸が見えるように すける）
  g.save(); g.fillStyle = 'rgba(30,4,40,.5)'; oval(g, x, y + 3, 46 * z * (1 + Math.sin(t * 2.6) * 0.05), 12 * z); g.restore();
  king(g, x, y, z, t, null, al);
}

// ---------- ちび大王 ----------  足もとが (x, y)、背の高さ約 74*z。mood＝n / joy / cry / sleep。頭が大きくて、王冠がぶかぶか
function chibi(g, x, y, z, t, mood = 'n', al = 1) {
  const D = DR(), hop = mood === 'joy' ? Math.abs(Math.sin(t * 7)) * 9 : mood === 'sleep' ? 0 : Math.abs(Math.sin(t * 4)) * 3, sq = mood === 'sleep' ? 1 + Math.sin(t * 2) * 0.03 : 1 - (hop < 1.2 ? 0.05 : 0);
  g.save(); g.globalAlpha *= al; g.translate(x, y - hop * z); g.scale(z / sq, z * sq); g.lineCap = 'round'; g.lineJoin = 'round';
  D.glow(g, '#ffb0ec', 0, -28, 48, 0.5);
  g.fillStyle = '#7a4ac4'; for (const s of [-1, 1]) oval(g, s * 11, 0, 8, 4.5);                                   // 足
  g.strokeStyle = '#7a4ac4'; g.lineWidth = 7; const wave = mood === 'cry' ? -20 : -14 + Math.sin(t * 6) * 5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 19, -18); g.quadraticCurveTo(s * 33, -16, mood === 'cry' ? s * 17 : s * 38, wave - (mood === 'joy' ? 22 : 6)); g.stroke(); }   // 手
  const q = g.createLinearGradient(0, -58, 0, 0); q.addColorStop(0, '#9a6ae0'); q.addColorStop(0.6, '#6a3fb4'); q.addColorStop(1, '#44248a'); g.fillStyle = q;
  g.beginPath(); g.moveTo(-22, -4); g.bezierCurveTo(-36, -22, -32, -57, 0, -57); g.bezierCurveTo(32, -57, 36, -22, 22, -4); g.quadraticCurveTo(14, 2, 7, -3); g.quadraticCurveTo(0, 3, -7, -3); g.quadraticCurveTo(-14, 2, -22, -4); g.fill(); g.strokeStyle = '#f0d0ff'; g.lineWidth = 2.2; g.stroke();
  g.save(); g.translate(5, -53); g.rotate(0.2 + Math.sin(t * 3) * 0.05); g.fillStyle = '#ffd45a'; g.beginPath(); g.moveTo(-17, 3); g.lineTo(-20, -17); g.lineTo(-9, -8); g.lineTo(0, -22); g.lineTo(9, -8); g.lineTo(20, -17); g.lineTo(17, 3); g.closePath(); g.fill(); g.strokeStyle = '#9a6a1c'; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#ff5f8d'; circ(g, 0, -5, 3.4); g.restore();   // ぶかぶかの王冠
  for (const s of [-1, 1]) {
    if (mood === 'sleep' || mood === 'joy') { g.strokeStyle = '#1c0e3c'; g.lineWidth = 2.6; g.beginPath(); if (mood === 'joy') g.arc(s * 11, -28, 5, Math.PI * 1.1, Math.PI * 1.9); else g.arc(s * 11, -32, 5, Math.PI * 0.1, Math.PI * 0.9); g.stroke(); }
    else { g.fillStyle = '#fff6d8'; oval(g, s * 11, -30, 7.6, 9); g.fillStyle = '#2a0f3f'; oval(g, s * 10.4, -29, 5.2, 6.8); g.fillStyle = '#fff'; circ(g, s * 10.4 - 1.8, -32, 2.3); circ(g, s * 10.4 + 1.8, -26.6, 1.2); }
    g.fillStyle = 'rgba(255,140,190,.75)'; oval(g, s * 20, -20, 4.6, 2.9);
    if (mood === 'cry') { g.fillStyle = '#8fdcff'; for (let i = 0; i < 2; i++) { const u = (t * 1.6 + i / 2) % 1; g.save(); g.globalAlpha *= 1 - u; oval(g, s * (15 + u * 17), -26 - Math.sin(u * Math.PI) * 10 + u * 22, 2.6, 3.8); g.restore(); } }
  }
  g.fillStyle = '#ff9ab8'; g.strokeStyle = '#2a0f3f'; g.lineWidth = 1.6; g.beginPath(); if (mood === 'cry') { g.ellipse(0, -15, 7, 5 + Math.sin(t * 16), 0, 0, TAU); g.fill(); g.stroke(); } else if (mood === 'sleep') { g.ellipse(0, -18, 2.6, 2.2, 0, 0, TAU); g.fill(); g.stroke(); } else { g.arc(0, -20, 5, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(1, -20); g.lineTo(4.4, -20); g.lineTo(2.7, -16.6); g.fill(); }
  g.restore();
  if (mood === 'sleep') D.outlined(g, 'Zzz', x + 38 * z, y - 68 * z - Math.sin(t * 2) * 4 * z, 13 * z, '#e8d8ff');
}

// ---------- 部品 ----------
function back(g, W, H, gy, t, al, dawn) {              // 夜空と、大きな月と、町のかげ
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, dawn ? '#241a5c' : '#0b0318'); q.addColorStop(0.6, dawn ? '#8a4a8a' : '#4a0d3a'); q.addColorStop(1, dawn ? '#ffb27a' : '#8a1f3c'); g.globalAlpha = al * 0.96; g.fillStyle = q; g.fillRect(-40, -40, W + 80, H + 80); g.globalAlpha = al;
  g.fillStyle = dawn ? 'rgba(255,240,200,.5)' : 'rgba(255,120,110,.34)'; circ(g, W * 0.5, gy * 0.52, Math.min(W, gy) * 0.46); g.fillStyle = dawn ? 'rgba(255,248,220,.35)' : 'rgba(255,150,120,.2)'; circ(g, W * 0.5, gy * 0.52, Math.min(W, gy) * 0.56);
  g.fillStyle = 'rgba(12,3,24,.55)'; for (let i = 0; i < 7; i++) { const cx = ((i * 0.23 + t * 0.03 * (i % 2 ? 1 : -1)) % 1.3 + 1.3) % 1.3 * W - W * 0.15; oval(g, cx, gy * (0.1 + (i * 37 % 40) / 100), W * 0.2, 13 + i % 3 * 5); }
  g.fillStyle = '#150824'; const n = Math.ceil(W / 26) + 2; for (let i = 0; i < n; i++) { const h = 24 + (i * 53 % 47) * (H / 800 + 0.4); g.fillRect(i * 26 - 20, gy - h, 24, h + 4); if (i % 3 === 0) { g.beginPath(); g.moveTo(i * 26 - 20, gy - h); g.lineTo(i * 26 - 8, gy - h - 14); g.lineTo(i * 26 + 4, gy - h); g.fill(); } }
  g.fillStyle = 'rgba(255,214,120,.7)'; for (let i = 0; i < n; i++) { const h = 24 + (i * 53 % 47) * (H / 800 + 0.4); for (let j = 0; j < 3; j++) if ((i * 7 + j * 5) % 4 < 2 && h > 16 + j * 13) g.fillRect(i * 26 - 14 + (j % 2) * 8, gy - h + 8 + j * 12, 4, 5); }
}
function ground(g, W, H, gy) { const q = g.createLinearGradient(0, gy, 0, H); q.addColorStop(0, '#2a1038'); q.addColorStop(1, '#0a0312'); g.fillStyle = q; g.fillRect(-40, gy, W + 80, H - gy + 40); g.fillStyle = 'rgba(255,120,150,.45)'; g.fillRect(-40, gy, W + 80, 2); }
function big(g, s, x, y, z, col, max, a = 1, edge) { const D = DR(); g.save(); g.font = `800 ${z}px ${D.FONT}`; const w = g.measureText(s).width + z * 0.3, k = Math.min(1, max / w); g.translate(x, y); g.scale(k * a, k * a); D.outlined(g, s, 0, 0, z, col, edge || '#1a0424'); g.restore(); }
function coin(g, x, y, r, a) { g.save(); g.translate(x, y); g.scale(Math.max(0.18, Math.abs(Math.cos(a))), 1); g.fillStyle = '#c88a1c'; circ(g, 0, 0, r); g.fillStyle = '#ffd94f'; circ(g, 0, -1, r * 0.84); g.fillStyle = '#fff6b8'; circ(g, -r * 0.25, -r * 0.3, r * 0.25); g.restore(); }
function house(g, x, y, z, i, rot = 0) { const C = ['#ffb36b', '#8fd3ff', '#ff9fd2', '#b8f27a', '#c79aff', '#ffe27a']; g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z); g.fillStyle = '#fff6e4'; g.fillRect(-15, -22, 30, 22); g.fillStyle = C[i % 6]; g.beginPath(); g.moveTo(-20, -21); g.lineTo(0, -38); g.lineTo(20, -21); g.fill(); g.fillStyle = '#6a4a8a'; g.fillRect(-4, -12, 8, 12); g.fillStyle = '#ffd94f'; g.fillRect(-12, -17, 6, 6); g.fillRect(6, -17, 6, 6); g.restore(); }
function card(g, x, y, z, a) { g.save(); g.translate(x, y); g.rotate(a); g.scale(z, z); g.fillStyle = '#ffc93c'; DR().rr(g, -13, -18, 26, 36, 4); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.stroke(); g.fillStyle = '#8fdc5a'; circ(g, 0, 0, 7); g.restore(); }
function puff(x, y, n, col, v, up = 0) { for (let i = 0; i < n && bits.length < 160; i++) { const a = rnd(0, TAU), s = rnd(0.3, 1) * v; bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, r: rnd(3, 9), c: col, l: rnd(0.5, 1), t: 0 }); } }
function drawBits(g, dt, al) { bits = bits.filter(b => { b.t += dt; if (b.t >= b.l) return false; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt; g.globalAlpha = al * (1 - b.t / b.l) * 0.85; g.fillStyle = b.c; circ(g, b.x, b.y, b.r); return true; }); g.globalAlpha = al; }
const boom = (a, f) => { shake = Math.max(shake, o.calm ? 0 : a); flash = Math.max(flash, o.calm ? 0 : f || 0); };
const sfx = (k, a) => { if (o.sfx && o.sfx[k]) o.sfx[k](a); };
const who = (g, c, x, y, z, mv, t, eye) => window.HAI.who(g, c, x, y, z, mv, (t * 1.4) % 1.3, t + c, eye);

// ---------- 場面 ----------  c＝{ g, W, H, gy, kz（大王の大きさ）, k（ほかの物の大きさ）, t, cx, dt }
const SCENE = {
  on(c) {                                              // どくん、どくん、どくん…と、3回に分けて大きくなる
    const { g, W, H, gy, kz, k, t, cx } = c, at = [1.5, 2.35, 3.2], size = [0.2, 0.42, 0.72, 1.12]; let z = size[0];
    at.forEach((a, i) => { if (T >= a) { z = mix(size[i], size[i + 1], ease((T - a) / 0.38)); if (once('g' + i)) { boom(9 + i * 7, 0.16 + i * 0.05); sfx('stomp', i); puff(cx, gy, 16 + i * 8, i % 2 ? '#a55cff' : '#ff5f8d', 260 + i * 120, 90); } } });
    const pre = at.find(a => T < a); if (pre) z *= 1 + 0.07 * Math.max(0, Math.sin((T - pre) * 13)) * clamp(1 - (pre - T) * 1.6, 0, 1);
    if (once('beat')) sfx('beat');
    if (T > 3.75) { if (once('roar')) { sfx('roar'); boom(24, 0.28); } g.save(); g.translate(cx, gy - 90 * kz); g.globalAlpha *= 0.16; g.fillStyle = '#ffd0a0'; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * 0.25; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - 0.07) * W * 2, Math.sin(a - 0.07) * W * 2); g.lineTo(Math.cos(a + 0.07) * W * 2, Math.sin(a + 0.07) * W * 2); g.fill(); } g.restore(); }
    const up = ease((T - 3.6) / 0.4); king(g, cx, gy + 4, kz * z, t, T > 3.6 ? [[mix(-52, -74, up), mix(-66, -118, up) + Math.sin(t * 9) * 2], [mix(52, 74, up), mix(-66, -118, up) + Math.sin(t * 8) * 2]] : null);
    who(g, o.char, W * 0.5, gy + 74 * k, 0.62 * k, 'cry', t, 'cry');
    if (T < 1.4) big(g, 'ようすが へんだぞ…', cx, H * 0.13, 25 * k, '#ffd0e0', W * 0.86, ease(T / 0.4));
    if (T > 3.75) { const u = clamp((T - 3.75) / 0.22, 0, 1), land = W > H, x = land ? W * 0.19 : cx, y = land ? H * 0.3 : H * 0.09, m = land ? W * 0.33 : W * 0.92; big(g, '影の大王', x, y, 32 * k, '#ffe27a', m, mix(2.2, 1, ease(u))); big(g, '巨大化！', x, y + 52 * k, 62 * k, '#ff5a7a', m, mix(3, 1, ease(u)) * (1 + Math.sin(t * 7) * 0.02), '#fff3d0'); }
  },
  mini(c) {                                            // はじめは巨大化とまったく同じ。ふくらみすぎて……ぽんっ！と、ちいさくなる
    const { g, W, H, gy, kz, k, t, cx } = c, at = [1.5, 2.35, 3.2], size = [0.2, 0.42, 0.72, 0.98], POP = 3.85; if (once('beat')) sfx('beat');
    if (T < POP) {
      let z = size[0]; at.forEach((a, i) => { if (T >= a) { z = mix(size[i], size[i + 1], ease((T - a) / 0.38)); if (once('g' + i)) { boom(9 + i * 7, 0.16 + i * 0.05); sfx('stomp', i); puff(cx, gy, 16 + i * 8, i % 2 ? '#a55cff' : '#ff5f8d', 260 + i * 120, 90); } } });
      const pre = at.find(a => T < a); if (pre) z *= 1 + 0.07 * Math.max(0, Math.sin((T - pre) * 13)) * clamp(1 - (pre - T) * 1.6, 0, 1);
      const w = clamp((T - 3.4) / 0.45, 0, 1); g.save(); g.translate(cx, gy + 4); g.scale(1 + Math.sin(T * 46) * 0.07 * w, 1 - Math.sin(T * 46) * 0.05 * w); king(g, 0, 0, kz * z, t); g.restore();
      who(g, o.char, W * 0.5, gy + 74 * k, 0.62 * k, 'cry', t, 'cry'); if (T < 1.4) big(g, 'ようすが へんだぞ…', cx, H * 0.13, 25 * k, '#ffd0e0', W * 0.86, ease(T / 0.4)); return;
    }
    const u = T - POP; if (once('pop')) { sfx('pop'); flash = o.calm ? 0 : 0.6; for (const [col, v] of [['#ffffff', 420], ['#ffb0ec', 340], ['#ffe27a', 300], ['#b8a0ff', 260]]) puff(cx, gy - 60 * kz, 14, col, v, 60); }
    for (let i = 0; i < 9; i++) { const e = ease(u / 0.9), a = i / 9 * TAU; g.save(); g.globalAlpha *= clamp(1 - u / 1.1, 0, 1) * 0.9; g.fillStyle = '#fff'; circ(g, cx + Math.cos(a) * 90 * k * e, gy - 40 * k + Math.sin(a) * 60 * k * e, (30 - e * 16) * k); g.restore(); }   // 白いけむり
    if (u > 0.5) { g.save(); g.globalAlpha *= 0.5 * clamp((u - 0.5) * 3, 0, 1); for (let i = 0; i < 18; i++) { const a = i * 2.4 + t * 0.4, r = ((i * 0.618 + T * 0.12) % 1) * W * 0.6; g.fillStyle = DR().RAINBOW[i % DR().RAINBOW.length]; DR().star(g, cx + Math.cos(a) * r, gy * 0.62 + Math.sin(a) * r * 0.8, (4 + i % 4) * k, t + i); } g.restore(); }
    const fall = clamp(u / 0.55, 0, 1), dy = fall < 1 ? -(1 - fall * fall) * 90 * k : -Math.abs(Math.sin(clamp((u - 0.55) / 0.35, 0, 1) * Math.PI)) * 16 * k; g.fillStyle = 'rgba(20,4,40,.4)'; oval(g, cx, gy + 6 * k, 30 * k, 7 * k); chibi(g, cx, gy + 4 + dy, 1.35 * k, t, u > 1.5 ? 'joy' : 'n'); if (fall >= 1 && once('land')) sfx('boing');
    who(g, o.char, W * 0.5, gy + 92 * k, 0.62 * k, u > 1.3 ? 'cheer' : 'idle', t, u > 1.3 ? 'joy' : 'worry');
    const land = W > H; if (u > 0.55 && u < 1.15) big(g, 'あれれ？', cx, H * 0.2, 34 * k, '#fff0c8', W * 0.7, ease((u - 0.55) / 0.2));
    if (u >= 1.15) { const e = ease((u - 1.15) / 0.22), x = land ? W * 0.2 : cx, y = land ? H * 0.28 : H * 0.1, m = land ? W * 0.34 : W * 0.92; if (once('t')) sfx('relief'); big(g, 'ちっちゃくなった！', x, y, 27 * k, '#fff', m, mix(1.6, 1, e)); big(g, 'ちび大王', x, y + 50 * k, 56 * k, '#ff9fe0', m, mix(2.2, 1, e) * (1 + Math.sin(t * 6) * 0.02), '#4a1f7a'); }
  },
  drum(c) {                                            // 町を太鼓がわりに：たたくたびに、お金がとんでいく
    const { g, W, H, gy, kz, k, t, cx } = c, n = o.hits.length, gap = 2.2 / n, i = Math.floor((T - 0.7) / gap), u = ((T - 0.7) / gap) % 1, live = T >= 0.7 && i < n, L = live && i % 2 === 0 ? Math.sin(Math.PI * clamp(u + 0.5, 0, 1)) : 0.9, R = live && i % 2 ? Math.sin(Math.PI * clamp(u + 0.5, 0, 1)) : 0.9;
    if (live && once('h' + i)) { boom(11, 0.05); sfx('drum', i); puff(W * 0.5, gy + 30 * k, 9, '#ffd94f', 330, 300); }
    king(g, cx, gy, kz, t, [[-44, mix(-26, -92, L)], [44, mix(-26, -92, R)]]);
    for (const s of [-1, 1]) { const x = cx + s * 44 * kz, y = gy - 10 * k; g.fillStyle = '#b8283c'; DR().rr(g, x - 32 * k, y - 12 * k, 64 * k, 44 * k, 12 * k); g.fill(); g.fillStyle = '#fff0cf'; oval(g, x, y - 12 * k, 32 * k, 10 * k); g.strokeStyle = '#ffd94f'; g.lineWidth = 3 * k; g.beginPath(); g.ellipse(x, y - 12 * k, 32 * k, 10 * k, 0, 0, TAU); g.stroke(); }
    who(g, o.char, W * 0.5, gy + 78 * k - (live ? Math.sin(u * Math.PI) * 16 * k : 0), 0.66 * k, 'cry', t, 'cry');
    const m = clamp(T < 0.7 ? 0 : i + 1, 0, n), sum = o.hits.slice(0, m).reduce((a, b) => a + b, 0); if (m) { big(g, '−' + o.money(sum), cx, H * 0.9 > gy + 100 * k ? H * 0.93 : H * 0.95, 30 * k, '#ff9db4', W * 0.9, 1 + (live ? 0.18 * (1 - u) : 0)); big(g, `ドン ${m}発！`, W > H ? W * 0.18 : cx, W > H ? H * 0.32 : H * 0.2, 26 * k, '#ffe27a', W * 0.7); }
  },
  parade(c) {                                          // 夜の行列：持ち金を、ほかの3人にばらまく
    const { g, W, gy, kz, k, t, cx } = c; if (once('p')) sfx('parade');
    king(g, cx, gy, kz, t, [[-60, -96 + Math.sin(t * 7) * 12], [60, -96 + Math.sin(t * 7 + 2) * 12]]);
    for (let i = 0; i < 11; i++) { const x = ((i / 11 + T * 0.16) % 1.12 - 0.06) * W, y = gy + 8 * k - Math.abs(Math.sin(t * 6 + i)) * 7 * k; DR().tanuki(g, x, y, 0.36 * k, t + i, false); g.fillStyle = i % 2 ? '#ff7a5a' : '#ffd45a'; g.globalAlpha *= 0.9; oval(g, x + 13 * k, y - 32 * k, 6 * k, 8 * k); g.globalAlpha /= 0.9; }
    const r = o.town ? [] : o.seats.map((q, i) => i).filter(i => i !== o.seat), y2 = gy + 92 * k; who(g, o.char, W * 0.13, y2, 0.56 * k, 'cry', t, 'cry');
    r.forEach((s, j) => who(g, o.seats[s], W * (0.42 + j * 0.23), y2, 0.52 * k, T > 1.4 ? 'cheer' : 'idle', t, 'joy'));
    if (o.town) for (let j = 0; j < 4; j++) house(g, W * (0.4 + j * 0.165), y2 + 2 * k - (T > 1.4 ? Math.abs(Math.sin(t * 7 + j)) * 6 * k : 0), 1.05 * k, j);   // 町にばらまく（ほかの人には くばらない）
    for (let i = 0; i < 27; i++) { const u = (T - 0.7 - i * 0.075) / 0.85; if (u <= 0 || u >= 1) continue; const x = mix(W * 0.13, o.town ? W * (0.4 + (i % 4) * 0.165) : W * (0.42 + (i % 3) * 0.23), u), y = y2 - 50 * k - Math.sin(u * Math.PI) * 120 * k; coin(g, x, y, 8 * k, t * 9 + i); }
    if (T > 0.8 && once('c')) sfx('coins');
  },
  swallow(c) {                                         // 物件が、口の中へすいこまれる
    const { g, W, gy, kz, k, t, cx } = c, my = gy - 47 * kz, n = Math.min(10, Math.max(4, o.n)); if (once('w')) sfx('wind');
    king(g, cx, gy, kz * (1 + Math.max(0, Math.sin((T - 2.7) * 9)) * (T > 2.7 && T < 3.1 ? 0.06 : 0)), t, [[-40, -62], [40, -62]]);
    g.save(); g.globalAlpha *= 0.4; g.strokeStyle = '#ffc0dd'; g.lineWidth = 2 * k; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + T * 2.4, r = ((1 - (T * 0.8 + i * 0.37) % 1)) * W * 0.6; g.beginPath(); g.arc(cx, my, r, a, a + 0.5); g.stroke(); } g.restore();
    for (let i = 0; i < n; i++) { const u = clamp((T - 0.45 - i * (1.5 / n)) / 0.85, 0, 1), a0 = i / n * Math.PI, x0 = W * (0.08 + 0.84 * ((i * 0.618) % 1)), y0 = gy + (20 + (i % 3) * 24) * k; if (u >= 1) { if (once('e' + i)) { sfx('gulp', i); puff(cx, my, 5, '#ff9fd2', 120, 20); } continue; } const e = u * u; house(g, mix(x0, cx, e) + Math.sin(u * 7 + a0) * 26 * k * u * (1 - u) * 3, mix(y0, my, e), mix(1.05, 0.18, e) * k, i, u * u * 6 * (i % 2 ? 1 : -1)); }
    who(g, o.char, W * 0.5, gy + 100 * k, 0.56 * k, 'cry', t, 'cry'); if (T > 2.75) { if (once('b')) { sfx('burp'); boom(9); } big(g, 'ごっくん！', cx, c.H * 0.16, 38 * k, '#ffe27a', W * 0.8, ease((T - 2.75) / 0.25)); }
  },
  cards(c) {                                           // カードの竜巻
    const { g, W, gy, kz, k, t, cx } = c, my = gy - 47 * kz, n = Math.min(8, Math.max(3, o.n)); if (once('w')) sfx('wind');
    king(g, cx, gy, kz, t, [[-34 + Math.sin(t * 9) * 6, -70], [34 + Math.sin(t * 9 + 1) * 6, -70]]); who(g, o.char, W * 0.5, gy + 92 * k, 0.6 * k, 'cry', t, 'cry');
    for (let i = 0; i < n; i++) { const u = clamp((T - 0.3 - i * (1.3 / n)) / 1.15, 0, 1); if (u >= 1) { if (once('e' + i)) { sfx('gulp', i); puff(cx, my, 4, '#ffd94f', 110, 20); } continue; } const r = Math.sin(u * Math.PI) * W * 0.32, a = u * 9 + i; card(g, cx + Math.cos(a) * r, mix(gy + 40 * k, my, ss(u)) + Math.sin(a) * r * 0.25, mix(1.25, 0.35, u * u) * k, a); }
  },
  wheel(c) {                                           // のろいの回転木馬：4人の場所が入れかわる
    const { g, W, gy, kz, k, t, cx } = c, a = Math.pow(clamp(T / 3.4, 0, 1), 0.8) * TAU * 2.25, rx = Math.min(W * 0.36, 210 * k), ry = 26 * k, y0 = gy + 40 * k; if (once('m')) sfx('organ');
    king(g, cx, gy - 34 * k, kz * 0.86, t, [[-34, -30 + Math.sin(t * 5) * 5], [34, -30 + Math.sin(t * 5 + 2) * 5]]);
    g.fillStyle = '#5a1f5a'; oval(g, cx, y0 + 12 * k, rx + 34 * k, ry + 16 * k); g.fillStyle = '#ff9fd2'; oval(g, cx, y0 + 6 * k, rx + 34 * k, ry + 16 * k); g.fillStyle = '#fff0fa'; oval(g, cx, y0 + 4 * k, rx + 24 * k, ry + 11 * k);
    const l = o.seats.map((ch, i) => { const b = a + i * TAU / 4; return { ch, i, x: cx + Math.cos(b) * rx, y: y0 + Math.sin(b) * ry, d: Math.sin(b), b }; }).sort((p, q) => p.d - q.d);
    for (const q of l) { const z = 0.5 * k * (1 + q.d * 0.16), hop = Math.sin(a * 4 + q.i * 2) * 7 * k; g.strokeStyle = '#ffd94f'; g.lineWidth = 4 * k; g.beginPath(); g.moveTo(q.x, q.y + 6 * k); g.lineTo(q.x, q.y - 104 * z); g.stroke(); g.fillStyle = DR().COL[q.i]; oval(g, q.x, q.y + 4 * k + hop * 0.4, 25 * z * 1.6, 9 * z * 1.6); who(g, q.ch, q.x, q.y + hop, z, 'idle', t, 'worry'); }
  },
  cup(c) {                                             // ぐるぐるカップ：ついている人だけが、目がまわる
    const { g, W, H, gy, kz, k, t, cx } = c, a = Math.pow(clamp(T / 3.1, 0, 1), 1.5) * TAU * 5, y0 = gy + 66 * k, sw = Math.sin(a) * 16 * k * clamp(3.2 - T, 0, 1); if (once('m')) sfx('organ');
    king(g, cx, gy - 26 * k, kz * 0.86, t, [[-38 + Math.sin(a) * 14, -34 + Math.cos(a) * 8], [38 + Math.sin(a) * 14, -34 - Math.cos(a) * 8]]);
    g.fillStyle = '#5a1f5a'; oval(g, cx, y0 + 14 * k, 104 * k, 24 * k); g.fillStyle = '#ff9fd2'; oval(g, cx, y0 + 9 * k, 104 * k, 24 * k); g.fillStyle = '#fff0fa'; oval(g, cx, y0 + 7 * k, 90 * k, 18 * k);
    g.save(); g.translate(cx + sw, y0); g.rotate(Math.sin(a * 0.5) * 0.12 * clamp(3.2 - T, 0, 1)); g.save(); g.scale(T < 3.1 ? Math.cos(a) < 0 ? -1 : 1 : 1, 1); who(g, o.char, 0, -8 * k, 0.62 * k, T > 3 ? 'cry' : 'idle', t, 'cry'); g.restore();
    g.fillStyle = '#8fd3ff'; g.beginPath(); g.moveTo(-46 * k, -32 * k); g.quadraticCurveTo(-42 * k, 8 * k, -20 * k, 10 * k); g.lineTo(20 * k, 10 * k); g.quadraticCurveTo(42 * k, 8 * k, 46 * k, -32 * k); g.quadraticCurveTo(0, -20 * k, -46 * k, -32 * k); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3 * k; g.stroke();
    g.save(); g.clip(); for (let i = 0; i < 8; i++) { const b = a + i * TAU / 8; if (Math.cos(b) > 0) { g.fillStyle = i % 2 ? '#ffe27a' : '#ff6b8b'; DR().star(g, Math.sin(b) * 40 * k, -10 * k, 6 * k * Math.cos(b) + 1, 0); } } g.restore();
    const hx = Math.cos(a) * 48 * k; g.strokeStyle = '#8fd3ff'; g.lineWidth = 7 * k; if (Math.sin(a) > 0) { g.beginPath(); g.ellipse(hx, -12 * k, 10 * k * Math.abs(Math.cos(a)) + 2, 12 * k, 0, 0, TAU); g.stroke(); } g.restore();
    if (T > 1) { g.save(); g.globalAlpha *= clamp(T - 1, 0, 1); for (let i = 0; i < 5; i++) { const b = t * 4 + i * TAU / 5; g.fillStyle = '#ffe27a'; DR().star(g, cx + sw + Math.cos(b) * 40 * k, y0 - 82 * k + Math.sin(b) * 9 * k, 6 * k, t * 3 + i); } g.restore(); }
    if (T > 2.9) big(g, 'ぐるぐる〜…', W > H ? W * 0.18 : cx, W > H ? H * 0.32 : H * 0.2, 36 * k, '#fff0c8', W > H ? W * 0.3 : W * 0.8, ease((T - 2.9) / 0.25));
  },
  steps(c) {                                           // のっし、のっし：足あとが、影のマスになる
    const { g, W, gy, kz, k, t } = c, n = 5, gap = 0.52, i = Math.floor((T - 0.3) / gap), u = ((T - 0.3) / gap) % 1, X = j => W * (0.1 + 0.8 * j / (n - 1)), w = clamp((T - 0.3) / gap, 0, n - 1), y = -Math.abs(Math.sin(w * Math.PI)) * 34 * k;
    for (let j = 0; j < n; j++) if (T > 0.3 + j * gap) { const e = ease((T - 0.3 - j * gap) / 0.3); g.fillStyle = '#0a0214'; oval(g, X(j), gy + (24 + (j % 2) * 30) * k, 46 * k * e, 17 * k * e); g.fillStyle = 'rgba(165,92,255,.55)'; oval(g, X(j), gy + (24 + (j % 2) * 30) * k, 34 * k * e, 11 * k * e); g.fillStyle = '#ff6b8b'; if (!o.own) for (const s of [-1, 1]) circ(g, X(j) + s * 9 * k, gy + (22 + (j % 2) * 30) * k, 3 * k * e); }
    if (T > 0.3 && i < n && once('s' + i)) { boom(14, 0.05); sfx('stomp', 1); puff(X(i), gy + 20 * k, 10, '#7a3fc0', 240, 80); }
    king(g, mix(X(0), X(n - 1), w / (n - 1)), gy + 12 * k + y, kz * 0.8, t, [[-56, -62 + Math.sin(w * Math.PI) * 16], [56, -62 - Math.sin(w * Math.PI) * 16]]); who(g, o.char, W * 0.5, gy + 112 * k, 0.5 * k, 'cry', t, 'cry'); void u;
  },
  leap(c) {                                            // つかんで、大ジャンプ
    const { g, W, H, gy, kz, k, t, cx } = c, a = ss((T - 0.2) / 0.5), j = clamp((T - 1.0) / 1.1, 0, 1), y = -j * j * H * 1.4, sq = T > 0.75 && T < 1.0 ? 0.88 : 1; if (T > 1 && once('j')) { sfx('leap'); boom(20, 0.12); puff(cx, gy, 26, '#c79aff', 380, 120); }
    if (T > 2.35) { if (once('l')) { sfx('stomp', 2); boom(22, 0.12); } big(g, 'ドッシーン！', cx, gy * 0.6, 44 * k, '#ffe27a', W * 0.86, mix(2, 1, ease((T - 2.35) / 0.2))); return; }
    g.save(); g.translate(cx, gy + y); g.scale(1, sq); king(g, 0, 0, kz, t, [[-54, -78], [mix(46, 40, a), mix(-20, -92, a)]]); who(g, o.char, mix(46, 40, a) * kz, mix(-4, -92, a) * kz + 34 * k, 0.56 * k, 'cry', t, 'cry'); g.restore();
    if (T > 1.2) { g.save(); g.globalAlpha *= 0.5; g.fillStyle = '#e8d0ff'; for (let i = 0; i < 12; i++) g.fillRect(W * ((i * 0.618) % 1), ((i * 97 + T * 1500) % (H + 200)) - 100, 3 * k, 80 * k); g.restore(); }
  },
  quake(c) {                                           // 地ひびき：建物が、1だんずつ低くなる
    const { g, W, gy, kz, k, t, cx } = c, hit = T > 1.0; if (hit && once('q')) { sfx('quake'); boom(30, 0.18); puff(cx, gy + 10 * k, 30, '#a07060', 420, 160); } if (T > 1.0 && T < 2.4) shake = Math.max(shake, o.calm ? 0 : 9);
    const d = T < 1 ? ss(T / 0.8) : 1 - ease((T - 1) / 0.12); king(g, cx, gy, kz, t, [[mix(-50, -46, d), mix(-14, -120, d)], [mix(50, 46, d), mix(-14, -120, d)]]);
    for (let i = 0; i < 6; i++) { const x = W * (0.09 + i * 0.164), f = hit ? 1 - 0.38 * ease((T - 1 - i * 0.12) / 0.4) : 1, h = (62 + (i * 31) % 34) * k * f, w = 34 * k; g.save(); g.translate(x, gy + (58 + (i % 2) * 18) * k); g.rotate(hit ? Math.sin(t * 40 + i) * 0.03 * clamp(2.4 - T, 0, 1) : 0); g.fillStyle = ['#8fd3ff', '#ffb36b', '#ff9fd2', '#b8f27a', '#c79aff', '#ffe27a'][i]; g.fillRect(-w / 2, -h, w, h); g.fillStyle = 'rgba(40,20,70,.6)'; for (let r = 0; r < h / k / 17 - 0.6; r++) for (const s of [-1, 1]) g.fillRect(s * w * 0.24 - 4 * k, -h + (7 + r * 17) * k, 8 * k, 8 * k); g.fillStyle = '#fff'; g.fillRect(-w / 2 - 2 * k, -h - 4 * k, w + 4 * k, 5 * k); g.restore(); }
    if (hit) { g.strokeStyle = '#08020e'; g.lineWidth = 5 * k; g.beginPath(); g.moveTo(cx, gy); for (let i = 1; i < 7; i++) g.lineTo(cx + (i % 2 ? 18 : -14) * k * (1 + i * 0.2), gy + i * (c.H - gy) / 6 * ease((T - 1) / 0.4)); g.stroke(); }
  },
  magic(c) {                                           // 夢の国：光がまぶしくて、手で目をかくす
    const { g, W, gy, kz, k, t, cx } = c; if (once('m')) sfx('magic'); king(g, cx + Math.sin(t * 20) * 2, gy, kz * 0.9, t, [[-11, -62], [11, -62]]);
    for (let i = 0; i < 34; i++) { const a = i * 2.4 + t * 0.6, r = ((i * 0.618 + T * 0.34) % 1) * W * 0.75; g.fillStyle = DR().RAINBOW[i % DR().RAINBOW.length]; DR().star(g, cx + Math.cos(a) * r, gy * 0.6 + Math.sin(a) * r * 0.8, (4 + i % 5) * k, t + i); }
    who(g, o.char, W * 0.5, gy + 78 * k, 0.62 * k, 'cheer', t, 'joy');
  },
  stop(c) {                                            // お守りがはね返す
    const { g, W, gy, kz, k, t, cx } = c, u = ease((T - 0.7) / 0.3), y = gy + 80 * k; if (T > 0.7 && once('g')) { sfx('guard'); boom(12, 0.2); puff(cx, gy, 26, '#b8f27a', 420, 60); }
    king(g, cx + (T > 0.7 ? Math.sin(t * 34) * 5 * clamp(1.7 - T, 0, 1) : 0), gy - 22 * k * u, kz * mix(1, 0.9, u), t, [[mix(-30, -66, u), mix(-20, -104, u)], [mix(30, 66, u), mix(-20, -104, u)]]);
    g.save(); g.globalAlpha *= 0.55 * u; g.fillStyle = '#d8ff9a'; circ(g, cx, y - 34 * k, 74 * k * u); g.globalAlpha /= 0.55 * Math.max(u, 0.01); g.strokeStyle = '#fff'; g.lineWidth = 4 * k; g.beginPath(); g.arc(cx, y - 34 * k, 74 * k * u, 0, TAU); g.stroke(); g.restore(); who(g, o.char, cx, y, 0.66 * k, T > 0.7 ? 'cheer' : 'cry', t, T > 0.7 ? 'joy' : 'cry');
  },
  off(c) {                                             // しぼんでいく。夜が明ける
    const { g, W, H, gy, kz, k, t, cx } = c, u = ss((T - 0.7) / 1.6), z = mix(1, 0.2, u); if (once('d')) sfx('deflate');
    if (u > 0 && u < 1) puff(cx + rnd(-30, 30) * k * z, gy - 80 * kz * z, 2, '#e0c8ff', 130, 70);
    if (u < 0.92) king(g, cx + Math.sin(T * 17) * 16 * k * Math.sin(u * Math.PI), gy + 4, kz * z, t, [[-46, -28], [46, -28]]); else DR().tanuki(g, cx, gy + 4, kz * 0.24, t, false);
    who(g, o.char, W * 0.5, gy + 78 * k, 0.62 * k, u > 0.9 ? 'cheer' : 'idle', t, u > 0.9 ? 'joy' : 'worry'); if (T > 2.3) { if (once('r')) sfx('relief'); big(g, 'ぷしゅ〜…', cx, H * 0.22, 36 * k, '#fff0c8', W * 0.8, ease((T - 2.3) / 0.3)); }
  },
};
function step(dt, g, W, H, t) {
  if (!o) return; dt = Math.min(dt, 0.05); T += dt * (o.fast ? 2 : 1); if (T >= LEN) return;
  const land = W > H, gy = H * (land ? 0.7 : 0.72), kz = Math.min(W / 142, gy / 142), k = clamp(Math.min(W / 390, H / 560), 0.55, 2.2), al = clamp(T * 5, 0, 1) * clamp((LEN - T) * 4, 0, 1), c = { g, W, H, gy, kz, k, t, cx: W / 2, dt };
  shake *= Math.pow(0.012, dt); flash *= Math.pow(0.004, dt);
  g.save(); g.setTransform(g.getTransform()); g.globalAlpha = al; g.translate(Math.sin(t * 71) * shake, Math.cos(t * 83) * shake * 0.7);
  back(g, W, H, gy, t, al, (o.kind === 'off' && T > 1.2) || (o.kind === 'mini' && T > 3.85)); ground(g, W, H, gy); SCENE[o.kind](c); drawBits(g, dt, al);
  if (flash > 0.01) { g.globalAlpha = al * flash; g.fillStyle = '#ffe0f0'; g.fillRect(-40, -40, W + 80, H + 80); }
  if (o.title && o.kind !== 'on' && o.kind !== 'mini') { g.globalAlpha = al; big(g, o.title, land ? W * 0.18 : W / 2, land ? H * 0.16 : H * 0.09, 33 * k, '#ffe27a', land ? W * 0.32 : W * 0.92, mix(1.7, 1, ease(T / 0.25))); }
  g.restore(); g.globalAlpha = 1;
}
return { LENS, start, step, stop, king, onMap, chibi, SCENE, get on() { return !!o; }, get T() { return T; }, set T(v) { T = v; }, get LEN() { return LEN; } };
})();
