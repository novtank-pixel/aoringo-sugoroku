// てつたびナイト：遊びの進行。同じ「種」と同じ「出来事の列」からは、どのスマホでも必ず同じ旅になる。
//   TETSU.start(seed, people, cfg) → 旅   TETSU.apply(S, [番, 席, 種類, 中身…]) → 通ったか   TETSU.auto(S) → コンピューターが今する出来事（なければ null）
// 出来事の種類：c カードを使う  r さいころ  m 進むマス  b 物件を買う  B カードを買う  e 買い物おわり  n 決算を見た ／ a おまかせ  z もどる
// お金はすべて「万円」の整数。画面の絵や音はここには書かない（S.out に、起きたことを順に入れる）
(function (root) {
'use strict';
const M = root.TMAP, { nodes, stations, props, dist } = M;

// ---------- 乱数（種と回数から決まる） ----------
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return h >>> 0; }
const rand = S => hash(S.seed + '/' + S.rc++) / 4294967296, ri = (S, a, b) => a + Math.floor(rand(S) * (b - a + 1)), pickR = (S, l) => l[Math.floor(rand(S) * l.length)];
const luck = (S, tag) => hash(S.seed + '/' + S.q + '/' + tag) / 4294967296;   // コンピューターの考えごと（旅の乱数は使わない）

// ---------- カード ----------  [名前, 説明, 値段（万円・0は店に並ばない）, 出やすさ]
const CARDS = [
  { key: 'two', name: '二倍汽笛', desc: 'さいころを2こ振る', price: 2000, w: 16 },
  { key: 'three', name: '三倍汽笛', desc: 'さいころを3こ振る', price: 6000, w: 7 },
  { key: 'just', name: 'ぴったり切符', desc: '1〜6の好きな数だけ進む', price: 3000, w: 10, num: true },
  { key: 'balloon', name: '追い風気球', desc: '目的地の近くの駅まで飛んでいく', price: 8000, w: 5 },
  { key: 'turtle', name: 'のろのろ亀', desc: '相手ひとりの次のさいころが、1か2になる', price: 2500, w: 9, foe: true },
  { key: 'hat', name: 'おすそわけ帽子', desc: 'みんなから、お金を少しずつもらう', price: 3000, w: 8 },
  { key: 'half', name: '半額はんこ', desc: '次に買う物件1つが半額になる', price: 3000, w: 8 },
  { key: 'charm', name: 'りんごのお守り', desc: '持っているだけで、赤マスや影の大王のいたずらを1回ふせぐ', price: 2500, w: 9, keep: true },
  { key: 'leaf', name: 'おしつけ王冠', desc: 'ついてきた影の大王を、好きな相手におくる', price: 4000, w: 8, foe: true },
  { key: 'bell', name: '入れかえの鈴', desc: '相手ひとりと、いる場所を入れかえる', price: 7000, w: 4, foe: true },
  { key: 'mallet', name: '打ち出の小づち', desc: '振ると、お金が出てくる', price: 0, w: 8 },
];
const CI = {}; CARDS.forEach((c, i) => { CI[c.key] = i; });
const HAND = 6, MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3], FUKUI = stations.filter(s => s.fukui).map(s => s.id), START = M.byName['福井'];
const BLUE = { 4: 1, 5: 1, 6: 0.8, 7: 1.3, 8: 1.5, 9: 1, 10: 1.2, 11: 1.1, 12: 1.3, 1: 1.4, 2: 0.8, 3: 1 }, RED = { 4: 1, 5: 0.9, 6: 1.1, 7: 0.9, 8: 0.9, 9: 1.2, 10: 0.8, 11: 1, 12: 1.2, 1: 1.2, 2: 1.4, 3: 1 };
const yf = S => 1 + (S.year - 1) * 0.5, month = S => MONTHS[S.mi], round = v => Math.round(v / 10) * 10;
const fmt = v => { const a = Math.abs(Math.round(v)), oku = Math.floor(a / 10000), man = a % 10000; return (v < 0 ? '−' : '') + (oku ? oku.toLocaleString('en-US') + '億' : '') + (man || !oku ? man + '万' : '') + '円'; };

