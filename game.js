// あおりんご てつたびナイト — 画面と操作
// 地図と駅＝map.js、遊びの進行＝engine.js、部屋と通信＝room.js、絵＝draw.js、文＝words.js
(() => {
'use strict';
const VER = 39, API_WEB = 'https://script.google.com/macros/s/AKfycbwVVbbiinyzIrqG1TEEEKCDyHCQziqSGj6SBW2NmRuezTXhe-CyUSqqKi8DMUPZeDN7/exec';                        // API_WEB＝公開した時の中継係の宛先（空の間は、公開ページでは「ひとりで遊ぶ」だけ）
const RULE = 18, SELL = 20, UP = 39, sameRule = v => v >= RULE && v <= VER;   // RULE＝旅の決まりが今と同じ、いちばん古い版。版18で駅とマスが増え、乗船スタンプも足したので、それより前の版の「つづき」と部屋は開けない（決まりを変える直しをしたら、RULE をその版の番号にする。変えない直しの時は、そのまま）。SELL＝カードを売れるようになった版（売る操作を足しただけで、前の旅の流し直しは変わらないので、RULE はそのまま）。UP＝ひとり旅のつづきを開いた時に、旅の決まりをこの版まで上げる（版21で「どこでも改札」をなくした。版23で、新幹線も出た目ちょうどの駅にだけ止まれるようにした。版25で、目的地を日本全国まんべんなく選ぶようにした。版27で、「おまかせ」からもどる合図がすぐ効くようにした。版29で、空港とカード売り場を、駅とは別のマスにした（飛行機は空港のマスから空港のマスへ。カードの買い物は売り場のマスで）。みんなで遊ぶ部屋は、作った版の決まりのまま）
const DEV = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), API = DEV ? 'api' : API_WEB;
const E = TETSU, M = TMAP, DR = TDRAW, CAST = HAI.CAST, TAU = Math.PI * 2, $ = id => document.getElementById(id), fmt = E.fmt;
const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, f) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { snd.tap(); f(b); }); return b; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, now = () => performance.now();
const money = v => fmt(v).replace(/円$/, ''), MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3], stars = lv => lv ? ' ' + '★'.repeat(lv) : '';

// ---------- 端末に残すもの ----------
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 保存できなくても遊べる */ } };
const newId = () => { const a = new Uint32Array(2); crypto.getRandomValues(a); return a[0].toString(36) + a[1].toString(36); };
const NARABI = [0, 1, 3, 4, 2, 5, 6];   // キャラ選びで並べる順（番号そのものは保存と通信に使うので変えない）
const P = Object.assign({ id: newId(), name: '', char: 0, bgm: true, se: true, speed: 0, full: true, years: 1, level: 1, back: 1, sea: 1 }, load('aosu_me', {}));
if (DEV) { const q = new URLSearchParams(location.search); if (q.get('id')) { P.id = q.get('id'); P.name = q.get('id'); P.char = +(q.get('char') || 0); P.test = true; P.full = false; } }   // 手元の確認：1台で何人分もまねる
if (!P.name) { try { P.name = (localStorage.getItem('aoringo_name_v1') || '').trim().slice(0, 8); } catch (e) { /* なし */ } }
const save = () => { if (!P.test) store('aosu_me', P); }; save();
// ひとり旅の保存場所（3か所）。旅は、始めた時に決めた場所へ、1手ごとに自動で保存する。slot＝いまの旅の保存場所（1〜3）
const SOLO = P.test ? 'aosu_solo_' + P.id : 'aosu_solo', SLOTS = [1, 2, 3], soloKey = n => SOLO + '_' + n, soloGet = n => { const q = load(soloKey(n), null); return q && Array.isArray(q.log) ? q : null; }, soloLive = n => { const q = soloGet(n); return q && sameRule(q.v) ? q : null; };
let slot = 0;
{ const old = load(SOLO, null), n = SLOTS.find(k => !soloGet(k)); if (old && Array.isArray(old.log) && n) { store(soloKey(n), old); store(SOLO, null); } }   // 保存が1か所だけだった版の旅は、空いている場所へ引っこす

// ---------- 音 ----------
let ac = null;
function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); AOBGM.start(ac); AOBGM.on(P.bgm); } catch (e) { return; } } if (ac.state === 'suspended') ac.resume(); }
addEventListener('pointerdown', audio, true);
let mixer = null; function bus() { if (!mixer) { mixer = ac.createDynamicsCompressor(); mixer.threshold.value = -14; mixer.ratio.value = 6; mixer.connect(ac.destination); } return mixer; }
function tone(f, d, v, delay = 0, type = 'sine', to = f) { if (!ac || !P.se || document.hidden) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(bus()); o.start(t); o.stop(t + d + 0.03); }
const hz = n => 440 * Math.pow(2, (n - 69) / 12), seq = (l, d, v, type, delay = 0, len = 0.3) => l.forEach((n, i) => tone(hz(n), len, v, delay + i * d, type || 'triangle'));
let grain = null;
function hiss(d, v, delay = 0, f = 3000, to = f, type = 'highpass') {   // 「シュッ」「ジャーン」などの雑音の音
  if (!ac || !P.se || document.hidden) return;
  if (!grain) { grain = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = grain.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + delay, x = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); x.buffer = grain; x.loop = true; q.type = type; q.frequency.setValueAtTime(f, t); if (to !== f) q.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); x.connect(q); q.connect(g); g.connect(bus()); x.start(t); x.stop(t + d + 0.02);
}
// 汽笛のひと吹き：3つの音を重ね、出だしで音の高さが少しずり上がり、息の音がまじる（v＝大きさ、d＝長さ）
function toot(d, v, delay = 0) {
  if (!ac || !P.se || document.hidden) return; const t = ac.currentTime + delay, g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.03); g.gain.setValueAtTime(v, t + Math.max(0.04, d - 0.1)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); lp.connect(g); g.connect(bus());
  for (const [n, k, type] of [[74, 1, 'triangle'], [77, 0.8, 'triangle'], [81, 0.55, 'triangle'], [74, 0.16, 'square']]) { const o = ac.createOscillator(), a = ac.createGain(), f = hz(n); o.type = type; o.frequency.setValueAtTime(f * 0.95, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07); a.gain.value = k; o.connect(a); a.connect(lp); o.start(t); o.stop(t + d + 0.03); }
  hiss(d, v * 0.35, delay, 5200, 3200, 'bandpass');
}
const horn = (n, d, v, delay = 0) => { tone(hz(n), d, v, delay, 'sawtooth'); tone(hz(n) * 1.006, d, v * 0.7, delay, 'square'); tone(hz(n - 12), d, v * 0.8, delay, 'triangle'); };
const drum = (v, delay = 0) => { tone(150, 0.18, v, delay, 'sine', 45); hiss(0.09, v * 0.5, delay, 1500); };
const roll = (len, v, delay = 0) => { for (let t = 0; t < len; t += 0.045) hiss(0.04, v * (0.35 + 0.65 * t / len), delay + t, 2200); };
const cymbal = (v, delay = 0, d = 0.9) => hiss(d, v, delay, 6000);
const chime = (l, d, v, delay = 0) => l.forEach((n, i) => { tone(hz(n), 0.55, v, delay + i * d, 'sine'); tone(hz(n) * 2.76, 0.25, v * 0.25, delay + i * d, 'sine'); });   // すんだ鐘の音
let ducking = 0;
function fanfare(sec, f) { if (P.se) { AOBGM.duck(0.18); clearTimeout(ducking); ducking = setTimeout(() => AOBGM.duck(1), sec * 1000); } f(); }   // 大きな音の間は曲を小さくする
const coins = (n, v, delay = 0) => { for (let i = 0; i < n; i++) { const t = delay + i * 0.055 + (i % 3) * 0.008; tone(hz(95 + (i * 5) % 9), 0.09, v, t, 'square'); tone(hz(100 + (i * 7) % 8), 0.14, v * 0.8, t + 0.012, 'sine'); } };
const snd = {
  tap: () => { tone(1500, 0.04, 0.06, 0, 'triangle', 900); hiss(0.02, 0.03, 0, 5000); },
  dice: () => { let t = 0; for (let i = 0; i < 12; i++) { hiss(0.035, 0.11, t, 1800 + (i * 977) % 2600, 900, 'bandpass'); tone(320 + (i * 137) % 420, 0.04, 0.05, t, 'square', 180); t += 0.085 - i * 0.003; } },
  stop: () => { drum(0.2); seq([76, 83, 88], 0.05, 0.12, 'triangle', 0.02); cymbal(0.04, 0.02, 0.35); },
  step: i => { tone(hz(67 + [0, 2, 4, 5, 7, 9, 11, 12][i % 8]), 0.09, 0.09, 0, 'triangle'); hiss(0.03, 0.05, 0, 900, 900, 'bandpass'); },
  whistle: () => fanfare(2.4, () => { for (const [at, len] of [[0, 0.35], [0.48, 1.0]]) for (const n of [74, 77, 81]) { tone(hz(n), len, 0.05, at, 'square', hz(n + 0.4)); tone(hz(n), len, 0.04, at, 'sawtooth'); } hiss(1.6, 0.06, 0, 3000, 1200); for (let i = 0; i < 10; i++) hiss(0.09, 0.09 - i * 0.004, 1.3 + i * (0.19 - i * 0.008), 700, 500, 'bandpass'); }),
  plus: () => { coins(6, 0.05); seq([72, 76, 79, 84], 0.06, 0.1, 'triangle'); },
  bigplus: () => fanfare(1.8, () => { coins(18, 0.05, 0.25); for (const [n, at, len] of [[72, 0, 0.14], [72, 0.15, 0.14], [72, 0.3, 0.14], [79, 0.45, 0.6]]) horn(n, len, 0.07, at); cymbal(0.07, 0.45); drum(0.2, 0.45); }),
  minus: () => { [63, 62, 61].forEach((n, i) => tone(hz(n), 0.2, 0.08, i * 0.2, 'sawtooth', hz(n - 0.6))); tone(hz(60), 0.7, 0.09, 0.6, 'sawtooth', hz(54)); drum(0.14, 0.6); },
  card: () => { [72, 74, 76, 79, 81, 84, 86, 88, 91].forEach((n, i) => tone(hz(n), 0.35, 0.06, i * 0.032, 'sine')); hiss(0.45, 0.04, 0.2, 7000, 9000); },
  buy: () => { hiss(0.07, 0.14, 0, 2500, 2500, 'bandpass'); tone(hz(96), 0.35, 0.08, 0.07, 'sine'); tone(hz(100), 0.45, 0.08, 0.13, 'sine'); coins(3, 0.035, 0.18); drum(0.14); },
  // 独占・買い占めのお祝い：「パン・パ・カ・パーン！」のあと、もうひと声（笠井さんの希望。自作のふし）
  mono: () => fanfare(3.4, () => { const ch = (l, at, len, v) => l.forEach((n, k) => horn(n, len, v * (k ? 0.75 : 1), at)); roll(0.3, 0.07);
    for (const [at, len] of [[0.3, 0.1], [0.44, 0.08], [0.56, 0.08]]) { ch([67, 72, 76], at, len, 0.032); drum(0.12, at); }
    ch([72, 76, 79, 84], 0.7, 1.2, 0.03); drum(0.16, 0.7); cymbal(0.1, 0.7, 1.5); chime([96, 100, 103, 108], 0.09, 0.05, 0.95);
    roll(0.4, 0.05, 1.5); for (const [n, at] of [[79, 1.95], [84, 2.08], [88, 2.21]]) { horn(n, 0.11, 0.045, at); drum(0.1, at); } ch([84, 88, 91], 2.34, 0.85, 0.032); drum(0.14, 2.34); cymbal(0.09, 2.34, 1.1); coins(10, 0.035, 2.4); }),
  dest: () => fanfare(2.2, () => { roll(0.8, 0.09); for (const n of [72, 76, 79]) { horn(n, 0.16, 0.04, 0.85); horn(n + 5, 0.9, 0.04, 1.05); } drum(0.25, 0.85); drum(0.25, 1.05); cymbal(0.09, 1.05, 1.0); }),
  tanuki: () => fanfare(3.2, () => { AOBGM.duck(0); tone(55, 2.2, 0.22, 0, 'sawtooth', 41); tone(82, 2.2, 0.14, 0, 'square', 61); hiss(1.8, 0.11, 0, 90, 700, 'lowpass'); for (const t of [0.15, 0.55, 0.95]) drum(0.3, t); for (const [n, at, len] of [[57, 1.2, 0.22], [56, 1.45, 0.22], [52, 1.7, 1.1]]) { horn(n, len, 0.09, at); horn(n + 6, len, 0.04, at); } cymbal(0.1, 1.7, 1.3); drum(0.3, 1.7); }),
  // ここから、巨大化の音：心ぞうの音・足ぶみ・ほえる声・太鼓・行列・風・のみこみ・手まわしオルガン・地ひびき・しぼむ音
  beat: () => fanfare(1.6, () => { for (const t of [0, 0.75]) { tone(120, 0.2, 0.3, t, 'triangle', 48); tone(62, 0.24, 0.3, t, 'sine', 38); tone(100, 0.24, 0.22, t + 0.2, 'triangle', 42); } }),
  stomp: i => { const v = 0.24 + (i || 0) * 0.06; tone(95, 0.6, v, 0, 'sine', 27); tone(60, 0.5, v * 0.5, 0, 'triangle', 25); hiss(0.5, v * 0.5, 0, 700, 110, 'lowpass'); hiss(0.2, v * 0.8, 0, 1500, 350, 'bandpass'); tone(520, 0.24, v * 1.1, 0, 'triangle', 110); tone(240, 0.4, v * 0.6, 0, 'square', 70); },
  roar: () => fanfare(2.6, () => { for (const [f, v] of [[74, 0.2], [79, 0.16], [111, 0.09]]) { tone(f, 0.5, v, 0, 'sawtooth', f * 1.6); tone(f * 1.6, 1.5, v, 0.4, 'sawtooth', f * 0.55); } hiss(1.9, 0.2, 0, 300, 1300, 'lowpass'); for (const n of [40, 46, 52, 55]) horn(n + 12, 1.5, 0.05, 0.35); cymbal(0.12, 0.35, 1.6); drum(0.34, 0.35); }),
  bigdrum: i => { tone(i % 2 ? 120 : 98, 0.42, 0.36, 0, 'sine', 40); tone(i % 2 ? 560 : 470, 0.24, 0.5, 0, 'triangle', 130); hiss(0.12, 0.45, 0, 1300, 400, 'bandpass'); coins(5, 0.045, 0.06); },
  festival: () => fanfare(3.4, () => { [76, 77, 80, 77, 76, 72, 71, 72, 76, 80, 83, 80].forEach((n, i) => { tone(hz(n), 0.2, 0.06, 0.1 + i * 0.25, 'triangle'); if (i % 3 !== 2) drum(0.1, 0.1 + i * 0.25); }); }),
  wind: () => { hiss(2.6, 0.3, 0, 300, 1900, 'bandpass'); tone(140, 2.4, 0.05, 0, 'sine', 420); },
  gulp: i => { tone(420 + (i || 0) * 30, 0.14, 0.24, 0, 'triangle', 120); tone(190, 0.1, 0.18, 0.09, 'triangle', 210); },
  burp: () => { tone(92, 0.55, 0.16, 0, 'sawtooth', 58); tone(97, 0.5, 0.1, 0.03, 'square', 61); drum(0.24); },
  organ: () => fanfare(3.6, () => { [76, 80, 83, 80, 77, 81, 84, 81, 76, 80, 83, 88, 87, 83, 80, 76].forEach((n, i) => { tone(hz(n), 0.24, 0.045, i * 0.21, 'square'); tone(hz(n) * 1.008, 0.24, 0.045, i * 0.21, 'triangle'); if (i % 4 === 0) tone(hz(n - 24), 0.3, 0.1, i * 0.21, 'triangle'); }); }),
  leap: () => { tone(160, 0.9, 0.24, 0, 'triangle', 1100); hiss(1.0, 0.28, 0, 400, 3600, 'bandpass'); },
  quake: () => fanfare(2.6, () => { tone(80, 1.0, 0.36, 0, 'sine', 24); tone(300, 0.4, 0.2, 0, 'triangle', 70); tone(150, 1.5, 0.1, 0.05, 'sawtooth', 62); hiss(2.0, 0.3, 0, 900, 160, 'lowpass'); for (let i = 0; i < 14; i++) hiss(0.08, 0.1 - i * 0.005, 0.15 + i * 0.12, 700 + (i * 331) % 900, 400, 'bandpass'); }),
  deflate: () => fanfare(2.6, () => { tone(620, 1.7, 0.06, 0.6, 'square', 120); tone(636, 1.7, 0.05, 0.6, 'sawtooth', 118); hiss(1.8, 0.12, 0.6, 5200, 1100, 'bandpass'); }),
  boing: () => { tone(260, 0.16, 0.16, 0, 'triangle', 620); tone(620, 0.2, 0.12, 0.15, 'triangle', 380); tone(420, 0.16, 0.08, 0.34, 'triangle', 560); },
  minipop: () => fanfare(0.9, () => { tone(240, 0.16, 0.7, 0, 'triangle', 1300); tone(300, 0.12, 0.4, 0, 'square', 900); hiss(0.4, 0.6, 0, 2600, 700, 'bandpass'); drum(0.4); tone(1400, 0.6, 0.14, 0.1, 'triangle', 300); chime([91, 96, 100], 0.06, 0.05, 0.25); }),
  toy: () => { seq([88, 91, 88, 93], 0.09, 0.08, 'sine'); tone(980, 0.08, 0.06, 0.4, 'triangle', 1400); tone(1100, 0.1, 0.06, 0.52, 'triangle', 1500); },   // ちび大王の足音とおもちゃの笛
  thunder: i => { hiss(0.12, 0.5, 0, 7000, 2500); hiss(1.5, 0.34, 0.05, 1400, 90, 'lowpass'); tone(88, 1.2, 0.26, 0.05, 'triangle', 30); tone(140 + i * 9, 0.3, 0.12, 0, 'sawtooth', 50); },
  rain: () => { hiss(3.6, 0.13, 0, 5200, 3800, 'bandpass'); hiss(3.6, 0.1, 0, 900, 700, 'lowpass'); },
  heat: () => { for (let k = 0; k < 3; k++) for (let j = 0; j < 9; j++) hiss(0.05, 0.06, k * 1.15 + j * 0.09, 5200, 4600, 'bandpass'); tone(196, 3, 0.03, 0, 'sine', 208); },
  alarm: () => chime([84, 79, 84, 79], 0.22, 0.08),
  pad: i => { tone(hz([72, 76, 79, 84][i]), 0.34, 0.13, 0, 'triangle'); tone(hz([84, 88, 91, 96][i]), 0.2, 0.04, 0, 'sine'); },
  pick: () => { tone(hz(88), 0.09, 0.09, 0, 'triangle'); tone(hz(93), 0.12, 0.07, 0.05, 'triangle'); },
  reach: () => { roll(0.7, 0.07); seq([79, 84, 79, 84, 88], 0.1, 0.09, 'square', 0, 0.1); },
  versus: () => fanfare(1.9, () => { for (const [n, at, len] of [[67, 0, 0.12], [67, 0.15, 0.12], [72, 0.3, 0.12], [79, 0.45, 0.7]]) { horn(n, len, 0.055, at); drum(0.18, at); } cymbal(0.08, 0.45, 1); }),
  wah: () => { for (let i = 0; i < 4; i++) { tone(620, 0.16, 0.09, i * 0.3, 'triangle', 880); tone(880, 0.16, 0.09, i * 0.3 + 0.14, 'triangle', 540); } },
  win: () => fanfare(2.8, () => { roll(0.45, 0.07); for (const [n, at, len] of [[67, 0.45, 0.13], [72, 0.6, 0.13], [76, 0.75, 0.13], [79, 0.9, 0.3], [77, 1.26, 0.15], [79, 1.43, 0.15], [81, 1.6, 0.3], [79, 1.96, 0.14], [84, 2.14, 1.0]]) { horn(n, len, 0.055, at); horn(n + 4, len, 0.035, at); horn(n + 7, len, 0.035, at); drum(0.13, at); } cymbal(0.09, 2.14, 1.3); }),
  news: () => fanfare(1.6, () => chime([76, 80, 83, 88], 0.2, 0.09)),
  fly: () => { tone(220, 1.1, 0.07, 0, 'sine', 1800); tone(226, 1.1, 0.04, 0.03, 'triangle', 1850); hiss(1.2, 0.09, 0, 400, 6000, 'bandpass'); seq([88, 91, 96], 0.07, 0.05, 'sine', 1.0); },
  turn: () => { toot(0.13, 0.038); toot(0.5, 0.038, 0.2); },   // 自分の番が来た合図：軽い汽笛「ポッ・ポー」（笠井さんの希望）
  settle: () => fanfare(3, () => { for (const [n, at, len] of [[72, 0, 0.18], [76, 0.2, 0.18], [79, 0.4, 0.18], [84, 0.6, 0.5], [81, 1.15, 0.2], [84, 1.4, 1.0]]) { horn(n, len, 0.06, at); drum(0.12, at); } cymbal(0.08, 1.4, 1.2); coins(24, 0.04, 1.5); }),
  finale: () => fanfare(5, () => { roll(1.0, 0.09); for (const [n, at, len] of [[67, 1.0, 0.2], [72, 1.22, 0.2], [76, 1.44, 0.2], [79, 1.66, 0.6], [76, 2.34, 0.2], [79, 2.56, 0.6], [84, 3.24, 1.6]]) { horn(n, len, 0.065, at); horn(n - 5, len, 0.035, at); drum(0.15, at); } cymbal(0.1, 1.66); cymbal(0.11, 3.24, 1.8); coins(30, 0.035, 3.4); }),
  up: () => { tone(600, 0.7, 0.025, 0, 'sine', 2100); hiss(0.6, 0.02, 0, 2000, 6000, 'bandpass'); },
  bang: (r, k) => { tone(135, 0.6, clamp(r * 0.6, 0.09, 0.26), 0, 'triangle', 36); hiss(0.7, clamp(r * 0.3, 0.04, 0.12), 0, 900, 200, 'lowpass'); for (let i = 0; i < 8; i++) hiss(0.03, 0.03, 0.15 + i * 0.07 + (i % 3) * 0.02, 5000); },
  // ここから、新しい場面の音
  stamp: () => { drum(0.3); tone(hz(84), 0.16, 0.13, 0.03, 'triangle'); tone(hz(91), 0.3, 0.1, 0.1, 'sine'); },
  fairy: () => { chime([84, 88, 91, 96, 100, 103], 0.07, 0.07); hiss(0.7, 0.04, 0.1, 8000, 11000); },
  splash: () => { hiss(0.34, 0.05, 0, 1900, 500, 'lowpass'); hiss(0.1, 0.035, 0.03, 5200); },
  magic: () => { for (let i = 0; i < 14; i++) tone(hz(72 + i * 2 + (i % 3)), 0.3, 0.06, i * 0.045, 'sine'); hiss(0.8, 0.05, 0, 5000, 10000); chime([96], 0, 0.08, 0.65); },
  shin: () => fanfare(1.7, () => { hiss(1.6, 0.22, 0, 500, 5200, 'bandpass'); tone(180, 1.5, 0.1, 0, 'sawtooth', 640); for (const n of [81, 85]) tone(hz(n), 0.45, 0.08, 0, 'square'); }),
  // ロケット花火：導火線のパチパチ → ヒュ〜ンと飛び出す → ドーンとはじける
  fuse: () => { for (let i = 0; i < 15; i++) hiss(0.05, 0.05 + (i % 3) * 0.025, i * 0.08, 5000 + (i % 4) * 900); tone(1500, 1.2, 0.012, 0, 'sine', 2600); },
  launch: () => fanfare(2.6, () => { tone(90, 0.5, 0.16, 0, 'sawtooth', 40); hiss(0.35, 0.3, 0, 900, 300, 'bandpass'); tone(420, 1.5, 0.09, 0.05, 'sine', 3200); tone(428, 1.5, 0.05, 0.07, 'triangle', 3300); hiss(2.4, 0.16, 0, 500, 5200, 'bandpass'); tone(3200, 1.0, 0.05, 1.55, 'sine', 900); }),
  bang: () => fanfare(1.5, () => { tone(140, 0.6, 0.2, 0, 'sine', 36); hiss(0.5, 0.14, 0, 1800, 300, 'bandpass'); for (let i = 0; i < 16; i++) hiss(0.04, 0.035, 0.18 + i * 0.05 + (i % 3) * 0.012, 5000 + (i % 5) * 700); chime([84, 88, 91, 96], 0.07, 0.06, 0.12); tone(300, 0.18, 0.1, 0.75, 'sine', 90); }),
  jet: () => fanfare(2, () => { hiss(2.0, 0.24, 0, 300, 7000, 'bandpass'); tone(110, 1.9, 0.12, 0, 'sawtooth', 880); chime([79, 84, 88], 0.12, 0.08, 1.4); }),
  ship: () => fanfare(1.8, () => { for (const [at, d] of [[0, 0.9], [1.0, 0.45]]) { tone(hz(45), d, 0.13, at, 'sawtooth'); tone(hz(52), d, 0.07, at, 'square'); tone(hz(33), d, 0.1, at, 'triangle'); } hiss(1.4, 0.03, 0, 600, 600, 'lowpass'); }),
  good: () => seq([79, 84, 88], 0.08, 0.09, 'triangle'),
  bad: () => { tone(hz(58), 0.22, 0.08, 0, 'sawtooth', hz(52)); tone(hz(52), 0.4, 0.08, 0.2, 'sawtooth', hz(46)); },
  quest: () => { seq([76, 79, 82, 87], 0.09, 0.07, 'sine'); chime([94], 0, 0.04, 0.4); },
  lvup: () => { seq([72, 76, 79, 84, 88], 0.06, 0.1, 'square', 0, 0.16); cymbal(0.04, 0.3, 0.4); hiss(0.1, 0.1, 0, 1200, 1200, 'bandpass'); },
  chest: () => { hiss(0.25, 0.08, 0, 400, 1200, 'bandpass'); drum(0.16, 0.22); chime([84, 91], 0.1, 0.07, 0.3); },
  sleep: () => seq([76, 72, 69, 64], 0.2, 0.06, 'sine', 0, 0.5),
  cheer: () => fanfare(1.8, () => { for (let i = 0; i < 9; i++) hiss(0.25, 0.05, i * 0.12, 1500 + (i * 331) % 1600, 2600, 'bandpass'); for (const [n, at] of [[72, 0], [76, 0.15], [79, 0.3], [84, 0.45]]) horn(n, 0.3, 0.05, at); cymbal(0.06, 0.45); }),
  trap: () => { tone(70, 0.6, 0.2, 0, 'sawtooth', 40); for (const n of [61, 67]) tone(hz(n), 0.7, 0.06, 0.05, 'square'); hiss(0.5, 0.08, 0, 200, 900, 'lowpass'); },
  train: f => fanfare(2.3 / f, () => { for (const n of [74, 77, 81]) { tone(hz(n), 0.7, 0.05, 0, 'square', hz(n + 0.4)); tone(hz(n), 0.7, 0.04, 0, 'sawtooth'); } hiss(0.8, 0.05, 0, 3000, 1200); let t = 0.25; for (let i = 0; i < 11; i++) { hiss(0.08, 0.1 - i * 0.004, t / f, 700, 500, 'bandpass'); t += 0.11 + i * 0.016; } tone(1300, 0.4 / f, 0.045, 1.75 / f, 'sawtooth', 520); hiss(0.7, 0.2, 2.0 / f, 5000, 1500, 'bandpass'); }),   // f＝速さ（はやい設定の時は2）
  pop: () => { tone(230, 0.09, 0.17, 0, 'square', 70); hiss(0.24, 0.17, 0, 3200, 1200, 'bandpass'); for (let i = 0; i < 7; i++) hiss(0.03, 0.035, 0.1 + i * 0.05, 6000); },
  brake: () => { hiss(0.5, 0.26, 0, 4000, 1200, 'bandpass'); tone(900, 0.45, 0.1, 0, 'sawtooth', 300); },
  eco: up => seq(up ? [72, 76, 79, 84] : [72, 68, 65, 60], 0.1, 0.08, 'triangle'),
  sprint: () => fanfare(2.2, () => { roll(0.5, 0.08); for (const [n, at, len] of [[69, 0.5, 0.14], [72, 0.66, 0.14], [76, 0.82, 0.14], [81, 0.98, 0.8]]) { horn(n, len, 0.07, at); drum(0.18, at); } cymbal(0.09, 0.98, 1.1); }),
};

// ---------- 場面の曲 ----------
let special = null;                                     // いっとき流す曲（到着など）
const cue = (k, sec) => { special = { k, until: now() + sec * 1000 }; };
const AREA_SONG = { '北海道': 'north', '東北': 'matsuri', '関東': 'city', '近畿': 'miyako', '中国': 'seto', '四国': 'seto', '九州': 'south', '沖縄': 'okinawa', '夢の国': 'dream' };   // 中部と福井は、季節の曲
function music() {
  let k = 'title'; const s = S();
  if (screen === 'game' && s) {
    const m = MONTHS[V.mi], tk = V.tok[me >= 0 ? me : V.actor], n = tk ? M.nodes[tk.at] : null;
    k = m >= 4 && m <= 6 ? 'rail' : m >= 7 && m <= 9 ? 'summer' : m === 10 || m === 11 ? 'autumn' : 'winter';
    if (n && n.cruise) k = 'cruise'; else if (n && AREA_SONG[n.area]) k = AREA_SONG[n.area];
    if (V.year === s.cfg.years && V.mi >= 9) k = 'sprint';
    if (n && s.fest && s.fest.node === tk.at) k = 'live';
    if (V.giant ? false : me >= 0 && V.tanuki === me) k = V.mini ? 'chibi' : 'tanuki';
    if (me >= 0 && s.phase === 'shop' && s.turn === me && !busy() && !shopHidden) k = 'shop';
    if ((s.phase === 'game' || (s.phase === 'pick' && s.ask && (s.ask.kind === 'chest' || s.ask.kind === 'hl' || s.ask.kind === 'quiz')) || s.phase === 'duel') && !busy()) k = 'game';
    if (V.giant && k !== 'game') k = 'giant';   // 巨大化の間は、だれの番でも、どこにいても大王の曲
    if (s.phase === 'settle' || s.phase === 'over') k = 'trio';
    if (special && now() < special.until) k = special.k;
  }
  AOBGM.set(k);
}

