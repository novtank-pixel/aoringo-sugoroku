// てつたびナイト：地図・駅・コマ・影の大王の絵。計算には関わらない
window.TDRAW = (() => {
'use strict';
const TAU = Math.PI * 2, M = window.TMAP, FONT = '"Kaisei Decol","Hiragino Mincho ProN","Noto Serif JP",serif';
const COL = ['#ff5f8d', '#3fa9ff', '#ffb52e', '#8a6bff'];   // 席の色
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const oval = (g, x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
function txt(g, s, x, y, z, col, al = 'center', max) { g.font = `800 ${z}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; if (max) g.fillText(s, x, y, max); else g.fillText(s, x, y); }
function outlined(g, s, x, y, z, col, edge = 'rgba(8,14,44,.92)') { g.font = `800 ${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = z * 0.3; g.strokeStyle = edge; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }

// 影の大王（ナイトランのボス）：足もとが (x, y)、背の高さ約 100*z。big＝怒って巨大化した姿
function tanuki(g, x, y, z, t = 0, big = false) {
  const k = z * 0.4 * (big ? 1.12 : 1), wv = i => Math.sin(t * 3 + i) * 5, eye = big ? '#ff6b6b' : '#ffe9a8';
  const glow = (col, gx, gy, r, al) => { const q = g.createRadialGradient(gx, gy, 0, gx, gy, r); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.save(); g.globalAlpha *= al; g.fillStyle = q; circ(g, gx, gy, r); g.restore(); };
  const grad = (y0, y1, ...s) => { const q = g.createLinearGradient(0, y0, 0, y1); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; };
  const poly = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
  g.save(); g.translate(x, y + Math.sin(t * 2.4) * 4 * z); g.scale(k, k); g.lineCap = 'round';
  glow(big ? '#ff3a6a' : '#8a4aff', 0, -115, 170 + Math.sin(t * 5) * 8, 0.55);
  g.fillStyle = grad(-230, 0, big ? '#6a1f5a' : '#4a2a86', '#1c0e3c', '#08040f'); g.beginPath(); g.moveTo(-86, 0);
  for (let i = 0; i < 8; i++) g.quadraticCurveTo(-76 + i * 21.5, -16 + wv(i), -64 + i * 21.5, 2 + wv(i + 2) * 0.5);
  g.quadraticCurveTo(94, -120, 52, -176); g.quadraticCurveTo(0, -226, -52, -176); g.quadraticCurveTo(-94, -120, -86, 0); g.fill();
  g.strokeStyle = big ? 'rgba(255,120,160,.9)' : 'rgba(190,130,255,.85)'; g.lineWidth = 5; g.stroke();
  g.fillStyle = grad(-250, -186, '#fff0b0', '#e0a83a', '#9a6a1c'); poly(-42, -188, -52, -238, -24, -214, 0, -252, 24, -214, 52, -238, 42, -188);
  g.fillStyle = '#ff5f8d'; circ(g, 0, -204, 7); g.fillStyle = '#8fd3ff'; circ(g, -24, -201, 5); circ(g, 24, -201, 5);
  for (const s of [-1, 1]) {
    glow(big ? '#ff5a5a' : '#ffd45a', s * 22, -142, 40, 0.85);
    g.fillStyle = eye; g.beginPath(); g.moveTo(s * 40, -156); g.quadraticCurveTo(s * 24, -152, s * 7, -137); g.quadraticCurveTo(s * 20, -122, s * 37, -133); g.fill();
    g.fillStyle = '#2a0f3f'; circ(g, s * 21, -139, 4.6);
  }
  g.fillStyle = big ? '#ff9a6a' : '#7a55b8'; oval(g, 0, -99, big ? 25 : 16, big ? 17 + Math.sin(t * 9) * 3 : 6);
  if (big) { g.fillStyle = '#fff'; poly(-19, -110, -12, -96, -6, -113); poly(19, -110, 12, -96, 6, -113); }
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
    if (v.tanuki === i) tanuki(g, x + 34 * s, y + 4, 0.52 * s, t, v.big);
    if (i === v.actor && !p.moving) { const ay = y - 50 * s - Math.abs(Math.sin(t * 5)) * 5; g.fillStyle = COL[i]; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 9 * s, ay - 10 * s); g.lineTo(x + 9 * s, ay - 10 * s); g.lineTo(x, ay); g.closePath(); g.fill(); g.stroke(); }
  }
  for (const f of v.floats) { const u = (performance.now() - f.t0) / 1400; if (u >= 0 && u < 1) { g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; outlined(g, f.text, f.x, f.y - 46 * s - u * 40 / cam.z, 19 / cam.z, f.col); g.globalAlpha = 1; } }
  g.restore();
}
return { map, tanuki, txt, outlined, rr, COL, FONT };
})();