// ---------- 旅の始まり ----------  people = [{id, name, char}]（1〜4人）。足りない席は、だれも選んでいないキャラのコンピューター
function start(seed, people, cfg) {
  const S = { seed: String(seed), rc: 0, cfg: { years: cfg.years, level: cfg.level }, year: 1, mi: 0, turn: 0, q: 1, phase: 'turn', out: [], log: [], dest: -1, tanuki: -1, tanAge: 0, owner: new Array(props.length).fill(-1), opts: null, dice: null, arrivals: new Array(63).fill(0) };
  const used = new Set(people.map(p => p.char)), free = [0, 1, 2, 3, 4, 5, 6].filter(c => !used.has(c));
  for (let i = free.length - 1; i > 0; i--) { const j = ri(S, 0, i); [free[i], free[j]] = [free[j], free[i]]; }
  S.seats = people.slice(0, 4).map(p => ({ id: p.id, name: p.name, char: p.char, cpu: false, away: false }));
  while (S.seats.length < 4) S.seats.push({ id: '', name: '', char: free.shift(), cpu: true, away: false });
  for (let i = 3; i > 0; i--) { const j = ri(S, 0, i); [S.seats[i], S.seats[j]] = [S.seats[j], S.seats[i]]; }   // 回る順もくじ引き
  for (const p of S.seats) Object.assign(p, { at: START, money: 5000, cards: [], half: false, slow: false, used: false, ok: false, stat: { dest: 0, blue: 0, red: 0, prank: 0 } });
  for (const p of S.seats) p.cards.push(CI.two);
  S.dest = nextDest(S, START);
  S.out.push({ e: 'begin' }, { e: 'dest', node: S.dest }, { e: 'month', m: 4, year: 1 });
  return S;
}
const bonusOf = (S, d) => round((2000 + 250 * Math.min(d, 22)) * yf(S));
function nextDest(S, from) {
  const d0 = dist(from), far = S.seats.map(p => dist(p.at));
  let list = stations.filter(s => d0[s.id] >= 7 && d0[s.id] <= 18 && far.every(d => d[s.id] >= 5));
  if (!list.length) list = stations.filter(s => d0[s.id] >= 5 && far.every(d => d[s.id] >= 1));
  const bag = []; for (const s of list) { const w = s.fukui ? 2 : 1; for (let i = 0; i < w; i++) bag.push(s.id); }
  const id = pickR(S, bag); S.bonus = bonusOf(S, d0[id]); return id;
}

// ---------- お金と物件 ----------
const worth = (S, i) => props.reduce((a, p) => S.owner[p.id] === i ? a + p.price : a, 0), assets = (S, i) => S.seats[i].money + worth(S, i);
const mono = (S, st) => { const l = stations[st].props, o = S.owner[l[0]]; return o >= 0 && l.every(p => S.owner[p] === o) ? o : -1; };
const income = (S, i) => props.reduce((a, p) => S.owner[p.id] === i ? a + Math.floor(p.price * p.rate / 100) * (mono(S, p.st) === i ? 2 : 1) : a, 0);
const rank = S => [0, 1, 2, 3].sort((a, b) => assets(S, b) - assets(S, a) || S.seats[b].money - S.seats[a].money || a - b);
// お金がたりなくなったら、安い物件から半分の値段で手放す
function settleDebt(S, i) {
  const p = S.seats[i]; if (p.money >= 0) return;
  const mine = props.filter(x => S.owner[x.id] === i).sort((a, b) => a.price - b.price || a.id - b.id), sold = [];
  for (const x of mine) { if (p.money >= 0) break; S.owner[x.id] = -1; p.money += Math.floor(x.price / 2); sold.push(x.id); }
  if (sold.length) S.out.push({ e: 'forced', s: i, ids: sold });
}
function pay(S, i, v, why) { S.seats[i].money += v; S.out.push({ e: 'money', s: i, v, why }); settleDebt(S, i); }
function guard(S, i) { const c = S.seats[i].cards, k = c.indexOf(CI.charm); if (k < 0) return false; c.splice(k, 1); S.out.push({ e: 'guard', s: i }); return true; }
function gain(S, i, card) {
  const c = S.seats[i].cards; if (c.length >= HAND) { S.out.push({ e: 'full', s: i, card }); pay(S, i, round(1000 * yf(S)), 'full'); return; }
  c.push(card); S.out.push({ e: 'card', s: i, card });
}
function drawCard(S) { const sum = CARDS.reduce((a, c) => a + c.w, 0); let r = rand(S) * sum; for (let i = 0; i < CARDS.length; i++) { r -= CARDS[i].w; if (r < 0) return i; } return 0; }

