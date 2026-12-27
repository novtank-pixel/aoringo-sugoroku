// てつたびナイト：目的地に着いた時のお祝い。お祝い列車がホームに入ってきて止まり、駅名標がおりて、紙吹雪が舞う。
// 絵と音の合図だけ（旅の計算には関わらない）。花火（hanabi.js）の夜空の上に重ねて描く。
// AOARRIVE.start({ name, who, char, col, deep, others:[キャラ…], fast, calm, sfx:{ train, win, pop } }) → 毎こま step(dt, f, W, H, t, who, txt) → stop()
window.AOARRIVE = (() => {
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)];
const PAPER = ['#ff5f8d', '#ffe27a', '#8fe06a', '#6fd3ff', '#c79aff', '#ffb36b', '#ffffff', '#ff9fd2'], FLAG = ['#ff5f8d', '#ffe27a', '#8fe06a', '#6fd3ff', '#c79aff', '#ffb36b'];
const TRAIN = 338, MAXP = 200;                       // TRAIN＝列車の長さ（絵の中の長さ）
let o = null, T = 0, LEN = 6, STOP = 2.3, bits = [], puffs = [], did = {}, rain = 0, smoke = 0;

function start(q) { stop(); o = q; T = 0; LEN = q.calm ? 2.6 : 6; STOP = q.calm ? 0.35 : 2.3; if (q.sfx && q.sfx.train && !q.calm) q.sfx.train(q.fast ? 2 : 1); }
function stop() { o = null; bits = []; puffs = []; did = {}; rain = 0; smoke = 0; }
const once = k => did[k] ? false : (did[k] = true);

// ---------- 紙吹雪 ----------
function paper(x, y, vx, vy) { if (bits.length >= MAXP) return; const kind = Math.random() < 0.2 ? 2 : Math.random() < 0.25 ? 1 : 0; bits.push({ x, y, vx, vy, a: rnd(0, TAU), va: rnd(-5, 5), fl: rnd(0, TAU), vf: rnd(5, 11), w: kind === 2 ? 3.2 : rnd(6, 10), h: kind === 2 ? rnd(13, 20) : rnd(6, 10), c: pick(PAPER), kind, sw: rnd(0, TAU) }); }
function cannon(W, H, gy, n, pow) {                  // 左右の下から、ななめ上へ打ち出す
  for (const side of [-1, 1]) for (let i = 0; i < n; i++) { const a = rnd(0.62, 1.32), v = H * rnd(0.9, 2.0) * pow; paper(side < 0 ? W * 0.03 : W * 0.97, gy - 8, -side * Math.cos(a) * v * (W > H ? 1.5 : 0.75), -Math.sin(a) * v); }
}
function papers(dt, f, W, H, al, z) {
  const G = H * 0.6, d = Math.exp(-1.7 * dt);
  bits = bits.filter(b => {
    b.vx *= d; b.vy = b.vy * d + G * dt; b.x += (b.vx + Math.sin(T * 2.6 + b.sw) * 26 * z) * dt; b.y += b.vy * dt; b.a += b.va * dt; b.fl += b.vf * dt; if (b.y > H + 24) return false;
    const c = Math.cos(b.fl); f.save(); f.translate(b.x, b.y); f.rotate(b.a); f.scale(z, z * (Math.abs(c) < 0.12 ? 0.12 : c)); f.globalAlpha = al * (c < 0 ? 0.72 : 1); f.fillStyle = b.c;
    if (b.kind === 1) { f.beginPath(); f.arc(0, 0, b.w * 0.5, 0, TAU); f.fill(); } else f.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    f.restore(); return true;
  });
  f.globalAlpha = al;
}