// ---------- 部屋と旅 ----------
let room = ROOM.fresh(), pos = 0, pred = [], screen = 'title', me = -1, sentQ = -1, sentN = -1, sentT = 0, pick = null, pickAt = 0, waitKey = '', waitAt = 0, cueKey = '', thinkQ = '', thinkAt = 0, key = '', lobbyKey = '', shopHidden = false, finShown = false;
const link = new ROOM.Link(API, { log: () => { if (link.local && slot && link.log.some(e => e[0] === 'S')) store(soloKey(slot), finished() ? null : { at: Date.now(), v: VER, log: link.log, info: soloInfo() || (soloGet(slot) || {}).info || null }); }, net: (ok, why) => { $('net').classList.toggle('on', !ok); if (why === 'room') { toast('この部屋は、もう片付けられました'); leave(); } } });
const S = () => room.S, finished = () => !!(S() && S().phase === 'over'), mySeat = () => S() ? S().seats.findIndex(s => s.id === P.id) : -1;
// 保存場所の一覧に出す、旅のあらまし（総資産は決算まで伏せるので入れない）
const soloInfo = () => { const s = S(); if (!s) return room.people.length ? { years: room.opt.years, level: room.opt.level, y: 1, m: 0, char: P.char } : null;   // 出発した瞬間は、まだ旅の中身ができていないので、準備の画面の内容から作る
  const p = s.seats.find(x => x.id === P.id) || s.seats[0]; return { years: s.cfg.years, level: s.cfg.level, y: s.year, m: s.mi, char: p.char }; };
const label = i => { const x = S().seats[i]; return x.cpu ? CAST[x.char].name : x.name; };
const isAuto = i => S().seats[i].cpu || S().seats[i].away;

// ---------- 画面に見せる今のようす（演出が追いつくまで、本当の値より少し遅れる） ----------
const V = { tok: [], money: [], dest: -1, tanuki: -1, fairy: -1, shield: [], rest: [], actor: 0, mi: 0, year: 1, path: null, floats: [], opts: null, optKind: null, pick: null, look: -1, big: false, cx: 0, cy: 0, calm };
const rideAt = id => M.nodes[id].cruise ? 'ship' : null;
function syncV() {
  const s = S(); if (!s) return;
  V.tok = s.seats.map(p => { const n = M.nodes[p.at]; return { x: n.x, y: n.y, char: p.char, lift: 0, moving: false, at: p.at, ride: rideAt(p.at) }; });
  V.money = s.seats.map(p => p.money); V.dest = s.dest; V.tanuki = s.tanuki; V.fairy = s.fairy; V.shield = s.seats.map(p => p.shield > 0); V.rest = s.seats.map(p => p.rest > 0); V.actor = s.turn; V.mi = s.mi; V.year = s.year; V.path = null; V.giant = s.giant || 0; V.mini = s.mini || 0; V.big = false; key = '';
}
// 表示の速さ：みんなで遊ぶ時は全員同じ（ふつう）。ひとり旅の時だけ選べる。hold＝表示で止める時間の倍率、quick＝動きも速くする。move の付いた演出＝コマが動くもの（止めている表示ではない）
const SPEEDS = ['ふつう', 'はやい', 'とてもはやい'], SPEED_NOTE = ['お知らせはタップで進む', 'お知らせは自動で進む', '動きも速い'], speed = () => link.local ? clamp(P.speed | 0, 0, 2) : 0, hold = () => [2, 1, 0.5][speed()], quick = () => speed() === 2;
// タップで次へ（速さが「ふつう」の時）。2＝自分宛てのお知らせ：タップするまで出したまま。1＝みんなに関わる大きなお知らせ：ひとり旅はタップするまで、みんなで遊ぶ時は12秒で自動
let tapWait = 0; const tapMode = () => { const s = S(); return speed() === 0 && !!s && me >= 0 && !s.seats[me].away; };
let steps = [], cur = null;
const busy = () => !!cur || steps.length > 0;
function clearSteps(keep) { const hold = keep && cur && cur.wait && cur.tap === 2 ? cur : null; steps = []; cur = hold; V.path = null; V.floats = []; dice = null; if (!hold) banner(null); HANABI.stop(); AOARRIVE.stop(); AOVOYAGE.stop(); AOGIANT.stop(); AOSAIGAI.stop(); AOYUME.stop(); }   // keep＝自分宛ての「タップで次へ」の札は、出したままにする
function step(o) { steps.push(o); }
function tickSteps() {
  const t = now();
  if (!cur) { cur = steps.shift(); if (!cur) return; cur.t0 = t; cur.d = cur.fixed ? cur.dur : (cur.dur || 0) * (cur.move ? (quick() ? 0.5 : 1) : hold()); cur.wait = !!cur.tap && tapMode(); if (cur.wait) cur.d = cur.tap === 2 || link.local ? Infinity : Math.max(cur.d, 12000); if (cur.start) cur.start(); key = ''; }
  if (cur.wait && cur.d === Infinity && !tapMode()) cur.d = 0;   // 待っている間に「おまかせ」に変わったら、止めたままにしない
  const u = cur.d ? clamp((t - cur.t0) / cur.d, 0, 1) : 1; if (cur.update) cur.update(u);
  if (u >= 1) { const c = cur; cur = null; if (c.end) c.end(); if (!steps.length) syncV(); key = ''; }
}
function skipStep() { if (cur && cur.skip !== false && now() - cur.t0 > 250) { cur.d = 0; return true; } return false; }
const floatAt = (i, text, col) => { const p = V.tok[i]; V.floats.push({ x: p.x, y: p.y, text, col, t0: now() }); V.floats = V.floats.slice(-6); };
const nearby = i => { V.actor = i; if (camMode !== 'all') camMode = 'follow'; };
const blown = new Set();
const banStep = (o, dur, before) => step({ dur, tap: tapWait, any: o.any, start: () => { if (before) before(); banner(o); }, end: () => banner(null) });
const TONE = { good: '#8fe06a', bad: '#ff8fa8', odd: '#c79aff' };

