// てつたびナイト：地図・駅・コマ・影の大王・青りんごの精などの絵。計算には関わらない
window.TDRAW = (() => {
'use strict';
const TAU = Math.PI * 2, M = window.TMAP, FONT = '"Kaisei Decol","Hiragino Mincho ProN","Noto Serif JP",serif';
const COL = ['#ff5f8d', '#3fa9ff', '#ffb52e', '#8a6bff'];   // 席の色
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const oval = (g, x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
const poly = (g, ...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const line = (g, ...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const star = (g, x, y, r, rot = 0) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function txt(g, s, x, y, z, col, al = 'center', max) { g.font = `800 ${z}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; if (max) g.fillText(s, x, y, max); else g.fillText(s, x, y); }
function outlined(g, s, x, y, z, col, edge = 'rgba(8,14,44,.92)') { g.font = `800 ${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = z * 0.3; g.strokeStyle = edge; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }
const glow = (g, col, x, y, r, al = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.save(); g.globalAlpha *= al; g.fillStyle = q; circ(g, x, y, r); g.restore(); };

// 影の大王（ナイトランのボス）：足もとが (x, y)、背の高さ約 100*z。big＝怒って巨大化した姿
function tanuki(g, x, y, z, t = 0, big = false) {
  const k = z * 0.4 * (big ? 1.12 : 1), wv = i => Math.sin(t * 3 + i) * 5, eye = big ? '#ff6b6b' : '#ffe9a8';
  const grad = (y0, y1, ...s) => { const q = g.createLinearGradient(0, y0, 0, y1); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; };
  g.save(); g.translate(x, y + Math.sin(t * 2.4) * 4 * z); g.scale(k, k); g.lineCap = 'round';
  glow(g, big ? '#ff3a6a' : '#8a4aff', 0, -115, 170 + Math.sin(t * 5) * 8, 0.55);
  g.fillStyle = grad(-230, 0, big ? '#6a1f5a' : '#4a2a86', '#1c0e3c', '#08040f'); g.beginPath(); g.moveTo(-86, 0);
  for (let i = 0; i < 8; i++) g.quadraticCurveTo(-76 + i * 21.5, -16 + wv(i), -64 + i * 21.5, 2 + wv(i + 2) * 0.5);
  g.quadraticCurveTo(94, -120, 52, -176); g.quadraticCurveTo(0, -226, -52, -176); g.quadraticCurveTo(-94, -120, -86, 0); g.fill();
  g.strokeStyle = big ? 'rgba(255,120,160,.9)' : 'rgba(190,130,255,.85)'; g.lineWidth = 5; g.stroke();
  g.fillStyle = grad(-250, -186, '#fff0b0', '#e0a83a', '#9a6a1c'); poly(g, -42, -188, -52, -238, -24, -214, 0, -252, 24, -214, 52, -238, 42, -188);
  g.fillStyle = '#ff5f8d'; circ(g, 0, -204, 7); g.fillStyle = '#8fd3ff'; circ(g, -24, -201, 5); circ(g, 24, -201, 5);
  for (const s of [-1, 1]) {
    glow(g, big ? '#ff5a5a' : '#ffd45a', s * 22, -142, 40, 0.85);
    g.fillStyle = eye; g.beginPath(); g.moveTo(s * 40, -156); g.quadraticCurveTo(s * 24, -152, s * 7, -137); g.quadraticCurveTo(s * 20, -122, s * 37, -133); g.fill();
    g.fillStyle = '#2a0f3f'; circ(g, s * 21, -139, 4.6);
  }
  g.fillStyle = big ? '#ff9a6a' : '#7a55b8'; oval(g, 0, -99, big ? 25 : 16, big ? 17 + Math.sin(t * 9) * 3 : 6);
  if (big) { g.fillStyle = '#fff'; poly(g, -19, -110, -12, -96, -6, -113); poly(g, 19, -110, 12, -96, 6, -113); }
  g.restore();
}
// 青りんごの精：まん中が (x, y)、大きさ約 60*z
function fairy(g, x, y, z, t = 0) {
  g.save(); g.translate(x, y + Math.sin(t * 3.2) * 5 * z); g.scale(z, z);
  glow(g, '#d8ff9a', 0, 0, 44 + Math.sin(t * 4) * 4, 0.6);
  const f = Math.sin(t * 22) * 0.35; g.fillStyle = 'rgba(255,255,255,.75)'; g.strokeStyle = 'rgba(190,240,255,.9)'; g.lineWidth = 1.2;
  for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.rotate(-0.5 + f); g.beginPath(); g.ellipse(21, -9, 17, 8, -0.3, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.ellipse(17, 5, 11, 5.5, 0.5, 0, TAU); g.fill(); g.stroke(); g.restore(); }
  const q = g.createRadialGradient(-6, -8, 2, 0, 0, 22); q.addColorStop(0, '#f1ffcf'); q.addColorStop(0.6, '#b8f27a'); q.addColorStop(1, '#6cc24a'); g.fillStyle = q; oval(g, -6.5, 1, 13, 15); oval(g, 6.5, 1, 13, 15);
  g.strokeStyle = '#7a4a10'; g.lineWidth = 2.6; g.lineCap = 'round'; line(g, 0, -12, 3, -21); g.fillStyle = '#4fae3c'; oval(g, 11, -19, 8, 3.8, -0.4);
  g.fillStyle = '#2a3a1a'; oval(g, -6, 0, 2, 2.8); oval(g, 6, 0, 2, 2.8); g.strokeStyle = '#2a3a1a'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 4, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); g.fillStyle = 'rgba(255,140,170,.55)'; oval(g, -11, 5, 3.4, 2.2); oval(g, 11, 5, 3.4, 2.2);
  g.fillStyle = '#fff6a8'; for (let i = 0; i < 4; i++) { const a = t * 1.7 + i * TAU / 4, r = 30 + Math.sin(t * 3 + i) * 4; star(g, Math.cos(a) * r, Math.sin(a) * r * 0.6 - 2, 3.4 + (i % 2), a); }
  g.restore();
}
// 乗り物：まん中が (x, y)、横幅約 100*z
function ship(g, x, y, z, t = 0) {
  g.save(); g.translate(x, y + Math.sin(t * 2.2) * 2.5 * z); g.rotate(Math.sin(t * 1.6) * 0.035); g.scale(z, z);
  g.fillStyle = '#1c2a66'; poly(g, -50, 2, 54, 2, 44, 20, -42, 20); g.fillStyle = '#ffd34a'; g.fillRect(-49, 2, 102, 3.4); g.fillStyle = '#e8344f'; g.fillRect(-43, 15, 87, 3);
  g.fillStyle = '#fffdf5'; rr(g, -40, -13, 78, 15, 4); g.fill(); rr(g, -30, -25, 56, 13, 4); g.fill();
  g.fillStyle = '#ffd34a'; for (let i = 0; i < 9; i++) circ(g, -33 + i * 8, -5.5, 2.2); for (let i = 0; i < 6; i++) circ(g, -23 + i * 8.4, -18.5, 2);
  for (const fx of [-12, 10]) { g.fillStyle = '#e8344f'; rr(g, fx - 6, -42, 12, 18, 3); g.fill(); g.fillStyle = '#1c2a66'; g.fillRect(fx - 6, -42, 12, 4.5); g.fillStyle = 'rgba(255,255,255,.55)'; circ(g, fx + 3 + Math.sin(t * 2 + fx) * 2, -49 - (t * 9 + fx) % 9, 4); }
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.4; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const wx = -46 + i * 30 + (t * 14) % 30; g.beginPath(); g.arc(wx, 23, 7, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  g.restore();
}
function train(g, x, y, z, t = 0) {
  g.save(); g.translate(x, y); g.scale(z, z);
  g.fillStyle = 'rgba(0,0,0,.28)'; oval(g, 0, 14, 50, 5);
  g.fillStyle = '#fdfdff'; g.beginPath(); g.moveTo(-48, 10); g.lineTo(-48, -8); g.quadraticCurveTo(-48, -14, -40, -14); g.lineTo(18, -14); g.quadraticCurveTo(40, -12, 54, 6); g.quadraticCurveTo(55, 10, 50, 10); g.closePath(); g.fill();
  g.fillStyle = '#2f6fe0'; g.fillRect(-48, 1, 100, 4); g.fillStyle = '#7ad0ff'; g.fillRect(-48, 5, 98, 1.6);
  g.fillStyle = '#24307a'; for (let i = 0; i < 6; i++) { rr(g, -43 + i * 10.5, -9, 7.5, 6.5, 1.6); g.fill(); } g.beginPath(); g.moveTo(22, -10); g.quadraticCurveTo(34, -9, 41, -1); g.lineTo(26, -1); g.closePath(); g.fill();
  g.fillStyle = '#ffe27a'; circ(g, 50, 6, 2.2); g.fillStyle = '#3b2d22'; for (const wx of [-36, -22, 12, 28]) circ(g, wx, 11, 3.4);
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const lx = -60 - ((t * 60 + i * 13) % 26); line(g, lx, -8 + i * 8, lx - 14, -8 + i * 8); }
  g.restore();
}
function plane(g, x, y, z, t = 0) {
  g.save(); g.translate(x, y + Math.sin(t * 3) * 2 * z); g.rotate(-0.1); g.scale(z, z);
  g.fillStyle = '#3fa9ff'; poly(g, -44, -4, -54, -24, -42, -24, -30, -5); g.fillStyle = '#fdfdff'; g.beginPath(); g.moveTo(-48, 2); g.quadraticCurveTo(-48, -7, -36, -7); g.lineTo(26, -7); g.quadraticCurveTo(50, -4, 52, 2); g.quadraticCurveTo(48, 8, 26, 8); g.lineTo(-38, 8); g.quadraticCurveTo(-48, 8, -48, 2); g.fill();
  g.fillStyle = '#c9d6f2'; poly(g, -10, 2, 14, 2, -4, 26, -16, 26); g.fillStyle = '#e4ecff'; poly(g, -6, -6, 8, -6, 0, -20, -8, -20);
  g.fillStyle = '#24307a'; for (let i = 0; i < 7; i++) circ(g, -28 + i * 8, -1.5, 1.9); g.beginPath(); g.moveTo(34, -4.5); g.quadraticCurveTo(44, -3, 47, 0); g.lineTo(34, 0); g.closePath(); g.fill(); g.fillStyle = '#ff5f8d'; g.fillRect(-46, 3, 80, 1.8);
  g.restore();
}
function balloon(g, x, y, z, t = 0) {
  g.save(); g.translate(x, y + Math.sin(t * 2) * 3 * z); g.scale(z, z);
  const cols = ['#ff8fb1', '#ffe27a', '#9be15d', '#8fd3ff', '#d6a8ff']; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1;
  cols.forEach((c, i) => { const a = -1.05 + i * 0.52, bx = Math.sin(a) * 26, by = -34 - Math.cos(a) * 14 + Math.sin(t * 2.4 + i) * 2; line(g, 0, 6, bx, by + 12); g.fillStyle = c; oval(g, bx, by, 10, 12.5); g.fillStyle = 'rgba(255,255,255,.5)'; oval(g, bx - 3, by - 4, 2.6, 3.6); });
  g.restore();
}
// 小さな絵（知らせの札や、えらぶ窓にそえる）。まん中が (x, y)、大きさ約 80*z
const ART = {
  fairy: (g, t) => fairy(g, 0, 2, 1.25, t), ship: (g, t) => ship(g, 0, 14, 1.05, t), train: (g, t) => train(g, 0, 4, 1.05, t), plane: (g, t) => plane(g, 0, 0, 1.05, t), balloon: (g, t) => balloon(g, 0, 30, 1.3, t),
  king: (g, t) => tanuki(g, 0, 46, 0.86, t),
  isle(g, t) { g.fillStyle = 'rgba(143,230,255,.55)'; oval(g, 0, 27, 52, 12); g.fillStyle = '#fff1c4'; oval(g, 0, 21, 40, 11); g.fillStyle = '#58b868'; oval(g, -6, 15, 23, 8); palm(g, -14, 15, 42, t); palm(g, 15, 17, 31, t); g.fillStyle = '#ffe27a'; circ(g, 32, -24, 9); g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) star(g, -38 + i * 15, -28 + Math.sin(t * 3 + i) * 3, 3.2, t + i); },
  club0: (g, t) => clubCard(g, t, 0), club1: (g, t) => clubCard(g, t, 1), club2: (g, t) => clubCard(g, t, 2), club3: (g, t) => clubCard(g, t, 3), club4: (g, t) => clubCard(g, t, 4),
  coin(g, t) { for (let i = 0; i < 5; i++) { const y = 26 - i * 9, w = Math.sin(t * 5 + i) * 0.8; g.fillStyle = '#c79a24'; oval(g, w, y + 4, 25, 8); g.fillStyle = '#ffe27a'; oval(g, w, y, 25, 8); g.fillStyle = '#fff6c8'; oval(g, w - 8, y - 2, 8, 2.4); } g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) star(g, -34 + i * 34, -28 + Math.sin(t * 4 + i * 2) * 6, 6 - i, t + i); },
  note(g, t) { g.save(); g.rotate(Math.sin(t * 4) * 0.1); g.fillStyle = '#63c24a'; oval(g, -17, 22, 12, 9, -0.3); oval(g, 19, 14, 12, 9, -0.3); g.fillRect(-8, -28, 5, 50); g.fillRect(28, -36, 5, 50); poly(g, -8, -28, 33, -36, 33, -22, -8, -14); g.fillStyle = '#b8f27a'; oval(g, -20, 19, 4, 2.6, -0.3); oval(g, 16, 11, 4, 2.6, -0.3); g.restore(); g.fillStyle = '#ffe27a'; star(g, -36, -22 + Math.sin(t * 5) * 4, 6, t); star(g, 40, 30 + Math.cos(t * 5) * 4, 5, -t); },
  wand(g, t) { g.save(); g.rotate(-0.5 + Math.sin(t * 3) * 0.12); g.fillStyle = '#7a55b8'; rr(g, -3.5, -6, 7, 50, 3); g.fill(); g.fillStyle = '#ffe27a'; star(g, 0, -20, 22, Math.sin(t * 2) * 0.2); g.fillStyle = '#fffbe0'; star(g, 0, -20, 10, 0); g.restore(); g.fillStyle = '#ffb8ec'; for (let i = 0; i < 6; i++) { const a = t * 2 + i * TAU / 6, r = 34 + Math.sin(t * 5 + i) * 6; star(g, Math.cos(a) * r - 8, Math.sin(a) * r * 0.7 - 8, 3.5 + (i % 3), a); } },
  stamp(g, t) { g.save(); g.rotate(-0.16); g.strokeStyle = '#e8344f'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 32, 0, TAU); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.stroke(); g.fillStyle = '#e8344f'; g.fillRect(-21, -4, 42, 2.4); poly(g, -14, -8, 0, -22, 14, -8); g.fillRect(-10, -8, 20, 4); g.fillRect(-12, 4, 24, 12); g.fillStyle = '#fffdf5'; g.fillRect(-3, 8, 6, 8); g.restore(); },
  lantern(g, t) { glow(g, '#ffd45a', 0, 4, 50 + Math.sin(t * 5) * 4, 0.7); g.fillStyle = '#3b2d22'; rr(g, -12, -30, 24, 8, 3); g.fill(); rr(g, -12, 24, 24, 7, 3); g.fill(); g.strokeStyle = '#3b2d22'; g.lineWidth = 3; g.beginPath(); g.arc(0, -32, 9, Math.PI, TAU); g.stroke(); g.fillStyle = '#ffe9a8'; rr(g, -16, -23, 32, 48, 9); g.fill(); g.fillStyle = '#ffb52e'; oval(g, 0, 6 + Math.sin(t * 9) * 1.5, 6, 11); g.fillStyle = '#fff6c8'; oval(g, 0, 9, 3, 6); },
  quest(g, t) { g.save(); g.rotate(Math.sin(t * 3) * 0.08); g.scale(1 + Math.sin(t * 6) * 0.03, 1); glow(g, '#c79aff', 0, 0, 52, 0.6); g.fillStyle = '#8a4ad8'; circ(g, 0, 0, 34); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.stroke(); txt(g, '？', 0, 2, 44, '#fff'); g.restore(); },
  game(g, t) { g.save(); g.rotate(Math.sin(t * 3) * 0.06); glow(g, '#9bf0b0', 0, 0, 52, 0.6); g.fillStyle = '#2fae6a'; circ(g, 0, 0, 34); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.stroke(); g.fillStyle = '#fff36a'; star(g, 0, 0, 22, t); g.restore(); },
  gift(g, t) { const b = Math.abs(Math.sin(t * 4)) * 4; g.fillStyle = '#ff5f8d'; rr(g, -28, -8 - b, 56, 40, 5); g.fill(); g.fillStyle = '#ff8fb1'; rr(g, -32, -20 - b, 64, 14, 4); g.fill(); g.fillStyle = '#ffe27a'; g.fillRect(-5, -20 - b, 10, 52); oval(g, -11, -26 - b, 11, 6, 0.4); oval(g, 11, -26 - b, 11, 6, -0.4); },
  moon(g, t) { glow(g, '#fff3b0', 0, 0, 56, 0.5); g.fillStyle = '#ffe9a8'; circ(g, 0, 0, 30); g.fillStyle = '#fffdf5'; g.globalCompositeOperation = 'destination-out'; circ(g, 13, -9, 25); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) star(g, 26 + rnd(i) * 22 - 6, -30 + i * 17, 3 + rnd(i + 5) * 3, t + i); },
};
function art(g, kind, x, y, z, t) { if (kind.startsWith('big-')) { window.AOYUME.art(g, kind.slice(4), x, y + 50 * z, z * 0.82, t, 1); return; } const f = ART[kind]; if (!f) return; g.save(); g.translate(x, y); g.scale(z, z); f(g, t); g.restore(); }
// たからばこ：open＝開いた度合い（0〜1）、what＝中身（gold / card / imp）
function chest(g, x, y, z, open, what, t) {
  g.save(); g.translate(x, y); g.scale(z, z);
  if (open > 0.3 && what) { glow(g, what === 'imp' ? '#a55cff' : '#ffe27a', 0, -22, 46, open); g.save(); g.translate(0, -26 - open * 14); g.scale(open, open); if (what === 'gold') { g.fillStyle = '#ffe27a'; for (let i = 0; i < 5; i++) oval(g, -14 + i * 7, 4 - (i % 2) * 7, 8, 8); g.fillStyle = '#fff6c8'; star(g, 0, -12, 7, t); } else if (what === 'card') { g.rotate(Math.sin(t * 4) * 0.15); g.fillStyle = '#ffc93c'; rr(g, -11, -16, 22, 30, 4); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#ff6b8b'; circ(g, 0, -1, 6); } else tanuki(g, 0, 18, 0.34, t); g.restore(); }
  g.fillStyle = '#8a5a2a'; rr(g, -30, -8, 60, 34, 5); g.fill(); g.fillStyle = '#ffd34a'; g.fillRect(-30, 2, 60, 5); g.fillRect(-4, -8, 8, 34); g.fillStyle = '#5a3a18'; circ(g, 0, 6, 4.5);
  g.save(); g.translate(-30, -8); g.rotate(-open * 1.25); g.fillStyle = '#a8703a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -10); g.quadraticCurveTo(30, -26, 60, -10); g.lineTo(60, 0); g.closePath(); g.fill(); g.fillStyle = '#ffd34a'; g.fillRect(26, -19, 8, 19); g.restore();
  g.restore();
}

// ---------- 地図 ----------
const SEASON = m => m >= 3 && m <= 5 ? 0 : m === 6 ? 1 : m >= 7 && m <= 9 ? 2 : m === 10 || m === 11 ? 3 : 4;   // 春・梅雨・夏・秋・冬
const LANDC = [['#74b47e', '#4f9f66', '#49a06a'], ['#3f8a66', '#3a8560', '#3f9068'], ['#3aa05a', '#2f9a55', '#35a860'], ['#c47d3e', '#a8924a', '#5a9a58'], ['#f0f5fb', '#b9cfc4', '#4f9a66']];
const SEAC = [['#0d2250', '#123a72'], ['#0e1e46', '#17345f'], ['#0a2a66', '#0f4a8a'], ['#161f4c', '#1c3566'], ['#0b1a3e', '#122c5a']];
function sea(g, W, H, se) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, SEAC[se][0]); q.addColorStop(1, SEAC[se][1]); g.fillStyle = q; g.fillRect(0, 0, W, H); }
function path(g, pts) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); }
function waves(g, cam, W, H, t) {                    // 海のさざ波
  const step = 150, x0 = Math.floor((cam.x - W / cam.z) / step), x1 = Math.ceil((cam.x + W / cam.z) / step), y0 = Math.floor((cam.y - H / cam.z) / step), y1 = Math.ceil((cam.y + H / cam.z) / step); if ((x1 - x0) * (y1 - y0) > 500) return;
  g.lineCap = 'round'; g.lineWidth = 2.6;
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const k = i * 37 + j * 91, a = 0.1 + 0.1 * Math.sin(t * 1.3 + k), x = i * step + rnd(k) * 110 + Math.sin(t * 0.6 + k) * 8, y = j * step + rnd(k + 9) * 110; g.strokeStyle = `rgba(170,225,255,${a})`; g.beginPath(); g.arc(x, y, 11, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); g.beginPath(); g.arc(x + 20, y, 11, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
}
// 陸の形は、海岸線を作る道具（tools/land.js）が、駅・マス・線路の下が必ず陸になるように作ってある。形は一度だけ用意する
let LANDP = null;
function landPath() {
  if (LANDP) return LANDP; const mk = polys => { const p = new Path2D(); for (const a of polys) { a.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); } return p; };
  return (LANDP = { land: mk(M.land), far: mk(M.far || []), lake: mk([M.lake]) });
}
const FARC = ['#3c5a6c', '#34505f', '#356073', '#4a5560', '#5d7186'];                          // まわりの国の陸（日本より目立たない色。名前は出さない）
function land(g, t, se) {
  g.lineJoin = 'round'; g.lineCap = 'round'; const c = LANDC[se], q = g.createLinearGradient(0, 150, 0, 2500); q.addColorStop(0, c[0]); q.addColorStop(0.55, c[1]); q.addColorStop(1, c[2]);
  const P = landPath(), edge = se === 4 ? '#ffffff' : '#c7f2b4';
  g.fillStyle = FARC[se]; g.fill(P.far); g.strokeStyle = 'rgba(190,220,235,.22)'; g.lineWidth = 3; g.stroke(P.far);
  g.strokeStyle = 'rgba(140,215,255,.2)'; g.lineWidth = 28; g.stroke(P.land);                  // 浅い海
  g.strokeStyle = edge; g.lineWidth = 6; g.stroke(P.land);                                     // 海岸線（内側は、あとで陸の色がかぶさる）
  g.fillStyle = q; g.fill(P.land);                                                             // 陸の中の水（入り江）は、輪の向きが逆なので ぬけて見える
  g.fillStyle = '#2a6fb0'; g.fill(P.lake); g.strokeStyle = 'rgba(200,235,255,.5)'; g.lineWidth = 2; g.stroke(P.lake);
  const F = M.stations[M.byName['福井']]; glow(g, '#ffe27a', F.x, F.y, 280, 0.34);
  const word = (s, lon, lat, z) => { const [x, y] = M.proj(lon, lat); txt(g, s, x, y, z, se === 4 ? 'rgba(60,90,120,.34)' : 'rgba(235,255,225,.38)'); };
  word('北海道', 143.0, 43.35, 56); word('東北', 141.2, 39.2, 48); word('関東', 140.15, 36.05, 34); word('中部', 138.0, 35.6, 36); word('近畿', 135.6, 34.25, 34); word('中国', 132.9, 34.85, 40); word('四国', 133.4, 34.0, 36); word('九州', 131.0, 32.4, 42); txt(g, '福井', 672, 1348, 62, se === 4 ? 'rgba(60,90,120,.34)' : 'rgba(235,255,225,.38)');   // 福井だけは、船の通り道をよけて置く
  const sw = (s, lon, lat, z) => { const [x, y] = M.proj(lon, lat); txt(g, s, x, y, z, 'rgba(190,225,255,.3)'); }; sw('日本海', 133.6, 38.6, 64); sw('太平洋', 136.4, 31.9, 70); sw('沖縄', 129.9, 30.0, 34);
}
// 夢の国の島：魔法の光につつまれている
const RAINBOW = ['#ff8fb1', '#ffb36b', '#ffe27a', '#9be15d', '#8fd3ff', '#d6a8ff'];
// 夢の国の各エリアの背景：駅のうしろに、そのエリアらしい景色を大きく描く（線路やマスの下。人物の絵は描かない）
const palm = (g, x, y, h, t) => { const s = Math.sin(t * 1.3 + x) * 2; g.strokeStyle = '#8a5a2a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 5, y - h * 0.5, x + 3, y - h); g.stroke(); g.strokeStyle = '#3fae5a'; g.lineWidth = 4; for (const a of [-2.7, -2.1, -1.3, -0.6, 0]) { g.beginPath(); g.moveTo(x + 3, y - h); g.quadraticCurveTo(x + 3 + Math.cos(a) * 12, y - h + Math.sin(a) * 12 - 6, x + 3 + Math.cos(a) * 21 + s, y - h + Math.sin(a) * 15 + 5); g.stroke(); } };
const boat = (g, x, y, z, hull, sail1, sail2, flag) => { g.save(); g.translate(x, y); g.scale(z, z); g.fillStyle = hull; poly(g, -24, 0, 24, 0, 16, 12, -16, 12); g.fillRect(-1.4, -40, 2.8, 40); g.fillStyle = sail1; poly(g, 2, -38, 2, -6, 24, -8); g.fillStyle = sail2; poly(g, -2, -32, -2, -6, -18, -8); g.fillStyle = flag; poly(g, -1.4, -40, -1.4, -47, 9, -43.5); g.restore(); };
const DREAMBG = {
  '夢の国ゲート'(g, t) {
    g.fillStyle = '#ffe9f6'; g.fillRect(-48, -54, 12, 62); g.fillRect(36, -54, 12, 62); g.strokeStyle = '#ff8fc8'; g.lineWidth = 10; g.beginPath(); g.arc(0, -52, 42, Math.PI, 0); g.stroke(); g.strokeStyle = '#fff6a8'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, -52, 42, Math.PI, 0); g.stroke();
    RAINBOW.forEach((c, i) => { const a = Math.PI + (i + 0.5) * Math.PI / 6, x = Math.cos(a) * 34, y = -52 + Math.sin(a) * 34; g.fillStyle = c; poly(g, x - 4.4, y, x + 4.4, y, x, y + 10); });
    [[-62, '#ff8fb1'], [-52, '#8fd3ff'], [60, '#ffe27a'], [52, '#9be15d']].forEach(([x, c], k) => { const y = -70 + Math.sin(t * 1.5 + k) * 3 - (k % 2) * 12; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; line(g, x, y + 8, x < 0 ? -44 : 44, -30); g.fillStyle = c; oval(g, x, y, 7.4, 9); });
    g.fillStyle = '#fff6a8'; star(g, 0, -102, 9, t * 0.5);
  },
  'おもちゃの街'(g, t) {
    for (const [x, y, s, c] of [[-56, -22, 28, '#ff6b8b'], [-28, -22, 28, '#5b8cff'], [30, -22, 28, '#ffd34a'], [-42, -50, 28, '#9be15d'], [34, -46, 24, '#b38cff']]) { g.fillStyle = c; rr(g, x, y, s, s, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 4, y + 4, s - 8, 4); }
    g.fillStyle = '#ff8a3d'; poly(g, -44, -50, -12, -50, -28, -74); g.fillStyle = '#ff6b8b'; poly(g, 32, -46, 60, -46, 46, -66);
    g.save(); g.translate(72, -10); g.rotate(t * 0.6); g.fillStyle = '#fff'; circ(g, 0, 0, 11); for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff6b8b', '#5b8cff', '#ffd34a'][i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 11, i * TAU / 3, i * TAU / 3 + 1); g.closePath(); g.fill(); } g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = 2; line(g, -72, 6, -72, -40); g.save(); g.translate(-72, -40); g.rotate(t * 2); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.fillStyle = RAINBOW[i]; poly(g, 0, 0, 12, -4, 10, 6); } g.restore();
  },
  'おとぎの森'(g, t) {
    for (const [x, h, r, c] of [[-46, -40, 25, '#2f9a5a'], [42, -46, 28, '#3aa866'], [-6, -70, 23, '#4fbf7a']]) { g.fillStyle = '#7a4a2a'; g.fillRect(x - 4, h, 8, 6 - h); g.fillStyle = c; circ(g, x, h - 6, r); g.fillStyle = 'rgba(255,255,255,.18)'; circ(g, x - r * 0.3, h - 6 - r * 0.3, r * 0.45); }
    g.fillStyle = '#fff6e0'; g.fillRect(64, -14, 9, 18); g.fillStyle = '#ff5a6e'; g.beginPath(); g.arc(68.5, -14, 15, Math.PI, 0); g.closePath(); g.fill(); g.fillStyle = '#fff'; circ(g, 62, -21, 2.6); circ(g, 71, -24, 3); circ(g, 77, -17, 2.2);
    for (let i = 0; i < 6; i++) { const a = t * 0.8 + i * 1.3; g.fillStyle = `rgba(255,246,168,${0.5 + 0.5 * Math.sin(t * 3 + i)})`; circ(g, Math.cos(a) * 52 + (i - 2) * 6, -52 + Math.sin(a * 1.3) * 24, 2.4); }
  },
  '未来の港'(g, t) {
    g.fillStyle = 'rgba(140,220,255,.55)'; g.beginPath(); g.arc(-42, 4, 32, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.6; g.beginPath(); g.arc(-42, 4, 32, Math.PI, 0); g.stroke(); g.beginPath(); g.ellipse(-42, 4, 15, 32, 0, Math.PI, 0); g.stroke();
    g.fillStyle = '#ffb86b'; circ(g, -14, -78, 12); g.strokeStyle = '#fff6a8'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(-14, -78, 21, 5.4, -0.35, 0, TAU); g.stroke();
    g.save(); g.translate(46, -48 + Math.sin(t * 2) * 2.4); g.fillStyle = `rgba(255,200,90,${0.6 + 0.4 * Math.sin(t * 12)})`; poly(g, -6, 16, 0, 32 + Math.sin(t * 14) * 3, 6, 16); g.fillStyle = '#f4f6ff'; g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(14, -12, 10, 16); g.lineTo(-10, 16); g.quadraticCurveTo(-14, -12, 0, -36); g.fill(); g.fillStyle = '#ff5a6e'; poly(g, -10, 4, -21, 21, -10, 16); poly(g, 10, 4, 21, 21, 10, 16); g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(7.4, -25, 8.8, -17); g.lineTo(-8.8, -17); g.quadraticCurveTo(-7.4, -25, 0, -36); g.fill(); g.fillStyle = '#5bc8ff'; circ(g, 0, -4, 5.4); g.restore();
  },
  '砂漠の宮殿'(g, t) {
    const dome = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * 1.5, y - r * 1.1, x - r * 0.3, y - r * 1.3, x, y - r * 2); g.bezierCurveTo(x + r * 0.3, y - r * 1.3, x + r * 1.5, y - r * 1.1, x + r, y); g.closePath(); g.fill(); g.fillStyle = '#fff6a8'; circ(g, x, y - r * 2 - 2, 2.4); };
    g.fillStyle = '#ffe0a0'; g.fillRect(-44, -34, 88, 42); g.fillRect(-60, -52, 14, 60); g.fillRect(46, -52, 14, 60); g.fillStyle = 'rgba(190,130,60,.35)'; for (const x of [-30, -10, 10, 30]) { g.beginPath(); g.arc(x, -12, 6, Math.PI, 0); g.lineTo(x + 6, -4); g.lineTo(x - 6, -4); g.fill(); }
    dome(0, -34, 23, '#5bc8e8'); dome(-53, -52, 9.5, '#ff8fb1'); dome(53, -52, 9.5, '#ff8fb1'); palm(g, 80, 8, 46, t); palm(g, -80, 8, 36, t);
  },
  '人魚のラグーン'(g, t) {
    g.fillStyle = 'rgba(90,205,240,.55)'; oval(g, 0, -4, 70, 30); g.fillStyle = 'rgba(210,248,255,.35)'; oval(g, -16, -14, 32, 9);
    g.save(); g.translate(-48, -36); g.fillStyle = '#ffc8e0'; g.beginPath(); g.arc(0, 8, 24, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,130,180,.7)'; g.lineWidth = 1.6; for (let i = -3; i <= 3; i++) line(g, 0, 8, i * 7, -13 + Math.abs(i) * 3.2); g.fillStyle = '#fff'; circ(g, 0, 5, 4.6); g.restore();
    g.strokeStyle = '#ff7a9a'; g.lineWidth = 4.4; g.lineCap = 'round'; line(g, 52, 4, 52, -22); line(g, 52, -8, 42, -24); line(g, 52, -12, 62, -28); line(g, 52, -22, 48, -36); g.strokeStyle = '#ffb04a'; line(g, 70, 4, 70, -14); line(g, 70, -6, 78, -18);
    for (let i = 0; i < 6; i++) { const u = (t * 0.25 + i / 6) % 1; g.strokeStyle = `rgba(255,255,255,${0.85 * (1 - u)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(-14 + i * 10 + Math.sin(t * 2 + i) * 3, -12 - u * 56, 2 + i % 3, 0, TAU); g.stroke(); }
  },
  '火山の島'(g, t) {
    glow(g, '#ff7a3d', 0, -64, 48 + Math.sin(t * 3) * 5, 0.5); g.fillStyle = '#6a4a4a'; g.beginPath(); g.moveTo(-74, 8); g.quadraticCurveTo(-30, -14, -15, -64); g.lineTo(15, -64); g.quadraticCurveTo(30, -14, 74, 8); g.closePath(); g.fill();
    g.fillStyle = '#ff6b3d'; poly(g, -15, -64, -9, -51, -3, -59, 4, -46, 9, -57, 15, -64); g.strokeStyle = '#ffb04a'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(4, -46); g.quadraticCurveTo(10, -26, 26, -10); g.stroke(); g.beginPath(); g.moveTo(-9, -51); g.quadraticCurveTo(-16, -32, -30, -20); g.stroke();
    g.fillStyle = 'rgba(235,225,240,.55)'; circ(g, 3 + Math.sin(t) * 3, -76, 8.5); circ(g, 10 + Math.sin(t * 0.8) * 4, -91, 11.5); circ(g, 5 + Math.sin(t * 0.6) * 5, -108, 14);
    for (let i = 0; i < 4; i++) { const u = (t * 0.7 + i / 4) % 1; g.fillStyle = `rgba(255,190,90,${1 - u})`; circ(g, (i - 1.5) * 9 * (1 + u), -66 - Math.sin(u * Math.PI) * 22, 2.2); }
  },
  '西部の鉱山町'(g, t) {
    g.fillStyle = 'rgba(255,210,120,.6)'; circ(g, 70, -70, 12);
    g.fillStyle = '#d9663a'; poly(g, -70, 8, -62, -42, -36, -46, -30, 8); poly(g, -24, 8, -18, -68, 12, -70, 20, 8); g.fillStyle = '#b84a2a'; poly(g, -36, -46, -30, 8, -39, 8, -43, -43); poly(g, 12, -70, 20, 8, 9, 8, 5, -64); g.fillStyle = 'rgba(255,220,180,.35)'; g.fillRect(-61, -31, 22, 3); g.fillRect(-18, -50, 26, 3); g.fillRect(-19, -30, 29, 3);
    g.strokeStyle = '#3f9a5a'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; line(g, 50, 6, 50, -36); g.lineWidth = 5; line(g, 50, -10, 38, -10, 38, -23); line(g, 50, -19, 62, -19, 62, -32);
    g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; line(g, -78, 8, -2, 8); for (let x = -74; x < -4; x += 9) line(g, x, 5, x, 11);
  },
  '冒険の入り江'(g, t) {
    g.fillStyle = 'rgba(90,205,240,.5)'; oval(g, -32, 2, 48, 17); g.save(); g.translate(-36, -8); g.rotate(Math.sin(t * 1.4) * 0.05); boat(g, 0, 0, 1, '#6a4028', '#fff6e0', '#e8344f', '#2a1f4a'); g.restore();
    palm(g, 44, 8, 56, t); palm(g, 66, 8, 40, t); g.fillStyle = '#2f9a5a'; oval(g, 54, 6, 26, 8);
  },
  'お城の広場'(g, t) {
    [[-60, -96, '#ff8fb1'], [6, -134, '#fff6a8'], [62, -90, '#8fd3ff']].forEach(([x, y, c], k) => { const u = (t * 0.45 + k / 3) % 1, r = 8 + u * 36; g.globalAlpha = Math.max(0, 1 - u) * 0.9; g.strokeStyle = c; g.lineWidth = 2.4; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line(g, x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, x + Math.cos(a) * r, y + Math.sin(a) * r); } }); g.globalAlpha = 1;
  },
  '氷の王国'(g, t) {
    const sp = (x, w, h, c) => { g.fillStyle = c; poly(g, x - w, 8, x, h, x + w, 8); g.fillStyle = 'rgba(255,255,255,.45)'; poly(g, x - w * 0.25, 8, x, h, x + w * 0.2, 8); };
    sp(-62, 10, -32, '#a8e2ff'); sp(62, 11, -38, '#a8e2ff'); sp(-38, 17, -56, '#8fd8ff'); sp(36, 19, -66, '#8fd8ff'); sp(-4, 21, -98, '#b8ecff');
    for (let i = 0; i < 7; i++) { const u = (t * 0.12 + i / 7) % 1; g.fillStyle = `rgba(255,255,255,${0.95 - u * 0.5})`; circ(g, -66 + i * 22 + Math.sin(t + i) * 5, -106 + u * 108, 2.2); }
  },
  'ランタンの塔'(g, t) {
    g.fillStyle = '#cdb8e8'; poly(g, -34, 8, -31, -72, -19, -72, -16, 8); g.fillStyle = '#e8d8ff'; g.fillRect(-37, -88, 24, 17); g.fillStyle = '#8a5ad0'; poly(g, -40, -88, -25, -114, -10, -88); g.fillStyle = '#ffe27a'; g.fillRect(-28, -84, 6, 9);
    for (let i = 0; i < 8; i++) { const u = (t * 0.1 + i / 8) % 1, x = -6 + i * 12 + Math.sin(t * 0.7 + i) * 6, y = -6 - u * 108; glow(g, '#ffb04a', x, y, 10, 0.6 * (1 - u * 0.6)); g.fillStyle = `rgba(255,214,120,${1 - u * 0.5})`; rr(g, x - 3.2, y - 4.4, 6.4, 8.8, 2); g.fill(); }
  },
  '永遠の子どもの島'(g, t) {
    glow(g, '#fff6c8', -34, -70, 46, 0.45); g.fillStyle = '#fff3c0'; circ(g, -34, -70, 25); boat(g, -34 + Math.sin(t * 0.5) * 30, -66 + Math.cos(t * 0.5) * 5, 0.55, '#3a2a6a', '#3a2a6a', '#3a2a6a', '#3a2a6a');
    g.fillStyle = '#5a9a72'; g.beginPath(); g.moveTo(24, 8); g.quadraticCurveTo(34, -30, 56, -26); g.quadraticCurveTo(76, -22, 80, 8); g.closePath(); g.fill(); palm(g, 60, -22, 26, t);
    for (let i = 0; i < 6; i++) { const a = t * 1.2 - i * 0.28; g.fillStyle = `rgba(255,246,168,${0.95 - i * 0.14})`; star(g, 22 + Math.cos(a) * 34, -62 + Math.sin(a * 1.3) * 16, 3.8 - i * 0.35, a); }
  },
};
// ひみつの島：白い砂浜と、やしの木の小さな島（クルーズ船だけが立ちよる。夢の国の西の海）
function isleLand(g, x, y, t) {
  g.save(); g.translate(x, y); const w = Math.sin(t * 1.4);
  g.fillStyle = 'rgba(120,235,225,.3)'; oval(g, 0, 8, 96 + w * 2, 58 + w); g.fillStyle = 'rgba(170,246,236,.45)'; oval(g, 0, 8, 80, 47);      // 浅い海
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, 8, 71 + w * 2.5, 41 + w * 1.5, 0, 0, TAU); g.stroke();   // 波うちぎわ
  g.fillStyle = '#fff1c4'; oval(g, 0, 7, 66, 37); g.fillStyle = '#ffe6a0'; oval(g, 3, 10, 55, 28);                                          // 砂浜
  g.fillStyle = '#58b868'; oval(g, -16, -4, 34, 17); g.fillStyle = '#3f9f58'; oval(g, -24, -8, 21, 10);                                     // 緑の丘
  g.strokeStyle = '#a9743a'; g.lineWidth = 6; g.lineCap = 'butt'; line(g, 10, -26, 15, -52); g.strokeStyle = '#7d5226'; g.lineWidth = 1.4; for (let i = 0; i < 4; i++) line(g, 7.5 + i * 1.2, -29 - i * 7, 13.5 + i * 1.2, -30 - i * 7);   // 北の桟橋
  palm(g, -46, 8, 34, t); palm(g, 38, -6, 40, t); palm(g, 52, 12, 27, t);
  for (const [px, py, c] of [[-30, 26, '#ff7a8a'], [-12, 32, '#7ad0ff'], [22, 30, '#ffd65a']]) { g.strokeStyle = '#fff'; g.lineWidth = 1.3; line(g, px, py - 8, px, py + 2); g.fillStyle = c; g.beginPath(); g.arc(px, py - 8, 8, Math.PI, 0); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(px, py - 8); g.arc(px, py - 8, 8, Math.PI * 1.34, Math.PI * 1.66); g.fill(); }   // パラソル
  g.fillStyle = '#ff8fa8'; star(g, 40, 30, 3.4, 0.4); g.fillStyle = '#fff'; circ(g, -44, 20, 1.6); circ(g, 8, 36, 1.4);
  g.restore();
}
// クルーズの会員証（ランクが上がるほど、星がふえる）
const CLUBCOL = ['#8fa0d0', '#cfd8e6', '#ffd65a', '#aee9f2', '#ffc8dc'];
function clubCard(g, t, lv) {
  g.save(); g.rotate(-0.08 + Math.sin(t * 2) * 0.03); g.fillStyle = 'rgba(0,0,0,.3)'; rr(g, -40, -22, 84, 56, 8); g.fill();
  const q = g.createLinearGradient(-42, -26, 42, 30); q.addColorStop(0, '#fff'); q.addColorStop(0.4, CLUBCOL[lv]); q.addColorStop(1, '#fff'); g.fillStyle = q; rr(g, -42, -26, 84, 56, 8); g.fill(); g.strokeStyle = '#24307a'; g.lineWidth = 2; rr(g, -42, -26, 84, 56, 8); g.stroke();
  g.strokeStyle = '#24307a'; g.lineWidth = 3.2; g.lineCap = 'round'; line(g, -20, -10, -20, 16); line(g, -27, -3, -13, -3); g.beginPath(); g.arc(-20, 5, 11, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke(); g.beginPath(); g.arc(-20, -13.5, 3.2, 0, TAU); g.stroke();   // いかり
  g.fillStyle = '#9be15d'; circ(g, 18, -4, 9); g.fillStyle = '#4d9a2f'; oval(g, 22, -15, 5, 2.4, -0.6); g.fillStyle = '#24307a'; g.fillRect(4, 12, 30, 2.6); g.fillRect(4, 18, 20, 2.6);   // 青りんごの印
  g.restore(); g.fillStyle = '#ffe27a'; for (let i = 0; i < lv; i++) star(g, -8 * (lv - 1) + i * 16, -40 + Math.sin(t * 4 + i) * 2.5, 5.5, t + i);
}
// 夢の国を一周するモノレール（かざり。乗ることはできない）
let RESORT = null;
function resort() {
  if (RESORT) return RESORT; const pts = M.resort, p = new Path2D(), len = [0]; pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath();
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; len.push(len[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return (RESORT = { pts, path: p, len, total: len[pts.length] });
}
function onResort(R, d) { d = ((d % R.total) + R.total) % R.total; let i = 0; while (i < R.pts.length - 1 && R.len[i + 1] < d) i++; const a = R.pts[i], b = R.pts[(i + 1) % R.pts.length], u = (d - R.len[i]) / (R.len[i + 1] - R.len[i]); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])]; }
function resortLine(g, t) {
  const R = resort(); g.lineCap = 'butt'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(30,18,80,.45)'; g.lineWidth = 9; g.stroke(R.path); g.strokeStyle = '#dfe9ff'; g.lineWidth = 5; g.stroke(R.path); g.setLineDash([3, 10]); g.strokeStyle = '#8fb0f0'; g.lineWidth = 5; g.stroke(R.path); g.setLineDash([]);
  [['#5b8cff', 0], ['#ff8fb1', 0.5]].forEach(([c, off]) => {
    for (let j = 0; j < 4; j++) {
      const [x, y, a] = onResort(R, t * 34 + off * R.total - j * 21); g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = 'rgba(0,0,0,.3)'; rr(g, -10, -4, 20, 11, 4); g.fill(); g.fillStyle = '#fff'; rr(g, -10, -6.5, 20, 11, j === 0 ? 5.5 : 3.4); g.fill(); g.fillStyle = c; g.fillRect(-10, 0.6, 20, 2.6); g.fillStyle = '#2a2f6a'; for (const wx of [-6.4, -1.5, 3.4]) g.fillRect(wx, -4.4, 3.4, 3.6);
      if (j === 0) { g.fillStyle = '#fff6a8'; circ(g, 9, -1, 1.6); } g.restore();
    }
  });
}
function dreamLand(g, t) {
  const [cx, cy] = M.dreamAt; path(g, M.dream); g.strokeStyle = `rgba(255,170,240,${0.22 + 0.08 * Math.sin(t * 2)})`; g.lineWidth = 34; g.stroke();
  const q = g.createRadialGradient(cx, cy, 30, cx, cy, 440); q.addColorStop(0, '#b78cff'); q.addColorStop(0.45, '#7a52d0'); q.addColorStop(1, '#4a2f9a'); g.fillStyle = q; g.fill(); g.strokeStyle = '#ffd9f6'; g.lineWidth = 3.4; g.stroke();
  g.lineWidth = 7; RAINBOW.forEach((c, i) => { g.strokeStyle = c; g.globalAlpha = 0.3; g.beginPath(); g.arc(cx, cy + 40, 250 - i * 7, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }); g.globalAlpha = 1;
  for (let i = 0; i < 26; i++) { const a = rnd(i) * TAU, r = 60 + rnd(i + 40) * 420, al = 0.35 + 0.65 * Math.abs(Math.sin(t * (1 + rnd(i + 3)) + i)); g.globalAlpha = al; g.fillStyle = i % 3 ? '#fff6c8' : '#ffc8f0'; star(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.5 + rnd(i + 7) * 4, t * 0.6 + i); } g.globalAlpha = 1;
  txt(g, '夢の国', cx + 250, cy - 330, 54, 'rgba(255,225,250,.5)');
  for (const st of M.stations) if (st.dream && DREAMBG[st.name]) { g.save(); g.translate(st.x, st.y); g.globalAlpha = 0.93; DREAMBG[st.name](g, t); g.restore(); }
  resortLine(g, t);
}
function rail(g, t, air, way, z) {
  g.lineCap = 'round'; const w = Math.min(2.3, Math.max(1, 0.46 / z));   // 版31：線路に明るいふちをつけて、引いた地図でも細くなりすぎないようにする
  if (air) for (const [a, b] of M.portLinks) { const p = M.nodes[a], q = M.nodes[b]; g.strokeStyle = '#1a2a52'; g.lineWidth = 10; line(g, p.x, p.y, q.x, q.y); g.strokeStyle = '#8fd8ff'; g.lineWidth = 5; line(g, p.x, p.y, q.x, q.y); }   // 駅から空港への道（空色）
  if (air) for (const [a, b] of M.martLinks) { const p = M.nodes[a], q = M.nodes[b]; g.strokeStyle = '#4a2a10'; g.lineWidth = 10; line(g, p.x, p.y, q.x, q.y); g.strokeStyle = '#ffc93c'; g.lineWidth = 5; line(g, p.x, p.y, q.x, q.y); }   // 駅からカード売り場への道（山吹色）
  for (const [a, b] of M.shinLinks) { const p = M.nodes[a], q = M.nodes[b]; g.strokeStyle = 'rgba(70,165,255,.5)'; g.lineWidth = 17 * w; line(g, p.x, p.y, q.x, q.y); }   // 新幹線の光の帯
  const all = way ? M.links.concat(M.wayLinks) : M.links;
  g.strokeStyle = 'rgba(255,249,226,.92)'; g.lineWidth = 12.5 * w; for (const [a, b, kind] of all) if (!kind) { const p = M.nodes[a], q = M.nodes[b]; line(g, p.x, p.y, q.x, q.y); }   // 線路の明るいふち（先に全部描く）
  for (const [a, b, kind] of all) {
    const p = M.nodes[a], q = M.nodes[b];
    if (kind === 1) { g.setLineDash([4, 10]); g.strokeStyle = 'rgba(190,235,255,.9)'; g.lineWidth = 4; line(g, p.x, p.y, q.x, q.y); g.setLineDash([]); }
    else if (kind === 2) { g.strokeStyle = 'rgba(255,200,245,.5)'; g.lineWidth = 9; line(g, p.x, p.y, q.x, q.y); g.setLineDash([1, 11]); g.lineDashOffset = -t * 9; g.strokeStyle = '#fff6a8'; g.lineWidth = 4.6; line(g, p.x, p.y, q.x, q.y); g.setLineDash([]); g.lineDashOffset = 0; }
    else if (kind === 3) { g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 13; line(g, p.x, p.y, q.x, q.y); g.setLineDash([9, 9]); g.lineDashOffset = -t * 14; g.strokeStyle = '#ffffff'; g.lineWidth = 3.4; line(g, p.x, p.y, q.x, q.y); g.setLineDash([]); g.lineDashOffset = 0; }
    else { g.strokeStyle = '#4b3527'; g.lineWidth = 8 * w; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); if (z > 0.4) { g.setLineDash([6, 7]); g.strokeStyle = '#f4e8c8'; g.lineWidth = 3.4; g.stroke(); g.setLineDash([]); } }
  }
}
// 富士山：地図の背景として大きく描く（線路やマスの下。雪の頂と すそ野が、マスのあいだから見える）
function fujiBig(g, x, y, t) {
  g.save(); g.translate(x, y); glow(g, '#e6eeff', 0, -96, 170, 0.34);
  const q = g.createLinearGradient(0, -140, 0, 0); q.addColorStop(0, '#93a9ff'); q.addColorStop(0.5, '#5f76dc'); q.addColorStop(0.86, 'rgba(84,104,204,.55)'); q.addColorStop(1, 'rgba(84,104,204,0)');
  g.fillStyle = q; g.beginPath(); g.moveTo(-132, 0); g.quadraticCurveTo(-58, -44, -22, -140); g.lineTo(22, -140); g.quadraticCurveTo(58, -44, 132, 0); g.closePath(); g.fill();
  g.fillStyle = 'rgba(40,52,130,.22)'; g.beginPath(); g.moveTo(22, -140); g.quadraticCurveTo(58, -44, 132, 0); g.lineTo(44, 0); g.quadraticCurveTo(30, -70, 6, -140); g.closePath(); g.fill();     // かげ
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-22, -140); g.lineTo(22, -140); g.quadraticCurveTo(31, -115, 43, -92); g.lineTo(30, -101); g.lineTo(18, -83); g.lineTo(6, -99); g.lineTo(-7, -82); g.lineTo(-19, -98); g.lineTo(-31, -85); g.lineTo(-43, -92); g.quadraticCurveTo(-31, -115, -22, -140); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2.2; g.lineCap = 'round'; line(g, -9, -80, -34, -30); line(g, 13, -78, 44, -24); line(g, 32, -86, 84, -20);
  const d = Math.sin(t * 0.22) * 12; g.fillStyle = 'rgba(255,255,255,.8)'; oval(g, -72 + d, -50, 26, 7); oval(g, -55 + d, -57, 16, 7); oval(g, 78 - d, -64, 22, 6); oval(g, 64 - d, -70, 13, 6);
  g.restore();
}
// 名所のかざり
const MARKS = {
  dino(g, t) { g.fillStyle = '#63c24a'; oval(g, -2, 5, 17, 10); poly(g, 6, 2, 12, -20, 20, -19, 17, 5); oval(g, 19, -22, 8, 5.5); poly(g, -14, 2, -34, 10, -13, 12); g.fillRect(-10, 11, 5.5, 10); g.fillRect(4, 11, 5.5, 10); g.fillStyle = '#fff'; circ(g, 21, -23, 1.8); g.fillStyle = '#2f8a3a'; for (let i = 0; i < 4; i++) poly(g, -12 + i * 7, -4, -8.5 + i * 7, -11, -5 + i * 7, -4); },
  tower(g) { g.fillStyle = '#cfe6ff'; poly(g, -6, 18, -2.2, -12, 2.2, -12, 6, 18); g.fillRect(-1, -34, 2, 24); g.fillStyle = '#8fd3ff'; oval(g, 0, -11, 7, 2.8); oval(g, 0, -4, 5.4, 2.2); },
  castle(g) { g.fillStyle = '#f4f6ff'; g.fillRect(-15, 3, 30, 13); g.fillRect(-10, -11, 20, 9); g.fillRect(-5, -23, 10, 7); g.fillStyle = '#6a7a9a'; poly(g, -20, 4, 0, -5, 20, 4); poly(g, -14, -10, 0, -18, 14, -10); poly(g, -8, -22, 0, -30, 8, -22); g.fillStyle = '#8a7a5a'; g.fillRect(-19, 16, 38, 5); },
  torii(g) { g.fillStyle = '#ff4d3d'; g.fillRect(-18, -19, 36, 4.6); g.fillRect(-14, -12, 28, 3.4); g.fillRect(-11, -15, 4.4, 34); g.fillRect(6.6, -15, 4.4, 34); g.fillStyle = 'rgba(160,225,255,.55)'; oval(g, 0, 21, 22, 4); },
  volcano(g, t) { g.fillStyle = '#7a5a4a'; poly(g, -28, 15, -8, -12, 8, -12, 28, 15); g.fillStyle = '#ff6b3d'; poly(g, -8, -12, -3, -6, 0, -10, 4, -5, 8, -12); g.fillStyle = 'rgba(225,225,235,.6)'; circ(g, 2 + Math.sin(t) * 2, -20, 5.5); circ(g, 8 + Math.sin(t * 0.8) * 3, -29, 7.5); circ(g, 4 + Math.sin(t * 0.6) * 4, -40, 9); },
  wheel(g, t) { g.strokeStyle = '#ff8fb1'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, -4, 17, 0, TAU); g.stroke(); g.lineWidth = 1.2; for (let i = 0; i < 8; i++) { const a = t * 0.4 + i * TAU / 8; line(g, 0, -4, Math.cos(a) * 17, -4 + Math.sin(a) * 17); g.fillStyle = RAINBOW[i % 6]; circ(g, Math.cos(a) * 17, -4 + Math.sin(a) * 17, 3.2); } g.strokeStyle = '#cfd6ff'; g.lineWidth = 2.4; line(g, -9, 18, 0, -4, 9, 18); },
  crab(g, t) { const w = Math.sin(t * 4) * 2; g.strokeStyle = '#e8344f'; g.lineWidth = 2.6; g.lineCap = 'round'; for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) line(g, s * 9, 2 + i * 3, s * (19 + i), 8 + i * 4); line(g, s * 9, -4, s * 17, -11 - w); } g.fillStyle = '#ff4d62'; oval(g, 0, 1, 13, 9); circ(g, -18, -13 - w, 5.4); circ(g, 18, -13 - w, 5.4); g.fillStyle = '#fff'; circ(g, -4, -8, 2.6); circ(g, 4, -8, 2.6); g.fillStyle = '#2a1f4a'; circ(g, -4, -8, 1.2); circ(g, 4, -8, 1.2); },
  whale(g, t) { g.fillStyle = '#5aa0e8'; oval(g, 2, 3, 22, 11); poly(g, -17, 1, -32, -9, -28, 6); g.fillStyle = '#d8ecff'; oval(g, 5, 9, 15, 4.4); g.fillStyle = '#16305a'; circ(g, 14, 0, 1.8); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.2; g.lineCap = 'round'; const h = 8 + Math.abs(Math.sin(t * 2)) * 8; g.beginPath(); g.moveTo(6, -9); g.quadraticCurveTo(0, -9 - h, -5, -12); g.stroke(); g.beginPath(); g.moveTo(6, -9); g.quadraticCurveTo(12, -9 - h, 17, -12); g.stroke(); },
  ship(g, t) { g.save(); g.rotate(Math.sin(t * 1.4) * 0.06); g.fillStyle = '#b0763c'; poly(g, -18, 6, 18, 6, 11, 15, -11, 15); g.fillStyle = '#fff'; poly(g, 1, -22, 1, 3, 16, 3); g.fillStyle = '#ffe27a'; poly(g, -2, -15, -2, 3, -13, 3); g.restore(); },
  dolphin(g, t) { g.save(); g.rotate(Math.sin(t * 2) * 0.2); g.fillStyle = '#7ac8ff'; g.beginPath(); g.moveTo(-18, 7); g.quadraticCurveTo(0, -24, 20, 2); g.quadraticCurveTo(4, -5, -18, 7); g.fill(); poly(g, 0, -9, 4, -18, 8, -7); poly(g, -16, 6, -26, 2, -23, 12); g.fillStyle = '#16305a'; circ(g, 12, -4, 1.5); g.restore(); },
  owl(g) { g.fillStyle = '#b08a5a'; oval(g, 0, 2, 12, 15); poly(g, -10, -8, -9, -17, -3, -11); poly(g, 10, -8, 9, -17, 3, -11); g.fillStyle = '#fff'; circ(g, -5, -3, 5); circ(g, 5, -3, 5); g.fillStyle = '#2a1f4a'; circ(g, -5, -3, 2.2); circ(g, 5, -3, 2.2); g.fillStyle = '#ffb52e'; poly(g, -2, 1, 2, 1, 0, 5); g.fillStyle = '#e8d2ac'; oval(g, 0, 9, 6, 6); },
  apple(g, t) { g.save(); g.rotate(Math.sin(t * 1.5) * 0.08); g.fillStyle = '#9be15d'; oval(g, -6, 3, 11, 13); oval(g, 6, 3, 11, 13); g.fillStyle = '#d8ff9a'; oval(g, -8, -2, 3, 5, 0.4); g.strokeStyle = '#7a4a10'; g.lineWidth = 2.4; g.lineCap = 'round'; line(g, 0, -8, 2, -16); g.fillStyle = '#4fae3c'; oval(g, 9, -14, 7, 3.4, -0.4); g.restore(); },
  shisa(g) { g.fillStyle = '#b0602a'; for (let i = 0; i < 9; i++) { const a = Math.PI * 0.9 + i * Math.PI * 1.2 / 8; circ(g, Math.cos(a) * 13, -1 + Math.sin(a) * 13, 5.4); } g.fillStyle = '#e8a04a'; circ(g, 0, 1, 13); g.fillStyle = '#fff'; circ(g, -5, -3, 3.4); circ(g, 5, -3, 3.4); g.fillStyle = '#2a1f4a'; circ(g, -5, -3, 1.7); circ(g, 5, -3, 1.7); g.fillStyle = '#7a2a1a'; oval(g, 0, 7, 7, 4); g.fillStyle = '#fff'; poly(g, -5, 5, -3, 9, -1, 5); poly(g, 5, 5, 3, 9, 1, 5); },
  lantern(g, t) { glow(g, '#ff9a6a', 0, 0, 26 + Math.sin(t * 3) * 3, 0.5); g.fillStyle = '#3b2d22'; g.fillRect(-6, -17, 12, 4); g.fillRect(-6, 13, 12, 4); g.fillStyle = '#ff4d62'; oval(g, 0, 0, 12, 14); g.strokeStyle = 'rgba(255,220,160,.7)'; g.lineWidth = 1.2; for (const x of [-6, 0, 6]) { g.beginPath(); g.ellipse(0, 0, Math.abs(x) + 1.5, 14, 0, 0, TAU); g.stroke(); } },
  deer(g) { g.fillStyle = '#c08a4a'; oval(g, -2, 6, 13, 7.5); poly(g, 6, 2, 9, -12, 15, -11, 12, 5); oval(g, 14, -13, 6, 4.4); g.fillRect(-10, 11, 3.6, 10); g.fillRect(4, 11, 3.6, 10); g.fillStyle = '#fff'; circ(g, -6, 4, 1.6); circ(g, 0, 7, 1.6); circ(g, -11, 7, 1.4); g.strokeStyle = '#8a5a2a'; g.lineWidth = 1.8; g.lineCap = 'round'; line(g, 12, -16, 9, -25, 5, -27); line(g, 9, -25, 12, -30); line(g, 15, -16, 18, -25, 22, -27); },
  // ---- ここから：地域の名物（版11） ----
  melon(g) { g.fillStyle = '#9bd47a'; circ(g, 0, 3, 15); g.strokeStyle = 'rgba(240,255,220,.75)'; g.lineWidth = 1.2; for (const k of [5, 10]) { g.beginPath(); g.ellipse(0, 3, k, 15, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(0, 3, 15, k, 0, 0, TAU); g.stroke(); } g.strokeStyle = '#6a8a3a'; g.lineWidth = 2.6; g.lineCap = 'round'; line(g, 0, -12, 0, -19); line(g, -6, -19, 6, -19); },
  lavender(g, t) { g.lineCap = 'round'; [[-10, 26], [0, 32], [10, 25]].forEach(([x, h], k) => { const sw = Math.sin(t * 1.6 + k) * 2; g.strokeStyle = '#4f9a4a'; g.lineWidth = 2; line(g, x, 18, x + sw * 0.4, 18 - h * 0.45); g.fillStyle = '#b38cff'; for (let i = 0; i < 5; i++) oval(g, x + sw * (0.4 + i * 0.12) + (i % 2 ? 2.4 : -2.4), 18 - h * 0.45 - i * h * 0.12, 3.4, 2.6); g.fillStyle = '#d6b8ff'; circ(g, x + sw, 18 - h * 1.02, 2.4); }); },
  cow(g, t, red) { g.fillStyle = red ? '#e8413c' : '#fff'; oval(g, -2, 4, 16, 10); oval(g, 15, -4, 8, 7); g.fillRect(-12, 10, 4.4, 10); g.fillRect(4, 10, 4.4, 10); g.fillStyle = red ? '#2a1f4a' : '#3b2d22'; oval(g, -7, 1, 6, 4.4, 0.3); oval(g, 4, 7, 4.4, 3); circ(g, 17, -6, 1.5); g.fillStyle = red ? '#fff' : '#ffb7c5'; oval(g, 20, -1, 4, 3); g.fillStyle = red ? '#ffd34a' : '#e8d2ac'; poly(g, 10, -10, 9, -16, 13, -11); poly(g, 18, -10, 21, -15, 21, -9); },
  akabeko(g, t) { g.save(); g.rotate(Math.sin(t * 2) * 0.05); MARKS.cow(g, t, true); g.restore(); },
  crane(g, t, pink) { const c = pink ? '#ffc4d8' : '#fff'; g.strokeStyle = '#3b2d22'; g.lineWidth = 1.6; g.lineCap = 'round'; line(g, -2, 8, -3, 20); line(g, 3, 8, 5, 20); g.fillStyle = c; oval(g, 0, 3, 13, 8, -0.2); g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(9, -1); g.quadraticCurveTo(15, -10, 9, -18); g.stroke(); circ(g, 9, -19, 3.6); g.fillStyle = pink ? '#ff8fb1' : '#2a1f4a'; poly(g, -10, 0, -22, 4, -11, 8); g.fillStyle = '#ff3d4a'; circ(g, 8.4, -21.6, 2); g.fillStyle = '#f0a81c'; poly(g, 12, -20, 21, -18, 12, -17); },
  toki(g, t) { MARKS.crane(g, t, true); },
  fish(g, t, col, belly) { g.save(); g.rotate(Math.sin(t * 2) * 0.1); g.fillStyle = col; oval(g, 2, 0, 18, 8.5); poly(g, -13, 0, -25, -9, -22, 0, -25, 9); poly(g, -2, -7, 6, -14, 8, -7); g.fillStyle = belly; oval(g, 4, 3.4, 13, 4.2); g.fillStyle = '#fff'; circ(g, 13, -2, 2.6); g.fillStyle = '#16305a'; circ(g, 13.6, -2, 1.3); g.restore(); },
  salmon(g, t) { MARKS.fish(g, t, '#ff8f7a', '#ffe0d6'); },
  katsuo(g, t) { MARKS.fish(g, t, '#3f6fd0', '#e6f0ff'); },
  saba(g, t) { MARKS.fish(g, t, '#3fa0a8', '#eafcff'); },
  fugu(g, t) { g.save(); g.rotate(Math.sin(t * 2) * 0.1); g.fillStyle = '#e8cfa0'; poly(g, -11, 0, -23, -7, -23, 7); circ(g, 0, 0, 14); g.fillStyle = '#fff'; oval(g, 1, 5.4, 11, 7.4); g.fillStyle = '#8a6a3a'; for (const [x, y] of [[-5, -7], [2, -9], [8, -5], [-9, -1]]) circ(g, x, y, 1.5); g.fillStyle = '#fff'; circ(g, 7, -1, 3); g.fillStyle = '#16305a'; circ(g, 7.6, -1, 1.5); g.fillStyle = '#ff8fa0'; oval(g, 13.4, 3, 2.2, 1.6); g.restore(); },
  squid(g, t) { g.save(); g.rotate(-0.5 + Math.sin(t * 1.8) * 0.08); g.fillStyle = '#ffe6ea'; poly(g, 0, -24, 10, -8, -10, -8); rr(g, -7, -10, 14, 20, 6); g.fill(); g.strokeStyle = '#ffe6ea'; g.lineWidth = 2.4; g.lineCap = 'round'; for (let i = -2; i <= 2; i++) line(g, i * 2.6, 9, i * 4 + Math.sin(t * 3 + i) * 1.5, 22); g.fillStyle = '#16305a'; circ(g, -3, 4, 1.6); circ(g, 3, 4, 1.6); g.restore(); },
  snowman(g) { g.fillStyle = '#fff'; circ(g, 0, 8, 12); circ(g, 0, -9, 8.5); g.fillStyle = '#2a1f4a'; circ(g, -3, -11, 1.4); circ(g, 3, -11, 1.4); g.fillStyle = '#ff8a3d'; poly(g, 0, -8, 8, -6.5, 0, -5.5); g.fillStyle = '#e8344f'; g.fillRect(-8, -21, 16, 5); g.fillRect(-5.5, -28, 11, 8); g.fillStyle = '#5b8cff'; circ(g, 0, 4, 1.6); circ(g, 0, 10, 1.6); },
  lighthouse(g, t) { const a = 0.3 + 0.3 * Math.sin(t * 2.4); g.fillStyle = `rgba(255,240,150,${a})`; poly(g, 0, -17, -34, -27, -34, -9); poly(g, 0, -17, 34, -27, 34, -9); g.fillStyle = '#fff'; poly(g, -7, 18, -4.4, -12, 4.4, -12, 7, 18); g.fillStyle = '#e8344f'; poly(g, -6.1, 8, -5.3, -1, 5.3, -1, 6.1, 8); g.fillStyle = '#2a2f6a'; g.fillRect(-6.5, -15, 13, 3.4); g.fillStyle = '#fff36a'; g.fillRect(-4, -22, 8, 7.4); g.fillStyle = '#e8344f'; poly(g, -6, -22, 0, -29, 6, -22); g.fillStyle = '#8a7a5a'; oval(g, 0, 19, 13, 3.6); },
  sushi(g) { for (const [x, y, c] of [[-9, 0, '#ff6b5a'], [9, 7, '#ffb04a']]) { g.fillStyle = '#fff'; rr(g, x - 9, y - 2, 18, 10, 4.5); g.fill(); g.fillStyle = c; rr(g, x - 10.5, y - 7.5, 21, 9, 4.5); g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.2; g.lineCap = 'round'; line(g, x - 5, y - 5.4, x - 2, y - 0.6); line(g, x + 1, y - 5.4, x + 4, y - 0.6); } },
  onsen(g, t) { g.fillStyle = 'rgba(255,255,255,.92)'; circ(g, 0, 0, 17); g.strokeStyle = '#ff5a4a'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(0, 1, 10.5, 0.12, Math.PI - 0.12); g.stroke(); for (const x of [-5.5, 0, 5.5]) { const w = Math.sin(t * 2.4 + x) * 1.2; g.beginPath(); g.moveTo(x, 5); g.bezierCurveTo(x - 4 + w, 0, x + 4 + w, -5, x + w, -11); g.stroke(); } },
  kokeshi(g) { g.fillStyle = '#f6e3bd'; rr(g, -7.5, -3, 15, 23, 5); g.fill(); g.fillStyle = '#e8344f'; g.fillRect(-7.5, 3, 15, 3); g.fillRect(-7.5, 12, 15, 3); g.fillStyle = '#f6e3bd'; circ(g, 0, -11, 10); g.fillStyle = '#2a1f4a'; g.beginPath(); g.arc(0, -13, 10, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill(); circ(g, -3.4, -9.5, 1.2); circ(g, 3.4, -9.5, 1.2); g.fillStyle = '#ff8fa0'; circ(g, 0, -6, 1.3); },
  steam(g, t, x, y) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.8; g.lineCap = 'round'; for (const d of [-4, 4]) { const w = Math.sin(t * 2.4 + d) * 1.4; g.beginPath(); g.moveTo(x + d, y); g.bezierCurveTo(x + d - 3 + w, y - 4, x + d + 3 + w, y - 8, x + d + w, y - 12); g.stroke(); } },
  bowl(g, t, c1, c2, top) { g.fillStyle = c1; g.beginPath(); g.moveTo(-17, -1); g.quadraticCurveTo(-13, 17, 0, 17); g.quadraticCurveTo(13, 17, 17, -1); g.closePath(); g.fill(); g.fillStyle = c2; oval(g, 0, -1, 17, 6); g.fillStyle = top; oval(g, 0, -1, 14, 4.4); MARKS.steam(g, t, 0, -8); },
  udon(g, t) { MARKS.bowl(g, t, '#3f6fd0', '#fff', '#fff6e0'); g.fillStyle = '#63c24a'; circ(g, -4, -2, 2); circ(g, 4, -0.6, 1.8); g.strokeStyle = '#e8d8b0'; g.lineWidth = 1.2; g.beginPath(); g.arc(-1, -1, 6, 0.3, 2.4); g.stroke(); },
  ramen(g, t) { MARKS.bowl(g, t, '#e8344f', '#fff', '#ffe07a'); g.fillStyle = '#fff'; circ(g, 5, -1.4, 3.4); g.strokeStyle = '#ff6b8b'; g.lineWidth = 1.2; g.beginPath(); g.arc(5, -1.4, 1.5, 0, TAU); g.stroke(); g.fillStyle = '#63c24a'; circ(g, -5, -1.6, 2); g.fillStyle = '#c98a5a'; oval(g, -1, 1, 3.4, 1.8); },
  wanko(g, t) { for (let i = 0; i < 3; i++) { const y = 12 - i * 8; g.fillStyle = '#2a1f2a'; g.beginPath(); g.moveTo(-13, y - 5); g.quadraticCurveTo(-10, y + 5, 0, y + 5); g.quadraticCurveTo(10, y + 5, 13, y - 5); g.closePath(); g.fill(); g.fillStyle = '#e8344f'; oval(g, 0, y - 5, 13, 3.4); } g.fillStyle = '#e8d8b8'; oval(g, 0, -9.4, 9, 2.2); MARKS.steam(g, t, 0, -13); },
  cherry(g, t) { g.save(); g.rotate(Math.sin(t * 1.5) * 0.08); g.strokeStyle = '#5a8a3a'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-8, 6); g.quadraticCurveTo(-6, -10, 3, -18); g.quadraticCurveTo(8, -8, 9, 8); g.stroke(); g.fillStyle = '#4fae3c'; oval(g, 9, -18, 7, 3.2, 0.3); g.fillStyle = '#e8243f'; circ(g, -8, 9, 8); circ(g, 9, 11, 8); g.fillStyle = 'rgba(255,255,255,.55)'; circ(g, -11, 6, 2.2); circ(g, 6, 8, 2.2); g.restore(); },
  matsu(g) { g.fillStyle = 'rgba(160,225,255,.45)'; oval(g, 0, 15, 24, 5); g.fillStyle = '#b9a07a'; g.beginPath(); g.moveTo(-17, 15); g.quadraticCurveTo(-13, 0, 0, 0); g.quadraticCurveTo(14, 0, 17, 15); g.closePath(); g.fill(); g.strokeStyle = '#6a4a2a'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-2, 2); g.quadraticCurveTo(2, -8, -1, -16); g.stroke(); g.fillStyle = '#2f8a4a'; oval(g, -5, -17, 11, 4.4, -0.15); oval(g, 4, -10, 9, 3.6, 0.15); oval(g, -8, -8, 6, 3); },
  onigiri(g) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -17); g.quadraticCurveTo(7, -17, 17, 6); g.quadraticCurveTo(20, 16, 9, 16); g.lineTo(-9, 16); g.quadraticCurveTo(-20, 16, -17, 6); g.quadraticCurveTo(-7, -17, 0, -17); g.closePath(); g.fill(); g.fillStyle = '#22301f'; rr(g, -7.5, 4, 15, 12, 2); g.fill(); },
  dog(g) { g.fillStyle = '#d99a5a'; poly(g, -13, -8, -11, -20, -4, -13); poly(g, 13, -8, 11, -20, 4, -13); circ(g, 0, 0, 14); g.fillStyle = '#fff6e6'; oval(g, 0, 5, 9, 8); oval(g, -6, -4, 3.4, 2.6); oval(g, 6, -4, 3.4, 2.6); g.fillStyle = '#2a1f4a'; circ(g, -5.5, -2, 1.7); circ(g, 5.5, -2, 1.7); oval(g, 0, 3, 2.6, 2); g.strokeStyle = '#2a1f4a'; g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath(); g.arc(-2.4, 5.4, 2.4, 0.2, Math.PI - 0.4); g.stroke(); g.beginPath(); g.arc(2.4, 5.4, 2.4, 0.4, Math.PI - 0.2); g.stroke(); },
  gyoza(g) { for (const [x, y, r] of [[-5, -3, -0.25], [6, 9, 0.2]]) { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = '#f7e6c0'; g.beginPath(); g.arc(0, 4, 14, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = '#d99a4a'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.arc(0, 4, 13, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); g.restore(); } },
  daruma(g) { g.fillStyle = '#e8243f'; oval(g, 0, 2, 15, 17); g.fillStyle = '#fbe9d0'; oval(g, 0, -3, 9.5, 8); g.fillStyle = '#2a1f4a'; circ(g, -4, -4, 2.2); circ(g, 4, -4, 2.2); g.strokeStyle = '#2a1f4a'; g.lineWidth = 1.6; g.lineCap = 'round'; line(g, -7, -8.5, -2, -7.5); line(g, 7, -8.5, 2, -7.5); g.strokeStyle = '#ffd34a'; g.lineWidth = 1.8; g.beginPath(); g.arc(0, 8, 6, 0.2, Math.PI - 0.2); g.stroke(); line(g, 0, 9, 0, 15); },
  peanut(g) { g.fillStyle = '#e8c88a'; oval(g, -5, -6, 9, 8, 0.7); oval(g, 6, 6, 10.5, 9, 0.7); g.strokeStyle = 'rgba(150,110,50,.5)'; g.lineWidth = 1; g.lineCap = 'round'; line(g, -9, -8, -1, -3); line(g, -4, -11, 2, -5); line(g, 1, 4, 11, 10); line(g, 6, 0, 13, 5); },
  tea(g, t) { g.fillStyle = '#f4f6ff'; poly(g, -11, -5, 11, -5, 8.5, 15, -8.5, 15); g.fillStyle = '#3f8a66'; g.fillRect(-9.8, 4, 19.6, 3); g.fillStyle = '#8fd36a'; oval(g, 0, -5, 11, 3.6); MARKS.steam(g, t, 0, -10); g.fillStyle = '#4fae3c'; oval(g, 16, 11, 7, 3, -0.6); },
  grapes(g) { g.fillStyle = '#8a4fd0'; for (const [x, y] of [[-8, -6], [0, -6], [8, -6], [-4, 1], [4, 1], [0, 8], [-8, 1.5], [8, 1.5], [-3, 14.5]]) circ(g, x, y, 5); g.fillStyle = 'rgba(255,255,255,.4)'; for (const x of [-9.5, -1.5, 6.5]) circ(g, x, -7.5, 1.5); g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; g.lineCap = 'round'; line(g, 0, -10, 1, -17); g.fillStyle = '#4fae3c'; oval(g, 8, -15, 7, 3.6, -0.3); },
  gassho(g) { g.fillStyle = '#f6efe0'; g.fillRect(-10, 4, 20, 12); g.fillStyle = '#8a6a3a'; poly(g, -20, 13, 0, -20, 20, 13, 11, 13, 0, -5, -11, 13); g.fillStyle = '#6a4a2a'; g.fillRect(-2.5, 9, 5, 7); g.fillStyle = '#fff'; poly(g, -4.6, -13, 0, -20, 4.6, -13); },
  shachi(g) { g.fillStyle = '#ffd34a'; g.beginPath(); g.moveTo(-14, 12); g.quadraticCurveTo(-18, -2, -6, -4); g.quadraticCurveTo(6, -4, 9, -18); g.lineTo(19, -24); g.lineTo(15, -14); g.lineTo(22, -9); g.lineTo(13, -8); g.quadraticCurveTo(12, 10, -2, 14); g.closePath(); g.fill(); g.fillStyle = '#f0a81c'; poly(g, -4, -4, 0, -11, 4, -5); g.fillStyle = '#fff'; circ(g, -9, 3, 2.6); g.fillStyle = '#2a1f4a'; circ(g, -9.4, 3.2, 1.3); g.fillStyle = '#8a7a5a'; g.fillRect(-16, 14, 26, 3.4); },
  glasses(g) { g.strokeStyle = '#2a2f6a'; g.lineWidth = 3; g.lineCap = 'round'; g.fillStyle = 'rgba(200,235,255,.7)'; for (const x of [-11, 11]) { rr(g, x - 8.5, -6.5, 17, 13, 5.5); g.fill(); g.stroke(); } g.beginPath(); g.arc(0, 0, 3, Math.PI, 0); g.stroke(); line(g, -19.5, -3, -24, -8); line(g, 19.5, -3, 24, -8); },
  pagoda(g) { g.fillStyle = '#8a3a2a'; g.fillRect(-1.2, -32, 2.4, 10); for (let i = 0; i < 4; i++) { const w = 8 + i * 3.4, y = -22 + i * 10; g.fillStyle = '#c0453a'; g.fillRect(-w * 0.62, y + 3.4, w * 1.24, 6.6); g.fillStyle = '#3b3550'; poly(g, -w - 4, y + 4.4, -w * 0.5, y, w * 0.5, y, w + 4, y + 4.4); } g.fillStyle = '#8a7a5a'; g.fillRect(-17, 18, 34, 3); },
  takoyaki(g) { g.fillStyle = '#e8d2ac'; poly(g, -19, 2, 19, 2, 14, 14, -14, 14); for (const x of [-10, 0, 10]) { g.fillStyle = '#c98a3a'; circ(g, x, 0, 7); g.fillStyle = '#6a3a1a'; oval(g, x, -2.4, 5.4, 3); g.fillStyle = '#63c24a'; circ(g, x - 1.5, -3.4, 1.2); g.fillStyle = '#fff6e0'; circ(g, x + 2, -2.4, 1); } g.strokeStyle = '#b08a5a'; g.lineWidth = 1.6; g.lineCap = 'round'; line(g, 12, -16, 9, -4); },
  pearl(g, t) { g.fillStyle = '#ffd6e6'; g.beginPath(); g.arc(0, 2, 16, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,150,190,.7)'; g.lineWidth = 1.2; for (let i = -2; i <= 2; i++) line(g, 0, 2, i * 6, -12 + Math.abs(i) * 2.4); g.fillStyle = '#ffc0d6'; g.beginPath(); g.arc(0, 4, 16, 0, Math.PI); g.closePath(); g.fill(); glow(g, '#ffffff', 0, 3, 11 + Math.sin(t * 3) * 2, 0.5); g.fillStyle = '#fff'; circ(g, 0, 3, 5.4); },
  whirl(g, t) { g.save(); g.rotate(-t * 0.9); g.fillStyle = 'rgba(120,200,255,.35)'; circ(g, 0, 0, 17); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 44; i++) { const a = i * 0.3, r = 1 + i * 0.34; if (i) g.lineTo(Math.cos(a) * r, Math.sin(a) * r); else g.moveTo(1, 0); } g.stroke(); g.restore(); },
  peach(g) { g.fillStyle = '#ffb0c0'; g.beginPath(); g.moveTo(0, -15); g.bezierCurveTo(20, -14, 20, 14, 0, 17); g.bezierCurveTo(-20, 14, -20, -14, 0, -15); g.fill(); g.strokeStyle = 'rgba(255,110,140,.7)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(5, 0, 0, 16); g.stroke(); g.fillStyle = '#4fae3c'; oval(g, -9, 15, 8, 3.6, 0.5); oval(g, 9, 15, 8, 3.6, -0.5); },
  momiji(g, t) { g.save(); g.rotate(Math.sin(t * 1.3) * 0.14); g.fillStyle = '#ff5a3d'; const R = [11, 15, 17, 19, 17, 15, 11]; g.beginPath(); g.moveTo(0, 5); for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.72; g.lineTo(Math.sin(a) * R[k], 2 - Math.cos(a) * R[k]); if (k < 6) g.lineTo(Math.sin(a + 0.36) * 6.5, 2 - Math.cos(a + 0.36) * 6.5); } g.closePath(); g.fill(); g.strokeStyle = '#b0382a'; g.lineWidth = 2; g.lineCap = 'round'; line(g, 0, 4, 0, 19); g.restore(); },
  mikan(g) { g.fillStyle = '#ff9a2e'; oval(g, 0, 3, 15, 13.5); g.fillStyle = 'rgba(255,255,255,.35)'; oval(g, -6, -3, 4.4, 2.6, -0.5); g.fillStyle = '#3f8a3a'; circ(g, 0, -9.5, 2.2); oval(g, 7, -12, 7.5, 3.4, -0.4); },
  suika(g) { for (const [r, c] of [[20, '#2f9a4a'], [17, '#f4ffe0'], [15, '#ff4d5e']]) { g.fillStyle = c; g.beginPath(); g.arc(0, -6, r, 0.08, Math.PI - 0.08); g.closePath(); g.fill(); } g.fillStyle = '#2a1f4a'; for (const [x, y] of [[-8, -1], [0, 2], [8, -1], [-4, 5], [4, 5]]) oval(g, x, y, 1.3, 2); },
  turtle(g, t) { g.save(); g.rotate(-0.4 + Math.sin(t * 1.2) * 0.1); const f = Math.sin(t * 2.4) * 0.3; g.fillStyle = '#7ac29a'; for (const s of [-1, 1]) { g.save(); g.translate(s * 9, -7); g.rotate(s * (0.9 + f)); oval(g, 0, -8, 4.4, 10); g.restore(); oval(g, s * 9, 12, 3.4, 6, s * -0.6); } oval(g, 0, -17, 5.4, 6.4); g.fillStyle = '#3f8a66'; oval(g, 0, 0, 12, 14.5); g.strokeStyle = 'rgba(220,255,230,.55)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, -14); g.lineTo(0, 14); g.moveTo(-11, -4); g.lineTo(11, -4); g.moveTo(-11, 5); g.lineTo(11, 5); g.stroke(); g.restore(); },
  hibiscus(g, t) { g.save(); g.rotate(Math.sin(t) * 0.1); g.fillStyle = '#3f9a4a'; oval(g, -15, 12, 8, 3.6, -0.6); g.fillStyle = '#ff3d6e'; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2; oval(g, Math.cos(a) * 9, Math.sin(a) * 9, 9.5, 7, a); } g.fillStyle = '#ff9ab8'; circ(g, 0, 0, 5); g.strokeStyle = '#ffd34a'; g.lineWidth = 2.4; g.lineCap = 'round'; line(g, 0, 0, 9, -12); g.fillStyle = '#ffe27a'; circ(g, 9, -12, 3); g.restore(); },
};
// 飾りは、線路やマスの下に描く。場所と大きさは地図データ（駅やマスにかからない空き地）で決めてある
function marks(g, t, vis) { for (const [k, x, y, sc] of M.marks) { if (!MARKS[k] || !vis({ x, y })) continue; const z = sc || 1.25; g.save(); g.translate(x, y); g.scale(z, z); g.globalAlpha = 0.94; MARKS[k](g, t + x * 0.01); g.restore(); } }
const SQ = { b: ['#5aa8ff', '#1f6fe0'], r: ['#ff7a8c', '#e0283f'], c: ['#ffe07a', '#f0a81c'], q: ['#c79aff', '#7a3fd0'], g: ['#7ae8a0', '#1f9a58'] };
function square(g, n, t, trap) {
  const R = n.type === 'b' || n.type === 'r' ? 9.5 : 13, c = SQ[n.type], { x, y } = n; g.fillStyle = 'rgba(0,0,0,.3)'; circ(g, x, y + R * 0.2, R);   // 青と赤は小さく（駅が主役）
  const q = g.createLinearGradient(0, y - R, 0, y + R); q.addColorStop(0, c[0]); q.addColorStop(1, c[1]); g.fillStyle = q; circ(g, x, y, R); g.strokeStyle = '#fff'; g.lineWidth = R < 12 ? 1.8 : 2.4; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.3)'; oval(g, x - R * 0.29, y - R * 0.46, R * 0.43, R * 0.21, -0.5);
  if (n.type === 'c') { g.save(); g.translate(x, y); g.rotate(-0.18); g.fillStyle = '#fff'; rr(g, -6, -8.5, 12, 17, 2.5); g.fill(); g.fillStyle = '#ff6b8b'; circ(g, 0, 0, 3.4); g.restore(); }
  else if (n.type === 'q') txt(g, '？', x, y + 1, 16, '#fff');
  else if (n.type === 'g') { g.fillStyle = '#fff36a'; star(g, x, y, 9, Math.sin(t * 2 + n.id) * 0.3); }
  if (trap) { glow(g, '#a55cff', x, y, 30 + Math.sin(t * 5) * 4, 0.8); g.fillStyle = 'rgba(20,6,40,.9)'; circ(g, x, y, 16); g.fillStyle = '#ffe9a8'; poly(g, x - 9, y - 4, x - 2, y - 1, x - 8, y + 3); poly(g, x + 9, y - 4, x + 2, y - 1, x + 8, y + 3); }
}
// 空港のマス：四角い空色の札に、白い飛行機（決まりの版29からの旅で出る。その前の版の旅では、駅に空港の印がつく）
let PORTS = true, FINE = true;
function port(g, n, t) {
  const { x, y } = n, R = 13; g.fillStyle = 'rgba(0,0,0,.3)'; rr(g, x - R, y - R + 3, R * 2, R * 2, 7); g.fill();
  const q = g.createLinearGradient(0, y - R, 0, y + R); q.addColorStop(0, '#8fd8ff'); q.addColorStop(1, '#2a6fd6'); g.fillStyle = q; rr(g, x - R, y - R, R * 2, R * 2, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.stroke();
  g.save(); g.translate(x, y + Math.sin(t * 2 + n.id) * 0.8); g.rotate(-0.6); g.scale(1.6, 1.6); g.fillStyle = '#fff'; rr(g, -5.5, -1.4, 11, 2.8, 1.4); g.fill(); poly(g, -1.5, 0, 1.8, 0, -1.5, 5.5, -3.5, 5.5); poly(g, -1.5, 0, 1.8, 0, -1.5, -5.5, -3.5, -5.5); poly(g, -5.5, 0, -3.8, 0, -5.3, 2.6, -6.3, 2.6); poly(g, -5.5, 0, -3.8, 0, -5.3, -2.6, -6.3, -2.6); g.restore();
}
// カード売り場のマス：赤と白のひさしがついた、小さな売店（カードのマス＝黄色い丸と、見分けがつくように）
function mart(g, n, t) {
  const { x, y } = n, R = 13, fine = FINE && n.fine; if (fine) { g.fillStyle = 'rgba(255,214,70,.45)'; circ(g, x, y, 21 + Math.sin(t * 3) * 1.5); } g.fillStyle = 'rgba(0,0,0,.3)'; rr(g, x - R, y - R + 3, R * 2, R * 2, 6); g.fill();   // 名店（版31）は、金色のひさしと星
  g.save(); rr(g, x - R, y - R, R * 2, R * 2, 6); g.clip(); g.fillStyle = '#fff8e6'; g.fillRect(x - R, y - R, R * 2, R * 2); g.fillStyle = '#8a5a2a'; g.fillRect(x - R, y + R - 5, R * 2, 5);
  for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? (fine ? '#fff3b0' : '#fff') : fine ? '#f0a800' : '#ff4d6d'; g.fillRect(x - R + i * 5.2, y - R, 5.2, 8); g.beginPath(); g.arc(x - R + i * 5.2 + 2.6, y - R + 8, 2.6, 0, Math.PI); g.fill(); }
  g.restore(); rr(g, x - R, y - R, R * 2, R * 2, 6); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.stroke();
  for (const [dx, a, c, d] of [[-3.2, -0.22, '#ffd34a', '#ff6b8b'], [3.6, 0.14, '#5aa8ff', '#fff']]) { g.save(); g.translate(x + dx * 0.9, y + 3.8); g.rotate(a); g.scale(0.9, 0.9); g.fillStyle = 'rgba(60,30,0,.3)'; rr(g, -4, -5.4, 9, 12, 2); g.fill(); g.fillStyle = c; rr(g, -4.5, -6, 9, 12, 2); g.fill(); g.fillStyle = d; circ(g, 0, 0, 2.2); g.restore(); }
  if (fine) { g.fillStyle = '#7a4a00'; star(g, x + 11, y - 12, 8, 0); g.fillStyle = '#ffe14a'; star(g, x + 11, y - 12, 6, 0); }
}
// ロケット花火（コマがつかまって飛ぶ）。dir＝飛ぶ向き（右が1）、fire＝火をふいている
function rocket(g, x, y, z, t, dir, fire) {
  g.save(); g.translate(x, y - 20 * z); g.scale(z * (dir < 0 ? -1 : 1), z); g.rotate(0.95); g.translate(0, -6);
  g.strokeStyle = '#c9a26a'; g.lineWidth = 3; g.lineCap = 'round'; line(g, 0, 12, 0, 70);
  if (fire) { const f = 0.8 + 0.3 * Math.sin(t * 40); g.fillStyle = 'rgba(255,150,50,.92)'; poly(g, -8, 23, 8, 23, 0, 23 + 50 * f); g.fillStyle = '#fff6b0'; poly(g, -4.5, 23, 4.5, 23, 0, 23 + 28 * f); }
  else { g.fillStyle = '#fff36a'; star(g, 0, 28 + Math.sin(t * 30) * 2, 5 + Math.sin(t * 22) * 1.5, t * 6); }
  g.fillStyle = '#ff4d6d'; rr(g, -9, -22, 18, 46, 5); g.fill(); g.fillStyle = '#fff'; g.fillRect(-9, -8, 18, 6); g.fillStyle = '#ffe27a'; g.fillRect(-9, 6, 18, 5); g.fillStyle = '#3fa9ff'; poly(g, -11, -22, 11, -22, 0, -44);
  g.restore();
}
function badge(g, x, y, col, draw) { g.fillStyle = 'rgba(0,0,0,.3)'; circ(g, x, y + 1.5, 8); g.fillStyle = col; circ(g, x, y, 8); g.save(); g.translate(x, y); draw(); g.restore(); }
// 駅の大きさ：2＝大都市（物件13件から）／1＝都市（7件から。新幹線の駅は6件から）／0＝地方
const cityOf = st => st.dream ? 0 : st.props.length >= 13 ? 2 : st.props.length >= 7 || (st.shin && st.props.length >= 6) ? 1 : 0;
function clock(g, x, y, r) { g.fillStyle = '#fff'; circ(g, x, y, r); g.strokeStyle = '#2a2f6a'; g.lineWidth = r * 0.3; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.lineCap = 'round'; line(g, x, y - r * 0.55, x, y, x + r * 0.45, y + r * 0.18); }
function station(g, st, S, z, t) {
  const { x, y } = st, own = st.props.map(p => S ? S.owner[p] : -1), mono = own[0] >= 0 && own.every(o => o === own[0]) ? own[0] : -1, big = cityOf(st);
  if (st.shin) { g.fillStyle = 'rgba(140,215,255,.55)'; oval(g, x, y + 11, 27 + big * 4, 10); }
  g.fillStyle = 'rgba(0,0,0,.3)'; oval(g, x, y + 11, 21 + big * 4, 8);
  if (st.name === 'お城の広場') {                      // 夢の国のお城
    glow(g, '#ffc8f0', x, y - 20, 70 + Math.sin(t * 3) * 5, 0.5); g.fillStyle = '#f6efff'; g.fillRect(x - 21, y - 8, 42, 22); g.fillRect(x - 25, y - 22, 10, 36); g.fillRect(x + 15, y - 22, 10, 36); g.fillRect(x - 7, y - 34, 14, 40);
    g.fillStyle = mono >= 0 ? COL[mono] : '#5b8cff'; poly(g, x - 28, y - 21, x - 20, y - 40, x - 12, y - 21); poly(g, x + 12, y - 21, x + 20, y - 40, x + 28, y - 21); g.fillStyle = mono >= 0 ? COL[mono] : '#ff8fc8'; poly(g, x - 10, y - 33, x, y - 58, x + 10, y - 33);
    g.fillStyle = '#7a5ab8'; rr(g, x - 5, y, 10, 14, 5); g.fill(); g.fillStyle = '#ffe27a'; star(g, x, y - 62, 6, t); g.fillRect(x - 21, y - 9, 42, 2.5);
  } else if (st.name === 'ひみつの島') {               // 浜辺の小屋（かやぶき屋根）
    g.fillStyle = '#fff3d6'; rr(g, x - 13, y - 4, 26, 17, 3); g.fill(); g.fillStyle = '#c98f4a'; g.fillRect(x - 13, y + 5, 26, 2);
    g.fillStyle = mono >= 0 ? COL[mono] : '#d9a441'; poly(g, x - 22, y - 3, x - 8, y - 22, x + 8, y - 22, x + 22, y - 3);
    g.strokeStyle = 'rgba(110,64,18,.4)'; g.lineWidth = 1; for (let k = -2; k <= 2; k++) line(g, x + k * 4, y - 21, x + k * 8, y - 4);
    g.fillStyle = '#7a4a22'; rr(g, x - 4, y + 2, 8, 11, 3); g.fill(); g.fillStyle = '#ffe27a'; star(g, x, y - 26, 5, t + st.id);
  } else if (st.dream) {                               // 夢の国のパビリオン
    g.fillStyle = '#fff6fd'; rr(g, x - 16, y - 8, 32, 21, 4); g.fill(); g.fillStyle = '#ffb8e6'; for (let i = 0; i < 4; i++) g.fillRect(x - 16 + i * 9, y - 8, 4.5, 21);
    g.fillStyle = mono >= 0 ? COL[mono] : '#a55cff'; g.beginPath(); g.moveTo(x - 22, y - 7); g.quadraticCurveTo(x - 6, y - 14, x, y - 28); g.quadraticCurveTo(x + 6, y - 14, x + 22, y - 7); g.closePath(); g.fill();
    g.fillStyle = '#7a5ab8'; rr(g, x - 4.5, y + 1, 9, 12, 4); g.fill(); g.fillStyle = '#ffe27a'; star(g, x, y - 31, 5.5, t + st.id);
  } else {
    const wall = st.fukui ? '#fff3c2' : '#fff', acc = mono >= 0 ? COL[mono] : st.fukui ? '#e8743c' : '#5b6bd0', lit = '#ffe9a0', glass = '#4a5ab8';
    if (big === 2) {                                   // 大都市：駅ビル（うしろに高いビル、手前に駅の入口）
      g.fillStyle = '#d6e0ff'; rr(g, x - 23, y - 33, 17, 32, 2.5); g.fill(); g.fillStyle = '#eef2ff'; rr(g, x + 3, y - 43, 19, 42, 2.5); g.fill();
      g.fillStyle = acc; g.fillRect(x - 23, y - 33, 17, 3.5); g.fillRect(x + 3, y - 43, 19, 3.5);
      g.fillStyle = lit; for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) if ((r + c + st.id) % 4) g.fillRect(x - 20 + c * 7, y - 27 + r * 5, 4, 3); for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) if ((r * 2 + c + st.id) % 5) g.fillRect(x + 6.5 + c * 7.5, y - 37 + r * 5, 4.5, 3);
      g.fillStyle = wall; rr(g, x - 27, y - 9, 54, 22, 3.5); g.fill(); g.fillStyle = acc; rr(g, x - 28.5, y - 13, 57, 5.5, 2); g.fill();
      g.fillStyle = glass; rr(g, x - 8, y + 1, 16, 12, 3); g.fill(); g.fillStyle = lit; for (const dx of [-22, -15, 10.5, 17.5]) g.fillRect(x + dx, y - 4, 4.5, 6);
      clock(g, x - 1.5, y - 20, 4.6);
    } else if (big === 1) {                            // 都市：平らな屋根の駅舎と、まんなかの時計台
      g.fillStyle = wall; rr(g, x - 8.5, y - 26, 17, 16, 2.5); g.fill(); g.fillStyle = acc; rr(g, x - 10.5, y - 29, 21, 4.5, 1.8); g.fill();
      g.fillStyle = wall; rr(g, x - 23, y - 9, 46, 22, 3.5); g.fill(); g.fillStyle = acc; rr(g, x - 24.5, y - 12.5, 49, 5, 2); g.fill();
      g.fillStyle = glass; rr(g, x - 7, y + 1, 14, 12, 3); g.fill(); g.fillStyle = lit; for (const dx of [-19, -12.5, 8, 14.5]) g.fillRect(x + dx, y - 4, 4.5, 6);
      clock(g, x, y - 19, 4.4);
    } else {                                           // 地方：三角屋根の駅舎（屋根に時計）
      g.fillStyle = wall; rr(g, x - 17, y - 9, 34, 22, 4); g.fill();
      g.fillStyle = acc; poly(g, x - 22, y - 7, x, y - 24, x + 22, y - 7);
      g.fillStyle = '#7a5a3a'; rr(g, x - 4.5, y + 1, 9, 12, 3); g.fill(); g.fillStyle = lit; g.fillRect(x - 13, y - 3, 6, 6); g.fillRect(x + 7, y - 3, 6, 6);
      clock(g, x, y - 13.5, 3.3);
    }
  }
  if (mono >= 0 && st.name !== 'お城の広場') { const cy = st.dream ? -10 : [0, -7, -21][big]; g.fillStyle = '#ffe27a'; poly(g, x - 9, y - 24 + cy, x - 11, y - 36 + cy, x - 5, y - 30 + cy, x, y - 39 + cy, x + 5, y - 30 + cy, x + 11, y - 36 + cy, x + 9, y - 24 + cy); }
  const k = st.props.length, gap = Math.min(8, 40 / Math.max(1, k - 1)), dot = Math.min(3.4, gap * 0.55); own.forEach((o, i) => { g.fillStyle = o >= 0 ? COL[o] : 'rgba(255,255,255,.35)'; circ(g, x + (i - (k - 1) / 2) * gap, y + 19, dot); });
  if (st.shop && !PORTS) badge(g, x + 21 + big * 4, y - 16 - big * 2, '#ffc93c', () => { g.rotate(-0.2); g.fillStyle = '#7a4a10'; rr(g, -3, -4.5, 6, 9, 1.4); g.fill(); });
  if (st.air && !PORTS) badge(g, x - 21 - big * 4, y - 16 - big * 2, '#8fd3ff', () => { g.rotate(-0.5); g.fillStyle = '#16305a'; rr(g, -5.5, -1.3, 11, 2.6, 1.3); g.fill(); poly(g, -1.5, 0, 1.5, 0, -1.5, 5.5, -3.5, 5.5); poly(g, -1.5, 0, 1.5, 0, -1.5, -5.5, -3.5, -5.5); });
}
// ライブ・パレードの会場のしるし
function festMark(g, n, kind, t) {
  const c = kind === 'm' ? '#b8f27a' : '#ffb0ec'; for (let i = 0; i < 2; i++) { const u = (t * 0.6 + i / 2) % 1; g.strokeStyle = c; g.globalAlpha = 1 - u; g.lineWidth = 4; g.beginPath(); g.arc(n.x, n.y, 26 + u * 30, 0, TAU); g.stroke(); } g.globalAlpha = 1;
  for (let i = 0; i < 6; i++) { const a = t * 1.2 + i * TAU / 6; g.fillStyle = RAINBOW[i]; star(g, n.x + Math.cos(a) * 34, n.y - 6 + Math.sin(a) * 20, 4.5, a); }
  g.save(); g.translate(n.x, n.y - 54 - Math.abs(Math.sin(t * 4)) * 7); g.scale(0.36, 0.36); ART[kind === 'm' ? 'note' : 'wand'](g, t); g.restore();
}
// 季節の粒（画面の上にふる）：春＝桜、梅雨＝雨、夏＝ほたる、秋＝もみじ、冬＝雪
function weather(g, W, H, t, se, calm) {
  if (calm) return; const n = Math.round(Math.min(34, W * H / 26000));
  for (let i = 0; i < n; i++) {
    const a = rnd(i), b = rnd(i + 50), c = rnd(i + 99), wrap = (v, m) => ((v % m) + m) % m;
    if (se === 0) { const x = wrap(a * W + t * (18 + c * 22) + Math.sin(t * 1.3 + i) * 26, W + 40) - 20, y = wrap(b * H + t * (34 + c * 30), H + 40) - 20; g.save(); g.translate(x, y); g.rotate(t * (1 + c) + i); g.globalAlpha = 0.75; g.fillStyle = c > 0.5 ? '#ffc4dc' : '#ffe0ee'; oval(g, 0, 0, 5.4, 3); g.restore(); }
    else if (se === 1) { const x = wrap(a * W - t * 60, W + 40) - 20, y = wrap(b * H + t * (520 + c * 260), H + 60) - 30; g.strokeStyle = 'rgba(190,225,255,.32)'; g.lineWidth = 1.6; line(g, x, y, x - 4, y + 20); }
    else if (se === 2) { const x = a * W + Math.sin(t * (0.3 + c * 0.4) + i * 3) * 50, y = b * H + Math.cos(t * (0.25 + a * 0.3) + i) * 40, al = Math.max(0, Math.sin(t * (1.2 + c) + i * 2)); glow(g, '#e6ff8a', x, y, 11, al * 0.8); g.globalAlpha = al; g.fillStyle = '#fbffd0'; circ(g, x, y, 1.8); g.globalAlpha = 1; }
    else if (se === 3) { const x = wrap(a * W + t * (26 + c * 26) + Math.sin(t * 1.1 + i) * 34, W + 40) - 20, y = wrap(b * H + t * (40 + c * 34), H + 40) - 20; g.save(); g.translate(x, y); g.rotate(t * (1.4 + c) + i); g.globalAlpha = 0.82; g.fillStyle = ['#ff7a3d', '#ffb52e', '#e8443a'][i % 3]; star(g, 0, 0, 6.5, 0); g.restore(); }
    else { const x = wrap(a * W + Math.sin(t * (0.6 + c) + i) * 30, W), y = wrap(b * H + t * (30 + c * 44), H + 20) - 10; g.globalAlpha = 0.5 + c * 0.45; g.fillStyle = '#fff'; circ(g, x, y, 1.6 + c * 2.4); g.globalAlpha = 1; }
  }
  g.globalAlpha = 1;
}
const BIG = ['札幌', '仙台', '東京', '名古屋', '大阪', '福井', '広島', '福岡', '那覇', 'お城の広場'];
// 地図をまるごと描く。cam＝{x,y,z}（画面のまん中に来る地図の点と、拡大の度合い）
// 全体図（遠くから見た時）：コマが小さくて見えないので、だれがどこにいるかを、顔つきの丸い札と引き出し線で見せる。
// top＝false：引き出し線といる場所の点（駅の名前の下に描く）／true：丸い札（名前の上に描く）。札は画面の上でいつも同じ大きさ。近い場所に何人もいる時は、札だけを横にずらして重ならないようにする（線の先が、本当にいる場所）
function pins(g, cam, W, H, v, t, top) {
  const al = Math.min(1, (0.3 - cam.z) / 0.06); if (!(al > 0) || !v.tok.length) return;
  const u = 1 / cam.z, R = 19, GAP = 2 * R + 6, off = cam.x * cam.z - v.cx, offY = cam.y * cam.z - v.cy, up = y => y - 48 >= offY + R + 64;   // 画面の上のはしに近い時は、札を下に出す
  const L = v.tok.map((p, i) => ({ i, p, ax: p.x, ay: p.y - (p.lift || 0) * 0.3, x: p.x * cam.z, y: p.y * cam.z + (up(p.y * cam.z) ? -48 : 48) }));
  const D = v.dest >= 0 ? [M.nodes[v.dest].x * cam.z, M.nodes[v.dest].y * cam.z - 7] : null;   // 目的地の旗と名前のまん中
  for (let n = 0; n < 24; n++) { for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const A = L[a], B = L[b], dx = B.x - A.x; if (Math.abs(dx) >= GAP || Math.abs(B.y - A.y) >= GAP) continue; const push = (GAP - Math.abs(dx)) / 2 + 0.01, dir = dx >= 0 ? 1 : -1; A.x -= push * dir; B.x += push * dir; }
    if (D) for (const q of L) { const dx = q.x - D[0]; if (Math.abs(dx) < R + 24 && Math.abs(q.y - D[1]) < R + 19) q.x = D[0] + (dx >= 0 ? 1 : -1) * (R + 24); }   // 目的地の旗と名前は、かくさない
  }
  for (const q of L) q.x = Math.max(off + R + 8, Math.min(off + W - R - 8, q.x));
  g.globalAlpha = al; g.lineCap = 'round';
  for (const q of L.slice().sort((a, b) => (a.i === v.mine) - (b.i === v.mine) || a.y - b.y)) {
    const i = q.i, me = i === v.mine, k = me ? 1.16 : 1, r = R * k * u, cx = q.x * u, cy = q.y * u - (i === v.actor ? Math.abs(Math.sin(t * 4)) * 4 * u : 0);
    if (!top) { g.strokeStyle = 'rgba(8,14,44,.9)'; g.lineWidth = 6.5 * u; line(g, q.ax, q.ay, cx, cy); g.strokeStyle = COL[i]; g.lineWidth = 3.4 * u; line(g, q.ax, q.ay, cx, cy); g.fillStyle = '#fff'; circ(g, q.ax, q.ay, 5.6 * u); g.fillStyle = COL[i]; circ(g, q.ax, q.ay, 3.8 * u); continue; }
    g.fillStyle = 'rgba(0,0,0,.35)'; circ(g, cx, cy + 2.5 * u, r + 2.4 * u); g.fillStyle = me ? '#fff36a' : '#fff'; circ(g, cx, cy, r + 2.4 * u); g.fillStyle = COL[i]; circ(g, cx, cy, r); g.fillStyle = '#fffdf0'; circ(g, cx, cy, r - 3.6 * u);
    g.save(); g.beginPath(); g.arc(cx, cy, r - 3.6 * u, 0, TAU); g.clip(); window.HAI.who(g, q.p.char, cx, cy + 29 * k * u, 0.34 * k * u, 'idle', 0, t + i, v.tanuki === i ? 'worry' : 'n'); g.restore();
    if (me) { g.fillStyle = 'rgba(8,14,44,.9)'; star(g, cx + r * 0.8, cy - r * 0.8, 10 * u); g.fillStyle = '#fff36a'; star(g, cx + r * 0.8, cy - r * 0.8, 7.4 * u); }
    if (v.tanuki === i) tanuki(g, cx + r * 1.05, cy + r * 0.55, 0.24 * u, t, false);
  }
  g.globalAlpha = 1;
}
// 空港の路線（版30）：もとの空港から、飛べる空港へ、ゆるい弧の線を引く。点線が先へ流れて、向きが分かる。
// 引いた地図でも見えるように、線と印は「画面での太さ」で描き、まわりの地図は少し暗くする
function airways(g, from, list, t, z, pick) {
  const px = n => n / z; g.save(); g.lineCap = 'round';
  g.fillStyle = 'rgba(6,12,36,.5)'; g.fillRect(-30000, -30000, 60000, 60000);
  const arc = n => { const dx = n.x - from.x, dy = n.y - from.y, k = 0.16 * (dx >= 0 ? -1 : 1); g.beginPath(); g.moveTo(from.x, from.y); g.quadraticCurveTo(from.x + dx / 2 - dy * k, from.y + dy / 2 + dx * k, n.x, n.y); };
  for (const id of list) { arc(M.nodes[id]); g.strokeStyle = 'rgba(8,16,48,.8)'; g.lineWidth = px(5.5); g.stroke(); }
  for (const id of list) { const on = id === pick; arc(M.nodes[id]); g.strokeStyle = on ? '#fff36a' : '#9fe0ff'; g.lineWidth = px(on ? 3.6 : 2.4); g.setLineDash([px(7), px(7)]); g.lineDashOffset = -t * px(22); g.stroke(); }
  g.setLineDash([]); g.lineDashOffset = 0;
  const mark = (n, col, r) => { g.fillStyle = 'rgba(8,16,48,.85)'; circ(g, n.x, n.y, r + px(2)); g.fillStyle = col; circ(g, n.x, n.y, r); if (r * z >= 9) port(g, n, t); };   // 引いた地図では色の丸、寄った地図では空港の札
  for (const id of list) mark(M.nodes[id], id === pick ? '#fff36a' : '#9fe0ff', Math.max(18, px(6)));
  mark(from, '#ffd23c', Math.max(19, px(7.5)));
  for (let i = 0; i < 2; i++) { const u = (t * 0.8 + i / 2) % 1; g.strokeStyle = `rgba(255,220,80,${1 - u})`; g.lineWidth = px(3); g.beginPath(); g.arc(from.x, from.y, Math.max(19, px(7.5)) + px(4 + u * 16), 0, TAU); g.stroke(); }
  g.restore();
}
// 路線の空港の名前：ほかの名前と重ならない場所（下・上・右・左）をさがして置く
function airNames(g, from, list, z, pick) {
  const px = n => n / z, fs = Math.max(13, px(11.5)), r = Math.max(18, px(6)) + px(3), used = [];
  const hit = b => used.some(u => b[0] < u[2] && u[0] < b[2] && b[1] < u[3] && u[1] < b[3]);
  const put = (n, s, col, size) => { g.font = `800 ${size}px ${FONT}`; const w = g.measureText(s).width + size * 0.5, h = size * 1.25, gap = r + h / 2;
    const cand = [[0, gap], [0, -gap], [r + w / 2, 0], [-r - w / 2, 0], [r + w / 2, gap * 0.8], [-r - w / 2, gap * 0.8], [r + w / 2, -gap * 0.8], [-r - w / 2, -gap * 0.8], [0, gap + h], [0, -gap - h]];
    let c = cand.find(([dx, dy]) => !hit([n.x + dx - w / 2, n.y + dy - h / 2, n.x + dx + w / 2, n.y + dy + h / 2])) || cand[0];
    used.push([n.x + c[0] - w / 2, n.y + c[1] - h / 2, n.x + c[0] + w / 2, n.y + c[1] + h / 2]); outlined(g, s, n.x + c[0], n.y + c[1], size, col); };
  for (const id of [from.id, ...list]) { const n = M.nodes[id]; used.push([n.x - r, n.y - r, n.x + r, n.y + r]); }
  put(from, from.name + 'から', '#ffd23c', fs * 1.15);
  for (const id of list.slice().sort((a, b) => M.nodes[a].y - M.nodes[b].y)) put(M.nodes[id], M.nodes[id].name.replace('空港', ''), id === pick ? '#fff36a' : '#e6f6ff', fs);
}
// 新幹線の路線図（版31）：地図を暗くして、新幹線の線と駅だけを明るく出す。もとの駅があれば、さいころの目（何駅先か）を数字で出す
function shinMap(g, sh, t, z, dest, pick) {
  const px = n => n / z, no = new Map(); g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.fillStyle = 'rgba(6,12,36,.55)'; g.fillRect(-30000, -30000, 60000, 60000);
  if (sh.from >= 0) for (let n = 1; n <= sh.max; n++) for (const o of M.shinExact(sh.from, n)) if (o.to !== sh.from) no.set(o.to, n);
  for (const [w, c] of [[9, 'rgba(8,16,48,.9)'], [6.5, '#fff'], [3.8, '#2f8fff']]) { g.strokeStyle = c; g.lineWidth = Math.max(w, px(w * 0.85)); g.beginPath(); for (const [a, b] of M.shinLinks) { const p = M.nodes[a], q = M.nodes[b]; g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); } g.stroke(); }
  const l = M.stations.filter(n => n.shin), r = Math.max(9, px(4.2)), R = Math.max(17, px(8)), fs = Math.max(14, px(11)), used = [];
  for (const n of l) { const k = no.get(n.id), me = n.id === sh.from, q = me || k ? R : r; g.fillStyle = '#0c1a42'; circ(g, n.x, n.y, q + px(1.6)); g.fillStyle = me ? '#ffd23c' : n.id === pick ? '#fff36a' : k ? '#ffffff' : '#bfe0ff'; circ(g, n.x, n.y, q); if (k) txt(g, String(k), n.x, n.y + q * 0.06, q * 1.35, '#0f3f9a'); used.push([n.x - q, n.y - q, n.x + q, n.y + q]); }
  if (sh.from >= 0) { const f = M.nodes[sh.from], u = (t * 0.8) % 1; g.strokeStyle = `rgba(255,220,80,${1 - u})`; g.lineWidth = px(3); g.beginPath(); g.arc(f.x, f.y, R + px(3 + u * 14), 0, TAU); g.stroke(); }
  const hit = b => used.some(u => b[0] < u[2] && u[0] < b[2] && b[1] < u[3] && u[1] < b[3]), ends = n => M.shinNext[n.id].length !== 2, rank = n => n.id === sh.from ? 0 : n.id === dest ? 1 : no.has(n.id) ? 2 : BIG.includes(n.name) ? 3 : ends(n) ? 4 : 5;
  for (const n of l.sort((a, b) => rank(a) - rank(b) || a.id - b.id)) {   // 名前は大事な駅から置き、重なる時は出さない（広げると、全部出る）
    const k = rank(n), z2 = k < 2 ? fs * 1.15 : fs, q = (k === 0 || no.has(n.id) ? R : r) + px(3); g.font = `800 ${z2}px ${FONT}`; const w = g.measureText(n.name).width + z2 * 0.3, h = z2 * 1.15;
    const c = [[0, q + h / 2], [0, -q - h / 2], [q + w / 2, 0], [-q - w / 2, 0], [q + w / 2, q], [-q - w / 2, q], [q + w / 2, -q], [-q - w / 2, -q]].find(([dx, dy]) => !hit([n.x + dx - w / 2, n.y + dy - h / 2, n.x + dx + w / 2, n.y + dy + h / 2])); if (!c) continue;
    used.push([n.x + c[0] - w / 2, n.y + c[1] - h / 2, n.x + c[0] + w / 2, n.y + c[1] + h / 2]); outlined(g, n.name, n.x + c[0], n.y + c[1], z2, k === 0 ? '#ffd23c' : n.id === dest ? '#ffb0c8' : n.id === pick ? '#fff36a' : '#fff'); }
  g.restore();
}
function map(g, cam, W, H, S, v, t) {
  const m = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3][v.mi || 0], se = SEASON(m);
  sea(g, W, H, se);
  g.save(); g.translate(v.cx, v.cy); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
  const vis = n => Math.abs(n.x - cam.x) < W / cam.z + 90 && Math.abs(n.y - cam.y) < H / cam.z + 90;
  if (!v.calm) waves(g, cam, W, H, t);
  land(g, t, se); if (vis({ x: M.dreamAt[0], y: M.dreamAt[1] }) || cam.z < 0.5) dreamLand(g, t);
  { const il = M.nodes[M.isle]; if (vis(il)) isleLand(g, il.x, il.y, t); }
  if (M.fuji && vis({ x: M.fuji[0], y: M.fuji[1] - 60 })) fujiBig(g, M.fuji[0], M.fuji[1], t);
  PORTS = !S || window.TETSU.airSq(S); marks(g, t, vis); window.AOYUME.marks(g, S, t, vis); rail(g, t, PORTS, !S || window.TETSU.ways(S), cam.z); FINE = !S || window.TETSU.ways(S);
  const traps = S ? S.traps : null;
  for (const n of M.nodes) if (n.type !== 's' && vis(n)) { if (n.type !== 'a' && n.type !== 'v') square(g, n, t, traps && traps[n.id]); else if (PORTS) (n.type === 'a' ? port : mart)(g, n, t); }
  if (v.path && v.path.length > 1) { g.strokeStyle = v.optKind === 'shin' ? '#8ff0ff' : '#fff36a'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([2, 13]); g.lineDashOffset = -t * 40; g.beginPath(); v.path.forEach((id, i) => { const n = M.nodes[id]; i ? g.lineTo(n.x, n.y) : g.moveTo(n.x, n.y); }); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; }
  for (const n of M.stations) if (vis(n)) station(g, n, S, cam.z, t);
  if (S && S.fest && vis(M.nodes[S.fest.node])) festMark(g, M.nodes[S.fest.node], S.fest.kind, t);
  const grow = Math.max(1, 0.5 / cam.z);
  if (PORTS && v.routes != null && v.routeTo) airways(g, M.nodes[v.routes], v.routeTo, t, cam.z, v.pick);
  if (v.shin) shinMap(g, v.shin, t, cam.z, v.dest, v.pick);
  if (v.opts) for (const o of v.opts) { const n = M.nodes[o], on = o === v.pick, r = ((n.type === 's' ? 30 : n.type === 'b' || n.type === 'r' ? 17.5 : n.type === 'a' || n.type === 'v' ? 23 : 21) + Math.sin(t * 6 + o) * 2.5) * grow; g.strokeStyle = on ? '#fff36a' : v.optKind ? '#8ff0ff' : '#fff'; g.lineWidth = (on ? 6 : 3.4) * grow; g.beginPath(); g.arc(n.x, n.y, r, 0, TAU); g.stroke(); if (on) { g.fillStyle = 'rgba(255,243,106,.28)'; circ(g, n.x, n.y, r); } }
  if (v.dest >= 0) { const n = M.nodes[v.dest]; for (let i = 0; i < 2; i++) { const u = (t * 0.7 + i / 2) % 1; g.strokeStyle = `rgba(255,95,141,${1 - u})`; g.lineWidth = 5 * grow; g.beginPath(); g.arc(n.x, n.y, (24 + u * 40) * grow, 0, TAU); g.stroke(); } }
  if (v.dest >= 0) { const n = M.nodes[v.dest], s = Math.max(1, 0.62 / cam.z), by = n.y - 26 - Math.abs(Math.sin(t * 3)) * 6; g.save(); g.translate(n.x, by); g.scale(s, s); g.fillStyle = '#fff'; g.fillRect(-2, -40, 4, 40); g.fillStyle = '#ff3d6e'; poly(g, 2, -40, 34, -31, 2, -21); txt(g, '目', 13, -30.5, 11, '#fff'); g.restore(); }
  // コマ
  const at = new Map(); v.tok.forEach((p, i) => { const k = Math.round(p.x) + ',' + Math.round(p.y); if (!at.has(k)) at.set(k, []); at.get(k).push(i); });
  const order = v.tok.map((p, i) => i).sort((a, b) => (a === v.actor) - (b === v.actor) || v.tok[a].y - v.tok[b].y), s = Math.max(0.9, Math.min(2.6, 0.8 / cam.z));
  if (v.giant && v.tanuki >= 0) { const p = v.tok[v.tanuki]; window.AOGIANT.onMap(g, p.x + 6 * s, p.y - (p.lift || 0) - 6 * s, 1.35 * s, t, v.opts ? 0.34 : 0.94); }   // 巨大化した大王は、コマの後ろにそびえる
  for (const i of order) {
    const p = v.tok[i], l = at.get(Math.round(p.x) + ',' + Math.round(p.y)), k = l.indexOf(i), ox = (k - (l.length - 1) / 2) * 22 * s, x = p.x + ox; let y = p.y + 5 - (p.lift || 0);
    g.fillStyle = 'rgba(0,0,0,.35)'; oval(g, x, p.y + 7, 14 * s, 5.5 * s);
    if (p.ride === 'ship') { ship(g, x, y + 4 * s, 0.5 * s, t + i); y -= 13 * s; } else if (p.ride === 'train') { train(g, x, y - 2 * s, 0.6 * s, t); y -= 14 * s; } else if (p.ride === 'plane') { plane(g, x, y - 4 * s, 0.62 * s, t); y -= 12 * s; } else if (p.ride === 'balloon') balloon(g, x, y - 34 * s, 0.6 * s, t); else if (p.ride === 'rocket') rocket(g, x, y, 1.15 * s, t, p.dir, p.fire);
    else { g.fillStyle = COL[i]; oval(g, x, y + 2, 14 * s, 6 * s); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(x, y + 2, 14 * s, 6 * s, 0, 0, TAU); g.stroke(); }
    if (v.shield && v.shield[i]) glow(g, '#ffd45a', x, y - 16 * s, 34 * s, 0.5 + 0.2 * Math.sin(t * 5));
    window.HAI.who(g, p.char, x, y, 0.36 * s, i === v.actor ? (p.moving ? 'jump' : 'idle') : 'idle', (t * 1.4) % 1.3, t + i, v.tanuki === i ? 'worry' : i === v.actor ? 'joy' : 'n');
    if (p.ride) { g.fillStyle = COL[i]; circ(g, x, y - 47 * s, 3.4 * s); }
    if (v.tanuki === i && v.mini) window.AOGIANT.chibi(g, x + 32 * s, y + 6, 0.62 * s, t, p.moving ? 'joy' : 'n'); else if (v.tanuki === i && !v.giant) tanuki(g, x + 34 * s, y + 4, 0.52 * s, t, v.big);
    if (v.fairy === i) fairy(g, x - 27 * s, y - 34 * s, 0.34 * s, t + i);
    if (v.rest && v.rest[i]) outlined(g, 'Zzz', x + 14 * s, y - 46 * s - Math.sin(t * 2) * 3, 12 * s, '#cfe6ff');
    if (i === v.actor && !p.moving) { const ay = y - 50 * s - Math.abs(Math.sin(t * 5)) * 5; g.fillStyle = COL[i]; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 9 * s, ay - 10 * s); g.lineTo(x + 9 * s, ay - 10 * s); g.lineTo(x, ay); g.closePath(); g.fill(); g.stroke(); }
  }
  pins(g, cam, W, H, v, t, false);
  // 駅の名前：駅の絵の上に重ねて、大きく描く（コマの後に描くので、人がいても読める。拡大に合わせて、読める大きさにする）
  const fz = Math.max(13 / cam.z, Math.min(21, 18 / cam.z));
  for (const n of M.stations) {
    if (!vis(n)) continue; const key = n.id === v.dest || (v.opts && v.opts.includes(n.id)) || (S && S.fest && S.fest.node === n.id);
    if (cam.z < 0.34 && !key && !BIG.includes(n.name)) continue;
    if (v.shin) continue; if (v.routes != null && cam.z < 0.62 && n.id !== v.dest) continue;   // 路線を見ている時（引いた地図）は、空港の名前が読めるように、駅の名前は目的地だけにする
    if (cam.z < 0.62 && !key && (n.fukui || n.dream) && !BIG.includes(n.name)) continue;
    outlined(g, n.name, n.x, n.y + 4, fz, n.id === v.dest ? '#ffb0c8' : n.dream ? '#ffd6f5' : n.fukui ? '#ffe9a0' : '#fff');
  }
  if (PORTS && !v.shin) for (const id of M.ports) { const n = M.nodes[id]; if (!vis(n)) continue; if (v.routes != null && (id === v.routes || v.routeTo.includes(id))) continue; const key = v.opts && v.opts.includes(id); if (cam.z < 0.62 && !key) continue; outlined(g, n.name, n.x, n.y + 24, fz * 0.6, key && id === v.pick ? '#fff36a' : '#d6f1ff'); }
  if (PORTS && v.routes != null && v.routeTo) airNames(g, M.nodes[v.routes], v.routeTo, cam.z, v.pick);   // 空港の名前（小さめ）
  if (PORTS && cam.z >= 0.62 && !v.shin) for (const id of M.marts) { const n = M.nodes[id]; if (vis(n)) outlined(g, M.nodes[n.st].name + (FINE && n.fine ? '名店' : '売り場'), n.x, n.y + 24, fz * 0.6, v.pick === id ? '#fff36a' : '#ffe9a8'); }   // カード売り場の名前（小さめ。となりの駅の名前をつける）
  pins(g, cam, W, H, v, t, true);
  for (const f of v.floats) { const u = (performance.now() - f.t0) / 1400; if (u >= 0 && u < 1) { g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; outlined(g, f.text, f.x, f.y - 46 * s - u * 40 / cam.z, 19 / cam.z, f.col); g.globalAlpha = 1; } }
  g.restore();
  weather(g, W, H, t, se, v.calm);
}
return { landPath, MARKS, map, tanuki, fairy, ship, train, plane, chest, art, star, glow, txt, outlined, rr, COL, FONT, RAINBOW };
})();
