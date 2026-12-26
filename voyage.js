// てつたびナイト：クルーズ船の出航ムービー。自分の幕（canvas）を画面いっぱいに重ねて描く。絵と音だけで、旅の計算には関わらない。
// AOVOYAGE.play({ to, who, char, calm, sfx }, done) → 約34秒。終わるか「とばす」で done() を1回だけ呼ぶ。 AOVOYAGE.stop() でいつでも消せる
//   to＝'dream'（舞浜から夢の国へ）か 'port'（夢の国から舞浜へ）  who＝乗った人の名前  char＝その人のキャラ（0〜6）  sfx＝{ horn, up, bang, chime, splash, arrive }（無くてもよい）
// 絵はぜんぶこのゲーム用に描いた物（本物の船・ロゴ・キャラの絵は使っていない）
window.AOVOYAGE = (() => {
'use strict';
const TAU = Math.PI * 2, LEN = 34, CUT = [0, 7, 13, 20, 28.5, LEN];   // CUT＝場面の変わり目（秒）：港・デッキ・夜の海・花火・到着
const BULB = ['#ff8fb1', '#ffe27a', '#9be15d', '#8fd3ff', '#d6a8ff', '#ffb36b'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u), out = u => 1 - Math.pow(1 - u, 3);
const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const rnd = i => { const q = Math.sin(i * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); };
const FONT = (window.HAI && HAI.FONT) || 'serif';
let cv = null, g = null, btn = null, W = 0, H = 0, U = 1, D = 1, raf = 0, t0 = 0, opt = null, done = null, frozen = null, cues = [], hidAt = 0, tall = true;

// ---------- 小さな道具 ----------
const disc = (x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
const line = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
function grad(y0, y1, stops) { const q = g.createLinearGradient(0, y0, 0, y1); for (const [p, c] of stops) q.addColorStop(p, c); return q; }
function glow(x, y, r, col, a = 1) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }
function words(s, x, y, z, col, edge, max) {   // ふちどりのある文字。幅に入らない時は小さくする
  g.font = `800 ${z}px ${FONT}`; const w = g.measureText(s).width; if (max && w > max) { z *= max / w; g.font = `800 ${z}px ${FONT}`; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (edge) { g.lineWidth = z * 0.28; g.strokeStyle = edge; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y);
}
function spark(x, y, r, a) {   // 4本のとがった光
  g.globalAlpha = clamp(a, 0, 1); g.fillStyle = '#fffbe6'; g.beginPath();
  for (let i = 0; i < 8; i++) { const q = i * TAU / 8, d = i % 2 ? r * 0.22 : r; g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.fill(); g.globalAlpha = 1;
}
function stars(a, t, ymax) {
  if (a <= 0) return;
  for (let i = 0; i < 120; i++) { const z = 0.7 + rnd(i + 400) * 1.5; g.globalAlpha = a * (0.4 + 0.6 * Math.abs(Math.sin(t * (0.7 + rnd(i + 600) * 1.5) + i))); g.fillStyle = i % 7 ? '#fff6d6' : '#bfe0ff'; g.fillRect(rnd(i) * W, rnd(i + 200) * ymax, z * U, z * U); }
  g.globalAlpha = 1;
}
function moon(x, y, r) {
  glow(x, y, r * 5, 'rgba(190,205,255,.55)', 0.6); glow(x, y, r * 2.1, 'rgba(255,246,216,.8)', 0.7);
  g.fillStyle = '#fff6d8'; disc(x, y, r); g.fillStyle = 'rgba(214,196,150,.45)'; disc(x - r * 0.3, y - r * 0.2, r * 0.2); disc(x + r * 0.28, y + r * 0.3, r * 0.14); disc(x + r * 0.1, y - r * 0.45, r * 0.1);
}
function cloud(x, y, w, col, a) { g.globalAlpha = a; g.fillStyle = col; for (const [dx, dy, r] of [[0, 0, 0.2], [0.2, -0.05, 0.26], [0.45, 0, 0.22], [0.66, 0.03, 0.16], [-0.18, 0.04, 0.14]]) { g.beginPath(); g.ellipse(x + dx * w, y + dy * w, r * w, r * w * 0.42, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; }
function ripples(y0, t, col, n, a) {   // 海の横すじ
  g.fillStyle = col;
  for (let i = 0; i < n; i++) { const d = Math.pow(rnd(i + 11), 1.7), y = y0 + d * (H - y0), w = (10 + d * 46) * U, x = ((rnd(i + 50) * W * 1.4 + t * (8 + d * 34) * U) % (W * 1.4)) - W * 0.2; g.globalAlpha = a * (0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i))); g.fillRect(x, y, w, (1 + d * 1.6) * U); }
  g.globalAlpha = 1;
}
function glitter(cx, y0, t, col, wt, wb, n = 80) {   // 月や太陽の「光の道」
  g.fillStyle = col;
  for (let i = 0; i < n; i++) { const d = rnd(i + 3), y = y0 + d * (H - y0), half = mix(wt, wb, d), x = cx + (rnd(i + 70) - 0.5) * 2 * half; g.globalAlpha = Math.max(0, Math.sin(t * (2.6 + rnd(i + 30) * 4) + i * 1.7)) * (0.35 + d * 0.55); g.fillRect(x - (4 + d * 14) * U, y, (8 + d * 28) * U, (1.2 + d * 2.2) * U); }
  g.globalAlpha = 1;
}
function gull(x, y, s, t) { const f = Math.sin(t * 7) * 4 * s; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.7 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 11 * s, y + f); g.quadraticCurveTo(x - 5 * s, y - 6 * s - f, x, y); g.quadraticCurveTo(x + 5 * s, y - 6 * s - f, x + 11 * s, y + f); g.stroke(); }

// ---------- 遠くの景色：港の街なみ／夢の国の島 ----------
function skyline(cx, base, s, t, lit) {   // 観覧車と橋のある街。横幅は約 760*s
  g.fillStyle = '#231a56';
  for (let i = 0; i < 26; i++) { const w = (20 + rnd(i + 31) * 22) * s, h = (22 + rnd(i + 77) * 74) * s * (i > 8 && i < 14 ? 0.45 : 1), x = cx + (i - 13) * 29 * s; g.fillRect(x, base - h, w, h + 2); if (i % 5 === 1) g.fillRect(x + w * 0.42, base - h - 12 * s, 2.4 * s, 12 * s); }
  for (let i = 0; i < 150; i++) { const b = Math.floor(rnd(i + 900) * 26), w = (20 + rnd(b + 31) * 22) * s, h = (22 + rnd(b + 77) * 74) * s * (b > 8 && b < 14 ? 0.45 : 1), x = cx + (b - 13) * 29 * s + (0.12 + rnd(i + 1300) * 0.7) * w, y = base - (0.1 + rnd(i + 1700) * 0.8) * h; g.globalAlpha = lit * (0.5 + 0.5 * Math.abs(Math.sin(t * 0.9 + i))); g.fillStyle = i % 4 ? '#ffe9a0' : '#ffb98a'; g.fillRect(x, y, 2.2 * s, 2.6 * s); }
  g.globalAlpha = 1;
  // 観覧車
  const fx = cx - 84 * s, fy = base - 62 * s, fr = 44 * s; g.strokeStyle = '#3b2f86'; g.lineWidth = 2.4 * s; g.beginPath(); g.arc(fx, fy, fr, 0, TAU); g.stroke(); g.lineWidth = 1.2 * s;
  for (let i = 0; i < 8; i++) { const a = t * 0.25 + i * TAU / 8; line(fx, fy, fx + Math.cos(a) * fr, fy + Math.sin(a) * fr); }
  g.lineWidth = 3 * s; line(fx - 16 * s, base, fx, fy); line(fx + 16 * s, base, fx, fy);
  for (let i = 0; i < 16; i++) { const a = t * 0.25 + i * TAU / 16; g.globalAlpha = lit; g.fillStyle = BULB[i % 6]; disc(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, 2.6 * s); } g.globalAlpha = 1;
  // つり橋
  const bx = cx + 150 * s, bw = 210 * s, by = base - 16 * s; g.strokeStyle = '#2a2168'; g.lineWidth = 3 * s; line(bx - bw / 2 - 40 * s, by, bx + bw / 2 + 40 * s, by);
  for (const k of [-1, 1]) { g.fillStyle = '#2a2168'; g.fillRect(bx + k * bw / 2 - 3 * s, base - 92 * s, 6 * s, 94 * s); }
  g.lineWidth = 1.4 * s; g.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20, x = bx - bw / 2 + u * bw, y = base - 92 * s + 70 * s * 4 * u * (1 - u); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
  for (let i = 1; i < 12; i++) { const u = i / 12, x = bx - bw / 2 + u * bw; g.globalAlpha = lit; g.fillStyle = '#ffe9a0'; disc(x, base - 92 * s + 70 * s * 4 * u * (1 - u), 1.6 * s); } g.globalAlpha = 1;
}
// 出る所と着く所の景色：city＝舞浜の街／dream＝夢の国／cay＝ひみつの島
const PLACE = { city: '舞浜', dream: '夢の国', cay: 'ひみつの島' }, fromOf = () => opt.from || (opt.to === 'port' ? 'dream' : 'city'), toOf = () => opt.to === 'port' ? 'city' : opt.to === 'isle' ? 'cay' : 'dream';
function cay(cx, base, s, t, lit, tone = '#2b1d63') {   // ひみつの島：低い砂の島に、やしの木と小屋と桟橋。横幅は約 580*s
  g.fillStyle = tone; g.beginPath(); g.moveTo(cx - 290 * s, base + 2);
  g.quadraticCurveTo(cx - 200 * s, base - 28 * s, cx - 90 * s, base - 24 * s); g.quadraticCurveTo(cx + 10 * s, base - 62 * s, cx + 110 * s, base - 28 * s); g.quadraticCurveTo(cx + 210 * s, base - 18 * s, cx + 290 * s, base + 2); g.closePath(); g.fill();
  for (const [dx, hh] of [[-176, 60], [-146, 40], [-66, 74], [-34, 50], [62, 80], [94, 54], [172, 46], [204, 62]]) {      // やしの木
    const px = cx + dx * s, py = base - 22 * s, tx = px + 8 * s, ty = py - hh * s; g.strokeStyle = tone; g.lineWidth = 3.4 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, py + 20 * s); g.quadraticCurveTo(px - 4 * s, py - hh * 0.5 * s, tx, ty); g.stroke();
    g.lineWidth = 2.6 * s; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.62 + Math.sin(t * 1.5 + dx) * 0.05; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * 14 * s, ty + Math.sin(a) * 14 * s - 4 * s, tx + Math.cos(a) * 24 * s, ty + Math.sin(a) * 18 * s + 8 * s); g.stroke(); }
  }
  for (const [dx, w] of [[-108, 30], [16, 38], [136, 28]]) {                                                               // かやぶきの小屋と、窓の明かり
    const x = cx + dx * s, y = base - 26 * s; g.fillStyle = tone; g.fillRect(x - w * 0.4 * s, y - 16 * s, w * 0.8 * s, 22 * s); g.beginPath(); g.moveTo(x - w * 0.64 * s, y - 14 * s); g.lineTo(x, y - 36 * s); g.lineTo(x + w * 0.64 * s, y - 14 * s); g.closePath(); g.fill();
    g.globalAlpha = lit * (0.7 + 0.3 * Math.sin(t * 2 + dx)); g.fillStyle = '#ffd98a'; g.fillRect(x - 3 * s, y - 9 * s, 6 * s, 7 * s); g.globalAlpha = 1;
  }
  g.strokeStyle = tone; g.lineWidth = 3 * s; line(cx - 310 * s, base - 5 * s, cx - 210 * s, base - 5 * s); g.fillStyle = tone; for (let i = 0; i < 6; i++) g.fillRect(cx + (-310 + i * 20) * s, base - 5 * s, 2 * s, 9 * s);   // 桟橋
  for (let i = 0; i < 26; i++) { const u = i / 25, x = cx + (-290 + u * 580) * s, y = base - (34 + Math.sin(u * Math.PI * 5) * 6 + Math.sin(u * Math.PI) * 30) * s; g.globalAlpha = lit * (0.55 + 0.45 * Math.abs(Math.sin(t * 2 + i))); g.fillStyle = BULB[i % 6]; disc(x, y, 2.3 * s); } g.globalAlpha = 1;   // 電球のかざり
  glow(cx - 24 * s, base - 24 * s, 18 * s, 'rgba(255,170,90,.9)', lit * (0.6 + 0.3 * Math.sin(t * 7)));                    // 浜辺のたき火
}
function isle(cx, base, s, t, lit, tone = '#2b1d63') {   // 夢の国：まん中にお城、右に火山、左にやしの木と灯台。横幅は約 620*s
  g.fillStyle = tone; g.beginPath(); g.moveTo(cx - 330 * s, base + 2);
  g.quadraticCurveTo(cx - 250 * s, base - 46 * s, cx - 150 * s, base - 30 * s); g.quadraticCurveTo(cx - 60 * s, base - 62 * s, cx + 40 * s, base - 40 * s);
  g.quadraticCurveTo(cx + 120 * s, base - 30 * s, cx + 170 * s, base - 96 * s); g.lineTo(cx + 196 * s, base - 96 * s); g.quadraticCurveTo(cx + 250 * s, base - 30 * s, cx + 330 * s, base + 2); g.closePath(); g.fill();
  // 火山の火と煙
  glow(cx + 183 * s, base - 98 * s, 30 * s, 'rgba(255,140,90,.9)', lit * (0.6 + 0.3 * Math.sin(t * 3)));
  for (let i = 0; i < 4; i++) { const a = (t * 0.16 + i / 4) % 1; g.globalAlpha = 0.28 * (1 - a); g.fillStyle = '#c9b8ee'; disc(cx + 183 * s + a * 46 * s, base - 104 * s - a * 70 * s, (7 + a * 20) * s); } g.globalAlpha = 1;
  // お城（塔を重ねた形。このゲームの地図のお城）
  g.fillStyle = tone; const cy = base - 44 * s;
  for (const [dx, w, h, roof] of [[-58, 20, 44, 20], [56, 20, 50, 22], [-36, 16, 78, 28], [36, 16, 84, 30], [-16, 15, 104, 30], [17, 15, 98, 28], [0, 24, 128, 46]]) {
    g.fillRect(cx + (dx - w / 2) * s, cy - h * s, w * s, h * s + 6 * s);
    g.beginPath(); g.moveTo(cx + (dx - w / 2 - 3) * s, cy - h * s); g.lineTo(cx + dx * s, cy - (h + roof) * s); g.lineTo(cx + (dx + w / 2 + 3) * s, cy - h * s); g.closePath(); g.fill();
    g.fillRect(cx + dx * s - 0.7 * s, cy - (h + roof + 10) * s, 1.4 * s, 10 * s);
    g.beginPath(); g.moveTo(cx + dx * s, cy - (h + roof + 10) * s); g.lineTo(cx + (dx + 8 + Math.sin(t * 5 + dx) * 1.5) * s, cy - (h + roof + 7) * s); g.lineTo(cx + dx * s, cy - (h + roof + 4) * s); g.fill();
  }
  g.fillRect(cx - 78 * s, cy - 22 * s, 156 * s, 30 * s); for (let i = 0; i < 13; i++) g.fillRect(cx + (-78 + i * 12.6) * s, cy - 28 * s, 6.5 * s, 7 * s);
  for (let i = 0; i < 46; i++) { const dx = (rnd(i + 40) - 0.5) * 140, dy = 6 + rnd(i + 90) * (dx > -24 && dx < 24 ? 118 : 66); g.globalAlpha = lit * (0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i * 2.3))); g.fillStyle = i % 5 ? '#ffe9a0' : '#ffb8d6'; g.fillRect(cx + dx * s, cy - dy * s, 2.2 * s, 3 * s); }
  g.globalAlpha = lit; g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(cx, cy + 6 * s, 9 * s, Math.PI, TAU); g.fill(); g.globalAlpha = 1;
  // やしの木
  for (const [dx, hh] of [[-214, 52], [-236, 40], [-186, 34], [262, 30]]) {
    const px = cx + dx * s, py = base - 22 * s, tx = px + 8 * s, ty = py - hh * s; g.strokeStyle = tone; g.lineWidth = 3.4 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, py + 20 * s); g.quadraticCurveTo(px - 4 * s, py - hh * 0.5 * s, tx, ty); g.stroke();
    g.lineWidth = 2.6 * s; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.62 + Math.sin(t * 1.5 + dx) * 0.05; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * 14 * s, ty + Math.sin(a) * 14 * s - 4 * s, tx + Math.cos(a) * 24 * s, ty + Math.sin(a) * 18 * s + 8 * s); g.stroke(); }
  }
  // 灯台と、回る光
  const lx = cx - 292 * s, ly = base - 14 * s; g.fillStyle = tone; g.beginPath(); g.moveTo(lx - 6 * s, ly + 16 * s); g.lineTo(lx - 3.5 * s, ly - 38 * s); g.lineTo(lx + 3.5 * s, ly - 38 * s); g.lineTo(lx + 6 * s, ly + 16 * s); g.fill();
  const la = Math.sin(t * 0.9) * 0.9; g.globalAlpha = lit * 0.22; g.fillStyle = '#fff3c0'; g.beginPath(); g.moveTo(lx, ly - 41 * s); g.lineTo(lx + Math.cos(la - 0.09) * 260 * s, ly - 41 * s + Math.sin(la - 0.09) * 260 * s); g.lineTo(lx + Math.cos(la + 0.09) * 260 * s, ly - 41 * s + Math.sin(la + 0.09) * 260 * s); g.fill(); g.globalAlpha = 1;
  glow(lx, ly - 41 * s, 12 * s, 'rgba(255,243,192,.95)', lit);
  // 島を一周する高架と、明かりの列車
  g.strokeStyle = tone; g.lineWidth = 2.2 * s; line(cx - 300 * s, base - 9 * s, cx + 300 * s, base - 9 * s); for (let i = 0; i < 25; i++) g.fillRect(cx + (-300 + i * 25) * s, base - 9 * s, 2 * s, 11 * s);
  const mx = cx + ((t * 46) % 660 - 330) * s; for (let i = 0; i < 5; i++) { g.globalAlpha = lit; g.fillStyle = BULB[(i + 1) % 6]; g.fillRect(mx - i * 9 * s, base - 14 * s, 7 * s, 4 * s); } g.globalAlpha = 1;
}