// クルーズ船の出航ムービー（絵と音だけ）。その旅で、人がはじめて船に乗りこむ時に1回。メニューからは、いつでも見られる
let voyageSeen = '', kingSeen = '';
function kingFresh(s) {   // その旅で、影の大王がはじめて出る時だけ true（紹介と、画面いっぱいの登場を出す）
  let v = kingSeen; try { v = sessionStorage.getItem('aosu_king') || v; } catch (e) { /* 覚えられなくても進む */ }
  if (v === s.seed) return false; kingSeen = s.seed; try { sessionStorage.setItem('aosu_king', s.seed); } catch (e) { /* 同上 */ } return true;
}
function voyageFresh(s) {
  let v = voyageSeen; try { v = sessionStorage.getItem('aosu_voyage') || v; } catch (e) { /* 覚えられなくても進む */ }
  if (v === s.seed) return false; voyageSeen = s.seed; try { sessionStorage.setItem('aosu_voyage', s.seed); } catch (e) { /* 同上 */ } return true;
}
// クルーズの会員証の色と、ランクごとの特典の説明
const CLUBCOL = ['#8fa0d0', '#cfd8e6', '#ffd65a', '#aee9f2', '#ffc8dc'], CLUBPERK = ['船に乗りこむたびに、乗船スタンプが1つ たまります。', '乗るたびに、船からおくりもののお金。', 'おくりものが2倍。船の上で、こまった出来事が起きません。', 'おくりものが3倍。乗るたびに、カードも1枚。', 'おくりものが4倍。乗るたびに、カードも1枚。'];
// 船の行き先と出る所を、歩く道すじから決める。駅に着かずに海の上で止まる時は、止まったマスからいちばん近い港へ向かうことにする
function voyagePlan(p, bd, n) {
  const N = M.nodes, T = M.byName['舞浜'], G = M.byName['夢の国ゲート'], C = M.byName['冒険の入り江'], I = M.isle, kind = { [T]: 'port', [G]: 'dream', [C]: 'dream', [I]: 'isle' }, from = p[bd], place = from === T ? 'city' : from === I ? 'cay' : 'dream';
  let e = bd + 1; while (e < n && N[p[e]].cruise) e++;
  if (kind[p[e]] && p[e] !== from) return [kind[p[e]], false, place];
  const d = DI(p[e]), order = (from === T ? [G, I, C] : from === I ? [T, G, C] : [T, I, G, C]).filter(x => x !== from);
  return [kind[order.reduce((a, b) => d[b] < d[a] ? b : a)], false, place];
}
function voyageStep(seat, to, first, from) {   // first＝メニューから。順番待ちの先頭に入れて、すぐ始める
  const st = { fixed: true, dur: (AOVOYAGE.LEN + 15) * 1000, skip: false,
    start: () => { const s = S(), on = s && seat >= 0 && s.seats[seat]; if (on) nearby(seat); banner(null); cue('voyage', AOVOYAGE.LEN + 1);
      AOVOYAGE.play({ to, from, who: on ? label(seat) : '', char: on ? on.char : 0, calm, sfx: { horn: snd.ship, up: snd.up, bang: snd.bang, chime: snd.fairy, splash: snd.splash, arrive: snd.magic } }, () => { st.d = 0; }); },
    end: () => { AOVOYAGE.stop(); special = null; } };
  if (first) steps.unshift(st); else step(st);
}
// 目的地に着いた時は、駅スタンプ（とそのごほうび）より先に、到着のお祝いを見せる。見せる順番を入れかえるだけで、旅の計算は変えない
function arriveFirst(out) {
  const a = out.findIndex(o => o.e === 'arrive'); if (a < 1) return out; const who = out[a].s, mid = o => o.s === who && (o.e === 'rally' || o.e === 'region' || o.e === 'card' || o.e === 'full' || (o.e === 'money' && (o.why === 'rally' || o.why === 'full')));
  let b = a - 1; while (b >= 0 && mid(out[b])) b--; if (b < 0 || out[b].e !== 'stamp' || out[b].s !== who) return out;   // b＝スタンプを押した所。そこから到着の前までが、スタンプのかたまり
  let c = a + 1; while (c < out.length && out[c].e === 'money' && out[c].why === 'dest' && out[c].s === who) c++;          // 到着と、その賞金
  return [...out.slice(0, b), ...out.slice(a, c), ...out.slice(b, a), ...out.slice(c)];
}
// ロケット花火で飛ぶ：火がつく → ぶっ飛ぶ（画面がコマを追いかける）→ 行き先の空で花火がはじけて、落ちてくる
const scr = q => [V.cx + (q.x - cam.x) * cam.z, V.cy + (q.y - (q.lift || 0) - cam.y) * cam.z];
function trail(i, n) { const q = V.tok[i], [x, y] = scr(q), d = q.dir || 1, z = Math.max(0.6, Math.min(1.6, cam.z)); for (let k = 0; k < (calm ? 1 : n); k++) bits.push({ x: x - d * 16 * z + (Math.random() - 0.5) * 10, y: y + 6 * z + Math.random() * 12, vx: -d * (120 + Math.random() * 200), vy: 80 + Math.random() * 160, c: Math.random() < 0.5 ? '#ffe27a' : Math.random() < 0.5 ? '#ff9a4a' : '#fff', l: 0.45 + Math.random() * 0.35 }); }
function bangAt(i) { const [x, y] = scr(V.tok[i]), n = calm ? 14 : 46; for (const [k, c] of [[1, '#ffe27a'], [0.6, '#ff8fb1'], [0.3, '#8fd3ff']]) for (let j = 0; j < n; j++) { const a = j / n * TAU + k, v = (0.8 + Math.random() * 0.3) * Math.min(W, H) * 0.42 * k; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, l: 1.2 }); } }
function rocketSteps(i, to, who) {
  const b = M.nodes[to];
  step({ move: true, dur: 1300, start: () => { nearby(i); snd.fuse(); toast('ロケット花火に 火がついた！'); const q = V.tok[i]; q.from = { x: q.x, y: q.y }; q.moving = true; q.ride = 'rocket'; q.fire = false; q.dir = b.x >= q.x ? 1 : -1; }, update: u => { const q = V.tok[i]; q.fire = u > 0.6; q.x = q.from.x + (u > 0.6 ? Math.sin(u * 120) * 2.5 : 0); if (u > 0.6) trail(i, 2); } });
  step({ move: true, dur: 2600, start: () => { snd.launch(); toast(`${who}さん、ぶっ飛ぶぞ！`); }, update: u => { const q = V.tok[i], e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); q.fire = true; q.x = mix(q.from.x, b.x, e); q.y = mix(q.from.y, b.y, e); q.lift = Math.sin(u * Math.PI) * 170 + u * 90; manual = { x: q.x, y: q.y - q.lift * 0.45, z: baseZ() * (1 - 0.42 * Math.sin(u * Math.PI)) }; camMode = 'manual'; trail(i, 3); } });   // 画面は少し引いて、飛んでいくコマを追いかける
  step({ move: true, dur: 1200, start: () => { const q = V.tok[i]; camMode = 'follow'; q.x = b.x; q.y = b.y; q.lift = 90; bangAt(i); q.ride = null; q.fire = false; snd.bang(); toast(`${who}さんは ${b.name}${b.type === 's' && !b.dream ? '駅' : ''}に 落ちてきた！`); }, update: u => { const q = V.tok[i]; q.lift = u < 0.7 ? 90 * (1 - (u / 0.7) * (u / 0.7)) : Math.sin((u - 0.7) / 0.3 * Math.PI) * 12; }, end: () => { const q = V.tok[i]; q.moving = false; q.lift = 0; q.ride = null; q.fire = false; } });
}
// 巨大化の大あばれ：画面いっぱいの場面（giant.js）を1つ、順番待ちに入れる
function giantStep(kind, seat, more) {
  const q = Object.assign({ kind, seat, char: S().seats[seat].char, seats: S().seats.map(p => p.char), money: v => money(v), hits: [], n: 0 }, more);
  step({ move: true, dur: (calm ? 2.2 : AOGIANT.LENS[kind]) * 1000, start: () => { banner(null); $('toast').classList.remove('on'); nearby(seat); if (P.se) AOBGM.duck(0.45); if (kind === 'on' || kind === 'mini') { cue('giant', 12); V.tanuki = seat; } /* 変身：どちらになるかは、曲でもわからない */ AOGIANT.start(Object.assign(q, { fast: quick(), calm, sfx: { beat: snd.beat, stomp: snd.stomp, roar: snd.roar, drum: snd.bigdrum, parade: snd.festival, coins: () => coins(20, 0.04), wind: snd.wind, gulp: snd.gulp, burp: snd.burp, organ: snd.organ, leap: snd.leap, quake: snd.quake, magic: snd.magic, guard: snd.fairy, deflate: snd.deflate, relief: snd.good, pop: () => { cue('chibi', 9); snd.minipop(); }, boing: snd.boing } })); }, end: () => { AOGIANT.stop(); AOBGM.duck(1); } });   // 場面の間は、効果音が聞こえるように曲を少し小さくする
}
function quakeUI(a) { if (!calm && $('game').animate) $('game').animate(Array.from({ length: 10 }, (_, i) => ({ transform: `translate(${i % 2 ? a : -a}px,${i % 3 ? -a * 0.6 : a * 0.6}px)` })).concat({ transform: 'none' }), { duration: 600 }); }
function giantText(o, who, pn, sn) {
  const names = l => l.slice(0, 3).map(x => `「${x}」`).join('\n') + (l.length > 3 ? `\nほか ${l.length - 3}つ` : '');
  if (o.k === 'drum') return { title: '大王の 大太鼓', text: `${o.hits.length}発たたかれて、お金がとんでいった！\n−${fmt(o.v)}` };
  if (o.k === 'parade' && o.town) return { title: '夜の 大ばらまき行列', text: `${who}さんのお金を、町じゅうに ばらまいた！\n−${fmt(o.v)}` };
  if (o.k === 'cup') return { title: '大王の ぐるぐるカップ', text: `${who}さんは、目がまわって ふらふら。\n次の番は、さいころが 1か2に なります。\nのりもの代 −${fmt(o.v)}` };
  if (o.k === 'parade') return { title: '夜の 大ばらまき行列', text: `${who}さんのお金を、ほかの3人に くばった！\n${who}さん −${fmt(o.v)}（3人に ${fmt(o.each)}ずつ）` };
  if (o.k === 'swallow') return { title: '物件 まるのみ', text: `${names(o.ids.map(pn))}\nを のみこまれた！（${fmt(o.v)}ぶん）` };
  if (o.k === 'cards') return { title: 'カードの たつまき', text: `${names(o.cards.map(c => E.CARDS[c].name))}\nを 食べられた！` };
  if (o.k === 'wheel') return { title: 'まぼろしの 回転木馬', text: '4人のいる場所が、ぐるっと入れかわった！' };
  if (o.k === 'steps' && !o.ids) return { title: '大王の 大足あと', text: `町じゅうに、大きな足あとが ついた！\n${who}さんが、道の修理代をはらう。\n−${fmt(o.v)}` };
  if (o.k === 'steps') return { title: '影の 大足あと', text: `まわりの${o.ids.length}マスが、影マスになった！\n道をふみぬいた修理代 −${fmt(o.v)}` };
  if (o.k === 'leap') return { title: '大王の 大ジャンプ', text: `${who}さんをかかえて、目的地から遠い\n${sn(o.to)}駅まで ひとっとび！` };
  if (o.k === 'quake') return { title: '大王の 地ひびき', text: `${o.ids.length}つの物件が、1だんずつ小さくなった！\n${names(o.ids.map(pn))}` };
  return { title: '夢の国の魔法', text: '魔法の光がまぶしくて、あばれられません。' };
}
// ちび大王のちょっかい（札だけ。画面いっぱいの場面は、変身した時だけ）
// ---------- 夢の大事業（版39） ----------
const LVNAME = ['', '', '', '全国チェーン', '世界ブランド'];
function bigStep(o) {                                 // 完成の場面
  const s = S(), c = CAST[s.seats[o.s].char];
  step({ move: true, dur: (calm ? 3.4 : AOYUME.LEN) * 1000, start: () => { banner(null); $('toast').classList.remove('on'); cue('star', 7 * (quick() ? 0.5 : 1)); AOYUME.start({ key: E.BIG[o.k].key, name: E.BIG[o.k].name, owner: label(o.s), char: s.seats[o.s].char, col: c.col, others: s.seats.map(x => x.char).filter((_, i) => i !== o.s), fast: quick() || calm, calm, sfx: { roll: snd.news, up: snd.up, fan: snd.mono, bang: snd.bang } }); }, end: () => { AOYUME.stop(); special = null; } });
}
function bigView() {                                  // 出資の窓。出資したあとも開いたまま、数字だけ変わる
  const s = S(), B = $('menuBox'), b = E.bigOn(s), p = me >= 0 ? s.seats[me] : null, done = (s.big || []).filter(x => x.own >= 0), close = () => $('menu').classList.remove('on'), top = $('menu').classList.contains('on') && B.querySelector('.bigbox') ? B.scrollTop : 0;
  const my = b && p && !p.away && s.turn === me && s.phase === 'turn', row = el('div', 'row sticky');
  if (!b) head(B, '夢の大事業', s.year < s.cfg.years - 1 && done.length < E.BIG.length ? 'つぎの大事業は、来年の4月に発表されます' : 'この旅の大事業は、これでおしまいです');
  else {
    const d = E.BIG[b.k], sum = E.bigSum(b), left = b.cost - sum, w = 300, h = 132, c = el('canvas'), q = c.getContext('2d'), bx = el('div', 'bigbox'), mx = Math.max(...b.put); head(B, d.name, `必要なお金 ${fmt(b.cost)}　のこり ${fmt(left)}`);
    c.width = w * 2; c.height = h * 2; c.style.width = w + 'px';
    const draw = () => { if (!c.isConnected || !$('menu').classList.contains('on')) return; const t = now() / 1000, y = q.createLinearGradient(0, 0, 0, h); q.setTransform(2, 0, 0, 2, 0, 0); y.addColorStop(0, '#26307a'); y.addColorStop(1, '#8a6bd0'); q.fillStyle = y; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; for (let i = 0; i < 16; i++) q.fillRect((i * 67) % w, (i * 41) % 90, 1.6, 1.6); q.fillStyle = '#1c2450'; q.fillRect(0, h - 10, w, 10); AOYUME.art(q, d.key, w / 2, h - 8, 0.95, calm ? 1 : t, Math.max(0.04, sum / b.cost)); if (!calm) requestAnimationFrame(draw); };
    const g = el('div', 'gauge'), sh = el('div', 'shares'); b.put.forEach((v, i) => { const k = el('i'); k.style.cssText = `width:${v / b.cost * 100}%;background:${DR.COL[i]}`; g.append(k); const r = el('span', v && v === mx ? 'top' : ''); r.style.setProperty('--c', DR.COL[i]); r.append(el('em', '', (v && v === mx ? '★' : '') + label(i)), el('b', '', v ? money(v) : 'なし')); sh.append(r); });
    const pk = el('p', 'c skill'); pk.append(el('em', '', '持ち主の特典'), d.perk); bx.append(c, g, sh, pk); B.append(bx); requestAnimationFrame(draw);
    if (my) {                                          // 額をえらんで、「出資する」で決まる
      const min = E.bigMin(b), cap = Math.min(p.money, left), am = el('div', 'amts'), list = []; let pickAmt = 0;
      const go = btn('main', '額をえらんでね', () => { if (busy() || !pickAmt) return; const v = pickAmt; pickAmt = 0; go.disabled = true; play('j', v); }); go.disabled = true;
      for (const [n, r] of [['1割', 0.1], ['3割', 0.3], ['半分', 0.5], ['ぜんぶ', 1]]) { const u = p.money >= 1e5 ? 1e4 : 10; let v = Math.floor(p.money * r / u) * u; if (v >= cap || r === 1) v = cap; if (v < min || list.includes(v)) continue; list.push(v); const k = btn('sub', '', () => { pickAmt = v; for (const x of am.children) x.classList.toggle('on', x === k); go.disabled = false; go.textContent = `${money(v)}を 出資する`; }); k.append(v === left ? '完成まで' : n, el('br'), v >= 1e5 ? Math.floor(v / 1e4).toLocaleString('en-US') + '億' : money(v)); am.append(k); }
      if (list.length) { B.append(el('p', 'c', `持ち金 ${fmt(p.money)} から、いくら出しますか？\n出したお金は、総資産に入ったままです`), am); row.append(btn('sub', 'とじる', close), go); } else B.append(el('p', 'c', `持ち金 ${fmt(p.money)}　出資は ${fmt(min)}からです`));
    } else B.append(el('p', 'c', '出資できるのは、自分の番の さいころを振る前です'));
  }
  if (done.length) { B.append(el('h3', '', '完成した大事業')); const l = el('div', 'two'); for (const x of done) { const it = el('div', 'item'), sp = el('span', '', E.BIG[x.k].name); it.style.setProperty('--c', DR.COL[x.own]); sp.append(el('i', '', E.BIG[x.k].perk)); it.append(sp, el('b', '', label(x.own) + 'さん')); l.append(it); } B.append(l); if (me >= 0 && E.bigDiv(s, me)) B.append(el('p', 'c', `あなたの配当は、毎年 ${fmt(E.bigDiv(s, me))}`)); }
  if (!row.children.length) row.append(btn('main', 'とじる', close)); B.append(row); $('menu').classList.add('on'); B.scrollTop = top;
}
// ---------- 自然災害・ミニゲームの名前と文 ----------
const DISNAME = { typhoon: ['台風が やってきた！', '台風 接近！'], rain: ['大雨で 川があふれた！', '大雨 注意！'], thunder: ['かみなりが 落ちた！', 'かみなり ゴロゴロ…'], tornado: ['たつまきが 発生！', 'たつまき 発生！'], heat: ['ひでりで 畑がカラカラ…', 'ひでり つづき…'], snow: ['大雪で 町がまっ白！', '大雪 注意！'] };
function saigaiStep(o) {
  const s = S(), hits = [...new Set(M.props.filter(p => s.owner[p.id] >= 0 && o.at.includes(M.nodes[p.st].area) && (!E.DIS[o.k].cat || p.cat === E.DIS[o.k].cat)).map(p => p.st))];
  step({ move: true, dur: (calm ? 2.6 : AOSAIGAI.LENS[o.k]) * 1000, start: () => { banner(null); $('toast').classList.remove('on'); if (P.se) AOBGM.duck(0.35); snd.alarm(); AOSAIGAI.start({ kind: o.k, title: DISNAME[o.k][1], at: o.at, hits, who: o.here.map(i => s.seats[i].char), fast: quick(), calm, sfx: { wind: snd.wind, rain: snd.rain, thunder: snd.thunder, heat: snd.heat } }); }, end: () => { AOSAIGAI.stop(); AOBGM.duck(1); } });
}
function saigaiText(o) {
  const l = o.ch.map(([i, v]) => `${label(i)}さん ${o.k === 'heat' ? '水やり代' : '修理代'} −${fmt(-v)}`); if (o.ids.length) l.push(`${o.ids.map(id => `「${M.props[id].name}」`).join('・')}が\n1だん小さくなった…`);
  if (o.slow.length) l.push(`${o.slow.map(label).join('・')}さんは 足止め！\n次の番は、さいころが 1か2`); for (const [i, to] of o.go) l.push(`${label(i)}さんは、${M.nodes[to].name}駅まで とばされた！`);
  return o.at.join('・') + 'を おそいました。\n' + (l.length ? l.join('\n') : 'さいわい、だれにも ひがいは ありませんでした。');
}
const GAMES = { chest: ['たからばこ えらび'], hl: ['上か下か ばいばいゲーム'], stop: ['ぴったり停車チャレンジ'], quiz: ['ご当地クイズ'], slot: ['そろえて！ 名物スロット'], memo: ['だれが 光った？'], num: ['数字当て', 'かわりばんこに 1〜30の数を当てよう。\n当てた人の勝ち！'], near: ['りんごなんこ？', 'ちらっと見えた りんごの数に\nいちばん近い人の勝ち！'], dup: ['かぶっちゃダメ', '1〜12をえらぼう。ほかの人とかぶらない\nいちばん大きい数の人が勝ち！'], bomb: ['影っこりんごを引くな！', 'りんごを1つずつ取っていこう。\n1こだけまざった 影っこを引いた人の負け！'], fast: ['早押しご当地クイズ', 'みんなに同じ問題が出ます。\nいちばん早く、正しく答えた人の勝ち！'], train: ['ぴったり停車 対決', 'ホームの線を ねらってブレーキ！\nいちばん近くに止めた人の勝ち！'] };
function duelText(o) {
  const prize = o.win.length ? '\n' + (o.v.every(v => v === o.v[0]) ? '賞金 ' + fmt(o.v[0]) + (o.win.length > 1 ? ' ずつ' : '') : o.win.map((i, k) => `${label(i)}さん ${fmt(o.v[k])}`).join('\n')) : '';
  if (o.k === 'bomb') { const l = o.who.find(i => !o.win.includes(i)); return { title: `影っこを引いたのは\n${label(l)}さん！`, text: (o.win.length > 1 ? 'ほかのみんなの 勝ち！' : `${label(o.win[0])}さんの 勝ち！`) + prize }; }
  const w = o.win.map(label).join('・'), a = o.k === 'fast' ? `こたえは「${M.nodes[o.st].name}」！` + (o.win.length ? '' : '\n3問とも、だれも当たりませんでした。') : o.k === 'train' ? `停止線まで ${(Math.abs(o.picks[o.win[0]] - 1000) / 10).toFixed(1)}m！${o.hit ? ' ぴったり賞！' : ''}` : o.k === 'num' ? `かくれていた数は ${o.x}！` : o.k === 'near' ? `りんごは ぜんぶで ${o.x}こ！${o.hit ? ' ぴったり賞！' : ''}` : o.win.length ? `「${o.picks[o.win[0]]}」は、ほかに だれもいない！` : '3回とも、みんな かぶっちゃった！';
  return { title: o.win.length ? `${w}さんの 勝ち！` : 'ひきわけ！', text: a + (prize || '\n賞金は、おあずけです。') };
}
function miniText(o, who) {
  if (o.k === 'candy') return ['おやつの おねだり', `わたあめを 買ってあげた。\n−${fmt(o.v)}`, 'n', 'worry', snd.toy];
  if (o.k === 'cry') return ['泣きだしちゃった！', `風船と おもちゃで、なんとか あやした。\n−${fmt(o.v)}`, 'cry', 'cry', snd.wah];
  if (o.k === 'coin') return ['小銭を ひろってきた！', `${who}さんに くれました。\n+${fmt(o.v)}`, 'joy', 'cheer', snd.toy];
  if (o.k === 'nap') return ['おひるねちゅう', '今回は、なにも起きませんでした。', 'sleep', 'idle', snd.sleep];
  if (o.k === 'card') return ['ひろったカードを くれた！', `${who}さんに、カードを1まい。`, 'joy', 'cheer', snd.toy];
  return ['おさんぽに いこう！', `${who}さんの手をひいて、\n目的地のほうへ 2マス すすんだ！`, 'joy', 'cheer', snd.toy];
}
// 起きたことを、順番に絵と音にする
function show() {
  const s = S(); if (!s) return; me = mySeat(); const mine = i => i >= 0 && i === me && !s.seats[i].away, ch = i => s.seats[i].char, pn = id => M.props[id].name, sn = id => M.nodes[id].name;
  let leapTo = -1, walkTo = -1, flyCard = -1;   // 直前に使ったカード（ロケット花火で飛ぶ時の演出を分ける）
  for (const o of arriveFirst(s.out)) {
    const c = o.s != null ? CAST[ch(o.s)] : null, who = o.s != null ? label(o.s) : ''; tapWait = mine(o.s) || mine(o.to) || (o.e === 'takeover' && mine(o.from)) ? 2 : o.s == null || o.e === 'arrive' || o.e === 'tanuki' ? 1 : 0;
    if (o.e === 'begin') banStep({ title: '出発進行！', text: `${s.cfg.years}年の旅がはじまります。\nみんな、福井駅からスタートです。`, char: ch(0), mv: 'wave' }, 2600, () => { snd.whistle(); });
    else if (o.e === 'month') { const m = o.m, y = o.year, sea = WORDS.season[m]; step({ dur: o.v ? 3000 : m === 4 || sea ? 1600 : 700, tap: m === 4 || sea ? 1 : 0, start: () => { V.mi = (m + 8) % 12; V.year = y; if (m === 4) banner({ title: `${y}年目のはじまり`, text: (y === s.cfg.years ? 'いよいよ最後の1年です！' : '4月です。今年も旅に出よう。') + (o.v ? '\n物価に合わせて、賞金が 去年の\n約' + o.up + '倍に！ 目的地は ' + fmt(o.v) : ''), color: '#b8f27a' }); else if (sea) banner({ title: sea[0], text: sea[1], color: sea[2] }); else toast(`${m}月になりました`); }, end: () => banner(null) }); }
    else if (o.e === 'dest') { const n = M.nodes[o.node], sea = o.left != null, more = o.left > 0 ? `このあとも あと${o.left}か所、夢の国がつづきます` : '夢の国シーズン、さいごの目的地です'; step({ dur: o.open ? 4200 : 2200, tap: 1, start: () => { V.dest = o.node; camMode = 'dest'; if (o.open) snd.magic(); banner(sea ? { tag: o.open ? 'さあ、海のむこうへ' : '夢の国シーズン', title: o.open ? '夢の国シーズン 開幕！' : `次の目的地は「${n.name}」！`, text: (o.open ? `${o.why ? '目的地が変わって' : '次の目的地は'}「${n.name}」！\n` : '') + `一番のりの賞金 ${fmt(S().bonus)}\n${more}` + (o.open ? '\n舞浜駅からは、直行便で すぐわたれます' : ''), art: 'wand', color: '#ff5f8d' } : { title: o.why ? `目的地が「${n.name}」に変わった！` : `次の目的地は「${n.name}」！`, text: `${n.area}　一番のりの賞金 ${fmt(S().bonus)}` + (o.close ? '\n夢の国シーズンは おしまい。\nまた 日本じゅうへ！' : ''), color: '#ff5f8d' }); snd.dest(); }, end: () => { banner(null); camMode = 'follow'; } }); }
    else if (o.e === 'roll') step({ dur: 1150, start: () => { nearby(o.s); dice = { vals: o.dice, t0: now(), shin: o.shin }; snd.dice(); }, update: u => { if (u > 0.62 && dice && !dice.done) { dice.done = true; snd.stop(); } }, end: () => { dice = null; } });
    else if (o.e === 'walk') { const p = o.path, n = p.length - 1; if (!n) continue; const bd = p.findIndex((id, i) => i < n && !M.nodes[id].cruise && M.nodes[p[i + 1]].cruise); if (bd >= 0 && !s.seats[o.s].cpu && !s.seats[o.s].away && voyageFresh(s)) voyageStep(o.s, ...voyagePlan(p, bd, n)); let last = 0, horn = false; step({ move: true, dur: Math.min(3200, 190 * n), skip: false, start: () => { nearby(o.s); V.path = p; V.tok[o.s].moving = true; }, update: u => { const f = u * n, i = Math.min(n - 1, Math.floor(f)), a = M.nodes[p[i]], b = M.nodes[p[i + 1]], v = f - i, q = V.tok[o.s]; q.x = mix(a.x, b.x, v); q.y = mix(a.y, b.y, v); q.lift = Math.sin(v * Math.PI) * 9; q.ride = a.cruise || b.cruise ? 'ship' : null; if (q.ride && !horn) { horn = true; snd.ship(); } if (Math.floor(f) > last) { last = Math.floor(f); snd.step(last); } }, end: () => { const e = M.nodes[p[n]], q = V.tok[o.s]; q.x = e.x; q.y = e.y; q.lift = 0; q.moving = false; q.ride = rideAt(p[n]); V.path = null; } }); }
    else if (o.e === 'ride') { const p = o.path, n = p.length - 1; if (!n) continue; step({ move: true, dur: Math.min(2600, 800 + 420 * n), skip: false, start: () => { nearby(o.s); snd.shin(); V.path = p; const q = V.tok[o.s]; q.moving = true; q.ride = 'train'; }, update: u => { const e = u * u * (3 - 2 * u), f = e * n, i = Math.min(n - 1, Math.floor(f)), a = M.nodes[p[i]], b = M.nodes[p[i + 1]], v = f - i, q = V.tok[o.s]; q.x = mix(a.x, b.x, v); q.y = mix(a.y, b.y, v); }, end: () => { const e = M.nodes[p[n]], q = V.tok[o.s]; q.x = e.x; q.y = e.y; q.moving = false; q.ride = null; V.path = null; } }); }
    else if (o.e === 'board') step({ dur: 500, start: () => { nearby(o.s); toast(o.k === 'gate' ? 'どこでも改札がひらいた！' : `${who}さんは 飛行機に乗ります`); } });
    else if (o.e === 'fly' && !o.k && !blown.has(o.s + '/' + o.to) && leapTo === o.to) { leapTo = -1; step({ move: true, dur: 1700, start: () => { nearby(o.s); snd.leap(); const q = V.tok[o.s]; q.from = { x: q.x, y: q.y }; q.moving = true; }, update: u => { const q = V.tok[o.s], b = M.nodes[o.to], e = u * u * (3 - 2 * u); q.x = mix(q.from.x, b.x, e); q.y = mix(q.from.y, b.y, e); q.lift = Math.sin(u * Math.PI) * 210; }, end: () => { const q = V.tok[o.s]; q.moving = false; q.lift = 0; snd.stomp(1); } }); }   // 巨大な大王が、かかえて飛ぶ
    else if (o.e === 'fly' && !o.k && !blown.has(o.s + '/' + o.to) && walkTo === o.to) { walkTo = -1; step({ move: true, dur: 1500, start: () => { nearby(o.s); snd.step(2); const q = V.tok[o.s]; q.from = { x: q.x, y: q.y }; q.moving = true; }, update: u => { const q = V.tok[o.s], b = M.nodes[o.to]; q.x = mix(q.from.x, b.x, u); q.y = mix(q.from.y, b.y, u); q.lift = Math.abs(Math.sin(u * Math.PI * 4)) * 12; }, end: () => { const q = V.tok[o.s]; q.moving = false; q.lift = 0; q.ride = rideAt(o.to); snd.step(5); } }); }   // ちび大王と、手をつないで歩く
    else if (o.e === 'fly' && !o.k && !blown.has(o.s + '/' + o.to) && flyCard === E.CI.rocket) { flyCard = -1; rocketSteps(o.s, o.to, who); }
    else if (o.e === 'port') step({ dur: 1000, start: () => { nearby(o.s); toast(mine(o.s) ? `${M.nodes[o.node].name}に つきました。次の番から 飛行機に乗れます` : `${who}さんは ${M.nodes[o.node].name}に つきました`); } });
    else if (o.e === 'fly' && o.k === 'bus') step({ move: true, dur: 2200, start: () => { nearby(o.s); snd.ship(); const q = V.tok[o.s]; q.from = { x: q.x, y: q.y }; q.moving = true; q.ride = 'ship'; }, update: u => { const q = V.tok[o.s], b = M.nodes[o.to], e = u * u * (3 - 2 * u); q.x = mix(q.from.x, b.x, e); q.y = mix(q.from.y, b.y, e); }, end: () => { const q = V.tok[o.s]; q.moving = false; q.ride = null; } });   // 夢の国 直行便
    else if (o.e === 'fly' && !blown.has(o.s + '/' + o.to)) { const kind = o.k === 'air' || o.k === 'sky' ? 'plane' : o.k === 'gate' ? null : 'balloon'; step({ move: true, dur: kind === 'plane' ? 2000 : 1500, start: () => { nearby(o.s); (kind === 'plane' ? snd.jet : o.k === 'gate' ? snd.magic : snd.fly)(); const q = V.tok[o.s]; q.from = { x: q.x, y: q.y }; q.moving = true; q.ride = kind; }, update: u => { const q = V.tok[o.s], b = M.nodes[o.to], e = u * u * (3 - 2 * u); q.x = mix(q.from.x, b.x, e); q.y = mix(q.from.y, b.y, e); q.lift = Math.sin(u * Math.PI) * 130; }, end: () => { const q = V.tok[o.s]; q.moving = false; q.lift = 0; q.ride = null; } }); }
    else if (o.e === 'swap') step({ move: true, dur: 1300, start: () => { nearby(o.s); snd.fly(); for (const i of [o.s, o.to]) V.tok[i].from = { x: V.tok[i].x, y: V.tok[i].y }; }, update: u => { for (const [i, j] of [[o.s, o.to], [o.to, o.s]]) { const q = V.tok[i], b = V.tok[j].from; q.x = mix(q.from.x, b.x, u); q.y = mix(q.from.y, b.y, u); q.lift = Math.sin(u * Math.PI) * 90; } }, end: () => { for (const i of [o.s, o.to]) V.tok[i].lift = 0; } });
    else if (o.e === 'money') { const why = o.why, v = o.v; if (!v) continue; step({ dur: why === 'blue' || why === 'red' ? (mine(o.s) ? 350 : 900) : why === 'give' || why === 'news' ? 140 : 450, start: () => { V.money[o.s] += v; floatAt(o.s, (v >= 0 ? '+' : '') + money(v), v >= 0 ? '#8ff0ff' : '#ff9db4'); if (['blue', 'mallet', 'gift', 'hat', 'rally', 'lot'].includes(why)) { if (v >= 10000) snd.bigplus(); else if (v > 0) snd.plus(); else snd.minus(); } else if (why === 'red') snd.minus(); else if (why === 'fare') { snd.buy(); toast(`運賃 ${fmt(-v)} をはらいました`); } if (why === 'full') toast('カードが持ちきれないので、お金になりました'); key = ''; } }); if (mine(o.s) && (why === 'blue' || why === 'red')) banStep(v >= 0 ? { title: '青マス！', text: `${fmt(v)} もらいました。`, char: ch(o.s), mv: 'cheer', color: '#6fc8ff' } : { title: '赤マス…', text: `${fmt(-v)} はらいました。`, char: ch(o.s), mv: 'cry', color: '#ff8fa8' }, 1300); }
    else if (o.e === 'red' && o.free) step({ dur: 900, start: () => toast(`海底都市の持ち主なので、${who}さんは 赤マスの出費なし！`) });
    else if (o.e === 'bigNew') { const b = E.BIG[o.k]; banStep({ tag: '夢の大事業', title: `「${b.name}」を\nつくろう！`, text: `必要なお金 ${fmt(o.cost)}\nいちばん多く出資した人が 持ち主に！\n特典：${b.perk}`, art: 'big-' + b.key, color: '#6fb8ff' }, 4200, snd.news); }
    else if (o.e === 'bigPut') step({ dur: mine(o.s) ? 500 : 1000, start: () => { V.money[o.s] -= o.v; key = ''; snd.buy(); toast(`${who}さんが 大事業に ${fmt(o.v)}を出資！` + (o.left ? `\nのこり ${fmt(o.left)}` : '')); if ($('menu').classList.contains('on') && $('menuBox').querySelector('.bigbox')) { if (o.left) bigView(); else $('menu').classList.remove('on'); } } });
    else if (o.e === 'bigDone') { bigStep(o); tapWait = 1; const b = E.BIG[o.k]; banStep({ tag: '夢の大事業 完成！', title: `「${b.name}」の持ち主は\n${who}さん！`, text: `特典：${b.perk}\n` + o.put.map((v, i) => [v, i]).filter(x => x[0]).sort((x, y) => y[0] - x[0]).map(([v, i]) => `${label(i)}さん ${money(v)}`).join('・') + '\n出資した人みんなに 1割のお祝い金！', char: ch(o.s), mv: 'cheer', color: '#ffe27a' }, 4200, snd.cheer); }
    else if (o.e === 'blue' || o.e === 'red' || o.e === 'full' || o.e === 'ask') continue;
    else if (o.e === 'gone') banStep({ title: `「${E.CARDS[o.card].name}」は なくなりました`, text: `このカードは、ゲームからなくなりました。\n${who}さんには、かわりに ${fmt(o.gain)}が入ります。`, color: '#8fd3ff' }, 2600, () => { V.money[o.s] += o.gain; snd.news(); });
    else if (o.e === 'card') { const d = E.CARDS[o.card]; if (mine(o.s)) banStep({ title: `「${d.name}」を手に入れた`, text: d.desc, color: '#ffc93c', card: true }, 2000, snd.card); else step({ dur: 800, start: () => { toast(`${who}さんは カードを手に入れた`); snd.card(); } }); }
    else if (o.e === 'use') { const d = E.CARDS[o.card]; flyCard = o.card; banStep({ title: `${who}さんの「${d.name}」`, text: o.to >= 0 ? `相手：${label(o.to)}さん` : d.desc, color: '#ffc93c', char: ch(o.s), mv: 'point' }, 1700, () => { nearby(o.s); snd.card(); }); }
    else if (o.e === 'wiped') banStep({ title: '帳消しスタンプが効いた！', text: `${who}さんの借金 ${fmt(o.v)} が、0になりました。`, art: 'stamp', color: '#b8f27a' }, 2000, () => { nearby(o.s); snd.stamp(); snd.good(); });
    else if (o.e === 'guard' && (s.out[s.out.indexOf(o) + 1] || {}).e === 'giantStop') continue;   // 大あばれをふせいだ時は、次の場面でまとめて見せる
    else if (o.e === 'guard') banStep({ title: 'りんごのお守りが光った！', text: `${who}さんは守られました。`, char: ch(o.s), mv: 'cheer', color: '#b8f27a' }, 1800, snd.card);
    // 目的地に着いた：花火の夜空の上に、お祝い列車・駅名標・紙吹雪（arrive.js）を重ねる
    else if (o.e === 'arrive') { const n = M.nodes[o.node]; step({ move: true, dur: calm ? 3000 : 6400, start: () => { nearby(o.s); cue('star', 9 * (quick() ? 0.5 : 1)); HANABI.start({ level: calm ? 1 : 2, fast: quick(), calm, col: c.col, cast: [], title: '', up: snd.up, bang: snd.bang }); AOARRIVE.start({ name: n.name, who, char: ch(o.s), col: c.col, deep: c.deep, others: s.seats.map(x => x.char).filter((_, i) => i !== o.s), fast: quick(), calm, sfx: { train: snd.train, win: snd.win, pop: snd.pop } }); }, update: () => {}, end: () => { HANABI.stop(); AOARRIVE.stop(); } }); banStep({ title: `${who}さん、${n.name}にとうちゃく！`, text: `${c.name}「${WORDS.arrive[ch(o.s)]}」\n賞金 ${fmt(o.v)}${o.x ? `\n（最後の年の 大逆転ボーナス ${o.x}倍！）` : ''}`, char: ch(o.s), mv: 'jump' }, 2800); }
    // 影の大王がついた：その旅ではじめての時だけ、画面いっぱいの登場と紹介を出す。2回目からは、だれについたかの札だけ（笠井さんの希望：毎回の画面いっぱいはなし）
    else if (o.e === 'tanuki' && o.g) banStep({ tag: `あと${o.g}回 あばれます`, title: `巨大な大王が\n${who}さんに うつった！`, text: (o.by === 'pass' ? `大王のいるマスを とおったので、ついてきた！\n` : '') + `大王「${WORDS.king.move}」\n${c.name}「${WORDS.giant[ch(o.s)]}」`, tanuki: 'big', char: ch(o.s), mv: 'cry', color: '#e0305e' }, 3000, () => { V.tanuki = o.s; V.giant = o.g; nearby(o.s); quakeUI(8); snd.roar(); });
    else if (o.e === 'tanuki' && o.m) banStep({ tag: `ちび大王　あと${o.m}回`, title: `ちび大王が\n${who}さんに ついてきた！`, text: (o.by === 'pass' ? '大王のいるマスを とおったので、ついてきた！\n' : '') + `大王「${WORDS.mini.move}」\n${c.name}「${WORDS.chibi[ch(o.s)]}」`, tanuki: 'mini', mood: 'joy', char: ch(o.s), mv: 'idle', color: '#ff9fe0' }, 2600, () => { V.tanuki = o.s; V.mini = o.m; nearby(o.s); snd.toy(); });
    else if (o.e === 'tanuki') { const from = o.from;
      if (kingFresh(s)) step({ dur: 3400, tap: 1, start: () => { nearby(o.s); banner({ tag: 'いたずら者が あらわれた！', title: '影の大王', text: '夜の遊園地から来た、いたずら好きの王さま。\n目的地から いちばん遠い人に ついてきて、\n番のおわりに いたずらをします。', tanuki: true, color: '#a55cff' }); kingShow(false); snd.tanuki(); }, end: () => { banner(null); if (kingOff) kingOff(); } });
      step({ dur: 2600, tap: mine(o.s) ? 2 : 1, start: () => { V.tanuki = o.s; nearby(o.s); banner({ tag: 'いたずら者', title: `${who}さんに\n影の大王が ついた！`, text: (o.by === 'pass' ? `大王のいるマスを とおったので、\n${label(from)}さんから ついてきた！\n` : from >= 0 ? 'うつされちゃった！\n' : '目的地から いちばん遠かったので…\n') + `${c.name}「${WORDS.tanuki[ch(o.s)]}」`, tanuki: true, char: ch(o.s), mv: 'cry', color: '#a55cff' }); snd.tanuki(); }, end: () => banner(null) }); }
    else if (o.e === 'kingHome' && o.g) { giantStep('off', o.s); banStep({ title: '巨大な大王が にげていった！', text: `${who}さん、大ピンチから だっしゅつ！`, char: ch(o.s), mv: 'cheer', color: '#b8f27a' }, 2200, () => { V.tanuki = -1; V.giant = 0; snd.cheer(); }); }
    else if (o.e === 'kingHome' && o.m) banStep({ title: 'ちび大王は おうちに帰った', text: `小さな手を ふりながら、帰っていきました。\n${who}さん「またね」`, tanuki: 'mini', mood: 'joy', char: ch(o.s), mv: 'wave', color: '#b8f27a' }, 2000, () => { V.tanuki = -1; V.mini = 0; snd.good(); });
    else if (o.e === 'kingHome') banStep({ title: '影の大王は 帰っていった', text: `${who}さん、ほっとひと安心。`, char: ch(o.s), mv: 'cheer', color: '#b8f27a' }, 1700, () => { V.tanuki = -1; snd.good(); });
    else if (o.e === 'block') banStep(o.k === 'lantern' ? { title: '影よけランタンが光った！', text: `大王は、${who}さんに近よれません。`, art: 'lantern', color: '#ffd45a' } : { title: '青りんごの精が守ってくれた！', text: `大王を追いはらって、精は帰っていきました。`, art: 'fairy', color: '#b8f27a' }, 2000, () => { nearby(o.s); if (o.k === 'fairy') V.fairy = -1; snd.fairy(); });
    // 巨大化（giant.js の画面いっぱいの場面 → くわしい札）
    else if (o.e === 'omen' && E.minis(s)) banStep({ tag: 'いやな けはい…', title: '大王の ようすが\nへんだぞ！', text: `体が、ふくらんだり ちぢんだり……\n次の${who}さんの番のおわりに、\nなにかが起きるかもしれません。`, tanuki: true, char: ch(o.s), mv: 'cry', color: '#c0407a' }, 2400, () => { nearby(o.s); snd.beat(); });
    else if (o.e === 'omen') banStep({ tag: 'いやな けはい…', title: '大王の体が\nふくらみはじめた！', text: `このままだと、次の${who}さんの番のおわりに\n「巨大化」するかもしれません。`, tanuki: true, char: ch(o.s), mv: 'cry', color: '#c0407a' }, 2400, () => { nearby(o.s); snd.beat(); });
    else if (o.e === 'giantOn') { giantStep('on', o.s); banStep({ tag: `これから ${o.n}回 大あばれ！`, title: '影の大王が 巨大化！', text: `大王「${WORDS.king.on}」\n${c.name}「${WORDS.giant[ch(o.s)]}」\n\n次の番から、番のおわりに 大あばれします。\n人のいるマスを通れば、うつせます。`, tanuki: 'big', char: ch(o.s), mv: 'cry', color: '#e0305e' }, 4200, () => { V.tanuki = o.s; V.giant = o.n; V.big = true; key = ''; }); }
    // ちび大王（変身の場面は、とちゅうまで巨大化と同じ）
    else if (o.e === 'miniOn') { giantStep('mini', o.s); banStep({ tag: `これから ${o.n}回 ちょっかい`, title: '大王が\nちび大王に なった！', text: `大王「${WORDS.mini.on}」\n${c.name}「${WORDS.chibi[ch(o.s)]}」\n\n番のおわりに、小さなちょっかいを 出します。\nいいことが あるかも？`, tanuki: 'mini', mood: 'n', char: ch(o.s), mv: 'cheer', color: '#ff9fe0' }, 4000, () => { V.tanuki = o.s; V.mini = o.n; V.big = false; key = ''; }); }
    else if (o.e === 'mini') { const [title, text, mood, mv, se] = miniText(o, who); if (o.k === 'walk') walkTo = o.to; banStep({ tag: o.left ? `ちび大王　あと${o.left}回` : 'ちび大王　これで さいご', title, text: `大王「${WORDS.mini[o.k]}」\n${text}`, tanuki: 'mini', mood, char: ch(o.s), mv, color: '#ff9fe0' }, 2800, () => { nearby(o.s); V.mini = o.left; se(); key = ''; }); }
    else if (o.e === 'miniOff') banStep({ title: '大王が\nもとの大きさに もどった', text: o.k === 'none' ? 'だれにも つけずに、帰っていきました。' : `大王「${WORDS.mini.off}」\nまだ ${who}さんに ついています。`, tanuki: true, char: ch(o.s), mv: 'idle', color: '#a55cff' }, 2400, () => { V.mini = 0; if (o.k === 'none') V.tanuki = -1; snd.tanuki(); key = ''; });
    else if (o.e === 'giant') { const g = giantText(o, who, pn, sn); if (o.k === 'leap') leapTo = o.to; giantStep(o.k, o.s, { title: g.title, hits: o.hits, n: (o.ids || o.cards || []).length, town: o.town, own: E.ownly(s) });
      if (o.k === 'wheel') step({ move: true, dur: 1500, start: () => { camMode = 'all'; snd.magic(); V.tok.forEach(q => { q.from = { x: q.x, y: q.y }; q.moving = true; q.ride = null; }); }, update: u => { const e = u * u * (3 - 2 * u); V.tok.forEach((q, i) => { const b = M.nodes[o.to[i]]; q.x = mix(q.from.x, b.x, e); q.y = mix(q.from.y, b.y, e); q.lift = Math.sin(u * Math.PI) * 90; }); }, end: () => { V.tok.forEach(q => { q.moving = false; q.lift = 0; }); camMode = 'follow'; } });
      tapWait = Math.max(tapWait, o.k === 'wheel' || (o.k === 'parade' && !o.town && me >= 0) ? 1 : 0);
      banStep({ tag: o.left ? `大あばれ！ あと${o.left}回` : '大あばれ！ これで さいご', title: g.title, text: `大王「${WORDS.king[o.k]}」\n${g.text}`, tanuki: 'big', char: ch(o.s), mv: o.k === 'magic' ? 'cheer' : 'cry', color: o.k === 'magic' ? '#ff8fd8' : '#e0305e' }, 3600, () => { nearby(o.s); V.giant = o.left; V.big = true; key = ''; }); }
    else if (o.e === 'giantNear') { tapWait = o.ch.some(([i]) => mine(i)) ? 2 : tapWait; banStep({ title: 'まきぞえ！', text: '近くにいた人も、ふっとばされた！\n' + o.ch.map(([i, v]) => `${label(i)}さん ${money(v)}`).join('\n'), tanuki: 'big', color: '#e0305e' }, 2400, () => { quakeUI(6); snd.stomp(1); }); }
    else if (o.e === 'giantStop') { giantStep('stop', o.s, { title: 'お守りが 光った！' }); banStep({ tag: o.left ? `あと${o.left}回` : 'これで さいご', title: '大あばれを ふせいだ！', text: `大王「${WORDS.king.stop}」\n${who}さんは 守られました。`, char: ch(o.s), mv: 'cheer', color: '#b8f27a' }, 2400, () => { V.giant = o.left; snd.good(); key = ''; }); }
    else if (o.e === 'giantOff') { giantStep('off', o.s); banStep({ title: '大王が\nもとの大きさに もどった', text: `大王「${WORDS.king.off}」\n` + (o.k === 'none' ? 'だれにも つけずに、帰っていきました。' : `でも、まだ ${who}さんに ついています。`), tanuki: true, char: ch(o.s), mv: 'cheer', color: '#ffb27a' }, 2600, () => { V.giant = 0; V.big = false; if (o.k === 'none') V.tanuki = -1; key = ''; }); }
    else if (o.e === 'prank') {
      let title = '影の大王の いたずら', text = '', art = null;
      if (o.k === 'gift') { title = '影の大王の 気まぐれ？'; text = `王冠の宝石を1つ、くれました。\n+${fmt(o.v)}`; } else if (o.k === 'big') { title = '大王が 巨大化！'; text = `町の音と光を まるのみ！\n弁償は${who}さん。\n−${fmt(o.v)}`; } else if (o.k === 'card') text = `「${E.CARDS[o.card].name}」を のみこんじゃった！`; else if (o.k === 'sell') text = `「${pn(o.id)}」を勝手に半額で売っちゃった！\n+${fmt(o.v)}`;
      else if (o.k === 'magic') { title = '夢の国の魔法'; text = '魔法の光がまぶしくて、\n大王は いたずらできません。'; art = 'wand'; } else if (o.k === 'blow') { title = '大王の たつまき！'; text = `${who}さんを、${sn(o.to)}駅まで ふきとばした！`; } else if (o.k === 'trap') { title = '大王が 影マスをしかけた！'; text = `目的地のまわりのマス${o.ids.length}つが、影マスに。\nふむと、お金をとられます。`; }
      else if (o.k === 'tax') { title = '大王の 年貢とりたて'; text = `持っているお金の1割を とられた！\n−${fmt(o.v)}`; } else if (o.k === 'lv') text = `「${pn(o.id)}」が、1だん小さくなっちゃった…`; else if (o.k === 'lace') { title = 'くつひもを むすばれた！'; text = `くつひもどうしを むすばれて、よちよち歩き。\n次の${who}さんの番は、\nさいころが 1か2に なります。`; } else if (o.k === 'feast' && o.own) { title = '大王の 大えんかい'; text = `ごちそうを 山ほど注文！\nお代は、ぜんぶ ${who}さんもち。\n−${fmt(o.v)}`; } else if (o.k === 'feast') { title = '大王の 大えんかい'; text = `みんなも巻きこまれた！\n${who}さんの払いは −${fmt(o.v)}`; } else text = `${who}さんの名前で、\n${WORDS.waste[o.thing % WORDS.waste.length]}！\n−${fmt(o.v)}`;
      banStep(art ? { tag: `${who}さんに いたずら…`, title, text, art, color: '#ffb0ec' } : { tag: `${who}さんに いたずら！`, title, text, tanuki: o.k === 'big' ? 'big' : true, char: o.k === 'big' ? null : ch(o.s), mv: o.k === 'gift' ? 'cheer' : 'cry', color: '#a55cff' }, 3000, () => { nearby(o.s); V.big = o.k === 'big'; if (V.big) kingShow(true); if (art) snd.magic(); else if (o.k === 'trap') snd.trap(); else snd.tanuki(); });
    }
    else if (o.e === 'trapHit') banStep({ title: '影マスを ふんだ！', text: `${who}さんは、大王のわなにかかりました。`, tanuki: true, color: '#a55cff' }, 2000, () => { nearby(o.s); snd.trap(); });
    else if (o.e === 'fairy') banStep({ title: '青りんごの精が やってきた！', text: `${who}さんに、3回 おくりものをくれます。\n影の大王も、1回 追いはらってくれます。`, art: 'fairy', color: '#b8f27a' }, 2400, () => { nearby(o.s); V.fairy = o.s; if (V.tanuki === o.s) V.tanuki = -1; snd.fairy(); });
    else if (o.e === 'fairyGift') { const text = o.k === 'money' ? `おこづかいをくれました。 +${fmt(o.v)}` : o.k === 'card' ? 'カードを1枚くれました。' : o.k === 'half' ? '次に買う物件が、半額になります。' : 'お店を1だん大きくしてくれました。'; if (mine(o.s)) banStep({ title: '青りんごの精の おくりもの', text, art: 'fairy', color: '#b8f27a' }, 1700, () => { nearby(o.s); snd.fairy(); }); else step({ dur: 700, start: () => { nearby(o.s); toast(`青りんごの精が ${who}さんに おくりもの`); snd.fairy(); } }); }
    else if (o.e === 'fairyBye') step({ dur: 500, start: () => { V.fairy = -1; toast('青りんごの精は 帰っていきました'); } });
    else if (o.e === 'mystery') step({ dur: 700, start: () => { nearby(o.s); toast('ふしぎマス！ 何かが起きる…'); snd.quest(); } });
    else if (o.e === 'note') banStep({ title: o.title, text: o.text + (o.with != null ? `\n${who}さんと ${label(o.with)}さんへ` : ''), char: o.who != null ? o.who : o.art ? null : ch(o.s), mv: o.mv || (o.tone === 'bad' ? 'cry' : o.tone === 'good' ? 'cheer' : 'think'), art: o.art === 'king' ? null : o.art, tanuki: o.art === 'king', color: TONE[o.tone] || '#8fd3ff' }, 2600, () => { nearby(o.s); (o.tone === 'bad' ? snd.bad : o.tone === 'good' ? snd.good : snd.magic)(); });
    else if (o.e === 'game' && GAMES[o.k][1]) { tapWait = Math.max(tapWait, me >= 0 ? 1 : 0); banStep({ tag: `${o.who.length}人で 対戦ミニゲーム！`, title: GAMES[o.k][0], text: `${GAMES[o.k][1]}\n（${who}さんが勝つと 賞金1.5倍）`, art: 'game', color: '#ff8a3e' }, 3000, () => { nearby(o.s); snd.versus(); }); }
    else if (o.e === 'game') banStep({ title: 'ミニゲーム！', text: GAMES[o.k][0] + `\n${who}さんが 挑戦します。`, art: 'game', color: '#7ae8a0' }, 1800, () => { nearby(o.s); snd.quest(); });
    else if (o.e === 'saigai') { saigaiStep(o); tapWait = o.ch.some(([i]) => mine(i)) || o.here.some(mine) ? 2 : 1; for (const [i, to] of o.go) blown.add(i + '/' + to); banStep({ tag: '自然災害', title: DISNAME[o.k][0], text: saigaiText(o), char: o.here.length ? ch(o.here[0]) : 6, mv: o.here.length || o.ch.length ? 'cry' : 'cheer', color: '#7fb2ff' }, 3600, snd.minus); }
    else if (o.e === 'lastyear') { tapWait = me >= 0 ? 2 : 0; banStep({ tag: 'さいごの1年', title: '大逆転チャンス！', text: '前の年の決算で 下の人ほど、カードと\n目的地の賞金がふえる！\n' + [3, 2, 1].map(n => `${n + 1}位 ${label(o.od[n])}さん：カード${n}枚・賞金${o.mul[n]}倍`).join('\n') + `\n1位の${label(o.od[0])}さんは、にげきれるか！？`, char: ch(o.od[3]), mv: 'jump', color: '#ff5f8d' }, 4600, snd.sprint); }
    else if (o.e === 'finduel') banStep({ tag: '旅の さいごの3月', title: '最後の大勝負！', text: `${o.who.length}人で「${GAMES[o.k][0]}」\n${GAMES[o.k][1]}\nいま苦しい人ほど、勝った時の賞金が大きい！`, art: 'game', color: '#ff5f8d' }, 4200, () => { cue('sprint', 8); snd.sprint(); });
    else if (o.e === 'guess') { const m = mine(o.next); tapWait = 0; banStep({ title: `${who}さん「${o.x}」`, text: `${o.up ? 'もっと 上！ ▲' : 'もっと 下！ ▼'}\n${o.lo === o.hi ? `のこりは ${o.lo} だけ！` : `${o.lo}〜${o.hi} のどれか`}\n次は ${m ? 'あなた！' : label(o.next) + 'さん'}`, char: ch(o.s), mv: 'think', color: o.up ? '#ff8a3e' : '#8fd3ff' }, 1700, () => { nearby(o.s); snd.trap(); }); }
    else if (o.e === 'pull') { const m = mine(o.next); tapWait = 0; banStep({ title: 'セーフ！', text: `${who}さんの りんごは、ふつうの りんご。\nのこり ${o.left}こ\n次は ${m ? 'あなた！' : label(o.next) + 'さん'}`, char: ch(o.s), mv: 'cheer', color: '#8fe06a' }, 1500, () => { nearby(o.s); snd.good(); }); }
    else if (o.e === 'draw' && o.k === 'fast') { tapWait = 0; banStep({ title: 'だれも 当たらなかった！', text: `こたえは「${M.nodes[o.st].name}」でした。\n次の問題へ！`, vs: { k: 'fast', x: o.x, picks: o.picks, who: o.who, win: [] }, color: '#8fd3ff' }, 2800, snd.bad); }
    else if (o.e === 'draw') { tapWait = 0; banStep({ title: 'みんな かぶった！', text: 'もう1回 えらびなおし！', vs: { picks: o.picks, who: o.who, win: [] }, color: '#8fd3ff' }, 2400, snd.bad); }
    else if (o.e === 'duel') { const x = duelText(o); tapWait = me >= 0 && !s.seats[me].away ? 2 : 0; banStep(Object.assign(x, { tag: o.fin ? '最後の大勝負' : '対戦の けっか', vs: o, color: '#ffe27a' }), 4000, () => { roll(1.2, 0.06); setTimeout(o.win.length ? snd.win : snd.bad, 1300); }); }
    else if (o.e === 'quiz') banStep({ title: o.ok ? 'せいかい！' : 'ざんねん…', text: `「${o.text}」は\n${sn(o.st)}（${M.nodes[o.st].area}）でした！` + (o.ok ? '' : `\n（こたえは ${sn(o.pick)}）`), char: ch(o.s), mv: o.ok ? 'cheer' : 'cry', color: o.ok ? '#8fe06a' : '#b9a8ff' }, 2300, () => { nearby(o.s); (o.ok ? snd.good : snd.bad)(); });
    else if (o.e === 'quizEnd') banStep({ title: o.ok === 3 ? '3問とも せいかい！' : `3問中 ${o.ok}問 せいかい`, text: `${o.ok === 3 ? '日本ものしり博士です！\n' : ''}賞金 ${fmt(o.v)}`, art: 'coin', color: '#ffe27a' }, 2000, o.ok > 1 ? snd.good : snd.magic);
    else if (o.e === 'score') banStep({ title: o.k === 'slot' ? (o.score === 100 ? '3つ そろった！！' : o.score === 60 ? '2つ そろった！' : 'そろわなかった…') : `${o.score / 20}回 成功！`, text: `${who}さん\n賞金 ${fmt(o.v)}`, char: ch(o.s), mv: o.score >= 60 ? 'cheer' : 'think', color: '#7ae8a0' }, 2200, () => { nearby(o.s); (o.score >= 80 ? snd.win : snd.good)(); });
    else if (o.e === 'fly' && !o.k && blown.delete(o.s + '/' + o.to)) step({ move: true, dur: 1900, start: () => { nearby(o.s); snd.wind(); const q = V.tok[o.s]; q.from = { x: q.x, y: q.y }; q.moving = true; }, update: u => { const q = V.tok[o.s], b = M.nodes[o.to], e = u * u * (3 - 2 * u), r = Math.sin(u * Math.PI); q.x = mix(q.from.x, b.x, e) + Math.sin(u * 22) * 34 * r; q.y = mix(q.from.y, b.y, e); q.lift = r * 170; }, end: () => { const q = V.tok[o.s]; q.moving = false; q.lift = 0; snd.stomp(0); } });   // たつまきに、くるくる飛ばされる
    else if (o.e === 'chest') { const w = o.all[o.pick]; banStep({ title: w === 'gold' ? 'お宝が ぎっしり！' : w === 'card' ? 'カードが入っていた！' : '影っこが 飛び出した！', text: `${who}さんがえらんだ箱の中は…`, chest: w, color: w === 'imp' ? '#a55cff' : '#ffe27a' }, 2400, () => { snd.chest(); if (w === 'imp') setTimeout(snd.bad, 500); }); }
    else if (o.e === 'hl') banStep(o.stop ? { title: 'ここで やめた！', text: `賞金 ${fmt(o.pot)} をもらいます。`, art: 'coin', color: '#ffe27a' } : o.win ? { title: `次の数は ${o.next}！ 当たり！`, text: `賞金が ${fmt(o.pot)} になりました。` + (o.n >= 5 ? '\n5回連続！ 完全制覇です！' : ''), art: 'coin', color: '#8fe06a' } : { title: `次の数は ${o.next}… はずれ！`, text: '賞金は、なくなってしまいました。', char: ch(o.s), mv: 'cry', color: '#ff8fa8' }, 2000, () => { (o.stop || o.win ? snd.good : snd.bad)(); });
    else if (o.e === 'stop') banStep({ title: `ぴったり度 ${o.score}点！`, text: (o.score >= 95 ? 'かんぺきな停車です！' : o.score >= 80 ? 'おしい！ いい腕前です。' : o.score >= 50 ? 'まずまずの停車でした。' : 'ホームから はみ出しちゃった…') + `\n賞金 ${fmt(o.v)}`, art: 'train', color: '#8fd3ff' }, 2200, () => { nearby(o.s); (o.score >= 80 ? snd.good : snd.brake)(); });
    else if (o.e === 'lot') banStep({ title: ['ざんねん、はずれ…', '4等 当たり！', '2等 大当たり！', '1等！！ 超大当たり！！'][o.k], text: o.k ? '宝くじが当たりました。' : '参加賞のティッシュ代をもらいました。', art: 'coin', char: o.k ? null : ch(o.s), mv: 'cry', color: o.k ? '#ffe27a' : '#b9c4ff' }, 1900, () => { (o.k >= 2 ? snd.cheer : o.k ? snd.good : snd.bad)(); });
    else if (o.e === 'steal') { if (mine(o.to)) banStep({ title: 'カードを とられた！', text: `${who}さんの どろぼう猫が、\n「${E.CARDS[o.card].name}」を持っていきました。`, char: ch(o.to), mv: 'cry', color: '#ff8fa8' }, 2000, snd.bad); else step({ dur: 900, start: () => { toast(`どろぼう猫が ${label(o.to)}さんの「${E.CARDS[o.card].name}」を とってきた`); snd.card(); } }); }
    else if (o.e === 'lose') { if (mine(o.s)) banStep({ title: 'カードを なくした…', text: `「${E.CARDS[o.card].name}」を なくしてしまいました。`, char: ch(o.s), mv: 'cry', color: '#ff8fa8' }, 2000, snd.bad); else step({ dur: 900, start: () => { toast(`${who}さんは「${E.CARDS[o.card].name}」を なくしてしまった`); snd.bad(); } }); }
    else if (o.e === 'stamp') { if (mine(o.s)) step({ dur: 500, start: () => { floatAt(o.s, 'スタンプ！', '#ff9db4'); toast(`${sn(o.st)}${M.nodes[o.st].dream ? '' : '駅'}のスタンプを押しました（${o.n}こめ）`); snd.stamp(); } }); }
    else if (o.e === 'rally') banStep({ title: `駅スタンプ ${o.n}こ 達成！`, text: `${who}さんに ごほうび。\n+${fmt(o.v)} と、カード1枚`, art: 'stamp', color: '#ff8fa8' }, 2200, () => { nearby(o.s); snd.cheer(); });
    else if (o.e === 'region') banStep({ title: `${o.area}を 制覇！`, text: `${who}さんは、${o.area}の駅を ぜんぶ回りました。\nごほうび +${fmt(o.v)}`, char: ch(o.s), mv: 'spin', color: '#ffe27a' }, 2600, () => { nearby(o.s); snd.mono(); });
    else if (o.e === 'sail') { if (mine(o.s)) step({ dur: 600, start: () => { floatAt(o.s, '乗船スタンプ！', '#8fd3ff'); toast(`乗船スタンプ ${o.n}こめ` + (o.lv ? `（${E.CLUB_NAME[o.lv]}会員）` : '')); snd.stamp(); } }); }
    else if (o.e === 'club') banStep({ title: `${E.CLUB_NAME[o.lv]}会員に なりました！`, text: `${who}さんは、クルーズ船に ${o.n}回 乗りました。\nお祝い +${fmt(o.v)} と、${o.lv === 4 ? '青りんごの精' : 'カード1枚'}`, art: 'club' + o.lv, color: CLUBCOL[o.lv] }, 2600, () => { nearby(o.s); snd.cheer(); });
    else if (o.e === 'again') { tapWait = 0; banStep({ title: 'もう1回！', text: `${who}さんの番が、もう一度きます。`, char: ch(o.s), mv: 'jump' }, 1300, () => { nearby(o.s); snd.good(); }); }
    else if (o.e === 'rest') { if (mine(o.s)) banStep({ title: '1回休み', text: 'この番は おやすみです。', char: ch(o.s), mv: 'cry', color: '#b9a8ff' }, 1300, () => { nearby(o.s); snd.sleep(); }); else step({ dur: 800, start: () => { nearby(o.s); toast(`${who}さんは 1回休みです`); snd.sleep(); } }); }
    else if (o.e === 'eco') step({ dur: 500, start: () => { if (!o.v) toast('景気が ふつうにもどりました'); snd.eco(o.v >= 0); key = ''; } });
    else if (o.e === 'fest') { const n = M.nodes[o.node], m = o.kind === 'm'; step({ dur: 3400, tap: 1, start: () => { V.look = o.node; camMode = 'look'; banner({ title: m ? `${n.name}で 青りんごのライブ！` : `${n.name}で 夢のパレード！`, text: `3か月のあいだ、${n.name}駅に止まると\nごほうびとカードがもらえます。` + o.ch.map(([i, v]) => `\n${label(i)}さん チケットの売り上げ +${money(v)}`).join(''), art: m ? 'note' : 'wand', color: m ? '#8fe06a' : '#ffb0ec' }); snd.cheer(); }, end: () => { banner(null); camMode = 'follow'; } }); }
    else if (o.e === 'festJoin') banStep({ title: o.kind === 'm' ? 'ライブに参加！' : 'パレードに参加！', text: `${who}さんは、会場で大もりあがり。\n+${fmt(o.v)} と、カード1枚`, char: ch(o.s), mv: 'dance' }, 2400, () => { nearby(o.s); cue('live', 5); snd.cheer(); });
    else if (o.e === 'festEnd') step({ dur: 300, start: () => toast('ライブ・パレードの期間が おわりました') });
    else if (o.e === 'sprint') banStep({ title: 'ラストスパート！', text: `最後の3か月は、目的地の賞金が2倍！\nいまの賞金 ${fmt(o.v)}`, color: '#ff5f8d', art: 'train' }, 2600, snd.sprint);
    else if (o.e === 'lv') { if (mine(o.s)) banStep({ title: 'お店が 大きくなった！', text: `「${pn(o.id)}」${stars(o.lv)}`, char: ch(o.s), mv: 'cheer', color: '#b8f27a' }, 1800, snd.lvup); else step({ dur: 800, start: () => { toast(`「${pn(o.id)}」が 大きくなりました${stars(o.lv)}`); snd.lvup(); } }); }
    else if (o.e === 'up') step({ dur: mine(o.s) ? 0 : 700, start: () => { V.money[o.s] -= o.cost; snd.lvup(); toast(`${who}さんが「${pn(o.id)}」を${o.lv > 2 ? LVNAME[o.lv] + 'に育てました' : '増築'}${stars(o.lv)}`); key = ''; } });
    else if (o.e === 'takeover') banStep({ title: 'のっとり成立！', text: `${who}さんが ${label(o.from)}さんの\n「${pn(o.id)}」を ${fmt(o.v)} で買い取りました。`, char: ch(o.s), mv: 'point', color: '#ffc93c' }, 2400, snd.buy);
    else if (o.e === 'news') banStep({ title: o.title, text: (o.text + '\n' + (o.to != null ? `${label(o.to)}さんへ` : o.all ? '' : o.ch.map(([i, v]) => `${label(i)}さん ${v > 0 ? '+' : ''}${money(v)}`).join('\n'))).trim(), color: '#8fd3ff', char: o.art ? null : o.who, tanuki: o.art === 'king', mv: 'dance' }, 3200, snd.news);
    else if (o.e === 'forced') banStep({ title: 'お金がたりない！', text: `${who}さんは、物件${o.ids.length}つを半額で手放しました。\n${o.ids.slice(0, 4).map(pn).join('、')}${o.ids.length > 4 ? ' など' : ''}`, color: '#ff4d62', char: ch(o.s), mv: 'cry' }, 2600, snd.minus);
    else if (o.e === 'buy') { const q = M.props[o.id]; step({ dur: mine(o.s) ? 0 : 650, start: () => { V.money[o.s] -= o.cost; snd.buy(); toast(`${who}さんが「${q.name}」を買いました`); key = ''; } }); if (o.mono) banStep({ title: `${sn(q.st)}を独占！`, text: `${who}さんの収益が、この駅は2倍になります。`, char: ch(o.s), mv: 'cheer', any: true }, 2400, snd.mono); }
    else if (o.e === 'bought') step({ dur: mine(o.s) ? 0 : 650, start: () => { V.money[o.s] -= o.cost; snd.buy(); toast(`${who}さんが カードを買いました`); key = ''; } });
    else if (o.e === 'sold') step({ dur: mine(o.s) ? 0 : 650, start: () => { V.money[o.s] += o.gain; snd.buy(); toast(`${who}さんが「${E.CARDS[o.card].name}」を ${fmt(o.gain)}で売りました`); key = ''; } });
    else if (o.e === 'shop') step({ dur: mine(o.s) ? 100 : 500, start: () => { nearby(o.s); shopHidden = false; } });
    else if (o.e === 'away') toast(who + 'さんは「おまかせ」中です');
    else if (o.e === 'back') toast(who + 'さんがもどりました');
    else if (o.e === 'settle') step({ dur: 1200, start: () => { banner({ title: `${o.year}年目の決算！`, text: '物件の収益が入ります。', color: '#ffe27a', art: 'coin' }); snd.settle(); }, end: () => { banner(null); finShown = false; } });
    else if (o.e === 'over') step({ dur: 100, start: () => { finShown = false; } });
  }
  s.out = []; key = '';
  if (!busy()) syncV();                              // 絵にする物が何もない出来事（番を終える等）でも、番の表示を進める
}

