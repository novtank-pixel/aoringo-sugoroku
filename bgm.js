// てつたびナイトのBGM（このゲーム用に作った曲で、既存の曲は使っていない）。
// 8分音符を1コマにしてくり返す。曲ごとに「伴奏の型（style）」と「主旋律の楽器（lead）」を持つ。bar＝1小節のコマ数（ワルツは6）
window.AOBGM = (() => {
'use strict';
// 和音：名前から、低音（r）と重ねる音（a）を作る
const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 }, KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], sus: [0, 5, 7] }, CHORD = {};
function chord(name) {
  if (CHORD[name]) return CHORD[name]; const m = name.match(/^([A-G][b#]?)(.*)$/), pc = NOTE[m[1]], iv = KIND[m[2]]; if (pc == null || !iv) throw new Error('知らない和音 ' + name);
  let r = 36 + pc; if (r < 38) r += 12; const a = iv.map(v => { let n = 60 + (pc + v) % 12; if (n < 64) n += 12; return n; }).sort((x, y) => x - y); return (CHORD[name] = { r, a });
}
// 1小節ごとに「音の高さ:長さ(コマ)」を並べる。0 は休み
const SONGS = {
  title: { bpm: 118, style: 'march', lead: 'brass', pad: 1, ch: 'C G Am F C G F G Am Em F C Dm G C C', mel: [
    '72:1 72:1 76:1 79:1 84:3 79:1', '83:2 79:1 74:1 79:4', '81:1 81:1 84:1 88:1 86:2 84:2', '81:2 77:1 81:1 84:4', '72:1 72:1 76:1 79:1 84:3 88:1', '86:2 83:1 79:1 86:4', '84:2 81:2 77:1 81:1 84:2', '83:2 86:2 91:2 0:2',
    '88:3 84:1 81:4', '83:3 79:1 76:4', '81:1 84:1 81:1 77:1 81:2 84:2', '79:2 76:2 72:2 76:1 79:1', '77:2 81:2 86:2 84:1 81:1', '83:1 84:1 86:2 91:2 86:2', '84:3 88:1 91:2 88:2', '84:4 0:4'] },
  rail: { bpm: 128, style: 'march', lead: 'brass', ch: 'C F C G Am F G C C F C G Am F G C', mel: [
    '72:1 76:1 79:2 76:1 79:1 84:2', '81:2 77:1 81:1 84:2 81:2', '79:1 76:1 72:2 74:1 76:1 79:2', '74:2 79:2 83:3 0:1', '84:2 81:1 76:1 81:2 84:2', '81:1 77:1 72:2 77:1 81:1 84:2', '83:1 79:1 74:2 79:1 83:1 86:2', '84:3 79:1 84:2 0:2',
    '88:2 84:1 79:1 84:2 88:2', '89:2 84:1 81:1 84:4', '88:1 86:1 84:1 79:1 76:2 79:2', '86:4 83:2 79:2', '81:1 84:1 88:2 86:1 84:1 81:2', '77:2 81:2 84:2 89:2', '86:1 83:1 79:1 83:1 86:2 91:2', '84:6 0:2'] },
  summer: { bpm: 136, style: 'bounce', lead: 'brass', ch: 'F G C Am Dm G C C F G Em Am Dm G C G', mel: [
    '81:1 84:1 0:1 81:1 77:2 81:2', '83:1 86:1 0:1 83:1 79:2 83:2', '84:2 88:2 91:3 88:1', '84:2 81:1 84:1 88:4', '86:1 86:1 81:1 77:1 81:2 86:2', '83:1 83:1 79:1 74:1 79:2 83:2', '84:1 79:1 76:1 79:1 84:2 88:2', '84:6 0:2',
    '89:3 86:1 81:4', '91:3 86:1 83:4', '88:2 86:1 83:1 79:2 83:2', '81:2 84:2 88:2 84:2', '86:2 84:1 81:1 77:2 81:2', '83:2 86:2 89:2 86:2', '88:1 84:1 79:1 84:1 88:2 91:2', '86:4 0:4'] },
  autumn: { bpm: 104, style: 'soft', lead: 'flute', pad: 1, ch: 'Am F C G Am F E E Dm G C Am F G Am Am', mel: [
    '76:3 81:1 84:2 83:2', '81:3 77:1 72:4', '79:3 76:1 72:2 76:2', '74:4 79:2 83:2', '84:3 83:1 81:2 76:2', '77:2 81:2 84:4', '83:2 80:2 76:2 80:2', '83:6 0:2',
    '81:2 86:2 89:3 86:1', '83:2 79:2 86:4', '84:2 79:2 76:3 79:1', '81:4 84:4', '81:3 77:1 81:2 84:2', '86:2 83:2 79:4', '84:2 81:2 76:2 72:2', '69:6 0:2'] },
  winter: { bpm: 112, style: 'soft', lead: 'bell', pad: 1, ch: 'Dm Bb F C Dm Bb C C Gm Dm Bb F Gm Bb C C', mel: [
    '74:2 81:2 77:2 81:2', '82:2 77:2 74:4', '81:2 84:2 81:2 77:2', '79:2 76:2 72:4', '86:3 84:1 81:2 77:2', '82:2 86:2 89:4', '88:2 84:2 79:2 76:2', '84:6 0:2',
    '82:3 79:1 74:4', '81:3 77:1 74:4', '77:2 82:2 86:2 82:2', '81:2 77:2 72:4', '79:2 82:2 86:2 91:2', '89:2 86:2 82:4', '84:2 88:2 91:2 88:2', '84:4 0:4'] },
  shop: { bpm: 132, style: 'bounce', lead: 'pluck', ch: 'C Am Dm G C Am F G', mel: [
    '76:1 79:1 76:1 72:1 76:2 79:2', '81:1 84:1 81:1 76:1 81:2 84:2', '77:1 81:1 77:1 74:1 77:2 81:2', '79:1 83:1 86:1 83:1 79:4', '84:2 79:1 76:1 79:2 84:2', '88:2 84:1 81:1 84:4', '81:1 77:1 81:1 84:1 89:2 84:2', '86:2 83:2 79:2 0:2'] },
  tanuki: { bpm: 92, style: 'doom', lead: 'brass', ch: 'Am Am Dm E Am Gm E E', mel: [
    '57:3 57:1 60:2 57:2', '64:3 63:1 64:4', '62:3 62:1 65:2 62:2', '64:2 68:2 71:4', '69:3 69:1 72:2 69:2', '70:3 69:1 67:4', '68:1 0:1 68:1 0:1 68:2 65:2', '64:6 0:2'] },
  // 影の大王の巨大化：足ぶみの太鼓と、遊園地のオルガン。だれの番でも流れる
  giant: { bpm: 146, style: 'stomp', lead: 'organ', ch: 'Em Em F Em Em C B7 B7 Am Am Em Em F Dm B7 B7', mel: [
    '64:1 0:1 64:1 65:1 67:2 64:2', '71:3 70:1 67:2 64:2', '65:1 0:1 65:1 67:1 69:2 65:2', '71:2 72:1 71:1 67:4', '76:1 0:1 76:1 77:1 79:2 76:2', '79:3 77:1 76:2 72:2', '75:2 78:2 81:2 78:1 75:1', '71:1 0:1 71:1 0:1 75:2 0:2',
    '72:3 71:1 69:2 72:2', '76:2 75:1 76:1 81:4', '79:3 78:1 76:2 71:2', '67:2 71:2 76:4', '77:1 77:1 81:1 77:1 84:2 81:2', '77:2 74:2 69:2 74:2', '75:1 78:1 81:1 84:1 83:2 81:2', '83:2 0:1 83:1 83:2 0:2'] },
  // ちび大王：オルゴールの小さな行進（ついている人の画面で流れる）
  chibi: { bpm: 142, style: 'comic', lead: 'musicbox', ch: 'C Am F G C Am Dm G', mel: [
    '84:1 0:1 88:1 0:1 91:2 88:1 84:1', '81:1 84:1 88:1 84:1 81:2 0:2', '89:1 0:1 88:1 86:1 84:2 81:2', '83:1 86:1 91:1 86:1 83:2 0:2', '84:1 84:1 88:1 88:1 91:1 93:1 91:2', '88:1 0:1 84:1 0:1 81:1 83:1 84:2', '86:2 89:1 86:1 81:1 84:1 86:2', '91:1 0:1 83:1 0:1 84:2 0:2'] },
  star: { bpm: 108, style: 'march', lead: 'brass', pad: 1, ch: 'F G Em Am Dm G C C', mel: ['81:3 84:1 89:4', '83:3 86:1 91:4', '88:2 86:1 83:1 79:4', '84:2 83:1 81:1 76:4', '77:2 81:2 86:3 84:1', '83:2 79:2 86:4', '84:3 79:1 76:2 79:2', '84:6 0:2'] },
  trio: { bpm: 122, style: 'bounce', lead: 'brass', ch: 'F C Dm Bb F C Bb C', mel: ['77:1 0:1 77:1 81:1 84:2 0:2', '79:1 0:1 79:1 76:1 72:2 0:2', '74:1 0:1 74:1 77:1 81:2 0:2', '82:1 81:1 79:1 77:1 74:2 0:2', '77:1 81:1 84:1 89:3 88:1 86:1', '84:2 79:1 84:1 88:2 84:2', '86:1 82:1 86:1 89:2 86:1 82:2', '84:2 88:2 84:3 0:1'] },
  // ここから、地方ごとの曲
  north: { bpm: 100, style: 'soft', lead: 'flute', pad: 1, ch: 'G D Em C G D C D G Bm C G Am D G G', mel: [
    '79:3 83:1 86:4', '86:2 81:2 78:4', '79:3 76:1 83:4', '84:2 79:2 76:4', '83:2 86:2 91:3 88:1', '90:2 86:2 81:4', '84:1 83:1 79:1 76:1 79:2 84:2', '86:6 0:2',
    '91:3 88:1 86:2 83:2', '90:3 86:1 83:4', '88:2 84:2 79:2 84:2', '86:4 83:4', '81:2 84:2 88:3 84:1', '86:2 81:2 78:2 81:2', '83:1 86:1 91:2 86:2 83:2', '79:6 0:2'] },
  matsuri: { bpm: 126, style: 'festival', lead: 'fue', ch: 'Em D Em D Em G D Em', mel: ['88:1 86:1 83:1 86:1 88:2 91:2', '86:2 81:1 83:1 86:4', '83:1 86:1 88:1 91:1 93:2 91:2', '86:1 88:1 86:1 83:1 81:4', '88:2 88:1 91:1 93:1 91:1 88:2', '91:2 86:1 83:1 86:2 91:2', '93:1 91:1 88:1 86:1 81:2 86:2', '88:4 76:2 0:2'] },
  city: { bpm: 116, style: 'city', lead: 'epiano', ch: 'FM7 Em7 Dm7 G7 CM7 Am7 Dm7 G7', mel: ['81:1 84:1 0:1 88:1 0:1 84:1 81:2', '79:1 83:1 0:1 86:1 0:1 83:1 79:2', '77:1 81:1 84:1 0:1 84:1 81:1 77:2', '79:2 83:1 86:1 89:2 86:2', '88:3 84:1 83:2 79:2', '84:1 0:1 84:1 81:1 79:2 76:2', '77:1 81:1 84:1 81:1 86:2 84:2', '83:1 0:1 83:1 86:1 89:2 0:2'] },
  miyako: { bpm: 96, style: 'wa', lead: 'koto', ch: 'Am Dm Am E Am F E Am Am Dm F E Am Dm E Am', mel: [
    '76:2 81:1 83:1 84:2 83:2', '81:2 77:1 76:1 77:4', '76:1 77:1 81:2 84:1 83:1 81:2', '83:2 77:2 76:4', '88:2 84:1 83:1 81:2 84:2', '89:2 84:1 81:1 77:4', '76:1 77:1 81:1 83:1 84:2 83:2', '81:4 69:2 0:2',
    '84:1 83:1 81:2 76:2 81:2', '77:1 81:1 84:2 89:2 88:2', '84:2 81:1 77:1 81:2 84:2', '83:3 84:1 83:4', '81:1 84:1 88:2 84:1 83:1 81:2', '77:2 81:2 84:2 81:2', '83:1 81:1 77:1 76:1 71:2 76:2', '81:6 0:2'] },
  seto: { bpm: 96, style: 'soft', lead: 'whistle', pad: 1, ch: 'D A Bm G D A G A', mel: ['78:2 81:2 86:4', '85:2 81:2 76:4', '78:2 83:2 86:3 83:1', '83:2 79:2 74:4', '86:3 90:1 93:2 90:2', '88:2 85:2 81:4', '79:1 83:1 86:2 83:2 79:2', '81:6 0:2'] },
  south: { bpm: 138, style: 'bounce', lead: 'brass', ch: 'A D E A F#m D E A', mel: ['81:1 85:1 88:2 85:1 88:1 93:2', '90:2 86:1 81:1 86:2 90:2', '88:1 83:1 80:1 83:1 88:2 92:2', '93:2 88:2 85:2 0:2', '81:1 85:1 90:2 85:1 90:1 93:2', '90:1 86:1 81:1 86:1 90:2 93:2', '92:1 88:1 83:1 88:1 92:2 95:2', '93:6 0:2'] },
  okinawa: { bpm: 112, style: 'island', lead: 'sanshin', ch: 'C F C G C F G C C F C G C F G C', mel: [
    '72:1 76:1 77:1 79:1 83:2 84:2', '83:1 84:1 83:1 79:1 77:2 76:2', '79:1 77:1 76:1 72:1 76:2 79:2', '83:2 79:1 77:1 79:4', '84:1 83:1 79:1 83:1 84:2 88:2', '89:1 88:1 84:1 83:1 84:2 79:2', '83:1 79:1 77:1 76:1 77:2 79:2', '76:2 72:2 72:2 0:2',
    '84:2 84:1 83:1 79:2 83:2', '84:1 0:1 84:1 88:1 89:2 88:2', '84:1 83:1 79:1 77:1 76:2 79:2', '77:1 79:1 83:1 79:1 83:4', '72:1 76:1 77:1 79:1 83:1 84:1 88:2', '89:2 88:1 84:1 83:2 84:2', '79:1 83:1 84:1 83:1 79:1 77:1 76:2', '72:4 84:2 0:2'] },
  dream: { bpm: 138, bar: 6, style: 'waltz', lead: 'musicbox', pad: 1, ch: 'C Am F G C E Am G F G Em Am Dm G C C', mel: [
    '76:2 79:2 84:2', '83:3 81:1 76:2', '77:2 81:2 84:2', '86:4 83:2', '88:2 84:2 79:2', '80:2 83:2 88:2', '84:3 83:1 81:2', '79:4 0:2',
    '81:2 84:2 89:2', '86:2 83:2 91:2', '88:3 86:1 83:2', '84:4 81:2', '77:2 81:2 86:2', '83:2 86:2 89:2', '88:3 86:1 84:2', '84:4 0:2'] },
  voyage: { bpm: 112, style: 'march', lead: 'brass', pad: 1, ch: 'C G Am Em F C Dm G F G Em Am F G C C', mel: [
    '67:1 72:1 76:2 79:3 76:1', '74:2 79:2 83:3 79:1', '81:1 84:1 88:2 86:1 84:1 81:2', '83:2 79:2 76:4', '77:1 81:1 84:2 89:3 86:1', '88:2 84:2 79:3 76:1', '77:2 81:2 86:2 89:2', '86:3 83:1 79:2 0:2',
    '89:3 88:1 86:2 84:2', '91:3 86:1 83:4', '88:2 91:2 88:2 83:2', '84:3 81:1 76:2 81:2', '77:1 81:1 84:1 89:1 88:2 84:2', '86:1 83:1 86:1 91:1 86:2 83:2', '84:3 88:1 91:2 88:2', '84:6 0:2'] },
  cruise: { bpm: 104, style: 'bossa', lead: 'whistle', pad: 1, ch: 'CM7 Dm7 G7 CM7 Am7 Dm7 G7 CM7', mel: ['79:3 76:1 83:2 79:2', '77:1 81:1 84:2 81:2 77:2', '83:3 79:1 77:2 74:2', '76:4 0:2 79:2', '84:3 81:1 79:2 76:2', '77:1 81:1 84:1 86:1 89:2 86:2', '83:2 86:2 89:1 86:1 83:2', '84:6 0:2'] },
  game: { bpm: 150, style: 'comic', lead: 'pluck', ch: 'C C F G C Am Dm G', mel: ['72:1 76:1 79:1 76:1 84:2 79:2', '72:1 76:1 79:1 76:1 86:2 84:2', '77:1 81:1 84:1 81:1 89:2 84:2', '83:1 86:1 83:1 79:1 86:2 0:2', '88:1 84:1 79:1 84:1 88:2 91:2', '84:1 81:1 76:1 81:1 84:2 88:2', '86:1 81:1 77:1 81:1 86:2 89:2', '91:2 86:2 83:2 0:2'] },
  live: { bpm: 144, style: 'rock', lead: 'synth', ch: 'G D Em C G D C D', mel: ['83:2 86:1 83:1 91:2 86:2', '90:2 86:1 81:1 86:4', '88:1 88:1 86:1 83:1 88:2 91:2', '88:2 84:2 79:2 84:2', '86:2 91:1 86:1 95:2 91:2', '93:2 90:1 86:1 90:4', '88:1 86:1 84:1 86:1 88:2 91:2', '90:2 93:2 86:2 0:2'] },
  sprint: { bpm: 150, style: 'rock', lead: 'brass', ch: 'Am F C G Am F G E', mel: ['81:1 81:1 84:1 81:1 88:2 84:2', '84:1 84:1 81:1 77:1 81:2 84:2', '84:1 88:1 91:2 88:1 84:1 79:2', '83:2 86:2 91:4', '93:2 88:1 84:1 88:2 93:2', '89:2 84:1 81:1 84:2 89:2', '91:1 86:1 83:1 86:1 91:2 95:2', '92:4 88:2 0:2'] },
};
for (const k in SONGS) {
  const s = SONGS[k]; s.key = k; s.bar = s.bar || 8; s.ch = s.ch.split(' ').map(chord); s.len = s.ch.length * s.bar; s.e8 = 60 / s.bpm / 2; s.at = new Array(s.len).fill(null);
  if (s.mel.length !== s.ch.length) throw new Error('小節の数が違う ' + k);
  s.mel.forEach((bar, b) => { let p = b * s.bar; for (const q of bar.split(' ')) { const [n, l] = q.split(':').map(Number); if (n) s.at[p] = [n, l]; p += l; } if (p !== b * s.bar + s.bar) throw new Error('小節の長さが違う ' + k + ' ' + (b + 1)); });
}
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function osc(b, type, f, t, end, env, out) {   // env = [[時刻, 音量], …]
  const o = b.ctx.createOscillator(), g = b.ctx.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); for (const [at, v] of env) g.gain.linearRampToValueAtTime(v, at);
  o.connect(g); g.connect(out || b.main); o.start(t); o.stop(end + 0.02); return o;
}
const lowpass = (b, t, f0, f1, d, out, q = 0.7) => { const f = b.ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + d); f.connect(out); return f; };
const vib = (b, o, t, end, rate, depth) => { const l = b.ctx.createOscillator(), d = b.ctx.createGain(); l.frequency.value = rate; d.gain.value = depth; l.connect(d); d.connect(o.frequency); l.start(t); l.stop(end + 0.02); };
// 主旋律の楽器
function pluck(b, m, t, dur, vol) { for (const [k, v, d] of [[1, 1, dur], [3.93, 0.16, Math.min(dur, 0.12)]]) osc(b, 'sine', hz(m) * k, t, t + d, [[t + 0.008, vol * v], [t + d, 0.0006]], b.lead); }   // 木琴
function brass(b, m, t, dur, vol) {      // ラッパ
  const f = lowpass(b, t, 900, 3000, 0.05, b.lead);
  for (const dt of [-5, 5]) { const o = osc(b, 'sawtooth', hz(m), t, t + dur, [[t + 0.025, vol * 0.42], [t + dur * 0.7, vol * 0.3], [t + dur, 0.0001]], f); o.detune.value = dt; }
}
function flute(b, m, t, dur, vol) { const o = osc(b, 'triangle', hz(m), t, t + dur, [[t + 0.05, vol], [t + dur * 0.8, vol * 0.7], [t + dur, 0.0001]], b.lead); vib(b, o, t + 0.12, t + dur, 5.5, hz(m) * 0.008); }
function fue(b, m, t, dur, vol) {        // 祭りの笛：高くて、ふるえる
  const o = osc(b, 'triangle', hz(m), t, t + dur, [[t + 0.02, vol * 0.9], [t + dur * 0.85, vol * 0.7], [t + dur, 0.0001]], b.lead); o.frequency.setValueAtTime(hz(m - 0.7), t); o.frequency.linearRampToValueAtTime(hz(m), t + 0.05); vib(b, o, t + 0.08, t + dur, 6.5, hz(m) * 0.012);
  osc(b, 'sine', hz(m) * 2, t, t + dur, [[t + 0.02, vol * 0.18], [t + dur, 0.0001]], b.lead);
}
function whistle(b, m, t, dur, vol) { const o = osc(b, 'sine', hz(m), t, t + dur, [[t + 0.04, vol * 1.1], [t + dur * 0.8, vol * 0.8], [t + dur, 0.0001]], b.lead); vib(b, o, t + 0.15, t + dur, 5, hz(m) * 0.01); osc(b, 'sine', hz(m) * 2, t, t + dur, [[t + 0.04, vol * 0.12], [t + dur, 0.0001]], b.lead); }
function bell(b, m, t, dur, vol) { for (const [k, v, d] of [[1, 1, dur * 1.6], [2.76, 0.28, dur], [5.4, 0.08, dur * 0.5]]) osc(b, 'sine', hz(m) * k, t, t + d, [[t + 0.004, vol * v], [t + d * 0.45, vol * v * 0.35], [t + d, 0.0003]], b.lead); }
function musicbox(b, m, t, dur, vol) { const d = Math.max(dur, 0.9); for (const [k, v, l] of [[1, 1, d * 1.5], [2, 0.34, d], [4.1, 0.13, 0.4], [6.3, 0.05, 0.2]]) osc(b, 'sine', hz(m) * k, t, t + l, [[t + 0.003, vol * v], [t + l * 0.3, vol * v * 0.4], [t + l, 0.0002]], b.lead); }   // オルゴール
function koto(b, m, t, dur, vol) {       // 琴：はじいて、すっと消える
  const d = Math.max(dur, 0.8), f = lowpass(b, t, 5200, 800, 0.45, b.lead, 2);
  osc(b, 'sawtooth', hz(m), t, t + d, [[t + 0.004, vol * 0.6], [t + 0.14, vol * 0.3], [t + d, 0.0003]], f); osc(b, 'triangle', hz(m) * 2, t, t + 0.22, [[t + 0.003, vol * 0.25], [t + 0.22, 0.0003]], f);
}
function sanshin(b, m, t, dur, vol) {    // 三線：かわいた、はずむ音
  const d = Math.max(Math.min(dur, 0.5), 0.3), f = lowpass(b, t, 3600, 1100, 0.2, b.lead, 3);
  osc(b, 'square', hz(m), t, t + d, [[t + 0.003, vol * 0.4], [t + 0.07, vol * 0.2], [t + d, 0.0003]], f); osc(b, 'triangle', hz(m), t, t + d, [[t + 0.003, vol * 0.7], [t + d, 0.0003]], f);
}
function epiano(b, m, t, dur, vol) {     // 電気ピアノ：まるくて、ゆれる
  const d = Math.max(dur, 0.35), g = b.ctx.createGain(), l = b.ctx.createOscillator(), a = b.ctx.createGain(); g.gain.value = 1; l.frequency.value = 5.2; a.gain.value = 0.16; l.connect(a); a.connect(g.gain); l.start(t); l.stop(t + d + 0.05); g.connect(b.lead);
  osc(b, 'sine', hz(m), t, t + d, [[t + 0.008, vol * 1.2], [t + d * 0.5, vol * 0.6], [t + d, 0.0002]], g); osc(b, 'sine', hz(m) * 2, t, t + d * 0.6, [[t + 0.005, vol * 0.4], [t + d * 0.6, 0.0002]], g); osc(b, 'triangle', hz(m) * 4, t, t + 0.09, [[t + 0.003, vol * 0.2], [t + 0.09, 0.0002]], g);
}
function synth(b, m, t, dur, vol) {      // 明るいシンセ
  const f = lowpass(b, t, 1400, 4200, 0.04, b.lead, 1.5);
  osc(b, 'square', hz(m), t, t + dur, [[t + 0.012, vol * 0.3], [t + dur * 0.75, vol * 0.22], [t + dur, 0.0001]], f); const o = osc(b, 'sawtooth', hz(m), t, t + dur, [[t + 0.012, vol * 0.3], [t + dur * 0.75, vol * 0.22], [t + dur, 0.0001]], f); o.detune.value = 9;
}
function tuba(b, m, t, dur, vol) { osc(b, 'square', hz(m), t, t + dur, [[t + 0.02, vol * 0.5], [t + dur * 0.6, vol * 0.35], [t + dur, 0.0001]]); osc(b, 'sine', hz(m), t, t + dur, [[t + 0.02, vol], [t + dur, 0.0001]]); }
function organ(b, m, t, dur, vol) {      // 遊園地の、少しくるった手まわしオルガン。低い音も重ねて、重々しく
  const f = lowpass(b, t, 3400, 3400, 1, b.lead); for (const [k, v, type, dt] of [[1, 0.34, 'square', -6], [1, 0.34, 'square', 8], [0.5, 0.5, 'sawtooth', 0], [2, 0.16, 'square', 4], [3, 0.07, 'square', 0]]) { const o = osc(b, type, hz(m) * k, t, t + dur, [[t + 0.015, vol * v], [t + dur * 0.8, vol * v * 0.8], [t + dur, 0.0001]], f); o.detune.value = dt; if (k === 1) vib(b, o, t, t + dur, 6.3, hz(m) * 0.006); }
}
const LEAD = { organ: [organ, 0.13], pluck: [pluck, 0.13], brass: [brass, 0.12], flute: [flute, 0.11], fue: [fue, 0.1], whistle: [whistle, 0.1], bell: [bell, 0.085], musicbox: [musicbox, 0.1], koto: [koto, 0.16], sanshin: [sanshin, 0.15], epiano: [epiano, 0.11], synth: [synth, 0.13], tuba: [tuba, 0.1] };
// 伴奏の部品
function bass(b, m, t, dur, vol) { osc(b, 'triangle', hz(m), t, t + dur, [[t + 0.012, vol], [t + dur * 0.6, vol * 0.7], [t + dur, 0.0001]]); osc(b, 'sine', hz(m), t, t + dur, [[t + 0.012, vol * 0.5], [t + dur, 0.0001]]); }
function stab(b, a, t, dur, vol) { for (const m of a) osc(b, 'square', hz(m), t, t + dur, [[t + 0.005, vol], [t + dur, 0.0001]], b.back); }
function keys(b, a, t, dur, vol) { for (const m of a) { osc(b, 'sine', hz(m), t, t + dur, [[t + 0.008, vol], [t + dur * 0.5, vol * 0.5], [t + dur, 0.0001]], b.back); osc(b, 'sine', hz(m) * 2, t, t + dur * 0.5, [[t + 0.005, vol * 0.3], [t + dur * 0.5, 0.0001]], b.back); } }
function pad(b, a, t, dur, vol) {        // 弦のような、長い和音
  const f = lowpass(b, t, 1500, 1500, 1, b.back);
  for (const m of a) for (const dt of [-7, 7]) { const o = osc(b, 'sawtooth', hz(m), t, t + dur + 0.3, [[t + 0.3, vol], [t + dur, vol * 0.8], [t + dur + 0.3, 0.0001]], f); o.detune.value = dt; }
}
function noise(b, t, dur, vol, freq, type = 'highpass') { const s = b.ctx.createBufferSource(), f = b.ctx.createBiquadFilter(), g = b.ctx.createGain(); s.buffer = b.buf; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0006, t + dur); s.connect(f); f.connect(g); g.connect(b.main); s.start(t); s.stop(t + dur + 0.02); }
function kick(b, t, v = 0.16, f0 = 130, d = 0.13) { const o = b.ctx.createOscillator(), g = b.ctx.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(45, t + d * 0.8); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(b.main); o.start(t); o.stop(t + d + 0.02); }
function snare(b, t, v = 0.07) { noise(b, t, 0.11, v, 1600); osc(b, 'triangle', 190, t, t + 0.07, [[t + 0.003, v], [t + 0.07, 0.0001]]); }
const click = (b, t, v, f = 1300) => osc(b, 'square', f, t, t + 0.03, [[t + 0.002, v], [t + 0.03, 0.0001]]);                        // 木をたたく音
const ting = (b, t, v, f = 2400) => { osc(b, 'sine', f, t, t + 0.25, [[t + 0.002, v], [t + 0.25, 0.0001]], b.back); osc(b, 'sine', f * 1.5, t, t + 0.12, [[t + 0.002, v * 0.4], [t + 0.12, 0.0001]], b.back); };   // かねの音
const taiko = (b, t, v) => { kick(b, t, v, 105, 0.26); noise(b, t, 0.05, v * 0.25, 500, 'lowpass'); };
function band(ctx) {
  const main = ctx.createGain(), comp = ctx.createDynamicsCompressor(), buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  comp.threshold.value = -16; comp.ratio.value = 4; main.connect(comp); comp.connect(ctx.destination);
  const lead = ctx.createGain(), back = ctx.createGain(), send = ctx.createGain(); send.gain.value = 0.24;
  const side = (node, p) => { if (ctx.createStereoPanner) { const s = ctx.createStereoPanner(); s.pan.value = p; node.connect(s); s.connect(main); } else node.connect(main); node.connect(send); }; side(lead, 0.16); side(back, -0.2);
  try {                                              // ホールのひびき
    const len = Math.floor(ctx.sampleRate * 1.7), ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); let seed = 7 + c * 13; for (let i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; a[i] = (seed / 1073741823.5 - 1) * Math.pow(1 - i / len, 2.8); } }
    const cv = ctx.createConvolver(); cv.buffer = ir; send.connect(cv); cv.connect(main);
  } catch (e) { /* ひびきが作れなくても鳴らす */ }
  return { ctx, main, buf, lead, back };
}
function part(b, s, i, t, drums) {
  const B = s.bar, bar = Math.floor(i / B), k = i % B, ch = s.ch[bar], E = s.e8, m = s.at[i], fill = bar % 8 === 7 && k >= B / 2;
  if (m) { const [f, v] = LEAD[s.lead || 'pluck']; f(b, m[0], t, Math.max(0.16, m[1] * E * 0.95), v); }
  if (s.pad && k === 0) pad(b, ch.a, t, E * B, 0.012);
  if (s.style === 'march') {
    if (k % 2 === 0) { if (k % 4 === 0) bass(b, ch.r + (k ? 7 : 0), t, E * 1.7, 0.13); else stab(b, ch.a, t, E * 0.8, 0.014); }
    if (k === 0 || k === 4) kick(b, t); if (k === 2 || k === 6) snare(b, t);
    noise(b, t, 0.025, k % 2 ? 0.02 : 0.012, 7500);
    if (fill && k % 2) snare(b, t, 0.06); if (fill) snare(b, t + E / 2, 0.035);
    if (i === 0) noise(b, t, 0.3, 0.06, 5000);
  } else if (s.style === 'bounce') {
    const ln = [0, null, null, 12, 7, null, 9, null][k]; if (ln != null) bass(b, ch.r + ln, t, E * 1.3, 0.13);
    if (k % 2) stab(b, ch.a, t, E * 0.55, 0.013);
    if (k === 0 || k === 4) kick(b, t); if (k === 2 || k === 6) snare(b, t, 0.065);
    noise(b, t, k % 2 ? 0.05 : 0.02, k % 2 ? 0.024 : 0.012, 7000);
    if (fill && k % 2) snare(b, t, 0.055); if (drums > 1 && k === 7) kick(b, t, 0.1);
  } else if (s.style === 'doom') {
    if (k % 2 === 0) bass(b, ch.r - (k === 6 ? 1 : 0), t, E * 1.6, 0.15); else bass(b, ch.r + 12, t, E * 0.5, 0.045);
    if (k === 0 || k === 3 || k === 4) kick(b, t, 0.2); if (k === 6) snare(b, t, 0.05);
    if (k === 0) stab(b, ch.a.map(n => n - 12), t, E * 6, 0.01); if (fill) kick(b, t + E / 2, 0.12);
  } else if (s.style === 'comic') {
    if (k === 0 || k === 4) bass(b, ch.r + (k ? 7 : 0), t, E * 1.4, 0.14);
    if (k === 2 || k === 6) { stab(b, ch.a, t, E * 0.4, 0.012); click(b, t, 0.05, k === 2 ? 820 : 620); }
    if (k === 0) kick(b, t, 0.12); if (k % 2) noise(b, t, 0.03, 0.016, 8000);
  } else if (s.style === 'waltz') {                    // ずん・ちゃっ・ちゃっ
    if (k === 0) { bass(b, ch.r, t, E * 5, 0.12); ting(b, t, 0.012, 3100); } else if (k === 2 || k === 4) keys(b, ch.a, t, E * 1.5, 0.012);
    if (k === 2 || k === 4) noise(b, t, 0.05, 0.008, 6000);
  } else if (s.style === 'island') {                   // 三線のかきならしと、島の太鼓
    const ln = [0, null, null, 7, 12, null, 7, null][k]; if (ln != null) bass(b, ch.r + ln, t, E * 1.4, 0.13);
    if (k === 2 || k === 5 || k === 7) for (const n of ch.a) sanshin(b, n, t + (n - ch.a[0]) * 0.002, 0.2, 0.03);
    if (k === 0 || k === 4) taiko(b, t, 0.15); if (k === 3 || k === 6) taiko(b, t, 0.07);
    click(b, t, k % 2 ? 0.03 : 0.014, 1900); if (k % 4 === 2) click(b, t + E / 2, 0.02, 1900);
  } else if (s.style === 'wa') {                       // 琴の分散和音と、小さな太鼓
    if (k === 0) bass(b, ch.r, t, E * 6, 0.11);
    if (k % 2 === 0) koto(b, ch.a[[0, 2, 1, 2][k / 2] % ch.a.length] - (k === 0 ? 12 : 0), t, E * 2, 0.05);
    if (k === 0) taiko(b, t, 0.1); if (k === 5) taiko(b, t, 0.05); if (k === 4) click(b, t, 0.022, 1500); if (bar % 4 === 3 && k === 7) click(b, t, 0.03, 900);
  } else if (s.style === 'festival') {                 // どん・どん・かっか
    if (k === 0 || k === 4) bass(b, ch.r, t, E * 3, 0.11);
    if (k === 0 || k === 3 || k === 4) taiko(b, t, 0.2); if (k === 2 || k === 6 || k === 7) click(b, t, 0.05, 760);
    if (k % 2) ting(b, t, 0.014, 2700); else if (k % 4 === 2) ting(b, t, 0.02, 2300);
    if (k === 0 || k === 4) for (const n of ch.a) koto(b, n, t, 0.3, 0.018); if (fill) taiko(b, t + E / 2, 0.1);
  } else if (s.style === 'city') {                     // はねる低音と、うら拍の和音
    const ln = [0, null, null, 12, 7, null, 10, 12][k]; if (ln != null) bass(b, ch.r + ln, t, E * 0.9, 0.14);
    if (k === 2 || k === 5) keys(b, ch.a, t, E * 1.2, 0.02);
    if (k === 0 || k === 5) kick(b, t, 0.15); if (k === 2 || k === 6) snare(b, t, 0.06);
    noise(b, t, 0.03, k % 2 ? 0.022 : 0.012, 8000); noise(b, t + E / 2, 0.02, 0.007, 9000); if (fill && k % 2) snare(b, t, 0.04);
  } else if (s.style === 'bossa') {                    // 波にゆられるボサノバ
    const ln = [0, null, null, 7, 7, null, null, 0][k]; if (ln != null) bass(b, ch.r + ln, t, E * 1.6, 0.12);
    if (k === 0) keys(b, ch.a, t, E * 3, 0.016); if (k === 5) keys(b, ch.a, t, E * 2, 0.013);
    if ((bar % 2 ? [2, 5] : [0, 3, 6]).includes(k)) click(b, t, 0.03, 1700); noise(b, t, 0.04, k % 2 ? 0.014 : 0.007, 8500); if (k === 0) kick(b, t, 0.08);
  } else if (s.style === 'stomp') {                    // ドン・ドドン・ドン：巨大な足ぶみ
    bass(b, ch.r - 12 + (k === 6 ? 12 : k === 7 ? 7 : 0), t, E * 0.8, k % 2 ? 0.1 : 0.17); if (k % 2 === 0) osc(b, 'sawtooth', hz(ch.r), t, t + E * 0.8, [[t + 0.01, 0.035], [t + E * 0.8, 0.0001]], lowpass(b, t, 900, 300, E, b.main));
    if (k === 0 || k === 3 || k === 4) taiko(b, t, k === 0 ? 0.34 : 0.24); if (k === 2 || k === 6) { snare(b, t, 0.08); stab(b, ch.a, t, E * 0.8, 0.016); } if (k === 7) stab(b, ch.a, t, E * 0.4, 0.01);
    noise(b, t, 0.03, k % 2 ? 0.02 : 0.01, 8000); if (k === 0 && bar % 4 === 0) { noise(b, t, 0.7, 0.05, 4500); osc(b, 'sine', hz(40), t, t + 1.6, [[t + 0.01, 0.12], [t + 1.6, 0.0004]]); ting(b, t, 0.05, 330); } if (fill) { taiko(b, t, 0.2); taiko(b, t + E / 2, 0.16); }
  } else if (s.style === 'rock') {                     // 8分きざみの低音で、ぐいぐい進む
    bass(b, ch.r + (k === 7 ? 7 : 0), t, E * 0.8, k % 2 ? 0.09 : 0.13);
    if (k === 0 || k === 3 || k === 6) stab(b, ch.a, t, E * 0.9, 0.012);
    if (k === 0 || k === 4 || k === 5) kick(b, t, 0.17); if (k === 2 || k === 6) snare(b, t, 0.08);
    noise(b, t, 0.03, 0.018, 8000); if (i === 0 || (bar % 4 === 0 && k === 0)) noise(b, t, 0.4, 0.04, 5000); if (fill && k % 2) snare(b, t, 0.06);
  } else {
    if (k === 0) bass(b, ch.r, t, E * 3.8, 0.12); else if (k === 4) bass(b, ch.r + 7, t, E * 3.6, 0.09);
    pluck(b, ch.a[[0, 1, 2, 1][k % 4] % ch.a.length] + (bar % 8 > 3 && k > 3 ? 12 : 0), t, E * 1.6, 0.04);
    if (k === 0 || k === 4) stab(b, ch.a, t, E * 0.7, 0.006);
    if (k % 2) noise(b, t, 0.035, 0.016, 7000); if (k === 0) kick(b, t, 0.11); if (k === 4) snare(b, t, 0.03);
  }
}
let ac = null, b = null, cur = 'title', want = null, wantAt = 0, step = 0, next = 0, timer = null, on = true, drums = 0, vol = 0.72, low = 1;
function tick() {
  if (!ac || !b) return;
  try {
    if (document.hidden || !on) { next = 0; b.main.gain.setTargetAtTime(0, ac.currentTime, 0.06); return; }   // 画面を閉じている間とオフの時は鳴らさない
    if (ac.state !== 'running') return;
    const now = ac.currentTime;
    if (want) { b.main.gain.setTargetAtTime(0, now, 0.07); if (now < wantAt) return; cur = want; want = null; step = 0; next = now + 0.08; }   // 曲の変わり目は、すっと小さくしてから切りかえる
    const s = SONGS[cur]; if (next < now) next = now + 0.06;
    while (next < now + 0.3) { part(b, s, step, next, drums); step = (step + 1) % s.len; next += s.e8; }
    b.main.gain.setTargetAtTime(vol * low, now, low < 1 ? 0.05 : 0.2);
  } catch (e) { /* 曲が鳴らせなくても遊べる */ }
}
return {
  SONGS, start(ctx) { if (!ctx || timer) return; try { ac = ctx; b = band(ctx); b.main.gain.value = 0; timer = setInterval(tick, 60); } catch (e) { b = null; } },
  set(k) { if (!SONGS[k] || k === (want || cur)) return; if (k === cur) { want = null; return; } want = k; wantAt = ac ? ac.currentTime + 0.34 : 0; },
  on(v) { on = !!v; tick(); }, drums(n) { drums = n; }, duck(v) { low = v; }, get state() { return { on, song: want || cur, step, running: !!timer, ctx: ac && ac.state, gain: b && b.main.gain.value }; },
  async render(k, dr = 2) { const s = SONGS[k], sr = 44100, oc = new OfflineAudioContext(2, Math.ceil(sr * (s.len * s.e8 + 0.6)), sr), q = band(oc); q.main.gain.value = vol; for (let i = 0; i < s.len; i++) part(q, s, i, 0.05 + i * s.e8, dr); const buf = await oc.startRendering(), d = buf.getChannelData(0); let p = 0, e = 0; for (const v of d) { p = Math.max(p, Math.abs(v)); e += v * v; } return { song: k, sec: +(d.length / sr).toFixed(1), peak: +p.toFixed(3), rms: +Math.sqrt(e / d.length).toFixed(3) }; },
};
})();
