// てつたびナイト：遊びの進行。同じ「種」と同じ「出来事の列」からは、どのスマホでも必ず同じ旅になる。
//   TETSU.start(seed, people, cfg) → 旅   TETSU.apply(S, [番, 席, 種類, 中身…]) → 通ったか   TETSU.auto(S) → コンピューターが今する出来事（なければ null）
// 出来事の種類：c カードを使う  r さいころ  x 新幹線に乗る  f 飛行機に乗る  m 進むマス  b 物件を買う  u 増築する  B カードを買う  e 買い物おわり
//               k えらぶ（ふしぎマス・ミニゲーム・カード）  g ミニゲームの点  d 対戦ミニゲームで えらんだ数  n 決算を見た ／ a おまかせ  z もどる
// お金はすべて「万円」の整数。画面の絵や音はここには書かない（S.out に、起きたことを順に入れる）
(function (root) {
'use strict';
const M = root.TMAP, { nodes, stations, props } = M;
const WAYX = 31, ways = S => S.cfg.v >= WAYX, dist = (S, from) => ways(S) ? M.distW(from) : M.dist(from);   // 版31：抜け道を足した地図で歩く（前の版で始めた旅は、前の地図のまま）

// ---------- 乱数（種と回数から決まる） ----------
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return h >>> 0; }
const rand = S => hash(S.seed + '/' + S.rc++) / 4294967296, ri = (S, a, b) => a + Math.floor(rand(S) * (b - a + 1)), pickR = (S, l) => l[Math.floor(rand(S) * l.length)];
const pickW = (S, l) => { let sum = 0; for (const x of l) sum += x[0]; let r = rand(S) * sum; for (const x of l) { r -= x[0]; if (r < 0) return x; } return l[l.length - 1]; };
const luck = (S, tag) => hash(S.seed + '/' + S.q + '/' + tag) / 4294967296;   // コンピューターの考えごと（旅の乱数は使わない）

// ---------- カード ----------  price＝値段（万円・0は店に並ばない）  w＝出やすさ  t＝めずらしさ（1〜3）
// foe＝相手をえらぶ  num＝1〜6をえらぶ  hand＝自分のカードをえらぶ  keep＝持っているだけで効く
// gone＝決まりの版がこの番号からの旅では、もう出ない（引かない・店に並ばない）。表から消すと番号がずれて、保存してある旅が流し直せなくなるので、行は残す
// w2＝[版, 出やすさ]：決まりの版がその番号からの旅では、出やすさをこの数にする（前の版で始めた旅は、もとの w のまま）
const CARDS = [
  { key: 'two', name: '二倍汽笛', desc: 'さいころを2こ振る', price: 2000, w: 14, t: 1 },
  { key: 'three', name: '三倍汽笛', desc: 'さいころを3こ振る', price: 6000, w: 7, t: 2 },
  { key: 'five', name: '特大汽笛', desc: 'さいころを5こ振る', price: 15000, w: 2, t: 3, w2: [21, 5] },   // めったに出なかったので、版21から出やすくした
  { key: 'just', name: 'ぴったり切符', desc: '1〜6の好きな数だけ進む', price: 3000, w: 9, t: 1, num: true },
  { key: 'balloon', name: '追い風気球', desc: '目的地の近くの駅まで飛んでいく', price: 8000, w: 4, t: 2 },
  { key: 'home', name: 'ふるさと切符', desc: '福井駅まで、ひとっとび', price: 1500, w: 4, t: 1 },
  { key: 'gate', name: 'どこでも改札', desc: '好きな駅へ、ひとっとび', price: 20000, w: 1.5, t: 3, gone: 21 },   // 目的地へ行く手段になってしまうので、なくした
  { key: 'sky', name: '空の旅パス', desc: '好きな空港へ、ただで飛ぶ', price: 4000, w: 5, t: 1 },
  { key: 'rocket', name: 'ロケット花火', desc: 'どこかの駅へ飛んでいく（行き先はおたのしみ）', price: 1000, w: 4, t: 1 },
  { key: 'dream', name: '夢の国チケット', desc: '夢の国ゲートへ、魔法でひとっとび', price: 5000, w: 4, t: 2 },
  { key: 'tour', name: 'ツアーパス', desc: 'ライブやパレードの会場へ、ひとっとび', price: 3000, w: 4, t: 1 },
  { key: 'hour', name: '星の砂時計', desc: 'この番のあとに、もう1回 自分の番がくる', price: 9000, w: 3, t: 2 },
  { key: 'turtle', name: 'のろのろ亀', desc: '相手ひとりの次のさいころが、1か2になる', price: 2500, w: 8, t: 1, foe: true },
  { key: 'sleep', name: 'ねむりのオルゴール', desc: '相手ひとりを、1回休みにする', price: 5000, w: 4, t: 2, foe: true },
  { key: 'bell', name: '入れかえの鈴', desc: '相手ひとりと、いる場所を入れかえる', price: 7000, w: 4, t: 2, foe: true },
  { key: 'leaf', name: 'おしつけ王冠', desc: 'ついてきた影の大王を、好きな相手におくる', price: 4000, w: 7, t: 1, foe: true },
  { key: 'lost', name: 'まいごのコンパス', desc: '相手ひとりを、どこかの駅へ飛ばす', price: 4500, w: 4, t: 2, foe: true },
  { key: 'cat', name: 'どろぼう猫', desc: '相手ひとりから、カードを1枚もらう', price: 4000, w: 5, t: 1, foe: true },
  { key: 'magnet', name: 'おさいふ磁石', desc: '相手ひとりから、持っているお金の1割をもらう', price: 5000, w: 4, t: 2, foe: true },
  { key: 'whistle', name: '全員集合の笛', desc: 'みんなを、自分のいるマスへ呼びよせる', price: 6000, w: 3, t: 2 },
  { key: 'mallet', name: '打ち出の小づち', desc: '振ると、お金が出てくる', price: 0, w: 7, t: 1 },
  { key: 'hat', name: 'おすそわけ帽子', desc: 'みんなから、お金を少しずつもらう', price: 3000, w: 7, t: 1 },
  { key: 'lot', name: '宝くじ', desc: '当たるとうれしい。大当たりは100倍！', price: 1000, w: 7, t: 1 },
  { key: 'bonus', name: '臨時ボーナス', desc: '自分の物件の、半年分の収益がすぐ入る', price: 6000, w: 4, t: 2 },
  { key: 'wipe', name: '帳消しスタンプ', desc: '持っているだけで、お金がたりなくなった時に1回、借金を帳消しにする', price: 4000, w: 4, t: 1, keep: true },
  { key: 'half', name: '半額はんこ', desc: '次に買う物件1つが半額になる', price: 3000, w: 7, t: 1 },
  { key: 'free', name: 'ただ券', desc: '次に買う物件1つが無料になる（10億円まで）', price: 12000, w: 2, t: 3 },
  { key: 'reform', name: 'リフォーム券', desc: '次の増築1回が無料になる', price: 4000, w: 5, t: 1 },
  { key: 'full', name: '満員御礼の札', desc: '次の決算の収益が1.5倍になる', price: 8000, w: 3, t: 2 },
  { key: 'take', name: 'のっとり契約書', desc: '相手の物件1つを、その値段で買い取る', price: 10000, w: 2, t: 3 },
  { key: 'charm', name: 'りんごのお守り', desc: '持っているだけで、赤マスや影の大王のいたずらを1回ふせぐ', price: 2500, w: 8, t: 1, keep: true },
  { key: 'lantern', name: '影よけランタン', desc: '5回の番のあいだ、影の大王がよってこない', price: 3500, w: 5, t: 1 },
  { key: 'copy', name: 'ものまね鏡', desc: '持っているカード1枚を、もう1枚ふやす', price: 5000, w: 3, t: 2, hand: true },
  { key: 'bag', name: '福袋', desc: 'カードが2枚出てくる', price: 3500, w: 5, t: 1 },
  { key: 'roulette', name: '目的地ルーレット', desc: '目的地を、別の駅に変える', price: 3000, w: 4, t: 1 },
  { key: 'ring', name: 'りんごの鈴', desc: '青りんごの精を呼んで、3回おくりものをもらう', price: 5000, w: 3, t: 2 },
];
const CI = {}; CARDS.forEach((c, i) => { CI[c.key] = i; });
// キャラごとの特技  0もとーきぃ 1りょーちゃん 2みにぃ 3ひろぱ 4みっきぃ 5どなるどぅ 6べいまっくすー
const SKILL = [
  ['ヒットメーカー', '青りんご音楽の物件の収益が1.5倍'], ['にこにこスマイル', '青マスでもらえるお金が2倍'], ['お買いもの上手', 'カード売り場が半額'], ['ギターリフ', '毎年4月に二倍汽笛がとどく。カードを10枚まで持てる'],
  ['魔法のひとふり', '目的地の賞金が1.15倍'], ['まけずぎらい', '赤マスの出費が4分の1'], ['ケアロボット', '影の大王のいたずらの出費が半分。病院の収益が1.5倍'],
];
const HAND = 8, MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3], FUKUI = stations.filter(s => s.fukui).map(s => s.id), START = M.byName['福井'], GATE = M.byName['夢の国ゲート'], CASTLE = M.byName['お城の広場'];
const ISLE = M.isle;                                 // ひみつの島（船でしか行けない）
// クルーズの会員ランク：乗船スタンプ（船に乗りこんだ回数）がこの数になると上がる
const CLUB = [0, 1, 2, 4, 7], CLUB_NAME = ['', 'シルバー', 'ゴールド', 'プラチナ', 'パール'], clubLv = p => { let l = 0; while (l < 4 && (p.sail || 0) >= CLUB[l + 1]) l++; return l; };
const STAMP_AT = [5, 10, 15, 20, 30, 40, 50, 65, 80, 100, 120, stations.length], BAND = [0, 1, 3], DREAMERS = [2, 4, 5, 6], WHO = M.WHO;
// 青マス・赤マスの月ごとの倍率。夏（7〜9月）は青が多く赤が少ない。冬（12〜2月）はその逆。あいだの月は少しずつ移る
const BLUE = { 4: 1, 5: 1.1, 6: 1.3, 7: 1.6, 8: 2, 9: 1.5, 10: 1, 11: 0.8, 12: 0.6, 1: 0.5, 2: 0.5, 3: 0.8 }, RED = { 4: 1, 5: 0.9, 6: 0.8, 7: 0.6, 8: 0.5, 9: 0.7, 10: 1, 11: 1.2, 12: 1.6, 1: 2, 2: 1.7, 3: 1.2 };
const tide = S => [BLUE[MONTHS[S.mi]], RED[MONTHS[S.mi]]];
const yf = S => 1 + (S.year - 1) * 0.5, month = S => MONTHS[S.mi], round = v => Math.round(v / 10) * 10, handMax = p => p.char === 3 ? 10 : HAND;
const fmt = v => { const a = Math.abs(Math.round(v)), oku = Math.floor(a / 10000), man = a % 10000; return (v < 0 ? '−' : '') + (oku ? oku.toLocaleString('en-US') + '億' : '') + (man || !oku ? man + '万' : '') + '円'; };
const sprint = S => S.year === S.cfg.years && S.mi >= 9;   // 最後の年の1〜3月は、賞金が2倍

// ---------- 旅の始まり ----------  people = [{id, name, char}]（1〜4人）。足りない席は、だれも選んでいないキャラのコンピューター
function start(seed, people, cfg) {
  const S = { seed: String(seed), rc: 0, cfg: { years: cfg.years, level: cfg.level, v: cfg.v | 0, back: cfg.back === 0 ? 0 : 1, sea: cfg.sea === 0 ? 0 : 1 }, year: 1, mi: 0, turn: 0, q: 1, phase: 'turn', out: [], log: [], dest: -1, bonus: 0, tanuki: -1, tanAge: 0, giant: 0, mini: 0, back: null, asked: [], gdone: [], fairy: -1, fairyLeft: 0, owner: new Array(props.length).fill(-1), lv: new Array(props.length).fill(0), opts: null, dice: null, fly: null, ask: null, eco: 0, ecoLeft: 0, fest: null, traps: {}, hist: [], arrivals: new Array(stations.length).fill(0) };
  const used = new Set(people.map(p => p.char)), free = [0, 1, 2, 3, 4, 5, 6].filter(c => !used.has(c));
  for (let i = free.length - 1; i > 0; i--) { const j = ri(S, 0, i); [free[i], free[j]] = [free[j], free[i]]; }
  S.seats = people.slice(0, 4).map(p => ({ id: p.id, name: p.name, char: p.char, cpu: false, away: false }));
  while (S.seats.length < 4) S.seats.push({ id: '', name: '', char: free.shift(), cpu: true, away: false });
  for (let i = 3; i > 0; i--) { const j = ri(S, 0, i); [S.seats[i], S.seats[j]] = [S.seats[j], S.seats[i]]; }   // 回る順もくじ引き
  for (const p of S.seats) { Object.assign(p, { at: START, money: 8000, cards: [CI.two], half: false, free: false, reform: false, boost: false, slow: false, rest: 0, shield: 0, again: false, used: false, ok: false, sail: 0, stamps: new Array(stations.length).fill(0), nst: 1, stat: { dest: 0, yd: 0, blue: 0, red: 0, prank: 0, used: 0, game: 0, up: 0 } }); p.stamps[START] = 1; }
  newDest(S, START); S.out.pop(); S.hist.push([0, 1, 2, 3].map(i => assets(S, i)));
  S.out.push({ e: 'begin' }, destEv(S, null, 0), { e: 'month', m: 4, year: 1 }); yearGift(S);
  return S;
}
// 目的地の賞金は、物価に合わせて上がる（決まり37から）。物価＝4人の物件の収益の平均。年のはじめに1回だけ計算して、その年はずっと同じ（S.infl＝1年目の何倍か）
// 前の決まりは、1年に0.5倍ずつだけ。物件の収益は10年で50倍以上になるので、賞金がおいていかれていた
const PRIZEX = 37, PRICE0 = 7500, PRICEK = 0.75, trim = v => v >= 10000 ? Math.round(v / 100) * 100 : round(v);
const prizeUp = S => S.cfg.v >= PRIZEX && S.infl ? S.infl : yf(S);
// 青マス・赤マスと、ミニゲーム・対戦の賞金も、同じ物価に合わせる（決まり38から）。大王のいたずらと災害は、決まり39から
const PAYX = 38, payUp = S => S.cfg.v >= PAYX ? prizeUp(S) : yf(S), prize = (S, v) => S.cfg.v >= PAYX ? trim(v * payUp(S)) : round(v * yf(S));
const HURTX = 39, hurtUp = S => S.cfg.v >= HURTX ? prizeUp(S) : yf(S);   // 影の大王・ちび大王・影マス・自然災害の金額（大王がくれる小銭も）
const setInfl = S => { const a = [0, 1, 2, 3].reduce((x, i) => x + income(S, i), 0) / 4; S.infl = Math.max(yf(S), Math.round((1 + PRICEK * a / PRICE0) * 10) / 10); };
const bonusOf = (S, d) => S.cfg.v >= PRIZEX ? trim((2000 + 250 * Math.min(d, 30)) * prizeUp(S) * (sprint(S) ? 2 : 1)) : round((2000 + 250 * Math.min(d, 30)) * yf(S) * (sprint(S) ? 2 : 1));
// 決まりの版が25からの旅では、目的地を日本全国まんべんなく選ぶ（その前の版で始めた旅は、前の選び方のまま）
//   ① 「いまの駅から何マス以内」の条件はなし。全国の駅ぜんぶが候補（だれかが今いる駅だけは外す）  ② いちど目的地になった駅は、ほとんど選ばない  ③ 地域ごとに、駅の数に見合った回数になるよう、まだ少ない地域を選びやすくする
// どの端末でも同じ駅になるように、くじの重みは整数だけで計算する（AREA_W＝地域の「足りなさ」を半分きざみで -3〜+3 にした時の重み）
const DESTX = 25, AREA_N = {}, AREA_W = [3, 5, 9, 16, 27, 47, 81, 140, 243, 421, 729, 1263, 2187]; for (const s of stations) AREA_N[s.area] = (AREA_N[s.area] || 0) + 1;
// 夢の国シーズン（決まり35から）：目的地が2〜3か所つづけて夢の国になる。目的地を決めるたびにくじを引き、始まるのは1年に1回まで（来ない年もある）。目的地の3割ほどが夢の国になる出やすさ
//   シーズンのあいだは夢の国の駅から、それ以外の時は夢の国を外した全国から、まんべんなく選ぶ。S.dreamy＝{ y: さいごに始まった年, left: このあと夢の国がつづく回数 }
// 部屋を作った人が、出発の前に「多め・ふつう」をえらべる（cfg.sea。決まり36から）。ふつうなら、シーズンはなく、夢の国もふくめた全国の駅からまんべんなく選ぶ（直行便は、どちらでも出る）
const seasonal = S => ownly(S) && S.cfg.sea !== 0;
const DREAMY = 0.24, dreamy = S => S.dreamy || (S.dreamy = { y: 0, left: 0 });
function season(S) { const q = dreamy(S); if (q.left > 0) { q.left--; return true; } if (q.y >= S.year || rand(S) >= DREAMY) return false; q.y = S.year; q.left = rand(S) < 0.3 ? 2 : 1; return true; }
const destEv = (S, why, q0) => { const o = { e: 'dest', node: S.dest }; if (why) o.why = why; if (seasonal(S) && nodes[S.dest].dream) { o.left = S.dreamy.left; if (q0 !== S.dreamy.y) o.open = 1; } else if (seasonal(S) && q0 === S.dreamy.y && S.dlog.length > 1 && nodes[S.dlog[S.dlog.length - 2]].dream) o.close = 1; return o; };
const newDest = (S, from, why) => { const y = S.dreamy ? S.dreamy.y : 0; S.dest = nextDest(S, from); S.out.push(destEv(S, why, y)); };
function nextDest(S, from) {
  const d0 = dist(S, from), far = S.seats.map(p => dist(S, p.at)), even = S.cfg.v >= DESTX, log = S.dlog || (S.dlog = []);
  let list = even ? stations.filter(s => d0[s.id] >= 1 && far.every(d => d[s.id] >= 1)) : stations.filter(s => d0[s.id] >= 7 && d0[s.id] <= 20 && far.every(d => d[s.id] >= 4));
  const own = seasonal(S), dr = own && season(S); if (own) list = list.filter(s => !!s.dream === dr);
  if (!list.length) list = stations.filter(s => d0[s.id] >= 5 && far.every(d => d[s.id] >= 1));
  if (!list.length) list = stations.filter(s => d0[s.id] >= 3);
  let id;
  if (even) {
    const mem = own ? log.filter(x => !!nodes[x].dream === dr) : log, all = own ? stations.filter(s => !!s.dream === dr).length : stations.length;   // 地域のかたよりは、同じ組（夢の国／それ以外）の中だけで数える
    const used = {}, have = {}; for (const x of mem) { used[x] = (used[x] || 0) + 1; const a = nodes[x].area; have[a] = (have[a] || 0) + 1; }
    const recent = mem.slice(-8), w = list.map(s => { const gap = Math.max(-6, Math.min(6, Math.round(((mem.length + 1) * AREA_N[s.area] / all - (have[s.area] || 0)) * 2))); return (recent.includes(s.id) ? 1 : [100, 6, 1][Math.min(2, used[s.id] || 0)]) * AREA_W[gap + 6]; });
    let r = Math.floor(rand(S) * w.reduce((a, b) => a + b, 0)), k = 0; while (k < list.length - 1 && (r -= w[k]) >= 0) k++; id = list[k].id;
  } else { const bag = []; for (const s of list) { const w = s.fukui || s.dream ? 2 : 1; for (let i = 0; i < w; i++) bag.push(s.id); } id = pickR(S, bag); }
  log.push(id); S.bonus = bonusOf(S, d0[id]); return id;
}
function yearGift(S) { S.seats.forEach((p, i) => { if (p.char === 3) { S.out.push({ e: 'note', s: i, title: 'ひろぱのギターリフ', text: '新しい年のはじまりに、二倍汽笛がとどきました。', who: 3, tone: 'good' }); gain(S, i, CI.two); } if (bigHas(S, i, 'loop')) { S.out.push({ e: 'note', s: i, title: '全国リニア環状線', text: '持ち主に、三倍汽笛と特大汽笛がとどきました。', tone: 'good' }); gain(S, i, CI.three); gain(S, i, CI.five); } }); }

