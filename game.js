// 뻥튀기 화원: 흐름. 아침 → 돌보기 → 밤 → 쑥. 뻥이 하나씩 진짜가 된다
import { T, v, lerp, cl, sm, back, hash } from './gfx.js';
import { Stage, SLOT, SOIL, DESK, still } from './scene.js';
import * as C from './core.js';
import { INFO, DO, TALK, CHAT, CHAT2, SHOP, BOAST } from './data.js';
import { Care, showWants, wantsTick, foldTick } from './care.js';
import { potLook, prop, PAPER, CURTAIN } from './decor.js';
import { $, el, ico, num, numm, ro } from './ui.js';
import { Snd } from './snd.js';
import { Store } from './store.js';
import { act2 } from './act2.js';
import { INFO2, GIFT } from './data2.js';
import { make } from './plants2.js';

const G = { mode: 'title', S: null, st: null, disp: {}, speed: 1, timers: [], tw: [], tok: 0, dayTo: .34, draw: true };
let S = null, st = null, care = null, A2 = null, A3 = null, X0 = null;
const BIG = { val: '골짜기', sea: '바다', kor: '우리나라', earth: '지구', age: '시간', star: '우주' };                                    // 언덕 다음 무대들. 거기까지 간 사람만 따로 불러온다
const need3 = async () => { for (let i = 0; !A3; i++) { try { const m = await import('./act3.js'); if (!A3) { A3 = G.A3 = m.act3(X0); A3.load(S); } } catch (e) { if (i > 3) throw e; await new Promise(r => setTimeout(r, 900 * (i + 1))); } } return A3; };
const KD = C.KIND, need = k => KD[k].need, HOME = v(-1.25, DESK, 1.35), PET = ['#ffb0cf', '#ffd76a', '#c4b5ff', '#ffffff', '#ff9d7a'];

// ---- 때: 게임 안의 시간으로만 흐른다
G.wait = s => new Promise(r => G.timers.push({ t: s, r }));
G.tween = (d, f) => new Promise(r => { if (still && d > .5) d = .35; G.tw.push({ t: 0, d, f, r }); });
function step(dt) {
  dt *= G.speed; const L = G.timers; G.timers = []; for (const q of L) { q.t -= dt; if (q.t <= 0) q.r(); else G.timers.push(q); }
  const W = G.tw; G.tw = []; for (const q of W) { q.t += dt; const k = Math.min(1, q.t / q.d); q.f(k); if (k >= 1) q.r(); else G.tw.push(q); }
  if (typing) typeTick(dt); if (G.swap && st.pots[G.swap] && !st.pots[G.swap].hop) st.pots[G.swap].hop = 1; care.tick(dt); for (const p of Object.values(st.pots)) { wantsTick(st, p, dt, st.t); foldTick(st, p, dt); }
  if (G.auto) { st.day += (G.dayTo - st.day) * Math.min(1, dt * 1.2); const f = !st.out && st.pots.sun && C.on(S, 'sun') && S.flags.b_sun ? 1 : 0; st.follow = lerp(st.follow || 0, f, Math.min(1, dt * 2)); const x = f ? SLOT(st.pots.sun.slot).x * .78 : lerp(-1.95, 1.95, cl((st.day - .3) / .42)); st.sunX += (x - st.sunX) * Math.min(1, dt * 2.2); }
  st.tick(dt); A2.tick(dt); if (A3) A3.tick(dt); if (G.mode === 'shelf') { place(); chat(dt); } if (S && G.mode !== 'title') S.t += dt / G.speed;
}
let lastT = 0, slow = 0, frames = 0;
function loop(now) { requestAnimationFrame(loop); if (!G.draw) return; const raw = (now - lastT) / 1000; lastT = now; if (raw > 1) return; step(Math.min(.05, raw)); st.draw(); frames++; if (frames > 40) { slow = lerp(slow, raw, .04); if (slow > .03 && st.PR > 1.1 && frames > 120) { st.PR = Math.max(1, st.PR - .35); st.R.setPixelRatio(st.PR); frames = 60; slow = .016; } } }

function mode(m) { G.mode = m; document.body.dataset.m = m; $('#title').hidden = m !== 'title'; if (m !== 'shelf' && m !== 'farm' && m !== 'fdeco') $('#say').hidden = true; if (m === 'shelf') $('#say').classList.remove('r'); }
const save = () => Store.save(S), buzz = n => { try { Snd.fx && navigator.vibrate && navigator.vibrate(n); } catch { } };
const visG = p => C.open(p) ? (S.flags['b_' + p.k] ? 1 : .8) : Math.min(.8, p.g / need(p.k));
const isUp = k => S.pots.some(p => p.k === k && C.open(p)) && S.flags['b_' + k];