// ---------- 列車 ----------  足もと（レールの上）が y＝0、先頭が x＝0。左へ向かって走る
function rr(f, x, y, w, h, r) { f.beginPath(); f.moveTo(x + r, y); f.arcTo(x + w, y, x + w, y + h, r); f.arcTo(x + w, y + h, x, y + h, r); f.arcTo(x, y + h, x, y, r); f.arcTo(x, y, x + w, y, r); f.closePath(); }
function wheel(f, x, r, dist) {
  const a = -dist / r; f.fillStyle = '#232850'; f.beginPath(); f.arc(x, -r, r, 0, TAU); f.fill(); f.strokeStyle = '#d5dbf7'; f.lineWidth = 1.5; f.beginPath(); f.arc(x, -r, r - 2.2, 0, TAU); f.stroke();
  f.beginPath(); for (let i = 0; i < 3; i++) { const b = a + i * Math.PI / 3, c = Math.cos(b) * (r - 2.2), s = Math.sin(b) * (r - 2.2); f.moveTo(x - c, -r - s); f.lineTo(x + c, -r + s); } f.stroke(); f.fillStyle = '#ffe27a'; f.beginPath(); f.arc(x, -r, 2.3, 0, TAU); f.fill();
}
function train(f, dist, t, who, txt, moving) {
  const col = o.col, deep = o.deep, lamp = 0.75 + 0.25 * Math.sin(t * 7);
  // 連結器
  f.fillStyle = '#232850'; f.fillRect(104, -22, 12, 5); f.fillRect(204, -22, 12, 5);
  // --- 機関車 ---
  f.globalAlpha *= 0.22 * lamp; f.fillStyle = '#fff6c9'; f.beginPath(); f.moveTo(10, -46); f.lineTo(-70, -66); f.lineTo(-70, -18); f.fill(); f.globalAlpha /= 0.22 * lamp;   // 前を照らす光
  f.fillStyle = '#ff5f8d'; f.beginPath(); f.moveTo(-3, -3); f.lineTo(14, -27); f.lineTo(14, -3); f.fill();                                                                // 排障器
  f.fillStyle = deep; rr(f, 8, -27, 98, 13, 3); f.fill();                                                                                                                  // 台わく
  const b = f.createLinearGradient(0, -62, 0, -24); b.addColorStop(0, '#ffffff'); b.addColorStop(0.28, col); b.addColorStop(1, deep); f.fillStyle = b; rr(f, 13, -61, 64, 37, 15); f.fill();   // ボイラー
  f.fillStyle = '#ffe27a'; f.fillRect(17, -35, 58, 3); for (const x of [30, 62]) f.fillRect(x, -60, 3, 25);
  f.fillStyle = col; rr(f, 68, -79, 37, 55, 5); f.fill(); f.fillStyle = deep; rr(f, 63, -85, 47, 9, 4); f.fill();                                                          // 運転室と屋根
  f.fillStyle = '#fff6c9'; rr(f, 76, -71, 21, 20, 3); f.fill(); f.strokeStyle = deep; f.lineWidth = 2; f.stroke();
  f.fillStyle = deep; f.fillRect(24, -77, 12, 18); rr(f, 20, -84, 20, 8, 3); f.fill();                                                                                     // えんとつ
  f.fillStyle = '#ffe27a'; f.beginPath(); f.arc(54, -60, 8, Math.PI, 0); f.fill();                                                                                         // ドーム
  f.fillStyle = '#ffe27a'; f.beginPath(); f.arc(13, -46, 7, 0, TAU); f.fill(); f.fillStyle = '#fffdf0'; f.beginPath(); f.arc(13, -46, 4.4, 0, TAU); f.fill();                 // 前の明かり
  f.fillStyle = '#ffffff'; f.beginPath(); f.arc(45, -46, 10.5, 0, TAU); f.fill(); f.fillStyle = '#8fe06a'; f.beginPath(); f.arc(45, -44.5, 6.4, 0, TAU); f.fill();            // 青りんごのしるし
  f.fillStyle = '#3f9a3a'; f.beginPath(); f.ellipse(48.5, -52, 3.6, 1.7, -0.6, 0, TAU); f.fill(); f.fillRect(44.4, -53.5, 1.4, 4);
  wheel(f, 22, 8, dist); wheel(f, 43, 13, dist); wheel(f, 70, 13, dist); wheel(f, 94, 9, dist);
  { const a = -dist / 13, dx = Math.cos(a) * 7.5, dy = Math.sin(a) * 7.5; f.strokeStyle = '#d5dbf7'; f.lineWidth = 3.2; f.lineCap = 'round'; f.beginPath(); f.moveTo(43 + dx, -13 + dy); f.lineTo(70 + dx, -13 + dy); f.stroke(); }
  // --- お祝いの台車 ---
  f.strokeStyle = '#ffe27a'; f.lineWidth = 2.4; f.beginPath(); f.moveTo(120, -30); f.lineTo(120, -86); f.moveTo(200, -30); f.lineTo(200, -86); f.stroke();
  f.strokeStyle = 'rgba(255,255,255,.75)'; f.lineWidth = 1; f.beginPath(); f.moveTo(120, -86); f.quadraticCurveTo(160, -70, 200, -86); f.stroke();
  for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7, x = 120 + 80 * u, y = -86 + 32 * u * (1 - u); f.fillStyle = FLAG[i % 6]; f.beginPath(); f.moveTo(x - 4.6, y); f.lineTo(x + 4.6, y); f.lineTo(x, y + 9 + Math.sin(t * 6 + i) * 1.2); f.fill(); }   // 旗のかざり
  for (const x of [120, 200]) { f.fillStyle = '#ffe27a'; f.beginPath(); f.arc(x, -88, 3.4, 0, TAU); f.fill(); }
  who(f, o.char, 160, -30, 0.78, moving ? 'wave' : 'cheer', moving ? t : T - STOP, t, 'joy', moving ? 0.3 : 0.4 + 0.4 * Math.abs(Math.sin(t * 9)));                         // 着いた人
  f.fillStyle = '#ff5f8d'; rr(f, 114, -33, 92, 21, 6); f.fill(); f.fillStyle = '#ffe27a'; f.fillRect(117, -31, 86, 2.6); f.fillRect(117, -16.4, 86, 2.2);
  txt(f, 'おめでとう', 160, -23, 10.5, '#ffffff');
  wheel(f, 132, 8, dist); wheel(f, 188, 8, dist);
  // --- 客車 ---
  f.fillStyle = '#fff6e0'; rr(f, 216, -65, 120, 51, 8); f.fill(); f.fillStyle = col; f.fillRect(216, -31, 120, 7); f.fillStyle = deep; rr(f, 213, -71, 126, 9, 4); f.fill(); f.fillRect(216, -17, 120, 3);
  o.others.slice(0, 3).forEach((c, i) => {
    const x = 225 + i * 36; f.fillStyle = '#27306e'; rr(f, x, -59, 30, 25, 4); f.fill(); f.save(); rr(f, x, -59, 30, 25, 4); f.clip(); who(f, c, x + 15, -15, 0.4, 'wave', t + i * 0.7, t + i * 1.7, 'joy', 0); f.restore();
    f.strokeStyle = deep; f.lineWidth = 1.8; rr(f, x, -59, 30, 25, 4); f.stroke();
  });
  f.fillStyle = '#ff5468'; f.beginPath(); f.arc(336, -24, 2.6, 0, TAU); f.fill();
  wheel(f, 238, 8, dist); wheel(f, 314, 8, dist);
}

