// 뻥튀기 화원 2막: 언덕 농원의 규칙. 화면은 모른다
// 세 칸씩 다섯 층짜리 계단밭. 0번이 맨 위 왼쪽, 14번이 맨 아래 오른쪽
export const COL = 3, ROW = 5, PLOTS = 15, SPOTS = 8, GOAL = 1000;
export const HANDS = 3, REACH = 6, TOP = 3;                              // 하루 손길, 한 번에 이을 수 있는 밭, 물건을 부풀릴 수 있는 만큼
// pat: 피기까지 바라는 것. W 물, S 해, M 거름, N 밤(하룻밤 지나면 됨) · v: 피면 아침마다 오는 손님
export const FK = {
  dan: { pat: 'WS', v: 1 }, sun: { pat: 'SWS', v: 4 }, cac: { pat: 'SSS', v: 4 }, tul: { pat: 'WNS', v: 8 }, fly: { pat: 'WMW', v: 9 }, bal: { pat: 'WSMS', v: 17 },
  mor: { pat: 'WMSW', v: 18 }, bam: { pat: 'WWWWW', v: 30 }, mim: { pat: 'SWMSM', v: 34 }, moo: { pat: 'SMSMN', v: 56 }, hyd: { pat: 'WWMWW', v: 62 }, pum: { pat: 'WMSWMSM', v: 120 },
};
// 손님이 이만큼 오면 새 씨앗이 온다
export const STEP = [[0, 'sun'], [0, 'cac'], [14, 'tul'], [28, 'fly'], [48, 'bal'], [80, 'mor'], [125, 'bam'], [185, 'mim'], [270, 'moo'], [390, 'hyd'], [560, 'pum']];
export const LAND = { 8: 12, 7: 15, 6: 18, 5: 28, 4: 34, 3: 40, 2: 60, 1: 72, 0: 85 };      // 땅값(꽃잎). 아래층부터 한 칸씩 올라간다
export const PUFF = [0, 30, 70];                                         // 물건 부풀리기 값

export const rc = i => [Math.floor(i / COL), i % COL];
export const near = (a, b) => { const [r, c] = rc(a), [q, d] = rc(b); return a !== b && Math.abs(r - q) <= 1 && Math.abs(c - d) <= 1; };
export const around = i => [...Array(PLOTS).keys()].filter(j => near(i, j));
// 꾸미기 자리 k: 밭 넷이 만나는 곳. 위 두 칸과 아래 두 칸
export const spotRC = k => [Math.floor(k / 2), k % 2];
export const four = k => { const [r, c] = spotRC(k), a = r * COL + c; return [a, a + 1, a + COL, a + COL + 1]; };
export const cross = (a, b) => { const [r, c] = rc(a), [q, d] = rc(b); return Math.abs(r - q) === 1 && Math.abs(c - d) === 1 ? Math.min(r, q) * 2 + Math.min(c, d) : -1; };   // 비스듬히 넘어간 자리
// 물건마다 짝이 하나씩 있다. 옆이나 위아래로 바로 붙은 받침돌에 놓이면 밤에 같이 논다
export const DUO = { moon: ['toy-radio', 'toy-frame'], surf: ['toy-chime', 'curtain-sea'], fruit: ['toy-bird', 'wall-check'], tea: ['curtain-lemon', 'pot-cup'], bub: ['wall-dots', 'wall-bloom'], shoe: ['pot-terra', 'pot-boot'], draw: ['toy-lights', 'wall-night'], feast: ['curtain-wine', 'pot-tile'], race: ['toy-cat', 'pot-stripe'] };
export const duoOf = it => Object.keys(DUO).find(d => DUO[d].includes(it)), mate = it => DUO[duoOf(it)].find(x => x !== it);
export const beside = k => { const [r, c] = spotRC(k); return [...Array(SPOTS).keys()].filter(j => { const [q, d] = spotRC(j); return Math.abs(r - q) + Math.abs(c - d) === 1; }); };
export const pairs = F => Object.entries(DUO).map(([d, [a, b]]) => [d, F.spot.indexOf(a), F.spot.indexOf(b)]).filter(([, a, b]) => a >= 0 && b >= 0 && beside(a).includes(b));
const rowOf = r => r < 0 || r >= ROW ? [] : [0, 1, 2].map(c => r * COL + c);
// 꾸민 물건이 하는 일. w: 무엇을 바라는 밭을(W S M, *는 아무거나), a: 어디를 · v: 손님을 얼마나 더, a: 어디에서
export const ITEM = {
  'pot-terra': { w: 'M', a: 'four' }, 'pot-stripe': { w: 'M', a: 'down' }, 'pot-tile': { v: .6, a: 'four' }, 'pot-cup': { w: 'W', a: 'rows' }, 'pot-boot': { w: '*', a: 'down' },
  'wall-check': { p: 1, a: 'four' }, 'wall-dots': { w: 'W', a: 'below' }, 'wall-bloom': { v: .3, a: 'above' }, 'wall-night': { w: 'S', a: 'above' },
  'curtain-lemon': { w: 'S', a: 'down' }, 'curtain-sea': { w: 'W', a: 'down' }, 'curtain-wine': { v: .1, a: 'all' },
  'toy-chime': { w: 'W', a: 'up' }, 'toy-lights': { w: 'S', a: 'four' }, 'toy-bird': { w: '*', a: 'least' }, 'toy-frame': { v: 1, a: 'best' }, 'toy-radio': { v: .25, a: 'rows' }, 'toy-cat': { w: '*', a: 'four' },
};
export function area(k, it, F) { // 물건 it 을 자리 k 에 놓으면 닿는 밭
  const [r, c] = spotRC(k), two = q => [q * COL + c, q * COL + c + 1], L = [];
  switch (ITEM[it].a) { case 'up': return rowOf(r); case 'down': return rowOf(r + 1); case 'rows': return [...rowOf(r), ...rowOf(r + 1)]; case 'below': for (let q = r + 1; q < ROW; q++) L.push(...two(q)); return L; case 'above': for (let q = r; q >= 0; q--) L.push(...two(q)); return L;
    case 'all': return [...Array(PLOTS).keys()]; case 'least': return F ? F.plots.map((p, j) => j).filter(j => need(F, j, '*')).sort((a, b) => F.plots[a].s / FK[F.plots[a].k].pat.length - F.plots[b].s / FK[F.plots[b].k].pat.length).slice(0, 2) : []; default: return four(k); }
}