// ---------- お金と物件 ----------
// 増築：★1・★2は値段の半分ずつ。その上の ★3「全国チェーン」（値段の1倍）・★4「世界ブランド」（値段の2倍）は、決まり39から。
//   はらった分だけ物件の価値が上がるので、総資産はへらない。収益の上がり方は、上の段ほどゆるやか。★3からは、災害や大王で段が下がらない（まるのみ・売られるのは、今までどおり）
const LVX = 39, LV_COST = [0.5, 0.5, 1, 2], LV_VAL = [1, 1.5, 2, 3, 5], lvMax = S => S.cfg.v >= LVX ? 4 : 2, frail = (S, id) => S.lv[id] > 0 && S.lv[id] < 3;
const lvMul = l => 1 + l * 0.5, value = (S, id) => Math.floor(props[id].price * LV_VAL[S.lv[id]]);
// ---------- 夢の大事業 ----------（決まり39から。10年より長い旅の、8年目から）
//   4月に、つぎの大事業がはじまる（前のが完成していなければ、つづきから）。自分の番のさいころの前に、好きな額を出資できる。出したお金は「出資金」として、総資産に入ったまま
//   完成すると、いちばん多く出した人が「持ち主」になって、特典がつく（旅のさいごまで）。出した人みんなに、1割のお祝い金と、毎年の決算で配当（出資金の5%）
const BIGX = 39, BIGY = 8, BIGYEARS = 10, BIGRATE = 0.05, BIGK = 60000, BIGUP = 0.25;
const BIG = [
  { key: 'loop', name: '全国リニア環状線', st: M.byName['名古屋'], perk: '毎年4月に、三倍汽笛と特大汽笛がとどく' }, { key: 'park', name: '海の上の遊園地', st: M.byName['大阪'], perk: '青マスでもらえるお金が2倍' },
  { key: 'lab', name: '影の大王ごきげん研究所', st: M.byName['福井'], perk: '大王のいたずらと災害の出費が半分' }, { key: 'sky', name: '天空の水族館', st: M.byName['那覇'], perk: '自分の物件の収益が1割ふえる' },
  { key: 'city', name: '海底都市', st: M.byName['石垣島'], perk: '赤マスの出費がなくなる' }, { key: 'lift', name: '宇宙エレベーター', st: M.byName['屋久島'], perk: '目的地の賞金が1.3倍' },
  { key: 'moon', name: '月のりんご駅', st: M.byName['札幌'], perk: '大事業の配当がぜんぶ2倍' },
];
const bigSum = b => b.put[0] + b.put[1] + b.put[2] + b.put[3], bigOn = S => { const b = S.big && S.big[S.big.length - 1]; return b && b.own < 0 ? b : null; }, bigHas = (S, i, key) => !!S.big && S.big.some(b => b.own === i && BIG[b.k].key === key), stake = (S, i) => S.big ? S.big.reduce((a, b) => a + b.put[i], 0) : 0;
const bigDiv = (S, i) => S.big ? Math.floor(S.big.reduce((a, b) => a + (b.own >= 0 ? b.put[i] : 0), 0) * BIGRATE * (bigHas(S, i, 'moon') ? 2 : 1)) : 0, bigMin = b => Math.min(b.cost - bigSum(b), Math.max(10, Math.ceil(b.cost / 1000)));
function bigStart(S) {
  if (S.cfg.v < BIGX || S.cfg.years < BIGYEARS || S.year < BIGY || S.year >= S.cfg.years || bigOn(S)) return; const l = S.big || (S.big = []), left = BIG.map((b, k) => k).filter(k => l.every(b => b.k !== k)); if (!left.length) return;
  const k = left.length > 1 ? pickR(S, left.filter(k => BIG[k].key !== 'moon')) : left[0], cost = Math.max(100000, Math.round(BIGK * (1 + BIGUP * l.length) * prizeUp(S) / 100000) * 100000); l.push({ k, cost, put: [0, 0, 0, 0], y: S.year, own: -1 }); S.out.push({ e: 'bigNew', k, cost });
}
function bigPut(S, i, x) {
  const b = bigOn(S), p = S.seats[i]; if (!b || !Number.isInteger(x) || x < bigMin(b) || x > p.money || x > b.cost - bigSum(b)) return false;
  p.money -= x; b.put[i] += x; p.bput = S.year * 12 + S.mi; S.out.push({ e: 'bigPut', s: i, k: b.k, v: x, left: b.cost - bigSum(b) }); if (bigSum(b) < b.cost) return true;
  const mx = Math.max(...b.put); b.own = b.put[i] === mx ? i : b.put.indexOf(mx); b.yd = S.year; S.out.push({ e: 'bigDone', s: b.own, k: b.k, cost: b.cost, put: b.put.slice() }); b.put.forEach((v, q) => { if (v) pay(S, q, Math.floor(v / 10), 'big'); }); return true;
}
const worth = (S, i) => props.reduce((a, p) => S.owner[p.id] === i ? a + value(S, p.id) : a, 0), assets = (S, i) => S.seats[i].money + worth(S, i) + stake(S, i);
const mono = (S, st) => { if (!stations[st]) return -1; const l = stations[st].props, o = S.owner[l[0]]; return o >= 0 && l.every(p => S.owner[p] === o) ? o : -1; };
// 物件1つの年の収益：増築で1.5倍・2倍、独占で2倍、自分のキャラの名前がついた物件は2倍、特技でさらに1.5倍
function yieldOf(S, i, p) { let v = p.price * p.rate / 100 * lvMul(S.lv[p.id]); if (mono(S, p.st) === i) v *= 2; const c = S.seats[i].char; if (p.who === c) v *= 2; if ((c === 0 && p.cat === 'm') || (c === 6 && p.cat === 'h')) v *= 1.5; if (S.big && bigHas(S, i, 'sky')) v *= 1.1; return Math.floor(v); }
const income = (S, i) => props.reduce((a, p) => S.owner[p.id] === i ? a + yieldOf(S, i, p) : a, 0);
const rank = S => [0, 1, 2, 3].sort((a, b) => assets(S, b) - assets(S, a) || S.seats[b].money - S.seats[a].money || a - b);
const count = (S, i, cat) => props.reduce((a, p) => a + (S.owner[p.id] === i && (!cat || p.cat === cat) ? 1 : 0), 0);
function price(S, i, id) { const p = S.seats[i], b = props[id].price; if (p.free && b <= 100000) return 0; return Math.floor(b * (S.eco < 0 ? 0.8 : 1) * (p.half ? 0.5 : 1)); }
const upCost = (S, i, id) => S.seats[i].reform && S.lv[id] < 2 ? 0 : Math.floor(props[id].price * LV_COST[S.lv[id]] * (S.eco < 0 ? 0.8 : 1));   // リフォーム券は、★2まで
const cardPrice = (S, i, c) => Math.floor(CARDS[c].price * (S.seats[i].char === 2 ? 0.5 : 1));
const cardSell = c => CARDS[c] ? Math.floor(CARDS[c].price * 0.5) : 0;   // カード売り場で売る時の値段＝もとの値段の半額（0＝店に並ばないカードで、売れない）
const fare = (S, k) => round((k === 'air' ? 1500 : 500) * yf(S));
// カード売り場にならぶカード（駅と年ごとに決まる。大きな町は品ぞろえが多い）
function shopCards(S, at) {
  if (!nodes[at] || !canShop(S, at)) return []; const st = nodes[at].type === 'v' ? nodes[nodes[at].st] : nodes[at];   // 売り場のマスの品ぞろえは、となりの駅の物
  if (ways(S) && nodes[at].fine) return CARDS.map((c, i) => i).filter(i => CARDS[i].price >= 6000 && live(S, i)).map(i => [hash(st.name + '/' + S.year + '/' + CARDS[i].key), i]).sort((a, b) => a[0] - b[0]).slice(0, 7).map(x => x[1]).sort((a, b) => CARDS[a].price - CARDS[b].price || a - b);   // 版31：名店は、高いカードだけ
  return CARDS.map((c, i) => i).filter(i => CARDS[i].price > 0 && live(S, i)).map(i => [hash(st.name + '/' + S.year + '/' + CARDS[i].key) / 4294967296 / (wOf(S, i) + 2), i]).sort((a, b) => a[0] - b[0]).slice(0, st.props.length >= 12 ? 10 : 7).map(x => x[1]).sort((a, b) => CARDS[a].price - CARDS[b].price || a - b);
}
// お金がたりなくなったら、安い物件から半分の値段で手放す
function settleDebt(S, i) {
  const p = S.seats[i]; if (p.money >= 0) return;
  const k = p.cards.indexOf(CI.wipe); if (k >= 0) { const v = -p.money; p.cards.splice(k, 1); p.money = 0; S.out.push({ e: 'wiped', s: i, v }, { e: 'money', s: i, v, why: 'wipe' }); return; }   // 帳消しスタンプが身代わりになる
  const mine = props.filter(x => S.owner[x.id] === i).sort((a, b) => value(S, a.id) - value(S, b.id) || a.id - b.id), sold = []; let got = 0;
  for (const x of mine) { if (p.money >= 0) break; const v = Math.floor(value(S, x.id) / 2); S.owner[x.id] = -1; S.lv[x.id] = 0; p.money += v; got += v; sold.push(x.id); }
  if (sold.length) S.out.push({ e: 'forced', s: i, ids: sold, v: got });
}
function pay(S, i, v, why) { S.seats[i].money += v; S.out.push({ e: 'money', s: i, v, why }); settleDebt(S, i); }
function guard(S, i) { const c = S.seats[i].cards, k = c.indexOf(CI.charm); if (k < 0) return false; c.splice(k, 1); S.out.push({ e: 'guard', s: i }); return true; }
function gain(S, i, card) {
  const p = S.seats[i]; if (p.cards.length >= handMax(p)) { S.out.push({ e: 'full', s: i, card }); pay(S, i, round(1000 * yf(S)), 'full'); return; }
  p.cards.push(card); S.out.push({ e: 'card', s: i, card });
}
const live = (S, c) => !(CARDS[c].gone && S.cfg.v >= CARDS[c].gone);   // この旅で、まだ出るカードか（cfg.v＝旅の決まりの版。前の版で始めた旅は、その版のまま）
const wOf = (S, i) => { const c = CARDS[i]; return !live(S, i) ? 0 : c.w2 && S.cfg.v >= c.w2[0] ? c.w2[1] : c.w; };   // この旅での出やすさ
function drawCard(S) { return CARDS.indexOf(pickW(S, CARDS.map((c, i) => [wOf(S, i), c]))[1]); }
const note = (S, i, title, text, o) => S.out.push(Object.assign({ e: 'note', s: i, title, text }, o));
function lvUp(S, i) {                                // 持っている物件のどれか1つが、1だん大きくなる
  const l = props.filter(x => S.owner[x.id] === i && S.lv[x.id] < 2); if (!l.length) return -1; const x = pickR(S, l); S.lv[x.id]++; S.out.push({ e: 'lv', s: i, id: x.id, lv: S.lv[x.id] }); return x.id;
}
function stamp(S, i, st) {                           // 駅のスタンプ。集まるとごほうび
  const p = S.seats[i]; if (p.stamps[st]) return; p.stamps[st] = 1; p.nst++; S.out.push({ e: 'stamp', s: i, st, n: p.nst });
  if (STAMP_AT.includes(p.nst)) { const v = round(p.nst * 300 * yf(S)); S.out.push({ e: 'rally', s: i, n: p.nst, v }); pay(S, i, v, 'rally'); gain(S, i, drawCard(S)); }
  const area = stations[st].area, l = M.areas[area]; if (l.every(x => p.stamps[x])) { const v = round(l.length * 1500 * yf(S)); S.out.push({ e: 'region', s: i, area, v }); pay(S, i, v, 'rally'); }
}
// 船に乗りこんだ：乗船スタンプが1つ。数がたまると会員ランクが上がって、お祝いがもらえる。会員は、乗るたびにおくりもの
function embark(S, i) {
  const p = S.seats[i], lv0 = clubLv(p); p.sail++; const lv = clubLv(p);
  S.out.push({ e: 'sail', s: i, n: p.sail, lv });
  if (lv > lv0) { const v = round([0, 1000, 3000, 6000, 12000][lv] * yf(S)); S.out.push({ e: 'club', s: i, lv, n: p.sail, v }); pay(S, i, v, 'rally'); if (lv === 4) giveFairy(S, i); else gain(S, i, drawCard(S)); }
  else if (lv) { pay(S, i, round(lv * 300 * yf(S)), 'gift'); if (lv >= 3) gain(S, i, drawCard(S)); }
}
// 影の大王がつく。ランタンと青りんごの精は、1回ふせぐ
function setKing(S, to, from, by) {
  const q = S.seats[to];
  if (q.shield > 0) { S.out.push({ e: 'block', s: to, k: 'lantern' }); return false; }
  if (S.fairy === to) { S.fairy = -1; S.fairyLeft = 0; S.out.push({ e: 'block', s: to, k: 'fairy' }); return false; }
  const g = S.giant; S.tanuki = to; S.tanAge = 0; const o = { e: 'tanuki', s: to, from }; if (g) o.g = g; if (S.mini) o.m = S.mini; if (by) o.by = by; S.out.push(o); return true;   // 巨大化した大王は、巨大なまま（のこりの回数も そのまま）うつる
}
function kingHome(S) { if (S.tanuki < 0) return; const s = S.tanuki, g = S.giant, m = S.mini; S.tanuki = -1; S.tanAge = 0; S.giant = 0; S.mini = 0; S.out.push(g ? { e: 'kingHome', s, g } : m ? { e: 'kingHome', s, m } : { e: 'kingHome', s }); }
function giveFairy(S, i) { if (S.tanuki === i) kingHome(S); S.fairy = i; S.fairyLeft = 3; S.out.push({ e: 'fairy', s: i }); }
function hop(S, i, to) { S.seats[i].at = to; S.out.push({ e: 'fly', s: i, to }); }   // 飛んで動く（着いた時のことは起きない）

// ---------- 新幹線 ----------
// 決まりの版が23からの旅では、出た目ちょうどの駅にだけ止まれる（その前の版で始めた旅は「出た目までの駅を選べる」のまま）
const SHINX = 23, shinExact = S => S.cfg.v >= SHINX, shinOpts = (S, from, n) => shinExact(S) ? M.shinExact(from, n) : M.shinReach(from, n);
// コンピューターが乗るかどうか：さいころ1〜6のそれぞれで、いちばん目的地に近づける駅を見て、平均で5マスぶん近づけるなら乗る
const shinWorth = (S, from, far, d) => { let t = 0; for (let n = 1; n <= 6; n++) t += Math.max(...M.shinExact(from, n).map(o => far - d[o.to])); return t >= 30; };

// ---------- 空港と、カード売り場 ----------
// 決まりの版が29からの旅では、空港は駅とは別のマス（駅のとなり）。飛行機は、空港のマスから乗って、空港のマスにおりる（駅には直接つかない＝目的地にいきなり着くことはない）
// その前の版で始めた旅は「空港のある駅から、空港のある駅へ」のまま（空港のマスには入れない）
// カード売り場も同じ：決まり29からは、駅のとなりの「カード売り場のマス」に止まった時だけ、カードを買ったり売ったりできる（駅では物件だけ）。その前の版の旅は「売り場のある駅」のまま
const ROUTEX = 30, routed = S => S.cfg.v >= ROUTEX, flyTo = (S, at) => routed(S) && nodes[at].type === 'a' ? M.routes[at] : airList(S).filter(a => a !== at);   // 版30：空港から飛行機で飛べるのは、路線のある空港だけ（カード「空の旅パス」は、前と同じで好きな空港へ）
const AIRX = 29, airSq = S => S.cfg.v >= AIRX, airList = S => airSq(S) ? M.ports : M.airports, canFly = (S, at) => airSq(S) ? nodes[at].type === 'a' : !!nodes[at].air, canShop = (S, at) => airSq(S) ? nodes[at].type === 'v' : !!nodes[at].shop;

// ---------- 進めるマス ----------
// ちょうど n 歩（来た道をすぐには戻らない。行き止まりは戻れる）。目的地も、数がぴったりの時だけ止まれる（通りすぎるだけでは着かない）
// 空港とカード売り場のマス（決まり29から）は、最後の1歩でだけ入れる（止まるだけ。通りぬけや、折り返しには使えない）
function options(S, from, n) {
  const ends = new Map(); let front = [[from, -1, [from]]]; const others = S.seats.map((p, i) => i === S.turn ? -1 : p.at), hasTan = S.tanuki === S.turn, kingAt = giants(S) && S.tanuki >= 0 && !hasTan ? S.seats[S.tanuki].at : -1, hit = path => path.indexOf(kingAt, 1) > 0;
  const better = (np, old) => hasTan ? meets(np) && !meets(old) : kingAt >= 0 && hit(old) && !hit(np);   // 同じ歩数の道が2つある時：大王がついている人は、だれかのいるマスを通る道。ほかの人は、大王のいるマスをよける道（決まり33から）
  const meets = path => path.slice(1).some(x => others.includes(x)), port = airSq(S), road = ways(S) ? 'way' : 'next';
  for (let step = 0; step < n; step++) {
    const next = new Map();
    for (const [at, prev, path] of front) {
      let l = nodes[at][road].filter(x => x !== prev); if (!l.length) l = nodes[at][road];
      for (const x of l) {
        const np = path.concat(x), key = x + ',' + at;
        const old = next.get(key); if (!old || better(np, old[2])) next.set(key, [x, at, np]);
      }
      if (port && step === n - 1) for (const x of [nodes[at].port, nodes[at].mart]) if (x != null) { const np = path.concat(x), key = x + ',' + at, old = next.get(key); if (!old || better(np, old[2])) next.set(key, [x, at, np]); }
    }
    front = [...next.values()];
  }
  for (const [at, , path] of front) { if (at === from) continue; const old = ends.get(at); if (!old || better(path, old)) ends.set(at, path); }
  if (!ends.size) ends.set(from, [from]);
  return [...ends.entries()].map(([to, path]) => ({ to, path })).sort((a, b) => a.to - b.to);
}