// ---------- 駅名標 ----------
function sign(f, W, H, k, al, txt) {
  const q = clamp((T - STOP) / 0.6, 0, 1); if (q <= 0) return; const tall = H > W, ks = clamp(Math.min(W / 390, H / 520), 0.66, 1.4), bw = Math.min(W * 0.8, 296 * ks), bh = 94 * ks, top = tall ? H * 0.075 + 46 * ks : 44 * ks;
  const s = 1.70158, e = 1 + (s + 1) * Math.pow(q - 1, 3) + s * Math.pow(q - 1, 2), y = -bh - 10 + (top + bh + 10) * e, sway = Math.sin((T - STOP) * 6) * 0.05 * Math.exp(-(T - STOP) * 1.3);
  f.save(); f.translate(W / 2, 0); f.rotate(sway); f.globalAlpha = al;
  f.strokeStyle = '#cfd6f5'; f.lineWidth = 2.4 * ks; f.beginPath(); for (const sx of [-1, 1]) { f.moveTo(sx * bw * 0.34, -20); f.lineTo(sx * bw * 0.34, y + 4); } f.stroke();   // つり下げる棒
  f.shadowColor = 'rgba(4,6,30,.6)'; f.shadowBlur = 14 * ks; f.shadowOffsetY = 4 * ks; f.fillStyle = '#fffdf2'; rr(f, -bw / 2, y, bw, bh, 12 * ks); f.fill(); f.shadowColor = 'transparent'; f.shadowBlur = 0; f.shadowOffsetY = 0;
  f.strokeStyle = '#1c2460'; f.lineWidth = 3 * ks; rr(f, -bw / 2, y, bw, bh, 12 * ks); f.stroke();
  f.save(); rr(f, -bw / 2 + 2, y + 2, bw - 4, bh - 4, 10 * ks); f.clip(); f.fillStyle = o.deep; f.fillRect(-bw / 2, y + bh * 0.66, bw, bh * 0.34); f.fillStyle = '#ffe27a'; f.fillRect(-bw / 2, y + bh * 0.66, bw, 3 * ks); f.restore();
  const n = o.name, fz = Math.min(40 * ks, bw * 0.86 / Math.max(2.4, n.length)); txt(f, n, 0, y + bh * 0.35, fz, '#1c2460'); txt(f, 'とうちゃく！', 0, y + bh * 0.845, 17 * ks, '#ffffff');
  f.fillStyle = '#ffffff'; for (const sx of [-1, 1]) { f.beginPath(); f.moveTo(sx * bw * 0.4, y + bh * 0.845); f.lineTo(sx * (bw * 0.4 - 9 * ks), y + bh * 0.845 - 6 * ks); f.lineTo(sx * (bw * 0.4 - 9 * ks), y + bh * 0.845 + 6 * ks); f.fill(); }
  f.restore();
  // 上の見出し
  const title = `${o.who}さん 一番のり！`, tz = Math.min(24 * ks, W * 0.9 / Math.max(8, title.length)), ty = tall ? H * 0.075 + 16 * ks : 18 * ks, p = clamp((T - STOP - 0.2) * 4, 0, 1), pop = 1 + 0.25 * Math.sin(Math.min(1, (T - STOP - 0.2) * 3) * Math.PI);
  f.save(); f.translate(W / 2, ty); f.scale(pop, pop); f.globalAlpha = al * p; f.lineJoin = 'round'; f.shadowColor = 'rgba(5,7,34,.95)'; f.shadowBlur = 9; txt(f, title, 0, 0, tz, '#ffe27a'); f.restore();
}

