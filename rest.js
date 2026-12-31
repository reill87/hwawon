// 뻥튀기 화원 2막: 쉬기. 할 일이 없다. 언덕의 하늘이 지금 시각을 따라가고, 화면은 천천히 산책한다
import { v, lerp, cl, sm } from './gfx.js';
import * as F from './farm.js';
import { plotAt, spotAt, PY, PZ } from './hill.js';
import { boom } from './duo.js';
import { INFO } from './data.js';
import { INFO2, NIGHT } from './data2.js';
import { DUOS, MOONS, REST } from './data3.js';
import { WHERE } from './trace.js';
import { $ } from './ui.js';
import { Snd } from './snd.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, R = Math.random, dg = PI / 180, FW = ['#ff6b8a', '#ffd84a', '#7ce0ff', '#b8f27a', '#c9a8ff', '#ffb46a', '#ffffff'];
// 달이 해에서 얼마나 떨어져 있는가. 0 이면 안 보이고 PI 면 보름. 큰 항만 더한 어림셈
export function moonPhase(ms) { const d = ms / 864e5 + 2440587.5 - 2451545, D = (297.850 + 12.19074912 * d) * dg, M = (357.529 + .98560028 * d) * dg, m = (134.963 + 13.06499295 * d) * dg, e = D + (6.289 * sin(m) - 2.1 * sin(M) + 1.274 * sin(2 * D - m) + .658 * sin(2 * D) + .214 * sin(2 * m) + .11 * sin(D)) * dg; return ((e % (2 * PI)) + 2 * PI) % (2 * PI); }
export const moonName = ph => MOONS[ph < .12 || ph > 2 * PI - .12 ? 0 : ph < 1.3 ? 1 : ph < 1.85 ? 2 : ph < PI - .24 ? 3 : ph < PI + .24 ? 4 : ph < 4.43 ? 5 : ph < 4.98 ? 6 : 7];
// 시각을 게임의 하루(0 한밤, .5 한낮, 1 한밤)로. 해 뜨고 지는 때는 서울쯤에서 철마다 어림
export function skyAt(d) { const h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600, n = (d - new Date(d.getFullYear(), 0, 0)) / 864e5, c = cos(2 * PI * (n + 10) / 365), a = 6.45 + 1.27 * c, b = 18.6 - 1.33 * c, P = [[0, 0], [a - 1.3, .08], [a - .4, .19], [a + .6, .3], [(a + b) / 2, .5], [b - 1.1, .68], [b - .2, .78], [b + .5, .87], [b + 1.3, .96], [24, 1]]; let i = 0; while (i < P.length - 2 && h > P[i + 1][0]) i++; return lerp(P[i][1], P[i + 1][1], cl((h - P[i][0]) / (P[i + 1][0] - P[i][0]))); }