// ---------- 船（横から見た絵）。船の長さは約 640*s、喫水線が y ----------
const TIER = [[-268, 244, -46, -72], [-244, 218, -72, -97], [-206, 184, -97, -120], [-150, 160, -120, -140]], ROWS = [[-258, 234, -62], [-234, 208, -87], [-196, 174, -111], [-140, 108, -132]];
function ship(x, y, s, t, o = {}) {   // o.lit＝窓の明かり  o.night＝夜の暗さ  o.sp＝進む速さ（波）  o.tint／o.ta＝花火の色のてり返し
  const lit = o.lit == null ? 1 : o.lit, night = o.night || 0, sp = o.sp || 0;
  g.save(); g.translate(x, y + Math.sin(t * 1.1) * 1.6 * s); g.rotate(Math.sin(t * 0.8) * 0.005); g.scale(s, s);
  // 水にうつる明かり
  for (let i = 0; i < 27; i++) { g.globalAlpha = night * lit * (0.12 + 0.09 * Math.sin(t * 3.1 + i * 1.3)); g.fillStyle = i % 5 === 2 ? BULB[i % 6] : '#ffd98a'; g.fillRect(-256 + i * 20 + Math.sin(t * 2 + i) * 3, 7, 5, 22 + rnd(i) * 34); }
  // 煙突の煙
  for (const fx of [-74, 36]) for (let i = 0; i < 5; i++) { const a = (t * 0.22 + i / 5 + fx * 0.013 + 1) % 1; g.globalAlpha = 0.3 * (1 - a) * Math.min(1, a * 6); g.fillStyle = night > 0.5 ? '#b9b6e6' : '#fff4ea'; disc(fx - 8 - a * (60 + sp * 130), -206 - a * 44 - Math.sin(a * 5 + i) * 6, 9 + a * 26); }
  g.globalAlpha = 1;
  // 船体と、喫水の赤い帯
  g.fillStyle = grad(-60, 6, [[0, '#27368e'], [1, '#101744']]); g.beginPath(); g.moveTo(-300, -40); g.lineTo(262, -47); g.quadraticCurveTo(296, -49, 324, -62); g.quadraticCurveTo(306, -24, 282, 5); g.lineTo(-262, 5); g.quadraticCurveTo(-296, 2, -300, -40); g.closePath(); g.fill();
  g.save(); g.clip(); g.fillStyle = '#d83a52'; g.fillRect(-310, -4, 650, 12); g.restore();
  // 金の線と、船首のうずまき
  g.strokeStyle = '#ffd34a'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-298, -33); g.lineTo(262, -40); g.quadraticCurveTo(292, -42, 312, -52); g.stroke();
  g.lineWidth = 1.7; g.beginPath(); g.arc(279, -27, 6.5, 0.5, TAU * 0.86); g.stroke(); g.beginPath(); g.arc(264, -23, 4, 2.7, TAU + 1.2); g.stroke();
  // 丸い窓と、船の名前
  for (let px = -214, i = 0; px <= 240; px += 14, i++) { g.fillStyle = rnd(i + 950) < 0.86 ? `rgba(255,226,140,${0.35 + 0.65 * lit})` : '#0d1238'; disc(px, -19, 2.7); }
  g.font = `800 10px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffe9a8'; g.fillText('あおりんご号', -290, -19);
  // 白い客室（4段）
  for (const [a, b, lo, hi] of TIER) { g.fillStyle = '#fffdf5'; rr(a, hi, b - a, lo - hi, 7); g.fill(); g.fillStyle = '#e4e0f4'; g.fillRect(a + 4, lo - 3, b - a - 8, 3); }
  if (night) { g.globalAlpha = night * 0.5; g.fillStyle = '#2a3690'; for (const [a, b, lo, hi] of TIER) { rr(a, hi, b - a, lo - hi, 7); g.fill(); } g.globalAlpha = 1; }
  if (o.tint && o.ta > 0) { g.globalAlpha = o.ta; g.fillStyle = o.tint; for (const [a, b, lo, hi] of TIER) { rr(a, hi, b - a, lo - hi, 7); g.fill(); } g.globalAlpha = 1; }
  // 操舵室
  g.fillStyle = '#fffdf5'; rr(116, -156, 60, 18, 5); g.fill(); g.fillStyle = '#1b2a6b'; rr(122, -152, 50, 7, 2); g.fill(); g.fillStyle = `rgba(160,220,255,${0.25 + 0.5 * lit})`; g.fillRect(124, -151, 46, 5);
  // 客室の窓
  ROWS.forEach(([a, b, yy], r) => { for (let px = a, i = 0; px <= b; px += 11.5, i++) { const on = rnd(i * 7 + r * 131) < 0.84; g.fillStyle = on ? `rgba(255,${214 + (i % 3) * 10},${118 + (i % 4) * 14},${0.3 + 0.7 * lit})` : '#39407e'; g.fillRect(px, yy, 6.5, 5.5); } });
  // 救命ボート
  for (let i = 0; i < 9; i++) { const bx = -214 + i * 44; g.fillStyle = '#ffb347'; rr(bx, -80, 26, 8, 4); g.fill(); g.fillStyle = '#fffdf5'; g.fillRect(bx + 3, -81.5, 20, 2.6); }
  // 煙突（青りんごの印）
  for (const fx of [-74, 36]) {
    g.fillStyle = '#e8344f'; g.beginPath(); g.moveTo(fx - 20, -140); g.lineTo(fx - 26, -200); g.lineTo(fx + 12, -200); g.lineTo(fx + 20, -140); g.closePath(); g.fill();
    g.fillStyle = '#16204f'; g.beginPath(); g.moveTo(fx - 25, -189); g.lineTo(fx - 26.3, -203); g.lineTo(fx + 11.7, -203); g.lineTo(fx + 13.5, -189); g.closePath(); g.fill();
    g.fillStyle = '#fffdf5'; g.fillRect(fx - 24, -180, 38.6, 3.2);
    g.fillStyle = '#b8f27a'; disc(fx - 4, -160, 9); g.fillStyle = '#2d7a2d'; g.beginPath(); g.ellipse(fx + 1, -171, 5, 2.4, -0.6, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; disc(fx - 7, -163, 2.4);
  }
  // 柱と旗
  g.strokeStyle = '#fffdf5'; g.lineWidth = 2.2; line(146, -156, 146, -232); line(134, -214, 158, -214); line(-214, -120, -214, -186); line(-296, -42, -296, -74);
  g.fillStyle = '#9be15d'; g.beginPath(); g.moveTo(-296, -74); g.lineTo(-318 + Math.sin(t * 5) * 2, -69 + Math.sin(t * 6) * 1.5); g.lineTo(-296, -63); g.fill();
  // 電球のかざり（船首 → 前の柱 → 後ろの柱 → 船尾）
  const P = [[322, -64], [146, -232], [-214, -186], [-300, -44]]; let n = 0;
  for (let k = 0; k < 3; k++) {
    const [ax, ay] = P[k], [bx, by] = P[k + 1], m = Math.round(Math.hypot(bx - ax, by - ay) / 15), sag = k === 1 ? 8 : 16, at = u => [mix(ax, bx, u), mix(ay, by, u) + Math.sin(u * Math.PI) * sag];
    g.strokeStyle = 'rgba(210,206,255,.5)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= m; i++) g.lineTo(...at(i / m)); g.stroke();
    for (let i = 1; i < m; i++, n++) { const [px, py] = at(i / m), c = BULB[n % 6], on = Math.sin(t * 2.4 + n * 1.7) > -0.3; g.globalAlpha = (on ? 0.3 : 0.1) * (0.4 + 0.6 * lit); g.fillStyle = c; disc(px, py + 3, 6.5); g.globalAlpha = on ? 1 : 0.55; disc(px, py + 3, 2.4); }
  }
  g.globalAlpha = 1;
  // 船首の波・船尾の白い波・喫水に沿う波
  if (sp > 0) {
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) { const a = (t * 1.5 + i / 6) % 1; g.globalAlpha = sp * (1 - a) * 0.8; disc(288 - a * 46, 5 + a * 3, 4 + a * 8); }
    for (let i = 0; i < 10; i++) { const a = (t * 0.6 + i / 10) % 1; g.globalAlpha = sp * (1 - a) * 0.55; g.beginPath(); g.ellipse(-296 - a * 210, 7 + Math.sin(i * 2.1) * 2, 16 + a * 36, 3.4 + a * 3, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 0.5 * sp; for (let i = 0; i < 12; i++) g.fillRect(270 - ((t * 70 + i * 47) % 560), 4.4, 18, 1.6);
    g.globalAlpha = 1;
  }
  g.restore();
}

// ---------- 場面1：港の出航 ----------
function port(lt, t) {
  const hz = H * 0.58, pier = H * 0.85, s = Math.min(H * (tall ? 0.34 : 0.45) / 232, W * 1.9 / 640), wl = pier - 5 * U, over = Math.max(0, (640 * s - W * 0.86) / 2);
  const go = Math.max(0, lt - 4.7), cx = mix(W / 2 + over + 24 * U, W / 2 - over - 24 * U, ease(span(lt, 0.2, 4.6))) + go * go * 30 * s, sunx = W * 0.76;
  g.fillStyle = grad(0, hz, [[0, '#1b1c58'], [0.42, '#6a3a8c'], [0.74, '#f0766a'], [1, '#ffd27a']]); g.fillRect(0, 0, W, hz + 1);
  stars(0.5, t, hz * 0.4); glow(sunx, hz, 150 * U, 'rgba(255,226,150,.95)', 0.9); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(sunx, hz, 34 * U, Math.PI, TAU); g.fill();
  cloud(W * 0.12 + t * 4 * U, hz * 0.42, 190 * U, '#ff9d8a', 0.55); cloud(W * 0.62 + t * 3 * U, hz * 0.26, 150 * U, '#c56fa6', 0.5); cloud(W * 0.42 + t * 5 * U, hz * 0.62, 120 * U, '#ffc08a', 0.5);
  if (fromOf() === 'city') skyline(W * 0.5, hz, Math.min(U * 0.95, W / 640), t, 0.9); else (fromOf() === 'cay' ? cay : isle)(W * 0.5, hz, Math.min(U * 0.85, W / 700), t, 0.9, '#33206a');
  g.fillStyle = grad(hz, H, [[0, '#7a5aa8'], [0.25, '#3b3f95'], [1, '#161a52']]); g.fillRect(0, hz, W, H - hz);
  glitter(sunx, hz, t, '#ffd9a0', 18 * U, 70 * U, 60); ripples(hz, t, '#b9c6ff', 46, 0.2);
  ship(cx, wl, s, t, { lit: 0.95, night: 0.3, sp: span(lt, 4.7, 6.2) });
  // 紙テープ：デッキと岸をむすぶ。船が動くと、ぴんと張ってから切れる
  for (let i = 0; i < 14; i++) {
    const ax = cx + (-236 + i * 36) * s, ay = wl + (-76 - (i % 3) * 23) * s, px = W * (0.04 + 0.92 * rnd(i + 70)), py = pier - (26 + rnd(i + 20) * 16) * U, cut = 5.1 + i * 0.06, col = BULB[i % 6];
    g.strokeStyle = col; g.lineWidth = 2.2 * U; g.lineCap = 'round';
    if (lt < cut) { const sag = (46 - 34 * span(lt, 4.7, cut)) * U * (0.6 + rnd(i + 5) * 0.8), wob = Math.sin(t * 2.2 + i) * 5 * U; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + px) / 2 + wob, (ay + py) / 2 + sag, px, py); g.stroke(); }
    else {
      const a = lt - cut; g.globalAlpha = clamp(1 - a / 1.6, 0, 1);
      g.beginPath(); g.moveTo(ax, ay); for (let k = 1; k <= 8; k++) g.lineTo(ax - k * 9 * U - a * 10 * U, ay + k * 5 * U + Math.sin(t * 9 + k * 0.9 + i) * 5 * U); g.stroke();
      g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + (ax - px) * 0.18, py - 30 * U + a * 90 * U, px + (ax - px) * 0.3, Math.min(pier + 6 * U, py - 20 * U + a * a * 160 * U)); g.stroke(); g.globalAlpha = 1;
    }
  }
  // 岸と、見送りの人たち
  g.fillStyle = grad(pier, H, [[0, '#1c2260'], [1, '#0c1036']]); g.fillRect(0, pier, W, H - pier); g.fillStyle = 'rgba(255,214,150,.35)'; g.fillRect(0, pier, W, 2 * U);
  const lamps = Math.max(2, Math.round(W / (150 * U)));
  for (let i = 0; i < lamps; i++) { const lx = (i + 0.5) * W / lamps; g.fillStyle = '#0f1440'; g.fillRect(lx - 2 * U, pier - 74 * U, 4 * U, 78 * U); glow(lx, pier - 76 * U, 40 * U, 'rgba(255,226,150,.9)', 0.8); g.fillStyle = '#fff3c4'; disc(lx, pier - 76 * U, 5 * U); }
  const crowd = Math.ceil(W / (27 * U));
  for (let i = 0; i < crowd; i++) {
    const x = (i + 0.5 + (rnd(i + 8) - 0.5) * 0.5) * W / crowd, y = pier + (16 + rnd(i + 3) * 22) * U, r = (9 + rnd(i + 14) * 3) * U, hop = Math.abs(Math.sin(t * 4 + i * 1.3)) * 4 * U * (i % 3 ? 0.4 : 1);
    g.fillStyle = ['#20265f', '#2a2f73', '#191e50'][i % 3]; rr(x - r * 1.15, y - hop, r * 2.3, r * 4, r * 0.9); g.fill(); disc(x, y - r * 0.9 - hop, r);
    const a = -1.25 + Math.sin(t * 6 + i * 1.9) * 0.5, k = i % 2 ? 1 : -1, hx = x + k * Math.cos(a) * r * 2.3, hy = y + Math.sin(a) * r * 2.3 - hop; g.strokeStyle = g.fillStyle; g.lineWidth = r * 0.6; g.lineCap = 'round'; line(x + k * r * 0.8, y + r * 0.4 - hop, hx, hy);
    if (i % 3 === 0) { glow(hx, hy - 4 * U, 12 * U, BULB[i % 6], 0.9); g.fillStyle = BULB[i % 6]; disc(hx, hy - 4 * U, 2.6 * U); }
  }
  // 紙ふぶき
  if (!opt.calm) for (let i = 0; i < 70; i++) { const x = rnd(i + 21) * W + Math.sin(t * 1.3 + i) * 18 * U, y = ((t * (36 + rnd(i + 5) * 50) * U + rnd(i + 60) * H * 1.2) % (H * 1.2)) - H * 0.1; g.save(); g.translate(x, y); g.rotate(t * (2 + rnd(i) * 4) + i); g.globalAlpha = 0.9; g.fillStyle = BULB[i % 6]; g.fillRect(-3.5 * U, -2 * U, 7 * U, 4 * U * Math.abs(Math.cos(t * 5 + i))); g.restore(); }
  // 汽笛の輪
  for (const at of [1.0, 4.7]) { const a = lt - at; if (a > 0 && a < 1.6) for (let k = 0; k < 3; k++) { const q = a - k * 0.22; if (q > 0 && q < 1) { g.globalAlpha = (1 - q) * 0.7; g.strokeStyle = '#fffbe6'; g.lineWidth = 3 * U * (1 - q) + U; g.beginPath(); g.arc(cx + 30 * s, wl - 206 * s, q * 120 * U, 0, TAU); g.stroke(); } } }
  g.globalAlpha = 1;
  // 題名
  const ta = span(lt, 1.5, 1.9) * (1 - span(lt, 4.0, 4.5));
  if (ta > 0) {
    const pop = lt < 1.95 ? 1 + 0.5 * Math.sin(span(lt, 1.5, 1.95) * Math.PI) : 1 + Math.sin(t * 3) * 0.015, ty = H * (tall ? 0.2 : 0.17), z = (tall ? 96 : 80) * U * pop;
    g.globalAlpha = ta; glow(W / 2, ty, 190 * U, 'rgba(255,240,180,.8)', 0.5 * ta); g.globalAlpha = ta;
    words('出航！', W / 2, ty + 4 * U, z, '#7a3a10', null, W * 0.9); words('出航！', W / 2, ty, z, '#ffe27a', '#16204f', W * 0.9);
    const sub = PLACE[toOf()] + 'ゆき クルーズ', sy = ty + (tall ? 78 : 58) * U, sz = 21 * U; g.font = `800 ${sz}px ${FONT}`; const sw = Math.min(W * 0.9, g.measureText(sub).width + 44 * U);
    g.fillStyle = 'rgba(16,24,84,.88)'; rr(W / 2 - sw / 2, sy - 20 * U, sw, 40 * U, 20 * U); g.fill(); g.strokeStyle = '#ffd34a'; g.lineWidth = 2 * U; g.stroke(); words(sub, W / 2, sy + U, sz, '#fff6df', null, sw - 28 * U);
    for (let i = 0; i < 7; i++) spark(W / 2 + (rnd(i + 2) - 0.5) * 300 * U, ty + (rnd(i + 9) - 0.5) * 130 * U, (7 + rnd(i) * 9) * U, ta * Math.abs(Math.sin(t * 4 + i * 1.7)));
    g.globalAlpha = 1;
  }
}

// ---------- 場面2：デッキから手をふる ----------
function deck(lt, t) {
  const k = lt / (CUT[2] - CUT[1]), hz = H * 0.46, floor = H * (tall ? 0.72 : 0.7), nt = ease(k);
  g.fillStyle = grad(0, hz, [[0, '#1b1c58'], [0.5, '#6a3a8c'], [1, '#f0906a']]); g.fillRect(0, 0, W, hz + 1);
  g.globalAlpha = nt * 0.92; g.fillStyle = grad(0, hz, [[0, '#070b2e'], [0.6, '#151a5c'], [1, '#3a2f86']]); g.fillRect(0, 0, W, hz + 1); g.globalAlpha = 1;
  stars(nt, t, hz * 0.92); moon(W * 0.2, mix(hz - 6 * U, H * 0.13, out(k)), 26 * U);
  cloud(W * 0.5 - t * 6 * U, hz * 0.5, 170 * U, '#8d6fc4', 0.4); cloud(W * 0.95 - t * 9 * U, hz * 0.28, 130 * U, '#6f62b8', 0.35);
  const bx = mix(W * 0.6, W * 0.4, k), bs = mix(0.8, 0.36, out(k)) * Math.min(U, W / 520);
  if (fromOf() === 'city') skyline(bx, hz + 1, bs, t, 0.9); else (fromOf() === 'cay' ? cay : isle)(bx, hz + 1, bs, t, 0.9, '#221a5a');
  g.fillStyle = grad(hz, floor, [[0, '#3a3f97'], [1, '#12164a']]); g.fillRect(0, hz, W, floor - hz + 2);
  glitter(W * 0.2, hz, t, '#dfe6ff', 8 * U, 46 * U, 40); ripples(hz, t, '#aebcff', 30, 0.18);
  // 船のうしろに続く白い波
  for (let i = 0; i < 26; i++) { const u = i / 25, y = mix(hz + 5 * U, floor, u * u), w = mix(4, 110, u * u) * U, a = (1 - u * 0.4) * 0.5; for (const sd of [-1, 1]) { g.globalAlpha = a * (0.6 + 0.4 * Math.sin(t * 3 + i + sd)); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(mix(bx, W / 2, u) + sd * w, y, (5 + u * 26) * U, (1.4 + u * 4) * U, 0, 0, TAU); g.fill(); } }
  g.globalAlpha = 1;
  for (let i = 0; i < 5; i++) gull(((W * (0.15 + i * 0.22) + t * (26 + i * 9) * U) % (W * 1.3)) - W * 0.15, hz * (0.3 + 0.1 * i) + Math.sin(t * 1.2 + i * 2) * 10 * U, U * (0.9 + (i % 3) * 0.25), t + i);
  // 手すり・床
  const rail = floor - 58 * U; g.strokeStyle = '#fffdf5'; g.lineCap = 'round'; g.lineWidth = 5 * U; line(-10, rail, W + 10, rail); g.lineWidth = 2.4 * U; line(-10, rail + 20 * U, W + 10, rail + 20 * U); line(-10, rail + 39 * U, W + 10, rail + 39 * U);
  const posts = Math.max(4, Math.round(W / (96 * U))); g.lineWidth = 4 * U; for (let i = 0; i <= posts; i++) line(i * W / posts, rail, i * W / posts, floor + 2 * U);
  g.fillStyle = grad(floor, H, [[0, '#a8744a'], [1, '#6f4426']]); g.fillRect(0, floor, W, H - floor);
  g.strokeStyle = 'rgba(60,30,12,.35)'; g.lineWidth = 1.4 * U; for (let i = -12; i <= 12; i++) line(W / 2 + i * 30 * U, floor, W / 2 + i * 86 * U, H); g.fillStyle = 'rgba(255,230,190,.16)'; g.fillRect(0, floor, W, 5 * U);
  // 浮き輪
  const ox = W * (tall ? 0.5 : 0.08), oy = rail + 20 * U; g.fillStyle = '#fffdf5'; disc(ox, oy, 19 * U); g.fillStyle = '#e8344f'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(ox, oy); g.arc(ox, oy, 19 * U, i * TAU / 4 + 0.35, i * TAU / 4 + 0.35 + TAU / 8); g.fill(); } g.fillStyle = '#12164a'; disc(ox, oy, 9.5 * U);
  // 7人
  const all = [0, 1, 2, 3, 4, 5, 6], rest = all.filter(c => c !== opt.char), MV = ['wave', 'jump', 'dance', 'wave', 'heart', 'spin'];
  const one = (c, x, y, z, j, main) => { const u = (lt + j * 0.43) % 2.3, lap = Math.floor((lt + j * 0.43) / 2.3); g.fillStyle = 'rgba(30,14,8,.32)'; g.beginPath(); g.ellipse(x, y + 2 * z, 22 * z, 5 * z, 0, 0, TAU); g.fill(); HAI.who(g, c, x, y, z, main ? (lap % 2 ? 'jump' : 'cheer') : MV[j % 6], u, t, main || u < 1.3 ? 'joy' : 'n', main ? 0.5 + 0.4 * Math.sin(t * 14) : 0); };
  if (window.HAI && window.AOTALK) {
    if (tall) { const z = Math.min(W / 3.2 / 62, H * 0.23 / 110), zb = z * 0.74; rest.slice(2).forEach((c, j) => one(c, W * (0.14 + j * 0.24), floor + 26 * U, zb, j + 2, false)); one(rest[0], W * 0.19, H * 0.955 - 34, z, 0, false); one(rest[1], W * 0.81, H * 0.955 - 34, z, 1, false); one(opt.char, W * 0.5, H * 0.975 - 26, z * 1.12, 3, true); }
    else { const z = Math.min(W / 7.6 / 62, H * 0.4 / 110), order = [...rest.slice(0, 3), opt.char, ...rest.slice(3)]; order.forEach((c, j) => one(c, W / 2 + (j - 3) * z * 66, H * 0.95, c === opt.char ? z * 1.12 : z, j, c === opt.char)); }
  }
  // 頭の上の電球
  for (let r = 0; r < 2; r++) { const m = Math.round(W / (26 * U)); for (let i = 0; i <= m; i++) { const u = i / m, x = u * W, y = H * (0.03 + r * 0.035) + Math.sin(u * Math.PI) * H * 0.05, c = BULB[(i + r * 3) % 6], on = Math.sin(t * 2.2 + i * 1.7 + r) > -0.35; g.globalAlpha = on ? 0.3 : 0.1; g.fillStyle = c; disc(x, y, 9 * U); g.globalAlpha = on ? 1 : 0.5; disc(x, y, 3.3 * U); } }
  g.globalAlpha = span(lt, 0.7, 1.2) * (1 - span(lt, 5.0, 5.5)); words((opt.who || 'みんな') + (opt.who ? 'さんの' : 'の') + ' 船旅が はじまる！', W / 2, H * (tall ? 0.2 : 0.2), 23 * U, '#fff6df', '#16204f', W * 0.92); g.globalAlpha = 1;
}

// ---------- 場面3：月あかりの海とイルカ ----------
function dolphin(x, y, ang, s) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  g.fillStyle = '#86b4ea'; g.beginPath(); g.moveTo(34, 0); g.quadraticCurveTo(22, -12, 0, -13); g.quadraticCurveTo(-22, -12, -38, -3); g.lineTo(-53, -13); g.quadraticCurveTo(-46, -2, -53, 9); g.lineTo(-38, 2); g.quadraticCurveTo(-16, 11, 6, 9); g.quadraticCurveTo(24, 8, 34, 0); g.fill();
  g.beginPath(); g.moveTo(-3, -12.6); g.quadraticCurveTo(-9, -27, -18, -25); g.quadraticCurveTo(-12, -18, -15, -11.5); g.fill(); g.beginPath(); g.moveTo(9, 6); g.quadraticCurveTo(5, 19, -4, 18); g.quadraticCurveTo(2, 11, 0, 7); g.fill();
  g.fillStyle = 'rgba(240,248,255,.7)'; g.beginPath(); g.moveTo(31, 1); g.quadraticCurveTo(14, 9.5, -12, 8); g.quadraticCurveTo(10, 2.5, 31, 1); g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(2, -9, 16, 2.2, -0.05, 0, TAU); g.fill(); g.fillStyle = '#16204f'; disc(22, -3, 1.9); g.restore();
}
const LEAP = [[1.0, 0.06, 0.82, 0.36], [1.9, 0.4, 0.88, 0.4], [3.5, 0.5, 0.8, 0.38], [4.3, 0.1, 0.9, 0.42], [5.1, 0.54, 0.86, 0.36]];   // 始まる時・左はし・水面の高さ・とぶ幅
function nightSea(lt, t) {
  const hz = H * 0.56, mx = W * 0.26, my = H * 0.17, s = W * (tall ? 0.56 : 0.34) / 640;
  g.fillStyle = grad(0, hz, [[0, '#050823'], [0.55, '#101653'], [1, '#2b2f86']]); g.fillRect(0, 0, W, hz + 1);
  g.globalAlpha = 0.16; g.fillStyle = '#9aa6ff'; g.save(); g.translate(W * 0.6, hz * 0.4); g.rotate(-0.5); g.beginPath(); g.ellipse(0, 0, W * 0.9, hz * 0.13, 0, 0, TAU); g.fill(); g.restore(); g.globalAlpha = 1;
  stars(1, t, hz * 0.96); moon(mx, my, 32 * U); cloud(W * 0.7 - t * 5 * U, hz * 0.6, 190 * U, '#27307c', 0.75); cloud(W * 0.1 + t * 4 * U, hz * 0.78, 150 * U, '#232a70', 0.7);
  for (const at of [2.4, 5.4]) { const a = lt - at; if (a > 0 && a < 0.9) { const u = a / 0.9, x0 = W * (at < 3 ? 0.9 : 0.75), y0 = hz * (at < 3 ? 0.1 : 0.2), x = x0 - u * W * 0.4, y = y0 + u * hz * 0.26; g.strokeStyle = '#fffbe6'; g.lineCap = 'round'; g.globalAlpha = Math.sin(u * Math.PI); g.lineWidth = 2.4 * U; line(x + W * 0.1, y - hz * 0.065, x, y); spark(x, y, 9 * U, Math.sin(u * Math.PI)); g.globalAlpha = 1; } }
  g.fillStyle = grad(hz, H, [[0, '#232a86'], [0.3, '#101555'], [1, '#050728']]); g.fillRect(0, hz, W, H - hz);
  glitter(mx, hz, t, '#eef2ff', 10 * U, 120 * U, 130); ripples(hz, t, '#8e9eff', 60, 0.2);
  ship(mix(W * 0.2, W * 0.74, lt / 7), hz + 16 * U, s, t, { lit: 1, night: 1, sp: 1 });
  for (const [at, fx, fy, fw] of LEAP) {
    const a = lt - at, dur = 1.35, x0 = fx * W, y0 = fy * H, w = fw * W, h = H * 0.15, ds = U * 1.45 * (0.8 + fy - 0.7);
    if (a > 0 && a < dur) { const u = a / dur, x = x0 + u * w, y = y0 - Math.sin(u * Math.PI) * h; dolphin(x, y, Math.atan2(-Math.cos(u * Math.PI) * Math.PI * h, w), ds); for (let i = 0; i < 4; i++) spark(x - (20 + i * 16) * U * (1 - u * 0.3), y + (i * 7 - 6) * U + Math.sin(u * Math.PI) * 10 * U, (4 + (i % 2) * 4) * U, 0.9 * Math.abs(Math.sin(t * 11 + i * 2))); }
    for (const [sa, sx] of [[a, x0], [a - dur, x0 + w]]) if (sa > 0 && sa < 0.8) {   // 水しぶきと、広がる輪
      g.fillStyle = '#eaf2ff'; for (let i = 0; i < 12; i++) { const vx = (rnd(i + at * 9) - 0.5) * 150 * U, vy = -(70 + rnd(i + at * 31) * 150) * U; g.globalAlpha = 1 - sa / 0.8; disc(sx + vx * sa, y0 + vy * sa + 330 * U * sa * sa, (2.4 - sa * 1.6) * U * 1.6); }
      g.strokeStyle = '#eaf2ff'; g.lineWidth = 2 * U; g.globalAlpha = (1 - sa / 0.8) * 0.8; g.beginPath(); g.ellipse(sx, y0 + 3 * U, (10 + sa * 70) * U, (3 + sa * 13) * U, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
    }
  }
  g.globalAlpha = span(lt, 0.6, 1.1) * (1 - span(lt, 6.0, 6.5)); words('月あかりの海を すすむ', W / 2, H * (tall ? 0.36 : 0.1), 23 * U, '#fff6df', '#0b1026', W * 0.92); g.globalAlpha = 1;
}

// ---------- 場面4：海の上の花火 ----------
const HEART = Array.from({ length: 46 }, (_, i) => { const a = i / 46 * TAU; return [Math.pow(Math.sin(a), 3) * 0.95, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17]; });
const STAR = Array.from({ length: 50 }, (_, i) => { const q = i / 5, k = Math.floor(q), P = j => { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 0.42 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }, [x, y] = P(k), [x2, y2] = P(k + 1); return [x + (x2 - x) * (q - k), y + (y2 - y) * (q - k)]; });
const APPLE = Array.from({ length: 56 }, (_, i) => { const a = i / 56 * TAU, r = 0.86 - 0.24 * Math.pow(Math.max(0, -Math.sin(a)), 6) + 0.05 * Math.cos(2 * a); return [Math.cos(a) * r * 1.05, Math.sin(a) * r + 0.12]; });
const LEAF = [...Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, x = Math.cos(a) * 0.27, y = Math.sin(a) * 0.11; return [0.36 + x * 0.9 - y * -0.45, -1.0 + x * -0.45 + y * 0.9]; }), [0.03, -0.62], [0.06, -0.76], [0.09, -0.9]];
const round = (n, seed, ring) => Array.from({ length: n }, (_, i) => { const a = rnd(i + seed) * TAU, r = ring ? 1 : Math.sqrt(0.08 + 0.92 * rnd(i + seed + 500)); return [Math.cos(a) * r, Math.sin(a) * r]; });
const SHELL = { peony: i => round(84, i * 17), ring: i => [...round(48, i * 17, true), ...round(30, i * 23, true).map(([x, y]) => [x * 0.55, y * 0.55])], willow: i => round(64, i * 17), heart: () => [...HEART, ...HEART.map(([x, y]) => [x * 0.6, y * 0.6])], star: () => [...STAR, ...STAR.map(([x, y]) => [x * 0.55, y * 0.55])], apple: () => [...APPLE, ...APPLE.filter((_, i) => i % 2).map(([x, y]) => [x * 0.62, y * 0.62 + 0.05])], leaf: () => LEAF };
// 上がる時（場面の中の秒）・横の位置・高さ・大きさ・形・色
const SHOW = [[0.9, 0.28, 0.27, 95, 'peony', '#ff8fb1'], [1.5, 0.72, 0.2, 105, 'peony', '#ffe27a'], [2.2, 0.5, 0.31, 88, 'ring', '#8fd3ff'], [2.9, 0.22, 0.17, 118, 'willow', '#ffd98a'], [3.3, 0.76, 0.3, 78, 'heart', '#ff7aa8'], [3.9, 0.44, 0.16, 86, 'star', '#fff08a'],
  [4.4, 0.64, 0.25, 108, 'peony', '#9be15d'], [4.6, 0.16, 0.33, 70, 'peony', '#d6a8ff'], [5.1, 0.84, 0.18, 84, 'ring', '#ffb36b'], [5.5, 0.34, 0.22, 100, 'peony', '#8fd3ff'], [5.8, 0.62, 0.13, 92, 'peony', '#ff8fb1'], [6.0, 0.2, 0.27, 80, 'peony', '#ffe27a'], [6.2, 0.8, 0.29, 84, 'peony', '#d6a8ff'],
  [6.7, 0.5, 0.25, 150, 'apple', '#9be15d'], [6.7, 0.5, 0.25, 150, 'leaf', '#ffd98a'], [7.25, 0.27, 0.12, 128, 'willow', '#ffd98a'], [7.35, 0.73, 0.12, 128, 'willow', '#ffd98a']].map(([at, x, y, r, kind, col], i) => ({ at, x, y, r, kind, col, v: SHELL[kind](i + 1), life: kind === 'willow' ? 2.9 : kind === 'peony' || kind === 'ring' ? 1.9 : 2.4 }));
const RISE = 0.7;
function shell(b, lt, wl) {
  const a = lt - b.at, cx = b.x * W, cy = b.y * H;
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  if (a < 0 && a > -RISE) {   // のぼっていく光
    if (b.kind !== 'leaf') { const u = 1 + a / RISE, x = cx + Math.sin(u * 10 + b.x * 30) * 3 * U, y = mix(wl - 20 * U, cy, out(u)); g.strokeStyle = '#ffe9b8'; g.globalAlpha = 0.9; g.lineWidth = 2.2 * U; line(x, y + 26 * U * (1 - u * 0.6), x, y); g.globalAlpha = 0.25; line(x, 2 * wl - y, x, 2 * wl - y - 18 * U); }
  } else if (a >= 0 && a < b.life) {
    const wil = b.kind === 'willow', k = wil ? 1.5 : 2.7, R = b.r * Math.min(W, H * 0.9) / 390, G = (wil ? 34 : 15) * U, tail = wil ? 0.4 : 0.11, a0 = Math.max(0, a - tail), e1 = 1 - Math.exp(-k * a), e0 = 1 - Math.exp(-k * a0), fade = clamp(1 - a / b.life, 0, 1), al = Math.pow(fade, 0.55);
    for (let pass = 0; pass < 2; pass++) {   // 0＝空の花火  1＝水にうつった花火
      g.beginPath();
      for (let i = pass; i < b.v.length; i += 1 + pass) { const [vx, vy] = b.v[i]; let x0 = cx + vx * R * e0, y0 = cy + vy * R * e0 + G * a0 * a0, x1 = cx + vx * R * e1, y1 = cy + vy * R * e1 + G * a * a; if (pass) { y0 = 2 * wl - y0 + 8 * U; y1 = 2 * wl - y1 + 8 * U; if (y1 < wl) continue; x1 += Math.sin(y1 * 0.12 + lt * 7) * 3 * U; } else if (y1 > wl) continue; g.moveTo(x0, y0); g.lineTo(x1, y1); }
      g.strokeStyle = b.col; g.globalAlpha = al * (pass ? 0.2 : 1); g.lineWidth = (pass ? 3.4 : 1.5 + fade * 1.6) * U; g.stroke();
    }
    g.fillStyle = '#ffffff'; g.globalAlpha = al * (a < 0.5 || wil ? 0.95 : 0.5 + 0.45 * Math.sin(lt * 34 + b.at * 9)); g.beginPath();   // 先の白い光（消えぎわは、ちらちらする）
    for (let i = 0; i < b.v.length; i++) { const [vx, vy] = b.v[i], x = cx + vx * R * e1, y = cy + vy * R * e1 + G * a * a; if (y < wl) g.rect(x - 1.2 * U, y - 1.2 * U, 2.4 * U, 2.4 * U); } g.fill();
    if (a < 0.22 && b.kind !== 'leaf') { glow(cx, cy, R * 1.5, b.col, (0.22 - a) * 3.2); g.globalCompositeOperation = 'lighter'; }
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function fireworks(lt, t) {
  const wl = H * (tall ? 0.7 : 0.76), s = Math.min(W * 0.9 / 640, H * 0.3 / 232), cx = W * 0.5 + (lt - 4) * 3 * U;
  g.fillStyle = grad(0, wl, [[0, '#04061e'], [0.6, '#0d1248'], [1, '#232a7c']]); g.fillRect(0, 0, W, wl + 1);
  stars(0.8, t, wl * 0.8); moon(W * 0.86, H * 0.08, 16 * U);
  let tint = null, ta = 0; for (const b of SHOW) { const a = lt - b.at; if (a >= 0 && a < 0.9 && b.kind !== 'leaf' && (1 - a / 0.9) > ta) { ta = 1 - a / 0.9; tint = b.col; } }
  if (tint && !opt.calm) { g.globalAlpha = ta * 0.13; g.fillStyle = tint; g.fillRect(0, 0, W, wl); g.globalAlpha = 1; }
  g.fillStyle = grad(wl, H, [[0, '#1a2070'], [0.4, '#0b0f45'], [1, '#04051f']]); g.fillRect(0, wl - 1, W, H - wl + 1); ripples(wl, t, '#8e9eff', 40, 0.16);
  for (const b of SHOW) shell(b, lt, wl);
  ship(cx, wl, s, t, { lit: 1, night: 1, sp: 0.5, tint, ta: ta * 0.3 });
  if (tint) { g.globalAlpha = ta * 0.16; g.fillStyle = tint; g.fillRect(0, wl, W, H - wl); g.globalAlpha = 1; }
  // 手前のデッキで見上げる7人
  if (window.HAI && window.AOTALK) {
    const z = Math.min(W / 7.4 / 62, H * 0.17 / 110), gap = Math.min(W / 7.2, z * 70), lift = W / 2 + 3.6 * gap > W - 128 ? 60 : 0, fy = H * 0.9 - lift; g.fillStyle = grad(fy, H, [[0, '#3a2a1c'], [1, '#1c120c']]); g.fillRect(0, fy, W, H - fy); g.strokeStyle = '#c9c4e6'; g.lineWidth = 3.4 * U; g.lineCap = 'round'; line(-10, fy - 22 * U, W + 10, fy - 22 * U); g.lineWidth = 2 * U; line(-10, fy - 9 * U, W + 10, fy - 9 * U);
    const order = [...[0, 1, 2, 3, 4, 5, 6].filter(c => c !== opt.char).slice(0, 3), opt.char, ...[0, 1, 2, 3, 4, 5, 6].filter(c => c !== opt.char).slice(3)];
    order.forEach((c, j) => { const u = (lt + j * 0.37) % 1.9; HAI.who(g, c, W / 2 + (j - 3) * gap, H * 0.992 - lift, z, ta > 0.4 ? 'cheer' : ['jump', 'wave', 'cheer', 'jump', 'dance', 'cheer', 'wave'][j], u, t, 'star', ta > 0.4 ? 0.7 : 0); });
    if (tint) { g.globalAlpha = ta * 0.12; g.fillStyle = tint; g.fillRect(0, fy - 60 * U, W, H); g.globalAlpha = 1; }
  }
  g.globalAlpha = span(lt, 0.3, 0.8) * (1 - span(lt, 2.6, 3.2)); words('海の上の 花火大会！', W / 2, H * (tall ? 0.52 : 0.5), 25 * U, '#fff6df', '#0b1026', W * 0.92); g.globalAlpha = 1;
}

// ---------- 場面5：夜明けの到着 ----------
function arrive(lt, t) {
  const hz = H * 0.6, ix = W * (tall ? 0.56 : 0.62), is = Math.min(U * 1.42, W / 520), sx = ix + 26 * is, sy = hz - mix(6, 46, out(span(lt, 0, 5))) * is;
  g.fillStyle = grad(0, hz, [[0, '#2a2a7c'], [0.4, '#7a55b0'], [0.74, '#ff9a8b'], [1, '#ffe7a3']]); g.fillRect(0, 0, W, hz + 1);
  stars(0.5 * (1 - span(lt, 0, 3)), t, hz * 0.45);
  // 朝日と、回る光のすじ
  g.save(); g.translate(sx, sy); for (let i = 0; i < 14; i++) { const a = t * 0.1 + i * TAU / 14; g.globalAlpha = 0.1 + 0.05 * Math.sin(t * 1.3 + i); g.fillStyle = '#fff3c4'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - 0.07) * H, Math.sin(a - 0.07) * H); g.lineTo(Math.cos(a + 0.07) * H, Math.sin(a + 0.07) * H); g.fill(); } g.restore(); g.globalAlpha = 1;
  glow(sx, sy, 230 * U, 'rgba(255,240,190,.95)', 0.9); g.fillStyle = '#fffbe0'; disc(sx, sy, 34 * is);
  cloud(W * 0.1 + t * 5 * U, hz * 0.34, 200 * U, '#ffc2b0', 0.6); cloud(W * 0.7 + t * 3 * U, hz * 0.2, 160 * U, '#e7a2d0', 0.5); cloud(W * 0.4 + t * 6 * U, hz * 0.56, 130 * U, '#ffd9a8', 0.55);
  if (toOf() === 'city') skyline(ix, hz + 1, is * 0.95, t, 0.5); else (toOf() === 'cay' ? cay : isle)(ix, hz + 1, is, t, 0.7, '#3a2470');
  for (let i = 0; i < 9; i++) gull(ix + (i - 4) * 26 * is + Math.sin(t + i) * 8 * U, hz - (150 + (i % 4) * 16) * is + Math.sin(t * 1.4 + i * 2) * 6 * U - lt * 3 * U, is * 0.55, t + i * 0.7);
  g.fillStyle = grad(hz, H, [[0, '#ffc79a'], [0.16, '#c98ac0'], [0.5, '#5b5fb8'], [1, '#232a7c']]); g.fillRect(0, hz, W, H - hz);
  glitter(sx, hz, t, '#fff6c8', 26 * U, 190 * U, 150); ripples(hz, t, '#ffffff', 50, 0.2);
  ship(mix(W * 0.16, W * 0.4, lt / 5.5), hz + mix(64, 50, lt / 5.5) * U, W * (tall ? 0.6 : 0.36) / 640, t, { lit: 0.7, night: 0.2, sp: 1 });
  for (let i = 0; i < 26; i++) { const u = (t * 0.22 + rnd(i + 6)) % 1; spark(rnd(i + 44) * W, H * (0.95 - u * 0.9), (4 + rnd(i) * 7) * U, Math.sin(u * Math.PI) * 0.8 * Math.abs(Math.sin(t * 5 + i))); }
  const ta = span(lt, 0.9, 1.4);
  if (ta > 0) { const ty = H * (tall ? 0.15 : 0.16), pop = lt < 1.5 ? 1 + 0.35 * Math.sin(span(lt, 0.9, 1.5) * Math.PI) : 1, z = (tall ? 46 : 42) * U * pop, s2 = 'まもなく ' + PLACE[toOf()] + '！'; g.globalAlpha = ta; words(s2, W / 2, ty + 3 * U, z, '#8a3a5a', null, W * 0.92); words(s2, W / 2, ty, z, '#fffbe6', '#3a2470', W * 0.92); g.globalAlpha = 1; for (let i = 0; i < 6; i++) spark(W / 2 + (rnd(i + 12) - 0.5) * 320 * U, ty + (rnd(i + 19) - 0.5) * 80 * U, (6 + rnd(i) * 8) * U, ta * Math.abs(Math.sin(t * 4 + i * 1.9))); }
}

// ---------- 場面のつなぎ：波が左から右へ通りぬける ----------
function wave(p) {
  if (opt.calm) { g.globalAlpha = Math.sin(p * Math.PI); g.fillStyle = '#0d2a86'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; return; }
  const x0 = (p * 2.4 - 1.4) * W, x1 = p * 2.4 * W; if (x1 < -60 * U || x0 > W + 60 * U) return;
  const ex = (x, y, k) => x + Math.sin(y * 0.018 / U + p * 13 + k) * 24 * U + Math.sin(y * 0.05 / U + p * 8 + k * 2) * 9 * U, q = g.createLinearGradient(x0, 0, x1, 0);
  q.addColorStop(0, '#2f6fd6'); q.addColorStop(0.5, '#0d2a86'); q.addColorStop(1, '#2f6fd6');
  g.fillStyle = q; g.beginPath(); for (let y = H + 30; y >= -30; y -= 20) g.lineTo(ex(x0, y, 0), y); for (let y = -30; y <= H + 30; y += 20) g.lineTo(ex(x1, y, 3), y); g.closePath(); g.fill();
  g.save(); g.clip(); g.lineCap = 'round';
  for (let k = 0; k < 9; k++) { const y = (k + 0.5) / 9 * H; g.strokeStyle = 'rgba(170,215,255,.28)'; g.lineWidth = (2 + (k % 3)) * U; g.beginPath(); for (let x = -20; x <= W + 20; x += 24) g.lineTo(x, y + Math.sin(x * 0.012 / U + p * 16 + k * 1.7) * 12 * U); g.stroke(); }
  for (let i = 0; i < 46; i++) { const x = ((rnd(i + 5) * 1.5 - 0.4 + p * 0.9) % 1.2) * W, y = (1.1 - ((rnd(i + 77) + p * (0.7 + rnd(i) * 0.9)) % 1.2)) * H, r = (3 + rnd(i + 31) * 11) * U; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.4 * U; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; disc(x - r * 0.35, y - r * 0.35, r * 0.2); }
  g.restore();
  g.fillStyle = '#ffffff'; for (let y = -10, i = 0; y <= H + 10; y += 15 * U, i++) for (const [x, k] of [[x0, 0], [x1, 3]]) { g.globalAlpha = 0.9; disc(ex(x, y, k) + (rnd(i + k) - 0.5) * 10 * U, y, (5 + rnd(i + k * 7) * 10) * U); g.globalAlpha = 0.5; disc(ex(x, y, k) + (k ? -1 : 1) * (14 + rnd(i) * 18) * U, y + 6 * U, (2 + rnd(i + 3) * 4) * U); }
  g.globalAlpha = 1;
}

// ---------- 進行 ----------
const SCENE = [port, deck, nightSea, fireworks, arrive];
function draw(t) {
  g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  let i = 0; while (i < 4 && t >= CUT[i + 1]) i++;
  SCENE[i](t - CUT[i], t);
  for (let k = 1; k < 5; k++) { const p = (t - (CUT[k] - 0.45)) / 0.9; if (p > 0 && p < 1) wave(p); }
  if (t < 0.6) { g.globalAlpha = 1 - t / 0.6; g.fillStyle = '#0b1026'; g.fillRect(0, 0, W, H); }
  if (t > LEN - 0.8) { g.globalAlpha = clamp((t - (LEN - 0.8)) / 0.7, 0, 1); g.fillStyle = '#fffbe6'; g.fillRect(0, 0, W, H); }
  g.globalAlpha = 1;
}
function size() { if (!cv) return; W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * D); cv.height = Math.round(H * D); U = Math.min(W, H * 0.62) / 390; tall = H >= W * 0.9; }
function frame() {
  raf = 0; if (!cv) return;
  const t = frozen != null ? frozen : (performance.now() - t0) / 1000;
  if (t >= LEN) { end(); return; }
  try { draw(t); } catch (e) { end(); return; }
  if (frozen == null) while (cues.length && cues[0][0] <= t) { const [at, f, v] = cues.shift(); if (t - at < 0.5 && f) { try { f(v); } catch (e) { /* 音が鳴らなくても進む */ } } }
  if (btn && t > 1.2) btn.style.opacity = '1';
  raf = requestAnimationFrame(frame);
}
function hidden() { if (!cv) return; if (document.hidden) hidAt = performance.now(); else if (hidAt) { t0 += performance.now() - hidAt; hidAt = 0; if (!raf) raf = requestAnimationFrame(frame); } }   // 画面を閉じている間は、ムービーの時計を止める
function end() {   // 幕をすっと消して、呼んだ側に知らせる（1回だけ）
  const c = cv, b = btn, f = done; if (!c) return; cv = null; btn = null; done = null; g = null; cancelAnimationFrame(raf); raf = 0; removeEventListener('resize', size); document.removeEventListener('visibilitychange', hidden);
  if (b) b.remove(); c.style.transition = 'opacity .45s'; c.style.opacity = '0'; c.style.pointerEvents = 'none'; setTimeout(() => c.remove(), 480);
  if (f) f();
}
function stop() { const c = cv; done = null; end(); if (c) c.remove(); }   // すぐ消す（知らせない）
function play(o, cb) {
  stop(); opt = Object.assign({ to: 'dream', who: '', char: 0, calm: false, sfx: {} }, o); opt.char = clamp(Math.floor(Number(opt.char)) || 0, 0, 6); done = cb || null; frozen = null; hidAt = 0;
  cv = document.createElement('canvas'); cv.id = 'voyage'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:95;background:#0b1026;touch-action:none';
  g = cv.getContext('2d'); if (!g) { cv = null; if (cb) cb(); return; }
  btn = document.createElement('button'); btn.type = 'button'; btn.id = 'voyageSkip'; btn.textContent = 'とばす'; btn.setAttribute('aria-label', 'ムービーをとばす');
  btn.style.cssText = 'position:fixed;right:calc(14px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));z-index:96;font:inherit;font-size:clamp(15px,2.4vmin,22px);font-weight:800;color:#fff6df;background:rgba(11,16,38,.72);border:2px solid rgba(255,255,255,.55);border-radius:999px;min-height:clamp(42px,6.5vmin,60px);padding:0 clamp(20px,3vmin,30px);opacity:0;transition:opacity .4s';
  btn.addEventListener('click', end); document.body.append(cv, btn); size(); addEventListener('resize', size); document.addEventListener('visibilitychange', hidden);
  const s = opt.sfx || {}, f0 = CUT[3];
  cues = [[1.0, s.horn], [14.0, s.splash], [14.9, s.splash], [15.4, s.chime], [16.5, s.splash], [17.3, s.splash], [18.1, s.splash], [18.4, s.chime], [29.6, s.arrive]];
  for (const b of SHOW) if (b.kind !== 'leaf') cues.push([f0 + b.at - RISE, s.up], [f0 + b.at, s.bang, b.r / 300]);
  cues.sort((a, b) => a[0] - b[0]); t0 = performance.now(); raf = requestAnimationFrame(frame);
}
return { LEN, play, stop, get playing() { return !!cv; }, freeze(sec) { frozen = sec; if (cv && !raf) raf = requestAnimationFrame(frame); }, seek(sec) { frozen = null; t0 = performance.now() - sec * 1000; cues = cues.filter(c => c[0] >= sec); } };
})();
