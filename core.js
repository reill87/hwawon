// 뻥튀기 화원: 규칙. 화면은 모르고, 하루가 어떻게 흘러가는지만 안다.
// need: 할 일을 다 받은 날이 며칠이면 피는지 · water: 며칠에 한 번 목마른지 · zone: 물이 딱 좋은 높이
// sp: 그 식물만의 손길 · every: 며칠에 한 번 바라는지 · from: 얼마나 자라야 바라는지 · rest: 핀 뒤에는 며칠에 한 번 목마른지
export const KIND = {
  sun: { need: 4, water: 1, zone: [.58, .78], sp: 'turn', every: 1, from: 1, rest: 2 },
  cac: { need: 5, water: 3, zone: [.12, .24], sp: null, every: 0, from: 9, rest: 6 },
  fly: { need: 5, water: 1, zone: [.7, .88], sp: 'feed', every: 2, from: 2, rest: 2 },
  mor: { need: 4, water: 1, zone: [.5, .7], sp: 'wind', every: 1, from: 2, rest: 2 },
  mim: { need: 5, water: 2, zone: [.4, .58], sp: 'brush', every: 2, from: 2, rest: 3 },
  hyd: { need: 5, water: 1, zone: [.8, .97], sp: 'soil', every: 2, from: 1, rest: 2 },
};
export const ORDER = ['sun', 'cac', 'fly', 'mor', 'mim', 'hyd'];
const COME = { sun: 1, cac: 2, fly: 3, mor: 5, mim: 7, hyd: 9 };       // 씨앗이 오는 날. 키우는 화분이 넷이면 자리가 날 때까지 기다린다
export const SLOTS = 6, HANDS = 4;
const COLD = [6, 9, 12, 15];                                           // 찬바람 부는 날. 그 뒤로는 나흘에 한 번

export const isCold = d => COLD.includes(d) || (d > 15 && (d - 15) % 4 === 0);

export function fresh(seed) {
  return { v: 1, day: 1, seed: (seed || Date.now()) >>> 0, hands: HANDS, petals: 0, pots: [], flags: { turn2: 1 }, own: {}, use: {}, end: 0,
    weed: 0, spill: 0, n: { care: 0, good: 0 }, log: [], at: 0, t: 0 };
}
export function rnd(S) { S.seed = (Math.imul(S.seed, 1664525) + 1013904223) >>> 0; return S.seed / 4294967296; }

export const open = p => p.g >= KIND[p.k].need;                        // 다 피었는가
export const grown = S => S.pots.filter(open);
export const pot = (S, k) => S.pots.find(p => p.k === k);
export const on = (S, k) => { const p = pot(S, k); return !!p && open(p) && !p.rest; };   // 뻥이 힘을 쓰는 날인가
export const left = S => S.pots.reduce((a, p) => a + p.w.length, 0);
export const flowers = p => { const r = p.n ? p.good / p.n : 0; return r >= .75 ? 3 : r >= .45 ? 2 : 1; };

// 새 씨앗. 첫날엔 물만 바란다
export function plant(S, k) {
  const used = new Set(S.pots.map(p => p.slot)); let slot = [4, 3, 5, 1, 0, 2].find(i => !used.has(i));
  const p = { k, slot, g: 0, w: ['water'], dry: 0, sp: 0, tn: 0, n: 0, good: 0, bed: S.day, rest: 0, miss: 0, hue: 0, f: 0 };
  S.pots.push(p); return p;
}
export function coming(S) {                                             // 오늘 올 씨앗
  const k = ORDER.find(k => !pot(S, k)); if (!k) return null;
  return S.day >= COME[k] && S.pots.filter(p => !open(p)).length < 4 ? k : null;
}