// ---------- 番の流れ ----------
// 夢の国 直行便（決まり35から）：舞浜と夢の国ゲートを、番のはじめに ただで行き来できる（1つの番に1回）。わたったあと、そのまま さいころを振れる。わたった先が目的地なら、そこで到着
const MAIHAMA = M.byName['舞浜'], busTo = (S, at) => !ownly(S) ? -1 : at === MAIHAMA ? GATE : at === GATE ? MAIHAMA : -1, canBus = (S, i) => S.phase === 'turn' && !S.bus && busTo(S, S.seats[i].at) >= 0;
function throwDice(S, k) { const p = S.seats[S.turn], d = []; for (let i = 0; i < k; i++) d.push(p.slow ? ri(S, 1, 2) : ri(S, 1, 6)); p.slow = false; return d; }
function goMove(S, dice) { S.dice = dice; const n = dice.reduce((a, b) => a + b, 0); S.opts = options(S, S.seats[S.turn].at, n); S.fly = null; S.phase = 'move'; S.out.push({ e: 'roll', s: S.turn, dice }); }
function goFly(S, list, k) { const p = S.seats[S.turn]; S.dice = []; S.opts = list.filter(a => a !== p.at).map(to => ({ to, path: [p.at, to] })); S.fly = k; S.phase = 'move'; S.out.push({ e: 'board', s: S.turn, k }); }
function useCard(S, idx, x) {
  const i = S.turn, p = S.seats[i], id = p.cards[idx], c = CARDS[id]; if (!c || p.used || c.keep) return false;
  const foe = c.foe ? S.seats[x] : null, others = [0, 1, 2, 3].filter(k => k !== i), d = dist(S, S.dest);
  if (c.foe && (!foe || x === i)) return false; if (c.num && !(x >= 1 && x <= 6 && Number.isInteger(x))) return false;
  if (c.hand && (x === idx || CARDS[p.cards[x]] == null)) return false;
  if (c.key === 'leaf' && S.tanuki !== i) return false;
  let list = null; if (c.key === 'take') { list = props.filter(q => S.owner[q.id] >= 0 && S.owner[q.id] !== i && value(S, q.id) <= p.money).sort((a, b) => yieldOf(S, S.owner[b.id], b) - yieldOf(S, S.owner[a.id], a) || a.id - b.id).slice(0, 8).map(q => q.id); if (!list.length) return false; }
  const copied = c.hand ? p.cards[x] : -1;
  p.cards.splice(idx, 1); p.used = true; p.stat.used++; S.out.push({ e: 'use', s: i, card: id, to: c.foe ? x : -1 });
  const fly = to => { hop(S, i, to); S.dice = []; arrive(S, to, [to]); };
  switch (c.key) {
    case 'two': goMove(S, throwDice(S, 2)); break;
    case 'three': goMove(S, throwDice(S, 3)); break;
    case 'five': goMove(S, throwDice(S, 5)); break;
    case 'just': p.slow = false; goMove(S, [x]); break;
    case 'balloon': { const l = stations.filter(s => d[s.id] >= 2 && d[s.id] <= 5 && s.id !== p.at); fly(pickR(S, l.length ? l : stations.filter(s => s.id !== S.dest && s.id !== p.at)).id); break; }
    case 'home': fly(START); break;
    case 'dream': fly(GATE); break;
    case 'rocket': fly(pickR(S, stations.filter(s => s.id !== p.at)).id); break;
    case 'tour': { const l = stations.filter(s => s.id !== p.at && s.props.some(q => props[q].cat === 'm' && props[q].price >= 30000)); fly(S.fest && S.fest.node !== p.at ? S.fest.node : pickR(S, l).id); break; }
    case 'gate': goFly(S, stations.map(s => s.id), 'gate'); break;
    case 'sky': goFly(S, airList(S), 'sky'); break;
    case 'hour': p.again = true; break;
    case 'turtle': foe.slow = true; break;
    case 'sleep': foe.rest = Math.min(2, foe.rest + 1); break;
    case 'bell': { const a = p.at; p.at = foe.at; foe.at = a; S.out.push({ e: 'swap', s: i, to: x }); break; }
    case 'leaf': setKing(S, x, i); break;
    case 'lost': { const l = stations.filter(s => s.id !== S.dest && s.id !== foe.at && d[s.id] >= 6); hop(S, x, pickR(S, l).id); break; }
    case 'cat': { if (!foe.cards.length) { note(S, i, 'どろぼう猫は、しょんぼり', '相手はカードを持っていませんでした。', { tone: 'bad' }); break; } const k = ri(S, 0, foe.cards.length - 1), card = foe.cards.splice(k, 1)[0]; S.out.push({ e: 'steal', s: i, to: x, card }); gain(S, i, card); break; }
    case 'magnet': { const v = Math.min(round(Math.max(0, foe.money) * 0.1), round(20000 * yf(S))); if (v > 0) { pay(S, x, -v, 'give'); pay(S, i, v, 'hat'); } else note(S, i, '磁石は、しーん', '相手のお財布は、からっぽでした。', { tone: 'bad' }); break; }
    case 'whistle': for (const k of others) if (S.seats[k].at !== p.at) hop(S, k, p.at); break;
    case 'mallet': pay(S, i, round(pickR(S, [500, 1000, 1500, 2000, 3000, 8000]) * yf(S)), 'mallet'); break;
    case 'hat': { const v = round(800 * yf(S)); for (const k of others) { pay(S, k, -v, 'give'); pay(S, i, v, 'hat'); } break; }
    case 'lot': { const r = rand(S), k = r < 0.01 ? 3 : r < 0.08 ? 2 : r < 0.35 ? 1 : 0; S.out.push({ e: 'lot', s: i, k }); pay(S, i, round([100, 2000, 10000, 100000][k] * yf(S)), 'lot'); break; }
    case 'bonus': pay(S, i, Math.max(round(500 * yf(S)), Math.floor(income(S, i) / 2)), 'mallet'); break;
    case 'half': p.half = true; break;
    case 'free': p.free = true; break;
    case 'reform': p.reform = true; break;
    case 'full': p.boost = true; break;
    case 'take': S.ask = { kind: 'take', s: i, ids: list }; S.phase = 'pick'; S.out.push({ e: 'ask', s: i, kind: 'take' }); break;
    case 'lantern': p.shield = 5; if (S.tanuki === i) { const l = others.filter(k => !S.seats[k].shield && S.fairy !== k); if (l.length) setKing(S, pickR(S, l), i); else kingHome(S); } break;
    case 'copy': gain(S, i, copied); break;
    case 'bag': gain(S, i, drawCard(S)); gain(S, i, drawCard(S)); break;
    case 'roulette': newDest(S, p.at, 'roulette'); break;
    case 'ring': giveFairy(S, i); break;
  }
  return true;
}
// 目的地に着いた
function reach(S, i, at) {
  const p = S.seats[i]; let v = S.bonus; if (p.char === 4) v = round(v * 1.15); if (S.eco > 0) v = round(v * 1.2); if (bigHas(S, i, 'lift')) v = round(v * 1.3); const x = S.back ? S.back[i] : 1; if (x > 1) v = round(v * x);
  p.stat.dest++; p.stat.yd++; S.arrivals[at]++; S.out.push(x > 1 ? { e: 'arrive', s: i, node: at, v, x } : { e: 'arrive', s: i, node: at, v }); pay(S, i, v, 'dest');
  const d = dist(S, at), order = [0, 1, 2, 3].filter(k => k !== i).map(k => [d[S.seats[k].at] * 1000 + (1 - rand(S)) * 100, k]).sort((a, b) => b[0] - a[0]);
  S.tanuki = -1; for (const [, k] of order) if (setKing(S, k, -1)) break;   // いちばん遠い人から順に、つける相手をさがす（巨大化していたら、巨大なまま）
  if (S.tanuki < 0 && S.giant) { S.giant = 0; S.out.push({ e: 'giantOff', s: i, k: 'none' }); }   // だれにもつけなかった
  if (S.tanuki < 0 && S.mini) { S.mini = 0; S.out.push({ e: 'miniOff', s: i, k: 'none' }); }
  giveFairy(S, i); newDest(S, at);
}
// 着いた時に起きること
// 目的地に着いた時は、そのあと大王がいちばん遠い人へ行くので、ここではついてこない
const touches = (S, i, at, path) => giants(S) && S.tanuki >= 0 && S.tanuki !== i && at !== S.dest && (at === S.seats[S.tanuki].at || path.indexOf(S.seats[S.tanuki].at, 1) > 0);
function arrive(S, at, path) {
  const i = S.turn, p = S.seats[i], n = nodes[at];
  if (path.some((id, k) => k < path.length - 1 && !nodes[id].cruise && nodes[path[k + 1]].cruise)) embark(S, i);   // 船でないマスから、船のマスへ＝乗りこんだ
  if (S.tanuki === i) {                              // 通りがかった相手に、影の大王が乗りうつる
    let to = -1; for (const x of path.slice(1)) S.seats.forEach((q, k) => { if (k !== i && q.at === x) to = k; });
    if (to >= 0) setKing(S, to, i);
  } else if (touches(S, i, at, path)) setKing(S, i, S.tanuki, 'pass');   // 大王がついている人のマスに止まった・追いぬいた：大王が、ついてくる（決まり33から）
  if (n.type === 's') stamp(S, i, at);
  if (at === S.dest) reach(S, i, at);
  if (S.fest && S.fest.node === at && !S.fest.got[i]) { S.fest.got[i] = 1; const v = round(3000 * yf(S)); S.out.push({ e: 'festJoin', s: i, kind: S.fest.kind, node: at, v }); pay(S, i, v, 'gift'); gain(S, i, drawCard(S)); }
  if (n.type === 's' || n.type === 'v') { S.phase = 'shop'; S.out.push({ e: 'shop', s: i, node: at }); return; }   // 駅＝物件の買い物。カード売り場のマス＝カードの買い物
  if (S.traps[at]) {                                 // 影マス：1回ふむと消える
    delete S.traps[at]; S.out.push({ e: 'trapHit', s: i, node: at }); if (!guard(S, i)) pay(S, i, -round(ri(S, 6, 16) * 100 * hurtUp(S) * halfOf(S, i)), 'prank');
  } else if (n.type === 'b') { const v = round(ri(S, 3, 12) * 100 * BLUE[month(S)] * payUp(S) * (S.eco > 0 ? 1.5 : 1) * (p.char === 1 ? 2 : 1) * (bigHas(S, i, 'park') ? 2 : 1)); p.stat.blue++; S.out.push({ e: 'blue', s: i }); pay(S, i, v, 'blue'); }
  else if (n.type === 'r') { if (bigHas(S, i, 'city')) S.out.push({ e: 'red', s: i, free: 1 }); else if (!guard(S, i)) { const v = round(ri(S, 2, 8) * 100 * RED[month(S)] * payUp(S) * (S.eco < 0 ? 1.5 : 1) * (p.char === 5 ? 0.25 : 1)); p.stat.red++; S.out.push({ e: 'red', s: i }); pay(S, i, -v, 'red'); } }
  else if (n.type === 'c') gain(S, i, drawCard(S));
  else if (n.type === 'q') { if (mystery(S, i, n)) return; }
  else if (n.type === 'g') { minigame(S, i); return; }
  else if (n.type === 'a') S.out.push({ e: 'port', s: i, node: at });   // 空港のマス：何も起きない（次の番から、飛行機に乗れる）
  endTurn(S);
}