export function Rest(O) {
  const { X, hill, show } = O, { G, st } = X, { wait, tween } = G, host = X.host; let Z = null; const cap = $('#rcap'), btn = $('#rend');
  const clock = () => new Date(Date.now() + (Rest.shift || 0)), wrap = x => ((x % 1) + 1) % 1, dark = () => st.night > .55;
  const say = (a, b, s = 7) => { const k = ++Z.capK; cap.innerHTML = `<b>${a}</b>${b ? `<span>${b}</span>` : ''}`; cap.classList.add('on'); wait(s).then(() => { if (Z && Z.capK === k) cap.classList.remove('on'); }); }, peek = () => { const k = ++Z.btnK; btn.classList.add('on'); wait(4.5).then(() => { if (Z && Z.btnK === k) btn.classList.remove('on'); }); };
  const job = p => { Z.n++; return p.finally(() => { if (Z) Z.n--; }); };

  // ---- 산책: 가까이 갔다가, 멀리 봤다가
  function next() {
    const A = O.A, nt = dark(), L = []; const kinds = {}; A.plots.forEach((p, i) => { if (F.open(p)) (kinds[p.k] ||= []).push(i); }); for (const k in kinds) L.push(['plot', kinds[k][Math.floor(R() * kinds[k].length)], k]); if (nt) A.spot.forEach((it, k) => { if (it) L.push(['pad', k, it]); }); if (nt) L.push(['moon'], ['moon']); L.push(['roof']); if (!nt) for (const id in A.nt.tr || {}) if (WHERE[id] === 'top' || WHERE[id] === 'low') L.push(['tr', id, id]); const last = Z.seen || [], C = L.filter(x => !last.includes(x[0] + (x[2] || ''))), Q = Z.turn++ % 3 === 0 ? ['wide'] : (C.length ? C : L)[Math.floor(R() * (C.length || L.length))]; Z.seen = [...last, Q[0] + (Q[2] || '')].slice(-Math.max(2, L.length - 2)); Z.left = Q[0] === 'wide' ? 9 : 12.5; const [t, i, k] = Q;
    const slow = o => { st.frame({ top: 60, bot: 130, ease: .85, ...o }); };
    if (t === 'wide') { st.hillBot = 60; st.home(); st.ease = .7; return; }
    if (t === 'roof') { const h = hill.roof; slow({ x: 1.1, y0: h.y - 2.1, y1: h.y + 1.7, w: 4, z: h.z, up: .1 }); if (R() < .6) wait(3).then(() => { if (Z) say('허풍이', REST.sp[nt ? 1 : 0][Math.floor(R() * REST.sp[nt ? 1 : 0].length)], 6); }); return; }
    if (t === 'moon') { slow({ x: 0, y0: PY(0) - .2, y1: PY(0) + 5.2, w: 5.4, z: -4, up: .02 }); if (Z.moonSaid !== Z.dt) { Z.moonSaid = Z.dt; wait(3).then(() => { if (Z && dark()) say(...moonName(st.moon), 8); }); } return; }
    if (t === 'pad') { const p = spotAt(i); slow({ x: p.x * .85, y0: p.y - 1.1, y1: p.y + 2.2, w: 3.7, z: p.z, up: .24 }); wait(3).then(() => { if (Z && dark()) say(NIGHT[k][0], REST.day(O.name(k)), 6); }); return; }
    if (t === 'tr') { const g = hill.traces.L[i]; if (!g) return; const p = g.at; slow({ x: p.x * .85, y0: p.y - 1.1, y1: p.y + 1.7, w: 3.5, z: p.z, up: .22 }); wait(3).then(() => { if (Z && !dark()) say(DUOS[i].left, `'${DUOS[i].name}' 밤이 남기고 갔어요`, 6.5); }); return; }
    const p = plotAt(i), I = INFO2[k] || INFO[k], S = REST.fact[k], n = Z.fact[k] = ((Z.fact[k] ?? Math.floor(R() * S.length) - 1) + 1) % S.length; slow({ x: p.x * .9, y0: p.y - .45, y1: p.y + 2.35, w: 3.3, z: p.z, up: .22 }); wait(3).then(() => { if (Z) say(I.name, S[n], 8); });
  }
  // ---- 밤에는 물건들이 저희끼리 논다
  async function play() { const A = O.A, W = [...Array(F.SPOTS).keys()].filter(k => A.spot[k] && show.items[k] && show.items[k].up && !Z.on.has(k)), P = F.pairs(A).filter(([, a, b]) => W.includes(a) && W.includes(b)); if (!W.length) return; if (P.length && R() < .45) { const [d, a, b] = P[Math.floor(R() * P.length)]; Z.on.add(a); Z.on.add(b); await job(O.duet(d, a, b, true)); Z && Z.on.delete(a), Z && Z.on.delete(b); return; } const k = W[Math.floor(R() * W.length)]; Z.on.add(k); await job(show.act(k, [], () => { })); Z && Z.on.delete(k); }
  function turn(nt) { if (Z.dark === nt) return; Z.dark = nt; const A = O.A; if (nt) { hill.leave(); Snd.mood = 'night'; for (let k = 0; k < F.SPOTS; k++) if (A.spot[k]) job(wait(1 + k * .25).then(() => { if (Z && Z.dark && !Z.out) return show.rise(k, 1); })); st.sp.set('calm'); Z.act = 4; } else { for (let k = 0; k < F.SPOTS; k++) job(wait(.6 + k * .12).then(() => { if (Z && !Z.dark && !Z.on.has(k)) return show.sleep(k); })); Snd.mood = 'day'; st.sp.set('smile'); const g = F.guests(A); if (g.n) hill.come(g.by, g.n, { d: 5 }); } }

  function tick(dt) {
    if (!Z || Z.out) return; Z.t += dt; Z.ck -= dt; if (Z.ck < 0) { Z.ck = 1; const d = clock(); Z.base = skyAt(d); Z.dt = d.toDateString(); st.moon = moonPhase(d.getTime()); const m = d.getMonth() + 1, day = d.getDate(), h = d.getHours(); Z.season = m === 12 || m < 3 ? 'w' : m < 6 ? 'p' : m < 9 ? 's' : 'f'; Z.eve = m === 12 && day === 31; Z.ny = m === 1 && day === 1; if (Z.h23 && Z.ny && h === 0) Z.bang = 25; Z.h23 = h === 23; }
    const T = wrap(Z.base + Z.off); let d = T - wrap(st.day); if (d > .5) d--; if (d < -.5) d++; st.day = wrap(st.day + d * Math.min(1, dt * (Z.hold ? 9 : 2.2))); const t = st.day, x = t > .2 && t < .84 ? lerp(-2.1, 2.1, (t - .2) / .64) : lerp(-2.3, -.8, wrap(t - .84) / .36); st.sunX += (x - st.sunX) * Math.min(1, dt * 2); turn(dark() ? 1 : 0);
    if (!Z.hold) { Z.left -= dt; if (Z.left < 0) next(); } st.cold += ((Z.season === 'w' && !Z.dark ? .22 : 0) - st.cold) * Math.min(1, dt);
    // 철마다 흩날리는 것
    const p = n => R() < dt * n, sky = () => v((R() - .5) * 9, 7 + R() * 2.5, (R() - .6) * 7); if (Z.season === 'w' && p(11)) st.puff('snow', sky(), 1, { dir: v(.12, -1, 0), sp: 1.1, g: .02, sway: .5, life: 7, s: .045, spread: .35 }); if (Z.season === 'p' && p(1.6)) st.puff('petal', sky(), 1, { dir: v(.5, -1, 0), sp: .8, g: .12, drag: .3, sway: 1.2, life: 7, s: .11, c: ['#ffc6d9', '#fff0f5', '#ffb0c8'][Math.floor(R() * 3)] }); if (Z.season === 'f' && p(.9)) st.puff('leaf', sky(), 1, { dir: v(.6, -1, 0), sp: .9, g: .15, drag: .3, sway: 1.3, life: 7, s: .2 }); if (Z.dark && p(Z.season === 's' ? 5 : Z.season === 'w' ? 0 : 1.4)) st.puff('star', v((R() - .5) * 6.4, .3 + R() * 6, (R() - .5) * 5 + 1.4), 1, { c: ['#d8ff8a', '#fff48a'], sp: .22, g: -.04, sway: .3, life: 3.4, s: .065 });
    Z.act -= dt; if (Z.dark && Z.act < 0) { Z.act = 3.2 + R() * 3.5; play(); } Z.bird -= dt; if (Z.bird < 0) { Z.bird = 2.6 + R() * 5; if (Z.dark) { if (Z.season !== 'w') Snd.cricket(); } else Snd.tweet(); } if (!Z.dark && p(.5)) { const c = hill.crowd[Math.floor(R() * hill.crowd.length)]; if (c && !c.go && c.tx !== undefined) { c.tx = cl(c.tx + (R() - .5) * 4.4, -3.1, 3.1); c.w = .8; } }
    // 해가 바뀌는 밤
    if (Z.dark && (Z.eve || Z.ny || Z.bang > 0)) { Z.fw = (Z.fw ?? 2) - dt; if (Z.bang > 0) Z.bang -= dt; if (Z.fw < 0) { Z.fw = Z.bang > 0 ? .3 : 1.2 + R() * 3.2; const c = FW[Math.floor(R() * FW.length)]; boom(st, v((R() - .5) * 5.4, PY(0) + 3.4 + R() * 2.6, PZ(0) - 3.5 - R() * 2), [c, c, '#ffffff'], 26, 1.25); } if (!Z.nySaid) { Z.nySaid = 1; wait(6).then(() => { if (Z) say('허풍이', REST[Z.eve ? 'eve' : 'ny'], 8); }); } }
  }

  async function open() {
    if (Z || G.mode !== 'farm') return; Snd.tap(); Snd.init(); X.mode('frest'); $('#rest').hidden = false; O.tagsOn('off'); Z = { t: 0, ck: 0, base: .4, off: 0, left: 8, turn: 1, n: 0, on: new Set(), fact: {}, capK: 0, btnK: 0, dark: 0, act: 5, bird: 3 }; G.auto = false; Snd.pace = 1.3; Snd.wind(1.2); st.hillBot = 60; st.home(); st.ease = 1.2; say(REST.open, REST.how, 6); peek(); try { const l = await navigator.wakeLock.request('screen'); if (Z) Z.lock = l; else l.release(); } catch { }
  }
  async function close() {
    if (!Z || Z.out) return; Z.out = 1; Snd.tap(); cap.classList.remove('on'); btn.classList.remove('on'); const W = $('#flash'); W.classList.add('on'); try { Z.lock && Z.lock.release(); } catch { } await wait(.42); G.speed = 8; for (let i = 0; i < 200 && Z.n > 0; i++) await wait(.1); G.speed = 1; show.veil(0); st.moon = undefined; st.cold = 0; st.sunBig = 1; st.sunDrop = 0; Snd.pace = 1; Snd.mood = 'day'; Z = null; $('#rest').hidden = true; st.day = .36; st.sunX = -1.2; G.auto = true; st.hillBot = 0; const A = O.A, g = F.guests(A); hill.crowd = []; if (A.now) hill.come(g.by, A.now, { d: 1 }); O.far(); O.day(false); st.view = { ...st.to }; W.classList.remove('on');
  }
  // 손가락으로 해를 쓸어내리면 밤, 쓸어 올리면 낮
  let y0 = 0, x0 = 0, mv = 0; host.addEventListener('pointerdown', e => { if (!Z || G.mode !== 'frest') return; Z.hold = 1; y0 = e.clientY; x0 = e.clientX; mv = 0; }); host.addEventListener('pointermove', e => { if (!Z || !Z.hold || G.mode !== 'frest') return; const d = e.clientY - y0; mv += Math.abs(d) + Math.abs(e.clientX - x0); y0 = e.clientY; x0 = e.clientX; if (mv > 10) Z.off += d / st.H * .85; }); for (const t of ['pointerup', 'pointercancel']) host.addEventListener(t, () => { if (!Z) return; if (Z.hold && mv <= 10) { peek(); if (st.sp) Snd.harp(Math.floor(R() * 8)); } Z.hold = 0; }); btn.addEventListener('click', close);
  return { open, close, tick, get on() { return !!Z; }, get Z() { return Z; } };
}