// ---------- 出来事を進める ----------
const POPS = ['shop', 'hand', 'settle', 'fin', 'menu', 'help', 'ask', 'sure', 'solo', 'tv'];
function reset() { routeAt = null; shinAt = null; room = ROOM.fresh(); pos = 0; pred = []; sentQ = -1; sentN = -1; pick = null; thinkQ = ''; finShown = false; shopHidden = false; clearSteps(); camMode = 'follow'; cam.ready = false; lastPhase = ''; for (const x of POPS) $(x).classList.remove('on'); }
// 「おまかせ」からもどる合図 [番, 席, 'z']：決まりの版27からは「旅の番（S.q）がいくつの所でもどるか」を合図に持たせる。
//   コンピューターが代わりにした操作は記録に残らないので、前は「人の操作を待つ所」まで合図が後回しになり、ひとり旅（ほかは全員コンピューター）では、旅のおわりまで戻れなかった。
//   版27からは、記録を流し直す時も「旅の番がその数になった所」で合図を入れる（どの端末でも、開き直しても、同じ所）。前の版で作った部屋は、前の受け取り方のまま。
const BACKX = 27, backAt = (ev, s) => !!s && s.cfg.v >= BACKX && Array.isArray(ev) && typeof ev[0] === 'number' && ev[0] > 0 && ev[2] === 'z' && s.q >= ev[0];
let autoN = 0, autoQ = 0, backWait = 0;   // autoN＝最後に記録を1つ読んでから、代わりの操作をいくつ進めたか。autoQ＝その最後の1つの前の「旅の番」。backWait＝もどる合図を出して、返事を待っている
const goBack = () => { const s = S(), v = s.cfg.v >= BACKX; if (v) backWait = now(); act([v ? s.q : 0, me, 'z'], false); };
function catchUp() { while (pos < link.log.length) { if (S()) { let a; while (!backAt(link.log[pos], S()) && (a = E.auto(S()))) if (!E.apply(S(), a)) break; S().out = []; } ROOM.feed(room, link.log[pos++]); } if (S()) S().out = []; clearSteps(true); syncV(); thinkQ = ''; key = ''; autoN = 0; }
function rebuild() { room = ROOM.fresh(); pos = 0; pred = []; catchUp(); sentQ = -1; sentN = -1; pick = null; }
function stamp(ev) { const s = S(); if (screen !== 'game' || !s) return; const i = s.seats.findIndex(x => x.id === ev[1]); if (i >= 0 && WORDS.stamps[ev[2]]) { toast(`${label(i)}：${WORDS.stamps[ev[2]]}`); floatAt(i, WORDS.stamps[ev[2]], '#fff36a'); snd.card(); } }
function pump() {
  if (screen !== 'lobby' && screen !== 'game') return; const t = now();
  while (pred.length && pos < link.log.length) { const ev = link.log[pos]; if (ev[0] === 'M') { stamp(ev); pos++; continue; } if (ROOM.same(ev, pred[0])) { pred.shift(); pos++; } else { rebuild(); break; } }
  if (link.log.length - pos > 9 && !link.local) catchUp();
  if (screen === 'game') tickSteps();
  if (screen === 'game' && !pred.length && pos < link.log.length && backAt(link.log[pos], S())) {   // もどる合図は、演出のとちゅうでも、すぐ入れる
    backWait = 0; if (autoN && autoQ >= link.log[pos][0]) { rebuild(); key = ''; return; }           // この端末が先に進みすぎていたら、記録から流し直して、もどる所をそろえる
    ROOM.feed(room, link.log[pos++]); autoN = 0; thinkQ = ''; show(); return;
  }
  if (busy() || (document.hidden && link.local)) return;
  const s = S(), a = s && screen === 'game' ? E.auto(s) : null;
  if (a) {
    if (backWait && t - backWait < 8000) return;      // もどる合図の返事を待つあいだは、代わりの操作を進めない
    const k = s.q + '/' + a[1] + '/' + a[2]; if (thinkQ !== k) { thinkQ = k; thinkAt = t + (a[2] === 'n' ? 0 : a[2] === 'e' || a[2] === 'b' || a[2] === 'u' ? 260 : a[2] === 'k' || a[2] === 'g' || a[2] === 'd' ? 1100 : 650) * (quick() ? 0.4 : 1); }
    if (t >= thinkAt) { const q0 = s.q; if (E.apply(s, a)) { autoN++; autoQ = q0; show(); } thinkQ = ''; }
  } else if (!pred.length && pos < link.log.length) { const ev = link.log[pos++]; if (ev[0] === 'M') stamp(ev); else { autoN = 0; const had = !!S(); ROOM.feed(room, ev); if (!had && S()) begin(); if (S() && screen === 'game') show(); } }
}
function act(ev, predict) {                          // 自分の操作。1人で決められる場面では、返事を待たずに先に進めて見せる
  if (link.local) { link.send(ev); return; }
  if (predict && S() && !pred.length && pos >= link.log.length) { const c = S(); if (E.apply(c, ev)) { pred.push(ev); show(); } } link.send(ev);
}
function play(k, a, b) {
  const s = S(); if (!s || me < 0 || busy()) return; const mark = s.q + '/' + k; if (sentQ === mark || (sentN === s.q && now() - sentT < 6000)) return; sentN = s.q; sentT = now(); const ev = [s.q, me, k]; if (a != null) ev.push(a); if (b != null) ev.push(b); sentQ = mark; pick = null; key = '';
  act(ev, k !== 'n' && k !== 'd');
}

// ---------- 画面の大きさとカメラ ----------
const cv = $('cv'), g = cv.getContext('2d'), fv = $('fx'), f = fv.getContext('2d'); let W = 0, H = 0, D = 1, L = null, UI = 1;
const cam = { x: 0, y: 0, z: 1, ready: false }; let camMode = 'follow', manual = null, lastPhase = '';
const big = window.matchMedia ? matchMedia('(min-width:700px) and (min-height:600px) and (any-pointer:coarse)') : null;
function size() {
  W = innerWidth; H = innerHeight; UI = big && big.matches ? (H <= 800 ? 1.25 : 1.45) : 1; D = Math.min(devicePixelRatio || 1, 3); if (W * H * D * D > 4.2e6) D = Math.sqrt(4.2e6 / (W * H)); for (const c of [cv, fv]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
  const p = getComputedStyle($('safe')), T = parseFloat(p.paddingTop) || 0, R = parseFloat(p.paddingRight) || 0, B = parseFloat(p.paddingBottom) || 0, Lf = parseFloat(p.paddingLeft) || 0, tall = H >= W;
  const put = (id, x, y, w, h) => { const e = $(id).style; e.left = x / UI + 'px'; e.top = y / UI + 'px'; if (w != null) e.width = w / UI + 'px'; if (h != null) e.height = h / UI + 'px'; };
  if (tall) {
    const w = Math.min(W, 620 * UI), x = (W - w) / 2, top = 42 * UI, pl = 68 * UI, ph = 132 * UI;
    put('top', x, T + 2, w, top); put('players', x, T + top + 4, w, null); put('panel', x, H - B - ph, w, ph); put('zoom', W - R - 58 * UI, T + top + pl + 14 * UI);
    L = { view: [0, T + top + pl + 6, W, H - B - T - top - pl - 6 - ph * 0.82] };
  } else {
    const w = clamp(W * 0.4, 280, 330 * UI), x = W - R - w;
    put('top', x, T + 4, w, 42 * UI); put('players', x, T + 50 * UI, w, null); put('panel', x, T + 122 * UI, w, H - T - B - 122 * UI); put('zoom', x - 60 * UI, T + 8);
    L = { view: [Lf, T, x - Lf, H - T - B] };
  }
  key = ''; cam.ready = false;
}
addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 250));
const baseZ = () => clamp(Math.min(L.view[2], L.view[3]) / 280, 1, 1.9);            // いつもの拡大率（版11で、すこし大きめに）
const XS = M.nodes.map(n => n.x), YS = M.nodes.map(n => n.y), BOUND = [Math.min(...XS) - 240, Math.min(...YS) - 170, Math.max(...XS) + 420, Math.max(...YS) + 330];   // 全体図に入れる範囲：まわりの国（朝鮮半島・樺太・台湾）と北方領土まで
function fit(ids, pad, max) {
  const xs = ids.map(i => M.nodes[i].x), ys = ids.map(i => M.nodes[i].y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(max, (L.view[2] - pad) / Math.max(1, x1 - x0), (L.view[3] - pad) / Math.max(1, y1 - y0)) };
}
const TOUR = ['福井', '金沢', '東京', '舞浜', 'お城の広場', '仙台', '札幌', '京都', '大阪', '広島', '福岡', '那覇'].map(n => M.nodes[M.byName[n]]);   // 題名の画面で、日本じゅうをめぐる
function camera(dt) {
  const s = S(); let to;
  if (screen !== 'game' || !s) { const t = calm ? 0 : now() / 1000, k = Math.floor(t / 9) % TOUR.length, a = TOUR[k]; to = { x: a.x + Math.sin(t / 5) * 60, y: a.y + Math.cos(t / 7) * 40, z: 0.8 }; V.cx = W / 2; V.cy = H / 2; if (cam.ready && screen === 'title') { const kk = 1 - Math.exp(-dt * 0.9); cam.x = mix(cam.x, to.x, kk); cam.y = mix(cam.y, to.y, kk); cam.z = mix(cam.z, to.z, kk); return; } }
  else {
    const v = L.view; V.cx = v[0] + v[2] / 2; V.cy = v[1] + v[3] / 2;
    if (camMode === 'all') to = { x: (BOUND[0] + BOUND[2]) / 2, y: (BOUND[1] + BOUND[3]) / 2, z: Math.min(v[2] / (BOUND[2] - BOUND[0]), v[3] / (BOUND[3] - BOUND[1])) };
    else if (camMode === 'manual' && manual) to = manual;
    else if (camMode === 'dest' && V.dest >= 0) { const n = M.nodes[V.dest]; to = { x: n.x, y: n.y, z: baseZ() * 0.8 }; }
    else if (camMode === 'look' && V.look >= 0) { const n = M.nodes[V.look]; to = { x: n.x, y: n.y, z: baseZ() * 0.8 }; }
    else if (V.opts && V.tok[V.actor]) to = fit([V.tok[V.actor].at, ...V.opts], 110, baseZ());
    else { const p = V.tok[V.actor] || { x: 0, y: 0 }; to = { x: p.x, y: p.y, z: baseZ() }; }
  }
  if (!cam.ready) { Object.assign(cam, to); cam.ready = true; return; }
  const k = 1 - Math.exp(-dt * 7); cam.x = mix(cam.x, to.x, k); cam.y = mix(cam.y, to.y, k); cam.z = mix(cam.z, to.z, k);
}

// ---------- さいころの絵 ----------  1こだけの時は、目を見ればわかるので数字は出さない（2こ以上の合計と、新幹線の「◯駅先へ」だけ出す。前の版で作った部屋は「◯駅まで」）
let dice = null; const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
function drawDice() {
  if (!dice) return; const u = clamp((now() - dice.t0) / (quick() ? 350 : 700), 0, 1), n = dice.vals.length, z = Math.min(92 * UI, L.view[2] / (n + 1.2)), y = L.view[1] + L.view[3] * 0.4;
  dice.vals.forEach((val, i) => {
    const x = L.view[0] + L.view[2] / 2 + (i - (n - 1) / 2) * z * 1.2, face = u < 1 ? 1 + Math.floor((now() / 70 + i * 3) % 6) : val;
    f.save(); f.translate(x, y - Math.abs(Math.sin(u * Math.PI * 2)) * 40 * (1 - u)); f.rotate((1 - u) * (i % 2 ? -5 : 5)); f.fillStyle = 'rgba(0,0,0,.3)'; DR.rr(f, -z / 2 + 4, -z / 2 + 7, z, z, z * 0.2); f.fill(); const q = f.createLinearGradient(0, -z / 2, 0, z / 2); q.addColorStop(0, '#ffffff'); q.addColorStop(1, dice.shin ? '#d6efff' : '#f1ecdc'); f.fillStyle = q; DR.rr(f, -z / 2, -z / 2, z, z, z * 0.2); f.fill(); f.strokeStyle = dice.shin ? '#3fa9ff' : '#c9c4e6'; f.lineWidth = 3; f.stroke();
    for (const [a, b] of PIPS[face]) { f.fillStyle = face === 1 ? '#e8344f' : '#24307a'; f.beginPath(); f.arc(a * z * 0.26, b * z * 0.26, z * (face === 1 ? 0.13 : 0.085), 0, TAU); f.fill(); } f.restore();
  });
  if (u >= 1 && (dice.shin || n > 1)) DR.outlined(f, dice.shin ? (S() && E.shinExact(S()) ? `新幹線で ${dice.vals[0]}駅先へ！` : `新幹線で ${dice.vals[0]}駅まで！`) : `合わせて ${dice.vals.reduce((a, b) => a + b, 0)}！`, L.view[0] + L.view[2] / 2, y + z * 0.95, 30 * UI, dice.shin ? '#8ff0ff' : '#ffe27a');
}