// ---------- 進めるマス ----------
// ちょうど n 歩（来た道をすぐには戻らない。行き止まりは戻れる）。目的地は、手前で足りれば止まれる
function options(S, from, n) {
  const ends = new Map(); let front = [[from, -1, [from]]]; const others = S.seats.map((p, i) => i === S.turn ? -1 : p.at), hasTan = S.tanuki === S.turn;
  const meets = path => path.slice(1).some(x => others.includes(x));
  for (let step = 0; step < n; step++) {
    const next = new Map();
    for (const [at, prev, path] of front) {
      let l = nodes[at].next.filter(x => x !== prev); if (!l.length) l = nodes[at].next;
      for (const x of l) {
        const np = path.concat(x), key = x + ',' + at;
        if (x === S.dest) { const old = ends.get(x); if (!old || np.length < old.length || (hasTan && meets(np) && !meets(old))) ends.set(x, np); }
        const old = next.get(key); if (!old || (hasTan && meets(np) && !meets(old[2]))) next.set(key, [x, at, np]);
      }
    }
    front = [...next.values()];
  }
  for (const [at, , path] of front) { if (at === S.dest && ends.has(at)) continue; if (at === from) continue; const old = ends.get(at); if (!old || (hasTan && meets(path) && !meets(old))) ends.set(at, path); }
  if (!ends.size) ends.set(from, [from]);
  return [...ends.entries()].map(([to, path]) => ({ to, path })).sort((a, b) => a.to - b.to);
}