// ---------- ふしぎマス ----------  起きたら true を返すと、えらぶ場面で止まる
const amtUp = (S, a, b) => round(ri(S, a, b) * 100 * payUp(S)), amt = (S, a, b) => round(ri(S, a, b) * 100 * yf(S)), npc = (S, i, l) => pickR(S, l.filter(c => c !== S.seats[i].char));
function ask(S, i, kind, o) { S.ask = Object.assign({ kind, s: i }, o); S.phase = 'pick'; S.out.push({ e: 'ask', s: i, kind }); return true; }
const TOWN = [
  [8, (S, i) => { note(S, i, '落とし物をとどけた', '持ち主から、お礼をもらいました。', { tone: 'good' }); pay(S, i, amt(S, 5, 15), 'gift'); }],
  [7, (S, i) => { const w = npc(S, i, BAND); note(S, i, `${WHO[w]}の路上ライブ`, 'いっしょに歌って、おひねりをもらいました。', { who: w, tone: 'good', mv: 'sing' }); pay(S, i, amt(S, 8, 20) + round(count(S, i, 'm') * 300 * yf(S)), 'gift'); }],
  [6, (S, i) => { note(S, i, '駅弁を食べすぎた', '名物をぜんぶ食べくらべ。おなかもお財布も、いっぱい…', { tone: 'bad' }); pay(S, i, -amt(S, 3, 8), 'red'); }],
  [7, (S, i) => { note(S, i, '商店街の福引き', 'カランカラン！ カードが当たりました。', { tone: 'good' }); gain(S, i, drawCard(S)); }],
  [5, (S, i, p) => { const d = dist(S, p.at), l = stations.filter(s => d[s.id] >= 3 && d[s.id] <= 8 && s.id !== S.dest); if (!l.length) return; const to = pickR(S, l).id; note(S, i, 'まよい道', `気がついたら、${nodes[to].name}駅にいました。`, { tone: 'odd' }); hop(S, i, to); stamp(S, i, to); }],
  [4, (S, i, p) => { note(S, i, 'いい湯だな', '温泉でのんびり。次の番は1回休みですが、「りんごのお守り」をもらいました。', { tone: 'odd' }); p.rest = 1; gain(S, i, CI.charm); }],
  [5, (S, i) => { note(S, i, '親切な駅長さん', '「これを使いなさい」と、二倍汽笛をくれました。', { tone: 'good' }); gain(S, i, CI.two); }],
  [6, (S, i) => ask(S, i, 'box')],
  [3, (S, i) => { const w = S.seats[i].char === 4 ? 2 : 4, d = dist(S, S.dest), l = stations.filter(s => d[s.id] >= 2 && d[s.id] <= 5); if (!l.length) return; const to = pickR(S, l).id; note(S, i, `${WHO[w]}の魔法`, `ひとふりで、目的地のそばの${nodes[to].name}駅へ。`, { who: w, tone: 'good', mv: 'point' }); hop(S, i, to); stamp(S, i, to); }],
  [4, (S, i, p) => { const w = p.char === 2 ? 4 : 2; note(S, i, `${WHO[w]}のバザー`, 'おまけに、次の物件が半額になる「はんこ」を押してくれました。', { who: w, tone: 'good', mv: 'wave' }); p.half = true; }],
  [4, (S, i, p) => { const w = p.char === 5 ? 6 : 5; if (rand(S) < 0.5) { note(S, i, `${WHO[w]}と はちあわせ`, 'ぶつかってアイスを落としちゃった。おわびのアイス代をはらいました。', { who: w, tone: 'bad', mv: 'cry' }); pay(S, i, -amt(S, 2, 6), 'red'); } else { note(S, i, `${WHO[w]}と いっしょにおやつ`, 'ごちそうになったうえに、おこづかいまでもらいました。', { who: w, tone: 'good', mv: 'cheer' }); pay(S, i, amt(S, 5, 12), 'gift'); } }],
  [4, (S, i, p) => { const w = p.char === 6 ? 4 : 6; if (S.tanuki === i) { note(S, i, `${WHO[w]}の健康チェック`, '「影の大王を、けんしゅつしました」やさしく追いはらってくれました。', { who: w, tone: 'good' }); kingHome(S); } else { note(S, i, `${WHO[w]}の健康チェック`, '「とても元気です」ごほうびに、おこづかいをくれました。', { who: w, tone: 'good' }); pay(S, i, amt(S, 6, 14), 'gift'); } }],
  [4, (S, i) => { const w = npc(S, i, [1, 0]); note(S, i, `${WHO[w]}の鍵盤ライブ`, '笑顔がうつって、町じゅうがにぎわいました。', { who: w, tone: 'good', mv: 'keys' }); pay(S, i, amt(S, 10, 22), 'gift'); }],
  [4, (S, i) => { const w = npc(S, i, [3, 0]); note(S, i, `${WHO[w]}のギター教室`, '「このカード、あげるよ」', { who: w, tone: 'good', mv: 'point' }); gain(S, i, drawCard(S)); }],
  [5, (S, i, p) => { if (p.money <= 0) return; note(S, i, '税金のおしらせ', '持っているお金の5%を、おさめました。', { tone: 'bad' }); pay(S, i, -Math.max(10, Math.min(round(p.money * 0.05), round(20000 * yf(S)))), 'red'); }],
  [5, (S, i, p) => { const base = Math.max(round(500 * yf(S)), Math.min(round(Math.max(0, p.money) * 0.1), round(30000 * yf(S)))); if (rand(S) < 0.55) { note(S, i, '株で大もうけ', '買っていた株が、ぐんぐん上がりました。', { tone: 'good' }); pay(S, i, base, 'gift'); } else { note(S, i, '株で大ぞん', '買っていた株が、すとんと下がりました。', { tone: 'bad' }); pay(S, i, -round(base * 0.8), 'red'); } }],
  [4, (S, i) => { const l = props.filter(x => S.owner[x.id] === i && S.lv[x.id] < 2); if (!l.length) { note(S, i, 'テレビの取材がきた', '旅のようすが放送されて、出演料をもらいました。', { tone: 'good' }); pay(S, i, amt(S, 6, 12), 'gift'); return; } note(S, i, 'テレビの取材がきた', 'お店に行列ができて、1だん大きくなりました。', { tone: 'good' }); lvUp(S, i); }],
  [4, (S, i) => { note(S, i, 'スリにあった！', '人ごみで、お財布がかるくなっていました。', { tone: 'bad' }); if (!guard(S, i)) pay(S, i, -amt(S, 4, 10), 'red'); }],
  [4, (S, i, p) => { note(S, i, '影っこのいたずら', '小さな影が、ポケットをごそごそ…', { tone: 'bad', art: 'king' }); if (guard(S, i)) return; if (p.cards.length) { const k = ri(S, 0, p.cards.length - 1), card = p.cards.splice(k, 1)[0]; S.out.push({ e: 'lose', s: i, card }); } else pay(S, i, -round(ri(S, 2, 6) * 100 * hurtUp(S)), 'red'); }],
  [3, (S, i) => { note(S, i, '青りんごの木の下で', 'きらきら光る、青りんごの精に出会いました。', { tone: 'good', art: 'fairy' }); giveFairy(S, i); }],
  [5, (S, i) => { note(S, i, '迷子の子を助けた', '町の人気者になって、お礼がとどきました。', { tone: 'good' }); pay(S, i, amt(S, 8, 18), 'gift'); }],
  [4, (S, i, p) => { note(S, i, 'タイムセールのチラシ', '次に買う物件1つが、半額になります。', { tone: 'good' }); p.half = true; }],
  [4, (S, i) => { note(S, i, '航空会社のキャンペーン', '「空の旅パス」が当たりました。', { tone: 'good' }); gain(S, i, CI.sky); }],
  [5, (S, i) => { note(S, i, 'お祭りの屋台を手伝った', 'やきそばが飛ぶように売れました。', { tone: 'good' }); pay(S, i, round(ri(S, 6, 14) * 100 * BLUE[month(S)] * yf(S)), 'gift'); }],
  [3, (S, i, p) => { note(S, i, '運転席を見学', '運転士さんの特別サービス。もう1回、自分の番です！', { tone: 'good' }); p.again = true; }],
  [3, (S, i) => { note(S, i, '宝の地図を見つけた', 'ほってみたら、小判がざくざく！', { tone: 'good' }); pay(S, i, amt(S, 30, 60), 'gift'); }],
  [3, (S, i) => { const k = pickR(S, [0, 1, 2, 3].filter(x => x !== i)), v = amt(S, 5, 10); S.out.push({ e: 'note', s: i, title: '旅先で ばったり', text: 'ライバルと記念写真。雑誌にのって、ふたりにお礼がとどきました。', tone: 'good', with: k }); pay(S, i, v, 'gift'); pay(S, k, v, 'gift'); }],
];
const DREAMLAND = [
  [6, (S, i, p) => { note(S, i, '妖精の粉がふってきた', 'ふわり。体がかるくなって、もう1回 自分の番です！', { tone: 'good', art: 'fairy' }); p.again = true; }],
  [6, (S, i) => { note(S, i, '魔法のランプ', 'こすると、ランプの精が出てきました。「願いを1つ、かなえよう」', { tone: 'good' }); return ask(S, i, 'wish'); }],
  [5, (S, i, p) => { if (p.at === CASTLE) return; note(S, i, 'かぼちゃの馬車', '魔法の馬車が、お城の広場までおくってくれました。', { tone: 'good' }); hop(S, i, CASTLE); stamp(S, i, CASTLE); }],
  [5, (S, i) => { note(S, i, '12時の鐘が鳴った', '魔法がとける前に、ガラスの靴をひろいました。', { tone: 'good' }); pay(S, i, amt(S, 20, 45), 'gift'); }],
  [4, (S, i, p) => { if (rand(S) < 0.4) { note(S, i, 'あやしいりんご売り', 'ひと口かじると…青りんごでした！ 元気いっぱい、おこづかいも。', { tone: 'good' }); pay(S, i, amt(S, 10, 25), 'gift'); } else { note(S, i, 'あやしいりんご売り', 'ひと口かじると、ねむくなってきました。次の番は1回休みです。', { tone: 'bad' }); p.rest = 1; } }],
  [5, (S, i) => { note(S, i, '海賊の宝箱', 'かぎがぴったり合って、金貨がざくざく！', { tone: 'good' }); pay(S, i, amt(S, 25, 55), 'gift'); }],
  [5, (S, i) => { const w = npc(S, i, DREAMERS); note(S, i, '夜のパレードに飛び入り', `${WHO[w]}といっしょに手をふって、おひねりをもらいました。`, { who: w, tone: 'good', mv: 'dance' }); pay(S, i, amt(S, 12, 28) + round(count(S, i, 'd') * 300 * yf(S)), 'gift'); }],
  [4, (S, i) => { note(S, i, 'ほうきが止まらない！', '魔法使いの弟子のいたずらで水びたし。そうじ代をはらいました。', { tone: 'bad' }); pay(S, i, -amt(S, 3, 8), 'red'); }],
  [5, (S, i) => { note(S, i, '流れ星に願いごと', '「りんごのお守り」が、空からふってきました。', { tone: 'good' }); gain(S, i, CI.charm); }],
  [4, (S, i, p) => { const to = pickR(S, M.areas['夢の国'].filter(x => x !== p.at)); note(S, i, '風船の家で空の旅', `ふわふわ飛んで、${nodes[to].name}に着きました。`, { tone: 'odd' }); hop(S, i, to); stamp(S, i, to); }],
  [4, (S, i) => { note(S, i, 'おとぎの森の光', '木のかげから、青りんごの精がついてきました。', { tone: 'good', art: 'fairy' }); giveFairy(S, i); }],
  [5, (S, i) => { note(S, i, 'おみやげのくじ', '夢の国のくじで、カードが当たりました。', { tone: 'good' }); gain(S, i, drawCard(S)); }],
];
// クルーズ船の上の出来事。ゴールド会員からは、こまった出来事（calm の行）が起きない
const calm = p => clubLv(p) >= 2;
const CRUISE = [
  [6, (S, i) => { note(S, i, 'クルーズ船のショー', 'デッキで歌とおどりを楽しみました。船からのおくりものも。', { tone: 'good', art: 'ship' }); pay(S, i, amt(S, 12, 26), 'gift'); }],
  [5, (S, i) => { note(S, i, '船長さんにあいさつ', '「よい旅を！」記念に、カードをもらいました。', { tone: 'good', art: 'ship' }); gain(S, i, drawCard(S)); }],
  [5, (S, i, p) => { note(S, i, 'ごちそうビュッフェ', '食べほうだいで元気いっぱい。もう1回 自分の番です！', { tone: 'good', art: 'ship' }); p.again = true; }],
  [5, (S, i) => { note(S, i, '海の上の花火', '夜空に大きな花。みんなにも、しあわせのおすそわけ。', { tone: 'good', art: 'ship' }); for (let k = 0; k < 4; k++) pay(S, k, round((k === i ? 2000 : 500) * yf(S)), 'gift'); }],
  [3, (S, i, p) => { if (calm(p)) return; note(S, i, '船よい…', '波が高くて、ふらふら。次の番は1回休みです。', { tone: 'bad', art: 'ship' }); p.rest = 1; }],
  [4, (S, i) => { note(S, i, 'イルカの群れ', 'イルカといっしょに、青りんごの精がやってきました。', { tone: 'good', art: 'fairy' }); giveFairy(S, i); }],
  [5, (S, i) => { note(S, i, '出航パーティー', 'デッキでカウントダウン。汽笛にあわせて、みんなで手をふりました。', { tone: 'good', art: 'ship' }); pay(S, i, amt(S, 10, 22), 'gift'); }],
  [5, (S, i) => { const r = pickR(S, ['海の底のレストラン', '絵が動きだすレストラン', '王宮のレストラン']); note(S, i, '日替わりレストラン', `今夜のテーブルは「${r}」。おみやげに、カードをもらいました。`, { tone: 'good' }); gain(S, i, drawCard(S)); }],
  [4, (S, i) => { note(S, i, 'タオルの動物', '部屋にもどると、ベッドの上にタオルのゾウさん。そばに「りんごのお守り」がありました。', { tone: 'good' }); gain(S, i, CI.charm); }],
  [4, (S, i) => { note(S, i, 'ドアのポケットのおくりもの', 'ほかのお客さんから、プレゼントがとどいていました。お返しに、みんなにもおすそわけ。', { tone: 'good' }); gain(S, i, drawCard(S)); for (let k = 0; k < 4; k++) if (k !== i) pay(S, k, round(300 * yf(S)), 'gift'); }],
  [4, (S, i) => { note(S, i, 'ウォータースライダー', '船のまわりを、ぐるっと一周！ いきおいがついて「二倍汽笛」をもらいました。', { tone: 'good' }); gain(S, i, CI.two); }],
  [4, (S, i) => { note(S, i, '船内のなぞとき', '絵の中の手がかりを追って、船じゅうを探検。みごと解決して、めずらしいカードをもらいました。', { tone: 'good' }); gain(S, i, pickR(S, [CI.three, CI.balloon, CI.hour, CI.free, CI.full, CI.ring])); }],
  [4, (S, i) => { note(S, i, '海賊ナイト', '海賊のかっこうでパーティー。デッキのすみに、あやしい箱が…', { tone: 'odd', art: 'ship' }); return ask(S, i, 'box'); }],
  [4, (S, i) => { note(S, i, '星空のデッキ', '夜のデッキにねころぶと、流れ星がひとつ。「願いを1つ、かなえよう」', { tone: 'good' }); return ask(S, i, 'wish'); }],
  [4, (S, i) => { const w = npc(S, i, BAND); note(S, i, `${WHO[w]}のデッキライブ`, '海の風にのって、歌声がひびきました。音楽の物件にも売り上げが入ります。', { who: w, tone: 'good', mv: 'sing' }); pay(S, i, amt(S, 8, 18) + round(count(S, i, 'm') * 400 * yf(S)), 'gift'); }],
  [4, (S, i) => { const w = npc(S, i, DREAMERS); note(S, i, `${WHO[w]}と記念写真`, '船の大階段で、はいチーズ。写真がとぶように売れました。', { who: w, tone: 'good', mv: 'wave' }); pay(S, i, amt(S, 8, 18) + round(count(S, i, 'd') * 300 * yf(S)), 'gift'); }],
  [3, (S, i) => { note(S, i, '操舵室を見学', '船長さんが、かじをにぎらせてくれました。「ぴったり切符」をもらいました。', { tone: 'good', art: 'ship' }); gain(S, i, CI.just); }],
  [4, (S, i, p) => { note(S, i, '船の上のビンゴ大会', 'ビンゴ！ 賞品は、次に買う物件1つが半額になる「はんこ」でした。', { tone: 'good' }); p.half = true; }],
  [3, (S, i) => { note(S, i, 'お部屋がグレードアップ', '海の見えるベランダつきの部屋に。乗船スタンプも、おまけで1つ押してもらえました。', { tone: 'good', art: 'ship' }); embark(S, i); }],
  [3, (S, i, p) => { if (p.stamps[ISLE]) return; note(S, i, 'ひみつの島に寄り道', '「島が見えたぞ！」船が、ひみつの島に立ちよりました。', { tone: 'odd', art: 'isle' }); hop(S, i, ISLE); stamp(S, i, ISLE); pay(S, i, amt(S, 6, 14), 'gift'); }],
  [3, (S, i, p) => { if (calm(p)) return; note(S, i, '船のおみやげ屋さん', '限定グッズに目がくらんで、つい買いすぎました。', { tone: 'bad' }); pay(S, i, -amt(S, 4, 10), 'red'); }],
  [2, (S, i, p) => { if (calm(p)) return; note(S, i, 'ぼうしが飛んだ！', 'デッキの強い風で、ぼうしが海へ。買い直しです。', { tone: 'bad' }); if (!guard(S, i)) pay(S, i, -amt(S, 2, 6), 'red'); }],
];
function mystery(S, i, n) {
  const p = S.seats[i]; S.out.push({ e: 'mystery', s: i });
  for (let k = 0; k < 6; k++) { const n0 = S.out.length, r = pickW(S, n.cruise ? CRUISE : n.dream ? DREAMLAND : TOWN)[1](S, i, p); if (r === true) return true; if (S.out.length > n0) return false; }
  return false;
}
// ---------- ミニゲーム ----------
function minigame(S, i) {
  if (ownly(S)) {                                    // 決まり35から：ひとり用5種と、対戦6種（対戦は、人が2人以上いて、人が止まった時だけ。コンピューターは入らない）
    const can = versus(S, i), k = pickW(S, PLAY.filter(q => !VS.includes(q[1]) || can.includes(q[1])))[1]; S.out.push({ e: 'game', s: i, k, who: VS.includes(k) ? people(S) : null });
    if (VS.includes(k)) startDuel(S, i, k, 0);
    else if (k === 'chest') ask(S, i, 'chest');
    else if (k === 'quiz') { quizNext(S, S.ask = { kind: 'quiz', s: i, n: 0, ok: 0, used: [], base: prize(S, 9000) }); S.phase = 'pick'; S.out.push({ e: 'ask', s: i, kind: 'quiz' }); }
    else { S.ask = { kind: k, s: i, base: prize(S, 8000) }; S.phase = 'game'; S.out.push({ e: 'ask', s: i, kind: k }); }
    return;
  }
  const k = pickR(S, ['chest', 'hl', 'stop']); S.out.push({ e: 'game', s: i, k });
  if (k === 'chest') ask(S, i, 'chest');
  else if (k === 'hl') ask(S, i, 'hl', { cur: ri(S, 2, 12), pot: round(1000 * yf(S)), n: 0 });
  else { S.ask = { kind: 'stop', s: i, base: prize(S, 8000) }; S.phase = 'game'; S.out.push({ e: 'ask', s: i, kind: 'stop' }); }
}
const PLAY = [[3, 'chest'], [3, 'stop'], [12, 'quiz'], [4, 'slot'], [4, 'memo'], [4, 'num'], [4, 'near'], [4, 'dup'], [4, 'bomb'], [6, 'fast'], [4, 'train']], VS = ['num', 'near', 'dup', 'bomb', 'fast', 'train'], TURN = ['num', 'bomb'];   // TURN＝かわりばんこの対戦
// 点で賞金が決まる遊び：[この点から, 賞金の割合]
const PAY = { stop: [[95, 1], [80, 0.5], [50, 0.2], [0, 0.05]], slot: [[100, 1.25], [60, 0.35], [0, 0.05]], memo: [[100, 1], [80, 0.7], [60, 0.4], [40, 0.2], [0, 0.05]] };
// 日本めぐりクイズ：駅と、その土地の名物・名所（200問。答えの駅の名前は、問題の文に入れない）
const QUIZ = `札幌:時計台と みそラーメン|旭川:しょうゆラーメンと 雪の動物園|小樽:運河と ガラスのお店|登別:湯けむりの「地獄谷」|帯広:甘からい豚丼|富良野:むらさき色のラベンダー畑|函館:星の形の「五稜郭」|青森:大きな灯ろうの「ねぶた祭」|盛岡:何ばいもおかわりする わんこそば|秋田:きりたんぽなべ|仙台:牛たんと ずんだもち|山形:さくらんぼと 芋煮会|会津若松:首がゆれる「赤べこ」|日光:「眠り猫」のほりもの|宇都宮:ぎょうざのお店がずらり|水戸:納豆と 梅の名園|草津:板で湯をかきまぜる「湯もみ」|前橋:みそだれの焼きまんじゅう|横浜:日本でいちばん大きな中華街|鎌倉:はとの形のサブレー|箱根:温泉でゆでた黒たまご|新潟:つるつるの へぎそば|佐渡:金山と たらい舟|長野:お寺の門前の おやき|甲府:かぼちゃ入りの ほうとう|静岡:黒はんぺんのおでんと お茶|名古屋:金のしゃちほこと みそかつ|岐阜:鳥が魚をとる「鵜飼い」|高山:さるぼぼ人形と 飛騨牛|白川郷:合掌づくりの家|富山:ますずしと ほたるいか|黒部:谷を走るトロッコ電車|金沢:兼六園と 金ぱく|輪島:海にむかって広がる「千枚田」|東尋坊:海にそそり立つ がけ|勝山:世界でも有名な 恐竜の博物館|鯖江:めがねづくり日本一の町|永平寺:お坊さんが修行する 禅のお寺|武生:オムライスにカツの「ボルガライス」|越前海岸:冬に咲く 水仙の花畑|敦賀:けずってつくる おぼろ昆布|三方五湖:7万年のしましま「年縞」|小浜:日本一の 塗りばしの町|彦根:野菜たっぷりの 近江ちゃんぽん|大津:湖の魚でつくる ふなずし|京都:八つ橋と 金閣寺|奈良:しかせんべいと 大きな大仏|伊勢:真珠の養殖と「おかげ横丁」|熊野:日本一の「那智の滝」|高野山:山の上のお寺に泊まる 宿坊|大阪:たこ焼きと 通天閣|神戸:港町の「異人館」|淡路島:あまい玉ねぎ|姫路:「しらさぎ」とよばれる白いお城|天橋立:松の道をながめる「またのぞき」|鳥取:らくだにも乗れる 大きな砂丘|松江:宍道湖の夕日と しじみ汁|出雲:縁むすびの大きな神社|岡山:桃太郎の きびだんご|倉敷:白壁の町と デニム|広島:もみじまんじゅうと 宮島|山口:秋吉台の 大きな鍾乳洞|下関:瓦そばと ふぐ料理|高松:こしの強い 讃岐うどん|琴平:785段の石段をのぼる神社|徳島:「おどらにゃ損」の 夏のおどり|高知:かつおのたたきと よさこい祭り|四万十:らんかんのない「沈下橋」|松山:坊っちゃんの「道後温泉」|今治:ふわふわタオルの工場|北九州:レトロな門司港|福岡:明太子と 屋台のラーメン|佐賀:シシリアンライスと 有田焼|佐世保:大きなハンバーガー|長崎:カステラと ちゃんぽん|熊本:さつまいもの「いきなり団子」|阿蘇:世界でも大きなカルデラ|由布院:のんびり走る 辻馬車|大分:とり天と 別府の「地獄めぐり」|高千穂:神楽と 深い峡谷|宮崎:チキン南蛮と マンゴー|鹿児島:けむりをはく「桜島」|指宿:砂にうまる「砂むし温泉」|屋久島:樹齢数千年の「縄文杉」|名護:「美ら海」の大きな水族館|那覇:赤いお城「首里城」|
稚内:日本のいちばん北「宗谷岬」|網走:流氷をわる船と 監獄の博物館|知床:ヒグマがくらす 世界遺産の半島|根室:花咲がにと「納沙布岬」|釧路:日本一広い湿原と タンチョウ|弘前:りんごと お城の桜まつり|八戸:せんべい汁と うみねこの島|平泉:金色のお堂「中尊寺」|酒田:お米の倉庫と 古いけやき並木|郡山:甘いパン「クリームボックス」|いわき:フラダンスの温泉リゾート|さいたま:盆栽の村と 鉄道の博物館|
成田:大きな国際空港と うなぎの参道|東京:もんじゃ焼きと 333メートルの塔|舞浜:夢と魔法の 大きな遊園地|千葉:落花生と 幕張の大きな展示場|上越:日本のスキーが はじまった町|軽井沢:夏もすずしい 高原の別荘地|松本:北アルプスと 国宝の黒いお城|諏訪:柱にのって坂をくだる「御柱祭」|河口湖:さかさ富士がうつる みずうみ|伊豆:わさび田と「浄蓮の滝」|浜松:うなぎと ピアノづくりの町|豊橋:ちくわと 手筒花火|
七尾:和倉温泉と「花嫁のれん」|加賀温泉:山代・山中・片山津の 湯の町|あわら温泉:芦湯がある「関西の奥座敷」|丸岡:日本一短い手紙「一筆啓上」|福井:冬に食べる 水ようかん|大野:里いもと 雲海にうかぶお城|池田:森の上をすべる 長いジップライン|高浜:「若狭富士」と 白い砂の海水浴場|鈴鹿:F1も走る 自動車レース場|白浜:まっ白な砂の海と がけの「三段壁」|和歌山:ねこの駅長で 有名になった電車|城崎温泉:浴衣とげたで 七つの外湯めぐり|
尾道:坂とお寺と ねこの細道|津和野:お菓子「源氏巻」と こいの泳ぐ水路|萩:夏みかんと「松下村塾」|室戸:海洋深層水と 岬の灯台|宇和島:じゃこ天と 牛の「闘牛」|天草:野生のいるかと 天主堂|宮古島:海をわたる 長い「伊良部大橋」|石垣島:黒真珠と「川平湾」|札幌:冬の「雪まつり」と 大通公園|小樽:「にしん御殿」と おすし屋通り|帯広:馬がそりをひく「ばんえい競馬」|富良野:おなかに顔をかく「へそ祭り」|
青森:縄文のむら「三内丸山遺跡」|盛岡:「じゃじゃ麺」と 冷めん|秋田:さおに ちょうちんの「竿燈まつり」|仙台:伊達政宗と 七夕まつり|山形:長い石段をのぼる「山寺」|会津若松:白虎隊と「鶴ヶ城」|日光:中禅寺湖と「華厳の滝」|宇都宮:地下に広がる 石切り場のあと|水戸:黄門さまと「偕楽園」|東京:大きなちょうちんの「雷門」|横浜:港の大観覧車と 赤レンガ倉庫|鎌倉:「江ノ電」と 屋根のない大仏|
箱根:お正月の大学駅伝の 山のぼり|新潟:コシヒカリと 笹だんご|佐渡:空をとぶ「トキ」の里|長野:1998年の 冬のオリンピック|甲府:武田信玄と ぶどう|静岡:プラモデルと「登呂遺跡」|名古屋:ひつまぶしと きしめん|岐阜:織田信長と 金華山のお城|高山:からくり人形の屋台が出る お祭り|富山:くすり売りと「おわら風の盆」|黒部:高さが日本一の 大きなダム|金沢:近江町市場と「21世紀美術館」|
東尋坊:三国の 水中花火|勝山:「左義長まつり」と スキー場|鯖江:レッサーパンダがいる 西山公園|武生:紫式部が くらした町|越前海岸:黄色いタグの 冬のかに|敦賀:「気比の松原」と 赤レンガ倉庫|三方五湖:梅の里と レインボーライン|小浜:さばを都へ運んだ道の 出発点|彦根:井伊家の 国宝のお城|大津:びわ湖をめぐる 外輪船|奈良:柿の葉ずしと「東大寺」|伊勢:「内宮」と「外宮」|
大阪:豊臣秀吉のお城と 道頓堀|神戸:六甲山と 中華街「南京町」|淡路島:国生みの神話と 線香づくり|鳥取:「二十世紀梨」と らっきょう|松江:お堀めぐりの船と 小泉八雲|出雲:三段がさねの「割子そば」|岡山:大名の庭「後楽園」と 白桃|倉敷:「大原美術館」と 川舟|山口:「瑠璃光寺」の 五重の塔|下関:武蔵と小次郎の「巌流島」|高松:大名の庭「栗林公園」|徳島:すだちと 藍ぞめ|
高知:坂本龍馬と「桂浜」|四万十:「最後の清流」と 天然うなぎ|松山:俳句の正岡子規と みかん|今治:焼豚玉子飯と「来島海峡」|北九州:小倉のお城と 焼きカレー|福岡:「博多祇園山笠」と もつなべ|佐賀:熱気球の大会と「吉野ヶ里遺跡」|佐世保:「九十九島」と オランダ風の町|長崎:「出島」と「グラバー園」|阿蘇:あか牛丼と「草千里」|由布院:朝ぎりの「金鱗湖」|大分:関あじ・関さばと しいたけ|
宮崎:「鬼の洗たく板」と 青島|鹿児島:西郷さんと 黒豚|指宿:そらまめと「開聞岳」|屋久島:「月に35日」雨がふる島|名護:パイナップルと 早咲きの桜|那覇:「国際通り」と シーサー`.split('|').map(x => { x = x.trim(); const k = x.indexOf(':'); return { st: M.byName[x.slice(0, k)], text: x.slice(k + 1) }; });
function quizNext(S, a) {                            // 次の問題。まちがいの駅は、ほかの地域から2つ。同じ旅の中では、全部出しきるまで同じ問題を出さない
  if (S.asked.length >= QUIZ.length) S.asked = a.used.slice(); let q; do q = ri(S, 0, QUIZ.length - 1); while (S.asked.includes(q)); S.asked.push(q); a.used.push(q); a.q = q; const st = QUIZ[q].st, l = [st];
  while (l.length < 3) { const x = pickR(S, QUIZ).st; if (l.every(y => nodes[y].area !== nodes[x].area)) l.push(x); }
  for (let k = 2; k > 0; k--) { const j = ri(S, 0, k); [l[k], l[j]] = [l[j], l[k]]; } a.opts = l;
}
// ---------- 対戦ミニゲーム（人だけ。コンピューターと、おまかせ中の人は入らない） ----------（決まり35から）
//   num ＝かわりばんこの数字当て（1〜30。はずすと、はんいが せまくなる。当てた人の勝ち）
//   near＝りんごなんこ（ちらっと見えた りんごの数に、いちばん近い人の勝ち）   dup＝かぶっちゃダメ（1〜12。ほかの人とかぶらない、いちばん大きい数の勝ち）
//   bomb＝影っこりんごを引くな（人数×3この りんごを1つずつ取る。1こだけ まざった影っこを引いた人の負けで、ほかの人が賞金を分ける）
//   fast＝早押しご当地クイズ（同じ問題に、いちばん早く正しく答えた人の勝ち。だれも当たらなければ次の問題へ・3問まで）   答えの数＝かかった時間（1/100秒）×4＋えらんだ番号（3＝時間切れ）
//   train＝ぴったり停車 対決（停止線に いちばん近い人の勝ち）   答えの数＝1000＋線からのずれ（10cmきざみ。大きいほど行きすぎ）
// num・bomb は1人ずつ、ほかは みんな同時。途中で おまかせになった人の分は、ほかの人が全員えらんだあとに コンピューターがえらぶ（どの端末でも同じ順になるように）
// 賞金は銀行から出る（負けた人のお金はへらない）。マスに止まった本人が勝つと1.5倍。fin＝最後の年の3月の「最後の大勝負」
const people = S => [0, 1, 2, 3].filter(i => !S.seats[i].cpu && !S.seats[i].away);
// いまできる対戦の種類（i＝止まった人）。かぶっちゃダメは、2人だと「12」をえらび合うだけになるので3人から
const versus = (S, i, fin) => { const l = people(S); return l.length < 2 || !l.includes(i) ? [] : VS.filter(k => (k !== 'dup' || l.length > 2) && !(fin && k === 'bomb')); };   // 影っこりんごは「1人だけ負け」なので、最後の大勝負には出さない
function startDuel(S, i, kind, fin) {
  const a = S.ask = { kind, s: i, fin, n: 0, who: people(S), picks: [null, null, null, null] }; S.phase = 'duel';
  if (kind === 'num') Object.assign(a, { lo: 1, hi: 30, x: ri(S, 1, 30), at: i }); else if (kind === 'near') Object.assign(a, { x: ri(S, 15, 48), look: ri(S, 1, 99999) });
  else if (kind === 'bomb') { const m = a.who.length * 3; Object.assign(a, { m, x: ri(S, 1, m), open: [], at: i }); } else if (kind === 'fast') { a.used = []; quizNext(S, a); } else if (kind === 'train') a.look = ri(S, 1, 99999);
  S.out.push({ e: 'ask', s: i, kind });
}
const duelOpen = (S, i) => S.phase === 'duel' && (TURN.includes(S.ask.kind) ? S.ask.at === i : S.ask.who.includes(i) && S.ask.picks[i] == null);   // この人が、いま えらぶ番か
const DUP = 12, RANGE = { near: [1, 99], dup: [1, DUP], fast: [40, 8003], train: [0, 2000] };
function duel(S, i, x) {
  const a = S.ask; if (!Number.isInteger(x) || !duelOpen(S, i)) return false;
  if (a.kind === 'num') {
    if (x < a.lo || x > a.hi) return false; S.q++; a.picks[i] = x; a.n++;
    if (x === a.x) { duelEnd(S, [i]); return true; }
    if (x < a.x) a.lo = x + 1; else a.hi = x - 1; a.at = a.who[(a.who.indexOf(i) + 1) % a.who.length]; S.out.push({ e: 'guess', s: i, x, up: x < a.x, lo: a.lo, hi: a.hi, next: a.at }); return true;
  }
  if (a.kind === 'bomb') {
    if (x < 1 || x > a.m || a.open.includes(x)) return false; S.q++; a.picks[i] = x; a.n++; a.open.push(x);
    if (x === a.x) { duelEnd(S, a.who.filter(k => k !== i)); return true; }
    a.at = a.who[(a.who.indexOf(i) + 1) % a.who.length]; S.out.push({ e: 'pull', s: i, x, left: a.m - a.open.length, next: a.at }); return true;
  }
  if (x < RANGE[a.kind][0] || x > RANGE[a.kind][1]) return false; a.picks[i] = x; if (a.who.some(k => a.picks[k] == null)) return true;
  S.q++; a.n++;
  if (a.kind === 'near') { const d = a.picks.map(v => Math.abs(v - a.x)), m = Math.min(...a.who.map(k => d[k])); duelEnd(S, a.who.filter(k => d[k] === m)); return true; }
  if (a.kind === 'train') { const d = a.picks.map(v => Math.abs(v - 1000)), m = Math.min(...a.who.map(k => d[k])); duelEnd(S, a.who.filter(k => d[k] === m)); return true; }
  if (a.kind === 'fast') {
    a.x = a.opts.indexOf(QUIZ[a.q].st); const l = a.who.filter(k => a.picks[k] % 4 === a.x), m = Math.min(...l.map(k => a.picks[k]));
    if (!l.length && a.n < 3) { S.out.push({ e: 'draw', k: 'fast', x: a.x, st: QUIZ[a.q].st, picks: a.picks, who: a.who }); a.picks = [null, null, null, null]; quizNext(S, a); return true; }
    duelEnd(S, l.filter(k => a.picks[k] === m)); return true;
  }
  const one = a.who.filter(k => a.picks.filter(v => v === a.picks[k]).length === 1).sort((m, n) => a.picks[n] - a.picks[m]);
  if (!one.length && a.n < 3) { S.out.push({ e: 'draw', picks: a.picks, who: a.who }); a.picks = [null, null, null, null]; return true; }   // みんな かぶった：もう1回（3回まで）
  duelEnd(S, one.slice(0, 1)); return true;
}
function duelEnd(S, win) {
  const a = S.ask, as = [0, 1, 2, 3].map(i => assets(S, i)), rk = rank(S), top = Math.max(...as), hit = (a.kind === 'near' && a.picks[win[0]] === a.x) || (a.kind === 'train' && Math.abs(a.picks[win[0]] - 1000) <= 5);   // ぴったり賞（停車は 50cmまで）
  const v = win.map(i => a.fin ? Math.max(prize(S, 8000), round((top - as[i]) * [0, 0.5, 0.6, 0.7][rk.indexOf(i)])) : round(8000 * payUp(S) * (i === a.s ? 1.5 : 1) * (hit ? 1.5 : 1) / win.length));
  S.out.push({ e: 'duel', who: a.who, k: a.kind, fin: a.fin, picks: a.picks.slice(), x: a.x, st: a.kind === 'fast' ? QUIZ[a.q].st : -1, win, v, hit, by: a.s }); win.forEach((i, k) => { S.seats[i].stat.game++; pay(S, i, v[k], 'gift'); });
  if (!a.fin) { endTurn(S); return; }
  S.ask = null; S.phase = 'turn'; const p = S.seats[S.turn]; if (p.rest) { p.rest--; S.out.push({ e: 'rest', s: S.turn }); advance(S); }
}
function answer(S, x) {                              // えらぶ場面の答え
  const a = S.ask, i = S.turn, p = S.seats[i]; if (!a || !Number.isInteger(x) || x < 0) return false;
  if (a.kind === 'box') {
    if (x > 1) return false; S.q++;
    if (x === 1) note(S, i, 'そっとしておいた', '箱は、そのままにして先へ進みました。', { tone: 'odd' });
    else { const r = rand(S); if (r < 0.5) { note(S, i, '箱の中は…金貨！', 'ぎっしりつまっていました。', { tone: 'good' }); pay(S, i, amt(S, 20, 50), 'gift'); } else if (r < 0.8) { note(S, i, '箱の中は…カード！', 'めずらしいカードが入っていました。', { tone: 'good' }); gain(S, i, pickR(S, [CI.three, CI.balloon, CI.hour, CI.free, CI.full, CI.ring])); } else { note(S, i, '箱の中は…影っこ！', 'びっくりして、お財布を落としました。', { tone: 'bad', art: 'king' }); if (!guard(S, i)) pay(S, i, -amt(S, 5, 12), 'red'); } }
    endTurn(S); return true;
  }
  if (a.kind === 'wish') {
    if (x > 2) return false; S.q++;
    if (x === 0) { note(S, i, '願いがかなった！', 'お金が、どっさり出てきました。', { tone: 'good' }); pay(S, i, amt(S, 40, 80), 'gift'); }
    else if (x === 1) { note(S, i, '願いがかなった！', 'カードが2枚、ひらひらと。', { tone: 'good' }); gain(S, i, drawCard(S)); gain(S, i, drawCard(S)); }
    else if (lvUp(S, i) < 0) { note(S, i, '願いは、またこんど', '大きくするお店がなかったので、おこづかいをくれました。', { tone: 'odd' }); pay(S, i, amt(S, 20, 40), 'gift'); }
    endTurn(S); return true;
  }
  if (a.kind === 'chest') {
    if (x > 2) return false; S.q++; const all = ['gold', 'card', 'imp']; for (let k = 2; k > 0; k--) { const j = ri(S, 0, k); [all[k], all[j]] = [all[j], all[k]]; }
    S.out.push({ e: 'chest', s: i, pick: x, all });
    if (all[x] === 'gold') { p.stat.game++; pay(S, i, amtUp(S, 40, 80), 'gift'); } else if (all[x] === 'card') { p.stat.game++; gain(S, i, drawCard(S)); pay(S, i, amtUp(S, 5, 10), 'gift'); } else if (!guard(S, i)) pay(S, i, -amtUp(S, 6, 12), 'red');
    endTurn(S); return true;
  }
  if (a.kind === 'hl') {
    if (x > 2 || (x === 2 && !a.n)) return false; S.q++;
    if (x === 2) { S.out.push({ e: 'hl', s: i, stop: true, pot: a.pot }); p.stat.game++; pay(S, i, a.pot, 'gift'); endTurn(S); return true; }
    let next = ri(S, 1, 13); if (next === a.cur) next = a.cur < 13 ? a.cur + 1 : 1;
    const win = (x === 0) === (next > a.cur);
    if (!win) { S.out.push({ e: 'hl', s: i, cur: a.cur, next, win, pot: 0 }); endTurn(S); return true; }
    a.pot *= 2; a.n++; a.cur = next; S.out.push({ e: 'hl', s: i, cur: a.cur, next, win, pot: a.pot, n: a.n });
    if (a.n >= 5) { p.stat.game++; pay(S, i, a.pot, 'gift'); endTurn(S); }
    return true;
  }
  if (a.kind === 'quiz') {
    if (x > 2) return false; S.q++; const st = QUIZ[a.q].st, ok = a.opts[x] === st; a.n++; if (ok) a.ok++;
    S.out.push({ e: 'quiz', s: i, ok, st, pick: a.opts[x], text: QUIZ[a.q].text, n: a.n });
    if (a.n < 3) { quizNext(S, a); return true; }
    const v = round(a.base * [0.05, 0.25, 0.55, 1][a.ok]); if (a.ok >= 2) p.stat.game++; S.out.push({ e: 'quizEnd', s: i, ok: a.ok, v }); pay(S, i, v, 'gift'); endTurn(S); return true;
  }
  if (a.kind === 'take') {
    const id = a.ids[x]; if (id == null) return false; S.q++; const o = S.owner[id], v = value(S, id);
    S.ask = null; S.phase = 'turn';
    if (o < 0 || o === i || p.money < v) return true;
    S.owner[id] = i; S.out.push({ e: 'takeover', s: i, from: o, id, v }); pay(S, i, -v, 'give'); pay(S, o, v, 'hat'); return true;
  }
  return false;
}