// ---------- 大きな知らせの札 ----------
let banArt = null;
function banner(o) {
  const B = $('banner'); banArt = null; if (!o) { B.classList.remove('on'); return; }
  B.replaceChildren(); B.classList.remove('on'); B.style.setProperty('--c', o.color || (o.char != null ? CAST[o.char].col : '#ffe27a'));
  if (o.vs) { const w = 290, h = 124, c = el('canvas'), q = c.getContext('2d'), t0 = now(), cs = S().seats.map(x => x.char); c.width = w * 2; c.height = h * 2; c.style.width = w + 'px'; c.style.height = h + 'px'; B.append(c); banArt = t => { q.setTransform(2, 0, 0, 2, 0, 0); q.clearRect(0, 0, w, h); ASOBI.result(q, w, h, o.vs, cs, t, (now() - t0) / 1000); }; banArt(t0 / 1000); }
  const duo = !!o.tanuki && o.char != null; if (o.vs) { /* 上で描いた */ } else if (o.tanuki || o.char != null || o.card || o.art || o.chest) { const c = el('canvas'), huge = o.tanuki === 'big' && !!window.AOGIANT, w = duo ? (huge ? 220 : 176) : huge ? 180 : 130, h = huge ? 122 : 104, d = 2; c.width = w * d; c.height = h * d; c.style.width = w + 'px'; c.style.height = h + 'px'; B.append(c); const q = c.getContext('2d'), t0 = now(); banArt = t => { q.setTransform(d, 0, 0, d, 0, 0); q.clearRect(0, 0, w, h); const u = (now() - t0) / 1000; if (huge) AOGIANT.king(q, duo ? w * 0.36 : w / 2, h - 2, 0.94, t); if (huge && !duo) return; if (o.tanuki === 'mini') { AOGIANT.chibi(q, duo ? w * 0.29 : w / 2, h - 7, 1.12, t, o.mood); if (duo) HAI.who(q, o.char, w * 0.74, h - 5, 0.68, o.mv || 'idle', u, t, o.mv === 'cheer' || o.mv === 'wave' ? 'joy' : o.mv === 'cry' ? 'cry' : 'worry'); return; } if (duo) { if (!huge) DR.tanuki(q, w * 0.3, h - 5, 0.9, t, false); HAI.who(q, o.char, w * (huge ? 0.84 : 0.74), h - 5, huge ? 0.56 : 0.68, o.mv || 'idle', u, t, o.mv === 'cheer' ? 'joy' : o.mv === 'cry' ? 'cry' : 'worry'); } else if (o.tanuki) DR.tanuki(q, w / 2, h - 5, o.tanuki === 'big' ? 0.92 : 0.98, t, o.tanuki === 'big'); else if (o.chest) DR.chest(q, w / 2, h - 34, 1.35, clamp(u * 1.6 - 0.3, 0, 1), o.chest, t); else if (o.card) cardArt(q, w / 2, h / 2, t); else if (o.art && (o.char == null)) DR.art(q, o.art, w / 2, h / 2, 1, t); else HAI.who(q, o.char, w / 2, h - 5, 0.8, o.mv || 'idle', u, t, o.mv === 'cry' ? 'cry' : 'joy'); }; banArt(t0 / 1000); }
  if (o.tag) B.append(el('em', 'tag', o.tag)); B.append(el('h2', '', o.title)); if (o.text) B.append(el('p', '', o.text)); if (cur && cur.wait) B.append(el('small', 'tap', 'タップで次へ ▼')); void B.offsetWidth; B.classList.add('on');
}
// 大王が出る時：画面が暗くなって揺れ、下から大きくせり上がる
let kingOff = null;   // 出ている大王の大きな絵を、すぐ消す
function kingShow(big) {
  const c = el('canvas'), W = window.innerWidth, H = window.innerHeight, t0 = now(), dur = 1700, q = c.getContext('2d');
  c.width = W; c.height = H; c.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:99'; document.body.append(c);
  if (!calm && $('game').animate) $('game').animate(Array.from({ length: 14 }, (_, i) => ({ transform: `translate(${i % 2 ? 9 : -9}px,${i % 3 ? -6 : 6}px)` })).concat({ transform: 'none' }), { duration: 900 });
  const tick = setInterval(() => {
    const p = (now() - t0) / dur; if (p >= 1) { clearInterval(tick); c.remove(); kingOff = null; return; }
    const up = calm ? 1 : 1 - Math.pow(1 - Math.min(1, p * 2.2), 3), z = Math.min(W / 90, H / 125) * (big ? 1.15 : 0.95);
    q.clearRect(0, 0, W, H); q.globalAlpha = Math.min(1, p * 6) * Math.min(1, (1 - p) * 4); q.fillStyle = 'rgba(6,2,16,.86)'; q.fillRect(0, 0, W, H); DR.tanuki(q, W / 2, H * 0.5 + 50 * z + (1 - up) * H * 0.5, z, now() / 1000, big);
  }, 33);
  kingOff = () => { clearInterval(tick); c.remove(); kingOff = null; };
}
function cardArt(q, x, y, t) { q.save(); q.translate(x, y); q.rotate(Math.sin(t * 3) * 0.12); const gr = q.createLinearGradient(0, -44, 0, 44); gr.addColorStop(0, '#ffe07a'); gr.addColorStop(1, '#f0a81c'); q.fillStyle = gr; DR.rr(q, -32, -44, 64, 88, 9); q.fill(); q.strokeStyle = '#fff'; q.lineWidth = 4; q.stroke(); q.fillStyle = '#ff6b8b'; q.beginPath(); q.arc(0, 4, 17, 0, TAU); q.fill(); q.strokeStyle = '#7a4a10'; q.lineWidth = 3; q.beginPath(); q.moveTo(0, -12); q.lineTo(4, -24); q.stroke(); q.fillStyle = '#63c24a'; q.beginPath(); q.ellipse(12, -19, 10, 5, -0.4, 0, TAU); q.fill(); q.fillStyle = '#fff'; DR.star(q, -20 + Math.sin(t * 4) * 2, -30, 4, t); DR.star(q, 22, 30 + Math.cos(t * 4) * 2, 3, -t); q.restore(); }
$('banner').addEventListener('click', () => { if (skipStep()) snd.tap(); });
// 買い占めのお知らせは、表示の速さやだれの番かに関わらず、画面のどこを押しても消える（笠井さんの希望）。押した指で、下のボタンまで押してしまわないようにする
let ate = false; document.addEventListener('pointerdown', e => { ate = false; if (!cur || !cur.any || screen !== 'game') return; e.stopPropagation(); ate = true; if (skipStep()) { $('toast').classList.remove('on'); snd.tap(); } }, true);
document.addEventListener('click', e => { if (!ate) return; ate = false; e.stopPropagation(); e.preventDefault(); }, true);
document.addEventListener('click', e => { if (cur && cur.wait && e.target.closest && e.target.closest('#shop')) { e.stopPropagation(); e.preventDefault(); if (skipStep()) snd.tap(); } }, true);   // 窓の上に「タップで次へ」の札が出ている間は、窓のどこを押しても札が進む
// 上に出る細い知らせが、開いている窓（物件・カード売り場など）の「持っているお金」の行に重ならないように、出す高さをずらす（笠井さんの希望）
//   ① 窓の上にあきがあれば、そこへ  ② なければ、お金の行のすぐ上（窓の題名の所）へ  ③ それも無理なら、画面のいちばん下へ
function toastPlace(e) {
  e.style.top = '';
  const box = [...document.querySelectorAll('.pop.on .box')].pop(), sub = box && box.querySelector('h2 + p.c'); if (!sub || !document.elementsFromPoint) return;
  const h = e.offsetHeight, w = e.offsetWidth, cx = e.offsetLeft, y0 = e.offsetTop;
  const hit = (top, what) => [-0.3, 0, 0.3].some(dx => [3, h / 2, h - 3].some(dy => document.elementsFromPoint(cx + w * dx, top + dy).includes(what)));
  if (!hit(y0, sub)) return;
  let top = -1;
  for (let y = y0; y >= 4 && top < 0; y -= 6) if (!hit(y, box)) top = y;
  for (let y = y0; y >= 2 && top < 0; y -= 4) if (!hit(y, sub)) top = y;
  if (top < 0) top = window.innerHeight - h - 8;
  e.style.top = top + 'px';
}
let toastT = 0, toastI = 0;
function toast(t) {   // 出ているあいだに窓が開くこともあるので、消えるまで何度か場所を見直す
  const e = $('toast'); e.textContent = t; e.classList.add('on'); toastPlace(e); clearInterval(toastI); toastI = setInterval(() => toastPlace(e), 250);
  clearTimeout(toastT); toastT = setTimeout(() => { e.classList.remove('on'); clearInterval(toastI); }, 2400 * Math.max(1, hold()));
}

// ---------- 画面の部品を、今のようすに合わせる ----------
let avs = [];
function anim(w, h, draw) { const c = el('canvas'), d = 2 * (UI > 1 ? 1.5 : 1), q = c.getContext('2d'), one = t => { q.setTransform(d, 0, 0, d, 0, 0); q.clearRect(0, 0, w, h); draw(q, t); }; c.width = w * d; c.height = h * d; c.style.width = w + 'px'; c.style.height = h + 'px'; setTimeout(() => avs.push({ cv: c, draw: one }), 0); one(1); return c; }   // 動く小さな絵
function avatar(char, w, h, z, mv, eye) { const t0 = now(), c = anim(w, h, (q, t) => HAI.who(q, char, w / 2, h - 3, z, mv, (now() - t0) / 1000, t + char, eye)); c.style.width = c.style.height = ''; return c; }
const chips = [];
// 上の札の名前の色：キャラのイメージカラー（もとーきぃ＝黄緑／りょーちゃん＝オレンジ寄りの赤／みにぃ＝ピンク／ひろぱ＝ミント／みっきぃ＝赤／どなるどぅ＝黄色／べいまっくすー＝白）。人がつけた名前でも、キャラの色で出す
const NAMECOL = ['#b4f25e', '#ffa57c', '#ff9fd2', '#6fead2', '#ff5a70', '#ffe45e', '#ffffff'];
function playersUI() {
  const s = S(), B = $('players'), k = s.seats.map(x => x.char + label(s.seats.indexOf(x))).join(); if (B.dataset.k !== k) { B.dataset.k = k; B.replaceChildren(); chips.length = 0; s.seats.forEach((p, i) => { const d = el('button', 'pl'); d.type = 'button'; d.style.setProperty('--c', DR.COL[i]); d.style.setProperty('--n', NAMECOL[p.char] || '#dfe1ff'); const em = el('em'), n = el('div', 'n'), m = el('div', 'm'), a = el('div', 'a'); const kg = el('i', 'king', '大王'); d.append(kg, em, avatar(p.char, 30, 32, 0.27, 'idle', 'n'), n, m, a); d.addEventListener('click', () => { snd.tap(); owned(i); }); B.append(d); chips.push({ d, em, n, m, a, kg }); }); }
  s.seats.forEach((p, i) => { const c = chips[i]; c.d.classList.toggle('turn', V.actor === i); c.d.classList.toggle('king', V.tanuki === i); c.d.classList.toggle('giant', V.tanuki === i && V.giant > 0); c.d.classList.toggle('mini', V.tanuki === i && V.mini > 0); c.kg.textContent = V.giant ? '巨大' : V.mini ? 'ちび' : '大王'; c.n.textContent = label(i) + (i === me ? '★' : ''); c.m.textContent = money(V.money[i]); c.a.textContent = '物件' + E.count(s, i) + 'こ'; c.em.textContent = p.away ? '任' : p.cpu ? 'CP' : ''; });
}
// 巨大化の間：画面のふちが赤黒くゆれて、上の札のすぐ下に「あと何回あばれるか」を出したままにする
function gloomUI() {
  const on = screen === 'game' && (V.giant > 0 || V.mini > 0) && V.tanuki >= 0 && !!S() && S().phase !== 'settle' && S().phase !== 'over', b = $('giantbar'); $('gloom').classList.toggle('on', on && V.giant > 0); b.classList.toggle('mini', V.mini > 0); b.classList.toggle('on', on); if (!on) return;
  const r = $('players').getBoundingClientRect(), land = W > H && H <= 520; b.style.top = Math.round(land ? H - b.offsetHeight - 8 : r.bottom + 5) + 'px';
  const k = V.tanuki + '/' + V.giant + '/' + V.mini + '/' + me + '/' + label(V.tanuki); if (b.dataset.k !== k) { b.dataset.k = k; b.replaceChildren(el('b', '', V.giant ? '大王 巨大化中' : 'ちび大王'), el('span', '', V.tanuki === me ? 'あなたに ついている' : label(V.tanuki) + 'さん'), el('em', '', `あと${V.giant || V.mini}回`)); }
}
const FLY = { air: '飛行機', sky: '空の旅パス', gate: 'どこでも改札' };
function sync() {
  if (screen === 'lobby') { lobby(); return; } const s = S(); if (!s) { if (screen === 'game') go('lobby'); return; } me = mySeat();
  const free = !busy(), my = me >= 0 && !s.seats[me].away && free, turnMine = my && s.turn === me && s.phase !== 'settle' && s.phase !== 'over' && s.phase !== 'duel', duelMine = my && E.duelOpen(s, me);   // 対戦は、番でない人も えらぶ
  const wk = s.q + '/' + s.turn + '/' + s.phase + '/' + s.seats.map((x, i) => x.ok || (s.phase === 'duel' && !E.duelOpen(s, i)) ? 1 : 0).join(''); if (wk !== waitKey) { waitKey = wk; waitAt = now(); }
  // 番の合図は、前の人の演出がおわって、自分のボタンが出た時に鳴らす（その番で1回だけ）。前は、演出のとちゅうで番が切りかわるので、ほとんど鳴っていなかった
  if (turnMine && s.phase === 'turn') { const ck = s.seed + '/' + s.year + '/' + s.mi + '/' + s.turn; if (ck !== cueKey) { cueKey = ck; snd.turn(); } }
  if (free && s.phase === 'move' && s.turn === V.actor) {
    V.opts = s.opts.map(o => o.to); V.optKind = s.fly; if (turnMine && (pick == null || !V.opts.includes(pick))) pick = hint(); const o = s.opts.find(o => o.to === (turnMine ? pick : null)); V.pick = turnMine ? pick : null; V.path = o && (!s.fly || s.fly === 'shin') ? o.path : null;
  } else { V.opts = null; V.optKind = null; V.pick = null; if (free) V.path = null; }
  const late = now() - waitAt > 60000;
  const k = [s.q, s.phase, s.turn, free, pick, sentQ, late, me, me >= 0 && s.seats[me].away, shopHidden, V.money.join(), V.actor, V.mi, V.year, V.dest, camMode, s.eco, s.fest && s.fest.node, s.seats.map((x, i) => x.away + '' + x.ok + x.cpu + (s.phase === 'duel' && E.duelOpen(s, i))).join()].join('|'); if (k === key) return; key = k;
  playersUI();
  const cd = $('cDate'); cd.replaceChildren(el('b', '', String(V.year)), '年目 ', el('b', '', String(MONTHS[V.mi])), '月'); if (V.year === s.cfg.years && V.mi >= 9) cd.append(el('i', 'hot', '2倍')); else if (s.eco) cd.append(el('i', s.eco > 0 ? 'up' : 'down', s.eco > 0 ? '好景気' : '不景気'));
  const n = M.nodes[V.dest], dd = DI(V.dest)[V.tok[V.actor].at]; $('cDest').replaceChildren('目的地 ', el('b', '', n.name), el('small', '', dd ? `あと${dd}マス` : '到着'));
  $('zAll').classList.toggle('on', camMode === 'all');
  // 「おまかせ」中は、下のらんに「もどって自分で遊ぶ」を出したままにする（演出の間も消さない・作り直さない。作り直すと、押したはずの指が空振りする）
  const say = $('say'), A = $('act'), awayMe = me >= 0 && s.seats[me].away && s.phase !== 'over', keep = awayMe && A.classList.contains('away'); if (!keep) { say.replaceChildren(); A.replaceChildren(); } A.classList.toggle('away', awayMe);
  const add = (cls, text, fn, off) => { const b = btn(cls, text, fn); b.disabled = !!off; A.append(b); return b; };
  const shopMine = me >= 0 && !s.seats[me].away && s.turn === me && s.phase === 'shop';   // 買った直後の短い演出の間も、お店の窓は出したままにする
  if (!shopMine || shopHidden) $('shop').classList.remove('on');
  if (s.phase !== 'turn' || !turnMine) { $('hand').classList.remove('on'); $('sure').classList.remove('on'); }
  if (((s.phase !== 'pick' && s.phase !== 'game') || !turnMine) && !duelMine) { $('ask').classList.remove('on'); stopRun = null; }
  if (s.phase !== 'settle') $('settle').classList.remove('on');
  if (s.phase !== 'over') $('fin').classList.remove('on');
  if (s.phase !== 'settle' && s.phase !== 'over') tvOff();
  if (awayMe) {
    if (!keep) { say.append('いまは コンピューターが代わりに進めています'); const b = add('main gold', 'もどって自分で遊ぶ', () => { goBack(); b.disabled = true; b.textContent = 'もどっています…'; setTimeout(() => { if (b.isConnected) { A.classList.remove('away'); key = ''; } }, 9000); }); }
    return;
  }
  if (!free) { if (cur && cur.wait) { say.append('画面をタップすると、次へ進みます'); add('main', '次へ', () => { skipStep(); }); } return; }
  if (s.phase === 'over') { if (!finShown) { finShown = true; finKeep(); ceremony(fin); } else if (!$('fin').classList.contains('on') && !$('tv').classList.contains('on')) { say.append('旅はおわりました'); add('sub', '地図を見る', () => {}); add('main', '最終結果を見る', fin); } return; }
  if (s.phase === 'settle') {
    if (!finShown) { finShown = true; if (newsOn(s)) news(settleView); else settleView(); }   // 最後の年のほかは、決算の前にニュースを流す（最後の年は、表彰式がその役目）
    if (me >= 0 && !s.seats[me].ok) { say.append('決算です'); add('main', '決算を見る', settleView); } else { const w = s.seats.map((x, i) => [x, i]).filter(([x]) => !x.ok && !x.cpu && !x.away).map(([, i]) => i); say.append(w.map(label).join('・') + 'さんを待っています…'); if (late) w.forEach(i => add('sub', label(i) + 'さんを おまかせに', () => act([0, i, 'a'], false))); }
    return;
  }
  if (s.phase === 'duel') {                            // 対戦ミニゲーム：えらぶ番の人には窓を出し、ほかの人は待つ
    if (duelMine) { askView(); say.append('対戦ミニゲーム中'); return; }
    const w = [0, 1, 2, 3].filter(i => E.duelOpen(s, i) && !isAuto(i)); say.append(E.TURN.includes(s.ask.kind) ? el('b', '', label(s.ask.at) + 'さんが 考えています') : w.length ? w.map(label).join('・') + 'さんを 待っています…' : '答えあわせです…');
    if (late && me >= 0) w.forEach(i => add('sub', label(i) + 'さんを おまかせに', () => act([0, i, 'a'], false))); return;
  }
  if (turnMine) {
    const p = s.seats[me], here = M.nodes[p.at];
    if (s.phase === 'turn') {
      say.append(el('b', '', 'あなたの番！ '), el('span', 'nb', p.slow ? '今回は、さいころの目が1か2です' : p.used || s.bus ? 'さいころを振ろう' : 'さいころか、カードを選んでね')); if (s.giant && s.tanuki === me) say.append(el('small', 'giantsay', '人のいるマスを通ると、大王をうつせます')); else if (s.back && s.back[me] > 1) say.append(el('small', 'giantsay', `大逆転チャンス：目的地の賞金が ${s.back[me]}倍！`));
      add('sub', `カード ${p.cards.length}まい`, handView, !p.cards.length);
      if (here.shin) add('sub ride', `新幹線 ${money(E.fare(s, 'shin'))}`, () => rideSure('shin'), p.money < E.fare(s, 'shin'));
      if (E.canBus(s, me)) add('sub ride', `${here.dream ? '舞浜' : '夢の国'}へ 直行便`, () => rideSure('bus'));
      if (E.canFly(s, p.at)) add('sub ride', `飛行機 ${money(E.fare(s, 'air'))}`, () => rideSure('air'), p.money < E.fare(s, 'air'));
      { const b = E.bigOn(s); if (b && p.money >= E.bigMin(b)) add('sub', '大事業に出資', bigView); }
      add('main', 'さいころを振る', () => play('r'));
    }
    else if (s.phase === 'move') {
      if (s.fly && s.fly !== 'shin') { say.append(el('b', '', FLY[s.fly] + 'で ひとっとび'), el('br'), '行き先：' + placeName(pick)); add('sub', '一覧から', destList); if (M.nodes[pick].type === 's') add('sub', '物件を見る', () => stationView(pick)); else if (M.nodes[pick].type === 'v') add('sub', 'カードを見る', () => sideView(pick)); add('main', 'ここへ飛ぶ', () => play('m', pick)); }
      else { const sum = s.dice.reduce((a, b) => a + b, 0); say.append(el('b', '', s.fly ? (E.shinExact(s) ? `新幹線で ちょうど${sum}駅先へ` : `新幹線で ${sum}駅まで進めます`) : `${sum}マス進めます`), el('br'), '行き先：' + placeName(pick)); const far = DI(s.dest)[p.at]; if (!s.fly && far < sum && !s.opts.some(o => o.to === s.dest)) say.append(el('small', '', `目的地は通りすぎます（ぴったり${far}で到着）`)); if (E.touches(s, me, pick, (s.opts.find(o => o.to === pick) || { path: [] }).path)) say.append(el('small', 'giantsay', p.shield > 0 ? '大王のいるマスを通ります（ランタンがふせぎます）' : s.fairy === me ? '大王のいるマスを通ります（青りんごの精が守ります）' : `気をつけて！ ${s.giant ? '巨大な' : ''}大王が ついてきます`)); add('sub', 'おすすめ', () => { pick = hint(); camMode = 'follow'; }); if (M.nodes[pick].type === 's') add('sub', '物件を見る', () => stationView(pick)); else if (M.nodes[pick].type === 'v') add('sub', 'カードを見る', () => sideView(pick)); add('main', pick === s.dest ? '目的地へ出発！' : 'ここに進む', () => play('m', pick)); }
    }
    else if (s.phase === 'shop') { if (!shopHidden) { shopView(); say.append('お買い物中'); } else { say.append(here.name + (here.type !== 's' || here.dream ? '' : '駅') + 'にいます'); add('sub', 'お店を見る', () => { shopHidden = false; }); add('main', '番をおわる', () => play('e')); } }
    else if (s.phase === 'pick' || s.phase === 'game') { askView(); say.append(s.phase === 'game' ? 'ミニゲーム中' : 'どれにするか えらんでね'); }
    return;
  }
  say.append(el('b', '', label(s.turn) + 'さんの番'), s.phase === 'pick' ? (s.ask && s.ask.kind === 'quiz' ? '（クイズに挑戦中）' : '（えらんでいます）') : s.phase === 'game' ? '（ミニゲーム中）' : '…');
  if (late && me >= 0 && !isAuto(s.turn)) add('sub', label(s.turn) + 'さんを おまかせに', () => act([0, s.turn, 'a'], false));
}
const hint = () => { const s = S(), a = E.think(Object.assign({}, s, { cfg: { years: s.cfg.years, level: 2, v: s.cfg.v } }), me); return a ? a[3] : s.opts[0].to; };
const KIND = { b: '青', r: '赤', c: 'カード', q: 'ふしぎ', g: 'あそび' };
function placeName(id) { const n = M.nodes[id], s = S(); if (n.type === 's') return n.name + (n.dream ? '' : '駅') + (id === s.dest ? '（目的地）' : ''); if (n.type === 'a' || n.type === 'v') return n.name; const trap = s.traps[id] ? '（影マス！）' : ''; if (n.cruise) return `クルーズ船の${KIND[n.type]}マス`; const d = DI(id); let best = null; for (const st of M.stations) if (!best || d[st.id] < d[best.id]) best = st; return `${best.name}の近くの${KIND[n.type]}マス${trap}`; }
function destList() {                                // 飛ぶ先を、一覧からえらぶ
  const s = S(), B = $('menuBox'), d = DI(s.dest), close = () => $('menu').classList.remove('on'); head(B, '行き先をえらぶ', '目的地に近い順です');
  const list = el('div', 'two'); for (const o of s.opts.slice().sort((a, b) => d[a.to] - d[b.to] || a.to - b.to)) { const n = M.nodes[o.to], it = el('div', 'item'), sp = el('span', '', n.name); it.style.setProperty('--c', o.to === s.dest ? '#ff5f8d' : '#8fd3ff'); sp.append(el('i', '', `${n.area}・${o.to === s.dest ? '目的地！' : `目的地まで ${d[o.to]}マス`}`)); it.append(sp, btn('main', 'ここ', () => { pick = o.to; key = ''; close(); })); list.append(it); } B.append(list);
  const r = el('div', 'row sticky'); r.append(btn('sub', 'とじる', close)); B.append(r); $('menu').classList.add('on'); B.scrollTop = 0;
}

// ---------- えらぶ窓と、ミニゲーム ----------
let stopRun = null;
function askView() {
  const s = S(), a = s.ask, B = $('askBox'); if (!a) return; const row = el('div', 'row'), art = (kind, w = 130, h = 100) => anim(w, h, (q, t) => DR.art(q, kind, w / 2, h / 2, 1, t)), go = (cls, text, x) => row.append(btn(cls, text, () => play('k', x)));
  if (a.kind === 'stop') { stopGame(B, a); $('ask').classList.add('on'); return; }
  if (ASOBI.has(a.kind)) { playGame(B, a); $('ask').classList.add('on'); return; }
  stopRun = null;
  if (a.kind === 'box') { head(B, 'なぞの箱を見つけた'); B.append(art('quest'), el('p', 'c', 'あけてみる？\nいい物かもしれないし、そうでもないかも…')); go('sub', 'そっとしておく', 1); go('main', 'あけてみる', 0); }
  else if (a.kind === 'wish') { head(B, 'ランプの精'); B.append(art('wand'), el('p', 'c', '「願いを1つ、かなえよう」')); go('main gold', 'お金がほしい', 0); go('main gold', 'カードを2枚', 1); go('main gold', 'お店を大きく', 2); }
  else if (a.kind === 'chest') {
    head(B, 'たからばこ えらび', '1つだけ あけられます。\nお宝・カード・影っこ のどれかが入っています。');
    const l = el('div', 'chests'); for (let i = 0; i < 3; i++) { const b = btn('chestb', '', () => play('k', i)); b.setAttribute('aria-label', `${i + 1}つめの箱`); b.append(anim(92, 86, (q, t) => DR.chest(q, 46, 52 + Math.sin(t * 5 + i * 2) * 2.5, 1.15, 0, null, t)), el('span', '', ['ひだり', 'まんなか', 'みぎ'][i])); l.append(b); } B.append(l);
  }
  else if (a.kind === 'hl') {
    head(B, '上か下か ばいばいゲーム', '次の数（1〜13）は、いまの数より上？ 下？\n当たるたびに賞金が2倍。はずれると0です。（5回まで）');
    const c = el('div', 'numcard', String(a.cur)); B.append(c, el('p', 'c pot', `いまの賞金 ${fmt(a.pot)}　${a.n}回 成功`)); go('main', '上！', 0); go('main', '下！', 1); if (a.n) go('sub', 'やめて もらう', 2);
  }
  else if (a.kind === 'quiz') {
    head(B, `ご当地クイズ　${a.n + 1}問目`, `いま ${a.ok}問 せいかい（ぜんぶで3問）\nこれで有名なのは、どの駅？`); B.append(el('p', 'c quizq', E.QUIZ[a.q].text)); row.classList.add('quizb'); a.opts.forEach((st, i) => go('main', M.nodes[st].name, i));
  }
  else if (a.kind === 'take') {
    head(B, 'のっとり契約書', 'どの物件を買い取りますか？（その物件の値段をはらいます）');
    const list = el('div', 'two'); a.ids.forEach((id, i) => { const pr = M.props[id], o = s.owner[id], it = el('div', 'item'), sp = el('span', '', pr.name + stars(s.lv[id])); it.style.setProperty('--c', DR.COL[o]); sp.append(el('i', '', `${M.nodes[pr.st].name}・${label(o)}さん・年の収益 ${money(E.yieldOf(s, me, pr))}`)); const b = btn('main', money(E.value(s, id)), () => play('k', i)); b.disabled = s.seats[me].money < E.value(s, id); it.append(sp, b); list.append(it); }); B.append(list);
  }
  B.append(row); $('ask').classList.add('on'); B.scrollTop = 0;
}
// 動きのあるミニゲームと、対戦（画面は asobi.js）。同じ問題の間は、窓を作り直さない
function playGame(B, a) {
  const q = S().q; if (stopRun && stopRun.q === q && stopRun.k === a.kind) return; const run = stopRun = { q, k: a.kind }, live = () => { const s = S(); return stopRun === run && !!s && s.q === q && s.ask && s.ask.kind === a.kind; };
  ASOBI.run(a.kind, { B, a, el, btn, anim, head, now, fmt: v => fmt(Math.round(v / 10) * 10), snd, char: S().seats[me].char, live, done: v => { if (live()) play('g', v); }, pick: v => { if (live()) play('d', v); } }); B.scrollTop = 0;
}
// ぴったり停車：行ったり来たりする電車を、ホームの★に合わせて止める
function stopGame(B, a) {
  if (stopRun && stopRun.q === S().q) return; const run = stopRun = { q: S().q, t0: now(), at: null }, w = 300, h = 120, target = 0.72, where = () => { const u = (now() - run.t0) / 1000; return 0.5 - 0.5 * Math.cos(u * 2.6 + Math.sin(u * 1.3) * 0.5); };
  head(B, 'ぴったり停車チャレンジ', `電車の先頭が ★に重なった時に ブレーキ！\nぴったりなら 賞金 ${fmt(a.base)}`);
  const msg = el('p', 'c pot', 'よーく ねらって…'), bt = btn('main', 'ブレーキ！', () => finish());
  const finish = () => { if (run.at != null || stopRun !== run) return; run.at = where(); const score = clamp(Math.round(100 - Math.abs(run.at - target) * 420), 0, 100); snd.brake(); msg.textContent = `ぴったり度 ${score}点！`; bt.disabled = true; setTimeout(() => { const s = S(); if (stopRun === run && s && s.phase === 'game' && s.q === run.q) play('g', score); }, 900); };
  B.append(anim(w, h, (q, t) => {
    const x = 26 + (w - 52) * (run.at != null ? run.at : where()), tx = 26 + (w - 52) * target; if (run.at == null && now() - run.t0 > 12000) finish();
    const sky = q.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#141a52'); sky.addColorStop(1, '#2b3a8c'); q.fillStyle = sky; DR.rr(q, 0, 0, w, h, 14); q.fill(); q.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 14; i++) q.fillRect((i * 67) % w, 8 + (i * 29) % 34, 1.6, 1.6); q.fillStyle = '#cfd6ff'; q.fillRect(tx - 40, 66, 44, 30); q.fillStyle = '#8f9be0'; q.fillRect(tx - 40, 66, 44, 4); q.fillStyle = '#ffe27a'; q.fillRect(tx - 2, 40, 4, 56); q.fillStyle = '#fff36a'; DR.star(q, tx, 34 - Math.abs(Math.sin(t * 4)) * 4, 10, 0);
    q.strokeStyle = '#3b2d22'; q.lineWidth = 6; q.beginPath(); q.moveTo(0, 99); q.lineTo(w, 99); q.stroke(); q.setLineDash([5, 6]); q.strokeStyle = '#f4e8c8'; q.lineWidth = 2.4; q.stroke(); q.setLineDash([]);
    DR.train(q, x - 46, 84, 0.85, run.at != null ? 0 : t);
  }), msg); const row = el('div', 'row'); row.append(bt); B.append(row); B.scrollTop = 0;
}

