// てつたびナイトのBGM（このゲーム用に作った曲で、既存の曲は使っていない）。
// 8分音符を1コマにしてくり返す。曲ごとに「伴奏の型（style）」と「主旋律の楽器（lead）」を持つ。
window.AOBGM = (() => {
'use strict';
const CHORD = {
  F: { r: 41, a: [65, 69, 72] }, G: { r: 43, a: [67, 71, 74] }, Em: { r: 40, a: [64, 67, 71] }, Am: { r: 45, a: [64, 69, 72] }, C: { r: 48, a: [64, 67, 72] },
  Dm: { r: 38, a: [65, 69, 74] }, Bb: { r: 46, a: [65, 70, 74] }, Gm: { r: 43, a: [67, 70, 74] }, E: { r: 40, a: [64, 68, 71] },
};
// 1小節ごとに「音の高さ:長さ(コマ)」を並べる。0 は休み
const SONGS = {
  title: { bpm: 118, style: 'march', lead: 'brass', ch: 'C G Am F C G F G Am Em F C Dm G C C', mel: [
    '72:1 72:1 76:1 79:1 84:3 79:1', '83:2 79:1 74:1 79:4', '81:1 81:1 84:1 88:1 86:2 84:2', '81:2 77:1 81:1 84:4', '72:1 72:1 76:1 79:1 84:3 88:1', '86:2 83:1 79:1 86:4', '84:2 81:2 77:1 81:1 84:2', '83:2 86:2 91:2 0:2',
    '88:3 84:1 81:4', '83:3 79:1 76:4', '81:1 84:1 81:1 77:1 81:2 84:2', '79:2 76:2 72:2 76:1 79:1', '77:2 81:2 86:2 84:1 81:1', '83:1 84:1 86:2 91:2 86:2', '84:3 88:1 91:2 88:2', '84:4 0:4'] },
  rail: { bpm: 128, style: 'march', lead: 'brass', ch: 'C F C G Am F G C C F C G Am F G C', mel: [
    '72:1 76:1 79:2 76:1 79:1 84:2', '81:2 77:1 81:1 84:2 81:2', '79:1 76:1 72:2 74:1 76:1 79:2', '74:2 79:2 83:3 0:1', '84:2 81:1 76:1 81:2 84:2', '81:1 77:1 72:2 77:1 81:1 84:2', '83:1 79:1 74:2 79:1 83:1 86:2', '84:3 79:1 84:2 0:2',
    '88:2 84:1 79:1 84:2 88:2', '89:2 84:1 81:1 84:4', '88:1 86:1 84:1 79:1 76:2 79:2', '86:4 83:2 79:2', '81:1 84:1 88:2 86:1 84:1 81:2', '77:2 81:2 84:2 89:2', '86:1 83:1 79:1 83:1 86:2 91:2', '84:6 0:2'] },
  summer: { bpm: 136, style: 'bounce', lead: 'brass', ch: 'F G C Am Dm G C C F G Em Am Dm G C G', mel: [
    '81:1 84:1 0:1 81:1 77:2 81:2', '83:1 86:1 0:1 83:1 79:2 83:2', '84:2 88:2 91:3 88:1', '84:2 81:1 84:1 88:4', '86:1 86:1 81:1 77:1 81:2 86:2', '83:1 83:1 79:1 74:1 79:2 83:2', '84:1 79:1 76:1 79:1 84:2 88:2', '84:6 0:2',
    '89:3 86:1 81:4', '91:3 86:1 83:4', '88:2 86:1 83:1 79:2 83:2', '81:2 84:2 88:2 84:2', '86:2 84:1 81:1 77:2 81:2', '83:2 86:2 89:2 86:2', '88:1 84:1 79:1 84:1 88:2 91:2', '86:4 0:4'] },
  autumn: { bpm: 104, style: 'soft', lead: 'flute', ch: 'Am F C G Am F E E Dm G C Am F G Am Am', mel: [
    '76:3 81:1 84:2 83:2', '81:3 77:1 72:4', '79:3 76:1 72:2 76:2', '74:4 79:2 83:2', '84:3 83:1 81:2 76:2', '77:2 81:2 84:4', '83:2 80:2 76:2 80:2', '83:6 0:2',
    '81:2 86:2 89:3 86:1', '83:2 79:2 86:4', '84:2 79:2 76:3 79:1', '81:4 84:4', '81:3 77:1 81:2 84:2', '86:2 83:2 79:4', '84:2 81:2 76:2 72:2', '69:6 0:2'] },
  winter: { bpm: 112, style: 'soft', lead: 'bell', ch: 'Dm Bb F C Dm Bb C C Gm Dm Bb F Gm Bb C C', mel: [
    '74:2 81:2 77:2 81:2', '82:2 77:2 74:4', '81:2 84:2 81:2 77:2', '79:2 76:2 72:4', '86:3 84:1 81:2 77:2', '82:2 86:2 89:4', '88:2 84:2 79:2 76:2', '84:6 0:2',
    '82:3 79:1 74:4', '81:3 77:1 74:4', '77:2 82:2 86:2 82:2', '81:2 77:2 72:4', '79:2 82:2 86:2 91:2', '89:2 86:2 82:4', '84:2 88:2 91:2 88:2', '84:4 0:4'] },
  shop: { bpm: 132, style: 'bounce', lead: 'pluck', ch: 'C Am Dm G C Am F G', mel: [
    '76:1 79:1 76:1 72:1 76:2 79:2', '81:1 84:1 81:1 76:1 81:2 84:2', '77:1 81:1 77:1 74:1 77:2 81:2', '79:1 83:1 86:1 83:1 79:4', '84:2 79:1 76:1 79:2 84:2', '88:2 84:1 81:1 84:4', '81:1 77:1 81:1 84:1 89:2 84:2', '86:2 83:2 79:2 0:2'] },
  tanuki: { bpm: 92, style: 'doom', lead: 'brass', ch: 'Am Am Dm E Am Gm E E', mel: [
    '57:3 57:1 60:2 57:2', '64:3 63:1 64:4', '62:3 62:1 65:2 62:2', '64:2 68:2 71:4', '69:3 69:1 72:2 69:2', '70:3 69:1 67:4', '68:1 0:1 68:1 0:1 68:2 65:2', '64:6 0:2'] },
  star: { bpm: 108, style: 'march', lead: 'brass', ch: 'F G Em Am Dm G C C', mel: ['81:3 84:1 89:4', '83:3 86:1 91:4', '88:2 86:1 83:1 79:4', '84:2 83:1 81:1 76:4', '77:2 81:2 86:3 84:1', '83:2 79:2 86:4', '84:3 79:1 76:2 79:2', '84:6 0:2'] },
  trio: { bpm: 122, style: 'bounce', lead: 'brass', ch: 'F C Dm Bb F C Bb C', mel: ['77:1 0:1 77:1 81:1 84:2 0:2', '79:1 0:1 79:1 76:1 72:2 0:2', '74:1 0:1 74:1 77:1 81:2 0:2', '82:1 81:1 79:1 77:1 74:2 0:2', '77:1 81:1 84:1 89:3 88:1 86:1', '84:2 79:1 84:1 88:2 84:2', '86:1 82:1 86:1 89:2 86:1 82:2', '84:2 88:2 84:3 0:1'] },
};
for (const k in SONGS) {
  const s = SONGS[k]; s.key = k; s.ch = s.ch.split(' '); s.len = s.ch.length * 8; s.e8 = 60 / s.bpm / 2; s.at = new Array(s.len).fill(null);
  if (s.mel.length !== s.ch.length) throw new Error('小節の数が違う ' + k);
  s.mel.forEach((bar, b) => { let p = b * 8; for (const q of bar.split(' ')) { const [n, l] = q.split(':').map(Number); if (n) s.at[p] = [n, l]; p += l; } if (p !== b * 8 + 8) throw new Error('小節の長さが違う ' + k + ' ' + (b + 1)); });
}
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function osc(b, type, f, t, end, env, out) {   // env = [[時刻, 音量], …]
  const o = b.ctx.createOscillator(), g = b.ctx.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); for (const [at, v] of env) g.gain.linearRampToValueAtTime(v, at);
  o.connect(g); g.connect(out || b.main); o.start(t); o.stop(end + 0.02); return o;
}
function pluck(b, m, t, dur, vol) {      // 木琴のような音
  for (const [k, v, d] of [[1, 1, dur], [3.93, 0.16, Math.min(dur, 0.12)]]) osc(b, 'sine', hz(m) * k, t, t + d, [[t + 0.008, vol * v], [t + d, 0.0006]]);
}
function brass(b, m, t, dur, vol) {      // ラッパ
  const f = b.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(3000, t + 0.05); f.connect(b.main);
  for (const dt of [-5, 5]) { const o = osc(b, 'sawtooth', hz(m), t, t + dur, [[t + 0.025, vol * 0.42], [t + dur * 0.7, vol * 0.3], [t + dur, 0.0001]], f); o.detune.value = dt; }
}
function flute(b, m, t, dur, vol) {
  const o = osc(b, 'triangle', hz(m), t, t + dur, [[t + 0.05, vol], [t + dur * 0.8, vol * 0.7], [t + dur, 0.0001]]), l = b.ctx.createOscillator(), d = b.ctx.createGain();
  l.frequency.value = 5.5; d.gain.value = hz(m) * 0.008; l.connect(d); d.connect(o.frequency); l.start(t + 0.12); l.stop(t + dur + 0.02);
}
function bell(b, m, t, dur, vol) { for (const [k, v, d] of [[1, 1, dur * 1.6], [2.76, 0.28, dur], [5.4, 0.08, dur * 0.5]]) osc(b, 'sine', hz(m) * k, t, t + d, [[t + 0.004, vol * v], [t + d * 0.45, vol * v * 0.35], [t + d, 0.0003]]); }
function tuba(b, m, t, dur, vol) { osc(b, 'square', hz(m), t, t + dur, [[t + 0.02, vol * 0.5], [t + dur * 0.6, vol * 0.35], [t + dur, 0.0001]]); osc(b, 'sine', hz(m), t, t + dur, [[t + 0.02, vol], [t + dur, 0.0001]]); }
const LEAD = { pluck: [pluck, 0.13], brass: [brass, 0.12], flute: [flute, 0.11], bell: [bell, 0.085], tuba: [tuba, 0.1] };
function bass(b, m, t, dur, vol) { osc(b, 'triangle', hz(m), t, t + dur, [[t + 0.012, vol], [t + dur * 0.6, vol * 0.7], [t + dur, 0.0001]]); }
function stab(b, a, t, dur, vol) { for (const m of a) osc(b, 'square', hz(m), t, t + dur, [[t + 0.005, vol], [t + dur, 0.0001]]); }
function noise(b, t, dur, vol, freq) { const s = b.ctx.createBufferSource(), f = b.ctx.createBiquadFilter(), g = b.ctx.createGain(); s.buffer = b.buf; f.type = 'highpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0006, t + dur); s.connect(f); f.connect(g); g.connect(b.main); s.start(t); s.stop(t + dur + 0.02); }
function kick(b, t, v = 0.16) { const o = b.ctx.createOscillator(), g = b.ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.1); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); o.connect(g); g.connect(b.main); o.start(t); o.stop(t + 0.15); }
function snare(b, t, v = 0.07) { noise(b, t, 0.11, v, 1600); osc(b, 'triangle', 190, t, t + 0.07, [[t + 0.003, v], [t + 0.07, 0.0001]]); }
function band(ctx) {
  const main = ctx.createGain(), comp = ctx.createDynamicsCompressor(), buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  comp.threshold.value = -16; comp.ratio.value = 4; main.connect(comp); comp.connect(ctx.destination); return { ctx, main, buf };
}
function part(b, s, i, t, drums) {
  const bar = Math.floor(i / 8), k = i % 8, ch = CHORD[s.ch[bar]], E = s.e8, m = s.at[i], fill = bar % 8 === 7 && k >= 4;
  if (m) { const [f, v] = LEAD[s.lead || 'pluck']; f(b, m[0], t, Math.max(0.16, m[1] * E * 0.95), v); }
  if (s.style === 'march') {
    if (k % 2 === 0) { if (k % 4 === 0) bass(b, ch.r + (k ? 7 : 0), t, E * 1.7, 0.15); else stab(b, ch.a, t, E * 0.8, 0.014); }
    if (k === 0 || k === 4) kick(b, t); if (k === 2 || k === 6) snare(b, t);
    noise(b, t, 0.025, k % 2 ? 0.02 : 0.012, 7500);
    if (fill && k % 2) snare(b, t, 0.06); if (fill) snare(b, t + E / 2, 0.035);
    if (i === 0) noise(b, t, 0.3, 0.06, 5000);
  } else if (s.style === 'bounce') {
    const line = [0, null, null, 12, 7, null, 9, null][k]; if (line != null) bass(b, ch.r + line, t, E * 1.3, 0.15);
    if (k % 2) stab(b, ch.a, t, E * 0.55, 0.013);
    if (k === 0 || k === 4) kick(b, t); if (k === 2 || k === 6) snare(b, t, 0.065);
    noise(b, t, k % 2 ? 0.05 : 0.02, k % 2 ? 0.024 : 0.012, 7000);
    if (fill && k % 2) snare(b, t, 0.055); if (drums > 1 && k === 7) kick(b, t, 0.1);
  } else if (s.style === 'doom') {
    if (k % 2 === 0) bass(b, ch.r - (k === 6 ? 1 : 0), t, E * 1.6, 0.17); else bass(b, ch.r + 12, t, E * 0.5, 0.05);
    if (k === 0 || k === 3 || k === 4) kick(b, t, 0.2); if (k === 6) snare(b, t, 0.05);
    if (k === 0) stab(b, ch.a.map(n => n - 12), t, E * 6, 0.01); if (fill) kick(b, t + E / 2, 0.12);
  } else if (s.style === 'comic') {
    if (k === 0 || k === 4) bass(b, ch.r + (k ? 7 : 0), t, E * 1.4, 0.16);
    if (k === 2 || k === 6) { stab(b, ch.a, t, E * 0.4, 0.012); osc(b, 'sine', k === 2 ? 820 : 620, t, t + 0.06, [[t + 0.003, 0.08], [t + 0.06, 0.0001]]); }
    if (k === 0) kick(b, t, 0.12);
  } else {
    if (k === 0) bass(b, ch.r, t, E * 3.8, 0.13); else if (k === 4) bass(b, ch.r + 7, t, E * 3.6, 0.1);
    pluck(b, ch.a[[0, 1, 2, 1][k % 4]] + (bar % 8 > 3 && k > 3 ? 12 : 0), t, E * 1.6, 0.04);
    if (k === 0 || k === 4) stab(b, ch.a, t, E * 0.7, 0.007);
    if (k % 2) noise(b, t, 0.035, 0.018, 7000); if (k === 0) kick(b, t, 0.12); if (k === 4) snare(b, t, 0.035);
  }
}
let ac = null, b = null, cur = 'title', step = 0, next = 0, timer = null, on = true, drums = 0, vol = 0.72, low = 1;
function tick() {
  if (!ac || !b) return;
  try {
    if (document.hidden || !on) { next = 0; b.main.gain.setTargetAtTime(0, ac.currentTime, 0.06); return; }   // 画面を閉じている間とオフの時は鳴らさない
    if (ac.state !== 'running') return;
    const now = ac.currentTime, s = SONGS[cur]; if (next < now) next = now + 0.06;
    while (next < now + 0.3) { part(b, s, step, next, drums); step = (step + 1) % s.len; next += s.e8; }
    b.main.gain.setTargetAtTime(vol * low, now, low < 1 ? 0.05 : 0.25);
  } catch (e) { /* 曲が鳴らせなくても遊べる */ }
}
return {
  SONGS, start(ctx) { if (!ctx || timer) return; try { ac = ctx; b = band(ctx); b.main.gain.value = 0; timer = setInterval(tick, 60); } catch (e) { b = null; } },
  set(k) { if (k !== cur && SONGS[k]) { cur = k; step = 0; if (ac) next = Math.max(next, ac.currentTime + 0.12); } },
  on(v) { on = !!v; tick(); }, drums(n) { drums = n; }, duck(v) { low = v; }, get state() { return { on, song: cur, step, running: !!timer, ctx: ac && ac.state, gain: b && b.main.gain.value }; },
  async render(k, dr = 2) { const s = SONGS[k], sr = 44100, oc = new OfflineAudioContext(1, Math.ceil(sr * (s.len * s.e8 + 0.6)), sr), q = band(oc); q.main.gain.value = vol; for (let i = 0; i < s.len; i++) part(q, s, i, 0.05 + i * s.e8, dr); const d = (await oc.startRendering()).getChannelData(0); let p = 0, e = 0; for (const v of d) { p = Math.max(p, Math.abs(v)); e += v * v; } return { song: k, sec: +(d.length / sr).toFixed(1), peak: +p.toFixed(3), rms: +Math.sqrt(e / d.length).toFixed(3) }; },
};
})();