// ---------- 影の大王と、青りんごの精 ----------
// 巨大化（決まりの版が33からの旅）：ついて4回目の番から、2回に1回の割合で大王が巨大化する。巨大化の間は、ついている人の番の終わりごとに「大あばれ」を GIANT_N 回。
//   毎回ちがうあばれ方をする（gdone＝もうやった物）。人にうつっても、だれかが目的地に着いても（いちばん遠い人へ、巨大なまま）続き、大王を追いはらうか、暴れつかれると おわる。その前の版で始めた旅は、お金を1回とられるだけのまま
const GIANTX = 33, GIANT_N = 3, giants = S => S.cfg.v >= GIANTX;
// 決まりの版が35からの旅：大あばれも、ふだんのいたずらも、大王がついている人だけに起きる（笠井さんの希望）。ほかの人のお金・場所・物件・カードには、いっさいさわらない。
//   なくした物＝回転木馬（4人の場所の入れかえ）・まきぞえ・みんなが踏む影マス・ほかの3人へのばらまき。かわりに、本人の目がまわる「コーヒーカップ」を足した
const OWNX = 35, ownly = S => S.cfg.v >= OWNX;
const halfOf = (S, i) => (S.seats[i].char === 6 ? 0.5 : 1) * (bigHas(S, i, 'lab') ? 0.5 : 1);   // 大王のいたずらの出費：ケアロボットの特技と、ごきげん研究所の持ち主は半分
function rampage(S) {
  const i = S.turn, p = S.seats[i], half = halfOf(S, i), y = hurtUp(S), own = ownly(S), mine = props.filter(x => S.owner[x.id] === i), d = dist(S, S.dest); S.giant--; S.tanAge = 0;
  const ev = (k, o) => S.out.push(Object.assign({ e: 'giant', s: i, k, left: S.giant }, o)), some = (l, n) => { const a = l.slice(), o = []; while (o.length < n && a.length) o.push(a.splice(ri(S, 0, a.length - 1), 1)[0]); return o; };
  const ACT = {
    drum: [3, () => true, () => { const hits = Array.from({ length: ri(S, 5, 8) }, () => round(ri(S, 4, 11) * 100 * y * half)), v = hits.reduce((a, b) => a + b, 0); ev('drum', { hits, v }); pay(S, i, -v, 'prank'); }],                       // 大太鼓：たたくたびに、お金がとんでいく
    parade: [3, () => p.money >= 3000 * y, () => { const v = Math.floor(Math.min(round(p.money * 0.35 * half), round(120000 * y)) / 30) * 30; ev('parade', own ? { v, town: 1 } : { v, each: v / 3 }); pay(S, i, -v, 'prank'); if (!own) for (let k = 0; k < 4; k++) if (k !== i) pay(S, k, v / 3, 'gift'); }],   // 夜の行列：持ち金の35%を、ほかの3人にばらまく
    swallow: [3, () => mine.length >= 3, () => { const l = some(mine, Math.min(12, Math.max(2, Math.ceil(mine.length * 0.08)))), v = l.reduce((a, x) => a + value(S, x.id), 0); for (const x of l) { S.owner[x.id] = -1; S.lv[x.id] = 0; } ev('swallow', { ids: l.map(x => x.id), v }); }],   // まるのみ：物件がいくつか、だれの物でもなくなる
    cards: [2, () => p.cards.length >= 2, () => { const l = []; for (let n = Math.ceil(p.cards.length * 0.6); n > 0; n--) l.push(p.cards.splice(ri(S, 0, p.cards.length - 1), 1)[0]); ev('cards', { cards: l }); }],
    cup: [2, () => own && !p.slow, () => { const v = round(ri(S, 6, 12) * 100 * y * half); p.slow = true; ev('cup', { v }); pay(S, i, -v, 'prank'); }],   // ぐるぐるカップ：目がまわって、次の番は さいころが1か2
    wheel: [2, () => !own && new Set(S.seats.map(q => q.at)).size > 1, () => { const at = S.seats.map(q => q.at), n = ri(S, 1, 3); S.seats.forEach((q, k) => { q.at = at[(k + n) % 4]; }); ev('wheel', { from: at, to: S.seats.map(q => q.at) }); }],   // 回転木馬：4人のいる場所が、ぐるっと入れかわる
    steps: [2, () => true, () => { if (own) { const v = round(ri(S, 12, 24) * 100 * y * half); ev('steps', { v }); pay(S, i, -v, 'prank'); return; } const dd = dist(S, p.at), l = some(nodes.filter(n => 'brcqg'.includes(n.type) && dd[n.id] >= 1 && dd[n.id] <= 8 && !S.traps[n.id]), 10); for (const n of l) S.traps[n.id] = 3; const v = round(ri(S, 8, 16) * 100 * y * half); ev('steps', { ids: l.map(n => n.id), v }); pay(S, i, -v, 'prank'); }],   // 足ぶみ：まわりが影マスだらけ
    leap: [2, () => d[p.at] < 40, () => { const l = stations.filter(s => s.id !== p.at).sort((a, b) => d[b.id] - d[a.id] || a.id - b.id).slice(0, 14), to = pickR(S, l).id; ev('leap', { to }); hop(S, i, to); }],   // 大ジャンプ：目的地からいちばん遠いあたりへ
    quake: [2, () => mine.filter(x => frail(S, x.id)).length >= 2, () => { const u = mine.filter(x => frail(S, x.id)), l = some(u, Math.max(2, Math.ceil(u.length * 0.3))); for (const x of l) S.lv[x.id]--; ev('quake', { ids: l.map(x => x.id) }); }],   // 地ひびき：増築が1だんずつ下がる
  };
  if (nodes[p.at].dream && rand(S) < 0.4) ev('magic');   // 夢の国では、魔法の光にじゃまされる（回数は へる）
  else if (!guard(S, i)) {
    p.stat.prank++; const l = Object.keys(ACT).filter(k => !S.gdone.includes(k) && ACT[k][1]()), sum = l.reduce((a, k) => a + ACT[k][0], 0); let r = ri(S, 1, sum), k = l[0]; for (const x of l) { r -= ACT[x][0]; if (r <= 0) { k = x; break; } }
    const at = p.at; S.gdone.push(k); ACT[k][2]();
    const near = dist(S, at), ch = []; if (!own && k !== 'wheel') for (let q = 0; q < 4; q++) if (q !== i && near[S.seats[q].at] <= 2) ch.push([q, -round(600 * y * (S.seats[q].char === 6 ? 0.5 : 1))]);   // 2マス以内にいる人は、まきぞえ
    if (ch.length) { S.out.push({ e: 'giantNear', s: i, ch }); for (const [q, v] of ch) pay(S, q, v, 'prank'); }
  } else S.out.push({ e: 'giantStop', s: i, left: S.giant });
  if (!S.giant) S.out.push({ e: 'giantOff', s: i, k: 'tired' });
}
// ちび大王（決まりの版が34からの旅）：「ようすが へんだ」のあと、大王は 巨大化するか、ぽんっと小さくなるか。どちらになるかは、その時までわからない。
//   変身するのは 10回に9回、そのうち 4割が ちび大王（巨大化の回数は 前とほぼ同じまま、ちび大王が ふえる）。ちびの間は、番の終わりごとに 小さなちょっかいを MINI_N 回だけ。お守りは使わない
const MINIX = 34, MINI_N = 3, minis = S => S.cfg.v >= MINIX;
function chibi(S) {
  const i = S.turn, p = S.seats[i], half = halfOf(S, i), y = hurtUp(S), d = dist(S, S.dest); S.mini--; S.tanAge = 0;
  const ev = (k, o) => S.out.push(Object.assign({ e: 'mini', s: i, k, left: S.mini }, o)), cost = (a, b) => round(ri(S, a, b) * 10 * y * half);
  const step2 = () => { const here = nodes[p.at], dd = dist(S, p.at); return here.cruise || here.type === 'a' ? [] : nodes.filter(n => n.type !== 'a' && !n.cruise && !n.dream === !here.dream && dd[n.id] === 2 && d[n.id] === d[p.at] - 2 && n.id !== S.dest && !S.traps[n.id]); };
  const ACT = {
    candy: [4, () => true, () => { const v = cost(6, 20); ev('candy', { v }); pay(S, i, -v, 'prank'); }],                // おやつを ねだる
    cry: [2, () => true, () => { const v = cost(15, 35); ev('cry', { v }); pay(S, i, -v, 'prank'); }],                   // 泣きだして、あやす
    coin: [3, () => true, () => { const v = round(ri(S, 10, 30) * 10 * y); ev('coin', { v }); pay(S, i, v, 'gift'); }],   // 小銭をひろってくる
    nap: [2, () => true, () => ev('nap')],                                                                              // おひるね（何も起きない）
    card: [2, () => p.cards.length < handMax(p), () => { ev('card'); gain(S, i, drawCard(S)); }],                       // ひろったカードをくれる
    walk: [2, () => step2().length > 0, () => { const to = pickR(S, step2()).id; ev('walk', { to }); hop(S, i, to); }],   // 手をひっぱって、目的地のほうへ2マス
  };
  const l = Object.keys(ACT).filter(k => !S.gdone.includes(k) && ACT[k][1]()), sum = l.reduce((a, k) => a + ACT[k][0], 0); let r = ri(S, 1, sum), k = l[0]; for (const x of l) { r -= ACT[x][0]; if (r <= 0) { k = x; break; } }
  S.gdone.push(k); ACT[k][2](); if (!S.mini) S.out.push({ e: 'miniOff', s: i, k: 'tired' });
}
function prank(S) {                                  // ついている人の番の終わりに、いたずら
  const i = S.turn, p = S.seats[i]; if (S.tanuki !== i) return; if (S.giant) { rampage(S); return; } if (S.mini) { chibi(S); return; }
  S.tanAge++; const ev = (k, o) => S.out.push(Object.assign({ e: 'prank', s: i, k }, o)), half = halfOf(S, i);
  if (nodes[p.at].dream && rand(S) < 0.5) { ev('magic'); return; }   // 夢の国では、魔法の光にじゃまされる
  const big = S.tanAge >= 4 && rand(S) < (minis(S) ? 0.9 : 0.5), r = rand(S);
  if (r < 0.1 && !big) { const v = round(ri(S, 3, 10) * 100 * hurtUp(S)); ev('gift', { v }); pay(S, i, v, 'gift'); return; }
  if (big && minis(S) && rand(S) < 0.4) { S.mini = MINI_N; S.gdone = []; S.tanAge = 0; S.out.push({ e: 'miniOn', s: i, n: MINI_N }); return; }   // 巨大化……と思ったら、ぽんっと ちいさくなる
  if (big && giants(S)) { S.giant = GIANT_N; S.gdone = []; S.tanAge = 0; S.out.push({ e: 'giantOn', s: i, n: GIANT_N }); return; }   // 巨大化。大あばれは、次の番から
  if (guard(S, i)) return;
  p.stat.prank++;
  const mine = props.filter(x => S.owner[x.id] === i), d = dist(S, S.dest);
  if (big) { const v = round(ri(S, 20, 45) * 100 * hurtUp(S) * half); ev('big', { v }); pay(S, i, -v, 'prank'); S.tanAge = 0; return; }
  if (r < 0.24 && p.cards.length) { const k = ri(S, 0, p.cards.length - 1), card = p.cards.splice(k, 1)[0]; ev('card', { card }); return; }
  if (r < 0.36 && mine.length) { const x = pickR(S, mine), v = Math.floor(value(S, x.id) / 2); S.owner[x.id] = -1; S.lv[x.id] = 0; ev('sell', { id: x.id, v }); pay(S, i, v, 'sell'); return; }
  if (r < 0.46) { const l = stations.filter(s => d[s.id] >= 12 && s.id !== p.at); if (l.length) { const to = pickR(S, l).id; ev('blow', { to }); hop(S, i, to); return; } }
  if (r < 0.54 && ownly(S)) { if (!p.slow) { p.slow = true; ev('lace'); return; } }   // 決まり35から：影マス（だれでも踏む）のかわりに、くつひもを むすばれて、次の番は さいころが1か2
  else if (r < 0.54) { const l = nodes.filter(n => n.type !== 's' && n.type !== 'a' && n.type !== 'v' && d[n.id] >= 1 && d[n.id] <= 6 && !S.traps[n.id]), ids = []; for (let k = 0; k < 3 && l.length; k++) { const j = ri(S, 0, l.length - 1); ids.push(l.splice(j, 1)[0].id); } if (ids.length) { for (const id of ids) S.traps[id] = 3; ev('trap', { ids }); return; } }
  if (r < 0.62 && p.money > 0) { const v = Math.max(10, Math.min(round(p.money * 0.1 * half), round(30000 * hurtUp(S)))); ev('tax', { v }); pay(S, i, -v, 'prank'); return; }
  if (r < 0.68) { const l = mine.filter(x => frail(S, x.id)); if (l.length) { const x = pickR(S, l); S.lv[x.id]--; ev('lv', { id: x.id }); return; } }
  if (r < 0.74) { const v = round(300 * hurtUp(S)), mineV = round(1500 * hurtUp(S) * half); ev('feast', ownly(S) ? { v: mineV, own: 1 } : { v: mineV }); if (ownly(S)) { pay(S, i, -mineV, 'prank'); return; } for (let k = 0; k < 4; k++) pay(S, k, k === i ? -mineV : -v, k === i ? 'prank' : 'give'); return; }
  const v = round(ri(S, 3, 12) * 100 * hurtUp(S) * half); ev('waste', { v, thing: ri(S, 0, 11) }); pay(S, i, -v, 'prank');
}
function fairyGift(S) {                              // ついている人の番の終わりに、おくりもの
  const i = S.turn, p = S.seats[i]; if (S.fairy !== i) return;
  S.fairyLeft--; const r = rand(S), ev = (k, o) => S.out.push(Object.assign({ e: 'fairyGift', s: i, k }, o));
  if (r < 0.5) { const v = amt(S, 6, 16); ev('money', { v }); pay(S, i, v, 'gift'); }
  else if (r < 0.75) { ev('card'); gain(S, i, drawCard(S)); }
  else if (r < 0.9) { ev('half'); p.half = true; }
  else { ev('lv'); if (lvUp(S, i) < 0) pay(S, i, amt(S, 8, 16), 'gift'); }
  if (S.fairyLeft <= 0) { S.fairy = -1; S.out.push({ e: 'fairyBye', s: i }); }
}
function endTurn(S) {
  const i = S.turn, p = S.seats[i];
  prank(S); if (giants(S) && S.tanuki === i && !S.giant && !S.mini && S.tanAge === 3) S.out.push({ e: 'omen', s: i }); fairyGift(S); if (p.shield > 0) p.shield--;
  p.used = false; S.opts = null; S.dice = null; S.fly = null; S.ask = null; S.phase = 'turn'; if (S.bus) S.bus = 0;
  if (p.again) { p.again = false; S.out.push({ e: 'again', s: i }); return; }
  advance(S);
}
function advance(S) {                                // 次の人へ。4人まわったら月が進む。お休みの人は飛ばす
  for (;;) {
    if (S.turn < 3) S.turn++;
    else {
      S.turn = 0; S.hist.push([0, 1, 2, 3].map(i => assets(S, i)));
      if (S.mi >= 11) { closing(S); return; }
      S.mi++; S.out.push({ e: 'month', m: month(S), year: S.year }); monthStart(S); if (S.phase === 'duel') return;
    }
    const p = S.seats[S.turn]; if (!p.rest) return; p.rest--; S.out.push({ e: 'rest', s: S.turn });
  }
}
// ---------- 決算 ----------
function closing(S) {
  const eco = S.eco > 0 ? 1.2 : S.eco < 0 ? 0.8 : 1, y = yf(S);
  const rows = [0, 1, 2, 3].map(i => ({ s: i, inc: Math.floor(income(S, i) * eco * (S.seats[i].boost ? 1.5 : 1)), boost: S.seats[i].boost, aw: [] }));
  const top = (f, min) => { const v = [0, 1, 2, 3].map(f), mx = Math.max(...v); return mx >= min ? [0, 1, 2, 3].filter(i => v[i] === mx) : []; };
  const AW = [['ふくい名人', i => FUKUI.every(st => stations[st].props.some(q => S.owner[q] === i)) ? 1 : 0, 1, 20000], ['グルメ王', i => count(S, i, 'f'), 5, 3000], ['音楽プロデューサー', i => count(S, i, 'm'), 3, 4000], ['夢の国の王さま', i => count(S, i, 'd'), 3, 4000], ['ホテル王', i => count(S, i, 't'), 5, 3000],
    ['独占王', i => stations.reduce((a, s) => a + (mono(S, s.id) === i ? 1 : 0), 0), 2, 5000], ['旅の達人', i => S.seats[i].nst, 8, 3000], ['クルーズの達人', i => S.seats[i].sail, 3, 3000], ['到着王', i => S.seats[i].stat.yd, 2, 3000]];
  for (const [name, f, min, v] of AW) for (const i of top(f, min)) rows[i].aw.push([name, round(v * y)]);
  for (const r of rows) { const v = bigDiv(S, r.s); if (v) r.aw.push(['大事業の配当', v]); }
  for (const r of rows) { const p = S.seats[r.s]; r.sum = r.inc + r.aw.reduce((a, x) => a + x[1], 0); p.money += r.sum; p.ok = false; p.boost = false; p.stat.yd = 0; }
  for (const r of rows) r.total = assets(S, r.s);
  S.log.push({ year: S.year, rows, eco: S.eco }); S.phase = 'settle'; S.out.push({ e: 'settle', year: S.year });
}
function afterSettle(S) {
  if (S.year >= S.cfg.years) { S.phase = 'over'; S.out.push({ e: 'over' }); return; }
  S.year++; S.mi = 0; S.phase = 'turn'; S.turn = 0; const up0 = prizeUp(Object.assign({}, S, { year: S.year - 1 })); if (S.cfg.v >= PRIZEX) setInfl(S); S.bonus = bonusOf(S, dist(S, S.seats[0].at)[S.dest]); S.out.push(S.cfg.v >= PRIZEX ? { e: 'month', m: 4, year: S.year, up: Math.round(S.infl / up0 * 10) / 10, v: S.bonus } : { e: 'month', m: 4, year: S.year }); if (comeback(S) && S.year === S.cfg.years) lastYear(S); yearGift(S); bigStart(S);
  const p = S.seats[0]; if (p.rest) { p.rest--; S.out.push({ e: 'rest', s: 0 }); advance(S); }
}