// ---------- 買い物・カード・持ち物 ----------
const head = (B, title, text) => { B.replaceChildren(el('h2', '', title)); if (text) B.append(el('p', 'c', text)); };
function propRow(pr, right, color, s, seat) {   // seat＝この人が持った時の収益を見せる
  const d = el('div', 'item'), lv = s ? s.lv[pr.id] : 0, o = s ? s.owner[pr.id] : -1, who = o >= 0 ? o : seat, yr = s && who != null && who >= 0 ? E.yieldOf(s, who, pr) : Math.floor(pr.price * pr.rate / 100); d.style.setProperty('--c', color || '#5b6bd0');
  const sp = el('span', '', pr.name + stars(lv)); if (s && seat != null && seat >= 0 && pr.who === s.seats[seat].char) sp.append(el('em', 'oshi', '推し 2倍')); sp.append(el('i', '', `${M.CAT[pr.cat]}・収益 ${pr.rate}%（年 ${money(yr)}）`)); d.append(sp, right); return d;
}
const canSell = () => link.local || (link.log.find(e => e[0] === 'V') || [])[1] >= SELL;   // みんなで遊ぶ部屋は、売れる版（SELL）から作った部屋だけ（前の版の人がまざっていても、ずれないように）
// 買い占め：この駅の、まだだれの物でもない物件を、まとめて買う（笠井さんの希望）。
//   買う決まりは今までと同じ。「買う」を1つずつ続けて送るだけなので、旅の計算は変わらず、前の版の人がまざった部屋でも、ずれない。
//   高い物件から先に買う（ただ券・半額はんこが、いちばん得になる順）
function buyUpPlan(s) {
  const p = s.seats[me], ids = M.nodes[p.at].props.filter(x => s.owner[x] === -1).sort((a, b) => M.props[b].price - M.props[a].price || a - b); let free = p.free, half = p.half, total = 0;
  for (const x of ids) { const b = M.props[x].price; if (free && b <= 100000) free = false; else { total += Math.floor(b * (s.eco < 0 ? 0.8 : 1) * (half ? 0.5 : 1)); half = false; } }
  return { ids, total };
}
let buyUp = null;   // まとめて買っているとちゅうの、のこりの物件
function buyUpGo(ids) { buyUp = { ids: ids.slice(), at: now() }; key = ''; buyUpStep(); }
function buyUpStep() {   // 1つ買えたのを見とどけてから、次の「買う」を送る
  if (!buyUp) return; const s = S(), stop = () => { buyUp = null; key = ''; };
  if (!s || me < 0 || s.phase !== 'shop' || s.turn !== me || now() - buyUp.at > 9000) return stop();
  while (buyUp.ids.length && s.owner[buyUp.ids[0]] === me) { buyUp.ids.shift(); buyUp.at = now(); }
  if (!buyUp.ids.length) return stop();
  const x = buyUp.ids[0]; if (s.owner[x] !== -1 || s.seats[me].money < E.price(s, me, x)) return stop();
  if (!busy() && sentN !== s.q) play('b', x);
  setTimeout(buyUpStep, 80);
}
function shopView() {
  const s = S(), p = s.seats[me], st = M.nodes[p.at], B = $('shopBox'), top = B.scrollTop, same = $('shop').classList.contains('on'), max = E.handMax(p);
  const tags = [p.free ? 'ただ券' : p.half ? '半額はんこ' : '', p.reform ? 'リフォーム券' : '', s.eco < 0 ? '不景気で2割引' : ''].filter(Boolean);
  const martSq = st.type === 'v'; head(B, martSq ? st.name : `${st.name}${st.dream ? '' : '駅'}の物件`, `持っているお金 ${fmt(p.money)}`); if (tags.length) { const t = el('p', 'c tags'); tags.forEach(x => t.append(el('em', '', x))); B.append(t); }
  const left = st.props.filter(x => s.owner[x] !== me), others = st.props.some(x => s.owner[x] >= 0 && s.owner[x] !== me);
  if (!martSq) B.append(el('p', 'c', E.mono(s, p.at) === me ? '独占中！ この駅の収益は2倍です' : others ? 'ほかの人の物件もあります' : `あと${left.length}つで独占（収益2倍）`));
  const plan = buyUpPlan(s), nb = plan.ids.length;
  if (buyUp) B.append(el('p', 'c pot', 'まとめて買っています…'));
  else if (nb >= 2 && plan.total <= p.money) {   // 2つ以上のこっていて、ぜんぶ買えるお金がある時だけ出す。押すと、その場で一度たしかめる
    const row = el('div', 'row buyup'), name = others ? 'のこりを買い占め' : '買い占め', sum = plan.total ? fmt(plan.total) : 'ただ';
    const ask = btn('main gold', `${name}（${nb}こ） ${plan.total ? money(plan.total) : 'ただ！'}`, () => {
      const yes = btn('main gold', '買い占める', () => buyUpGo(plan.ids)); yes.disabled = true; setTimeout(() => { yes.disabled = false; }, 400); yes.setAttribute('aria-label', `${nb}この物件を、合計${sum}で買い占める`);
      const tip = (p.free ? '\nただ券は、10億円までの高い物件に使います' : '') + (p.half ? '\n半額はんこは、高い物件に使います' : '');
      row.replaceChildren(el('p', 'c', `${nb}この物件を まとめて買いますか？\n合計 ${sum}\nのこるお金 ${fmt(p.money - plan.total)}${tip}`), btn('sub', 'やめる', () => { key = ''; }), yes);
    });
    ask.setAttribute('aria-label', `この駅の物件${nb}こを、合計${sum}で買い占める`); row.append(ask); B.append(row);
  }
  const list = el('div', 'two');
  for (const x of st.props) {
    const pr = M.props[x], o = s.owner[x]; let right;
    if (o === me) { if (s.lv[x] >= E.lvMax(s)) right = el('b', '', E.lvMax(s) > 2 ? LVNAME[4] : 'さいだい★★'); else { const cost = E.upCost(s, me, x); right = btn('main up', `${LVNAME[s.lv[x] + 1] || '増築'} ${money(cost)}`, () => play('u', x)); right.disabled = p.money < cost; right.setAttribute('aria-label', `${pr.name}を${fmt(cost)}で増築する`); } }
    else if (o >= 0) right = el('b', '', label(o) + 'さん');
    else { const cost = E.price(s, me, x); right = btn('main', cost ? money(cost) : 'ただ！', () => play('b', x)); right.disabled = p.money < cost; right.setAttribute('aria-label', `${pr.name}を${fmt(cost)}で買う`); }
    list.append(propRow(pr, right, o >= 0 ? DR.COL[o] : null, s, me));
  }
  B.append(list);
  if (E.canShop(s, p.at)) {
    const have = new Map(), full = p.cards.length >= max; p.cards.forEach(c => have.set(c, (have.get(c) || 0) + 1));
    B.append(el('h3', '', `カード売り場${p.char === 2 ? '　みにぃは半額！' : ''}`));
    const sell = canSell(), mine = el('div', 'mycards'), tip = sell ? '名前をタップすると、効果が見られます\n半額で売ることもできます' : 'カードの名前をタップすると、効果が見られます', note = el('p', 'c', have.size ? tip : 'まだカードを持っていません'), chips = el('div', 'chips'), deal = el('div', 'row deal');
    const choose = (c, k) => {                      // カードを選ぶ：効果と「売る」を出す（もう一度押すと、もどす）
      for (const x of chips.children) x.classList.remove('on'); deal.replaceChildren(); if (c == null) { note.textContent = tip; return; }
      const d = E.CARDS[c], v = E.cardSell(c); k.classList.add('on'); note.textContent = `${d.name}：${d.desc}`; if (!sell) return;
      if (!v) { deal.append(el('p', 'c', 'このカードは、売り場では売れません')); return; }
      const ask = btn('sub sell', `売る（${fmt(v)}）`, () => {   // 売る前に、その場で一度たしかめる
        note.textContent = `「${d.name}」を ${fmt(v)}で売りますか？`; const yes = btn('main gold', '売る', () => play('s', c)); yes.disabled = true; setTimeout(() => { yes.disabled = false; }, 400);
        yes.setAttribute('aria-label', `${d.name}を${fmt(v)}で売る`); deal.replaceChildren(btn('sub', 'やめる', () => choose(c, k)), yes);
      });
      ask.setAttribute('aria-label', `${d.name}を売る（${fmt(v)}）`); deal.append(ask);
    }; mine.append(el('p', 'c ttl', `いま持っているカード（${p.cards.length}/${max}まい）`));
    for (const [c, n] of have) { const d = E.CARDS[c], k = btn('cardchip', d.name + (n > 1 ? ` ×${n}` : ''), () => choose(k.classList.contains('on') ? null : c, k)); k.setAttribute('aria-label', `${d.name}。${d.desc}`); chips.append(k); }
    if (have.size) mine.append(chips); mine.append(note, deal); if (full) mine.append(el('p', 'c hot', sell ? 'カードがいっぱいです。売ると、また買えます' : 'カードがいっぱいです。これ以上は買えません')); if (!sell && have.size) mine.append(el('p', 'c', 'この部屋は前の版で作ったので、カードは売れません')); B.append(mine);
    const cl = el('div', 'two');
    for (const c of E.shopCards(s, p.at)) { const d = E.CARDS[c], cost = E.cardPrice(s, me, c), it = el('div', 'item'); it.style.setProperty('--c', '#ffc93c'); const sp = el('span', '', d.name); if (have.has(c)) sp.append(el('em', 'oshi have', `${have.get(c)}まい持っている`)); sp.append(el('i', '', d.desc)); const b = btn('main gold', money(cost), () => play('B', c)); b.disabled = p.money < cost || full; b.setAttribute('aria-label', `${d.name}を${fmt(cost)}で買う`); it.append(sp, b); cl.append(it); }
    B.append(cl);
  }
  const r = el('div', 'row sticky'); r.append(btn('sub', '地図を見る', () => { shopHidden = true; $('shop').classList.remove('on'); key = ''; }), btn('main', '買い物をおわる', () => play('e'))); B.append(r);
  $('shop').classList.add('on'); B.scrollTop = same ? top : 0;
}
function handView() {
  const s = S(), p = s.seats[me], B = $('handBox'), close = () => $('hand').classList.remove('on'); head(B, `あなたのカード（${p.cards.length}/${E.handMax(p)}まい）`, p.used ? 'この番は、もうカードを使いました' : '使えるのは、さいころの前に1枚だけです');
  const others = [0, 1, 2, 3].filter(i => i !== me), canTake = M.props.some(q => s.owner[q.id] >= 0 && s.owner[q.id] !== me && E.value(s, q.id) <= p.money);
  p.cards.forEach((c, idx) => {
    const d = E.CARDS[c], it = el('div', 'item'); it.style.setProperty('--c', '#ffc93c'); const sp = el('span', '', d.name); sp.append(el('i', '', d.desc)); it.append(sp);
    const no = p.used || d.keep || (d.key === 'leaf' && s.tanuki !== me) || (d.key === 'take' && !canTake) || (d.hand && p.cards.length < 2);
    if (d.keep) it.append(el('b', '', '自動で効く'));
    else {
      const b = btn('main gold', '使う', () => {
        if (!d.foe && !d.num && !d.hand) { close(); play('c', idx); return; } const nums = el('div', 'nums');
        if (d.num) for (let n = 1; n <= 6; n++) nums.append(btn('sub', String(n), () => { close(); play('c', idx, n); }));
        else if (d.hand) p.cards.forEach((c2, j) => { if (j !== idx) nums.append(btn('sub wide', E.CARDS[c2].name, () => { close(); play('c', idx, j); })); });
        else for (const i of others) nums.append(btn('sub wide', label(i), () => { close(); play('c', idx, i); }));
        head(B, d.name, d.num ? '何マス進みますか？' : d.hand ? 'どのカードを ふやしますか？' : 'だれに使いますか？'); const r = el('div', 'row sticky'); r.append(btn('sub', 'もどる', handView)); B.append(nums, r);
      }); b.disabled = no; it.append(b);
    }
    B.append(it);
  });
  const r = el('div', 'row sticky'); r.append(btn('main', 'とじる', close)); B.append(r); $('hand').classList.add('on'); B.scrollTop = 0;
}
function owned(i) {
  const s = S(), B = $('menuBox'), p = s.seats[i], mine = M.props.filter(q => s.owner[q.id] === i), sk = E.SKILL[p.char], close = () => $('menu').classList.remove('on'); head(B, `${label(i)}さんの持ち物`, i === me ? `お金 ${fmt(p.money)}　物件 ${fmt(E.worth(s, i))}\n年の収益 ${fmt(E.income(s, i))}　駅スタンプ ${p.nst}こ` + (E.stake(s, i) ? `\n大事業の出資金 ${fmt(E.stake(s, i))}` : '') : `お金 ${fmt(p.money)}　物件 ${E.count(s, i)}こ　駅スタンプ ${p.nst}こ\n総資産は、3月の決算で発表されます`);
  const skill = el('p', 'c skill'); skill.append(el('em', '', `特技「${sk[0]}」`), sk[1]); B.append(skill);
  const st = [s.tanuki === i ? (s.giant ? `巨大な大王がついている（あと${s.giant}回）` : s.mini ? `ちび大王がついている（あと${s.mini}回）` : '影の大王がついている') : '', s.fairy === i ? `青りんごの精（あと${s.fairyLeft}回）` : '', p.shield > 0 ? `影よけランタン（あと${p.shield}回）` : '', p.half ? '半額はんこ' : '', p.free ? 'ただ券' : '', p.reform ? 'リフォーム券' : '', p.boost ? '満員御礼の札' : '', p.rest ? '1回休み' : '', p.slow ? 'さいころ1か2' : '', ...(s.big || []).filter(b => b.own === i).map(b => `${E.BIG[b.k].name}の持ち主`)].filter(Boolean); if (st.length) { const t = el('p', 'c tags'); st.forEach(x => t.append(el('em', '', x))); B.append(t); }
  const list = el('div', 'two'); mine.forEach(q => { const d = el('div', 'item'); d.style.setProperty('--c', DR.COL[i]); const sp = el('span', '', q.name + stars(s.lv[q.id])); sp.append(el('i', '', M.nodes[q.st].name + (E.mono(s, q.st) === i ? '（独占）' : '') + `・年 ${money(E.yieldOf(s, i, q))}`)); d.append(sp, el('b', '', money(E.value(s, q.id)))); list.append(d); }); B.append(list);
  if (!mine.length) B.append(el('p', 'c', 'まだ物件はありません'));
  B.append(el('p', 'c', i === me ? `カード：${p.cards.map(c => E.CARDS[c].name).join('、') || 'なし'}` : `カード ${p.cards.length}まい`));
  const r = el('div', 'row sticky'); if (i === me) r.append(btn('sub', 'スタンプ帳', stampView)); r.append(btn('main', 'とじる', close)); B.append(r); $('menu').classList.add('on'); B.scrollTop = 0;
}
function stationView(id) {
  const s = S(), st = M.nodes[id], B = $('menuBox'), sq = E.airSq(s), flags = [st.area, sq ? (st.mart != null ? 'となりにカード売り場' : '') : st.shop ? 'カード売り場' : '', sq ? (st.port != null ? 'となりに空港' : '') : st.air ? '空港' : '', st.shin ? '新幹線' : ''].filter(Boolean).join('・'); head(B, `${st.name}${st.dream ? '' : '駅'}`, `${flags}\n目的地まで ${DI(s.dest)[id]}マス${me >= 0 ? (s.seats[me].stamps[id] ? '　スタンプ済み' : '　スタンプまだ') : ''}`);
  if (s.fest && s.fest.node === id) B.append(el('p', 'c hot', s.fest.kind === 'm' ? `青りんごのライブ開催中（あと${s.fest.left}か月）` : `夢のパレード開催中（あと${s.fest.left}か月）`));
  const list = el('div', 'two'); for (const x of st.props) { const pr = M.props[x], o = s.owner[x]; list.append(propRow(pr, el('b', '', o >= 0 ? label(o) + 'さん' : money(pr.price)), o >= 0 ? DR.COL[o] : null, s, me)); } B.append(list);
  if (sq ? st.mart != null : st.shop) B.append(el('h3', '', sq ? 'となりの売り場で 売っているカード' : '売っているカード'), el('p', '', E.shopCards(s, sq ? st.mart : id).map(c => E.CARDS[c].name).join('、')));
  if (E.busTo(s, id) >= 0) B.append(el('h3', '', '夢の国 直行便'), el('p', '', `この駅に止まると、次の番のはじめに「${M.nodes[E.busTo(s, id)].name}」へ ただでわたれます。`));
  if (st.shin && E.shinExact(s)) B.append(el('h3', '', '新幹線で 行ける駅（数字＝さいころの目）'), shinList(id), btn('sub', '新幹線の路線図を見る', () => { $('menu').classList.remove('on'); showShin(id); }));
  if (sq && st.port != null && E.routed(s)) { const l = M.routes[st.port], pn = M.nodes[st.port].name; B.append(el('h3', '', `となりの${pn}から 飛べる空港　${l.length}か所`), el('p', '', l.map(x => M.nodes[x].name.replace('空港', '')).join('、')), btn('sub', '路線を地図で見る', () => { $('menu').classList.remove('on'); showRoutes(st.port); toast(`${pn}から 飛べる空港（地図をタップで とじる）`); })); }
  const close = () => $('menu').classList.remove('on'), go = me >= 0 && s.turn === me && s.phase === 'move' && !s.seats[me].away && !busy() && s.opts && s.opts.some(o => o.to === id);   // 自分の番の行き先なら、ここからそのまま進める
  const r = el('div', 'row sticky'); r.append(btn(go ? 'sub' : 'main', 'とじる', close)); if (go) r.append(btn('main', id === s.dest ? '目的地へ出発！' : s.fly && s.fly !== 'shin' ? 'ここへ飛ぶ' : 'ここに進む', () => { close(); pick = id; play('m', id); })); B.append(r); $('menu').classList.add('on'); B.scrollTop = 0;
}
function stampView() {
  const s = S(), p = s.seats[me], B = $('menuBox'), next = E.STAMP_AT.find(n => n > p.nst); head(B, '駅スタンプ帳', `${p.nst} / ${M.stations.length}こ` + (next ? `　次のごほうびは ${next}こ` : '　ぜんぶ集めました！') + '\n地方の駅をぜんぶ回ると、制覇ボーナスがもらえます');
  { const lv = E.clubLv(p), nx = E.CLUB[lv + 1], c = el('div', 'club'), tx = el('div', ''), dots = el('div', 'sails'); c.style.setProperty('--c', CLUBCOL[lv]);
    tx.append(el('b', '', lv ? `クルーズ ${E.CLUB_NAME[lv]}会員` : 'クルーズ会員証'), el('p', '', `乗船スタンプ ${p.sail}こ` + (nx ? `\nあと${nx - p.sail}回で ${E.CLUB_NAME[lv + 1]}会員` : '\nいちばん上のランクです！')));
    for (let k = 1; k <= Math.max(E.CLUB[4], p.sail); k++) dots.append(el('i', (k <= p.sail ? 'on' : '') + (E.CLUB.includes(k) ? ' rank' : ''))); tx.append(dots, el('small', '', CLUBPERK[lv]));
    c.append(anim(96, 84, (q, t) => DR.art(q, 'club' + lv, 48, 50, 1, t)), tx); B.append(c); }
  for (const area of M.AREAS) { const l = M.areas[area], got = l.filter(x => p.stamps[x]).length, h = el('h3', '', `${area}　${got}/${l.length}`), box = el('div', 'stamps'); if (got === l.length) h.append(el('em', 'oshi', '制覇！')); for (const x of l) box.append(el('span', p.stamps[x] ? 'on' : '', M.nodes[x].name)); B.append(h, box); }
  const r = el('div', 'row sticky'); r.append(btn('main', 'とじる', () => $('menu').classList.remove('on'))); B.append(r); $('menu').classList.add('on'); B.scrollTop = 0;
}
// 総資産のうつりかわりのグラフ
function chart(s) {
  const w = 300, h = 124, d = 2, c = el('canvas', 'chart'), q = c.getContext('2d'), Hs = s.hist, n = Hs.length; c.width = w * d; c.height = h * d; q.scale(d, d); if (n < 2) return c;
  const all = Hs.flat(), mx = Math.max(1000, ...all), mn = Math.min(0, ...all), X = k => 10 + (w - 20) * k / (n - 1), Y = v => h - 16 - (h - 34) * (v - mn) / (mx - mn);
  q.fillStyle = 'rgba(10,14,46,.55)'; DR.rr(q, 0, 0, w, h, 12); q.fill(); q.strokeStyle = 'rgba(255,255,255,.14)'; q.lineWidth = 1; for (let y = 1; y <= s.year; y++) { const x = X(Math.min(n - 1, y * 12)); q.beginPath(); q.moveTo(x, 12); q.lineTo(x, h - 14); q.stroke(); if (s.year <= 10 || y % 5 === 0) DR.txt(q, y + '年', x - 3, h - 7, 9, '#b9bce6', 'right'); }
  if (mn < 0) { q.strokeStyle = 'rgba(255,140,160,.5)'; q.beginPath(); q.moveTo(8, Y(0)); q.lineTo(w - 8, Y(0)); q.stroke(); }
  [0, 1, 2, 3].forEach(i => { q.strokeStyle = DR.COL[i]; q.lineWidth = i === me ? 3.4 : 2; q.lineJoin = 'round'; q.beginPath(); Hs.forEach((r, k) => k ? q.lineTo(X(k), Y(r[i])) : q.moveTo(X(k), Y(r[i]))); q.stroke(); q.fillStyle = DR.COL[i]; q.beginPath(); q.arc(X(n - 1), Y(Hs[n - 1][i]), 3.4, 0, TAU); q.fill(); });
  DR.txt(q, '総資産のうつりかわり', 10, 9, 10, '#ffe27a', 'left'); DR.txt(q, 'いちばん上 ' + money(mx), w - 10, 9, 9, '#b9bce6', 'right'); return c;
}
function settleView() {
  tvOff(); const s = S(), last = s.log[s.log.length - 1], B = $('settleBox'); head(B, `${last.year}年目の決算`, last.eco > 0 ? '好景気で、収益が1.2倍になりました' : last.eco < 0 ? '不景気で、収益が0.8倍になりました' : '');
  const tb = el('table'), th = el('tr'); ['社長', '収益', '総資産'].forEach(x => th.append(el('th', '', x))); tb.append(th);
  for (const r of last.rows.slice().sort((a, b) => b.total - a.total)) { const tr = el('tr', r.s === me ? 'me' : ''); tr.append(el('td', '', label(r.s) + (r.boost ? '（満員御礼）' : '')), el('td', '', '+' + money(r.sum)), el('td', '', money(r.total))); tb.append(tr); }
  B.append(tb); const aw = el('div', 'awards'); for (const r of last.rows) for (const [name, v] of r.aw) { const a = el('p', 'c'); a.append(el('em', 'oshi', name), `${label(r.s)}さん +${money(v)}`); aw.append(a); } if (aw.children.length) B.append(el('h3', '', '今年の表彰'), aw);
  B.append(chart(s)); const top = last.rows.slice().sort((a, b) => b.total - a.total)[0]; const av = avatar(s.seats[top.s].char, 92, 100, 0.76, 'dance', 'joy'); av.style.width = '92px'; av.style.height = '100px'; B.append(av);
  if (newsOn(s)) { const nr = el('div', 'row'); nr.style.marginTop = '4px'; nr.append(btn('sub', 'ニュースをもう一度', () => { $('settle').classList.remove('on'); news(settleView); })); B.append(nr); }
  const ok = btn('main', last.year >= s.cfg.years ? '最終結果へ' : '次の年へ', () => { $('settle').classList.remove('on'); play('n'); }); const row = el('div', 'row sticky'); row.append(btn('sub', '地図を見る', () => $('settle').classList.remove('on')), ok); if (me >= 0 && !s.seats[me].ok) B.append(row); $('settle').classList.add('on'); B.scrollTop = 0;
}
function fin() {
  tvOff(); const s = S(), B = $('finBox'), rk = E.rank(s); head(B, '最終結果'); AOBGM.drums(2); snd.finale(); burst(5);
  const list = el('div', 'two' + (E.assets(s, rk[0]) >= 1e7 ? ' long' : '')); rk.forEach((i, n) => { const d = el('div', 'r' + (n ? '' : ' first')), p = s.seats[i]; const sp = el('span', '', label(i)); sp.append(el('i', '', `到着${p.stat.dest}回`), el('i', '', `物件${E.count(s, i)}こ`), el('i', '', `スタンプ${p.nst}こ`)); d.append(el('div', 'n', String(n + 1)), avatar(p.char, 52, 56, 0.44, n === 0 ? 'cheer' : n === 3 ? 'cry' : 'wave', n === 0 ? 'joy' : n === 3 ? 'cry' : 'n'), sp, el('b', '', money(E.assets(s, i)))); list.append(d); }); B.append(list);
  const my = me >= 0 && !s.seats[me].cpu ? s.seats[me] : null, yrs = s.cfg.years;
  if (my && finSeed !== s.seed) { finSeed = s.seed; finBest = record(my.name, my.char, yrs, E.assets(s, me)); }
  if (my && bestOf(my.name, yrs) > 0) { const note = el('p', 'c'); note.style.cssText = 'margin:8px 0 2px'; if (finBest && finSeed === s.seed) note.append(el('em', 'oshi', '自己ベスト！')); note.append(`${yrs}年の旅の最高資産額 ${fmt(bestOf(my.name, yrs))}`); B.append(note); }
  const rr = el('div', 'row'); rr.style.marginTop = '6px'; rr.append(btn('sub', 'ランキング', () => showRank(yrs)), btn('sub', '表彰式をもう一度', () => { $('fin').classList.remove('on'); ceremony(fin); })); B.append(rr);
  const a = s.seats[rk[0]].char, z = s.seats[rk[3]].char, q = el('p', 'c', `${CAST[a].name}「${WORDS.win[a]}」`); q.style.cssText = 'color:#ffe27a;margin-top:6px'; const q2 = el('p', 'c', `${CAST[z].name}「${WORDS.last[z]}」`); q2.style.color = '#b9c4ff'; B.append(q, q2, chart(s));
  const aw = el('div', 'awards'), best = (name, f, unit, min = 1) => { const v = [0, 1, 2, 3].map(f), mx = Math.max(...v); if (mx < min) return; const p = el('p', 'c'); p.append(el('em', 'oshi', name), [0, 1, 2, 3].filter(i => v[i] === mx).map(label).join('・') + `さん（${mx}${unit}）`); aw.append(p); };
  best('到着王', i => s.seats[i].stat.dest, '回'); best('スタンプ王', i => s.seats[i].nst, 'こ', 2); best('独占王', i => M.stations.reduce((n, st) => n + (E.mono(s, st.id) === i ? 1 : 0), 0), '駅'); best('増築の名人', i => s.seats[i].stat.up, '回'); best('カード名人', i => s.seats[i].stat.used, '枚'); best('ミニゲーム名人', i => s.seats[i].stat.game, '勝'); best('大王のお気に入り', i => s.seats[i].stat.prank, '回');
  if ((s.big || []).some(b => b.own >= 0)) best('大事業王', i => s.big.filter(b => b.own === i).length, 'つ');
  const tw = el('div', 'awards'); for (const t of tradeAll(s)) if (t.rows.length) { const p = el('p', 'c'); p.append(el('em', 'oshi', t.name), `${topNames(t)}さん　${money(t.rows[0].inc)}`); tw.append(p); } if (tw.children.length) B.append(el('h3', '', '業界ナンバーワン（年の収益）'), tw);
  if (aw.children.length) B.append(el('h3', '', '旅の表彰'), aw);
  const r = el('div', 'row sticky'); r.append(btn('sub', 'おわる', () => leave()), btn('sub', '地図を見る', () => { $('fin').classList.remove('on'); camMode = 'all'; key = ''; }), btn('main', 'もう一回', () => { $('fin').classList.remove('on'); if (link.local) solo(); else act(['N', room.game], false); })); B.append(r); $('fin').classList.add('on'); B.scrollTop = 0;
  if (link.local && slot) store(soloKey(slot), null);   // 終わった旅は、保存場所を空ける
}

