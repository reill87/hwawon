// 뻥튀기 화원 3막부터: 큰 판의 규칙. 화면은 모른다. 판 하나는 땅 여섯, 땅마다 칸 몇 개
import { ITEM, PUFF, TOP } from './farm.js';
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export const MULT = [1, 3, 8, 20];                                       // 피기만 한 칸, 거대해진 땅, 한 번 더, 두 번 더
export function Rules(C) {
  const T = C.tiles, N = T.length, LOTS = C.lots.length, ids = [...Array(N).keys()], lotT = [...Array(LOTS)].map((_, l) => ids.filter(i => T[i].l === l)), PADS = C.pads.length;
  const near = (a, b) => a !== b && T[a].nb.includes(b), lot = (F, i) => F.lots[T[i].l];
  // 칸이 바라는 차례. 한 땅에 같은 식물이 자라도 칸마다 다른 데서 시작해서, 판이 여러 빛깔로 섞인다
  const pat = (F, i) => { const o = lot(F, i), p = C.FK[o.k].pat[Math.min(o.lv, 2)]; if (o.k === 'dan' && !o.lv) return p; const z = Math.floor(hash(F.seed % 997 + o.lv * 31, i * 17 + C.order.indexOf(o.k) * 7) * p.length); return p.slice(z) + p.slice(0, z); };
  const done = (F, i) => { const o = lot(F, i); return !!o && (!o.g || F.t[i] >= pat(F, i).length); };                     // 피어 있는 칸(징검다리)
  const want = (F, i) => { const o = lot(F, i); return o && o.g && F.t[i] < pat(F, i).length ? pat(F, i)[F.t[i]] : null; };
  const need = (F, j, w) => { const x = want(F, j); return !!x && x !== 'N' && (w === '*' || w === x); };
  const hop2 = i => { const s = new Set(T[i].nb); for (const j of T[i].nb) for (const q of T[j].nb) s.add(q); s.delete(i); return [...s]; };
  const rnd = F => { F.rs = (Math.imul(F.rs || F.seed || 7, 1664525) + 1013904223) >>> 0; return F.rs / 4294967296; }, some = (F, L, n) => { L = L.slice(); const o = []; while (L.length && o.length < n) o.push(L.splice(Math.floor(rnd(F) * L.length), 1)[0]); return o; };
  function fresh(o = {}) { return { v: 1, id: C.id, day: 1, seed: (o.seed || 1) >>> 0, hands: C.hands, t: Array(N).fill(0), lots: C.lots.map((q, l) => l === C.first ? { k: 'dan', lv: 0, g: 1 } : null), spot: Array(PADS).fill(null), lv: {}, woke: {}, seeds: ['dan'], base: o.base || 0, best: 0, now: 0, log: [], flags: {}, up: { hand: 0, reach: 0 }, n: { link: 0, long: 0, most: 0, loop: 0 } }; }
  const reach = F => C.reach + F.up.reach * 2, handsMax = F => C.hands + F.up.hand;

  // ---- 잇기
  function canAdd(F, path, i) {
    const o = lot(F, i); if (!o || path.includes(i) || path.length >= reach(F)) return false; const w = want(F, i); if (w === 'N') return false; if (!path.length) return true;
    const last = path[path.length - 1], lo = lot(F, last), jump = C.free || (done(F, last) && C.FK[lo.k].pw.a === 'jump'); if (!jump && !near(last, i)) return false; if (C.ok && !C.ok(path, i)) return false; if (!w) return true; const t = type(F, path); return !t || t === w;
  }
  function type(F, path) { let t = null; for (const i of path) { const w = want(F, i); if (w) t = w; else if (C.FK[lot(F, i).k].pw.a === 'mix') t = null; } return t; }
  const canLoop = (F, path) => !!C.loop && path.length >= 4 && (C.free || near(path[path.length - 1], path[0])) && !!type(F, path);
  // 핀 칸이 쓰는 힘이 닿는 칸
  function reachOf(F, i, k, big) { const p = C.FK[k].pw, w = p.w || '*'; let L; switch (p.a) { case 'near': L = big ? hop2(i) : T[i].nb; break; case 'near2': L = hop2(i); break; case 'row': L = T[i].row; break; case 'col': L = T[i].col; break; case 'all': L = ids; break; case 'far': return some(F, ids.filter(j => T[j].l !== T[i].l && need(F, j, w)), p.n + (big ? 1 : 0)); default: return []; } return L.filter(j => j !== i && need(F, j, w)); }
  function grower(F, ev, q, S) {
    return (i, by) => { const o = lot(F, i); if (!o || !want(F, i)) return false; F.t[i]++; ev.push({ t: 'grow', i, s: F.t[i], by }); if (done(F, i)) { ev.push({ t: 'bloom', i, k: o.k }); S.petals += C.pet || 1; if (q) q.push(() => burst(F, i, ev, q, S)); if (lotT[T[i].l].every(j => done(F, j))) giant(F, T[i].l, ev, q, S); } return true; };
  }
  // 땅의 칸이 다 피었다. 통째로 거대해지고, 둘레 칸이 함께 쑥 큰다
  function giant(F, l, ev, q, S) { const o = F.lots[l]; if (!o || !o.g) return; o.g = 0; o.lv++; const s = new Set(); for (const i of lotT[l]) for (const j of T[i].nb) if (T[j].l !== l && need(F, j, '*')) s.add(j); ev.push({ t: 'giant', l, k: o.k, lv: o.lv, to: [...s] }); const g = grower(F, ev, q, S); for (const j of s) g(j, 'giant'); }
  function burst(F, i, ev, q, S, big) { const o = lot(F, i); if (q && q.done.has(i)) return; if (q) q.done.add(i); const p = C.FK[o.k].pw; if (p.a === 'hand') { if (F.horn !== F.day) { F.horn = F.day; F.hands++; ev.push({ t: 'hand', i }); } return; } const L = reachOf(F, i, o.k, big); if (!L.length) return; ev.push({ t: 'burst', i, k: o.k, to: L }); const g = grower(F, ev, q, S); for (const j of L) g(j, i); }
  // 우리나라에서는 날마다 계절이 바뀐다. 그 계절이 좋아하는 것을 이으면 두 단계씩 큰다
  const season = F => C.season ? C.season[(F.day - 1) % 4] : null;
  function link(F, path, S, loop) {
    const ev = [], q = [], sw = season(F); q.done = new Set(); const p0 = S.petals, ty = type(F, path); F.hands--; F.n.link++; const g = grower(F, ev, q, S), was = path.map(i => done(F, i)), wake = k => { if (!F.spot[k] || F.woke[k] === F.day) return; F.woke[k] = F.day; act(F, k, ev, q, S); };
    path.forEach((i, n) => { if (was[n]) { ev.push({ t: 'pass', i }); q.push(() => burst(F, i, ev, q, S)); } else { g(i, 'path'); if (sw && ty === sw && need(F, i, '*')) g(i, 'season'); } if (n) { const k = C.cross(path[n - 1], i); if (k >= 0 && F.spot[k]) q.push(() => wake(k)); } }); ev.push({ t: 'go' });
    if (loop) { F.n.loop++; const L = ids.filter(j => !path.includes(j) && need(F, j, ty)); ev.push({ t: 'loop', to: L, w: ty }); for (const j of L) g(j, 'loop'); for (const k of C.inside(path)) if (F.spot[k]) q.push(() => wake(k)); }
    while (q.length) q.shift()(); if (C.echo) (F.today ||= []).push(loop ? [...path, path[0]] : path.slice()); const grew = ev.filter(e => e.t === 'grow').length; F.n.long = Math.max(F.n.long, path.length); F.n.most = Math.max(F.n.most, grew); return { ev, grew, petals: S.petals - p0 };
  }
  // 부탁. 사흘에 한 번쯤, 손님이 하루짜리 부탁을 한다. 못 들어줘도 잃는 것은 없다
  const ASK = { long: F => Math.min(reach(F), 5 + Math.floor(rnd(F) * 2) + (F.day > 12 ? 1 : 0)), many: F => Math.max(10, Math.min(60, Math.round((F.n.last || 10) * 1.05))), lots: F => Math.min(4, owned(F) - 1), loop: () => 1, item: F => Math.min(3, F.spot.filter(Boolean).length - 1), step: () => 3, bloom: F => 4 + Math.floor(rnd(F) * 2) };
  function ask(F) { F.ask = null; if (F.day < 3 || F.day % 3 || F.day % 4 === 0 || F.end) return null; const g = F.lots.filter(o => o && o.lv && !o.g).length, can = { long: 1, many: 1, lots: owned(F) > 3, loop: C.loop && F.n.loop > 1, item: C.id !== 'sea' && C.id !== 'star' && F.spot.filter(Boolean).length > 2, step: g > 1, bloom: 1 }, L = Object.keys(can).filter(k => can[k] && k !== F.asked), k = L[Math.floor(rnd(F) * L.length)]; F.asked = k; return F.ask = { k, n: ASK[k](F), p: 0, w: Math.floor(rnd(F) * 2) }; }
  // 줄 하나를 긋고 나서 부탁이 얼마나 찼는지 센다. 막 이뤘으면 1
  function heed(F, path, ev, loop, S) { const q = F.ask, grew = ev.filter(e => e.t === 'grow').length; F.n.day = (F.n.day || 0) + grew; if (!q || q.ok) return 0; const n = { long: () => Math.max(q.p, path.length), many: () => F.n.day, lots: () => Math.max(q.p, new Set(path.map(i => T[i].l)).size), loop: () => q.p + (loop ? 1 : 0), item: () => q.p + ev.filter(e => e.t === 'item').length, step: () => q.p + ev.filter(e => e.t === 'pass').length, bloom: () => q.p + ev.filter(e => e.t === 'bloom').length }[q.k](); q.p = Math.min(n, q.n); if (q.p < q.n) return 0; q.ok = 1; q.gift = Math.max(10, Math.round(income(F, F.now || F.base) * .4)); S.petals += q.gift; F.hands++; return 1; }
  // 깜짝 손님이 다녀간 칸이 한 단계 큰다
  function gift(F, L, S) { const ev = [], g = grower(F, ev, null, S); for (const i of L) if (want(F, i) && want(F, i) !== 'N') g(i, 'gift'); return ev; }
  // ---- 물건
  const lvl = (F, it) => F.lv[it] || 1;
  const d2 = C.d2 || ((t, p) => (t.u - p.u) ** 2 + (t.v - p.v) ** 2);
  function area(F, k, it) { const p = C.pads[k], by = L => L.slice().sort((a, b) => d2(T[a], p) - d2(T[b], p)), a = ITEM[it].a; if (a === 'all') return ids; if (a === 'least') return ids.filter(j => need(F, j, '*')).sort((x, y) => F.t[x] - F.t[y]).slice(0, 3); const A = by(ids); if (a === 'four' || a === 'best') return A.slice(0, 5); if (a === 'up') return by(ids.filter(j => T[j].v < p.v)).slice(0, 5); if (a === 'down') return by(ids.filter(j => T[j].v >= p.v)).slice(0, 5); if (a === 'rows') return A.slice(0, 8); if (a === 'below') return by(ids.filter(j => T[j].v > p.v && Math.abs(T[j].u - p.u) < 1.6)).slice(0, 8); return by(ids.filter(j => T[j].v < p.v && Math.abs(T[j].u - p.u) < 1.6)).slice(0, 8); }
  const tonight = (F, k, it) => ITEM[it].w ? area(F, k, it).filter(j => need(F, j, ITEM[it].w)) : [];
  function act(F, k, ev, q, S) { const it = F.spot[k], L = tonight(F, k, it); ev.push({ t: 'item', k, it, to: L }); if (!ITEM[it].w) S.petals += 2 * (C.pet || 1); const g = grower(F, ev, q, S); for (const j of L) g(j, 'item'); return L.length; }
  function night(F, S) {
    const ev = [], g = grower(F, ev, null, S); for (const i of ids) if (want(F, i) === 'N') g(i, 'night');
    for (let k = 0; k < PADS; k++) { const it = F.spot[k]; if (it && ITEM[it].w) for (let n = 0; n < lvl(F, it); n++) if (!act(F, k, ev, null, S) && n) { ev.pop(); break; } }
    // 거대해진 땅은 밤마다 저절로 힘을 쓴다. 칸마다 쓰는 게 아니라 땅마다 한 번
    F.lots.forEach((o, l) => { if (!o || !o.lv || o.g) return; const p = C.FK[o.k].pw; if (p.a === 'hand' || p.a === 'jump' || p.a === 'mix') return; const s = new Set(p.a === 'far' ? reachOf(F, lotT[l][0], o.k, true) : lotT[l].flatMap(i => reachOf(F, i, o.k, false))); const L = some(F, [...s], C.dream || 5); if (!L.length) return; ev.push({ t: 'dream', l, k: o.k, to: L }); for (const j of L) g(j, 'dream'); });
    if (C.echo) { F.echo = F.today || []; F.today = []; } F.day++; return ev;
  }
  // 시간의 나이테에서는 어제 그은 줄이 오늘 아침에 한 번 더 지나간다. 무엇을 바라든 한 단계 큰다
  function echo(F, S) { const ev = [], g = grower(F, ev, null, S), seen = new Set(); for (const p of F.echo || []) { ev.push({ t: 'trail', p }); for (const i of p) if (!seen.has(i) && need(F, i, '*')) { seen.add(i); g(i, 'echo'); } } F.echo = []; return ev; }
  // ---- 손님
  const atHome = (F, l) => !!F.lots[l] && C.FK[F.lots[l].k].home === l;                                  // 고향 땅에 심으면 손님이 더 온다
  const worth = (F, l) => { const o = F.lots[l]; if (!o) return 0; const v = C.FK[o.k].v * (atHome(F, l) ? 1.5 : 1); if (o.lv) return v * 4 * MULT[o.lv]; return v * 4 * lotT[l].filter(i => done(F, i)).length / lotT[l].length; };
  function guests(F, sp = F.spot) { const by = C.lots.map((_, l) => worth(F, l)), sum = by.reduce((a, b) => a + b, 0); let up = 0; for (let k = 0; k < PADS; k++) { const it = sp[k]; if (!it) continue; const I = ITEM[it]; if (I.v || I.p) up += (I.a === 'all' ? .1 : I.a === 'best' ? .08 : .06) * (1 + (lvl(F, it) - 1) * .5); } return { n: Math.round((F.base + sum) * (1 + up)), by, up }; }
  const income = (F, n) => Math.round(C.rate * (n / C.goal) ** .55);
  // 다음 씨앗이 오는 손님 수. 앞 무대에서 손님을 더 데려왔으면 앞쪽 문턱도 그만큼 높아진다
  const near2 = x => { const d = 10 ** (Math.floor(Math.log10(x)) - 1); return Math.round(x / d) * d; }, steps = F => C.step.map(([x, k]) => !x || !(F.base > C.from) ? [x, k] : [near2(x + (F.base - C.from) * Math.max(0, 1 - Math.log(x / C.from) / Math.log(C.goal / C.from))), k]);
  function morning(F, S) {
    const ec = C.echo ? echo(F, S) : null, g = guests(F); g.echo = ec; F.n.last = Math.max(F.n.day || 0, Math.round((F.n.last || 0) * .7)); F.n.day = 0; ask(F); F.now = g.n; F.still = g.n > F.best * 1.02 ? 0 : (F.still || 0) + 1; F.best = Math.max(F.best, g.n); F.hands = handsMax(F); g.petals = income(F, g.n); S.petals += g.petals; S.got = (S.got || 0) + g.petals; const nx = steps(F).find(([, k]) => !F.seeds.includes(k)); g.fresh = nx && (F.best >= nx[0] || F.still >= 3) ? [nx[1]] : []; if (g.fresh.length) { g.left = F.best < nx[0]; F.still = 0; } return g;
  }
  // ---- 꽃잎으로 하는 일
  const owned = F => F.lots.filter(Boolean).length, price = F => C.land[owned(F) - 1] || 0, landNext = F => C.lots.map((_, l) => l).filter(l => !F.lots[l]);   // 땅값은 산 순서대로 오른다. 어느 쪽으로 넓힐지는 마음대로
  function buy(F, S, l) { const c = price(F); if (F.lots[l] || S.petals < c) return false; S.petals -= c; plantLot(F, l, 'dan'); return true; }
  function plantLot(F, l, k) { F.lots[l] = { k, lv: 0, g: 1 }; for (const i of lotT[l]) F.t[i] = 0; }
  // 옮겨 심기: 두 땅의 식물을 맞바꾼다. 자란 만큼은 그대로 가져간다
  function move(F, a, b) { const fr = [a, b].map(l => { const L = lotT[l]; let n = 0, m = 0; for (const i of L) { n += F.t[i]; m += pat(F, i).length; } return n / m; }); [F.lots[a], F.lots[b]] = [F.lots[b], F.lots[a]]; [[a, fr[1]], [b, fr[0]]].forEach(([l, f]) => { const g = F.lots[l].g; for (const i of lotT[l]) { const n = pat(F, i).length; F.t[i] = g ? Math.min(n - 1, Math.round(n * f)) : n; } }); }
  const where = (F, k) => F.lots.findIndex(o => o && o.k === k), growCost = (F, l) => { const o = F.lots[l]; return o && !o.g && o.lv && o.lv < 3 ? Math.round(C.grow[o.lv - 1] * C.gx ** (C.order.indexOf(o.k) + 1) / 10) * 10 : 0; };
  function again(F, S, l) { const c = growCost(F, l), o = F.lots[l]; if (!c || S.petals < c) return false; S.petals -= c; o.g = 1; for (const i of lotT[l]) F.t[i] = 0; return true; }
  const puffCost = (F, it) => Math.round(PUFF[lvl(F, it)] * C.puff), puff = (F, S, it) => { const c = puffCost(F, it); if (lvl(F, it) >= TOP || S.petals < c) return false; S.petals -= c; F.lv[it] = lvl(F, it) + 1; return true; };
  const upCost = (F, w) => { const n = F.up[w], L = C.ups[w]; return L && n < L.length ? L[n] : 0; }, upgrade = (F, S, w) => { const c = upCost(F, w); if (!c || S.petals < c) return false; S.petals -= c; F.up[w]++; if (w === 'hand') F.hands++; return true; };
  const idle = F => !ids.some(i => { const w = want(F, i); return w && w !== 'N'; }), full = F => F.lots.every((o, l) => o && o.lv >= 1) && C.order.every(k => F.lots.some(o => o && o.k === k && o.lv)), won = F => F.best >= C.goal && full(F);
  return { C, N, LOTS, owned, atHome, PADS, T, lotT, near, lot, pat, done, want, need, fresh, reach, handsMax, canAdd, type, canLoop, reachOf, link, season, echo, ask, heed, gift, lvl, area, tonight, night, worth, guests, income, morning, price, landNext, buy, plantLot, move, where, growCost, again, puffCost, puff, upCost, upgrade, steps, idle, full, won, MULT };
}