// ---------- 月の初めの出来事 ----------
// お祭り：[月, 題, 文, 駅]  その駅に物件がある人に売り上げ
const FEST = [
  [[2], 'さっぽろ雪まつり', '雪と氷の像を見に、世界じゅうから人が来ました。', '札幌 小樽'], [[8], '青森ねぶた祭', '大きなねぶたが、町をねり歩きます。', '青森 弘前'], [[8], '仙台七夕まつり', '色とりどりの吹き流しが、商店街をかざります。', '仙台'],
  [[7], '祇園祭', '山ほこがゆっくり進みます。', '京都 大津'], [[8], '阿波おどり', 'おどる人も見る人も、みんな笑顔です。', '徳島 淡路島'], [[8], 'よさこい祭り', '鳴子の音が、町じゅうにひびきます。', '高知'], [[5], '博多どんたく', '町じゅうがパレードになりました。', '福岡 北九州'],
  [[10], '長崎くんち', '龍がおどり、船がまわります。', '長崎 佐世保'], [[7], '天神祭', '川に船がならび、花火があがります。', '大阪'], [[4, 10], '高山祭', 'からくり人形の屋台がならびます。', '高山 白川郷'], [[8], '長岡の大花火', '夜空いっぱいの花火に、歓声があがります。', '新潟 上越'],
  [[10, 11], '神さまが集まる月', '全国の神さまが、出雲に集まっています。', '出雲 松江'], [[5], '三国祭', '大きな武者人形の山車が、港町を進みます。', '東尋坊 あわら温泉 丸岡'], [[9], '敦賀まつり', '山車がならび、港町がにぎわいます。', '敦賀 三方五湖'], [[2], '勝山左義長まつり', '色あざやかなやぐらの上で、太鼓がはずみます。', '勝山 大野 永平寺'],
  [[3], 'お水送り', '若狭から奈良へ、春を呼ぶ水が送られます。', '小浜 高浜 奈良'], [[11, 12], '越前がに解禁！', 'かにを食べに、お客さんがどっと来ました。', '越前海岸 東尋坊 敦賀'], [[4], 'お花見日和', '桜の名所が、花見のお客さんでいっぱいです。', '弘前 上越 姫路 福井'], [[6], '恐竜の化石が出た！', '新しい恐竜が見つかって、見物の人が集まりました。', '勝山 福井'],
  [[10], '鯖江のものづくり祭り', 'めがねと漆の工房に、お客さんが集まりました。', '鯖江 武生 池田'], [[5], '那覇ハーリー', '海の上の舟のきょうそうで、港がわきます。', '那覇 名護'], [[9], 'おわら風の盆', '夜の町に、しずかな歌とおどりが流れます。', '富山 黒部'], [[6], '百万石まつり', 'お城の町を、大きな行列が進みます。', '金沢 加賀温泉 七尾'],
];
function monthStart(S) {
  const m = month(S);
  if (S.ecoLeft > 0 && --S.ecoLeft === 0) { S.eco = 0; S.out.push({ e: 'eco', v: 0 }); }
  for (const k of Object.keys(S.traps)) if (--S.traps[k] <= 0) delete S.traps[k];
  if (S.fest && --S.fest.left <= 0) { S.fest = null; S.out.push({ e: 'festEnd' }); }
  if (S.year === S.cfg.years && S.mi === 9) { S.bonus *= 2; S.out.push({ e: 'sprint', v: S.bonus }); }
  if (m === 12) { S.out.push({ e: 'news', title: 'メリークリスマス！', text: 'サンタさんから、みんなにカードが1枚ずつとどきました。', ch: [], who: pickR(S, DREAMERS), all: true }); for (let i = 0; i < 4; i++) gain(S, i, drawCard(S)); }
  else if (m === 1) { const rk = rank(S), v = [0, 0, 0, 0]; rk.forEach((i, n) => { v[i] = round([1000, 1500, 2000, 3000][n] * yf(S)); }); S.out.push({ e: 'news', title: 'あけましておめでとう', text: 'みんなにお年玉がとどきました。苦しい人ほど多めです。', ch: v.map((x, i) => [i, x]), who: pickR(S, BAND) }); for (let i = 0; i < 4; i++) pay(S, i, v[i], 'news'); }
  else if (ownly(S) && rand(S) < DIS_P) disaster(S, m);
  else if (rand(S) < 0.62) happen(S, m);
  if (!S.fest && rand(S) < 0.2) startFest(S);
  if (comeback(S) && S.year === S.cfg.years && S.mi === 11) { const l = people(S), i = rank(S).filter(k => l.includes(k)).pop(), can = i == null ? [] : versus(S, i, 1); if (can.length) { const k = pickW(S, PLAY.filter(q => can.includes(q[1])))[1]; S.out.push({ e: 'finduel', k, who: l }); startDuel(S, i, k, 1); } }   // 最後の大勝負（人が2人以上の時だけ）
}
// ---------- 自然災害 ----------（決まり35から。月の初めに、まれに起きる）
// 地震・津波・噴火は、入れない（家族で遊ぶ物なので）。修理代は、持っているお金の2割まで。借金にはならない
//   w＝出やすさ  at＝来る地域  rate＝物件の値段に対する修理代の割合  cat＝この種類の物件だけ  down＝1だん小さくなる物件の数  slow＝その地域にいる人は、次の番のさいころが1か2  blow＝その地域の別の駅へ飛ばされる  stay＝その地域にいる人の宿代
const DIS_P = 0.05, DIS = {
  typhoon: { ms: [7, 8, 9, 10], w: 5, rate: 0.04, down: 2, slow: 1, at: ['沖縄 九州', '九州 四国', '四国 近畿', '近畿 福井 中部', '中部 関東', '関東 東北'] },
  rain: { ms: [6, 7], w: 4, rate: 0.03, down: 1, stay: 800, at: ['九州', '中国 四国', '中部 福井', '近畿', '東北'] },
  thunder: { ms: [5, 6, 7, 8, 9], w: 2, rate: 0.025, stay: 600, at: ['関東', '近畿', '中部 福井', '九州', '東北'] },
  tornado: { ms: [4, 5, 8, 9, 10, 11], w: 2, rate: 0.02, blow: 1, at: ['関東', '九州', '北海道', '中部', '沖縄', '近畿'] },
  heat: { ms: [7, 8], w: 2, rate: 0.12, cat: 'a', at: ['近畿 中国 四国', '関東 中部', '九州 沖縄', '東北 北海道'] },
  snow: { ms: [11, 2, 3], w: 5, rate: 0.03, slow: 1, at: ['北海道', '東北', '福井 中部', '中国 近畿'] },
};
function disaster(S, m) {
  const l = Object.keys(DIS).filter(k => DIS[k].ms.includes(m)); if (!l.length) return; const k = pickW(S, l.map(k => [DIS[k].w, k]))[1], D = DIS[k]; let at, hit, here;
  for (let n = 0; n < 3; n++) {                      // だれにも関係のない場所を引いたら、引き直す（3回まで）
    at = pickR(S, D.at).split(' '); hit = props.filter(p => S.owner[p.id] >= 0 && (!D.cat || p.cat === D.cat) && at.includes(nodes[p.st].area)); here = [0, 1, 2, 3].filter(i => at.includes(nodes[S.seats[i].at].area)); if (hit.length || here.length) break;
  }
  const cap = (i, v) => Math.min(round(v), Math.floor(Math.max(0, S.seats[i].money) * 0.2), round(20000 * hurtUp(S))), cost = [0, 0, 0, 0]; for (const p of hit) cost[S.owner[p.id]] += p.price * D.rate * hurtUp(S) / yf(S);   // 直す代金も、物価が上がった分だけ高くなる
  if (D.stay) for (const i of here) cost[i] += D.stay * hurtUp(S);
  const ch = cost.map((v, i) => [i, -cap(i, bigHas(S, i, 'lab') ? v / 2 : v)]).filter(x => x[1] < 0), up = hit.filter(p => frail(S, p.id)), ids = []; for (let n = 0; n < (D.down || 0) && up.length; n++) { const p = up.splice(ri(S, 0, up.length - 1), 1)[0]; ids.push(p.id); S.lv[p.id]--; }
  if (D.slow) for (const i of here) S.seats[i].slow = true;
  const go = []; if (D.blow) for (const i of here) { const c = stations.filter(s => at.includes(s.area) && s.id !== S.dest && s.id !== S.seats[i].at); go.push([i, pickR(S, c).id]); }
  S.out.push({ e: 'saigai', k, at, ch, ids, slow: D.slow ? here : [], go, here }); for (const [i, v] of ch) pay(S, i, v, 'news'); for (const [i, to] of go) hop(S, i, to);
}
// ---------- 最後の年の大逆転 ----------（決まり35から。2年より長い旅）
// 前の年の決算の順位（みんなに発表ずみの物）が下の人ほど、カードがとどき、目的地の賞金が多くなる
// 部屋を作った人が、出発の前に「あり・なし」をえらべる（cfg.back）。なしなら、最後の年は今までどおり（1〜3月の賞金2倍だけ）
const comeback = S => ownly(S) && S.cfg.back !== 0;
function lastYear(S) {
  const rows = S.log[S.log.length - 1].rows, od = [0, 1, 2, 3].sort((a, b) => rows[b].total - rows[a].total || a - b), mul = [1, 1.2, 1.5, 2]; S.back = [1, 1, 1, 1]; od.forEach((i, n) => { S.back[i] = mul[n]; });
  S.out.push({ e: 'lastyear', od, mul }); gain(S, od[1], drawCard(S)); gain(S, od[2], CI.three); gain(S, od[2], drawCard(S)); gain(S, od[3], CI.five); gain(S, od[3], drawCard(S)); gain(S, od[3], drawCard(S));
}
function startFest(S) {                              // ライブやパレードの会場が決まる。行くと、いいことがある
  const kind = rand(S) < 0.55 ? 'm' : 'd', l = stations.filter(s => s.id !== S.dest && s.props.some(q => props[q].cat === kind && props[q].price >= 20000)); if (!l.length) return;
  const st = pickR(S, l), ch = [0, 1, 2, 3].map(i => [i, round(st.props.reduce((a, q) => a + (S.owner[q] === i && props[q].cat === kind ? props[q].price * 0.08 : 0), 0))]).filter(x => x[1]);
  S.fest = { node: st.id, kind, left: 3, got: [0, 0, 0, 0] }; S.out.push({ e: 'fest', node: st.id, kind, ch }); for (const [i, v] of ch) pay(S, i, v, 'news');
}
function happen(S, m) {
  const sts = names => names.split(' ').map(n => M.byName[n]), list = [], last = () => rank(S)[3], all = v => [v, v, v, v];
  const owners = l => { const out = [0, 0, 0, 0]; for (const st of l) for (const p of stations[st].props) { const o = S.owner[p]; if (o >= 0) out[o] += props[p].price; } return out; };
  const give = (title, text, vals, who) => { const ch = vals.map((v, i) => [i, round(v)]).filter(x => x[1]); if (!ch.length) return false; S.out.push({ e: 'news', title, text, ch, who }); for (const [i, v] of ch) pay(S, i, v, 'news'); return true; };
  const cat = (c, rate) => [0, 1, 2, 3].map(i => props.reduce((a, p) => p.cat === c && S.owner[p.id] === i ? a + p.price * rate : a, 0)), add = (a, b) => a.map((v, i) => v + b[i]), base = v => all(v * yf(S));
  const present = (title, text, l, card, who) => { S.out.push({ e: 'news', title, text, ch: [], to: l.length === 1 ? l[0] : undefined, all: l.length > 1, who }); for (const i of l) gain(S, i, card == null ? drawCard(S) : card); return true; };
  const band = () => pickR(S, BAND), dream = () => pickR(S, DREAMERS), on = (ms, f) => { if (!ms) list.push(f); else if (ms.includes(m)) list.push(f, f, f, f); };   // その月だけの出来事は、出やすくする
  // 青りんご音楽の出来事（曲の名前にちなむ。歌詞は使わない）
  on(null, () => give('青りんごの野外ライブ！', '音楽の物件がある人にチケットの売り上げ。みんなにも記念グッズのお金がとどきます。', add(cat('m', 0.15), base(500)), band()));
  on(null, () => give('新しい曲が大ヒット！', '音楽の物件がある人に、大きな売り上げが入ります。', cat('m', 0.25), 0));
  on(null, () => give('青りんごのドームツアー', '全国から人が集まりました。みんなに交通のもうけ、音楽の物件にはさらに売り上げ。', add(cat('m', 0.12), base(500)), band()));
  on([4, 5], () => give('ライラックの咲くころ', '春にぴったりの曲が、町じゅうで流れています。音楽の物件に売り上げ、みんなにも応援のお金。', add(cat('m', 0.15), base(500)), band()));
  on([7, 8], () => give('青と夏のフェス', '夏のフェスが大にぎわい。音楽の物件と、食べものの屋台に売り上げです。', add(cat('m', 0.2), cat('f', 0.05)), band()));
  on([8], () => give('サママ・フェスティバル！', 'みんなで海へ！ 全員に、夏休みのおこづかいがとどきました。', base(1500), band()));
  on([7, 8], () => give('点描の花火大会', '夏の夜空に大きな花火。観光と音楽の物件に、お客さんがどっと来ました。', add(cat('t', 0.06), cat('m', 0.1)), band()));
  on([7, 8, 9], () => give('インフェルノの熱気', '激辛ブームがやってきた！ 食べものの物件に売り上げが入ります。', cat('f', 0.1), band()));
  on([12, 2], () => give('Soranjiの星空', '冬の星空がきれいな夜。音楽と観光の物件に売り上げが入ります。', add(cat('m', 0.12), cat('t', 0.04)), band()));
  on([3], () => give('春愁の卒業式', '旅立ちの季節。学び・しごとの物件にお祝い、みんなにも花束代がとどきます。', add(cat('e', 0.5), base(500)), band()));
  on(null, () => { const v = [0, 0, 0, 0]; v[last()] = 3000 * yf(S); return give('ケセラセラの日', 'なるようになるさ。いまいちばん苦しい人に、うれしい知らせがとどきました。', v, band()); });
  on(null, () => present('Magicの夜', '魔法みたいな夜。みんなにカードが1枚ずつとどきました。', [0, 1, 2, 3], null, band()));
  on(null, () => give('ダンスホールで踊ろう', 'みんなで踊って、町じゅうが元気に。全員におこづかいがとどきました。', base(1000), band()));
  on(null, () => { S.bonus = round(S.bonus * 1.5); S.out.push({ e: 'news', title: 'コロンブスの大発見', text: `目的地で新しい名所が見つかった！ 一番のりの賞金が ${fmt(S.bonus)} にふえました。`, ch: [], who: band() }); return true; });
  on(null, () => give('familieのつどい', '家族みんなでごはん。食べものの物件に売り上げ、みんなにもおすそわけ。', add(cat('f', 0.08), base(300)), band()));
  on(null, () => present('ビターバカンス', 'たまにはひと休み。みんなに「りんごのお守り」がとどきました。', [0, 1, 2, 3], CI.charm, band()));
  on(null, () => give('クスシキ健康ブーム', '体にいいものが大人気。病院と農業・漁業の物件に売り上げが入ります。', add(cat('h', 0.08), cat('a', 0.08)), band()));
  on([4], () => present('StaRtの合図', '新しい年度のスタート。みんなに二倍汽笛がとどきました。', [0, 1, 2, 3], CI.two, band()));
  on(null, () => give('breakfastの朝市', '朝ごはんがおいしい朝。食べものと農業・漁業の物件に売り上げが入ります。', add(cat('f', 0.06), cat('a', 0.1)), band()));
  on(null, () => present('ANTENNAがキャッチ', 'うわさが全国へ。いちばん物件の少ない人に、チャンスのカードがとどきました。', [[0, 1, 2, 3].sort((a, b) => count(S, a) - count(S, b) || a - b)[0]], null, band()));
  on(null, () => present('ペンライトの海', '客席がきらきら。応援の力で、カードがとどきました。', [ri(S, 0, 3)], null, band()));
  on(null, () => { if (S.eco) return false; S.eco = 1; S.ecoLeft = 3; S.out.push({ e: 'news', title: 'GOOD DAY', text: 'なんだかいい日。3か月のあいだ、景気がよくなります。', ch: [], who: band() }, { e: 'eco', v: 1 }); return true; });
  // 夢と魔法の出来事
  on(null, () => give('夢の国の夜のパレード', '夢と魔法の物件がある人に入場の売り上げ。みんなにもおみやげのお金がとどきます。', add(cat('d', 0.15), base(500)), dream()));
  on(null, () => give('お城に花火があがる', '夢と魔法の物件がある人に、大きな売り上げが入ります。', cat('d', 0.25), 4));
  on(null, () => give('12時の鐘とかぼちゃの馬車', '夢の世界が大にぎわい。みんなにお祝いのお金、夢と魔法の物件にはさらに売り上げ。', add(cat('d', 0.12), base(500)), dream()));
  on(null, () => present('魔法の杖ひとふり', 'いちばん苦しい人に「ぴったり切符」がとどきました。', [last()], CI.just, dream()));
  on([12, 2], () => give('雪の女王の冬まつり', '氷のお城がきらきら。夢と魔法の物件と、北海道の物件に売り上げが入ります。', add(cat('d', 0.15), owners(M.areas['北海道']).map(v => v * 0.05)), dream()));
  on(null, () => { const v = [0, 0, 0, 0]; v[ri(S, 0, 3)] = 5000 * yf(S); return give('ランプの精のきまぐれ', 'ひとりだけ、願いがかないました。', v, dream()); });
  on(null, () => { const v = [0, 0, 0, 0], mx = Math.max(...S.seats.map(p => p.nst)); S.seats.forEach((p, i) => { if (p.nst === mx) v[i] = 4000 * yf(S); }); return give('海賊の宝さがし大会', '駅のスタンプをいちばん集めている人が、宝を見つけました。', v, dream()); });
  on([10], () => { const ok = give('ハロウィーンの仮装パレード', 'おばけもびっくりの大行列。夢と魔法の物件に売り上げ、影の大王もにげていきました。', add(cat('d', 0.2), base(300)), dream()); if (ok) kingHome(S); return ok; });
  on([11], () => give('イルミネーションの点灯式', '町じゅうがきらきら。夢と魔法の物件と、音楽の物件に売り上げが入ります。', add(cat('d', 0.15), cat('m', 0.1)), dream()));
  on(null, () => give('夢の国の記念まつり', '夢の国と舞浜の物件がある人に、お祝いの売り上げが入ります。', owners(M.areas['夢の国'].concat(M.byName['舞浜'])).map(v => v * 0.12), dream()));
  on(null, () => give('ねずみの楽団のコンサート', '音楽と魔法のゆめの共演。音楽の物件と、夢と魔法の物件に売り上げが入ります。', add(cat('m', 0.1), cat('d', 0.1)), dream()));
  on([7, 8], () => give('人魚の歌声', '海からきれいな歌が聞こえます。農業・漁業の物件と、夢と魔法の物件に売り上げ。', add(cat('a', 0.1), cat('d', 0.08)), dream()));
  on(null, () => give('ほうきが止まらない！', '魔法使いの弟子のいたずらで、町が水びたし。みんな、そうじ代をはらいました。', base(-500), dream()));
  // 日本じゅうの出来事
  for (const [ms, title, text, names] of FEST) on(ms, () => give(title, text + ` ${names.split(' ').join('・')}に物件がある人に、売り上げが入ります。`, owners(sts(names)).map(v => v * 0.15)));
  if (!ownly(S)) on([8, 9], () => give('台風がきた！', '九州・四国・沖縄にいる人は、足止めで出費がかさみました。', [0, 1, 2, 3].map(i => ['九州', '四国', '沖縄'].includes(nodes[S.seats[i].at].area) ? -1500 * yf(S) : 0)));
  if (!ownly(S)) on([12, 2], () => give('大雪で列車が止まった', '北海道・東北・福井にいる人は、宿代がかさみました。', [0, 1, 2, 3].map(i => ['北海道', '東北', '福井'].includes(nodes[S.seats[i].at].area) ? -1200 * yf(S) : 0)));
  on([10, 11], () => give('豊作の秋', '農業・漁業の物件がある人に、実りのお金が入ります。', cat('a', 0.12)));
  on([7, 8], () => give('夏の旅行ブーム', '観光の物件がある人に、お客さんがどっと来ました。', cat('t', 0.05)));
  on([12, 2], () => give('冬の温泉ブーム', 'あたたかい宿が大人気。観光の物件に売り上げが入ります。', cat('t', 0.04)));
  on(null, () => give('ものづくり大賞', '日本の技が世界でほめられました。ものづくりの物件に売り上げが入ります。', cat('k', 0.1)));
  on(null, () => give('グルメ番組で紹介', 'テレビで見たあの味に、行列ができました。食べものの物件に売り上げが入ります。', cat('f', 0.1)));
  on([2], () => give('受験シーズン', '合格をめざして、みんな勉強中。学び・しごとの物件に売り上げが入ります。', cat('e', 0.5)));
  on(null, () => { const v = [0, 0, 0, 0]; v[last()] = 2000 * yf(S); return give('応援のおたより', 'いまいちばん苦しい人に、町の人から応援がとどきました。', v); });
  on(null, () => { const st = pickR(S, stations.filter(s => !s.dream)); return give(`${st.name}で大まつり`, `${st.name}に物件がある人に、まつりの売り上げが入ります。`, owners([st.id]).map(v => v * 0.3)); });
  on(null, () => { const rk = rank(S), a = rk[0], z = rk[3], v = [0, 0, 0, 0], x = Math.min(round(Math.max(0, S.seats[a].money) * 0.05), round(10000 * yf(S))); v[a] = -x; v[z] = x; return give('おすそわけの日', 'いちばんお金持ちの人から、いちばん苦しい人へ、プレゼントがおくられました。', v); });
  on(null, () => give('物の値段が上がった', 'お買いものが高くつきました。みんな、持っているお金の3%がへります。', S.seats.map(p => -Math.min(Math.max(0, p.money) * 0.03, 8000 * yf(S)))));
  on(null, () => { if (S.eco) return false; S.eco = 1; S.ecoLeft = ri(S, 4, 6); S.out.push({ e: 'news', title: '好景気がやってきた！', text: `${S.ecoLeft}か月のあいだ、青マスと目的地の賞金がふえ、決算の収益も1.2倍になります。`, ch: [] }, { e: 'eco', v: 1 }); return true; });
  on(null, () => { if (S.eco) return false; S.eco = -1; S.ecoLeft = ri(S, 3, 5); S.out.push({ e: 'news', title: '不景気の風…', text: `${S.ecoLeft}か月のあいだ、赤マスの出費がふえます。そのかわり、物件と増築が2割引です。`, ch: [] }, { e: 'eco', v: -1 }); return true; });
  on(null, () => { const l = props.filter(x => S.owner[x.id] >= 0 && S.lv[x.id] < 2); if (!l.length) return false; const x = pickR(S, l), o = S.owner[x.id]; S.lv[x.id]++; S.out.push({ e: 'news', title: 'テレビで大人気！', text: `「${x.name}」に行列ができて、お店が1だん大きくなりました。`, ch: [], to: o }, { e: 'lv', s: o, id: x.id, lv: S.lv[x.id] }); return true; });
  on(null, () => { if (S.tanuki < 0) return false; const l = [0, 1, 2, 3].filter(k => k !== S.tanuki && !S.seats[k].shield && S.fairy !== k); if (!l.length) return false; S.out.push({ e: 'news', title: '影の大王のひっこし', text: '大王が、気まぐれで別の人のところへ行きました。', ch: [], art: 'king' }); return setKing(S, pickR(S, l), S.tanuki); });
  for (let k = 0; k < 8; k++) if (pickR(S, list)()) return;   // 条件が合わない出来事を引いたら、引き直す（8回まで）
}