// ---------- 番の流れ ----------
function throwDice(S, k) {
  const p = S.seats[S.turn], d = []; for (let i = 0; i < k; i++) d.push(p.slow ? ri(S, 1, 2) : ri(S, 1, 6));
  p.slow = false; return d;
}
function goMove(S, dice) { S.dice = dice; const n = dice.reduce((a, b) => a + b, 0); S.opts = options(S, S.seats[S.turn].at, n); S.phase = 'move'; S.out.push({ e: 'roll', s: S.turn, dice }); }
function useCard(S, idx, x) {
  const i = S.turn, p = S.seats[i], id = p.cards[idx], c = CARDS[id]; if (!c || p.used || c.keep) return false;
  const foe = c.foe ? S.seats[x] : null; if (c.foe && (!foe || x === i)) return false; if (c.num && !(x >= 1 && x <= 6 && Number.isInteger(x))) return false;
  if (c.key === 'leaf' && S.tanuki !== i) return false;
  p.cards.splice(idx, 1); p.used = true; S.out.push({ e: 'use', s: i, card: id, to: c.foe ? x : -1 });
  if (c.key === 'two') goMove(S, throwDice(S, 2));
  else if (c.key === 'three') goMove(S, throwDice(S, 3));
  else if (c.key === 'just') { p.slow = false; goMove(S, [x]); }
  else if (c.key === 'balloon') { const d = dist(S.dest), l = stations.filter(s => d[s.id] >= 2 && d[s.id] <= 5); const to = pickR(S, l.length ? l : stations.filter(s => s.id !== S.dest)).id; p.at = to; S.out.push({ e: 'fly', s: i, to }); S.dice = []; arrive(S, to, [to]); }
  else if (c.key === 'turtle') foe.slow = true;
  else if (c.key === 'hat') { const v = round(800 * yf(S)); S.seats.forEach((q, k) => { if (k !== i) { pay(S, k, -v, 'give'); pay(S, i, v, 'hat'); } }); }
  else if (c.key === 'half') p.half = true;
  else if (c.key === 'leaf') { S.tanuki = x; S.tanAge = 0; S.out.push({ e: 'tanuki', s: x, from: i }); }
  else if (c.key === 'bell') { const a = p.at; p.at = foe.at; foe.at = a; S.out.push({ e: 'swap', s: i, to: x }); }
  else if (c.key === 'mallet') { const v = round(pickR(S, [500, 1000, 1500, 2000, 3000, 8000]) * yf(S)); pay(S, i, v, 'mallet'); }
  return true;
}
// 着いた時に起きること
function arrive(S, at, path) {
  const i = S.turn, p = S.seats[i], n = nodes[at];
  if (S.tanuki === i) {                              // 通りがかった相手に、タヌキが乗りうつる
    let to = -1; for (const x of path.slice(1)) S.seats.forEach((q, k) => { if (k !== i && q.at === x) to = k; });
    if (to >= 0) { S.tanuki = to; S.tanAge = 0; S.out.push({ e: 'tanuki', s: to, from: i }); }
  }
  if (at === S.dest) {
    const v = S.bonus; p.stat.dest++; S.arrivals[at]++; S.out.push({ e: 'arrive', s: i, node: at, v }); pay(S, i, v, 'dest');
    const d = dist(at); let worst = -1, far = -1; S.seats.forEach((q, k) => { if (k === i) return; const x = d[q.at] * 1000 + (1 - rand(S)) * 100; if (x > far) { far = x; worst = k; } });
    if (worst >= 0) { S.tanuki = worst; S.tanAge = 0; S.out.push({ e: 'tanuki', s: worst, from: -1 }); }
    S.dest = nextDest(S, at); S.out.push({ e: 'dest', node: S.dest });
  }
  if (n.type === 's') { S.phase = 'shop'; S.out.push({ e: 'shop', s: i, node: at }); return; }
  if (n.type === 'b') { const v = round(ri(S, 3, 12) * 100 * BLUE[month(S)] * yf(S)); p.stat.blue++; S.out.push({ e: 'blue', s: i }); pay(S, i, v, 'blue'); }
  else if (n.type === 'r') { if (!guard(S, i)) { const v = round(ri(S, 2, 8) * 100 * RED[month(S)] * yf(S)); p.stat.red++; S.out.push({ e: 'red', s: i }); pay(S, i, -v, 'red'); } }
  else if (n.type === 'c') gain(S, i, drawCard(S));
  endTurn(S);
}
// タヌキのいたずら（ついている人の番の終わり）
function prank(S) {
  const i = S.turn, p = S.seats[i]; if (S.tanuki !== i) return;
  S.tanAge++; const big = S.tanAge >= 4 && rand(S) < 0.5, r = rand(S);
  if (r < 0.1 && !big) { const v = round(ri(S, 3, 10) * 100 * yf(S)); S.out.push({ e: 'prank', s: i, k: 'gift', v }); pay(S, i, v, 'gift'); return; }
  if (guard(S, i)) return;
  p.stat.prank++;
  const mine = props.filter(x => S.owner[x.id] === i);
  if (big) { const v = round(ri(S, 20, 45) * 100 * yf(S)); S.out.push({ e: 'prank', s: i, k: 'big', v }); pay(S, i, -v, 'prank'); S.tanAge = 0; return; }
  if (r < 0.3 && p.cards.length) { const k = ri(S, 0, p.cards.length - 1), card = p.cards.splice(k, 1)[0]; S.out.push({ e: 'prank', s: i, k: 'card', card }); return; }
  if (r < 0.45 && mine.length) { const x = pickR(S, mine); S.owner[x.id] = -1; const v = Math.floor(x.price / 2); S.out.push({ e: 'prank', s: i, k: 'sell', id: x.id, v }); pay(S, i, v, 'sell'); return; }
  const v = round(ri(S, 3, 12) * 100 * yf(S)); S.out.push({ e: 'prank', s: i, k: 'waste', v, thing: ri(S, 0, 7) }); pay(S, i, -v, 'prank');
}
function endTurn(S) {
  prank(S);
  const p = S.seats[S.turn]; p.used = false; S.opts = null; S.dice = null; S.phase = 'turn';
  if (S.turn < 3) { S.turn++; return; }
  S.turn = 0;
  if (S.mi < 11) { S.mi++; S.out.push({ e: 'month', m: month(S), year: S.year }); happen(S); return; }
  closing(S);
}
// 決算
function closing(S) {
  const rows = [0, 1, 2, 3].map(i => {
    const inc = income(S, i), master = FUKUI.every(st => stations[st].props.some(p => S.owner[p] === i)) ? round(10000 * yf(S)) : 0;
    S.seats[i].money += inc + master; S.seats[i].ok = false;
    return { s: i, inc, master };
  });
  for (const r of rows) r.total = assets(S, r.s);
  S.log.push({ year: S.year, rows }); S.phase = 'settle'; S.out.push({ e: 'settle', year: S.year });
}
function afterSettle(S) {
  if (S.year >= S.cfg.years) { S.phase = 'over'; S.out.push({ e: 'over' }); return; }
  S.year++; S.mi = 0; S.phase = 'turn'; S.bonus = bonusOf(S, dist(S.seats[0].at)[S.dest]); S.out.push({ e: 'month', m: 4, year: S.year });
}
// 月の初めの出来事（ときどき）
function happen(S) {
  const m = month(S); if (rand(S) > 0.5) return;
  const owners = sts => { const out = [0, 0, 0, 0]; for (const st of sts) for (const p of stations[st].props) { const o = S.owner[p]; if (o >= 0) out[o] += props[p].price; } return out; };
  const list = [];
  const give = (title, text, vals, who) => { const ch = vals.map((v, i) => [i, round(v)]).filter(x => x[1]); if (!ch.length) return; S.out.push({ e: 'news', title, text, ch, who }); for (const [i, v] of ch) pay(S, i, v, 'news'); };
  const bonusBy = (sts, rate) => owners(sts).map(v => v * rate);
  if (m === 11 || m === 12) list.push(() => give('越前がに解禁！', '越前海岸・東尋坊・敦賀に物件がある人に、かにの売り上げが入ります。', bonusBy([M.byName['越前海岸'], M.byName['東尋坊'], M.byName['敦賀']], 0.15)));
  // 青りんご音楽と夢と魔法の出来事（多めに出るよう、ほかより本数を多くする）
  const byCat = (cat, rate) => [0, 1, 2, 3].map(i => 500 * yf(S) + props.reduce((a, p) => p.cat === cat && S.owner[p.id] === i ? a + p.price * rate : a, 0));
  const onlyCat = (cat, rate) => [0, 1, 2, 3].map(i => props.reduce((a, p) => p.cat === cat && S.owner[p.id] === i ? a + p.price * rate : a, 0));
  const present = (title, text, i, card, who) => { S.out.push({ e: 'news', title, text, ch: [], to: i, who }); gain(S, i, card); };
  const BAND = () => pickR(S, [0, 1, 3]), DREAM = () => pickR(S, [4, 2, 5, 6]);
  list.push(() => give('青りんごの野外ライブ！', '音楽の物件がある人にチケットの売り上げ。みんなにも記念グッズのお金がとどきます。', byCat('m', 0.15), BAND()));
  list.push(() => give('新しい曲が大ヒット！', '音楽の物件がある人に、大きな売り上げが入ります。', onlyCat('m', 0.25), 0));
  list.push(() => give('青りんごのドームツアー', '全国から人が集まりました。みんなに交通のもうけ、音楽の物件にはさらに売り上げ。', byCat('m', 0.12), BAND()));
  list.push(() => give('夢の国の夜のパレード', '夢と魔法の物件がある人に入場の売り上げ。みんなにもおみやげのお金がとどきます。', byCat('d', 0.15), DREAM()));
  list.push(() => give('お城に花火があがる', '夢と魔法の物件がある人に、大きな売り上げが入ります。', onlyCat('d', 0.25), 4));
  list.push(() => give('12時の鐘とかぼちゃの馬車', '夢の世界が大にぎわい。みんなにお祝いのお金、夢と魔法の物件にはさらに売り上げ。', byCat('d', 0.12), DREAM()));
  list.push(() => present('ペンライトの海', '客席がきらきら。応援の力でカードがとどきました。', ri(S, 0, 3), drawCard(S), BAND()));
  list.push(() => present('魔法の杖ひとふり', 'いちばん苦しい人に「ぴったり切符」がとどきました。', rank(S)[3], CI.just, DREAM()));
  list.push(() => give('恐竜の化石が出た！', '勝山と福井に物件がある人に、見物客のお金が入ります。', bonusBy([M.byName['勝山'], M.byName['福井']], 0.12)));
  if (m === 8 || m === 9) list.push(() => { const hit = [0, 1, 2, 3].map(i => ['九州', '四国', '沖縄'].includes(nodes[S.seats[i].at].area) ? -round(1500 * yf(S)) : 0); give('台風がきた！', '九州・四国・沖縄にいる人は、足止めで出費がかさみました。', hit); });
  if (m === 1) list.push(() => give('お年玉', '新しい年です。みんなにお年玉がとどきました。', [1, 1, 1, 1].map(() => 1000 * yf(S))));
  if (m === 10 || m === 11) list.push(() => give('豊作の秋', '農業・漁業の物件がある人に、実りのお金が入ります。', [0, 1, 2, 3].map(i => props.reduce((a, p) => p.cat === 'a' && S.owner[p.id] === i ? a + p.price * 0.12 : a, 0))));
  if (m === 7 || m === 8) list.push(() => give('夏の旅行ブーム', '観光の物件がある人に、お客さんがどっと来ました。', [0, 1, 2, 3].map(i => props.reduce((a, p) => p.cat === 't' && S.owner[p.id] === i ? a + p.price * 0.05 : a, 0))));
  list.push(() => { const last = rank(S)[3]; const v = [0, 0, 0, 0]; v[last] = 2000 * yf(S); give('応援のおたより', 'いまいちばん苦しい人に、町の人から応援がとどきました。', v); });
  list.push(() => { const st = pickR(S, stations); give(`${st.name}で大まつり`, `${st.name}に物件がある人に、まつりの売り上げが入ります。`, bonusBy([st.id], 0.3)); });
  pickR(S, list)();
}