// ---- 화면 갱신
function sync(now) {
  for (const p of S.pots) { let q = st.pots[p.k]; if (!q) q = st.addPot(p.k, p.slot); if (q.slot !== p.slot) st.movePot(p.k, p.slot); st.shape(p.k, { g: visG(p), n: p.f || 1, hue: p.hue || 0 }); showWants(st, q, { ...p, day: S.day, w: G.disp[p.k] || p.w }, now); }
  weed(); Snd.band = [...C.ORDER.filter(isUp), ...(S.end ? ['dan'] : [])];
}
const weed = () => { if (!S.end && !G.fin) st.weed.shape({ g: cl(.1 + S.day * .024 + S.spill * .02, 0, .54), puff: 0 }); };
function hud() {
  $('#dayn').innerHTML = `${S.day}일째${C.isCold(S.day) ? ico('cold', 22) : ''}`; $('#pet').innerHTML = `${ico('petal', 22)}<b>${num(S.petals)}</b>`; hands();
  const dot = !S.flags.deco && S.flags.shop ? '<i class="dot"></i>' : ''; $('#b-deco').innerHTML = ico('paint', 27) + '꾸미기' + dot; $('#b-book').innerHTML = ico('book', 27) + '수첩'; $('#b-end').innerHTML = S.farm ? ico('sprout', 26) + ro(BIG[S.where] || '농원') : ico('moon', 26) + '하루 마치기'; $('#hands').style.visibility = S.farm ? 'hidden' : ''; $('#b-deco').style.visibility = S.flags.shop ? '' : 'hidden'; $('#b-book').style.visibility = S.day > 1 ? '' : 'hidden';
}
const maxH = () => C.HANDS + (C.on(S, 'mor') && S.flags.b_mor ? 2 : 0);
function hands(fresh) { const n = Math.max(maxH(), S.hands), H = i => `<svg class="i ${i < S.hands ? '' : 'off'} ${fresh && i >= C.HANDS ? 'new' : ''}"`; const row = [...Array(n)].map((_, i) => ico('hand', 27).replace('<svg class="i"', H(i))).join(''); $('#hands').innerHTML = '<span>손길</span>' + row; $('#chand').innerHTML = row; const L = C.left(S); $('#b-end').classList.toggle('glow', S.hands <= 0 || L === 0); }
function tags() {
  const B = $('#tags'); B.innerHTML = ''; if (G.mode !== 'shelf') return;
  for (const p of S.pots) { const w = G.disp[p.k] || p.w, o = C.open(p); if (o && !w.length && !G.swap) continue; const b = el('button', 'tag', w.length ? w.map(k => ico(k, 22)).join('') : ico(o ? 'petal' : 'ok', 22)); b.type = 'button'; b.dataset.k = p.k; b.setAttribute('aria-label', name(p) + ', ' + (w.length ? w.map(k => DO[k].name).join(', ') : '오늘 밤에 자라요')); if (w.length) b.classList.add(S.hands > 0 ? 'can' : 'no'); else b.classList.add('ok'); if (!o) b.insertAdjacentHTML('beforeend', `<i class="gr"><b style="width:${p.g / need(p.k) * 100}%"></b></i>`); if (G.swap === p.k) b.classList.add('pick'); B.append(b); }
  place();
}
function place() { for (const b of $('#tags').children) { const p = st.pots[b.dataset.k]; if (!p) continue; const q = st.project(p.g.position.clone().add(v(0, -.1, .76))); b.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-30%)`; } const s = $('#say'); if (!s.hidden) { const q = st.project(st.sp.g.position.clone().add(v(.48, .42, 0))); s.style.left = q.x + 'px'; s.style.top = q.y + 'px'; } }
const name = p => p.g > 0 ? INFO[p.k].name : '아직 모르는 씨앗';

G.pop = (t, q, c = '') => { const e = el('span', 'pop ' + c, t); e.style.left = cl(q.x, 60, st.W - 60) + 'px'; e.style.top = Math.max(60, q.y) + 'px'; $('#pops').append(e); setTimeout(() => e.remove(), 950); };
function petalFly(q, n) { const T0 = $('#pet').getBoundingClientRect(); for (let i = 0; i < Math.min(n, 9); i++) { const e = el('span', 'fly', ico('petal', 22)); e.style.left = q.x + (i % 3 - 1) * 16 + 'px'; e.style.top = q.y + (i % 2) * 14 + 'px'; $('#pops').append(e); setTimeout(() => { e.style.transform = `translate(${T0.left + 20 - q.x}px,${T0.top + 18 - q.y}px)`; }, 20 + i * 45); setTimeout(() => { e.remove(); $('#pet b').textContent = num(S.petals); const P = $('#pet'); P.classList.remove('up'); void P.offsetWidth; P.classList.add('up'); }, 740 + i * 45); } }
function big(h, s = 2.4) { const B = $('#big'); B.innerHTML = h; return G.wait(s).then(() => { if (B.innerHTML === h || true) B.innerHTML = ''; }); }
function say(t, m = 'talk', s = 3.2) { const e = $('#say'); e.textContent = t; e.hidden = false; st.sp.set(m); st.sp.talk = .7; const k = ++G.sayK || (G.sayK = 1); G.wait(s).then(() => { if (G.sayK === k) { e.hidden = true; if (G.mode === 'shelf' || G.mode === 'farm') st.sp.set('smile'); } }); }
let chatT = 12; function chat(dt) { chatT -= dt; if (chatT > 0 || !$('#say').hidden) return; chatT = 16 + Math.random() * 12; const L = S.end ? CHAT2 : CHAT; if (S.day > 1) say(L[Math.floor(Math.random() * L.length)], 'smile'); }

// ---- 이야기: 한 줄씩, 누르면 넘어간다
let typing = null;
function typeTick(dt) { const q = typing; q.t += dt * 30; const n = Math.min(q.s.length, Math.floor(q.t)); if (n > q.n) { if (n % 2 === 0) Snd.voice(q.s[n - 1], q.m); q.n = n; q.p.textContent = q.s.slice(0, n); q.w.talk = .16; } if (n >= q.s.length) typing = null; }
const cam = c => { const h = st.perch; st.frame(c || { x: h.x + (h.x < 0 ? .65 : -.65), y0: h.y - 1.55, y1: h.y + 1.2, w: 3.1, z: h.z, up: st.B ? st.B.space ? .02 : .14 : .1, top: 44, bot: 218 }); };
async function talk(lines, o = {}) {
  mode('talk'); const B = $('#talk'), P = $('p', B), N = $('button', B); st.sp.g.visible = true; st.spS = 1;
  if (st.out) { if (!o.cam) st.spTo.copy(st.perch); cam(o.cam); } else if (o.at) { const s = SLOT(st.pots[o.at].slot), sd = s.x > .5 ? -1 : 1; st.spTo.set(s.x + sd * 1.1, s.y + SOIL - .05, .9); st.spS = .9; st.close(o.at, { top: 60, bot: 210, w: 3.3 }); } else if (o.weed) { st.spTo.set(-1.72, DESK, .25); st.frame({ x: -2.2, y0: DESK - .15, y1: DESK + 1.75, w: 2.3, top: 50, bot: 215, up: .2 }); } else { st.spTo.copy(HOME); st.frame({ x: HOME.x, y0: DESK - .2, y1: DESK + 2.1, w: 2.6, top: 50, bot: 215, up: .16 }); }
  await G.wait(o.d ?? .45);
  for (const [m, s, r, by] of lines) {
    const w = by && G.guest ? G.guest : st.sp; $('.n', B).textContent = by ? G.guestName || '조사관' : '허풍이'; B.hidden = false; w.set(m); if (o.puff) w.pTo = o.puff; w.jump(m === 'wow' ? .5 : m === 'brag' ? .28 : .14); if (m === 'brag') Snd.tone(300, 0, .3, .06, { to: 760, w: 'triangle' }); if (m === 'shy' || m === 'sorry') Snd.tone(420, 0, .25, .045, { to: 240, w: 'triangle' });
    N.textContent = r || '다음'; P.textContent = ''; typing = { s, m, n: 0, t: 0, p: P, w };
    await new Promise(res => { G.next = () => { if (typing) { typing = null; P.textContent = s; return; } G.next = null; Snd.tap(); res(); }; });
  }
  B.hidden = true; G.next = null;
}
$('#talk').addEventListener('click', () => { G.next && G.next(); });

// ---- 아침
async function dawn() {
  const ev = C.morning(S), F = S.flags; S.phase = 'day'; S.t0 = S.t; const q = S.q = []; G.disp = {}; for (const p of S.pots) G.disp[p.k] = [...p.w]; for (const x of ev.power) for (const k of x.to) G.disp[k].push(x.k);
  for (const p of S.pots) if (C.open(p) && !F['b_' + p.k]) q.push('bloom:' + p.k); for (const p of S.pots) if (p.g === 1 && !F['m_' + p.k]) q.push('meet:' + p.k);
  const n = C.grown(S).length; if (n >= 2 && !F.mine && q.length < 2) q.push('mine'); else if (n >= 4 && !F.weed && q.length < 2) q.push('weed');
  const k = C.coming(S); if (k) q.push('seed:' + k); if (n === 6 && !S.end) q.push('end'); S.w0 = C.left(S); S.acts = []; save();
  for (const p of Object.values(st.pots)) { if (p.covered) { p.covered = 0; p.dome.visible = false; } if (p.shut) { p.shut = 0; st.shape('fly', { shut: 0 }); } } sync(); hud(); $('#pet b').textContent = S.petals - ev.petals;
  G.ev = ev; G.auto = false; const c0 = st.cold; await G.tween(1.5, k => { st.day = lerp(.08, .32, k); st.cold = lerp(c0, ev.cold ? 1 : 0, k); }); G.dayTo = .34; G.auto = true; Snd.mood = Snd.mood === 'night' ? 'day' : Snd.mood;
  await runQ(true);
}
async function runQ(first) {
  while (S.q[0] && S.q[0].startsWith('bloom')) { await SC.bloom(S.q[0].split(':')[1]); S.q.shift(); save(); }
  if (first && G.ev) { mode('dawn'); st.home(); for (const x of G.ev.power) if (S.flags['b_' + x.by]) await power(x); if (G.ev.petals) await rain(G.ev.petals); } G.disp = {}; sync(); hud();
  while (S.q.length) { const [t, k] = S.q[0].split(':'); await SC[t](k); S.q.shift(); save(); }
  await idle(true);
}
async function idle(fresh) {
  if (G.pend) { const g = G.pend; G.pend = null; mode('shelf'); adopt(g); Store.took(); return; }
  if (S.end && !S.farm && fresh) { for (const p of S.pots) p.w = []; return A2.first(S); }
  G.speed = 1; G.auto = true; G.disp = {}; mode('shelf'); st.home(); st.spTo.copy(HOME); st.spS = 1; st.sp.set('smile'); st.sp.lookY = .25; sync(); hud(); tags(); chatT = 9; const F = S.flags;
  const guide = S.day === 1 && !F.first; $('#b-end').style.visibility = guide ? 'hidden' : ''; if (guide) say('화분을 눌러서 물을 줘!', 'talk', 60);   // 첫날엔 할 일 하나만 보여 준다
  if (!fresh) return; const L = C.left(S);
  if (C.isCold(S.day) && S.pots.some(p => p.w.includes('cover'))) { if (!F.cold) { F.cold = 1; await talk(TALK.cold); return idle(); } say('찬바람이야. 덮개를 씌워 줘!', 'sad'); }
  else if (L > S.hands && !F.busy && S.day > 3) { F.busy = 1; await talk(TALK.busy); return idle(); } else if (S.petals >= 12 && !F.shop) { F.shop = 1; await talk(TALK.shop); return idle(); }
  else if (C.isCold(S.day + 1) && !(C.on(S, 'mim'))) say('내일은 찬바람이 분대.', 'talk');
  save();
}

// ---- 핀 꽃이 아침마다 부리는 힘
const src = (k, y = .8) => SLOT(st.pots[k].slot).add(v(0, SOIL + y, .2));
async function power(x) {
  const off = k => { for (const t of x.to) if (G.disp[t]) G.disp[t] = G.disp[t].filter(w => w !== k); sync(); };
  if (x.k === 'turn') { Snd.seq([72, 76, 79], .06, .07); await G.wait(.25); off('turn'); for (const t of x.to) { st.puff('star', src(t), 8, { c: ['#ffd84a', '#fff2b0'], sp: 1.2, g: .3, life: .7, s: .06 }); } await G.wait(.45); }
  if (x.k === 'water') { arcs(x.to); await G.wait(.6); off('water'); await G.wait(.25); }
  if (x.k === 'bug') { for (const t of x.to) { const p = st.pots[t], f = st.pots.fly; for (const b of [...(p.bugs || [])]) st.puff('dust', b.getWorldPosition(v()), 4, { c: ['#9a4fb5'], sp: .8, g: 0, life: .4, s: .03 }); snapAll(f, 2); } off('bug'); Snd.snap(); await G.wait(.4); }
  if (x.k === 'cover') { await duck(.55); off('cover'); }
  if (x.k === 'hands') { Snd.horn(72, 0, .16); Snd.horn(79, .17, .4); st.wiggle('mor', 1.5); await G.wait(.35); hands(true); }
}
function arcs(to) { const a = src('cac', .95); Snd.splash(); st.wiggle('cac', 1.4); for (const t of to) { const b = SLOT(st.pots[t].slot).add(v(0, SOIL, .15)); for (let i = 0; i < 20; i++) { const tm = .55 + i * .008, d = b.clone().sub(a); st.fx.drop.L.push({ p: a.clone(), v: v(d.x / tm + (Math.random() - .5) * .25, d.y / tm + .5 * 8 * tm, d.z / tm), g: 8, l: -i * .012, L: tm, s: .05, c: '#ffffff', a: 0, w: 0 }); } } }
function snapAll(p, n = 7) { for (let i = 0; i < n; i++) p.plant.snap[(i + 1) % 7] = 1; st.shape('fly', {}); G.tween(.7, k => { for (let i = 0; i < 7; i++) p.plant.snap[i] = Math.min(p.plant.snap[i], 1 - sm(.4, 1, k)); st.shape('fly', {}); }); }
async function duck(d) { Snd.wind(.7); const P = Object.values(st.pots); if (st.pots.mim) { (st.pots.mim.foldTo ??= new Array(14).fill(0)).fill(1); } await G.tween(.22, k => P.forEach(p => { p.body.scale.set(1 + .1 * k, 1 - .3 * k, 1 + .1 * k); })); await G.wait(d); G.tween(.5, k => P.forEach(p => { const e = back(k); p.body.scale.set(1.1 - .1 * e, .7 + .3 * e, 1.1 - .1 * e); })); await G.wait(.3); if (st.pots.mim) st.pots.mim.foldTo.fill(0); }
async function rain(n) { const L = S.pots.filter(p => isUp(p.k)); for (const p of L) st.puff('petal', src(p.k, 1), 5, { c: PET, sp: .9, g: .9, drag: 1.1, sway: 1.4, life: 1.6, s: .13 }); for (let i = 0; i < Math.min(8, n); i++) Snd.petal(i); if (L.length) petalFly(st.project(src(L[0].k)), n); await G.wait(.7); }

// ---- 장면들
const SC = {
  async meet(k) { S.flags['m_' + k] = 1; const p = st.pots[k]; await talkAfter(k, `${INFO[k].sprout}`, TALK.meet[k]); },
  async seed(k) {
    if (!C.pot(S, k)) { if (TALK.seed[k]) await talk(TALK.seed[k]); C.plant(S, k); save(); }
    mode('dawn'); const c = C.pot(S, k); st.home(); const p = st.addPot(k, c.slot), y = p.g.position.y; Snd.seed(); await G.tween(.5, q => { p.g.position.y = y + (1 - back(q)) * 1.6; p.g.scale.setScalar(.6 + .4 * back(q)); }); p.g.position.y = y; p.g.scale.setScalar(1); st.puff('dust', p.g.position.clone().add(v(0, .1, .5)), 10, { c: '#e8d3b0', sp: 1, g: 1, life: .5, s: .04 }); sync(true); await G.wait(.35);
  },
  async bloom(k) {
    const p = st.pots[k], c = C.pot(S, k); Snd.mood = 'hush'; mode('dawn'); st.shape(k, { g: .8, n: c.f }); st.close(k, { top: 120, bot: 170, w: 2.9, ease: 3 }); st.spTo.set(9, 3, 2); await G.wait(1.0);
    Snd.bloom(); const pt = src(k, .9); await G.tween(still ? .4 : 2.3, q => { st.shape(k, { g: .8 + .2 * sm(0, 1, q) }); if (Math.random() < .3) st.puff('star', pt, 1, { c: PET, sp: 1.4, g: -.1, life: 1, s: .08, r: .8 }); }); p.hop = 1; st.puff('petal', pt, 26, { c: PET, sp: 2, g: 1, drag: 1.3, sway: 1.6, life: 2.4, s: .13 });
    big(`<div>${INFO[k].name}</div><small>${c.f}송이 피었어요</small>`, 1.9); await G.wait(1.9); await talk(TALK.bloom[k][0], { at: k, d: .2 }); mode('dawn'); await TRUTH[k](); S.flags['b_' + k] = 1; Snd.band = C.ORDER.filter(isUp);
    await talk(TALK.bloom[k][1], { at: k, d: .1 }); Snd.mood = 'day'; await reward(k);
  },
  async mine() { S.flags.mine = 1; await talk(TALK.mine); },
  async weed() { S.flags.weed = 1; await talk(TALK.weed, { weed: 1 }); },
  async end() { await finale(); },
};
async function talkAfter(k, title, lines) { mode('dawn'); st.close(k, { top: 110, bot: 200, w: 2.7 }); await G.wait(.55); st.puff('star', src(k, .3), 9, { c: ['#b8f27a', '#ffffff'], sp: 1, g: 0, life: .8, s: .07 }); Snd.seq([76, 79, 84], .08, .08); big(`<div>${title}</div>`, 1.5); await G.wait(1.2); $('#big').innerHTML = ''; await talk(lines, { at: k, d: .1 }); }

// 뻥이 진짜가 되는 순간. 꽃마다 다르다
const TRUTH = {
  async sun() { G.auto = false; const p = st.pots.sun, x0 = st.sunX; st.home(); st.spTo.copy(HOME); await G.wait(.8); let a = 0; for (const [y, x] of [[-1.05, -2.9], [1.05, 2.9], [0, SLOT(p.slot).x * .78]]) { const y0 = p.plant.o.look || 0, s0 = st.sunX; Snd.tone(260, 0, .16, .06, { to: 420, w: 'triangle' }); await G.tween(.28, k => st.shape('sun', { look: lerp(y0, y, sm(0, 1, k)) })); Snd.tone(500, 0, .5, .07, { to: 1100, w: 'sine' }); await G.tween(.62, k => { st.sunX = lerp(s0, x, back(k)); st.follow = Math.max(st.follow || 0, k); }); if (++a < 3) await G.wait(.12); } Snd.truth(); G.auto = true; st.puff('star', src('sun', 1.6), 24, { c: ['#ffd84a', '#fff2b0', '#ffffff'], sp: 2.2, g: 0, life: 1.1, s: .1 }); await G.wait(.7); },
  async cac() { const p = st.pots.cac; st.home(); st.spTo.copy(HOME); await G.wait(.6); Snd.swell(); await G.tween(.9, k => { p.plant.plump = 1; p.body.scale.set(1 + .28 * k + Math.sin(k * 40) * .02, 1 + .1 * k, 1 + .28 * k); }); const s = p.slot, to = S.pots.filter(q => C.near(s, q.slot)).map(q => q.k); arcs(to.length ? to : ['cac']); await G.wait(.2); arcs(to); G.tween(.6, k => { const e = back(k); p.body.scale.set(1.28 - .28 * e, 1.1 - .1 * e, 1.28 - .28 * e); }); await G.wait(.55); for (const t of to) { st.pots[t].hop = 1; st.pots[t].wetTo = .95; } Snd.truth(); await G.wait(.8); },
  async fly() { const p = st.pots.fly; st.close('fly', { top: 110, bot: 120, w: 2.2 }); await G.wait(.5); const L = [[1, .26], [2, .26], [3, .22], [12, .16], [37, .13], [64, .11], [88, .1], [99, .1], [100, .1]]; for (let i = 0; i < L.length; i++) { const [n, d] = L[i]; p.plant.snap.fill(0); p.plant.snap[(i * 3) % 7] = 1; if (n === 100) p.plant.snap.fill(1); st.shape('fly', {}); $('#big').innerHTML = `<div>${n}!</div>`; Snd.snap(); Snd.tone(300 + i * 90, 0, .12, .08, { w: 'triangle' }); st.wiggle('fly', .8); await G.wait(d); } st.shake = 1.4; Snd.truth(); await G.wait(1); $('#big').innerHTML = ''; G.tween(.6, k => { p.plant.snap.fill(1 - k); st.shape('fly', {}); }); },
  async mor() { G.auto = false; const p = st.pots.mor; await G.tween(.9, k => { st.day = lerp(st.day, .97, k); }); st.home(); st.spTo.copy(HOME); await G.tween(.6, k => { p.body.scale.set(1 + .14 * k, 1 + .05 * k, 1 + .14 * k); }); Snd.fanfare(); G.tween(1.8, k => { const e = Math.abs(Math.sin(k * PI6)); p.body.scale.set(1 + .13 * e * (1 - k), 1 + .1 * e * (1 - k), 1 + .13 * e * (1 - k)); st.day = k < .5 ? .97 + k * .06 : lerp(.05, .34, (k - .5) * 2); }); for (let i = 0; i < 6; i++) { st.puff('star', src('mor', .5 + i * .2), 5, { c: ['#c9b8ff', '#ffffff', '#ffd84a'], sp: 2, g: 0, life: 1, s: .09 }); await G.wait(.3); } st.day = .34; G.auto = true; await G.wait(.4); },
  async mim() { const p = st.pots.mim; st.close('mim', { top: 110, bot: 120, w: 2.6 }); await G.wait(.5); G.pop('톡', st.project(src('mim', .8)), 'num'); Snd.tap(); (p.foldTo ??= new Array(14).fill(0)); for (let i = 0; i < 12; i++) { p.foldTo[i] = 1; Snd.harp(11 - i); await G.wait(.06); } st.home(); st.spTo.copy(HOME); await G.wait(.45); const sp = st.sp.g; G.tween(.25, k => { sp.scale.set(1 + .2 * k, 1 - .45 * k, 1 + .2 * k); st.roomG.scale.y = 1 - .03 * k; }); await duck(.7); G.tween(.5, k => { const e = back(k); sp.scale.set(1.2 - .2 * e, .55 + .45 * e, 1.2 - .2 * e); st.roomG.scale.y = .97 + .03 * e; }); Snd.truth(); await G.wait(.7); },
  async hyd() { G.auto = false; const p = st.pots.hyd, h0 = p.plant.o.hue; st.home(); st.spTo.copy(HOME); await G.wait(.6); Snd.seq([72, 76, 79, 83, 86, 91], .16, .09); const L = st.L, w = st.wallM.color, a = new T.Color('#6fa0ff'), b = new T.Color('#ff86bd'), one = new T.Color('#ffffff'); await G.tween(2.6, k => { const s = Math.sin(k * Math.PI), c = a.clone().lerp(b, .5 - .5 * Math.cos(k * Math.PI * 2.2)); st.tintC = c; st.tint = s; w.copy(one).lerp(c, s * .85); st.shape('hyd', { hue: Math.cos(k * Math.PI * 2) * (h0 || 1) }); if (Math.random() < .35) st.puff('petal', v((Math.random() - .5) * 6, 6.5, .6), 1, { dir: v(0, -1, 0), sp: .6, c: ['#8fb4ff', '#c9a8f7', '#ffa3cb'], g: .5, drag: .8, sway: 1.4, life: 3.4, s: .14 }); }); st.tint = 0; w.copy(one); st.shape('hyd', { hue: h0 }); Snd.truth(); G.auto = true; await G.wait(.6); },
};
const PI6 = Math.PI * 5;
async function reward(k) { mode('photo'); const c = C.pot(S, k); await sheet('mid', `<div class="card"><h2>뻥이 진짜가 됐어요</h2><img class="ph" alt="" src="${photo(k)}"><div class="lie"><span class="st">진짜</span><br>${INFO[k].lie}</div><p class="gift">${INFO[k].gift}</p><button class="go wide" data-a="ok">수첩에 적기</button></div>`); }

// ---- 밤
async function night() {
  if (G.mode !== 'shelf') return; if (S.farm) return go(S.where || 'hill'); G.tok++; const F = S.flags; $('#say').hidden = true; mode('night'); st.home(); Snd.nap(); S.log.push({ d: S.day, s: Math.round(S.t - (S.t0 || 0)), w: S.w0, h: maxH(), a: (S.acts || []).join(' ') }); if (S.log.length > 70) S.log.splice(0, S.log.length - 70);
  const was = {}; for (const p of S.pots) was[p.k] = visG(p); const had = {}; for (const p of S.pots) had[p.k] = [...p.w]; const out = C.night(S); S.phase = 'am'; save(); G.auto = false; Snd.mood = 'night'; const d0 = st.day;
  await G.tween(1.3, k => { st.day = lerp(d0, .9, sm(0, 1, k)); st.sunX = lerp(st.sunX, 2.3, k * .1); }); let i = 0;
  for (const r of out.sort((a, b) => a.p.slot - b.p.slot)) { const p = st.pots[r.p.k]; if (r.grew) { const a = was[r.p.k], b = visG(r.p); p.hop = 1; Snd.grow(i++); st.puff('star', src(r.p.k, .2 + a), 9, { c: ['#b8f27a', '#fff2b0', '#ffffff'], sp: 1.3, g: -.2, life: .9, s: .075 }); G.tween(.75, k => st.shape(r.p.k, { g: lerp(a, b, back(k)), n: r.p.f || 1 })); await G.wait(.42); } else if (!C.open(r.p) || r.rest) { Snd.droop(); G.disp = { [r.p.k]: had[r.p.k] }; const q = st.project(src(r.p.k, .5)); G.pop(r.rest ? '힘이 쭉…' : '못 자랐어요', q, 'soft'); st.wiggle(r.p.k, .7); await G.wait(.4); } }
  await G.wait(.6); await G.tween(1.0, k => { st.day = lerp(.9, 1, k); }); st.day = 0; st.sunX = -1.9; await G.wait(.25); await dawn();
}

// ---- 돌보기
G.careHead = c => { $('#care .nm').innerHTML = name(c) + (C.open(c) ? '' : `<span class="pip" aria-label="${need(c.k)}밤 중 ${c.g}밤 자랐어요">${[...Array(need(c.k))].map((_, i) => `<i class="${i < c.g ? 'on' : ''}"></i>`).join('')}</span>`); $('#chips').innerHTML = c.w.map(w => `<button type="button" data-w="${w}" class="${w === care.w ? 'on' : ''}" aria-label="${DO[w].name}">${ico(w, 28)}</button>`).join('') || `<span>${ico('ok', 28)}</span>`; };
function open(k) { const c = C.pot(S, k); if (!c.w.length || S.hands <= 0) return; G.tok++; Snd.tap(); $('#tags').innerHTML = ''; mode('care'); guest(c.slot); st.sp.set('smile'); hands(); care.open(k); }
const guest = i => { st.spTo.set(SLOT(i).x - .9, SLOT(i).y + SOIL + .3, .1); st.spS = .66; };
G.spill = k => { S.spill++; Snd.over(); G.pop(k === 'cac' ? '너무 많아요' : '넘쳤어요', st.project(src(k, .5)), 'soft'); st.puff('drop', src(k, .05), 14, { sp: 1.6, g: 6, life: .8, s: .035 }); };
G.cared = async (k, w, good) => {
  const c = C.pot(S, k), tok = ++G.tok; if (!C.care(S, c, w, good)) { return shelf(); } (S.acts ??= []).push(k + ':' + w + (good ? '+' : '')); const p = st.pots[k], q = st.project(src(k, .95));
  if (good) { Snd.good(); buzz(14); G.pop('딱!', q, 'good'); petalFly(st.project(src(k, .5)), 1); st.puff('star', src(k, .7), 12, { c: ['#ffd84a', '#ffffff', '#b8f27a'], sp: 1.7, g: .2, life: .8, s: .075 }); st.sp.set('happy'); st.sp.jump(.25); } else { Snd.ok(); G.pop('됐어요', q); st.sp.set('smile'); }
  showWants(st, p, { ...c, day: S.day }); p.hop = 1; hands(); $('#tip').textContent = c.w.length || C.open(c) ? '좋아요' : '다 됐어요. 오늘 밤에 자라요'; care.w = null; G.careHead(c); G.dayTo = lerp(.34, .64, 1 - S.hands / Math.max(1, maxH())); save();
  await G.wait(c.w.length ? .7 : 1.0); if (tok !== G.tok || G.mode !== 'care') return;
  if (S.day === 1 && !S.flags.first) { S.flags.first = 1; care.close(); save(); await talk(TALK.first); return idle(); }
  if (S.hands > 0 && c.w.length) return care.pick(c.w[0]);
  const L = S.pots.filter(x => x.w.length); if (S.hands > 0 && L.length && C.left(S) <= S.hands) { care.stop(); L.sort((a, b) => Math.abs(a.slot - c.slot) - Math.abs(b.slot - c.slot)); mode('care'); guest(L[0].slot); return care.open(L[0].k); }
  shelf();
};
function shelf() { G.tok++; care.close(); if (S.petals >= 6 && !S.flags.shop && S.day > 2 && (S.hands <= 0 || !C.left(S))) { S.flags.shop = 1; save(); return talk(TALK.shop).then(() => idle()); } idle(); if (S.hands <= 0) say(C.left(S) ? '손을 다 썼네. 자고 나서 마저 하자.' : '오늘 할 일 끝! 자러 가자.', 'happy'); else if (!C.left(S)) say('할 일 끝! 하루를 마치면 쑥 자라.', 'happy'); }

// ---- 창가에서 누르기
function hit(x, y) { let best = null, bd = 1e9; for (const [k, p] of Object.entries(st.pots)) { const s = p.g.position, a = st.project(s.clone().add(v(-.62, -.22, .5))), b = st.project(s.clone().add(v(.62, Math.max(1.3, st.topOf(p) + .1), 0))); if (x > a.x - 6 && x < b.x + 6 && y > b.y - 6 && y < a.y + 6) { const d = Math.abs(x - (a.x + b.x) / 2); if (d < bd) { bd = d; best = k; } } } return best; }
function near(q, x, y, r) { const s = st.project(q); return Math.hypot(s.x - x, s.y - y) < Math.max(26, r * st.H / st.view.h); }
function tapShelf(x, y) {
  const k = hit(x, y); if (k) return tapPot(k, x, y);
  if (near(st.sp.g.position.clone().add(v(0, .5, 0)), x, y, .55)) { st.sp.jump(.4); st.sp.spin = 9; Snd.seq([79, 84], .06, .08); const L = S.end ? CHAT2 : CHAT; return say(L[Math.floor(Math.random() * L.length)], 'happy'); }
  if (near(st.weed.g.position.clone().add(v(0, .2, 0)), x, y, .5)) { Snd.tap(); if (S.end) return say('내 꽃이야. 예쁘지?', 'happy'); S.wk = (S.wk || 0) + 1; return say(TALK.tapWeed[Math.min(2, S.wk - 1)], 'shy'); }
  for (const o of Object.values(st.props)) if (o.tap && near(o.at, x, y, o.r)) { const s = o.tap(); if (s && Snd[s]) Snd[s](); else Snd.tap(); return; }
}
function tapPot(k, x, y) {
  if (G.swap !== undefined) return swapTap(k); const c = C.pot(S, k), p = st.pots[k]; if (c.w.length && S.hands > 0) return open(k); st.wiggle(k, 1.2);
  if (k === 'cac' && c.g > 1) { Snd.ouch(); G.pop('따끔!', { x, y: y - 20 }, 'soft'); } else if (k === 'mim' && c.g > 1) { (p.foldTo ??= new Array(14).fill(0)).fill(1); [0, 2, 4, 6].forEach((i, j) => G.wait(j * .06).then(() => Snd.harp(6 - i))); G.wait(2.6).then(() => p.foldTo.fill(0)); } else if (k === 'fly' && c.g > 1) { const t = st.t; if (t - (p.tapT || -9) < 1.9) { Snd.snap(); snapAll(p, 3); p.tapT = -9; G.pop('둘!', { x, y: y - 24 }, 'num'); } else { p.tapT = t; Snd.tick(3); G.pop('하나', { x, y: y - 24 }, 'soft'); } } else if (k === 'mor' && isUp(k)) { Snd.horn(72, 0, .15); Snd.horn(76, .15, .3); } else Snd.tap();
  if (c.w.length) say('손을 다 썼어. 하루를 마치자.', 'talk'); else if (!C.open(c)) say(c.g ? '얘는 오늘 밤에 자랄 거야.' : '물을 줬으니 싹이 날 거야.', 'smile');
}
const host = $('#stage'); const loc = e => { const r = host.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
host.addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); const q = loc(e); if (G.mode === 'night' || G.mode === 'dawn') { G.speed = 2.6; return; } if (G.mode === 'care') { try { host.setPointerCapture(e.pointerId); } catch { } care.down && care.down(q); return; } if (G.mode === 'shelf') tapShelf(q.x, q.y); else if (G.mode === 'deco' && G.swap !== undefined) { const k = hit(q.x, q.y); if (k) swapTap(k); else if (G.swap) { const i = [0, 1, 2, 3, 4, 5].find(i => !S.pots.some(p => p.slot === i) && near(SLOT(i).add(v(0, .8, 0)), q.x, q.y, .95)); if (i !== undefined) { const c = C.pot(S, G.swap); c.slot = i; st.movePot(c.k, i); Snd.seed(); save(); G.swap = null; G.paint && G.paint(); } } } else if (G.mode === 'talk') G.next && G.next(); });
host.addEventListener('pointermove', e => { if (G.mode === 'care' && care.move) care.move(loc(e)); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) host.addEventListener(t, e => { G.speed = 1; if (G.mode === 'care' && care.up) care.up(loc(e)); });
host.addEventListener('contextmenu', e => e.preventDefault());
$('#tags').addEventListener('click', e => { const b = e.target.closest('.tag'); if (b) { const r = b.getBoundingClientRect(); tapPot(b.dataset.k, r.left + r.width / 2, r.top); } });
$('#chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b && care.on && care.w) { Snd.tap(); care.pick(b.dataset.w); } });
$('#cback').addEventListener('click', () => { Snd.back(); shelf(); }); $('#b-end').addEventListener('click', () => night()); $('#b-deco').addEventListener('click', () => deco()); $('#b-book').addEventListener('click', () => book()); $('#gear').addEventListener('click', () => settings());

// ---- 창가와 언덕을 오간다
async function flash(f) { const W = $('#flash'); mode('dawn'); W.classList.add('on'); await G.wait(.38); f(); await G.wait(.12); W.classList.remove('on'); }
async function toHill() { Snd.tap(); Snd.wind(.6); await flash(() => { if (A3) A3.quiet(); if (A2.A !== S.farm) A2.load(S); A2.into(); }); st.hillBot = 0; A2.far(); A2.day(true); }
// 무대와 무대 사이를 오간다
async function go(k) { if (k === 'room') return toRoom(); if (!BIG[k]) return toHill(); Snd.tap(); Snd.wind(.6); mode('dawn'); try { await need3(); } catch { return toHill(); } await flash(() => { A2.quiet(); A3.into(k); }); }
async function riseTo(k) { mode('fshow'); await need3(); A2.quiet(); A3.load(S); await A3.rise(k); }
// 맨 끝: 우주를 불고 나니 처음 그 창가다
async function windowEnd(lines) {
  mode('dawn'); if (A3) A3.quiet(); st.go('room'); Snd.song = 1; Snd.mood = 'hush'; G.auto = false; st.day = .3; st.sunX = -1.6; st.cold = 0; st.decor(S.use); sync(true); st.sp.g.visible = true; st.sp.g.position.set(-1.5, 3.4, .6); st.spTo.set(-1.62, DESK, .3); st.spS = 1; st.sp.lookY = .3; st.sp.set('calm'); st.frame({ x: 0, y0: -.6, y1: 6.8, w: 6.4, top: 40, bot: 60, ease: 1 }, true); const seeds = n => { for (let i = 0; i < n; i++) st.fx.seed.L.push({ p: v((Math.random() - .5) * 7, 6 + Math.random() * 3, -4 - Math.random() * 6), v: v((Math.random() - .5) * .5, -.45 - Math.random() * .3, 0), g: 0, l: 0, L: 11, s: 1.7, c: '#ffffff', a: Math.random() * 9, w: .5, drag: 0, sway: .5 }); }; seeds(60); $('#flash').classList.remove('on'); G.tween(5, k => { st.day = lerp(.3, .4, k); }).then(() => { G.dayTo = .42; G.auto = true; }); await G.wait(3.6); seeds(30); Snd.harp(6); st.frame({ x: -2.15, y0: DESK - .15, y1: DESK + 1.9, w: 2.5, top: 60, bot: 150, up: .18, ease: 1.6 }); const p0 = v(-1.2, 2.6, .2), p1 = v(-2.35, DESK + .02, -.1), one = { p: p0.clone(), v: v(), g: 0, l: 0, L: 5.2, s: 1.5, c: '#ffffff', a: 0, w: .4 }; st.fx.seed.L.push(one); await G.tween(3.4, k => { one.p.lerpVectors(p0, p1, k); one.p.x += Math.sin(k * 9) * .22 * (1 - k); }); one.L = 0; Snd.good(); Snd.truth(); st.puff('star', p1.clone().add(v(0, .1, .1)), 14, { c: ['#fff2b0', '#ffffff', '#b8f27a'], sp: .9, g: 0, life: 1, s: .05 }); st.sp.set('wow'); await G.wait(.8); Snd.mood = 'day';
  await talk(lines, { weed: 1, d: .2 }); mode('photo'); const days = S.day + ['farm', ...Object.keys(BIG)].reduce((s, k) => s + (S[k] ? S[k].day : 0), 0), mn = Math.round(S.t / 60), pic = st.photo(st.weed.g, 300, 342, { y: .5, r: .78, bg: '#cfe6f5' });
  await sheet('mid', `<div class="card"><h2>뻥튀기 화원</h2><img class="ph" alt="" src="${pic}"><div class="lie"><span class="st">진짜</span><br>창가 화분 하나로 우주를 채웠다.</div><p style="font-size:17px">${days}일 동안 식물 ${new Set([...S.pots.map(p => p.k), ...(S.farm ? S.farm.seeds : []), ...Object.keys(BIG).flatMap(k => S[k] ? S[k].seeds : [])]).size}가지를 키웠고,<br>손님은 하루에 ${numm(S.star.best)}까지 왔어요.<br>함께 뻥친 시간은 ${mn >= 60 ? Math.floor(mn / 60) + '시간 ' : ''}${mn % 60}분이에요.</p><p style="font-size:16px;color:var(--dim)">이야기는 여기서 끝나요. 우주도, 골짜기도 그대로 있어요.</p><button class="go wide" data-a="ok">창가에 더 있기</button></div>`); S.where = 'star'; save(); idle();
}
async function toRoom() { await flash(() => { st.go('room'); Snd.song = 1; st.day = .34; G.dayTo = .5; st.spTo.copy(HOME); st.sp.g.position.copy(HOME); st.decor(S.use); sync(true); }); idle(); }

// ---- 겹쳐 뜨는 판
function sheet(c, h) { const B = $('#sheet'); B.className = c; B.innerHTML = h; B.hidden = false; return new Promise(r => { B.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (G.act && G.act(a, b) !== false) return; if (['ok', 'close'].includes(a)) { Snd.tap(); B.hidden = true; B.innerHTML = ''; B.onclick = null; G.act = null; r(a); } }; }); }
// 사진: 화분 하나만 따로 찍는다
const shots = {}; function photo(k, w = 300, h = 342) { const p = st.pots[k], c = C.pot(S, k); return st.photo(p.g, w, h, { y: (st.topOf(p) + .05) / 2, r: Math.max(1.15, (st.topOf(p) + .35) / 2), bg: { sun: '#bfe3f2', cac: '#fbe3c4', fly: '#d3eadb', mor: '#fdeac0', mim: '#e2ecff', hyd: '#fff0d8' }[k] }); }

// ---- 꾸미기
let tab = 'pot'; const thumb = {};
const look = (c, k) => thumb[c + k] ||= (() => { if (c === 'pot') return st.photo(potLook(k, '#ff7657'), 124, 108, { y: .3, r: .46, bg: '#dfeee6' }); if (c === 'toy') { const o = prop(k); return st.photo(o.g, 124, 108, { at: o.at, r: o.r * 1.12, bg: '#dfeee6' }); } const t = (c === 'wall' ? PAPER : CURTAIN)[k].tex().image, q = document.createElement('canvas'); q.width = 124; q.height = 108; const x = q.getContext('2d'), s = c === 'wall' ? 108 / t.height : .55; for (let i = 0; i < 124; i += t.width * s) for (let j = 0; j < 108; j += t.height * s) x.drawImage(t, i, j, t.width * s, t.height * s); return q.toDataURL(); })();
const has = (c, k) => { const it = SHOP[c].list.find(x => x[0] === k); return it[2] === 0 || !!S.own[c + '-' + k]; };
const using = (c, k) => c === 'toy' ? !!S.use[k] : (S.use[c] || SHOP[c].list[0][0]) === k;
async function deco() {
  if (G.mode !== 'shelf') return; Snd.tap(); S.flags.deco = 1; mode('deco'); G.swap = undefined; st.home(); st.frame({ x: 0, y0: DESK - .2, y1: 8.2, w: 6.9, top: 54, bot: 288 }); let pick = null;
  const real = () => ({ ...S.use }), paint = () => {
    const L = tab === 'swap' ? '' : SHOP[tab].list.map(([k, n, c]) => { const own = has(tab, k), on = pick ? pick === k : using(tab, k); return `<button class="it" type="button" data-a="it" data-k="${k}" aria-pressed="${on}"><img class="sw" alt="" src="${look(tab, k)}">${n}<span class="pr ${own ? 'own' : ''}">${own ? (using(tab, k) ? (tab === 'toy' ? '꺼내 둠' : '쓰는 중') : '있음') : ico('petal', 18) + c}</span></button>`; }).join('');
    const it = pick && SHOP[tab].list.find(x => x[0] === pick), lack = it ? it[2] - S.petals : 0, B = $('#sheet .deco'), sx = $('.items', B) ? $('.items', B).scrollLeft : 0;
    B.innerHTML = `<div class="hd"><div class="tabs" role="tablist">${Object.entries(SHOP).map(([k, s]) => `<button type="button" role="tab" data-a="tab" data-k="${k}" aria-selected="${tab === k}">${s.name}</button>`).join('')}<button type="button" role="tab" data-a="tab" data-k="swap" aria-selected="${tab === 'swap'}">자리</button></div><button class="cl" type="button" data-a="close" aria-label="닫기">${ico('x')}</button></div>${tab === 'swap' ? `<p style="padding:14px 18px 6px;font-size:18px;text-align:center">${G.swap ? '어디로 옮길까요? 바꿀 화분을 누르세요' : '옮길 화분을 누르세요'}</p>` : `<div class="items">${L}</div>`}${it ? `<button class="go buy" type="button" data-a="buy" ${lack > 0 ? 'disabled' : ''}>${lack > 0 ? `꽃잎이 ${lack}장 모자라요` : `${ico('petal', 24)}${it[2]}장으로 들이기`}</button>` : ''}`; if ($('.items', B)) $('.items', B).scrollLeft = sx;
  };
  const back2 = () => { pick = null; st.decor(S.use); };
  G.act = (a, b) => { if (a === 'tab') { Snd.tap(); back2(); tab = b.dataset.k; G.swap = tab === 'swap' ? null : undefined; paint(); return true; } if (a === 'it') { const k = b.dataset.k; if (has(tab, k)) { pick = null; if (tab === 'toy') { if (S.use[k]) delete S.use[k]; else S.use[k] = 1; } else S.use[tab] = k; Snd.tap(); st.decor(S.use); save(); } else { Snd.tap(); pick = k; const u = real(); if (tab === 'toy') u[k] = 1; else u[tab] = k; st.decor(u); } paint(); return true; } if (a === 'buy') { const it = SHOP[tab].list.find(x => x[0] === pick); if (!it || S.petals < it[2]) return true; S.petals -= it[2]; S.own[tab + '-' + pick] = 1; G.fresh = tab + '-' + pick; if (tab === 'toy') S.use[pick] = 1; else S.use[tab] = pick; pick = null; st.decor(S.use); Snd.buy(); hud(); save(); st.puff('petal', v(0, 5, 1), 30, { c: PET, sp: 2.4, g: 1, drag: 1, sway: 1.6, life: 2.4, s: .15, r: 3 }); paint(); return true; } if (a === 'close') { back2(); return false; } return false; };
  G.paint = paint; const done = sheet('', '<div class="deco"></div>'); if (tab === 'swap') tab = 'pot'; paint(); await done; G.swap = undefined; G.paint = null; idle(); if (G.fresh) { say(BOAST[G.fresh], 'brag', 3.6); st.sp.jump(.3); G.fresh = null; }
}
function swapTap(k) { if (!G.swap) { G.swap = k; st.pots[k].hop = 1; Snd.tap(); G.paint && G.paint(); return; } const a = C.pot(S, G.swap), b = C.pot(S, k); if (a !== b) { [a.slot, b.slot] = [b.slot, a.slot]; st.movePot(a.k, a.slot); st.movePot(b.k, b.slot); Snd.seed(); save(); } G.swap = null; G.paint && G.paint(); }

// ---- 수첩
async function book(back, tab = 'f') {
  if (G.mode !== 'shelf' && !back) return; Snd.tap(); mode('book'); if (S.val && !A3) { try { await need3(); } catch { } } const FM = S.farm, known2 = FM ? Object.keys(INFO2).filter(k => FM.seeds.includes(k)) : [], pg2 = k => { const I = INFO2[k], up = FM.flags['b_' + k]; if (!up) return `<div class="pg q"><div class="ph">?</div><p>${I.name}. 농원에서 피면 적을게요.</p></div>`; const m = A2.sc && A2.sc.model[k] || make(k); m.shape({ g: 1, n: 3, house: k === 'pum' ? 1 : 0, hue: k === 'tul' ? 9 : 0, tall: 1, puff: 1, ripe: 0, shut: 0 }); return `<div class="pg"><img class="ph" alt="" src="${st.photo(m.g, 208, 244, { y: { tul: .52, bal: .68, moo: .85, bam: .95, pum: .5 }[k], r: { tul: .78, bal: .9, moo: 1.05, bam: 1.15, pum: 1 }[k], bg: '#e3f0dc' })}"><h3>${I.name}</h3><span class="fl">농원에서 피웠어요</span><div class="tr"><b>진짜 성질</b><p>${I.real}</p></div><div class="lie"><span class="st">진짜가 됐어요</span><br>${I.lie}<p class="gift" style="margin-top:4px">${GIFT[k]}</p></div></div>`; }; const pg = k => { const c = C.pot(S, k), I = INFO[k], up = k === 'dan' ? S.end : isUp(k), known = k === 'dan' ? S.end : c && c.g > 0;
    if (!known) return `<div class="pg q"><div class="ph">?</div><p>${c ? '심었어요. 싹이 나면 적을게요.' : k === 'dan' ? '마지막 장. 허풍이가 자꾸 손으로 가려요.' : '아직 오지 않은 씨앗이에요.'}</p></div>`;
    const ph = k === 'dan' ? st.photo(st.weed.g, 208, 244, { y: .5, r: .72, bg: '#cfe6f5' }) : photo(k, 208, 244);
    return `<div class="pg"><img class="ph" alt="" src="${ph}"><h3>${I.name}</h3><span class="fl">${k === 'dan' ? '책상 틈에서 혼자 컸어요' : up ? `꽃 ${c.f}송이 · 손길 ${c.n}번 중 딱 ${c.good}번` : `피기까지 ${need(k) - c.g}밤쯤`}</span><div class="tr"><b>진짜 성질</b><p>${I.real}</p></div><div class="lie ${up ? '' : 'no'}"><span class="st">${k === 'dan' ? '뻥' : up ? '진짜가 됐어요' : '허풍이의 뻥'}</span><br>${I.lie}${up && I.gift ? `<p class="gift" style="margin-top:4px">${I.gift}</p>` : ''}</div></div>`; };
  const PG = S.farm && S.farm.flags.night1 && A2.pages(), tb = (k, n) => `<button type="button" role="tab" data-a="tab" data-k="${k}" aria-selected="${tab === k}">${n}</button>`; if (!PG) tab = 'f';
  const all = () => `<div class="book"><div class="bh">${PG ? `<div class="tabs" role="tablist">${tb('f', '꽃')}${tb('n', '밤')}</div>` : '<h2>수첩</h2>'}<button class="cl" type="button" data-a="close" aria-label="닫기">${ico('x')}</button></div>${tab === 'n' ? PG.html() : (S.val && A3 ? A3.pages() : '') + [...S.pots.map(p => p.k), ...C.ORDER.filter(k => !C.pot(S, k)).slice(0, 1), 'dan'].map(pg).join('') + known2.map(pg2).join('')}</div>`; let go = null;
  if (PG) G.act = (a, b) => { if (a === 'tab') { if (b.dataset.k !== tab) { tab = b.dataset.k; Snd.tap(); $('#sheet').innerHTML = all(); if (tab === 'n') PG.fill(); } return true; } if (a === 'march') { go = 1; const x = $('#sheet [data-a=close]'); x.click(); return true; } return false; };
  const shut = sheet('full', all()); if (tab === 'n') PG.fill(); await shut; G.act = null; if (go) { if (st.place !== 'hill') await flash(() => A2.into()); return A2.march(); } if (back) back(); else idle();
}

// ---- 설정
async function settings() {
  if (!['shelf', 'title', 'farm'].includes(G.mode)) return; const from = G.mode; if (from === 'farm') mode('finfo'); Snd.init(); Snd.tap(); let sure = 0; const row = (a, n, on) => `<button type="button" data-a="${a}" aria-pressed="${on}">${n}<b>${on ? '켬' : '끔'}</b></button>`, paint = () => `<div class="card"><h2>설정</h2><div class="set">${row('mu', '음악', Snd.mu)}${row('fx', '효과음', Snd.fx)}<button type="button" data-a="new">처음부터 다시<b>${sure ? '한 번 더 누르면 지워져요' : ''}</b></button><small>${Store.online ? '저장: 이 기기와 내 계정' : '저장: 이 기기'}<br>3D: three.js (MIT) · 글꼴: 주아, 고운돋움 (OFL) · 지도: Natural Earth<br>식물 이야기는 UC 데이비스, 뷔르츠부르크대, 미국 국립공원청, 에든버러대, 서호주대, NASA, 기네스 세계 기록 자료 등을 보고 적었어요.</small></div><button class="go wide" type="button" data-a="ok">닫기</button></div>`;
  G.act = a => { if (a === 'mu' || a === 'fx') { Snd.set(a, !Snd[a]); try { localStorage.setItem('bbung-snd', JSON.stringify({ mu: Snd.mu, fx: Snd.fx })); } catch { } Snd.tap(); $('#sheet').innerHTML = paint(); return true; } if (a === 'new') { if (!sure) { sure = 1; $('#sheet').innerHTML = paint(); return true; } $('#sheet').hidden = true; reset(); return true; } return false; };
  await sheet('mid', paint()); if (from === 'shelf') idle(); else if (from === 'farm') (st.B ? A3 : A2).day();
}
function reset() { G.act = null; G.tok++; Store.mark(); S = G.S = C.fresh(); S.q = []; S.phase = 'new'; G.fin = 0; if (A3) { A3.load(S); A3.quiet(); } st.go('room'); Snd.song = 1; st.clearPots(); st.weed.gone = 0; st.bloomHills(0); st.decor(S.use); st.cold = 0; Snd.band = []; weed(); save(); boast(); st.sp.g.visible = false; title(); }

// ---- 마지막 이야기
async function finale() {
  G.fin = 1; Snd.mood = 'hush'; await talk(TALK.end1); mode('dawn'); st.spTo.set(-1.72, DESK, .25); st.frame({ x: -2.35, y0: DESK - .15, y1: DESK + 1.75, w: 2.1, top: 60, bot: 150, up: .18, ease: 2 }); await G.wait(1.2); const w = st.weed, g0 = w.o.g; Snd.tone(400, 0, .8, .06, { to: 800 }); await G.tween(1.4, k => { w.shape({ g: lerp(g0, .8, sm(0, 1, k)) }); st.shadow = 1; });
  await talk(S.spill ? TALK.end2 : TALK.end2.map(l => l[0] === 'shy' ? ['shy', TALK.dry, l[2]] : l), { weed: 1, d: .2 }); mode('dawn'); st.sp.set('wow'); st.frame({ x: -2.25, y0: DESK - .1, y1: DESK + 1.5, w: 2.2, top: 90, bot: 150, up: .2, ease: 3 }); Snd.bloom(); await G.tween(2, k => { w.shape({ g: lerp(.8, 1, sm(0, 1, k)) }); st.shadow = 1; }); st.puff('star', w.g.position.clone().add(v(.05, .95, 0)), 20, { c: ['#ffe13a', '#fff2b0'], sp: 1.4, g: 0, life: 1.1, s: .07 }); st.sp.set('happy'); await big('<div>민들레</div><small>혼자 컸어요</small>', 2);
  G.auto = false; const d0 = st.day; await G.tween(3.2, k => { const c = (d0 + k * 2) % 1; st.day = k < 1 ? c : d0; const pf = sm(.45, .95, k); if (pf !== w.o.puff) { w.shape({ puff: pf }); st.shadow = 1; } }); st.day = d0; w.shape({ puff: 1 }); G.dayTo = .5; G.auto = true; Snd.truth(); await G.wait(.4);
  await talk(TALK.end3, { weed: 1, d: .2 }); mode('blow'); await blow(); S.end = S.day; S.flags.b_dan = 1; save();
  mode('night'); G.auto = false; const d1 = st.day; Snd.mood = 'night'; await G.tween(2.4, k => { st.day = lerp(d1, 1, sm(0, 1, k)); }); await G.wait(.4); st.day = 0; st.sunX = -1.6; await G.tween(1.4, k => { st.day = lerp(.06, .36, k); }); G.dayTo = .36; G.auto = true; Snd.fanfare(); await G.tween(3.4, k => st.bloomHills(k)); await G.wait(.4); Snd.mood = 'day'; Snd.band = [...C.ORDER.filter(isUp), 'dan'];
  await talk(TALK.end4); mode('photo'); await G.wait(.2); const n = S.pots.reduce((a, p) => a + p.f, 0); await sheet('mid', `<div class="card"><h2>뻥튀기 화원</h2><img class="ph" alt="" src="${st.photo(st.weed.g, 300, 342, { y: .5, r: .78, bg: '#cfe6f5' })}"><p style="font-size:18px">${S.day}일 동안 ${n}송이를 피웠고,<br>${S.n.good}번 딱 맞췄어요.</p><p style="font-size:17px;color:var(--dim)">화원 이야기는 여기까지예요.<br>그런데 언덕 쪽이 좀 소란스럽네요.</p><button class="go wide" data-a="ok">언덕 내다보기</button></div>`);
}
async function blow() {
  const w = st.weed, H = $('#hold'), all = 84; let on = false, k = 0, gone = 0; H.hidden = false; st.sp.set('calm'); st.frame({ x: -2.2, y0: DESK - .1, y1: DESK + 1.9, w: 2.4, top: 60, bot: 150, up: .16, ease: 2 }); const dn = e => { e.preventDefault(); on = true; Snd.init(); Snd.wind(1.2); }, up = () => { on = false; }; H.addEventListener('pointerdown', dn); addEventListener('pointerup', up); addEventListener('pointercancel', up); let snd = 0;
  await new Promise(res => { const run = () => G.tween(.05, () => { }).then(() => { if (on || G.bot) { k += .05; snd += .05; if (snd > .9) { snd = 0; Snd.wind(1.2); } U_wind(3); const n = Math.floor(cl(k / 2.3) * all); for (; gone < n; gone++) { const s = w.seeds[gone]; if (!s) break; const p = w.g.localToWorld(s.p.clone()), d = w.g.localToWorld(s.p.clone().add(s.d)).sub(p); st.fx.seed.L.push({ p, v: d.multiplyScalar(.7).add(v(.9 + Math.random() * .8, .7 + Math.random() * .7, .2)), g: -.12, l: 0, L: 9 + Math.random() * 3, s: 1.7, c: '#ffffff', a: Math.random() * 9, w: .6, drag: .5, sway: .6, to: v((Math.random() - .5) * 7, 3.5 + Math.random() * 4.5, -8 - Math.random() * 4) }); } w.gone = gone; w.shape({}); if (gone % 9 === 0) Snd.harp(Math.floor(gone / 9)); } if (gone >= all) res(); else run(); }); run(); });
  H.hidden = true; H.removeEventListener('pointerdown', dn); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); U_wind(1); mode('dawn'); st.sp.set('happy'); st.sp.lookY = 2.6; st.frame({ x: 0, y0: -.4, y1: 7, w: 6.4, top: 40, bot: 60, ease: .8 }); Snd.seq([72, 76, 79, 84, 88, 91], .3, .08); await G.wait(4.6); st.sp.lookY = .25;
}
import { U } from './gfx.js'; const U_wind = x => { U.wind.value = x; };

// ---- 시작
// 첫 화면부터 뻥이다: 꽃이 가득한 선반이 문을 열면 펑 사라진다
const boast = () => { ['cac', 'fly', 'hyd', 'mor', 'sun', 'mim'].forEach((k, i) => { if (!st.pots[k]) st.addPot(k, i); st.shape(k, { g: 1, n: 3, hue: -.6 }); st.pots[k].wet = st.pots[k].wetTo = .85; }); };
async function vanish() { const L = Object.values(st.pots); if (!L.length) return; await G.wait(.35); big('<div>뻥!</div>', 1.3); Snd.over(); Snd.truth(); L.forEach(p => { const c = SLOT(p.slot).add(v(0, .9, .3)); st.puff('dust', c, 12, { c: ['#ffffff', '#fff1d6'], sp: 1.6, g: -.3, drag: 2, life: .9, s: .12 }); st.puff('petal', c, 12, { c: PET, sp: 2, g: 1, drag: 1.2, sway: 1.5, life: 2.2, s: .13 }); }); await G.tween(.28, k => L.forEach(p => p.g.scale.setScalar(Math.max(.001, 1 + .15 * k - 1.15 * k * k)))); st.clearPots(); await G.wait(1.5); }
async function begin() {
  if (S.farm) { hud(); if (BIG[S.where] && S[S.where]) { try { await need3(); A3.load(S); A2.quiet(); return A3.resume(S); } catch { S.where = 'hill'; } } return A2.resume(S); } hud(); if (S.phase === 'new') { S.phase = 'day'; S.day = 1; S.t0 = 0; S.w0 = 1; mode('dawn'); await vanish(); sync(true); G.auto = true; G.dayTo = .34; st.sp.g.visible = true; st.sp.g.position.set(2.6, 6.4, -2); st.sp.set('wow'); st.spTo.copy(HOME); st.home(); Snd.wind(.8); await G.wait(1.5); await talk(TALK.hello); S.q = ['seed:sun']; save(); return runQ(); }
  st.sp.g.visible = true; st.sp.g.position.copy(HOME); st.spTo.copy(HOME); if (S.phase === 'am') return dawn(); G.dayTo = lerp(.34, .64, 1 - S.hands / Math.max(1, maxH())); await runQ();
}
function title() {
  mode('title'); const B = $('#title .b'), go = S.day > 1 || S.pots.length; const bg = BIG[S.where] && S[S.where] && A3; if (bg) { A3.load(S); A3.enter(S.where); $('#ftags').hidden = false; } else if (S.farm) { A2.load(S); A2.into(); $('#ftags').hidden = false; } else if (st.out) st.go('room'); $('#dayn').textContent = ''; B.innerHTML = `<button class="go" type="button" data-a="go">${bg ? `${BIG[S.where]} ${S[S.where].day}일째 이어 하기` : S.farm ? `농원 ${S.farm.day}일째 이어 하기` : go ? `${S.day}일째 이어 하기` : '화원 문 열기'}</button>`; B.onclick = e => { if (!e.target.closest('[data-a=go]')) return; Snd.init(); Snd.seq([72, 76, 79, 84], .07, .1); begin(); };
}
// 첫 판에서는 돌려 주기를 한 번에 밀 수 없어 '딱'이 나오기 어려웠다. 그 판의 돌려 주기를 딱으로 쳐서 꽃을 돌려준다
const mend = g => { if (!g.flags.turn2) { g.flags.turn2 = 1; for (const p of g.pots) { const n = (g.log || []).reduce((a, d) => a + (d.a || '').split(' ').filter(x => x === p.k + ':turn').length, 0); if (n && p.n) { p.good = Math.min(p.n, p.good + n); if (C.open(p)) p.f = Math.max(p.f, C.flowers(p)); } } } return g; };
// 다른 기기에서 더 최근에 한 판이 오면 갈아탄다
function adopt(g) { if (!['title', 'shelf', 'farm'].includes(G.mode)) { G.pend = g; return false; } S = G.S = mend(g); G.fin = 0; st.clearPots(); st.decor(S.use); ended(); G.disp = {}; if (A3) A3.load(S); if (!S.farm && st.out) st.go('room'); sync(true); hud(); st.sp.g.visible = true; if (G.mode === 'title') title(); else begin(); return true; }
const ended = () => { if (S.end) { st.bloomHills(1); st.weed.gone = 84; st.weed.shape({ g: 1, puff: 1 }); } else { st.bloomHills(0); st.weed.gone = 0; } };
async function start(data) {
  try { st = G.st = new Stage(host); } catch (e) { $('#wait').textContent = '이 화면에서는 3D를 켤 수 없어요. 다른 브라우저로 열어 주세요.'; throw e; }
  X0 = { G, st, host, mode, save, talk, say, sheet, big, petalFly, buzz, adopt: g => { adopt(g); Store.took(); }, book, toRoom, go, cam, rise: riseTo, window: windowEnd }; A2 = G.A2 = act2(X0);
  care = G.care = new Care(G); $('#cback').innerHTML = ico('back'); $('#gear').innerHTML = ico('gear', 24); try { Object.assign(Snd, JSON.parse(localStorage.getItem('bbung-snd')) || {}); } catch { }
  S = G.S = (data && data.S && data.S.v === 1 ? data.S : null) || Store.load() || Object.assign(C.fresh(), { q: [], phase: 'new' }); mend(S); G.seenSave = S.day > 1; Object.defineProperty(care, 'S', { get: () => S });
  st.decor(S.use); ended(); if (BIG[S.where] && S[S.where]) { try { await need3(); } catch { S.where = 'hill'; } } sync(true); if (S.phase === 'new') boast(); st.sp.g.visible = S.pots.length > 0; st.day = .34; G.auto = true; for (let i = 0; i < 20; i++) st.tick(.03); hud(); title(); requestAnimationFrame(t => { lastT = t; loop(t); }); $('#wait').classList.add('off'); setTimeout(() => $('#wait').remove(), 700);
  Store.link(() => S, adopt);
  addEventListener('resize', () => { st.resize(); if (G.mode === 'care' && care.on) st.close(care.k, { top: 92, bot: 178 }); }); document.addEventListener('visibilitychange', () => { Snd.hide(document.hidden); lastT = performance.now(); if (document.hidden && S && G.mode !== 'title') save(); });
}
Object.assign(G, { step, C, talk, night, open, tapPot, idle, Snd, Store, U_wind, begin, photo, SC, finale, sync, hud }); Object.defineProperty(G, "state", { get: () => S }); window.__g = G;
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ S })); if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