// ---------- あおりんごニュース（年ごとのお知らせ）と、業界ナンバーワンの表彰式 ----------
// どちらも画面だけの物（旅の計算は変えない）。アナウンサーは、この旅に出ていないキャラ。旅の合言葉から決めるので、どの端末でも同じ人になる
const anchorOf = s => { const used = s.seats.map(p => p.char), free = [0, 1, 2, 3, 4, 5, 6].filter(c => !used.includes(c)); return free[[...String(s.seed)].reduce((a, c) => a + c.charCodeAt(0), 0) % free.length]; };
// 業界ごとの成績（年の収益が多い順）。n＝物件の数、inc＝年の収益、val＝物件の値打ち、top＝いちばんかせぐ物件
function trade(s, cat) {
  const rows = [0, 1, 2, 3].map(i => ({ i, n: 0, inc: 0, val: 0, top: null, topY: 0 }));
  for (const p of M.props) { const o = s.owner[p.id]; if (o < 0 || p.cat !== cat) continue; const r = rows[o], y = E.yieldOf(s, o, p); r.n++; r.inc += y; r.val += E.value(s, p.id); if (!r.top || y > r.topY) { r.top = p; r.topY = y; } }
  return rows.filter(r => r.n).sort((a, b) => b.inc - a.inc || a.i - b.i);
}
const tradeAll = s => Object.keys(M.CAT).map(cat => ({ cat, name: M.CAT[cat], all: M.props.filter(p => p.cat === cat).length, rows: trade(s, cat) }));
const tops = t => t.rows.filter(r => r.inc === t.rows[0].inc), topNames = t => tops(t).map(r => label(r.i)).join('・'), isTop = (t, i) => t.rows.length > 0 && tops(t).some(r => r.i === i);   // 同じ金額なら、そろって1位
const crownsOf = T => [0, 1, 2, 3].map(i => T.filter(t => isTop(t, i)).length);
const boss = i => label(i) + '社長', bosses = l => l.map(boss).join('と '), newsOn = s => me >= 0 && s.log.length > 0 && s.log[s.log.length - 1].year < s.cfg.years;
let tvDone = null;
function tvOff() { $('tv').classList.remove('on'); tvDone = null; }
// 番組の窓。pages＝[{ tag, head, say, body(入れ物), mv, eye, snd }]。1枚ずつ、タップで進む
function tv(sub, pages, lastText, ticker, done) {
  const s = S(), B = $('tvBox'), who = anchorOf(s); let at = 0; tvDone = done;
  const end = () => { const f = tvDone; tvOff(); key = ''; if (f) f(); };
  const draw = () => {
    const pg = pages[at], fin = at === pages.length - 1, bar = el('div', 'tvbar'); bar.append(el('b', '', 'あおりんごニュース'), el('span', '', sub), el('i', '', `${at + 1}/${pages.length}`));
    const desk = el('div', 'anchor'), sp = el('div', 'talk'); sp.append(el('small', '', `アナウンサー ${CAST[who].name}`), el('p', '', pg.say)); desk.append(avatar(who, 74, 80, 0.6, pg.mv || 'idle', pg.eye || 'n'), sp);
    const hl = el('div', 'tvhead'); hl.append(el('em', '', pg.tag), el('span', '', pg.head));
    const body = el('div', 'tvbody'); pg.body(body);
    const tk = el('div', 'ticker'); tk.append(el('span', '', ticker));
    const row = el('div', 'row sticky'), nx = btn('main', fin ? lastText : '次へ', () => { if (fin) end(); else { at++; draw(); if (pages[at].snd) pages[at].snd(); } }); nx.disabled = true; setTimeout(() => { nx.disabled = false; }, 450);   // 続けて押して、読まずに進んでしまわないように
    if (!fin) row.append(btn('sub', 'とばす', end)); row.append(nx);
    B.replaceChildren(bar, desk, hl, body, tk, row); B.scrollTop = 0;
  };
  draw(); if (pages[0].snd) pages[0].snd(); $('tv').classList.add('on');
}
const tvTable = (b, heads, rows) => { const tb = el('table'), th = el('tr'); heads.forEach(x => th.append(el('th', '', x))); tb.append(th); for (const r of rows) { const tr = el('tr', r.me ? 'me' : ''); r.cells.forEach(c => { const td = el('td', Array.isArray(c) ? c[1] : '', Array.isArray(c) ? c[0] : c); tr.append(td); }); tb.append(tr); } b.append(tb); };
const tradeTable = (b, T, heads, none) => tvTable(b, heads, T.map(t => ({ me: isTop(t, me), cells: [[t.name, 'l'], [t.rows.length ? topNames(t) : none, 'l' + (t.rows.length ? '' : ' dim')], t.rows.length ? money(t.rows[0].inc) : ''] })));
// 年ごとのニュース：決算が出た時に、いまのようすを伝える（総資産は決算で明かされるので、ここで話してよい）
function news(done) {
  const s = S(), last = s.log[s.log.length - 1], prev = s.log[s.log.length - 2], y = last.year, left = s.cfg.years - y, who = anchorOf(s), A = WORDS.anchor;
  const order = l => l.rows.slice().sort((a, b) => b.total - a.total), rows = order(last), was = i => prev ? prev.rows.find(r => r.s === i).total : s.hist[0][i];
  const top = rows[0], sec = rows[1], bot = rows[3], gap = top.total - sec.total, pTop = prev ? order(prev)[0].s : -1;
  const grow = rows.map(r => ({ i: r.s, d: r.total - was(r.s) })).sort((a, b) => b.d - a.d), T = tradeAll(s), on = T.filter(t => t.rows.length), off = T.filter(t => !t.rows.length);
  const crowns = crownsOf(on), cmax = Math.max(...crowns), race = on.filter(t => t.rows.length > 1).map(t => ({ t, d: t.rows[0].inc - t.rows[1].inc })).sort((a, b) => a.d - b.d)[0];
  const aws = last.rows.flatMap(r => r.aw.filter(x => x[0] !== '大事業の配当').map(([name, v]) => ({ name, v, i: r.s })));
  const pages = [];
  pages.push({ tag: '速報', head: pTop >= 0 && pTop !== top.s ? `首位交代！ ${boss(top.s)}が トップに` : pTop === top.s ? `${boss(top.s)}、首位を守る` : `${boss(top.s)}が 首位に`, mv: 'wave', eye: 'joy', snd: snd.news,
    say: `${A.hi[who]}。\n${y}年目の決算が出ました。首位は ${boss(top.s)}、総資産は ${fmt(top.total)}です。` + (gap <= top.total * 0.1 ? `\n2位の ${boss(sec.s)}との差は、わずか ${fmt(gap)}です。` : `\n2位の ${boss(sec.s)}に ${fmt(gap)}の差をつけています。`),
    body: b => tvTable(b, ['順位', '社長', '総資産'], rows.map((r, n) => ({ me: r.s === me, cells: [[`${n + 1}位`, 'l'], [label(r.s), 'l'], money(r.total)] }))) });
  pages.push({ tag: '経済', head: grow[0].d > 0 ? `いちばん伸びたのは ${boss(grow[0].i)}` : '今年は きびしい1年に', mv: 'idle',
    say: (grow[0].d > 0 ? `この1年で 総資産を ${fmt(grow[0].d)} ふやしました。` : 'この1年、総資産をふやせた社長は いませんでした。') + (grow[3].d < 0 ? `\nいっぽう ${boss(grow[3].i)}は、${fmt(-grow[3].d)}の マイナスです。` : '') + (aws.length ? `\n今年の表彰は ${aws.length}つ。くわしくは、このあとの決算で。` : ''),
    body: b => tvTable(b, ['社長', 'この1年の動き'], grow.map(x => ({ me: x.i === me, cells: [[label(x.i), 'l'], [`${money(Math.abs(x.d))} ${x.d >= 0 ? 'アップ' : 'ダウン'}`, x.d >= 0 ? 'up' : 'down']] }))) });
  pages.push({ tag: '業界', head: on.length ? '業界地図　いまのトップは？' : '物件は まだ だれの物でもありません', mv: 'idle',
    say: (race ? (race.d > 0 ? `「${race.t.name}」業界は、${boss(race.t.rows[0].i)}と ${boss(race.t.rows[1].i)}が ${fmt(race.d)}差で 競り合っています。` : `「${race.t.name}」業界は、${boss(race.t.rows[0].i)}と ${boss(race.t.rows[1].i)}が 同じ金額で ならんでいます。`) : on.length ? 'いまのところ、どの業界も 競り合いは ありません。' : '物件を買うと、毎年の決算で収益が入ります。')
      + (off.length ? `\n${off.map(t => `「${t.name}」`).join('')}は、まだ だれも 手をつけていません。ねらい目です。` : cmax > 1 ? `\n${bosses([0, 1, 2, 3].filter(i => crowns[i] === cmax))}は、${cmax}つの業界で トップです。` : ''),   // 話は2つまで（長くなりすぎないように）
    body: b => tradeTable(b, T, ['業界', 'トップ', '年の収益'], 'まだ いません') });
  const monos = [0, 1, 2, 3].map(i => M.stations.reduce((n, st) => n + (E.mono(s, st.id) === i ? 1 : 0), 0)), mmax = Math.max(...monos), smax = Math.max(...s.seats.map(p => p.nst));
  pages.push({ tag: '見通し', head: left === 1 ? 'いよいよ 最後の年へ' : `旅は のこり ${left}年`, mv: 'wave', eye: 'joy',
    say: `首位の ${boss(top.s)}と、4位の ${boss(bot.s)}の差は ${fmt(top.total - bot.total)}です。` + (left === 1 ? '\n来年は 最後の年。1月から3月は、目的地の賞金が 2倍になります。逆転のチャンスです。' : '\n旅は まだ続きます。逆転は、じゅうぶん ねらえます。') + `\n${A.bye[who]}。`,
    body: b => { const ul = el('div', 'points'), li = (k, v) => { const p = el('p'); p.append(el('em', 'oshi', k), v); ul.append(p); };
      li('首位との差', rows.slice(1).map(r => `${label(r.s)}さん ${money(top.total - r.total)}`).join('／'));
      if (mmax > 0) li('独占した駅', [0, 1, 2, 3].filter(i => monos[i] === mmax).map(label).join('・') + `さんが ${mmax}駅`);
      li('駅スタンプ', s.seats.map((p, i) => [p, i]).filter(([p]) => p.nst === smax).map(([, i]) => label(i)).join('・') + `さんが ${smax}こ`);
      { const b = E.bigOn(s); if (b) { const m = Math.max(...b.put); li('夢の大事業', `「${E.BIG[b.k].name}」は ${Math.floor(E.bigSum(b) / b.cost * 100)}%まで できました` + (m ? `。いまの1位は ${label(b.put.indexOf(m))}さん` : '')); } }
      if (s.tanuki >= 0) li('影の大王', `いまは ${label(s.tanuki)}さんの ところに います` + (s.giant ? `。巨大化中（あと${s.giant}回あばれます）` : s.mini ? `。いまは ちび大王（あと${s.mini}回）` : '')); b.append(ul); } });
  tv(`${y}年目 決算特集`, pages, '決算を見る', `あおりんごニュース　${y}年目の決算　首位は ${boss(top.s)}（${fmt(top.total)}）　いちばん伸びたのは ${boss(grow[0].i)}　旅は のこり ${left}年　`, done);
}
// 表彰式：旅の終わりに、業界ごとのナンバーワン（年の収益がいちばん多い社長）を1つずつ発表する
function ceremony(done) {
  const s = S(), who = anchorOf(s), A = WORDS.anchor, T = tradeAll(s), on = T.filter(t => t.rows.length), off = T.filter(t => !t.rows.length), crowns = crownsOf(on), cmax = Math.max(...crowns);
  const place = p => M.stations[p.st].name;
  const pages = [{ tag: '特別番組', head: '業界ナンバーワン 表彰式', mv: 'wave', eye: 'joy', snd: snd.news,
    say: `${A.open[who]}。\n${s.cfg.years}年の旅の しめくくりに、年の収益が いちばん多い社長を、業界ごとに表彰します。`,
    body: b => { const d = el('p', 'tags'); for (const t of T) d.append(el('em', '', `${t.name}（${t.all}こ）`)); b.append(el('p', 'c', '表彰する業界と、物件の数'), d); } }];
  on.forEach((t, k) => { const W = tops(t), w = W[0], r2 = t.rows[W.length], d = r2 ? w.inc - r2.inc : 0;
    const note = W.length > 1 ? '年の収益が、まったく同じ金額でした。そろっての受賞です。' : !r2 ? 'この業界に物件を持つのは、ただひとり。ライバルなしの 独走でした。' : d <= w.inc * 0.15 ? `2位の ${boss(r2.i)}とは、わずか ${fmt(d)}差。大接戦でした。` : w.inc >= r2.inc * 2 ? `2位の ${boss(r2.i)}に、2倍をこえる差をつけました。` : `2位は ${boss(r2.i)}。差は ${fmt(d)}でした。`;
    pages.push({ tag: `${k + 1}／${on.length}`, head: `${t.name} ナンバーワン`, mv: 'cheer', eye: 'joy', snd: () => { snd.cheer(); burst(1); },
      say: `「${t.name}」業界の ナンバーワンは、${bosses(W.map(r => r.i))}です！ おめでとうございます。\n${note}`,
      body: b => { const win = el('div', 'winner' + (W.length > 1 ? ' many' : '')), tx = el('div'); tx.append(el('small', '', `「${t.name}」業界 ナンバーワン`), el('b', '', W.map(r => boss(r.i)).join('・'))); for (const r of W) win.append(avatar(s.seats[r.i].char, 78, 84, 0.64, 'cheer', 'joy')); win.append(tx); b.append(win);
        const f = el('div', 'facts'), li = (k2, v) => { f.append(el('span', '', k2), el('b', '', v)); };
        li('年の収益', fmt(w.inc));
        if (W.length === 1) { li('物件の数', `${w.n}こ（業界ぜんぶで ${t.all}こ）`); li('いちばんの物件', `${w.top.name}${stars(s.lv[w.top.id])}`); li('その場所と収益', `${place(w.top)}・年 ${fmt(w.topY)}`); }
        else for (const r of W) li(`${label(r.i)}さん`, `${r.n}こ・いちばんは ${r.top.name}（${place(r.top)}）`);
        li(W.length > 1 ? '次の順位' : '2位', r2 ? `${label(r2.i)}さん（${fmt(r2.inc)}）` : 'なし'); b.append(f); } }); });
  const bigs = (s.big || []).filter(b => b.own >= 0); if (bigs.length) { const n = [0, 1, 2, 3].map(i => bigs.filter(b => b.own === i).length), nm = Math.max(...n), kings = [0, 1, 2, 3].filter(i => n[i] === nm);
    pages.push({ tag: '夢の大事業', head: `大事業王は ${kings.map(boss).join('・')}`, mv: 'cheer', eye: 'joy', snd: () => { snd.cheer(); burst(1); }, say: `この旅では、${bigs.length}つの 夢の大事業が 完成しました。\nいちばん多く 持ち主になったのは、${bosses(kings)}（${nm}つ）です！ おめでとうございます。`, body: b => tvTable(b, ['大事業', '持ち主', '出資金'], bigs.map(x => ({ me: x.own === me, cells: [[E.BIG[x.k].name, 'l'], [label(x.own), 'l'], money(x.put[x.own])] }))) }); }
  const champs = [0, 1, 2, 3].filter(i => crowns[i] === cmax);
  pages.push({ tag: 'まとめ', head: on.length ? `${champs.map(boss).join('・')}が ${cmax}つの業界で 1位` : '今回は 該当者なし', mv: 'dance', eye: 'joy', snd: snd.win,
    say: (on.length ? `業界ナンバーワンが いちばん多かったのは、${bosses(champs)}でした。` : 'どの業界にも、物件を持つ社長が いませんでした。') + (on.length && off.length ? `\n${off.map(t => `「${t.name}」`).join('')}は、該当者なしです。` : '') + `\n${A.close[who]}。`,
    body: b => tradeTable(b, T, ['業界', 'ナンバーワン', '年の収益'], '該当者なし') });
  tv('特別番組', pages, '最終結果へ', `あおりんごニュース 特別番組　業界ナンバーワン 表彰式　${s.cfg.years}年の旅が おわりました　このあと 最終結果の発表です　`, done);
}
// 旅の終わりに1回だけする事（順位表に記録する・ひとり旅の保存場所を空ける）。表彰式の途中で閉じられても、もれないように先に済ませる
function finKeep() { const s = S(), my = me >= 0 && !s.seats[me].cpu ? s.seats[me] : null; if (my && finSeed !== s.seed) { finSeed = s.seed; finBest = record(my.name, my.char, s.cfg.years, E.assets(s, me)); } if (link.local && slot) store(soloKey(slot), null); }

// ---------- 家族の順位表（旅の終わりの総資産。名前ごと・旅の年数ごとの最高） ----------
// 記録は先に端末の中に控えてから送る。送れなければ、送れるまで自動で送り直す。順位表の画面は、あおりんご共通の ranking.js
const RANK = 'aosu_rank_v1', UNSENT = 'aosu_unsent_v1', listOf = k => { const a = load(k, []); return Array.isArray(a) ? a.filter(r => r && typeof r.name === 'string' && r.by && typeof r.by === 'object') : []; };
const bestOf = (name, years) => { const r = listOf(RANK).find(x => x.name === name); return r ? Number(r.by[years]) || 0 : 0; };
let rankBusy = false, rankAgain = false, finSeed = '', finBest = false;
function record(name, char, years, total) {         // 自己ベストなら true
  if (P.test || !name || !(total > 0) || total <= bestOf(name, years)) return false;
  const a = listOf(RANK), cur = a.find(r => r.name === name); if (cur) { cur.by[years] = total; cur.char = char; } else a.push({ name, char, by: { [years]: total } }); store(RANK, a.slice(-30));
  if (API) { store(UNSENT, [...listOf(UNSENT).filter(r => !(r.name === name && r.years === years)), { name, char, years, total, by: { [years]: total } }].slice(-30)); sendScores(); }
  return true;
}
async function sendScores() {
  if (!API || P.test) return; if (rankBusy) { rankAgain = true; return; } rankBusy = true;
  try {
    for (const r of listOf(UNSENT)) {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); let j;
      try { j = await (await fetch(API, { method: 'POST', body: JSON.stringify({ op: 'score', name: r.name, char: r.char, years: r.years, total: r.total, v: VER }), signal: c.signal })).json(); } finally { clearTimeout(t); }
      if (!j || !(Array.isArray(j.scores) || j.why === 'score')) throw new Error('bad answer');   // 受け付けられない記録は、送り直しても同じなので控えから外す
      store(UNSENT, listOf(UNSENT).filter(x => !(x.name === r.name && x.years === r.years && x.total <= r.total)));
    }
  } catch (e) { /* 送れなかった記録は控えに残り、次の機会に送り直す */ }
  rankBusy = false; if (rankAgain) { rankAgain = false; sendScores(); }
}
function showRank(years) { if (!window.AORINGO) return; sendScores(); AORINGO.open('sugoroku', ($('name').value.trim().slice(0, 8) || P.name), { tab: years || P.years }); }
setInterval(() => { if (!document.hidden && listOf(UNSENT).length) sendScores(); }, 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) sendScores(); }); sendScores();

