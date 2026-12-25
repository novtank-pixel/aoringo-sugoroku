// てつたびナイト：地図・駅・コマ・タヌキの絵。全部この作品のために描いた物。計算には関わらない
window.TDRAW = (() => {
'use strict';
const TAU = Math.PI * 2, M = window.TMAP, FONT = '"Kaisei Decol","Hiragino Mincho ProN","Noto Serif JP",serif';
const COL = ['#ff5f8d', '#3fa9ff', '#ffb52e', '#8a6bff'];   // 席の色
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const oval = (g, x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
function txt(g, s, x, y, z, col, al = 'center', max) { g.font = `800 ${z}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; if (max) g.fillText(s, x, y, max); else g.fillText(s, x, y); }
function outlined(g, s, x, y, z, col, edge = 'rgba(8,14,44,.92)') { g.font = `800 ${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = z * 0.3; g.strokeStyle = edge; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }

// こまったぬき：足もとが (x, y)、背の高さ約 90*z。葉っぱを頭にのせた、下がりまゆの子だぬき。big＝大きくばけた姿
function tanuki(g, x, y, z, t = 0, big = false) {
  g.save(); g.translate(x, y + Math.sin(t * 5) * 2 * z); g.scale(z, z);
  const fur = big ? '#7a4a78' : '#b9824a', dark = big ? '#43264a' : '#5c3a22', belly = big ? '#e8d2ee' : '#f4dcb0';
  g.save(); g.translate(24, -20); g.rotate(-0.55 + Math.sin(t * 4) * 0.14); g.fillStyle = fur; oval(g, 14, 0, 21, 12); g.fillStyle = dark; oval(g, 27, 0, 8, 10); oval(g, 12, 0, 4, 11.4); g.restore();   // しっぽ
  g.fillStyle = dark; oval(g, -13, -3, 10, 5); oval(g, 13, -3, 10, 5);
  g.fillStyle = fur; oval(g, 0, -24, 26, 24); g.fillStyle = belly; oval(g, 0, -20, 16, 16);
  g.fillStyle = dark; g.beginPath(); g.arc(0, -20, 3, 0, TAU); g.fill();
  g.fillStyle = fur; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 9, -70); g.lineTo(s * 30, -78); g.lineTo(s * 26, -52); g.fill(); g.fillStyle = dark; g.beginPath(); g.moveTo(s * 15, -69); g.lineTo(s * 26, -73); g.lineTo(s * 23, -59); g.fill(); g.fillStyle = fur; }
  oval(g, 0, -54, 30, 23); g.fillStyle = belly; oval(g, 0, -45, 17, 12);
  g.fillStyle = dark; oval(g, -13, -56, 11, 9, 0.45); oval(g, 13, -56, 11, 9, -0.45);
  g.fillStyle = '#fff'; oval(g, -11.5, -55, 4.6, 5.6); oval(g, 11.5, -55, 4.6, 5.6); g.fillStyle = '#1c1030'; circ(g, -10.5, -53.5, 2.8); circ(g, 10.5, -53.5, 2.8);
  g.strokeStyle = dark; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-20, -66); g.lineTo(-8, big ? -61 : -70); g.moveTo(20, -66); g.lineTo(8, big ? -61 : -70); g.stroke();   // 下がりまゆ
  g.fillStyle = '#2a1830'; oval(g, 0, -47, 4.6, 3.4);
  g.lineWidth = 2; g.beginPath(); if (big) { g.arc(0, -42, 7, 0.1, Math.PI - 0.1); } else { g.moveTo(-6, -39); g.quadraticCurveTo(-3, -42, 0, -39); g.quadraticCurveTo(3, -36, 6, -39); } g.stroke();
  g.save(); g.translate(2, -78); g.rotate(0.25 + Math.sin(t * 3) * 0.12); g.fillStyle = '#63c24a'; g.beginPath(); g.moveTo(-17, 2); g.quadraticCurveTo(-4, -18, 18, -5); g.quadraticCurveTo(4, 12, -17, 2); g.fill(); g.strokeStyle = '#2f7a2a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-17, 2); g.lineTo(12, -5); g.stroke(); g.restore();
  if (!big) { g.fillStyle = 'rgba(150,215,255,.95)'; const u = (t * 0.9) % 1; oval(g, 30, -62 + u * 12, 3 * (1 - u * 0.4), 4.5 * (1 - u * 0.4)); }
  g.restore();
}

// ---------- 地図 ----------
let base = null, baseZ = 0;
function sea(g, W, H, t) {
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0d2250'); q.addColorStop(1, '#123a72'); g.fillStyle = q; g.fillRect(0, 0, W, H);
}
function path(g, poly) { g.beginPath(); poly.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); }
function land(g, t) {
  g.lineJoin = 'round';
  for (const p of M.land) { path(g, p); g.strokeStyle = 'rgba(140,215,255,.22)'; g.lineWidth = 26; g.stroke(); g.fillStyle = '#3f8f62'; g.fill(); g.strokeStyle = '#c7f2b4'; g.lineWidth = 3; g.stroke(); }
  path(g, M.lake); g.fillStyle = '#2a6fb0'; g.fill();
  const F = M.stations[M.byName['福井']]; const rg = g.createRadialGradient(F.x, F.y, 20, F.x, F.y, 270); rg.addColorStop(0, 'rgba(255,226,122,.34)'); rg.addColorStop(1, 'rgba(255,226,122,0)'); g.fillStyle = rg; circ(g, F.x, F.y, 270);
  const word = (s, lon, lat, z) => { const [x, y] = M.proj(lon, lat); txt(g, s, x, y, z, 'rgba(235,255,225,.4)'); };
  word('北海道', 143.0, 43.35, 56); word('東北', 141.2, 39.2, 48); word('関東', 140.15, 36.05, 34); word('中部', 138.0, 35.6, 36); word('近畿', 135.6, 34.25, 34); word('中国', 132.9, 34.85, 40); word('四国', 133.4, 34.0, 36); word('九州', 131.0, 32.4, 42);
  word('日本海', 134.6, 37.9, 64); word('太平洋', 138.6, 32.4, 70); word('沖縄', 129.9, 30.0, 34); word('福井', 135.45, 36.2, 66);
}
function rail(g) {
  g.lineCap = 'round';
  for (const [a, b, sea_] of M.links) {
    const p = M.nodes[a], q = M.nodes[b];
    if (sea_) { g.setLineDash([4, 10]); g.strokeStyle = 'rgba(190,235,255,.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); g.setLineDash([]); continue; }
    g.strokeStyle = '#3b2d22'; g.lineWidth = 8; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); g.setLineDash([6, 7]); g.strokeStyle = '#f4e8c8'; g.lineWidth = 3.4; g.stroke(); g.setLineDash([]);
  }
}
function square(g, n) {
  const R = 14; g.fillStyle = 'rgba(0,0,0,.28)'; circ(g, n.x, n.y + 3, R);
  g.fillStyle = n.type === 'b' ? '#2f8cff' : n.type === 'r' ? '#ff4d62' : '#ffc93c'; circ(g, n.x, n.y, R); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.arc(n.x, n.y, R, 0, TAU); g.stroke();
  if (n.type === 'c') { g.save(); g.translate(n.x, n.y); g.rotate(-0.18); g.fillStyle = '#fff'; rr(g, -6, -8.5, 12, 17, 2.5); g.fill(); g.fillStyle = '#ff6b8b'; circ(g, 0, 0, 3.4); g.restore(); }
  else { g.fillStyle = '#fff'; g.fillRect(n.x - 7, n.y - 2, 14, 4); if (n.type === 'b') g.fillRect(n.x - 2, n.y - 7, 4, 14); }
}
function station(g, st, S, z, t) {
  const { x, y } = st, own = st.props.map(p => S ? S.owner[p] : -1), mono = own[0] >= 0 && own.every(o => o === own[0]) ? own[0] : -1;
  g.fillStyle = 'rgba(0,0,0,.3)'; oval(g, x, y + 11, 21, 8);
  g.fillStyle = st.fukui ? '#fff3c2' : '#fff'; rr(g, x - 17, y - 9, 34, 22, 4); g.fill();
  g.fillStyle = mono >= 0 ? COL[mono] : st.fukui ? '#e8743c' : '#5b6bd0'; g.beginPath(); g.moveTo(x - 22, y - 7); g.lineTo(x, y - 24); g.lineTo(x + 22, y - 7); g.closePath(); g.fill();
  g.fillStyle = '#7a5a3a'; rr(g, x - 4.5, y + 1, 9, 12, 3); g.fill(); g.fillStyle = '#8fd3ff'; g.fillRect(x - 13, y - 3, 6, 6); g.fillRect(x + 7, y - 3, 6, 6);
  if (mono >= 0) { g.fillStyle = '#ffe27a'; g.beginPath(); g.moveTo(x - 9, y - 24); g.lineTo(x - 11, y - 36); g.lineTo(x - 5, y - 30); g.lineTo(x, y - 39); g.lineTo(x + 5, y - 30); g.lineTo(x + 11, y - 36); g.lineTo(x + 9, y - 24); g.closePath(); g.fill(); }
  const k = st.props.length, gap = Math.min(8, 40 / Math.max(1, k - 1)), dot = Math.min(3.4, gap * 0.55); own.forEach((o, i) => { g.fillStyle = o >= 0 ? COL[o] : "rgba(255,255,255,.35)"; const px = x + (i - (k - 1) / 2) * gap; circ(g, px, y + 19, dot); });
  if (st.shop) { g.fillStyle = '#ffc93c'; circ(g, x + 20, y - 17, 7.5); g.fillStyle = '#7a4a10'; g.save(); g.translate(x + 20, y - 17); g.rotate(-0.2); rr(g, -3, -4.5, 6, 9, 1.4); g.fill(); g.restore(); }
}
// 地図をまるごと描く。cam＝{x,y,z}（画面のまん中に来る地図の点と、拡大の度合い）
function map(g, cam, W, H, S, v, t) {
  sea(g, W, H, t);
  g.save(); g.translate(v.cx, v.cy); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
  land(g, t); rail(g);
  const vis = n => Math.abs(n.x - cam.x) < W / cam.z + 80 && Math.abs(n.y - cam.y) < H / cam.z + 80;
  for (const n of M.nodes) if (n.type !== 's' && vis(n)) square(g, n);
  if (v.path && v.path.length > 1) { g.strokeStyle = '#fff36a'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([2, 13]); g.lineDashOffset = -t * 40; g.beginPath(); v.path.forEach((id, i) => { const n = M.nodes[id]; i ? g.lineTo(n.x, n.y) : g.moveTo(n.x, n.y); }); g.stroke(); g.setLineDash([]); }
  for (const n of M.stations) if (vis(n)) station(g, n, S, cam.z, t);
  if (v.opts) for (const o of v.opts) { const n = M.nodes[o], on = o === v.pick, r = (n.type === 's' ? 30 : 21) + Math.sin(t * 6 + o) * 2.5; g.strokeStyle = on ? '#fff36a' : '#fff'; g.lineWidth = on ? 6 : 3.4; g.beginPath(); g.arc(n.x, n.y, r, 0, TAU); g.stroke(); if (on) { g.fillStyle = 'rgba(255,243,106,.28)'; circ(g, n.x, n.y, r); } }
  if (v.dest >= 0) { const n = M.nodes[v.dest]; for (let i = 0; i < 2; i++) { const u = (t * 0.7 + i / 2) % 1; g.strokeStyle = `rgba(255,95,141,${1 - u})`; g.lineWidth = 5; g.beginPath(); g.arc(n.x, n.y, 24 + u * 40, 0, TAU); g.stroke(); } }
  // 駅の名前（拡大に合わせて、読める大きさにする）
  const fz = Math.max(12 / cam.z, Math.min(17, 14 / cam.z));
  for (const n of M.stations) {
    if (!vis(n)) continue; const key = n.id === v.dest || (v.opts && v.opts.includes(n.id));
    if (cam.z < 0.34 && !key && !['札幌', '仙台', '東京', '名古屋', '大阪', '福井', '広島', '福岡'].includes(n.name)) continue;
    if (cam.z < 0.62 && !key && n.fukui && n.name !== '福井') continue;
    outlined(g, n.name, n.x, n.y + 22 + fz * 0.62, fz, n.id === v.dest ? '#ffb0c8' : n.fukui ? '#ffe9a0' : '#fff');
  }
  if (v.dest >= 0) { const n = M.nodes[v.dest], s = Math.max(1, 0.62 / cam.z), by = n.y - 26 - Math.abs(Math.sin(t * 3)) * 6; g.save(); g.translate(n.x, by); g.scale(s, s); g.fillStyle = '#fff'; g.fillRect(-2, -40, 4, 40); g.fillStyle = '#ff3d6e'; g.beginPath(); g.moveTo(2, -40); g.lineTo(34, -31); g.lineTo(2, -21); g.closePath(); g.fill(); txt(g, '目', 13, -30.5, 11, '#fff'); g.restore(); }
  // コマ
  const at = new Map(); v.tok.forEach((p, i) => { const k = Math.round(p.x) + ',' + Math.round(p.y); if (!at.has(k)) at.set(k, []); at.get(k).push(i); });
  const order = v.tok.map((p, i) => i).sort((a, b) => (a === v.actor) - (b === v.actor) || v.tok[a].y - v.tok[b].y), s = Math.max(0.9, Math.min(1.7, 0.8 / cam.z));
  for (const i of order) {
    const p = v.tok[i], l = at.get(Math.round(p.x) + ',' + Math.round(p.y)), k = l.indexOf(i), ox = (k - (l.length - 1) / 2) * 22 * s, x = p.x + ox, y = p.y + 5 - (p.lift || 0);
    g.fillStyle = 'rgba(0,0,0,.35)'; oval(g, x, p.y + 7, 14 * s, 5.5 * s); g.fillStyle = COL[i]; oval(g, x, y + 2, 14 * s, 6 * s); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(x, y + 2, 14 * s, 6 * s, 0, 0, TAU); g.stroke();
    window.HAI.who(g, p.char, x, y, 0.36 * s, i === v.actor ? (p.moving ? 'jump' : 'idle') : 'idle', (t * 1.4) % 1.3, t + i, v.tanuki === i ? 'worry' : i === v.actor ? 'joy' : 'n');
    if (v.tanuki === i) tanuki(g, x + 25 * s, y + 3, 0.34 * s, t, v.big);
    if (i === v.actor && !p.moving) { const ay = y - 50 * s - Math.abs(Math.sin(t * 5)) * 5; g.fillStyle = COL[i]; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 9 * s, ay - 10 * s); g.lineTo(x + 9 * s, ay - 10 * s); g.lineTo(x, ay); g.closePath(); g.fill(); g.stroke(); }
  }
  for (const f of v.floats) { const u = (performance.now() - f.t0) / 1400; if (u >= 0 && u < 1) { g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; outlined(g, f.text, f.x, f.y - 46 * s - u * 40 / cam.z, 19 / cam.z, f.col); g.globalAlpha = 1; } }
  g.restore();
}
return { map, tanuki, txt, outlined, rr, COL, FONT };
})();