export function fresh(seed) { return { v: 1, day: 1, seed: seed >>> 0, hands: HANDS, plots: Array.from({ length: PLOTS }, (_, i) => i >= 9 ? { k: 'dan', s: 0 } : null), spot: Array(SPOTS).fill(null), lv: {}, woke: {}, seeds: ['dan'], best: 0, now: 0, log: [], flags: {}, n: { link: 0, long: 0, bloom: 0, most: 0 } }; }
export const open = p => !!p && p.s >= FK[p.k].pat.length;
export const want = p => p && !open(p) ? FK[p.k].pat[p.s] : null;
const need = (F, j, w) => { const x = want(F.plots[j]); return !!x && x !== 'N' && (w === '*' || w === x); };
export const landNext = F => { for (let r = ROW - 1; r >= 0; r--) { const L = rowOf(r).filter(i => !F.plots[i]); if (L.length) return L; } return []; };
export const price = i => LAND[i] || 0;
export const lvl = (F, it) => F.lv[it] || 1;
export const spotOpen = (F, k) => four(k).filter(j => F.plots[j]).length >= 2;

// 이을 수 있는가. path 는 밭 번호들
export function canAdd(F, path, i) {
  const p = F.plots[i]; if (!p || path.includes(i) || path.length >= REACH) return false; const w = want(p); if (w === 'N') return false; if (!path.length) return true;
  const last = path[path.length - 1], lp = F.plots[last], jump = open(lp) && lp.k === 'mim'; if (!jump && !near(last, i)) return false;
  if (open(p)) return true; const t = type(F, path); return !t || t === w;
}
export function type(F, path) { let t = null; for (const i of path) { const p = F.plots[i]; if (open(p)) { if (p.k === 'hyd') t = null; } else t = want(p); } return t; }