// 아침. 무엇을 바라는지 정하고, 핀 꽃들이 힘을 쓴다. 화면이 보여 줄 일을 차례로 돌려준다
export function morning(S) {
  const d = S.day, ev = { cold: isCold(d), tomorrow: isCold(d + 1), power: [], petals: 0 };
  S.hands = HANDS;
  const L = S.pots, want = (p, k) => { if (!p.w.includes(k)) p.w.push(k); };
  for (const p of L) {
    const K = KIND[p.k], o = open(p), young = p.g < 1;
    p.w = p.w.filter(k => k !== 'cover');
    if (p.bed === d) continue;
    p.dry++; if (p.dry >= (o ? K.rest : K.water)) want(p, 'water');
    if (o) continue;
    if (!young) {
      if (K.sp && p.g >= K.from) { p.sp++; if (p.sp >= K.every || !p.met) { p.met = 1; want(p, K.sp); } }
      if (K.sp !== 'turn') { p.tn++; if (p.tn >= 3) want(p, 'turn'); }
      if (ev.cold) want(p, 'cover');
    }
  }
  // 벌레와 시든 잎은 손이 덜 가는 화분에 생긴다
  const pick = () => { const c = L.filter(p => !open(p) && p.g >= 2 && p.w.length < 3 && !p.w.includes('bug') && !p.w.includes('leaf')); return c.length ? c[Math.floor(rnd(S) * c.length)] : null; };
  if (d >= 4) { const n = d >= 8 ? 2 : 1; for (let i = 0; i < n; i++) { const p = pick(); if (p && (d === 4 || rnd(S) < .85)) want(p, 'bug'); } }
  if (d >= 5 && d % 2) { const p = pick(); if (p) want(p, 'leaf'); }

  // 핀 꽃들의 힘
  const drop = (by, k, list) => { const T = list.filter(p => p.w.includes(k)); for (const p of T) { p.w = p.w.filter(x => x !== k); done(p, k); } if (T.length) ev.power.push({ by, k, to: T.map(p => p.k) }); };
  if (on(S, 'mor')) { S.hands += 2; ev.power.push({ by: 'mor', k: 'hands', to: [] }); }
  if (on(S, 'sun')) drop('sun', 'turn', L);
  if (on(S, 'mim')) drop('mim', 'cover', L);
  if (on(S, 'fly')) drop('fly', 'bug', L);
  if (on(S, 'cac')) { const s = pot(S, 'cac').slot; drop('cac', 'water', L.filter(p => near(s, p.slot))); }
  for (const p of L) if (open(p) && !p.rest) ev.petals += p.f;
  if (on(S, 'hyd')) ev.petals *= 2;
  S.petals += ev.petals; if (ev.petals) S.got = (S.got || 0) + ev.petals;
  S.weed = Math.min(5, S.weed + .3);
  return ev;
}
export const near = (a, b) => a !== b && ((Math.floor(a / 3) === Math.floor(b / 3) && Math.abs(a - b) === 1) || Math.abs(a - b) === 3);   // 옆 화분, 위아래 화분

function done(p, k) { if (k === 'water') p.dry = 0; else if (k === 'turn') { p.tn = 0; if (KIND[p.k].sp === 'turn') p.sp = 0; } else if (k === KIND[p.k].sp) p.sp = 0; }

// 손길 한 번. good 이면 '딱!'
export function care(S, p, k, good) {
  if (S.hands <= 0 || !p.w.includes(k)) return false;
  S.hands--; p.w = p.w.filter(x => x !== k); done(p, k);
  if (!open(p)) { p.n++; if (good) p.good++; }
  S.n.care++; if (good) { S.n.good++; S.petals++; S.got = (S.got || 0) + 1; }
  return true;
}

// 밤. 할 일을 다 받은 화분만 자란다
export function night(S) {
  const out = [];
  for (const p of S.pots) {
    const ok = !p.w.length, was = p.g, o = open(p);
    if (o) { p.rest = ok ? 0 : 1; out.push({ p, grew: 0, rest: p.rest }); continue; }
    if (ok) { p.g++; p.miss = 0; } else p.miss++;
    const bloom = open(p); if (bloom) { p.f = flowers(p); p.w = []; p.dry = 0; p.bed = S.day + 1; }
    out.push({ p, grew: p.g - was, bloom });
  }
  S.day++;
  return out;
}
