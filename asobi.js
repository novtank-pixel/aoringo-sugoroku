// てつたびナイト：ミニゲームの画面（スロット・だれが光った？／対戦：りんごなんこ・数字当て・かぶっちゃダメ・影っこりんご・早押しクイズ・停車対決）。
// ここで決まるのは「点」か「えらんだ数」だけ。賞金の計算は engine.js。
// ASOBI.run(種類, X)：X = { B 窓, a いまの遊び, el, btn, anim, head, now, fmt, snd, char 自分のキャラ, live() まだ この遊びの番か, done(点), pick(数), label(席), chars }
window.ASOBI = (() => {
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), frac = x => x - Math.floor(x), D = () => window.TDRAW, low = () => innerHeight < 520;
const panel = (q, w, h, a, b) => { const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); q.fillStyle = g; D().rr(q, 0, 0, w, h, 14); q.fill(); };
const mark = (q, k, x, y, z, t) => { q.save(); q.translate(x, y); q.scale(z, z); if (k === 'apple') D().MARKS.apple(q, t); else D().art(q, k, 0, 0, 0.42, t); q.restore(); };
const row = (X, ...l) => { const r = X.el('div', 'row'); r.append(...l); X.B.append(r); return r; };
// ---------- そろえて！ 名物スロット ----------
const SYM = ['apple', 'coin', 'gift', 'note', 'moon', 'train'], ROLL = [[0, 1, 2, 3, 4, 5], [3, 0, 5, 1, 4, 2], [2, 5, 0, 4, 1, 3]];
function slot(X) {
  const t0 = X.now(), V = [5.2, 6.4, 7.6], at = [null, null, null], h = low() ? 96 : 130, w = 300, cw = 92, ch = h * 0.62; let n = 0, over = false;
  X.head(X.B, 'そろえて！ 名物スロット', `「とめる！」で、左から1つずつ止まります。\n3つそろえば 賞金 ${X.fmt(X.a.base * 1.25)}\n2つなら ${X.fmt(X.a.base * 0.35)}`);
  const pos = i => at[i] ? at[i].p + (at[i].to - at[i].p) * clamp((X.now() - at[i].t) / 160, 0, 1) : (X.now() - t0) / 1000 * V[i] + i * 1.7, sym = i => ROLL[i][((Math.round(at[i].to) % 6) + 6) % 6];
  const msg = X.el('p', 'c pot', 'タイミングを ねらって…'), b = X.btn('main', 'とめる！', () => hit());
  function hit() { if (over || n > 2) return; const p = pos(n); at[n] = { p, to: Math.ceil(p - 0.25), t: X.now() }; n++; X.snd.stop(); if (n < 3) { if (n === 2 && sym(0) === sym(1)) { msg.textContent = 'リーチ！！'; X.snd.reach(); } return; }
    over = true; b.disabled = true; const l = [0, 1, 2].map(sym), k = new Set(l).size, s = k === 1 ? 100 : k === 2 ? 60 : 20; setTimeout(() => { if (!X.live()) return; msg.textContent = s === 100 ? '3つ そろった！！' : s === 60 ? '2つ そろった！' : 'ざんねん…'; (s === 100 ? X.snd.win : s === 60 ? X.snd.good : X.snd.bad)(); }, 260); setTimeout(() => X.done(s), 1500); }
  X.B.append(X.anim(w, h, (q, t) => {
    if (!over && X.now() - t0 > 16000 && X.live()) hit(); panel(q, w, h, '#b3243f', '#7a1430'); const R = D().RAINBOW; for (let i = 0; i < 20; i++) { q.fillStyle = R[(i + Math.floor(t * 6)) % 6]; const u = i / 20; q.beginPath(); q.arc(12 + u * (w - 12), 8, 2.6, 0, TAU); q.arc(12 + u * (w - 12), h - 8, 2.6, 0, TAU); q.fill(); }
    for (let i = 0; i < 3; i++) { const x = 9 + i * (cw + 3), y = (h - ch) / 2, p = pos(i); q.save(); D().rr(q, x, y, cw, ch, 10); q.fillStyle = '#fffaf0'; q.fill(); q.clip(); for (let j = -1; j <= 2; j++) { const b0 = Math.floor(p) + j, yy = h / 2 + (p - b0) * ch * 0.9; mark(q, SYM[ROLL[i][((b0 % 6) + 6) % 6]], x + cw / 2, yy, SYM[ROLL[i][((b0 % 6) + 6) % 6]] === 'apple' ? h / 70 : h / 110, at[i] ? t : 0); } const g = q.createLinearGradient(0, y, 0, y + ch); g.addColorStop(0, 'rgba(60,20,20,.5)'); g.addColorStop(0.25, 'rgba(60,20,20,0)'); g.addColorStop(0.75, 'rgba(60,20,20,0)'); g.addColorStop(1, 'rgba(60,20,20,.5)'); q.fillStyle = g; q.fillRect(x, y, cw, ch); q.restore(); q.strokeStyle = i === n && !over ? '#ffe27a' : 'rgba(255,255,255,.35)'; q.lineWidth = i === n && !over ? 4 : 2; D().rr(q, x, y, cw, ch, 10); q.stroke(); }
  }), msg); row(X, b);
}
// ---------- だれが 光った？ ----------
function memo(X) {
  const who = [4, 2, 0, 6], col = ['#ff5f8d', '#ffb52e', '#7ed957', '#8fd3ff'], LV = [3, 4, 5, 6, 7], pads = [], seq = []; let r = 0, i = 0, open = false, over = false;
  X.head(X.B, 'だれが 光った？', '光った順番をおぼえて、同じ順に タップ！\n5回つづけて成功すると 賞金 ' + X.fmt(X.a.base)); const msg = X.el('p', 'c pot', 'よく見ててね…'), box = X.el('div', 'pads');
  const lit = (k, ms) => { pads[k].classList.add('lit'); pads[k].lit = X.now() + ms; X.snd.pad(k); setTimeout(() => pads[k].classList.remove('lit'), ms); }, wait = ms => new Promise(f => setTimeout(f, ms));
  who.forEach((c, k) => { const b = X.el('button', 'pad'); b.type = 'button'; b.style.setProperty('--c', col[k]); b.setAttribute('aria-label', HAI.CAST[c].name); const z = low() ? 58 : 92; b.append(X.anim(z * 1.1, z, (q, t) => HAI.who(q, c, z * 0.55, z - 3, z / 140, b.lit > X.now() ? 'jump' : 'idle', b.lit > X.now() ? 0.4 - (b.lit - X.now()) / 1000 : 0, t, b.lit > X.now() ? 'joy' : 'n'))); b.addEventListener('click', () => tap(k)); pads.push(b); box.append(b); });
  async function play() { open = false; box.classList.remove('open'); msg.textContent = `${r + 1}回目：よく見ててね…`; while (seq.length < LV[r]) { let k; do k = Math.floor(Math.random() * 4); while (seq.length > 1 && k === seq[seq.length - 1] && k === seq[seq.length - 2]); seq.push(k); } await wait(900); const ms = 520 - r * 45; for (const k of seq) { if (!X.live() || over) return; lit(k, ms * 0.72); await wait(ms); } if (!X.live()) return; i = 0; open = true; box.classList.add('open'); msg.textContent = `さあ、どうぞ！（${seq.length}つ）`; }
  function end() { over = true; open = false; box.classList.remove('open'); setTimeout(() => X.done(r * 20), 1500); }
  function tap(k) { if (!open || over) return; lit(k, 240); if (k !== seq[i]) { msg.textContent = `ざんねん！ ${r}回 成功しました`; X.snd.bad(); end(); return; } if (++i < seq.length) { msg.textContent = `あと ${seq.length - i}つ`; return; } r++; X.snd.good(); if (r >= 5) { msg.textContent = 'かんぺき！ ぜんぶ成功！'; X.snd.win(); end(); } else { msg.textContent = 'せいかい！'; open = false; box.classList.remove('open'); seq.length = 0; setTimeout(() => { if (X.live()) play(); }, 700); } }
  X.B.append(box, msg); play();
}
// ---------- 対戦：りんごなんこ ----------
function spots(a) { let s = a.look; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, l = Array.from({ length: 60 }, (_, i) => i); for (let i = 59; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, a.x).map(i => [(i % 10 + 0.5 + (r() - 0.5) * 0.5) * 29 + 5, (Math.floor(i / 10) + 0.5 + (r() - 0.5) * 0.5) * 27 + 9, r() * 6]); }
function near(X) {
  const w = 300, h = 180, z = low() ? 0.68 : 1, P = spots(X.a), t0 = X.now(), A = 1300, B0 = 4300; let v = 20, ready = false; X.head(X.B, '対戦！ りんごなんこ？', '3秒だけ見えます。何こあった？\nいちばん近い人の勝ち！ ぴったりは賞金アップ');
  const num = X.el('b', 'bignum', String(v)), set = d => () => { v = clamp(v + d, 1, 99); num.textContent = v; }, step = X.el('div', 'stepper'), bs = [['−10', -10], ['−1', -1], null, ['+1', 1], ['+10', 10]].map(x => x ? X.btn('sub', x[0], set(x[1])) : num); step.append(...bs); const go = X.btn('main', 'これに決めた！', () => { go.disabled = true; X.pick(v); }), all = bs.filter(b => b !== num).concat(go); all.forEach(b => { b.disabled = true; });
  X.B.append(X.anim(w * z, h * z, (q, t) => {
    q.scale(z, z); const T = X.now() - t0; panel(q, w, h, '#fff6dc', '#f0d9a8'); if (T > A && T < B0 + 300) for (const [x, y, r] of P) { q.save(); q.translate(x, y); q.scale(0.62, 0.62); q.rotate(Math.sin(r) * 0.4); D().MARKS.apple(q, r); q.restore(); }
    const c = T < A ? 1 : T < A + 250 ? 1 - (T - A) / 250 : T < B0 ? 0 : clamp((T - B0) / 250, 0, 1); if (c > 0) { q.save(); D().rr(q, 0, 0, w, h, 14); q.clip(); for (const s of [0, 1]) { const x = s ? w - w / 2 * c : 0, cw = w / 2 * c; q.fillStyle = '#c2303f'; q.fillRect(x, 0, cw, h); q.fillStyle = 'rgba(90,8,20,.35)'; for (let i = 0; i < 5; i++) q.fillRect(x + cw * (i + 0.55) / 5, 0, cw / 13, h); } q.fillStyle = '#ffe27a'; q.fillRect(0, 0, w, 9); q.restore(); D().outlined(q, T < A ? String(Math.ceil((A - T) / 440)) : '何こだった？', w / 2, h / 2, T < A ? 52 : 28, '#ffe27a'); } else { q.fillStyle = 'rgba(232,52,79,.9)'; q.fillRect(6, h - 7, (w - 12) * clamp((B0 - T) / (B0 - A), 0, 1), 4); }
    if (T > B0 && !ready) { ready = true; all.forEach(b => { b.disabled = false; }); }
  }), step); row(X, go);
}
// ---------- 対戦：数字当て ----------
function num(X) {
  const a = X.a; let v = null; X.head(X.B, '対戦！ 数字当て', `かくれている数は、${a.lo}〜${a.hi} のどれか。\n当てたら勝ち！ はずすと、次の人のヒントに。`); const box = X.el('div', 'nums30'), go = X.btn('main', '数字を えらんでね', () => { go.disabled = true; X.pick(v); }); go.disabled = true;
  for (let i = 1; i <= 30; i++) { const b = X.btn('', String(i), () => { v = i; for (const c of box.children) c.classList.toggle('on', c === b); go.disabled = false; go.textContent = `「${i}」に決めた！`; }); b.disabled = i < a.lo || i > a.hi; box.append(b); } X.B.append(box); row(X, go);
}
// ---------- 対戦：かぶっちゃダメ ----------
function dup(X) {
  let v = null; X.head(X.B, '対戦！ かぶっちゃダメ', (X.a.n ? 'みんな かぶったので、もう1回！\n' : '') + 'みんな同時に、1〜12をえらびます。\nほかの人とかぶらない\nいちばん大きい数の人が勝ち！'); const box = X.el('div', 'nums12'), go = X.btn('main', '数字を えらんでね', () => { go.disabled = true; X.pick(v); }); go.disabled = true;
  for (let i = 1; i <= TETSU.DUP; i++) { const b = X.btn('', String(i), () => { v = i; for (const c of box.children) c.classList.toggle('on', c === b); go.disabled = false; go.textContent = `「${i}」に決めた！`; }); b.style.setProperty('--c', D().RAINBOW[(i - 1) % 6]); box.append(b); } X.B.append(box); row(X, go);
}
// ---------- 対戦：影っこりんごを引くな ----------
function bomb(X) {
  const a = X.a, m = a.m, nc = m === 12 && low() ? 6 : m === 6 ? 3 : m === 9 && !low() ? 3 : m === 9 ? 9 : 4, z = low() ? 50 : m === 12 ? 70 : 84; let v = null;
  X.head(X.B, '対戦！ 影っこりんごを引くな', `1こだけ、影っこが まざっています。\n引いた人の負け！ のこり ${m - a.open.length}こ`); const box = X.el('div', 'bombs'), go = X.btn('main', 'りんごを えらんでね', () => { go.disabled = true; X.pick(v); }); go.disabled = true; box.style.gridTemplateColumns = `repeat(${nc},auto)`;
  for (let i = 1; i <= m; i++) { const gone = a.open.includes(i), b = X.btn('', '', () => { v = i; for (const c of box.children) c.classList.toggle('on', c === b); go.disabled = false; go.textContent = 'この りんごを取る！'; X.snd.pick(); }); b.disabled = gone; b.setAttribute('aria-label', gone ? `${i}ばん（取ったあと）` : `${i}ばんの りんご`); b.append(X.anim(z, z * 0.86, (q, t) => { q.save(); q.translate(z / 2, z * 0.5 + (v === i ? -Math.abs(Math.sin(t * 7)) * 5 : 0)); q.scale(z / 62, z / 62); if (gone) { q.fillStyle = 'rgba(255,255,255,.35)'; D().txt(q, 'セーフ', 0, 0, 15, 'rgba(255,255,255,.55)'); } else { q.rotate(v === i ? Math.sin(t * 16) * 0.12 : 0); D().MARKS.apple(q, v === i ? t : i); } q.restore(); })); box.append(b); }
  X.B.append(box); row(X, go);
}
// ---------- 対戦：早押しご当地クイズ ----------  時計は「問題が見えた時」から、それぞれの端末で計る（通信の速さで不利にならない）
function fast(X) {
  const a = X.a, Q = TETSU.QUIZ[a.q], right = a.opts.indexOf(Q.st), WAIT = 2100, LIM = 1500; let t0 = X.now() + WAIT, open = false, over = false, tick = 3;
  X.head(X.B, '対戦！ 早押しご当地クイズ', (a.n ? `だれも当たらなかったので、${a.n + 1}問目！\n` : '') + 'いちばん早く、正しく答えた人の勝ち！\nこれで有名なのは、どの駅？'); const text = X.el('p', 'c quizq', 'よーい…'), msg = X.el('p', 'c pot', 'まちがえると、もう答えられません'), r = X.el('div', 'row quizb');
  const cs = () => clamp(Math.round((X.now() - t0) / 10), 10, LIM), send = k => { if (!open || over) return; over = true; const c = cs(); bs.forEach((b, i) => { b.disabled = true; if (i === right) b.classList.add('gold'); }); msg.textContent = k === right ? `せいかい！ ${(c / 100).toFixed(2)}秒` : k === 3 ? '時間切れ…' : 'ざんねん！ はずれ…'; (k === right ? X.snd.good : X.snd.bad)(); setTimeout(() => X.pick(c * 4 + k), 1100); };
  const bs = a.opts.map((st, i) => { const b = X.btn('main', '？', () => send(i)); b.disabled = true; r.append(b); return b; });
  X.B.append(text, X.anim(280, 14, q => {
    const T = X.now() - t0; q.fillStyle = 'rgba(255,255,255,.18)'; D().rr(q, 0, 3, 280, 8, 4); q.fill(); if (over) return;
    if (!open) { const k = Math.ceil(-T / 700); if (k !== tick && k > 0) { tick = k; X.snd.pad(0); } text.textContent = k > 0 ? `よーい… ${k}` : text.textContent; if (T >= 0) { open = true; t0 = X.now(); text.textContent = Q.text; bs.forEach((b, i) => { b.disabled = false; b.textContent = TMAP.nodes[a.opts[i]].name; }); X.snd.pick(); msg.textContent = 'はやく！'; } return; }
    const u = clamp(1 - T / 10 / LIM, 0, 1); q.fillStyle = u > 0.4 ? '#8fe06a' : u > 0.2 ? '#ffe27a' : '#ff6b81'; if (u > 0.03) { D().rr(q, 0, 3, 280 * u, 8, 4); q.fill(); } if (u <= 0) send(3);
  }), r, msg);
}
// ---------- 対戦：ぴったり停車 ----------  速さとブレーキの効きは、みんな同じ（a.look から決まる）
function train(X) {
  const a = X.a, w = 300, h = 126, V = 85 + 45 * (a.look % 97) / 96, G = 70 + 60 * (a.look % 89) / 88, line = 222, x0 = -30, t0 = X.now() + 2100; let br = null, done = false, tick = 3;
  X.head(X.B, '対戦！ ぴったり停車', `ブレーキは1回だけ。すべるので、少し手前で！\nいまの速さ ${Math.round(V)}キロ・ブレーキは「${G > 108 ? 'よく効く' : G < 88 ? 'すべりやすい' : 'ふつう'}」`); const msg = X.el('p', 'c pot', 'よーい…'), go = X.btn('main', 'ブレーキ！', () => brake()); go.disabled = true;
  const pos = t => { const T = Math.max(0, (t - t0) / 1000); if (br == null) return x0 + V * T; const B = (br - t0) / 1000, U = Math.min(T - B, V / G); return x0 + V * B + V * U - G * U * U / 2; }, still = t => br != null && (t - br) / 1000 >= V / G;
  function brake() { if (br != null || done || X.now() < t0) return; br = X.now(); go.disabled = true; msg.textContent = 'キキーッ！'; X.snd.brake(); }
  const end = x => { done = true; go.disabled = true; const e = clamp(Math.round((x - line) * 2), -1000, 1000), n = Math.abs(e) / 10; msg.textContent = e === 1000 ? 'とおりすぎちゃった…' : n <= 0.5 ? `ぴったり！！ ずれは ${n.toFixed(1)}m` : e < 0 ? `${n.toFixed(1)}m 手前で とまった` : `${n.toFixed(1)}m 行きすぎた`; (n <= 0.5 ? X.snd.win : n <= 3 ? X.snd.good : X.snd.bad)(); setTimeout(() => X.pick(1000 + e), 1300); };
  X.B.append(X.anim(w, h, (q, t) => {
    const n = X.now(), x = pos(n), k = Math.ceil((t0 - n) / 700); if (k > 0) { if (k !== tick) { tick = k; X.snd.pad(0); } msg.textContent = `よーい… ${k}`; } else if (go.disabled && br == null && !done) { go.disabled = false; msg.textContent = 'しゅっぱつ！'; }
    if (!done && still(n)) end(x); else if (!done && br == null && x > w + 70) end(1e4);
    const s = q.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#141a52'); s.addColorStop(1, '#2b3a8c'); q.fillStyle = s; D().rr(q, 0, 0, w, h, 14); q.fill(); q.save(); D().rr(q, 0, 0, w, h, 14); q.clip(); q.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 14; i++) q.fillRect((i * 67) % w, 8 + (i * 29) % 30, 1.6, 1.6);
    q.fillStyle = '#cfd6ff'; q.fillRect(line - 118, 62, 122, 34); q.fillStyle = '#8f9be0'; q.fillRect(line - 118, 62, 122, 4); for (const [m, c] of [[50, '#8fd3ff'], [100, '#8fd3ff']]) { q.fillStyle = c; q.fillRect(line - m - 1, 50, 2, 46); D().txt(q, `${m / 5}m`, line - m, 43, 11, '#cfe6ff'); } q.fillStyle = '#ffe27a'; q.fillRect(line - 2, 36, 4, 62); D().star(q, line, 28 - Math.abs(Math.sin(t * 4)) * 4, 10, 0);
    q.strokeStyle = '#3b2d22'; q.lineWidth = 6; q.beginPath(); q.moveTo(0, 103); q.lineTo(w, 103); q.stroke(); q.setLineDash([5, 6]); q.strokeStyle = '#f4e8c8'; q.lineWidth = 2.4; q.stroke(); q.setLineDash([]); D().train(q, x - 46, 88, 0.85, still(n) || n < t0 ? 0 : t); if (br != null && !still(n)) { q.fillStyle = '#ffd23e'; for (let i = 0; i < 6; i++) q.fillRect(x - 70 + i * 11 - Math.random() * 10, 100 - Math.random() * 8, 2.4, 2.4); } q.restore();
  }), msg); row(X, go);
}
// ---------- 対戦の結果の絵：対戦した人と、えらんだ数 ----------
const tag = (o, v, win) => v == null ? '−' : o.k === 'bomb' ? (win ? 'セーフ' : '影っこ') : o.k === 'fast' ? (v % 4 === 3 ? '時間切れ' : v % 4 === o.x ? (Math.floor(v / 4) / 100).toFixed(2) + '秒' : 'はずれ') : o.k === 'train' ? (v === 2000 ? '通過' : (Math.abs(v - 1000) / 10).toFixed(1) + 'm') : String(v);
function result(q, w, h, o, chars, t, u) {
  o.who.forEach((i, at) => { const c = chars[i], x = w / 2 + (at - (o.who.length - 1) / 2) * w / 4, win = o.win.includes(i), v = tag(o, o.picks[i], win), lose = o.k === 'bomb' && !win && u > 1.5, word = /[^0-9−]/.test(v), bw = word ? 32 : 22, z = clamp(u * 3 - at * 0.35, 0, 1); if (win && u > 1.5) D().glow(q, '#ffe27a', x, h - 40, 50, 0.7); HAI.who(q, c, x, h - 4, 0.46, win && u > 1.5 ? 'cheer' : lose ? 'cry' : 'idle', u, t + i, win && u > 1.5 ? 'joy' : lose ? 'cry' : 'n'); if (lose) D().tanuki(q, x + 24, h - 12, 0.26, t, false); if (z > 0) { q.save(); q.translate(x, 21); q.scale(z, z); q.fillStyle = win && u > 1.5 ? '#ffd23e' : '#fff'; q.strokeStyle = win && u > 1.5 ? '#e8344f' : '#8f9be0'; q.lineWidth = 3; D().rr(q, -bw, -17, bw * 2, 33, 10); q.fill(); q.stroke(); q.beginPath(); q.moveTo(-5, 16); q.lineTo(0, 23); q.lineTo(5, 16); q.fill(); D().txt(q, v, 0, 1, v === '時間切れ' ? 13 : v.length > 4 ? 14 : word ? 16 : 22, '#24307a'); q.restore(); } if (win && u > 1.5) { q.fillStyle = '#ffe27a'; D().star(q, x + 27, 12 + Math.sin(t * 5) * 2, 9, t); } });
}
const RUN = { slot, memo, near, num, dup, bomb, fast, train };
return { run: (k, X) => RUN[k](X), has: k => !!RUN[k], result };
})();