// 한 번 잇기. 무슨 일이 차례로 일어나는지 돌려준다
export function link(F, path, S) {
  const ev = [], done = new Set(), q = []; let grew = 0, petals = 0; F.hands--; F.n.link++;
  const grow = (i, by) => { const p = F.plots[i]; if (!p || open(p) || want(p) === 'N') return; p.s++; grew++; ev.push({ t: 'grow', i, s: p.s, by }); if (open(p)) { ev.push({ t: 'bloom', i, k: p.k }); F.n.bloom++; petals++; q.push([burst, i]); } };
  const wake = k => { if (!F.spot[k] || F.woke[k] === F.day) return; F.woke[k] = F.day; const it = F.spot[k], I = ITEM[it]; if (I.w) act(F, k, j => grow(j, 'item'), ev); else { petals += 2; ev.push({ t: 'item', k, it, to: [], all: area(k, it, F), petal: 2 }); } };
  const burst = i => { if (done.has(i)) return; done.add(i); const p = F.plots[i], hit = w => around(i).filter(j => need(F, j, w)); let L = null;
    if (p.k === 'sun') L = hit('S'); else if (p.k === 'cac') L = hit('W'); else if (p.k === 'fly') L = hit('M');
    else if (p.k === 'bal') L = rowOf(rc(i)[0]).filter(j => j !== i && need(F, j, '*')); else if (p.k === 'bam') L = [0, 1, 2, 3, 4].map(r => r * COL + i % COL).filter(j => j !== i && need(F, j, '*'));
    else if (p.k === 'mor') { if (F.horn !== F.day) { F.horn = F.day; F.hands++; ev.push({ t: 'hand', i }); } return; }
    else if (p.k === 'tul') { const K = [...Array(SPOTS).keys()].filter(k => F.spot[k] && F.woke[k] !== F.day && four(k).includes(i)); if (K.length) { ev.push({ t: 'winter', i, spots: K }); for (const k of K) wake(k); } return; }
    if (L && L.length) { ev.push({ t: 'burst', i, k: p.k, to: L }); for (const j of L) grow(j, i); } };
  const P = path.slice(), was = P.map(i => open(F.plots[i]));
  P.forEach((i, n) => { if (was[n]) { ev.push({ t: 'pass', i }); q.push([burst, i]); if (F.plots[i].k === 'dan') petals++; } else grow(i, 'path'); if (n) { const k = cross(P[n - 1], i); if (k >= 0 && F.spot[k]) q.push([wake, k]); } });
  ev.push({ t: 'go' }); while (q.length) { const [f, x] = q.shift(); f(x); }
  F.n.long = Math.max(F.n.long, P.length); F.n.most = Math.max(F.n.most, grew); S.petals += petals; if (petals) ev.push({ t: 'petal', n: petals }); return { ev, grew, petals };
}
// 꾸민 물건 하나가 움직인다
function act(F, k, grow, ev) { const it = F.spot[k], I = ITEM[it], A = area(k, it, F).filter(j => F.plots[j]), L = A.filter(j => need(F, j, I.w)); ev.push({ t: 'item', k, it, to: L, all: A }); for (const j of L) grow(j); return L.length; }
// 손길로 자랄 밭이 하나도 없는가
export const idle = F => !F.plots.some(p => { const w = want(p); return w && w !== 'N'; });
// 오늘 밤 이 물건이 키울 밭
export const tonight = (F, k, it) => ITEM[it].w ? area(k, it, F).filter(j => need(F, j, ITEM[it].w)) : [];
// 밤: 밤을 기다리던 밭이 자라고, 꾸민 물건이 살아나고, 달맞이꽃 둘레가 자란다
export function night(F, S) {
  const ev = []; const grow = (i, by) => { const p = F.plots[i]; if (!p || open(p)) return; p.s++; ev.push({ t: 'grow', i, s: p.s, by }); if (open(p)) { ev.push({ t: 'bloom', i, k: p.k }); F.n.bloom++; S.petals++; } };
  F.plots.forEach((p, i) => { if (want(p) === 'N') grow(i, 'night'); }); F.plots.forEach((p, i) => { if (p && !open(p) && p.k === 'bam' && p.s > 0) grow(i, 'bam'); });
  for (let k = 0; k < SPOTS; k++) { const it = F.spot[k]; if (it && ITEM[it].w) for (let n = 0; n < lvl(F, it); n++) if (!act(F, k, j => grow(j, 'item'), ev) && n) { ev.pop(); break; } }
  F.plots.forEach((p, i) => { if (open(p) && p.k === 'moo') { const L = around(i).filter(j => need(F, j, '*')); if (L.length) { ev.push({ t: 'moon', i, to: L }); for (const j of L) grow(j, 'moon'); } } });
  F.day++; return ev;
}
// 아침: 손님을 센다
export function guests(F, sp = F.spot) {
  const by = F.plots.map(p => open(p) ? FK[p.k].v : 0), sum = by.reduce((a, b) => a + b, 0), why = []; let extra = 0, petal = 0;
  for (let k = 0; k < SPOTS; k++) { const it = sp[k]; if (!it) continue; const I = ITEM[it], A = area(k, it, F); let n = 0; if (I.p) petal += A.filter(j => by[j]).length * lvl(F, it); if (I.v) n = I.a === 'best' ? Math.max(...A.map(j => by[j])) : A.reduce((a, j) => a + by[j], 0) * I.v; n = Math.round(n * (1 + (lvl(F, it) - 1) * .6)); if (n) why.push([k, n]); extra += n; }
  return { n: sum + extra, by, why, petal };
}
export function morning(F, S) {
  const g = guests(F); F.now = g.n; F.still = g.n > F.best ? 0 : (F.still || 0) + 1; F.best = Math.max(F.best, g.n); F.hands = HANDS; g.petals = Math.round(g.n ** .67) + g.petal; S.petals += g.petals; S.got = (S.got || 0) + g.petals; g.fresh = STEP.filter(([v, k]) => F.best >= v && !F.seeds.includes(k)).map(x => x[1]).slice(0, F.day <= 2 ? 2 : 1);
  if (!g.fresh.length && F.still >= 2) { const n = STEP.find(([, k]) => !F.seeds.includes(k)); if (n) { g.fresh = [n[1]]; g.left = 1; } } if (g.fresh.length) F.still = 0; return g;   // 이틀 내리 손님이 안 늘면 손님이 씨앗을 흘리고 간다

}
export const plantAt = (F, i, k) => { F.plots[i] = { k, s: 0 }; };
export const buy = (F, S, i) => { const c = price(i); if (F.plots[i] || S.petals < c || !landNext(F).includes(i)) return false; S.petals -= c; F.plots[i] = { k: 'dan', s: 0 }; return true; };
export const puff = (F, S, it) => { const l = lvl(F, it), c = PUFF[l]; if (l >= TOP || S.petals < c) return false; S.petals -= c; F.lv[it] = l + 1; return true; };