// ---------- 旅のとちゅうで、決まりの版を上げる ----------
// ひとり旅のつづきを新しい版で開いた時に使う。もう出ないカードは、手持ちから売り値で引き取る
function upgrade(S, v) {
  if (!S || !Number.isInteger(v) || v <= S.cfg.v) return false; const was = S.cfg.v; S.cfg.v = v; if (S.phase === 'over') return true;
  if (was < SHINX && v >= SHINX && S.phase === 'move' && S.fly === 'shin' && S.dice && S.dice.length) S.opts = shinOpts(S, S.seats[S.turn].at, S.dice[0]);
  if (was < AIRX && v >= AIRX && S.phase === 'move' && (S.fly === 'air' || S.fly === 'sky')) { const at = S.seats[S.turn].at; S.opts = M.ports.filter(a => a !== at).map(to => ({ to, path: [at, to] })); }
  if (was < ROUTEX && v >= ROUTEX && S.phase === 'move' && S.fly === 'air') { const at = S.seats[S.turn].at; if (nodes[at].type === 'a') S.opts = M.routes[at].map(to => ({ to, path: [at, to] })); }   // 版30へ上がった時、空港から飛ぶ先を選んでいるとちゅうなら、路線のある空港で出し直す   // 飛行機の行き先を選んでいるとちゅうなら、行き先を空港のマスで出し直す
    // 新幹線に乗って行き先を選んでいるとちゅうなら、行き先を新しい決まりで出し直す
  if (was < PRIZEX && v >= PRIZEX && S.year > 1) setInfl(S);   // 年のとちゅうで上がった旅は、次に決まる目的地から、新しい賞金になる
  if (was < OWNX && v >= OWNX) S.traps = {};          // 前の決まりでしかけられた影マスは、きれいにする
  S.seats.forEach((p, i) => { for (let k = p.cards.length - 1; k >= 0; k--) { const c = p.cards[k]; if (live(S, c)) continue; const gain = cardSell(c); p.cards.splice(k, 1); p.money += gain; S.out.push({ e: 'gone', s: i, card: c, gain }); } });
  return true;
}