// ---------- 出来事を1つ入れる ----------
function apply(S, ev) {
  if (!S || S.phase === 'over' || !Array.isArray(ev)) return false;
  const [q, i, k, x, y] = ev, p = S.seats[i]; if (!p) return false;
  if (k === 'a') { if (p.cpu || p.away) return false; p.away = true; S.out.push({ e: 'away', s: i }); return true; }
  if (k === 'z') { if (p.cpu || !p.away) return false; p.away = false; S.out.push({ e: 'back', s: i }); return true; }
  if (q !== S.q) return false;
  if (S.phase === 'settle') { if (k !== 'n' || p.ok) return false; p.ok = true; if (S.seats.every(s => s.ok || s.cpu || s.away)) { S.q++; afterSettle(S); } return true; }
  if (i !== S.turn) return false;
  if (S.phase === 'turn') {
    if (k === 'r') { S.q++; goMove(S, throwDice(S, 1)); return true; }
    if (k === 'c') { if (!useCard(S, x, y)) return false; S.q++; return true; }
    return false;
  }
  if (S.phase === 'move') {
    const o = k === 'm' && S.opts.find(o => o.to === x); if (!o) return false; S.q++; p.at = o.to; S.opts = null; S.out.push({ e: 'walk', s: i, path: o.path }); arrive(S, o.to, o.path); return true;
  }
  if (S.phase === 'shop') {
    const st = nodes[p.at];
    if (k === 'b') { const pr = props[x]; if (!pr || pr.st !== p.at || S.owner[x] !== -1) return false; const cost = price(S, i, x); if (p.money < cost) return false; p.money -= cost; if (p.half) p.half = false; S.owner[x] = i; S.q++; S.out.push({ e: 'buy', s: i, id: x, cost, mono: mono(S, p.at) === i }); return true; }
    if (k === 'B') { const c = CARDS[x]; if (!st.shop || !c || !c.price || p.money < c.price || p.cards.length >= HAND) return false; p.money -= c.price; p.cards.push(x); S.q++; S.out.push({ e: 'bought', s: i, card: x }); return true; }
    if (k === 'e') { S.q++; endTurn(S); return true; }
  }
  return false;
}
const price = (S, i, id) => S.seats[i].half ? Math.floor(props[id].price / 2) : props[id].price;
const shopCards = () => CARDS.map((c, i) => c.price ? i : -1).filter(i => i >= 0);

