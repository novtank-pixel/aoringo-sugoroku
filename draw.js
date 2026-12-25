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
function art(g, kind, x, y, z, t) { const f = ART[kind]; if (!f) return; g.save(); g.translate(x, y); g.scale(z, z); f(g, t); g.restore(); }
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
// 海ぞいの駅や線路が海に浮かないように、線路の下に陸を足す（一度だけ形を作る）
let PADS = null;
function pads() {
  if (PADS) return PADS; const line = new Path2D(), spot = new Path2D(), on = new Set();
  for (const [a, b, kind] of M.links) if (kind === 0) { const A = M.nodes[a], B = M.nodes[b]; line.moveTo(A.x, A.y); line.lineTo(B.x, B.y); on.add(a); on.add(b); }
  for (const s of M.stations) if (!s.dream) on.add(s.id);
  for (const id of on) { const n = M.nodes[id], r = n.type === 's' ? 40 : 22; spot.moveTo(n.x + r, n.y); spot.arc(n.x, n.y, r, 0, TAU); }
  return (PADS = { line, spot });
}
function land(g, t, se) {
  g.lineJoin = 'round'; const c = LANDC[se], q = g.createLinearGradient(0, 150, 0, 2500); q.addColorStop(0, c[0]); q.addColorStop(0.55, c[1]); q.addColorStop(1, c[2]);
  const P = pads(), edge = se === 4 ? '#ffffff' : '#c7f2b4'; g.lineCap = 'round';
  for (const p of M.land) { path(g, p); g.strokeStyle = 'rgba(140,215,255,.2)'; g.lineWidth = 28; g.stroke(); }
  g.strokeStyle = edge; g.lineWidth = 6; for (const p of M.land) { path(g, p); g.stroke(); } g.stroke(P.spot); g.lineWidth = 50; g.stroke(P.line);   // 海岸線（内側は、あとで陸の色がかぶさる）
  g.fillStyle = q; for (const p of M.land) { path(g, p); g.fill(); } g.fill(P.spot); g.strokeStyle = q; g.lineWidth = 44; g.stroke(P.line);
  path(g, M.lake); g.fillStyle = '#2a6fb0'; g.fill();
  const F = M.stations[M.byName['福井']]; glow(g, '#ffe27a', F.x, F.y, 280, 0.34);
  const word = (s, lon, lat, z) => { const [x, y] = M.proj(lon, lat); txt(g, s, x, y, z, se === 4 ? 'rgba(60,90,120,.34)' : 'rgba(235,255,225,.38)'); };
  word('北海道', 143.0, 43.35, 56); word('東北', 141.2, 39.2, 48); word('関東', 140.15, 36.05, 34); word('中部', 138.0, 35.6, 36); word('近畿', 135.6, 34.25, 34); word('中国', 132.9, 34.85, 40); word('四国', 133.4, 34.0, 36); word('九州', 131.0, 32.4, 42); word('福井', 135.45, 36.2, 66);
  const sw = (s, lon, lat, z) => { const [x, y] = M.proj(lon, lat); txt(g, s, x, y, z, 'rgba(190,225,255,.3)'); }; sw('日本海', 134.6, 37.9, 64); sw('太平洋', 136.4, 31.9, 70); sw('沖縄', 129.9, 30.0, 34);
}
// 夢の国の島：魔法の光につつまれている
const RAINBOW = ['#ff8fb1', '#ffb36b', '#ffe27a', '#9be15d', '#8fd3ff', '#d6a8ff'];
function dreamLand(g, t) {
  const [cx, cy] = M.dreamAt; path(g, M.dream); g.strokeStyle = `rgba(255,170,240,${0.22 + 0.08 * Math.sin(t * 2)})`; g.lineWidth = 34; g.stroke();
  const q = g.createRadialGradient(cx, cy, 30, cx, cy, 440); q.addColorStop(0, '#b78cff'); q.addColorStop(0.45, '#7a52d0'); q.addColorStop(1, '#4a2f9a'); g.fillStyle = q; g.fill(); g.strokeStyle = '#ffd9f6'; g.lineWidth = 3.4; g.stroke();
  g.lineWidth = 7; RAINBOW.forEach((c, i) => { g.strokeStyle = c; g.globalAlpha = 0.3; g.beginPath(); g.arc(cx, cy + 40, 250 - i * 7, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }); g.globalAlpha = 1;
  for (let i = 0; i < 26; i++) { const a = rnd(i) * TAU, r = 60 + rnd(i + 40) * 420, al = 0.35 + 0.65 * Math.abs(Math.sin(t * (1 + rnd(i + 3)) + i)); g.globalAlpha = al; g.fillStyle = i % 3 ? '#fff6c8' : '#ffc8f0'; star(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.5 + rnd(i + 7) * 4, t * 0.6 + i); } g.globalAlpha = 1;
  txt(g, '夢の国', cx + 250, cy - 330, 54, 'rgba(255,225,250,.5)');
}
function rail(g, t) {
  g.lineCap = 'round';
  for (const [a, b] of M.shinLinks) { const p = M.nodes[a], q = M.nodes[b]; g.strokeStyle = 'rgba(120,205,255,.3)'; g.lineWidth = 15; line(g, p.x, p.y, q.x, q.y); }   // 新幹線の光の帯
  for (const [a, b, kind] of M.links) {
    const p = M.nodes[a], q = M.nodes[b];
    if (kind === 1) { g.setLineDash([4, 10]); g.strokeStyle = 'rgba(190,235,255,.9)'; g.lineWidth = 4; line(g, p.x, p.y, q.x, q.y); g.setLineDash([]); }
    else if (kind === 2) { g.strokeStyle = 'rgba(255,200,245,.5)'; g.lineWidth = 9; line(g, p.x, p.y, q.x, q.y); g.setLineDash([1, 11]); g.lineDashOffset = -t * 9; g.strokeStyle = '#fff6a8'; g.lineWidth = 4.6; line(g, p.x, p.y, q.x, q.y); g.setLineDash([]); g.lineDashOffset = 0; }
    else if (kind === 3) { g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 13; line(g, p.x, p.y, q.x, q.y); g.setLineDash([9, 9]); g.lineDashOffset = -t * 14; g.strokeStyle = '#ffffff'; g.lineWidth = 3.4; line(g, p.x, p.y, q.x, q.y); g.setLineDash([]); g.lineDashOffset = 0; }
    else { g.strokeStyle = '#3b2d22'; g.lineWidth = 8; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); g.setLineDash([6, 7]); g.strokeStyle = '#f4e8c8'; g.lineWidth = 3.4; g.stroke(); g.setLineDash([]); }
  }
}
// 名所のかざり
const MARKS = {
  fuji(g) { g.fillStyle = '#6d8fe0'; poly(g, -32, 15, -7, -24, 7, -24, 32, 15); g.fillStyle = '#fff'; poly(g, -12, -16, -7, -24, 7, -24, 12, -16, 6, -11, 0, -17, -6, -11); },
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
};
function marks(g, t, vis) { for (const [k, x, y] of M.marks) { if (!MARKS[k] || !vis({ x, y })) continue; g.save(); g.translate(x, y); g.scale(1.25, 1.25); g.globalAlpha = 0.92; MARKS[k](g, t); g.restore(); } }
const SQ = { b: ['#5aa8ff', '#1f6fe0'], r: ['#ff7a8c', '#e0283f'], c: ['#ffe07a', '#f0a81c'], q: ['#c79aff', '#7a3fd0'], g: ['#7ae8a0', '#1f9a58'] };
function square(g, n, t, trap) {
  const R = 14, c = SQ[n.type], { x, y } = n; g.fillStyle = 'rgba(0,0,0,.3)'; circ(g, x, y + 3, R);
  const q = g.createLinearGradient(0, y - R, 0, y + R); q.addColorStop(0, c[0]); q.addColorStop(1, c[1]); g.fillStyle = q; circ(g, x, y, R); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.3)'; oval(g, x - 4, y - 6.5, 6, 3, -0.5);
  if (n.type === 'c') { g.save(); g.translate(x, y); g.rotate(-0.18); g.fillStyle = '#fff'; rr(g, -6, -8.5, 12, 17, 2.5); g.fill(); g.fillStyle = '#ff6b8b'; circ(g, 0, 0, 3.4); g.restore(); }
  else if (n.type === 'q') txt(g, '？', x, y + 1, 17, '#fff');
  else if (n.type === 'g') { g.fillStyle = '#fff36a'; star(g, x, y, 9, Math.sin(t * 2 + n.id) * 0.3); }
  else { g.fillStyle = '#fff'; g.fillRect(x - 7, y - 2, 14, 4); if (n.type === 'b') g.fillRect(x - 2, y - 7, 4, 14); }
  if (trap) { glow(g, '#a55cff', x, y, 30 + Math.sin(t * 5) * 4, 0.8); g.fillStyle = 'rgba(20,6,40,.9)'; circ(g, x, y, R + 2); g.fillStyle = '#ffe9a8'; poly(g, x - 9, y - 4, x - 2, y - 1, x - 8, y + 3); poly(g, x + 9, y - 4, x + 2, y - 1, x + 8, y + 3); }
}
function badge(g, x, y, col, draw) { g.fillStyle = 'rgba(0,0,0,.3)'; circ(g, x, y + 1.5, 8); g.fillStyle = col; circ(g, x, y, 8); g.save(); g.translate(x, y); draw(); g.restore(); }
function station(g, st, S, z, t) {
  const { x, y } = st, own = st.props.map(p => S ? S.owner[p] : -1), mono = own[0] >= 0 && own.every(o => o === own[0]) ? own[0] : -1;
  if (st.shin) { g.fillStyle = 'rgba(140,215,255,.55)'; oval(g, x, y + 11, 27, 10); }
  g.fillStyle = 'rgba(0,0,0,.3)'; oval(g, x, y + 11, 21, 8);
  if (st.name === 'お城の広場') {                      // 夢の国のお城
    glow(g, '#ffc8f0', x, y - 20, 70 + Math.sin(t * 3) * 5, 0.5); g.fillStyle = '#f6efff'; g.fillRect(x - 21, y - 8, 42, 22); g.fillRect(x - 25, y - 22, 10, 36); g.fillRect(x + 15, y - 22, 10, 36); g.fillRect(x - 7, y - 34, 14, 40);
    g.fillStyle = mono >= 0 ? COL[mono] : '#5b8cff'; poly(g, x - 28, y - 21, x - 20, y - 40, x - 12, y - 21); poly(g, x + 12, y - 21, x + 20, y - 40, x + 28, y - 21); g.fillStyle = mono >= 0 ? COL[mono] : '#ff8fc8'; poly(g, x - 10, y - 33, x, y - 58, x + 10, y - 33);
    g.fillStyle = '#7a5ab8'; rr(g, x - 5, y, 10, 14, 5); g.fill(); g.fillStyle = '#ffe27a'; star(g, x, y - 62, 6, t); g.fillRect(x - 21, y - 9, 42, 2.5);
  } else if (st.dream) {                               // 夢の国のパビリオン
    g.fillStyle = '#fff6fd'; rr(g, x - 16, y - 8, 32, 21, 4); g.fill(); g.fillStyle = '#ffb8e6'; for (let i = 0; i < 4; i++) g.fillRect(x - 16 + i * 9, y - 8, 4.5, 21);
    g.fillStyle = mono >= 0 ? COL[mono] : '#a55cff'; g.beginPath(); g.moveTo(x - 22, y - 7); g.quadraticCurveTo(x - 6, y - 14, x, y - 28); g.quadraticCurveTo(x + 6, y - 14, x + 22, y - 7); g.closePath(); g.fill();
    g.fillStyle = '#7a5ab8'; rr(g, x - 4.5, y + 1, 9, 12, 4); g.fill(); g.fillStyle = '#ffe27a'; star(g, x, y - 31, 5.5, t + st.id);
  } else {
    g.fillStyle = st.fukui ? '#fff3c2' : '#fff'; rr(g, x - 17, y - 9, 34, 22, 4); g.fill();
    g.fillStyle = mono >= 0 ? COL[mono] : st.fukui ? '#e8743c' : '#5b6bd0'; poly(g, x - 22, y - 7, x, y - 24, x + 22, y - 7);
    g.fillStyle = '#7a5a3a'; rr(g, x - 4.5, y + 1, 9, 12, 3); g.fill(); g.fillStyle = '#ffe9a0'; g.fillRect(x - 13, y - 3, 6, 6); g.fillRect(x + 7, y - 3, 6, 6);
  }
  if (mono >= 0 && st.name !== 'お城の広場') { const cy = st.dream ? -10 : 0; g.fillStyle = '#ffe27a'; poly(g, x - 9, y - 24 + cy, x - 11, y - 36 + cy, x - 5, y - 30 + cy, x, y - 39 + cy, x + 5, y - 30 + cy, x + 11, y - 36 + cy, x + 9, y - 24 + cy); }
  const k = st.props.length, gap = Math.min(8, 40 / Math.max(1, k - 1)), dot = Math.min(3.4, gap * 0.55); own.forEach((o, i) => { g.fillStyle = o >= 0 ? COL[o] : 'rgba(255,255,255,.35)'; circ(g, x + (i - (k - 1) / 2) * gap, y + 19, dot); });
  if (st.shop) badge(g, x + 21, y - 16, '#ffc93c', () => { g.rotate(-0.2); g.fillStyle = '#7a4a10'; rr(g, -3, -4.5, 6, 9, 1.4); g.fill(); });
  if (st.air) badge(g, x - 21, y - 16, '#8fd3ff', () => { g.rotate(-0.5); g.fillStyle = '#16305a'; rr(g, -5.5, -1.3, 11, 2.6, 1.3); g.fill(); poly(g, -1.5, 0, 1.5, 0, -1.5, 5.5, -3.5, 5.5); poly(g, -1.5, 0, 1.5, 0, -1.5, -5.5, -3.5, -5.5); });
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
function map(g, cam, W, H, S, v, t) {
  const m = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3][v.mi || 0], se = SEASON(m);
  sea(g, W, H, se);
  g.save(); g.translate(v.cx, v.cy); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
  const vis = n => Math.abs(n.x - cam.x) < W / cam.z + 90 && Math.abs(n.y - cam.y) < H / cam.z + 90;
  if (!v.calm) waves(g, cam, W, H, t);
  land(g, t, se); if (vis({ x: M.dreamAt[0], y: M.dreamAt[1] }) || cam.z < 0.5) dreamLand(g, t);
  marks(g, t, vis); rail(g, t);
  const traps = S ? S.traps : null;
  for (const n of M.nodes) if (n.type !== 's' && vis(n)) square(g, n, t, traps && traps[n.id]);
  if (v.path && v.path.length > 1) { g.strokeStyle = v.optKind === 'shin' ? '#8ff0ff' : '#fff36a'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([2, 13]); g.lineDashOffset = -t * 40; g.beginPath(); v.path.forEach((id, i) => { const n = M.nodes[id]; i ? g.lineTo(n.x, n.y) : g.moveTo(n.x, n.y); }); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; }
  for (const n of M.stations) if (vis(n)) station(g, n, S, cam.z, t);
  if (S && S.fest && vis(M.nodes[S.fest.node])) festMark(g, M.nodes[S.fest.node], S.fest.kind, t);
  const grow = Math.max(1, 0.5 / cam.z);
  if (v.opts) for (const o of v.opts) { const n = M.nodes[o], on = o === v.pick, r = ((n.type === 's' ? 30 : 21) + Math.sin(t * 6 + o) * 2.5) * grow; g.strokeStyle = on ? '#fff36a' : v.optKind ? '#8ff0ff' : '#fff'; g.lineWidth = (on ? 6 : 3.4) * grow; g.beginPath(); g.arc(n.x, n.y, r, 0, TAU); g.stroke(); if (on) { g.fillStyle = 'rgba(255,243,106,.28)'; circ(g, n.x, n.y, r); } }
  if (v.dest >= 0) { const n = M.nodes[v.dest]; for (let i = 0; i < 2; i++) { const u = (t * 0.7 + i / 2) % 1; g.strokeStyle = `rgba(255,95,141,${1 - u})`; g.lineWidth = 5 * grow; g.beginPath(); g.arc(n.x, n.y, (24 + u * 40) * grow, 0, TAU); g.stroke(); } }
  // 駅の名前（拡大に合わせて、読める大きさにする）
  const fz = Math.max(12 / cam.z, Math.min(17, 14 / cam.z));
  for (const n of M.stations) {
    if (!vis(n)) continue; const key = n.id === v.dest || (v.opts && v.opts.includes(n.id)) || (S && S.fest && S.fest.node === n.id);
    if (cam.z < 0.34 && !key && !BIG.includes(n.name)) continue;
    if (cam.z < 0.62 && !key && (n.fukui || n.dream) && !BIG.includes(n.name)) continue;
    outlined(g, n.name, n.x, n.y + 22 + fz * 0.62, fz, n.id === v.dest ? '#ffb0c8' : n.dream ? '#ffd6f5' : n.fukui ? '#ffe9a0' : '#fff');
  }
  if (v.dest >= 0) { const n = M.nodes[v.dest], s = Math.max(1, 0.62 / cam.z), by = n.y - 26 - Math.abs(Math.sin(t * 3)) * 6; g.save(); g.translate(n.x, by); g.scale(s, s); g.fillStyle = '#fff'; g.fillRect(-2, -40, 4, 40); g.fillStyle = '#ff3d6e'; poly(g, 2, -40, 34, -31, 2, -21); txt(g, '目', 13, -30.5, 11, '#fff'); g.restore(); }
  // コマ
  const at = new Map(); v.tok.forEach((p, i) => { const k = Math.round(p.x) + ',' + Math.round(p.y); if (!at.has(k)) at.set(k, []); at.get(k).push(i); });
  const order = v.tok.map((p, i) => i).sort((a, b) => (a === v.actor) - (b === v.actor) || v.tok[a].y - v.tok[b].y), s = Math.max(0.9, Math.min(2.6, 0.8 / cam.z));
  for (const i of order) {
    const p = v.tok[i], l = at.get(Math.round(p.x) + ',' + Math.round(p.y)), k = l.indexOf(i), ox = (k - (l.length - 1) / 2) * 22 * s, x = p.x + ox; let y = p.y + 5 - (p.lift || 0);
    g.fillStyle = 'rgba(0,0,0,.35)'; oval(g, x, p.y + 7, 14 * s, 5.5 * s);
    if (p.ride === 'ship') { ship(g, x, y + 4 * s, 0.5 * s, t + i); y -= 13 * s; } else if (p.ride === 'train') { train(g, x, y - 2 * s, 0.6 * s, t); y -= 14 * s; } else if (p.ride === 'plane') { plane(g, x, y - 4 * s, 0.62 * s, t); y -= 12 * s; } else if (p.ride === 'balloon') balloon(g, x, y - 34 * s, 0.6 * s, t);
    else { g.fillStyle = COL[i]; oval(g, x, y + 2, 14 * s, 6 * s); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(x, y + 2, 14 * s, 6 * s, 0, 0, TAU); g.stroke(); }
    if (v.shield && v.shield[i]) glow(g, '#ffd45a', x, y - 16 * s, 34 * s, 0.5 + 0.2 * Math.sin(t * 5));
    window.HAI.who(g, p.char, x, y, 0.36 * s, i === v.actor ? (p.moving ? 'jump' : 'idle') : 'idle', (t * 1.4) % 1.3, t + i, v.tanuki === i ? 'worry' : i === v.actor ? 'joy' : 'n');
    if (p.ride) { g.fillStyle = COL[i]; circ(g, x, y - 47 * s, 3.4 * s); }
    if (v.tanuki === i) tanuki(g, x + 34 * s, y + 4, 0.52 * s, t, v.big);
    if (v.fairy === i) fairy(g, x - 27 * s, y - 34 * s, 0.34 * s, t + i);
    if (v.rest && v.rest[i]) outlined(g, 'Zzz', x + 14 * s, y - 46 * s - Math.sin(t * 2) * 3, 12 * s, '#cfe6ff');
    if (i === v.actor && !p.moving) { const ay = y - 50 * s - Math.abs(Math.sin(t * 5)) * 5; g.fillStyle = COL[i]; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 9 * s, ay - 10 * s); g.lineTo(x + 9 * s, ay - 10 * s); g.lineTo(x, ay); g.closePath(); g.fill(); g.stroke(); }
  }
  for (const f of v.floats) { const u = (performance.now() - f.t0) / 1400; if (u >= 0 && u < 1) { g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; outlined(g, f.text, f.x, f.y - 46 * s - u * 40 / cam.z, 19 / cam.z, f.col); g.globalAlpha = 1; } }
  g.restore();
  weather(g, W, H, t, se, v.calm);
}
return { map, tanuki, fairy, ship, train, plane, chest, art, star, glow, txt, outlined, rr, COL, FONT, RAINBOW };
})();