function step(dt, f, W, H, t, who, txt) {
  if (!o) return; T += dt * (o.fast ? 2 : 1); const out = clamp((T - LEN) / 0.35, 0, 1); if (out >= 1) { stop(); return; }
  const tall = H > W, gy = H * (tall ? 0.88 : 0.93), k = Math.min((W - 20) / TRAIN, H / 430, 1.5), z = clamp(Math.min(W, H) / 390, 0.8, 1.6), al = Math.min(clamp(T / 0.25, 0, 1), 1 - out), rail = gy - 5;
  f.save(); f.globalAlpha = al; f.lineCap = 'butt';
  // ホームの線路
  f.fillStyle = '#4a3f5c'; f.fillRect(0, rail, W, 9 * k + 4); f.fillStyle = '#2a2440'; for (let x = (W / 2) % (15 * k) - 15 * k; x < W; x += 15 * k) f.fillRect(x, rail + 2 * k, 7 * k, 5 * k); f.fillStyle = '#d5dbf7'; f.fillRect(0, rail - 1.2 * k, W, 2.6 * k);
  // 列車：右から入ってきて、まん中で止まる
  const x1 = W / 2 - TRAIN * k / 2, x0 = W + 30, p = o.calm ? 1 : clamp((T - 0.2) / (STOP - 0.2), 0, 1), e = 1 - Math.pow(1 - p, 2.2), x = x0 + (x1 - x0) * e, moving = p < 1, dist = (x0 - x) / k;
  if (moving) { smoke -= dt; if (smoke <= 0) { smoke = 0.07; puffs.push({ x: x + 30 * k, y: rail - 86 * k, vx: rnd(30, 90) * k * (1.2 - e), vy: -rnd(40, 70) * k, r: rnd(7, 11) * k, t: 0, life: rnd(0.9, 1.4) }); } }
  else { smoke -= dt; if (smoke <= 0) { smoke = 0.42; puffs.push({ x: x + 30 * k, y: rail - 86 * k, vx: rnd(-8, 8) * k, vy: -rnd(34, 50) * k, r: rnd(6, 9) * k, t: 0, life: 1.5 }); } }
  if (T >= STOP && once('stop')) {
    for (let i = 0; i < 14; i++) puffs.push({ x: x + rnd(10, 100) * k, y: rail - rnd(2, 12) * k, vx: rnd(-90, 90) * k, vy: -rnd(8, 40) * k, r: rnd(7, 12) * k, t: 0, life: rnd(0.7, 1.2) });   // 止まった時の蒸気
    if (o.sfx && o.sfx.win) o.sfx.win(); if (o.sfx && o.sfx.pop) o.sfx.pop(); if (!o.calm) cannon(W, H, gy, 46, 1);
  }
  if (!o.calm && T >= 3.5 && once('pop2')) { cannon(W, H, gy, 34, 0.9); if (o.sfx && o.sfx.pop) o.sfx.pop(); }
  if (!o.calm && T >= 4.6 && once('pop3')) { cannon(W, H, gy, 26, 0.8); if (o.sfx && o.sfx.pop) o.sfx.pop(); }
  if (T > 0.2 && T < LEN - 0.5) { rain += dt * (o.calm ? 9 : T < STOP ? 12 : 30); while (rain >= 1) { rain--; paper(rnd(-0.05, 1.05) * W, -14, rnd(-30, 30), rnd(10, 90)); } }   // 上から舞う紙吹雪
  // 煙（列車の後ろに描く）
  puffs = puffs.filter(s => { s.t += dt; if (s.t >= s.life) return false; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - dt * 1.2; const v = s.t / s.life; f.globalAlpha = al * 0.5 * (1 - v); f.fillStyle = '#ffffff'; f.beginPath(); f.arc(s.x, s.y, s.r * (1 + v * 1.5), 0, TAU); f.fill(); return true; }); f.globalAlpha = al;
  f.save(); f.translate(x, rail - 1.2 * k + (moving ? Math.sin(dist * 0.35) * 0.5 * k : 0)); f.scale(k, k); train(f, dist, t, who, txt, moving); f.restore();
  if (T >= STOP && T < STOP + 0.3) { f.globalAlpha = al * 0.3 * (1 - (T - STOP) / 0.3); f.fillStyle = '#ffffff'; f.fillRect(0, 0, W, H); f.globalAlpha = al; }          // 止まった時に、ぱっと光る
  sign(f, W, H, k, al, txt);
  papers(dt, f, W, H, al, z);
  f.restore(); f.globalAlpha = 1;
}
return { start, step, stop, get on() { return !!o; }, get count() { return bits.length; }, get T() { return T; }, set T(v) { T = v; }, get LEN() { return LEN; } };
})();