// ---------- コンピューター ----------  level 0＝やさしい  1＝ふつう  2＝つよい
function think(S, i) {
  const p = S.seats[i], lv = p.away ? 1 : S.cfg.level, d = dist(S.dest), ev = (k, ...a) => [S.q, i, k, ...a];
  if (S.phase === 'turn') {
    if (!p.used && (lv > 1 || luck(S, 'card') < (lv ? 0.65 : 0.3))) {
      const far = d[p.at], others = [0, 1, 2, 3].filter(k => k !== i), rich = others.slice().sort((a, b) => assets(S, b) - assets(S, a))[0], near = others.slice().sort((a, b) => d[S.seats[a].at] - d[S.seats[b].at])[0];
      const at = key => p.cards.indexOf(CI[key]), has = key => at(key) >= 0;
      if (has('mallet')) return ev('c', at('mallet'));
      if (has('hat')) return ev('c', at('hat'));
      if (S.tanuki === i && has('leaf')) return ev('c', at('leaf'), rich);
      if (has('just') && far >= 1 && far <= 6) return ev('c', at('just'), far);
      if (has('bell') && lv > 0 && far - d[S.seats[near].at] >= 8) return ev('c', at('bell'), near);
      if (has('balloon') && far >= 11) return ev('c', at('balloon'));
      if (has('three') && far >= 9) return ev('c', at('three'));
      if (has('two') && far >= 6) return ev('c', at('two'));
      if (has('turtle') && lv > 0 && !S.seats[near].slow && d[S.seats[near].at] < far) return ev('c', at('turtle'), near);
      if (has('half') && lv > 0 && !p.half) return ev('c', at('half'));
    }
    return ev('r');
  }
  if (S.phase === 'move') {
    const score = o => {
      const n = nodes[o.to]; let v = o.to === S.dest ? 1e6 : -d[o.to] * 100;
      if (n.type === 'b') v += 90; else if (n.type === 'r') v -= p.cards.includes(CI.charm) ? 0 : 110; else if (n.type === 'c') v += p.cards.length < HAND ? 120 : 20;
      else if (lv > 0) { const free = n.props.filter(x => S.owner[x] === -1 && props[x].price <= p.money); v += lv > 1 ? Math.min(330, free.reduce((a, x) => a + props[x].price * props[x].rate / 3000, 0) + (free.length && free.length === n.props.length && free.reduce((a, x) => a + props[x].price, 0) <= p.money ? 150 : 0)) : Math.min(120, free.length * 40); if (n.shop) v += 30; }
      if (S.tanuki === i && o.path.slice(1).some(x => S.seats.some((q, k) => k !== i && q.at === x))) v += 260;
      else if (lv > 1 && S.tanuki >= 0 && S.tanuki !== i && dist(S.seats[S.tanuki].at)[o.to] <= 3) v -= 80;
      return v + luck(S, 'm' + o.to) * (lv === 0 ? 520 : lv === 1 ? 240 : 10);
    };
    let best = null, bv = -1e18; for (const o of S.opts) { const v = score(o); if (v > bv) { bv = v; best = o; } }
    return ev('m', best.to);
  }
  if (S.phase === 'shop') {
    const st = nodes[p.at], free = st.props.filter(x => S.owner[x] === -1 && price(S, i, x) <= p.money);
    const keep = lv === 0 ? Math.floor(p.money * 0.5) : 500;
    const value = x => { const pr = props[x], left = st.props.filter(y => S.owner[y] !== i).length; return pr.rate * 100 + Math.min(3000, pr.price / 100) + (st.props.every(y => S.owner[y] === -1 || S.owner[y] === i) ? 4000 / left : 0) + luck(S, 'b' + x) * (lv === 2 ? 100 : 5000); };
    const ok = free.filter(x => lv === 2 || p.money - price(S, i, x) >= keep).sort((a, b) => value(b) - value(a));
    if (ok.length && (lv > 0 || luck(S, 'buy' + p.money) < 0.7)) return ev('b', ok[0]);
    if (lv > 0 && st.shop && p.cards.length < 3 && p.money > 12000) { const l = shopCards().filter(c => CARDS[c].price <= p.money / 4); if (l.length) return ev('B', l[Math.floor(luck(S, 'B' + p.cards.length) * l.length)]); }
    return ev('e');
  }
  return null;
}
function auto(S) {
  if (!S || S.phase === 'over') return null;
  if (S.phase === 'settle') { const i = S.seats.findIndex(p => (p.cpu || p.away) && !p.ok); return i >= 0 && S.seats.every(p => p.ok || p.cpu || p.away) ? [S.q, i, 'n'] : null; }
  const p = S.seats[S.turn]; return p.cpu || p.away ? think(S, S.turn) : null;
}

root.TETSU = { start, apply, auto, think, options, CARDS, CI, HAND, fmt, assets, worth, income, rank, mono, price, shopCards, month, FUKUI };
})(typeof window !== 'undefined' ? window : globalThis);