// ---------- 画面の移り変わり ----------
function go(n) { screen = n; for (const x of ['title', 'join', 'lobby']) $(x).classList.toggle('on', x === n); $('game').classList.toggle('on', n === 'game'); if (n !== 'game') { for (const x of POPS) $(x).classList.remove('on'); clearSteps(); } key = ''; lobbyKey = ''; cam.ready = false; special = null; if (n === 'game') awake(); AOBGM.drums(0); if (n === 'title') title(); }
function begin() { me = mySeat(); if (me < 0) return; go('game'); const s = S(); V.tok = []; syncV(); if (s.out.length) { V.actor = 0; camMode = 'follow'; } }
let lock = null; async function awake() { try { if (navigator.wakeLock && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) { lock = null; } }
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (screen === 'game') awake(); link.poke(); if (ac && ac.state !== 'running') ac.resume().catch(() => {}); });
const INAPP = matchMedia("(display-mode:standalone)").matches || matchMedia("(display-mode:fullscreen)").matches; // アプリとして開いている時は全画面を頼まない（頼むと Chrome が下に白い案内を出す）
function full() { const d = document.documentElement; if (!INAPP && P.full && !document.fullscreenElement && d.requestFullscreen && matchMedia('(pointer:coarse)').matches) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }
function ready() { const n = $('name').value.trim().slice(0, 8); if (!n) { $('name').classList.add('need'); $('msg').textContent = 'なまえを入れてください'; $('name').focus(); return false; } P.name = n; save(); $('name').classList.remove('need'); $('msg').textContent = ''; return true; }
const joinMe = () => link.send(['J', P.id, P.name, P.char]);
async function wait(b, fn) { const t = b.textContent; b.disabled = true; b.textContent = 'おまちください…'; try { await fn(); } catch (e) { const no = e && e.message === 'room'; ($('join').classList.contains('on') ? $('jmsg') : $('msg')).textContent = no ? 'その番号の部屋は見つかりません' : e && e.message === 'full' ? '部屋がいっぱいです。しばらくしてからどうぞ' : e && e.message === 'ver' ? 'この部屋は、ちがう版で作られています。みんなで画面を読み込み直して、部屋を作り直してください' : 'つながりませんでした。電波を確かめて、もう一度どうぞ'; } b.disabled = false; b.textContent = t; }
function online() { if (API) return true; $('msg').textContent = 'みんなで遊ぶ機能は、まだ準備中です（ひとりでは遊べます）'; return false; }
const store2 = r => { if (!P.test) store('aosu_room', { r, at: Date.now() }); };
const digitsOf = v => String(v).replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\D/g, '');
function enter(b, v) {
  const r = digitsOf(v); if (!/^[1-9]\d{3}$/.test(r)) { $('jmsg').textContent = '4けたの番号を入れてください'; return; } full();
  wait(b, async () => { reset(); await link.join(r); if (!sameRule((link.log.find(e => e[0] === 'V') || [])[1])) { link.stop(); link.r = ''; reset(); throw new Error('ver'); } rebuild(); store2(r); if (S() && mySeat() >= 0) { begin(); if (S().seats[me].away) act([0, me, 'z'], false); } else { go('lobby'); if (!S() && !room.people.some(p => p.id === P.id) && room.people.length < 4) joinMe(); } });
}
function sayBye(ev) { fetch(API, { method: 'POST', keepalive: true, body: JSON.stringify({ op: 'add', r: link.r, n: 0, ev }) }).catch(() => {}); }
function leave() {
  if (!link.local && S() && mySeat() >= 0 && S().phase !== 'over' && !S().seats[mySeat()].away) sayBye([0, mySeat(), 'a']); else if (!link.local && !S() && link.r) sayBye(['L', P.id]);
  const kept = link.local && slot && S() && S().phase !== 'over' ? slot : 0;   // ひとり旅の途中でやめた時は、どこに保存したかを知らせる
  link.stop(); link.r = ''; reset(); if (lock) lock.release().catch(() => {}); $('net').classList.remove('on'); go('title'); if (kept) toast(`「保存${kept}」に保存しました`);
}
// n＝保存場所。省くと、いまの旅と同じ場所（終わった旅の「もう一回」）
function solo(log, n) { reset(); slot = n || slot || 1; link.practice(newId() + newId(), log); if (!log) { link.send(['V', VER]); link.send(['O', P.years, P.level, P.back, P.sea]); joinMe(); go('lobby'); } else { rebuild(); if (room.ver < UP) link.send(['U', UP]); if (S()) begin(); else go('lobby'); } }
const soloText = i => i ? `${i.years}年の旅　${i.y}年目 ${MONTHS[i.m]}月` : '旅のとちゅう', soloWhen = at => { const d = new Date(at); return `${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
// 保存場所をえらぶ窓：つづきから遊ぶ・空いている場所で新しく始める・いらない旅を消す
function soloWin() {
  const B = $('soloBox'), close = () => $('solo').classList.remove('on'); head(B, 'ひとり旅の保存', `${SLOTS.length}か所まで、旅を取っておけます`);
  for (const n of SLOTS) {
    const raw = soloGet(n), q = soloLive(n), d = el('div', 'seat slot'), sp = el('span', '', '保存' + n), bs = el('div', 'btns');
    if (q) { d.append(avatar(q.info ? q.info.char : P.char, 46, 50, 0.4, 'idle', 'n')); sp.append(el('i', '', soloText(q.info)), el('i', '', `${soloWhen(q.at)} に遊んだ`)); bs.append(btn('sub on', 'つづき', () => { close(); full(); solo(q.log, n); }), btn('sub', '消す', () => soloDel(n))); }
    else { const c = el('canvas'); c.width = c.height = 1; c.style.opacity = 0; d.append(c); if (raw) sp.append(el('i', '', '前の版の旅です'), el('i', '', 'つづきは遊べません')); else sp.append(el('i', '', 'あいています')); bs.append(btn('sub', 'ここで始める', () => { close(); full(); solo(null, n); })); }
    d.append(sp, bs); B.append(d);
  }
  if (SLOTS.every(n => soloLive(n))) { const p = el('p', 'c', '新しい旅を始める時は、どれかを消してください'); p.style.marginTop = '8px'; B.append(p); }
  const r = el('div', 'row'); r.style.marginTop = '10px'; r.append(btn('main', 'とじる', close)); B.append(r); $('solo').classList.add('on');
}
function soloDel(n) {
  const B = $('soloBox'), q = soloGet(n); head(B, `「保存${n}」を消しますか？`, (q && sameRule(q.v) ? soloText(q.info) + '\n' : '') + '消すと、元にはもどせません');
  const r = el('div', 'row'); r.style.marginTop = '10px'; r.append(btn('main', 'やめる', soloWin), btn('sub del', '消す', () => { store(soloKey(n), null); title(); soloWin(); })); B.append(r);   // 消す方を目立たせない（押しまちがいを防ぐ）
}
$('solo').addEventListener('click', e => { if (e.target === $('solo')) $('solo').classList.remove('on'); });
// 取ってある旅がなければ、そのまま「保存1」で始める。あれば、つづきか新しい旅かをえらぶ窓を出す
$('bSolo').addEventListener('click', () => { snd.tap(); if (!ready()) return; if (SLOTS.some(n => soloLive(n))) soloWin(); else { full(); solo(null, 1); } });
$('bNew').addEventListener('click', e => { snd.tap(); if (!ready() || !online()) return; full(); wait(e.currentTarget, async () => { reset(); const r = await link.create([['V', VER], ['O', P.years, P.level, P.back, P.sea], ['J', P.id, P.name, P.char]]); store2(r); go('lobby'); }); });
$('bJoin').addEventListener('click', () => { snd.tap(); if (!ready() || !online()) return; $('jmsg').textContent = ''; $('code').value = hashRoom; go('join'); if (!hashRoom) $('code').focus(); });
$('jBack').addEventListener('click', () => { snd.tap(); go('title'); });
$('jGo').addEventListener('click', e => { snd.tap(); enter(e.currentTarget, $('code').value); }); $('code').addEventListener('keydown', e => { if (e.key === 'Enter') $('jGo').click(); });
$('bHow').addEventListener('click', () => { snd.tap(); help(); }); $('bRank').addEventListener('click', () => { snd.tap(); showRank(); });
const mark = () => { $('bBgm').textContent = '音楽 ' + (P.bgm ? 'オン' : 'オフ'); $('bBgm').classList.toggle('on', P.bgm); $('bFull').textContent = '全画面 ' + (P.full ? 'オン' : 'オフ'); $('bFull').classList.toggle('on', P.full); $('bFull').style.display = !INAPP && document.documentElement.requestFullscreen && matchMedia('(pointer:coarse)').matches ? '' : 'none'; };
$('bBgm').addEventListener('click', () => { P.bgm = !P.bgm; save(); AOBGM.on(P.bgm); mark(); }); $('bFull').addEventListener('click', () => { snd.tap(); P.full = !P.full; save(); mark(); if (!P.full && document.fullscreenElement) document.exitFullscreen(); });
$('name').addEventListener('change', () => { P.name = $('name').value.trim().slice(0, 8); save(); $('name').classList.remove('need'); }); $('name').addEventListener('keydown', e => { if (e.key === 'Enter') $('name').blur(); });
function title() {
  $('name').value = P.name; const C = $('chars'); if (!C.children.length) NARABI.forEach(i => { const m = CAST[i], b = btn('ch', '', () => { P.char = i; save(); title(); }); b.setAttribute('aria-label', m.name); b.append(avatar(i, 56, 62, 0.48, 'idle', 'n'), el('span', m.name.length > 6 ? 'long' : '', m.name)); C.append(b); }); [...C.children].forEach((b, k) => { const on = NARABI[k] === P.char; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); mark();
  const sk = E.SKILL[P.char]; $('skill').replaceChildren(el('em', '', `特技「${sk[0]}」`), sk[1]);
  const A = $('again'); A.replaceChildren(); const o = P.test ? null : load('aosu_room', null), kept = SLOTS.filter(n => soloLive(n));
  if (o && API && Date.now() - o.at < 86400000) A.append(btn('sub on', `つづき（部屋 ${o.r}）`, b => { if (ready()) enter(b, o.r); }));
  if (kept.length) A.append(btn('sub on', kept.length > 1 ? `ひとり旅のつづき（${kept.length}つ）` : 'ひとり旅のつづき', () => { if (!ready()) return; const q = kept.length === 1 && soloLive(kept[0]); if (q) { full(); solo(q.log, kept[0]); } else soloWin(); }));
}

// ---------- 出発の前（待ち合わせ） ----------
function lobby() {
  const k = JSON.stringify([room.people, room.opt, room.game, link.r, !!S(), S() && S().seats.map(x => [x.id, x.cpu, x.away])]); if (k === lobbyKey) return; lobbyKey = k;
  const local = link.local; $('lShare').style.display = local ? 'none' : ''; $('lCode').textContent = local ? '' : link.r; const L2 = $('lSeats'); L2.replaceChildren(); const mine = room.people.findIndex(p => p.id === P.id), O = $('lOpt'); O.replaceChildren();
  if (S()) {                                         // もう始まっている部屋：空いている席に入れる
    if (mySeat() >= 0) { begin(); return; } $('lTitle').textContent = 'もう出発しています'; const fr = S().seats.map((x, i) => [x, i]).filter(([x]) => x.cpu || x.away);
    S().seats.forEach((x, i) => { const d = el('div', 'seat' + (x.cpu ? ' cpu' : '')); d.append(avatar(x.char, 46, 50, 0.4, 'idle', 'n')); const sp = el('span', '', label(i)); sp.append(el('i', '', '物件' + E.count(S(), i) + 'こ' + (x.cpu ? '・コンピューター' : x.away ? '・おまかせ中' : ''))); d.append(sp); if (x.cpu || x.away) d.append(btn('sub on', 'この席に入る', () => act(['T', P.id, i, P.name], false))); L2.append(d); });
    $('lNote').textContent = fr.length ? 'コンピューターの席に、途中から入れます。' : 'いまは満席です。'; $('lStart').style.display = 'none'; return;
  }
  $('lTitle').textContent = local ? 'ひとり旅の準備' : '部屋の番号';
  for (let i = 0; i < 4; i++) { const p = room.people[i], d = el('div', 'seat' + (p ? '' : ' cpu')); if (p) { d.append(avatar(p.char, 46, 50, 0.4, 'wave', 'joy')); const sp = el('span', '', p.name + (p.id === P.id ? '（あなた）' : '')); sp.append(el('i', '', CAST[p.char].name + '・' + E.SKILL[p.char][0] + (i || local ? '' : '・部屋をつくった人'))); d.append(sp); } else { const c = el('canvas'); c.width = c.height = 1; c.style.opacity = 0; d.append(c, el('span', '', local ? 'コンピューター' : 'あき')); d.lastChild.append(el('i', '', local ? '出発の時に決まります' : 'コンピューターが入ります')); } L2.append(d); }
  const host = mine === 0, set = (n, v) => { if (!host) return; P[n] = v; save(); const o = { years: P.years, level: P.level, back: P.back, sea: P.sea }; act(['O', o.years, o.level, o.back, o.sea], false); if (n === 'sea') toast(v ? '多め：目的地の3割ほどが夢の国。\n「夢の国シーズン」が来る年があります' : 'ふつう：日本じゅうから まんべんなく。\n夢の国は1割ほどです'); if (n === 'back') toast(v ? (o.years > 1 ? 'あり：最後の年は、下の人ほど賞金アップ。' + (link.local ? '' : '\n3月に、みんなで「最後の大勝負」！') : link.local ? '1年のひとり旅では、ありでも なしでも同じです' : 'あり：3月に、みんなで「最後の大勝負」をします') : 'なし：さいごまで実力勝負の旅です'); if (!link.local) { room.opt = o; } lobbyKey = ''; };
  for (const [cap, n, list] of [['旅の長さ（1年で約20分）', 'years', [[1, '1年'], [2, '2年'], [3, '3年'], [5, '5年'], [10, '10年'], [20, '20年']]], ['コンピューター', 'level', [[0, 'よわい'], [1, 'ふつう'], [2, 'つよい']]], ['最後の年の一発逆転', 'back', [[1, 'あり'], [0, 'なし']]], ['夢の国', 'sea', [[1, '多め'], [0, 'ふつう']]]]) { const d = el('div', 'opt' + (list.length > 5 ? ' six' : '')); d.append(el('span', '', cap)); for (const [v, t] of list) { const b = btn('sub' + (room.opt[n] === v ? ' on' : ''), t, () => set(n, v)); b.disabled = !host && room.opt[n] !== v; d.append(b); } if (n === 'back') O.append(el('div', 'pair')); (n === 'back' || n === 'sea' ? O.lastChild : O).append(d); }   // 2つから選ぶ設定は、横に並べる
  if (local) { const d = el('div', 'opt'); d.append(el('span', '', `表示の速さ（${SPEED_NOTE[speed()]}）`)); SPEEDS.forEach((t, v) => d.append(btn('sub' + (speed() === v ? ' on' : ''), t, () => { P.speed = v; save(); lobbyKey = ''; }))); O.append(d); }
  $('lNote').textContent = mine < 0 ? 'この部屋は満席です。' : local ? `この旅は「保存${slot}」に入ります。とちゅうでやめても、つづきから遊べます。` : host ? 'そろったら「出発する」を押してください。' : `${room.people[0].name}さんが出発するのを待っています。`; $('lStart').disabled = !host; $('lStart').style.display = host ? '' : 'none';
}
$('lStart').addEventListener('click', () => { snd.tap(); full(); act(['S', room.game + 1], false); $('lStart').disabled = true; setTimeout(() => { $('lStart').disabled = false; }, 4000); }); $('lOut').addEventListener('click', () => { snd.tap(); leave(); });
$('lShare').addEventListener('click', async () => { snd.tap(); const url = location.origin + location.pathname + '#r=' + link.r, text = `てつたびナイトで遊ぼう！ 部屋の番号は ${link.r}`; try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text + '\n' + url); toast('コピーしました。LINEなどに貼ってください'); } catch (e) { toast('番号 ' + link.r + ' を伝えてください'); } });

// ---------- メニュー・ひとこと・説明・地図の操作 ----------
for (const id of ['menu', 'help', 'hand']) $(id).addEventListener('click', e => { if (e.target === $(id)) $(id).classList.remove('on'); });
const DI = id => { const s = S(); return s && E.ways(s) ? M.distW(id) : M.dist(id); };   // いまの旅の地図での歩数（版31から抜け道をふくむ）
let shinAt = null;                                  // 新幹線の路線図を出している時の、もとの駅（版31。-1＝もとの駅なし・null＝出していない）
const showShin = id => { routeAt = null; shinAt = id; const l = id >= 0 ? [id, ...[1, 2, 3, 4, 5, 6].flatMap(n => M.shinExact(id, n).map(o => o.to))] : M.stations.filter(x => x.shin).map(x => x.id); manual = fit(l, 96, baseZ()); camMode = 'manual'; key = ''; toast(id >= 0 ? `${M.nodes[id].name}駅から 行ける駅（数字＝さいころの目）` : '新幹線の路線図（駅をタップで 行ける駅）'); };
const hideShin = () => { shinAt = null; $('toast').classList.remove('on'); camMode = 'follow'; key = ''; };
// 新幹線で行ける駅を、さいころの目ごとに並べる（駅の説明と、乗る前の確認の窓）
const shinList = id => { const box = el('div', 'shinlist'); for (let n = 1; n <= 6; n++) { const r = el('p', ''); r.append(el('b', '', String(n)), el('span', '', M.shinExact(id, n).map(o => M.nodes[o.to].name + (o.to === S().dest ? '（目的地）' : '')).join('・'))); box.append(r); } return box; };
let routeAt = null;                                 // 地図に路線を出している空港（版30。出していない時は null）
const showRoutes = id => { shinAt = null; routeAt = id; manual = fit([id, ...M.routes[id]], 96, baseZ()); camMode = 'manual'; key = ''; };
const lookAt = id => { const n = M.nodes[id]; manual = { x: n.x, y: n.y, z: baseZ() * 0.8 }; camMode = 'manual'; key = ''; };
// 新幹線や飛行機に乗る前の確認：お金がかかるので、どうなるかを見せてから乗る
function rideSure(kind) {
  const B = $('sureBox'), s = S(), p = s.seats[me], v = E.fare(s, kind), shin = kind === 'shin', close = () => $('sure').classList.remove('on');
  if (kind === 'bus') {                              // 夢の国 直行便：ただ。わたったあと、同じ番で さいころを振れる
    const to = E.busTo(s, p.at), r = el('div', 'row'), w = el('p', 'c'); head(B, `${M.nodes[to].name}へ わたりますか？`, '夢の国 直行便・料金は かかりません'); w.append(...(to === s.dest ? ['わたった先が 目的地です！'] : ['わたったあと、そのまま', el('br'), 'さいころを振って すすめます。', el('br'), el('small', '', '（1つの番に 1回だけ）')])); B.append(w);
    r.style.marginTop = '10px'; r.append(btn('sub', 'やめる', close), btn('main', to === s.dest ? '目的地へ出発！' : 'わたる', () => { close(); play('w'); })); B.append(r); $('sure').classList.add('on'); return;
  }
  head(B, shin ? '新幹線に乗りますか？' : '飛行機に乗りますか？', `料金は ${money(v)} です`);
  const why = el('p', 'c'); const exact = shin && E.shinExact(s), sq = !shin && E.airSq(s); why.append(exact ? 'さいころを1つ振って、出た目の数' : shin ? 'さいころを1つ振って、出た目の数だけ' : sq ? '行き先の空港を選んで、' : '空港のある駅の中から、', el('br'), exact ? 'ちょうど先の新幹線の駅へ進みます。' : shin ? '先の新幹線の駅まで進めます。' : sq ? '空港のマスまで飛びます。' : '行き先を選んで飛べます。'); if (sq) why.append(el('br'), el('small', '', '（駅へは、次の番に さいころで進みます）')); if (exact) why.append(el('br'), el('small', '', '（とちゅうの駅では おりられません）')); B.append(why);
  if (sq && E.routed(s)) { const l = E.flyTo(s, p.at), box = el('div', 'stamps routes'); for (const x of l) box.append(el('span', x === M.nodes[s.dest].port ? 'on' : '', M.nodes[x].name.replace('空港', ''))); B.append(el('h3', '', `ここから飛べる空港　${l.length}か所`), box); }   // 版30：お金をはらう前に、飛べる先を見せる
  if (exact) B.append(el('h3', '', 'さいころの目と 行ける駅'), shinList(p.at));   // 版31：お金をはらう前に、行ける駅を見せる
  const m = el('p', 'c tags'); m.append(el('em', '', `持ち金 ${money(p.money)}`), el('em', '', `乗ったあと ${money(p.money - v)}`)); B.append(m);
  const r = el('div', 'row'); r.style.marginTop = '10px'; r.append(btn('sub', 'やめる', close), btn('main', shin ? '乗る' : '飛ぶ', () => { close(); play(shin ? 'x' : 'f'); })); B.append(r); $('sure').classList.add('on');
}
function menu() {
  const B = $('menuBox'), s = S(), m = el('div', 'menu'), x = me >= 0 ? s.seats[me] : null; head(B, link.local ? `メニュー（保存${slot}）` : 'メニュー（部屋 ' + link.r + '）');
  const tide = E.tide(s), info = [`目的地の賞金 ${fmt(s.bonus)}`, s.infl > 1 ? `賞金は1年目の 約${s.infl}倍` : '', E.seasonal(s) && s.dreamy && M.nodes[s.dest].dream ? '夢の国シーズン' + (s.dreamy.left ? `（このあと あと${s.dreamy.left}か所）` : '（さいごの目的地）') : '', s.back ? '大逆転ボーナス ' + [0, 1, 2, 3].filter(i => s.back[i] > 1).sort((x, y) => s.back[y] - s.back[x]).map(i => `${label(i)}さん${s.back[i]}倍`).join('・') : '', tide[0] >= 1.5 ? '夏：青マス多め・赤マス少なめ' : tide[1] >= 1.5 ? '冬：赤マス多め・青マス少なめ' : '', s.eco > 0 ? `好景気（あと${s.ecoLeft}か月）` : s.eco < 0 ? `不景気（あと${s.ecoLeft}か月）` : '', s.fest ? `${M.nodes[s.fest.node].name}で${s.fest.kind === 'm' ? 'ライブ' : 'パレード'}（あと${s.fest.left}か月）` : '', Object.keys(s.traps).length ? `影マス ${Object.keys(s.traps).length}つ` : ''].filter(Boolean), t0 = el('p', 'c tags'); info.forEach(v => t0.append(el('em', '', v))); B.append(t0);
  const t = (on, a, b, fn) => m.append(btn('sub' + (on ? ' on' : ''), on ? a : b, fn)), close = () => $('menu').classList.remove('on');
  if (x && s.phase !== 'over') t(x.away, 'おまかせ中（もどる）', 'おまかせにする', () => { if (x.away) goBack(); else act([0, me, 'a'], false); close(); });
  if (link.local) m.append(btn('sub', '表示の速さ：' + SPEEDS[speed()], () => { P.speed = (speed() + 1) % 3; save(); menu(); }));   // みんなで遊ぶ時は全員同じ速さ
  t(P.bgm, '音楽 オン', '音楽 オフ', () => { P.bgm = !P.bgm; AOBGM.on(P.bgm); save(); menu(); }); t(P.se, '効果音 オン', '効果音 オフ', () => { P.se = !P.se; save(); menu(); });
  if (x) m.append(btn('sub', 'スタンプ帳', stampView));
  m.append(btn('sub', 'あそびかた', () => { close(); help(); }), btn('sub', '目的地を見る', () => { close(); lookAt(s.dest); }));
  m.append(btn('sub', 'クルーズのムービー', () => { close(); voyageStep(me, 'dream', true); }));
  if (s.big && s.big.length) m.append(btn('sub', '夢の大事業', bigView));
  if (s.fest) m.append(btn('sub', '会場を見る', () => { close(); lookAt(s.fest.node); }));
  m.append(btn('sub', '夢の国を見る', () => { close(); lookAt(M.byName['お城の広場']); }), btn('sub', 'ひみつの島を見る', () => { close(); lookAt(M.isle); }), btn('sub', link.local && s.phase !== 'over' ? '保存して もどる' : 'やめて もどる', () => { close(); leave(); }));
  B.append(m); const r = el('div', 'row'); r.style.marginTop = '10px'; r.append(btn('main', 'とじる', close)); B.append(r); $('menu').classList.add('on');
}
function help() { const B = $('helpBox'); head(B, 'あそびかた'); WORDS.howto.forEach(([h, p]) => B.append(el('h3', '', h), el('p', '', p))); B.append(el('h3', '', 'キャラの特技')); E.SKILL.forEach((k, i) => B.append(el('p', '', `・${CAST[i].name}「${k[0]}」：${k[1]}`))); B.append(el('h3', '', `カードの一覧（${E.CARDS.length}種類）`)); for (const c of E.CARDS) B.append(el('p', '', `・${c.name}：${c.desc}`)); const r = el('div', 'row sticky'); r.append(btn('main', 'とじる', () => $('help').classList.remove('on'))); B.append(r); $('help').classList.add('on'); B.scrollTop = 0; }
$('bMenu').addEventListener('click', () => { snd.tap(); menu(); });
$('cDest').addEventListener('click', () => { snd.tap(); lookAt(V.dest); });
$('zAll').addEventListener('click', () => { snd.tap(); camMode = camMode === 'all' ? 'follow' : 'all'; key = ''; });
$('zShin').addEventListener('click', () => { snd.tap(); if (shinAt != null) { hideShin(); return; } const at = V.tok[me] ? V.tok[me].at : -1; showShin(at >= 0 && M.nodes[at].shin ? at : -1); });
$('zMe').addEventListener('click', () => { snd.tap(); routeAt = null; shinAt = null; camMode = 'follow'; key = ''; });
$('zSay').addEventListener('click', () => { snd.tap(); const B = $('menuBox'), m = el('div', 'menu'); head(B, 'ひとこと'); WORDS.stamps.forEach((t, i) => m.append(btn('sub', t, () => { $('menu').classList.remove('on'); if (link.local) stamp(['M', P.id, i]); else act(['M', P.id, i], false); }))); const r = el('div', 'row'); r.style.marginTop = '10px'; r.append(btn('main', 'とじる', () => $('menu').classList.remove('on'))); B.append(m, r); $('menu').classList.add('on'); });
const pts = new Map(); let drag = null;
cv.addEventListener('pointerdown', e => { if (screen !== 'game') return; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* なし */ } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, z: cam.z, moved: false }; else if (pts.size === 2) { const [a, b] = [...pts.values()]; drag = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), cx: cam.x, cy: cam.y, z: cam.z, moved: true }; } });
cv.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId) || !drag) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (drag.pinch && pts.size === 2) { const [a, b] = [...pts.values()]; manual = { x: drag.cx, y: drag.cy, z: clamp(drag.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / drag.pinch, 0.12, 2.6) }; camMode = 'manual'; return; }
  if (drag.pinch) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 9) return; drag.moved = true; manual = { x: clamp(drag.cx - dx / drag.z, BOUND[0], BOUND[2]), y: clamp(drag.cy - dy / drag.z, BOUND[1], BOUND[3]), z: drag.z }; camMode = 'manual'; Object.assign(cam, manual); key = '';
});
cv.addEventListener('wheel', e => { if (screen !== 'game') return; e.preventDefault(); manual = { x: cam.x, y: cam.y, z: clamp(cam.z * Math.exp(-e.deltaY * 0.0015), 0.12, 2.6) }; camMode = 'manual'; key = ''; }, { passive: false });
const up = e => {
  if (!pts.delete(e.pointerId)) return; const d = drag; if (pts.size) return; drag = null; if (!d || d.moved || e.type === 'pointercancel') return;
  if (skipStep()) return; const s = S(); if (!s) return;
  const wx = (e.clientX - V.cx) / cam.z + cam.x, wy = (e.clientY - V.cy) / cam.z + cam.y, bd = 34 / Math.min(1, cam.z), near = (list, r) => { let best = null, m = r; for (const n of list) { const k = Math.hypot(n.x - wx, n.y - wy); if (k < m) { m = k; best = n; } } return best; };
  const opt = V.opts && s.turn === me ? near(V.opts.map(i => M.nodes[i]), bd * 1.3) : null;
  if (opt) {                                         // 白い丸をタップ＝えらぶ（黄色になる）。黄色い丸をもう一度タップ＝そこへ進む
    if (opt.id === pick && now() - pickAt > 300 && s.phase === 'move' && !s.seats[me].away) { snd.tap(); play('m', pick); return; }
    pick = opt.id; pickAt = now(); snd.tap(); key = ''; return;
  }
  if (routeAt != null && E.routed(s)) { const a = near([routeAt, ...M.routes[routeAt]].map(i => M.nodes[i]), bd * 0.5); snd.tap(); if (a) sideView(a.id); else { routeAt = null; camMode = 'follow'; key = ''; } return; }   // 路線を出している時：路線の空港をタップ＝その空港の説明／ほかの所をタップ＝線を消して、もとの地図へ
  if (shinAt != null) { const a = near(M.stations.filter(x => x.shin), bd * 0.6); snd.tap(); if (a && a.id !== shinAt) showShin(a.id); else hideShin(); return; }   // 路線図を出している時：駅をタップ＝その駅から行ける所／ほかの所をタップ＝とじる
  const st = near(M.stations, bd), sd = E.airSq(s) ? near(M.ports.concat(M.marts).map(i => M.nodes[i]), bd * 0.7) : null;
  if (sd && (!st || Math.hypot(sd.x - wx, sd.y - wy) < Math.hypot(st.x - wx, st.y - wy))) { snd.tap(); sideView(sd.id); }   // 空港・カード売り場のマスをタップ＝そのマスの説明（版29）
  else if (st) { snd.tap(); stationView(st.id); }
};
function cardList(id) {                              // 売り場にならぶカードの、名前・はたらき・自分が買う時の値段（版37）
  const s = S(), p = me >= 0 ? s.seats[me] : null, l = el('div', 'two');
  for (const c of E.shopCards(s, id)) { const d = E.CARDS[c], cost = p ? E.cardPrice(s, me, c) : d.price, n = p ? p.cards.filter(x => x === c).length : 0, it = el('div', 'item'), sp = el('span', '', d.name); it.style.setProperty('--c', '#ffc93c'); if (n) sp.append(el('em', 'oshi have', `${n}まい持っている`)); sp.append(el('i', '', d.desc)); it.append(sp, el('b', p && p.money < cost ? 'short' : '', money(cost))); l.append(it); }
  const f = document.createDocumentFragment(); if (p) f.append(el('p', 'c', `持ち金 ${money(p.money)}・カード ${p.cards.length}まい（${E.handMax(p)}まいまで）`)); f.append(l); return f;
}
const canGo = id => me >= 0 && S().turn === me && S().phase === 'move' && !S().seats[me].away && !busy() && S().opts && S().opts.some(o => o.to === id);   // 自分の番の行き先なら、窓からそのまま進める
function sideView(id) {                              // 空港のマス・カード売り場のマスの説明（版29）
  const s = S(), n = M.nodes[id], B = $('menuBox'), at = M.nodes[n.st]; head(B, n.name, `${n.area}・${at.name}${at.dream ? '' : '駅'}のとなり\n目的地まで ${DI(s.dest)[id]}マス`);
  if (n.type === 'a') { B.append(el('p', 'c', `ぴったり止まると、次の番から\n飛行機に乗れます（料金 ${money(E.fare(s, 'air'))}）。\n飛ぶ先も 空港のマスです。\n駅へは、さいころで進みます。`));
    if (E.routed(s)) { const l = M.routes[id], d = DI(s.dest), box = el('div', 'stamps routes'); for (const x of l) box.append(el('span', x === M.nodes[s.dest].port ? 'on' : '', M.nodes[x].name.replace('空港', ''))); B.append(el('h3', '', `ここから飛べる空港　${l.length}か所`), box, el('p', 'c', (l.includes(M.nodes[s.dest].port) ? '赤い印は、目的地のとなりの空港です。\n' : '') + '路線のない空港へは、乗りつぎで行けます。')); } }
  else B.append(el('p', 'c', (E.ways(s) && n.fine ? 'ここは 名店です。高いカードが そろっています。\n' : '') + (canGo(id) ? '' : 'ぴったり止まると、\nカードを買ったり 売ったりできます。')), el('h3', '', '売っているカード'), cardList(id));
  const close = () => $('menu').classList.remove('on'), r = el('div', 'row sticky'), go = n.type === 'v' && canGo(id);
  if (go) r.append(btn('sub', 'とじる', close), btn('main', 'ここに進む', () => { close(); pick = id; play('m', id); })); else if (n.type === 'a' && E.routed(s)) { r.append(btn('sub', 'とじる', close), btn('main', '地図で見る', () => { close(); showRoutes(id); toast(`${n.name}から 飛べる空港（地図をタップで とじる）`); })); } else r.append(btn('main', 'とじる', close)); B.append(r); $('menu').classList.add('on'); B.scrollTop = 0;
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
addEventListener('pointerdown', e => { if (e.target === document.body || e.target === $('game')) skipStep(); });

// ---------- 花火（最後の結果） ----------
let bits = []; const cues = []; const LAMPS = ['#ff8fb1', '#ffe27a', '#9be15d', '#8fd3ff', '#d6a8ff'];
function burst(n) { for (let i = 0; i < n * (calm ? 1 : 2); i++) cues.push(now() + i * 320); }
function sparks(dt) {
  while (cues.length && cues[0] < now()) { cues.shift(); const x = (0.15 + Math.random() * 0.7) * W, y = (0.08 + Math.random() * 0.3) * H, c = LAMPS[Math.floor(Math.random() * 5)], n = calm ? 12 : 40; for (let i = 0; i < n; i++) { const a = i / n * TAU, v = (0.75 + Math.random() * 0.35) * Math.min(W, H) * 0.4; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, l: 1.1 }); } }
  bits = bits.filter(b => (b.l -= dt) > 0); for (const b of bits) { b.vx *= 1 - dt * 2.3; b.vy = b.vy * (1 - dt * 2.3) + 90 * dt; b.x += b.vx * dt; b.y += b.vy * dt; f.globalAlpha = clamp(b.l * 1.3, 0, 1); f.fillStyle = b.c; f.beginPath(); f.arc(b.x, b.y, 2.4, 0, TAU); f.fill(); } f.globalAlpha = 1;
}

let lt = now(); function frame() {
  requestAnimationFrame(frame); const n = now(), dt = Math.min(0.05, (n - lt) / 1000); if (dt < 0.012) return; lt = n; const t = n / 1000; music(); gloomUI();
  try { pump(); if (screen === 'game' || screen === 'lobby') sync(); } catch (e) { if (DEV) { console.error(e); window.__err = String(e && e.stack || e); } }
  camera(dt);
  if (AOVOYAGE.playing) return;
  g.setTransform(D, 0, 0, D, 0, 0); f.setTransform(D, 0, 0, D, 0, 0); f.clearRect(0, 0, W, H);
  const playing = screen === 'game' && S();
  if (playing) { const s = S(), at = s.seats[s.turn] ? s.seats[s.turn].at : -1, flying = s.phase === 'move' && s.fly === 'air' && E.routed(s) && M.nodes[at].type === 'a' && !busy(); if (flying) routeAt = null; V.routes = !E.routed(s) ? null : routeAt != null ? routeAt : flying ? at : null; V.routeTo = V.routes != null ? M.routes[V.routes] : null; }   // 版30：空港の路線を地図に出す（見たい空港を選んだ時と、飛ぶ先を選んでいる間）
  if (playing) { const s = S(), p = s.seats[s.turn], riding = s.phase === 'move' && s.fly === 'shin' && p && !busy(); if (riding) shinAt = null; V.shin = riding ? { from: p.at, max: s.dice[0] } : shinAt != null ? { from: shinAt, max: 6 } : null; $('zShin').classList.toggle('on', shinAt != null); }   // 版31：新幹線の路線図（ボタンを押した時と、新幹線の行き先を選んでいる間）
  V.mine = me; DR.map(g, cam, W, H, playing ? S() : null, playing ? V : { cx: V.cx, cy: V.cy, tok: [], floats: [], dest: -1, opts: null, path: null, mi: TITLE_MI, calm }, t);
  if (screen !== 'game') { g.fillStyle = 'rgba(9,12,44,.5)'; g.fillRect(0, 0, W, H); }
  if (playing) drawDice(); HANABI.step(dt, f, W, H, t, HAI.who, DR.txt); AOARRIVE.step(dt, f, W, H, t, HAI.who, DR.txt); AOGIANT.step(dt, f, W, H, t); AOSAIGAI.step(dt, f, W, H, t); AOYUME.step(dt, f, W, H, t); sparks(dt); if (banArt) banArt(t);
  for (const a of avs) if (a.cv.isConnected) a.draw(t); else a.dead = true; avs = avs.filter(a => !a.dead);
}
const TITLE_MI = (new Date().getMonth() + 9) % 12;   // 題名の画面は、今の季節の景色
let hashRoom = '';
$('ver').textContent = 'ver.' + VER;
size(); go('title'); requestAnimationFrame(frame);
const redraw = () => { key = ''; lobbyKey = ''; }; if (document.fonts && document.fonts.load) document.fonts.load('800 20px "Kaisei Decol"', '福井').then(redraw).catch(() => {});
{ const m = location.hash.match(/[#&]r=(\d{4})/); if (m) { history.replaceState(null, '', location.pathname + location.search); hashRoom = m[1]; if (P.name && API) enter($('jGo'), m[1]); else $('msg').textContent = `なまえとキャラを決めて「部屋にはいる」を押してください（番号 ${m[1]}）`; } }
// 新しい版が出ていたら知らせる（古い画面のまま遊ぶと、みんなと進み方がずれるため）
fetch('ver.txt?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { if (+t > VER) { const b = $('newver'); b.style.display = ''; b.addEventListener('click', () => location.reload()); } }).catch(() => {});
// 画面が大きくなったまま戻らない時の守り。iPhone の Safari は「拡大しない」の指定を無視でき、いちど拡大すると読み直しても倍率が残る（別の宛先として開き直すと戻る）
// 大きさは「枠の幅 ÷ 見えている幅」で見る（Safari の「文字を大きく」は枠ごと変わるので、ここには出ない）
{
  const vv = window.visualViewport, root = document.documentElement, zoomOf = () => vv && vv.width ? root.clientWidth / vv.width : 1, isBig = () => zoomOf() > 1.04;
  const free = DEV && /[?&]zoomok\b/.test(location.search);   // 手元の確認：わざと拡大できるようにして、戻り方を見る
  if (free) root.style.touchAction = document.body.style.touchAction = 'auto';
  // 1. つまんで拡大する動きを止める（大きくなってしまった後は、つまんで戻せるように通す）
  for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => { if (!free && !isBig()) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', e => { if (!free && e.cancelable && e.touches.length > 1 && !isBig()) e.preventDefault(); }, { passive: false });
  // 2. 大きくなっていたら、開き直して戻す。旅の途中なら、戻った後で同じ旅を開く
  const mem = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* 覚えられない端末でも進む */ } return null; };
  const fix = () => { mem('aosu_back', link.local ? (link.log.some(e => e[0] === 'S') ? 'solo' + slot : $('jGo').disabled ? hashRoom : '') : link.r || ''); const q = new URLSearchParams(location.search); q.set('z', Date.now() % 100000); location.replace(location.pathname + '?' + q + location.hash); };
  // 自動で戻すのは1分に2回まで（うまく戻らない端末で、開き直しを繰り返さないため。覚えられない端末では自動にしない）
  const tried = () => { try { const a = (sessionStorage.getItem('aosu_zoom') || '').split(',').filter(t => t && Date.now() - t < 60000); if (a.length >= 2) return true; a.push(Date.now()); sessionStorage.setItem('aosu_zoom', a.join(',')); return false; } catch (e) { return true; } };
  $('bigFix').addEventListener('click', fix);
  let timer = 0;
  const check = () => {
    const big = isBig(), bar = $('bigbar'); root.classList.toggle('bigview', big); bar.classList.toggle('on', big); clearTimeout(timer); if (!big) return;
    bar.style.transform = `translate(${vv.offsetLeft}px,${vv.offsetTop}px) scale(${1 / zoomOf()})`;
    // 題名の画面は、失う物がないので自動で戻す（なまえを打っている間と、部屋をつくる・部屋に入る途中は待つ）
    timer = setTimeout(() => { if (isBig() && screen === 'title' && document.activeElement !== $('name') && !$('jGo').disabled && !$('bNew').disabled && !tried()) fix(); }, 700);
  };
  if (vv) { vv.addEventListener('resize', check); vv.addEventListener('scroll', check); $('name').addEventListener('blur', check); check(); }
  // 開き直した後：宛先の印を消し、旅の途中だったら同じ旅を開く
  if (/[?&]z=\d/.test(location.search)) { const q = new URLSearchParams(location.search); q.delete('z'); const s = q.toString(); history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash); }
  const back = mem('aosu_back'); mem('aosu_back', null);
  const sm = (back || '').match(/^solo(\d)$/);
  if (sm) { const q = soloLive(+sm[1]); if (q) solo(q.log, +sm[1]); } else if (back && P.name && API) enter($('jGo'), back);
}
if (DEV) window.__game = { rebuild, news, ceremony, fin, settleView, anchorOf, tradeAll, look: (x, y, z) => { manual = { x, y, z: z || baseZ() }; camMode = 'manual'; key = ''; }, kingShow, banner, snd, fake(c) { ac = c; mixer = null; grain = null; }, show, sync, P, link, E, V, cam, get S() { return S(); }, get me() { return me; }, get room() { return room; }, get screen() { return screen; }, get slot() { return slot; }, soloWin, get busy() { return busy(); }, get pick() { return pick; }, set pick(v) { pick = v; }, play, act, solo, leave, enter, pump, frame, skip: () => { if (cur) cur.d = 0; }, rush: () => { clearSteps(); syncV(); }, voyage: (to, from) => voyageStep(me, to || 'dream', true, from), drain: () => { let n = 0; while (cur || steps.length) { let c = cur; if (!c) { c = steps.shift(); c.t0 = now(); c.d = 0; if (c.start) c.start(); } cur = null; if (c.update) c.update(1); if (c.end) c.end(); n++; } syncV(); key = ''; return n; }, views: { bigView, shopView, handView, owned, stationView, stampView, settleView, fin, askView, menu, help } };
})();