// ---------- 出来事を1つ入れる ----------
function apply(S, ev) {
  if (!S || S.phase === 'over' || !Array.isArray(ev)) return false;
  const [q, i, k, x, y] = ev, p = S.seats[i]; if (!p) return false;
  if (k === 'a') { if (p.cpu || p.away) return false; p.away = true; S.out.push({ e: 'away', s: i }); return true; }
  if (k === 'z') { if (p.cpu || !p.away) return false; p.away = false; S.out.push({ e: 'back', s: i }); return true; }
  if (q !== S.q) return false;
  if (S.phase === 'settle') { if (k !== 'n' || p.ok) return false; p.ok = true; if (S.seats.every(s => s.ok || s.cpu || s.away)) { S.q++; afterSettle(S); } return true; }
  if (S.phase === 'duel') return k === 'd' && duel(S, i, x);
  if (i !== S.turn) return false;
  if (S.phase === 'turn') {
    if (k === 'r') { S.q++; goMove(S, throwDice(S, 1)); return true; }
    if (k === 'c') { if (!useCard(S, x, y)) return false; S.q++; return true; }
    if (k === 'x') { const v = fare(S, 'shin'); if (!nodes[p.at].shin || p.money < v) return false; S.q++; pay(S, i, -v, 'fare'); const d = throwDice(S, 1); S.dice = d; S.opts = shinOpts(S, p.at, d[0]); S.fly = 'shin'; S.phase = 'move'; S.out.push({ e: 'roll', s: i, dice: d, shin: true }); return true; }
    if (k === 'j') { if (!bigPut(S, i, x)) return false; S.q++; return true; }   // 大事業に出資する（番はつづく）
    if (k === 'w') { if (!canBus(S, i)) return false; const to = busTo(S, p.at); S.q++; S.bus = 1; p.at = to; S.out.push({ e: 'fly', s: i, to, k: 'bus' }); if (to === S.dest) { S.dice = []; arrive(S, to, [to]); } return true; }
    if (k === 'f') { const v = fare(S, 'air'); if (!canFly(S, p.at) || p.money < v) return false; S.q++; pay(S, i, -v, 'fare'); goFly(S, flyTo(S, p.at), 'air'); return true; }
    return false;
  }
  if (S.phase === 'move') {
    const o = k === 'm' && S.opts.find(o => o.to === x); if (!o) return false; S.q++; const fly = S.fly; p.at = o.to; S.opts = null; S.fly = null;
    S.out.push(fly === 'shin' ? { e: 'ride', s: i, path: o.path } : fly ? { e: 'fly', s: i, to: o.to, k: fly } : { e: 'walk', s: i, path: o.path }); arrive(S, o.to, fly && fly !== 'shin' ? [o.to] : o.path); return true;
  }
  if (S.phase === 'shop') {
    const pr = props[x];
    if (k === 'b') { if (!pr || pr.st !== p.at || S.owner[x] !== -1) return false; const cost = price(S, i, x); if (p.money < cost) return false; p.money -= cost; if (p.free && pr.price <= 100000) p.free = false; else if (p.half) p.half = false; S.owner[x] = i; S.q++; S.out.push({ e: 'buy', s: i, id: x, cost, mono: mono(S, p.at) === i }); return true; }
    if (k === 'u') { if (!pr || pr.st !== p.at || S.owner[x] !== i || S.lv[x] >= lvMax(S)) return false; const cost = upCost(S, i, x); if (p.money < cost) return false; p.money -= cost; if (S.lv[x] < 2) p.reform = false; S.lv[x]++; p.stat.up++; S.q++; S.out.push({ e: 'up', s: i, id: x, cost, lv: S.lv[x] }); return true; }
    if (k === 'B') { const c = CARDS[x]; if (!c || !shopCards(S, p.at).includes(x)) return false; const cost = cardPrice(S, i, x); if (p.money < cost || p.cards.length >= handMax(p)) return false; p.money -= cost; p.cards.push(x); S.q++; S.out.push({ e: 'bought', s: i, card: x, cost }); return true; }
    if (k === 's') { const at = p.cards.indexOf(x), gain = cardSell(x); if (!canShop(S, p.at) || at < 0 || !gain) return false; p.cards.splice(at, 1); p.money += gain; S.q++; S.out.push({ e: 'sold', s: i, card: x, gain }); return true; }   // 売るのは人だけ（コンピューターの考えは変えない＝前の版の旅も、同じように流し直せる）
    if (k === 'e') { S.q++; endTurn(S); return true; }
    return false;
  }
  if (S.phase === 'pick') return k === 'k' && answer(S, x);
  if (S.phase === 'game') {                          // ぴったり停車：点（0〜100）で賞金が決まる
    if (k !== 'g' || !Number.isInteger(x) || x < 0 || x > 100) return false; S.q++; const a = S.ask;
    if (ownly(S)) { const v = round(a.base * PAY[a.kind].find(q => x >= q[0])[1]); if (x >= 80) p.stat.game++; S.out.push(a.kind === 'stop' ? { e: 'stop', s: i, score: x, v } : { e: 'score', k: a.kind, s: i, score: x, v }); pay(S, i, v, 'gift'); endTurn(S); return true; }
    const v = round(a.base * (x >= 95 ? 1 : x >= 80 ? 0.5 : x >= 50 ? 0.2 : 0.05));
    if (x >= 80) p.stat.game++; S.out.push({ e: 'stop', s: i, score: x, v }); pay(S, i, v, 'gift'); endTurn(S); return true;
  }
  return false;
}

// ---------- コンピューター ----------  level 0＝やさしい  1＝ふつう  2＝つよい
const BIGKEEP = 8000;   // コンピューターが、大事業に出す前に手元にのこすお金（×物価）
function think(S, i) {
  const p = S.seats[i], lv = p.away ? 1 : S.cfg.level, d = dist(S, S.dest), ev = (k, ...a) => [S.q, i, k, ...a], far = d[p.at], here = nodes[p.at];
  const others = [0, 1, 2, 3].filter(k => k !== i);
  if (S.phase === 'turn') {
    if (canBus(S, i) && d[busTo(S, p.at)] < far) return ev('w');   // 直行便で近くなるなら、まず わたる
    const big = bigOn(S); if (big && p.bput !== S.year * 12 + S.mi) { const x = Math.min(big.cost - bigSum(big), Math.floor((p.money - BIGKEEP * prizeUp(S) * (lv ? 1 : 2)) * [0.25, 0.45, 0.6][lv] / 10) * 10); if (x >= Math.max(bigMin(big), big.cost * 0.01) || (x > 0 && x === big.cost - bigSum(big))) return ev('j', x); }
    if (!p.used && p.cards.length && (lv > 1 || luck(S, 'card') < (lv ? 0.65 : 0.15))) {
      const rich = others.slice().sort((a, b) => assets(S, b) - assets(S, a))[0], near = others.slice().sort((a, b) => d[S.seats[a].at] - d[S.seats[b].at])[0], nf = S.seats[near];
      const at = key => p.cards.indexOf(CI[key]), has = key => at(key) >= 0, air = airList(S).filter(a => a !== p.at).sort((a, b) => d[a] - d[b])[0];
      if (has('mallet')) return ev('c', at('mallet'));
      if (has('lot')) return ev('c', at('lot'));
      if (has('bag') && p.cards.length <= handMax(p) - 1) return ev('c', at('bag'));
      if (has('hat')) return ev('c', at('hat'));
      if (has('bonus') && income(S, i) >= 3000) return ev('c', at('bonus'));
      if (S.tanuki === i && !S.mini && has('leaf') && !S.seats[rich].shield) return ev('c', at('leaf'), rich);
      if (S.tanuki === i && !S.mini && has('lantern')) return ev('c', at('lantern'));
      if (has('ring') && S.fairy !== i && (S.tanuki === i || lv > 0)) return ev('c', at('ring'));
      if (has('full') && S.mi >= 9 && !p.boost && income(S, i) >= 2000) return ev('c', at('full'));
      if (has('gate') && far >= 7) return ev('c', at('gate'));
      if (has('just') && far >= 1 && far <= 6) return ev('c', at('just'), far);
      if (has('roulette') && far >= 22 && d[nf.at] < far - 6) return ev('c', at('roulette'));
      if (has('bell') && lv > 0 && far - d[nf.at] >= 8) return ev('c', at('bell'), near);
      if (has('balloon') && far >= 11) return ev('c', at('balloon'));
      if (has('dream') && far - d[GATE] >= 10) return ev('c', at('dream'));
      if (has('home') && far - d[START] >= 10) return ev('c', at('home'));
      if (has('tour') && S.fest && !S.fest.got[i] && far - d[S.fest.node] >= 6) return ev('c', at('tour'));
      if (has('sky') && air != null && far - d[air] >= 10) return ev('c', at('sky'));
      if (has('five') && far >= 14) return ev('c', at('five'));
      if (has('three') && far >= 9) return ev('c', at('three'));
      if (has('two') && far >= 7) return ev('c', at('two'));
      if (has('rocket') && far >= 26) return ev('c', at('rocket'));
      if (has('hour') && far <= 12) return ev('c', at('hour'));
      if (lv > 0) {
        if (has('turtle') && !nf.slow && d[nf.at] < far) return ev('c', at('turtle'), near);
        if (has('sleep') && !nf.rest && d[nf.at] < far && d[nf.at] <= 10) return ev('c', at('sleep'), near);
        if (has('lost') && d[nf.at] <= 6 && d[nf.at] < far) return ev('c', at('lost'), near);
        if (has('whistle') && lv > 1 && far >= 12 && d[nf.at] <= 5) return ev('c', at('whistle'));
        const cardy = others.filter(k => S.seats[k].cards.length).sort((a, b) => S.seats[b].cards.length - S.seats[a].cards.length)[0];
        if (has('cat') && cardy != null && p.cards.length <= handMax(p) - 1) return ev('c', at('cat'), cardy);
        const wallet = others.slice().sort((a, b) => S.seats[b].money - S.seats[a].money)[0];
        if (has('magnet') && S.seats[wallet].money >= 10000) return ev('c', at('magnet'), wallet);
        if (has('half') && !p.half && !p.free) return ev('c', at('half'));
        if (has('free') && !p.free) return ev('c', at('free'));
        if (has('reform') && !p.reform && count(S, i) > 0) return ev('c', at('reform'));
        if (has('copy') && p.cards.length >= 2 && p.cards.length < handMax(p)) { const best = p.cards.map((c, k) => [CARDS[c].price, k]).filter(x => x[1] !== at('copy')).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0]; if (best) return ev('c', at('copy'), best[1]); }
        if (has('take') && lv > 1 && p.money >= 30000 && props.some(q => S.owner[q.id] >= 0 && S.owner[q.id] !== i && value(S, q.id) <= p.money * 0.6)) return ev('c', at('take'));
      }
    }
    if (lv > 0 || luck(S, 'ride') < 0.12) {             // 遠い時は、飛行機や新幹線に乗る
      if (canFly(S, p.at) && p.money >= fare(S, 'air') * 3 && far >= 18) { const a = flyTo(S, p.at).slice().sort((a, b) => d[a] - d[b])[0]; if (far - d[a] >= 12) return ev('f'); }
      if (here.shin && p.money >= fare(S, 'shin') * 2 && far >= 8 && (shinExact(S) ? shinWorth(S, p.at, far, d) : M.shinReach(p.at, 3).some(o => far - d[o.to] >= 6))) return ev('x');
    }
    return ev('r');
  }
  if (S.phase === 'move') {
    const score = o => {
      const n = nodes[o.to], w = busTo(S, o.to); let v = o.to === S.dest ? 1e6 : -(w >= 0 ? Math.min(d[o.to], d[w]) : d[o.to]) * (lv === 0 ? 70 : 100);
      if (S.traps[o.to]) v -= 150; else if (n.type === 'b') v += 90 * BLUE[month(S)]; else if (n.type === 'r') v -= p.cards.includes(CI.charm) ? 0 : 110 * RED[month(S)]; else if (n.type === 'c') v += p.cards.length < handMax(p) ? 120 : 20; else if (n.type === 'q') v += n.dream ? 110 : 60; else if (n.type === 'g') v += 100;
      else if (n.type === 'a') { const a = lv > 0 && p.money >= fare(S, 'air') * 3 ? flyTo(S, o.to).slice().sort((x, y) => d[x] - d[y])[0] : null; if (a != null && d[o.to] - d[a] >= 20) v = -(d[a] + 9) * 100; }   // 空港のマス：とても遠い時だけ、飛んだ先から歩くつもりで点をつける（止まる番と飛ぶ番で、9マスぶんの回り道）
      else if (n.type === 'v') v += lv > 0 && p.cards.length < 4 && p.money > 12000 ? 130 : 10;   // カード売り場のマス：手持ちが少なくて、お金がある時に寄る
      else if (lv > 0) { const free = n.props.filter(x => S.owner[x] === -1 && props[x].price <= p.money); v += lv > 1 ? Math.min(330, free.reduce((a, x) => a + props[x].price * props[x].rate / 3000, 0) + (free.length && free.length === n.props.length && free.reduce((a, x) => a + props[x].price, 0) <= p.money ? 150 : 0)) : Math.min(120, free.length * 40); if (n.shop && !airSq(S)) v += 30; if (!p.stamps[o.to]) v += 40; if (S.fest && S.fest.node === o.to && !S.fest.got[i]) v += 250; }
      if (S.tanuki === i && o.path.slice(1).some(x => S.seats.some((q, k) => k !== i && q.at === x))) v += S.giant ? 700 : S.mini ? 60 : 260;
      else if (lv > 1 && S.tanuki >= 0 && S.tanuki !== i && dist(S, S.seats[S.tanuki].at)[o.to] <= (S.giant ? 6 : 3)) v -= S.giant ? 260 : S.mini ? 20 : 80;
      if (touches(S, i, o.to, o.path) && !p.shield && S.fairy !== i) v -= S.giant ? 800 : S.mini ? 90 : 320;   // 大王がついてくる道は、なるべくさける
      return v + luck(S, 'm' + o.to) * (lv === 0 ? 1000 : lv === 1 ? 240 : 10);
    };
    let best = null, bv = -1e18; for (const o of S.opts) { const v = score(o); if (v > bv) { bv = v; best = o; } }
    return ev('m', best.to);
  }
  if (S.phase === 'shop') {
    const st = here, free = st.props.filter(x => S.owner[x] === -1 && price(S, i, x) <= p.money);
    const keep = lv === 0 ? Math.floor(p.money * 0.6) : 500;
    const worthIt = x => { const pr = props[x], left = st.props.filter(y => S.owner[y] !== i).length; return pr.rate * 100 + Math.min(3000, pr.price / 100) + (pr.who === p.char ? 3000 : 0) + (st.props.every(y => S.owner[y] === -1 || S.owner[y] === i) ? 4000 / left : 0) + luck(S, 'b' + x) * (lv === 2 ? 100 : 5000); };
    const ok = free.filter(x => lv === 2 || p.money - price(S, i, x) >= keep).sort((a, b) => worthIt(b) - worthIt(a) || a - b);
    if (ok.length && (lv > 0 || luck(S, 'buy' + p.money) < 0.45)) return ev('b', ok[0]);
    if (lv > 0) {                                    // 買える物がなくなったら、増築する
      const up = st.props.filter(x => S.owner[x] === i && S.lv[x] < 2 && upCost(S, i, x) <= p.money - (lv === 2 ? 1500 : 4000)).sort((a, b) => props[b].rate - props[a].rate || a - b);
      if (up.length && !st.props.some(x => S.owner[x] === -1 && props[x].price <= p.money * 1.5)) return ev('u', up[0]);
      if (lvMax(S) > 2) { const hi = st.props.filter(x => S.owner[x] === i && S.lv[x] >= 2 && S.lv[x] < 4 && upCost(S, i, x) <= p.money * [0, 0.35, 0.6][lv]).sort((a, b) => upCost(S, i, a) - upCost(S, i, b) || a - b); if (hi.length && !st.props.some(x => S.owner[x] === -1 && props[x].price <= p.money * 1.5)) return ev('u', hi[0]); }
      if (canShop(S, p.at) && p.cards.length < 4 && p.money > 12000) { const l = shopCards(S, p.at).filter(c => cardPrice(S, i, c) <= p.money / 4); if (l.length) return ev('B', l[Math.floor(luck(S, 'B' + p.cards.length) * l.length)]); }
    }
    return ev('e');
  }
  if (S.phase === 'pick') {
    const a = S.ask, r = luck(S, 'k' + a.kind);
    if (a.kind === 'box') return ev('k', lv > 0 || r < 0.6 ? 0 : 1);
    if (a.kind === 'wish') return ev('k', props.some(x => S.owner[x.id] === i && S.lv[x.id] < 2 && x.price >= 20000) ? 2 : r < 0.6 ? 0 : 1);
    if (a.kind === 'chest') return ev('k', Math.floor(r * 3));
    if (a.kind === 'hl') { const safe = a.cur <= 4 || a.cur >= 10; if (a.n >= (lv === 0 ? 4 : 2) && !(safe && a.n < 4)) return ev('k', 2); if (a.n >= 1 && !safe && r < 0.5) return ev('k', 2); return ev('k', a.cur <= 7 ? 0 : 1); }
    if (a.kind === 'take') return ev('k', 0);
    if (a.kind === 'quiz') { const at = a.opts.indexOf(QUIZ[a.q].st); return ev('k', r < [0.4, 0.6, 0.85][lv] ? at : (at + 1 + Math.floor(luck(S, 'qz') * 2)) % 3); }
    return ev('k', 0);
  }
  if (S.phase === 'duel') {
    const a = S.ask, u = luck(S, 'd' + i + '/' + a.n);
    if (a.kind === 'num') { const w = a.hi - a.lo; return ev('d', a.lo + (w < 4 ? Math.floor(u * (w + 1)) : Math.round(w * (lv === 2 ? 0.35 + u * 0.3 : 0.1 + u * 0.8)))); }
    if (a.kind === 'near') return ev('d', Math.max(5, Math.min(70, a.x + Math.round((u + luck(S, 'e' + i) - 1) * [16, 10, 6][lv]))));
    if (a.kind === 'bomb') { const l = Array.from({ length: a.m }, (_, k) => k + 1).filter(k => !a.open.includes(k)); return ev('d', l[Math.floor(u * l.length)]); }
    if (a.kind === 'fast') { const at = a.opts.indexOf(QUIZ[a.q].st), ok = luck(S, 'f' + i + '/' + a.n) < [0.4, 0.6, 0.85][lv]; return ev('d', Math.round(250 + u * [900, 650, 400][lv]) * 4 + (ok ? at : (at + 1) % 3)); }
    if (a.kind === 'train') return ev('d', 1000 + Math.round((u - 0.5) * [160, 90, 50][lv]));
    return ev('d', Math.max(1, DUP - Math.floor(Math.log(1 - u) / Math.log([0.8, 0.65, 0.6][lv]))));   // 大きい数ほど よくえらぶ（いつも12をえらべば勝てる、にならない割合）
  }
  if (S.phase === 'game' && S.ask.kind === 'slot') { const u = luck(S, 'g'), c = [0.06, 0.13, 0.2][lv]; return ev('g', u < c ? 100 : u < 0.55 ? 60 : 20); }
  if (S.phase === 'game' && S.ask.kind === 'memo') return ev('g', 20 * Math.min(5, Math.floor(luck(S, 'g') * [3.4, 4.6, 6][lv])));
  if (S.phase === 'game') return ev('g', lv === 2 ? 55 + Math.floor(luck(S, 'g') * 46) : lv === 1 ? 35 + Math.floor(luck(S, 'g') * 62) : 5 + Math.floor(luck(S, 'g') * 60));
  return null;
}
function auto(S) {
  if (!S || S.phase === 'over') return null;
  if (S.phase === 'settle') { const i = S.seats.findIndex(p => (p.cpu || p.away) && !p.ok); return i >= 0 && S.seats.every(p => p.ok || p.cpu || p.away) ? [S.q, i, 'n'] : null; }
  if (S.phase === 'duel') { const bot = i => S.seats[i].cpu || S.seats[i].away, a = S.ask; if (TURN.includes(a.kind)) return bot(a.at) ? think(S, a.at) : null; if (a.who.some(i => !bot(i) && a.picks[i] == null)) return null; const i = a.who.find(i => a.picks[i] == null); return think(S, i); }
  const p = S.seats[S.turn]; return p.cpu || p.away ? think(S, S.turn) : null;
}

root.TETSU = { start, apply, auto, upgrade, live, shinExact, airSq, canFly, airList, canShop, routed, flyTo, ways, giants, minis, ownly, seasonal, canBus, busTo, comeback, lvMax, BIG, bigOn, bigSum, bigHas, bigMin, bigDiv, stake, duelOpen, DUP, QUIZ, VS, TURN, DIS, touches, think, options, tide, CARDS, CI, HAND, SKILL, STAMP_AT, CLUB, CLUB_NAME, clubLv, ISLE, FUKUI, fmt, assets, worth, value, income, yieldOf, rank, mono, price, upCost, cardPrice, cardSell, fare, shopCards, handMax, month, count, lvMul, sprint };
})(typeof window !== 'undefined' ? window : globalThis);
