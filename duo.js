// 뻥튀기 화원 2막: 짝끼리 노는 밤. 물건 둘이 나란히 놓였을 때 벌어지는 일, 그리고 모두 줄 서서 걷는 밤
import { T, v, lerp, cl, sm, back, hash } from './gfx.js';
import { ROW, DUO, spotRC } from './farm.js';
import { PY, PZ, spotAt } from './hill.js';
import { FORM } from './actors.js';
import { ACT, SIZE, lit } from './show.js';
import { Snd } from './snd.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, FW = ['#ff6b8a', '#ffd84a', '#7ce0ff', '#b8f27a', '#c9a8ff', '#ffb46a'], GOLDS = ['#fff2b0', '#ffd84a', '#ffffff'];
// 앞이 옆(+x)인 몸은 돌려 세우고, 앞이 화면 쪽인 몸은 살짝만 튼다. d 가 0 이면 이쪽을 본다
const SIDE = { dino: 1, zebra: 1, tiger: 1, fish: 1, king: 1, boot: -1, eagle: 2 };
export const face = (g, n, d) => { const s = SIDE[n]; g.rotation.y = !s ? d * .45 : s === 2 ? -PI / 2 + .55 * d : d ? (d * s > 0 ? -.25 : PI + .25) : s > 0 ? -PI / 2 + .3 : PI / 2 + .3; };
export const LIFT = { fish: .75, eagle: .7, comet: .25, stars: .15 };

// 폭죽 한 발. 별이 둥글게 터진다
export function boom(st, p, c, n = 22, k = 1) { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + hash(i) * .3, u = (hash(i, 3) - .5) * 1.5, s = (1.7 + hash(i, 5) * .5) * k; st.fx.star.L.push({ p: p.clone(), v: v(cos(a) * cos(u) * s, sin(a) * cos(u) * s + .5, sin(u) * s * .6), g: .9, l: 0, L: .95 + hash(i, 7) * .45, s: .13 * k, c: Array.isArray(c) ? c[i % c.length] : c, a: hash(i, 9) * 6, w: 3, drag: 1.1, sway: 0 }); while (st.fx.star.L.length > st.fx.star.max) st.fx.star.L.shift(); } Snd.pang && Snd.pang(k); }

// 처음 보는 짝은 가까이서 본다
export const near = (st, m, id) => { const wide = ['surf', 'shoe', 'race'].includes(id), up = id === 'feast' || id === 'bub'; st.frame({ x: m.x * (wide ? .1 : .8), y0: m.y - (up ? 1.0 : 1.5), y1: m.y + (up ? 3.5 : 2.4), w: wide ? 6.3 : up ? 5 : 4.5, z: m.z, up: .26, top: 104, bot: 110, ease: 3.4 }); };
export function Duet(sh, X) {
  const st = sh.st, tw = sh.tw, w = sh.w, G = X.G, pop = (t, p, c = '') => G.pop(t, st.project(p), c), dust = (p, n = 6, c = ['#c9a06a', '#8a5f42']) => st.puff('dust', p, n, { c, sp: 1.5, g: 2, life: .5, s: .06 });
  const hop = (g, to, d = .3, h = .6, spin = 0) => { const p = g.position.clone(), r = g.rotation.z; return tw(d, q => { g.position.lerpVectors(p, to, q); g.position.y += 4 * q * (1 - q) * h; if (spin) g.rotation.z = r + q * spin; }); };
  let bubs = null;
  const SC = {
    // 달토끼 + 액자: 그림 속으로 뛰어들어 달에 다녀온다
    async moon({ A, B, a, pb, sa, sb, k, quick }) {
      face(A, a.n, 0); await hop(A, pb.clone().add(v(0, .02, .95)), .36, .7); A.rotation.y = PI; Snd.tone(420, 0, .4, .07, { to: 1200, w: 'triangle' }); const p = A.position.clone(), e = pb.clone().add(v(0, .42 * sb, .08)); await tw(.42, q => { A.position.lerpVectors(p, e, q); A.position.y += sin(q * PI) * .75; A.scale.setScalar(sa * lerp(1, .1, q * q)); }); A.visible = false; st.puff('star', e, 16, { c: GOLDS, sp: 1.5, g: 0, life: .7, s: .09 }); Snd.boing(); tw(.5, q => B.scale.setScalar(sb * (1 + sin(q * PI * 3) * .09 * (1 - q))));
      if (quick) { await w(.55); } else {
        const ph = st.moon, sx = st.sunX; st.moon = PI; st.sunX = -.9; await w(.12); const M = () => st.moonAt(); st.frame({ x: .1, y0: PY(0) + .1, y1: PY(0) + 4.4, w: 5.2, z: -5, up: -.02, top: 96, bot: 150, ease: 3.4 }); await tw(.75, q => { st.sunBig = 1 + 1.5 * back(sm(0, 1, q)); }); await w(.3); A.visible = true; face(A, a.n, 0); const at = y => M().add(v(0, -1.2 + y, .2)); A.scale.setScalar(1.7); Snd.truth();
        for (let i = 0; i < 3; i++) { await tw(.3, q => { A.position.copy(at(sin(q * PI) * .8)); }); Snd.tone(i % 2 ? 190 : 150, 0, .14, .13, { to: 80, w: 'triangle' }); pop(i % 2 ? '덕!' : '쿵!', at(3.1), 'num'); st.puff('snow', at(.1).add(v(.9, 0, .3)), 7, { sp: 2, g: 1, life: .6, s: .16 }); await w(.12); } await w(.3); A.visible = false; G.tween(.6, q => { st.sunBig = lerp(2.5, 1, sm(0, 1, q)); }).then(() => { st.sunBig = 1; st.moon = ph; }); this.look(); st.sunX = sx; await w(.55);
      }
      A.visible = true; A.position.copy(e); A.scale.setScalar(sa * .1); face(A, a.n, 0); Snd.pluck(); const o = pb.clone().add(v(0, .02, .95)); await tw(.4, q => { A.position.lerpVectors(e, o, q); A.position.y += sin(q * PI) * .8; A.scale.setScalar(sa * lerp(.1, 1, q)); }); st.puff('snow', o.clone().add(v(0, .5, .3)), 14, { sp: 1.5, g: 1.6, drag: .6, life: .9, s: .085 }); await hop(A, o, .24, .35);
    },
    // 물고기 + 파도: 올라타서 언덕을 가로지른다
    async surf({ A, B, a, L, k }) {
      const y = .98; face(A, a.n, 1); Snd.splash(); await Promise.all([hop(B, L(-2.95), .36, .5), hop(A, L(-2.95, y + .1), .4, .9)]); let s = 0;
      const ride = (x0, x1, d, flip) => { s = 0; const dr = Math.sign(x1 - x0); return tw(d * k, q => { const x = lerp(x0, x1, sm(-.15, 1.15, q)), j = flip ? cl((q - .3) / .42) : 0, u = sin(j * PI) * 1.5; B.position.set(x, L(0).y + abs(sin(q * 11)) * .09, L(0).z); A.position.set(x + .04 * dr, L(0).y + y + sin(q * 13) * .06 + u, L(0).z + .05); A.rotation.z = sin(q * 13) * .13 + j * PI * 2; if (q - s > .045) { s = q; st.puff('drop', B.position.clone().add(v(-dr * .8, .35, .2)), 4, { sp: 1.6, g: 5, life: .55, s: .05 }); if (Math.random() < .3) Snd.tone(600 + q * 500, 0, .1, .035, { to: 1100 }); } }); };
      await ride(-2.95, 2.9, 1.35); face(A, a.n, -1); Snd.hiss(0, 1.2, .14, 500, 1300, { q: .6 }); const p = ride(2.9, -2.2, 1.7, true); await w(.62 * k); Snd.tone(500, 0, .5, .08, { to: 1500, w: 'triangle' }); await p; A.rotation.z = 0; st.puff('drop', B.position.clone().add(v(0, .5, .2)), 20, { sp: 2.4, g: 6, life: .7, s: .055 });
    },
    // 박새 + 살구나무: 먹다가 동그래진다
    async fruit({ A, B, a, pb, L, sa, sb, k }) {
      const S = pb.clone().add(v(-.98 * sb, .95 * sb, .3)); face(A, a.n, 1); await hop(A, S, .42, .8); let r = 1; for (let i = 0; i < 5; i++) { await tw(.2 * k, q => { A.position.x = S.x + sin(q * PI) * .34; A.rotation.z = -sin(q * PI) * .2; B.rotation.z = sin(q * PI * 2) * .06; }); Snd.wood(); Snd.tone(520 + i * 70, 0, .09, .09, { to: 760, w: 'triangle' }); dust(S.clone().add(v(.5, 0, .1)), 5, ['#ff9d4a', '#ffc27a']); r += .14; A.scale.set(sa * (1 + (r - 1) * .75), sa * r, sa * (1 + (r - 1) * .9)); }
      const z = L(S.x * .7, .36 * r * sa); Snd.tone(900, 0, .45, .09, { to: 180 }); face(A, a.n, 0); await hop(A, z, .42, .25); st.shake = .8; const fold = x => { for (const q of A.W || []) q.scale.setScalar(x); }; fold(.42); Snd.tone(80, 0, .22, .16, { to: 45, w: 'triangle' }); dust(z.clone().setY(L(0).y), 14); pop('통!', z.clone().add(v(0, .9, 0)), 'num'); await tw(1.5 * k, q => { A.position.x = z.x + sin(q * PI * 2) * .95; A.rotation.z = -sin(q * PI * 2) * .9; A.position.y = z.y + abs(sin(q * PI * 6)) * .05; });
      Snd.tone(150, 0, .3, .13, { to: 85, w: 'sawtooth', lp: 700 }); pop('꺼억', z.clone().add(v(.2, 1, 0)), 'soft'); const s1 = A.scale.clone(); await tw(.32, q => { A.scale.copy(s1).lerp(v(sa, sa, sa), back(q)); fold(lerp(.42, 1, q)); }); fold(1);
    },
    // 레몬 + 찻잔: 퐁당
    async tea({ A, B, pa, pb, sa, sb, k }) {
      for (const h of [.4, .7]) { await hop(A, pa, .22, h); Snd.tone(260, 0, .08, .08, { to: 420, w: 'triangle' }); } Snd.tone(300, 0, .55, .07, { to: 950, w: 'triangle' }); const c = pb.clone().add(v(0, .44 * sb, .05)); await hop(A, c, .6, 1.7, -PI * 2); A.rotation.z = 0; const TEA = ['#e0a060', '#c9803a', '#ffd98a']; Snd.splash(); Snd.tone(500, .05, .25, .08, { to: 220 }); pop('퐁당!', pb.clone().add(v(0, 1.7, 0)), 'good'); st.puff('dust', c.clone().add(v(0, .45, .1)), 30, { c: TEA, sp: 2.7, g: 6, life: .75, s: .055 }); A.scale.setScalar(sa * .82); let s = 0;
      await tw(2.5 * k, q => { const e = 1 - q; B.scale.set(sb * (1 + sin(q * 30) * .07 * e * e), sb * (1 - sin(q * 30) * .09 * e * e), sb); A.position.y = c.y + sin(q * 16) * .05 * e; A.rotation.z = sin(q * 11) * .35; if (q - s > .035) { s = q; st.puff('snow', c.clone().add(v((hash(q * 99) - .5) * .7, .5, .05)), 1, { dir: v(.12, 1, 0), sp: .8, g: -.3, drag: .7, sway: .6, life: 1.6, s: .1, spread: .2 }); } }); B.scale.setScalar(sb); A.rotation.z = 0; Snd.pluck(); st.puff('dust', c.clone().add(v(0, .4, .1)), 10, { c: TEA, sp: 1.8, g: 5, life: .5, s: .045 });
    },
    // 물방울 + 꽃: 비눗방울이 되어 떠오른다
    async bub({ A, B, pb, sa, sb, k }) {
      const f = pb.clone().add(v(0, .1, .78)); await hop(A, f, .36, .6); Snd.wind(.9); let s = 0; await tw(.85 * k, q => { A.scale.setScalar(sa * (1 + q * .75) * (1 + sin(q * 40) * .03)); B.scale.set(sb * (1 + sin(q * PI) * .12), sb * (1 - sin(q * PI) * .1), sb); if (q - s > .08) { s = q; st.puff('petal', pb.clone().add(v(0, .75, .2)), 2, { c: ['#ffb0d0', '#ffe0ec'], sp: .8, g: .4, drag: 1, life: .8, s: .09 }); } }); B.scale.setScalar(sb); Snd.boing(); A.visible = false; const N = 11;
      bubs ||= (() => { const m = new T.MeshPhongMaterial({ color: '#9fdcff', emissive: '#4a6f9a', shininess: 160, specular: 0xffffff, transparent: true, opacity: .5, depthWrite: false }), g = new T.SphereGeometry(.3, 18, 13), h = new T.SphereGeometry(.05, 8, 6), wm = new T.MeshBasicMaterial({ color: '#ffffff' }), pm = new T.MeshBasicMaterial({ color: '#ff9cc4', side: T.DoubleSide }), pg = new T.CircleGeometry(.1, 12).scale(1, .6, 1); return [...Array(N)].map(() => { const o = new T.Group(), b = new T.Mesh(g, m), q = new T.Mesh(h, wm), p = new T.Mesh(pg, pm); b.renderOrder = 6; q.position.set(-.11, .13, .22); q.renderOrder = 7; p.renderOrder = 5; o.add(b, q, p); sh.g.add(o); return o; }); })();
      const Q = bubs.map((o, i) => ({ o, x: (hash(i, 2) - .5) * 5.2, h: 2.2 + hash(i, 4) * 3.2, s: .45 + hash(i, 6) * .75, e: .5 + i / N * .5 })); Q.forEach(b => { b.o.visible = true; b.on = 1; });
      await tw(3.5 * k, q => { for (const b of Q) { if (!b.on) continue; const e = q / b.e, t = sm(0, 1, e * .55), o = b.o; o.position.set(f.x + b.x * t + sin(q * 9 + b.x * 3) * .16, f.y + .5 + b.h * e * .85, f.z + .25); o.scale.setScalar(b.s * back(cl(e * 5)) * (1 + sin(q * 22 + b.x) * .03)); o.children[2].rotation.set(q * 5 + b.x, q * 7, 0); if (e >= 1) { b.on = 0; o.visible = false; Snd.harp(Math.floor(hash(b.x * 9) * 10)); st.puff('petal', o.position, 5, { c: ['#ffb0d0', '#ffe0ec', '#ffffff'], sp: 1, g: .7, drag: 1, sway: 1.4, life: 1.5, s: .11 }); st.puff('drop', o.position, 5, { sp: 1.2, g: 3, life: .4, s: .03 }); } } }); for (const b of Q) b.o.visible = false; A.visible = true; A.scale.setScalar(.01); A.position.copy(f); await tw(.24, q => A.scale.setScalar(sa * back(q)));
    },
    // 공룡 + 장화: 한 짝만 신고 걷는다
    async shoe({ A, B, a, b, L, sa, sb, k }) {
      const y0 = L(0).y; face(A, a.n, 1); face(B, b.n, 1); await Promise.all([hop(A, L(-2.35), .38, .8), hop(B, L(-1.1), .38, .9)]); await w(.14); const foot = () => v(A.position.x + .33 * sa, A.position.y + (A.rotation.z > 0 ? sin(A.rotation.z) * .35 : 0), A.position.z + .2 * sa), s1 = sb * .52, p = B.position.clone(), d0 = A.position.clone();
      Snd.tone(240, 0, .3, .08, { to: 560, w: 'triangle' }); await tw(.36, q => { A.position.x = d0.x + q * .55; A.rotation.z = sin(q * PI) * .22; B.scale.setScalar(lerp(sb, s1, q)); B.position.lerpVectors(p, foot(), q); }); A.rotation.z = 0; Snd.boing(); pop('쏙!', A.position.clone().add(v(.4, 1.6, 0)), 'num'); await w(.2);
      for (let i = 0; i < 8; i++) { const x = A.position.x, big = i % 2 === 0; await tw(.29 * k, q => { A.position.x = x + .46 * q; A.position.y = y0 + sin(q * PI) * (big ? .3 : .16); A.rotation.z = (big ? .13 : -.1) * sin(q * PI); B.position.copy(foot()); B.rotation.z = A.rotation.z; }); if (big) { Snd.tone(92, 0, .17, .16, { to: 52, w: 'triangle' }); st.shake = .6; dust(L(A.position.x + .3), 8); } else { Snd.tone(620, 0, .1, .08, { to: 820, w: 'triangle' }); st.puff('star', L(A.position.x - .3, .1), 4, { c: GOLDS, sp: 1, g: 0, life: .5, s: .08 }); } if (i < 6) pop(big ? '쿵' : '콩', L(A.position.x, big ? 2 : 1.7), big ? 'num' : 'soft'); } B.rotation.z = 0;
    },
    // 별똥별 + 별 셋: 하늘에 민들레를 그린다
    async draw({ A, B, sa, sb, k, quick }) {
      const C = v(-.75, PY(0) + 3.35, PZ(0) - 2.2), P = []; for (let i = 0; i <= 5; i++) P.push(v(.14 * sin(i * .7), -2.0 + i * .22, 0)); for (let i = 0; i <= 14; i++) { const q = i / 14 * PI * 2 - PI / 2; P.push(v(cos(q) * .95, .1 + sin(q) * .95, 0)); } if (!quick) { tw(.7, q => { st.sunDrop = q * 6; }); st.frame({ x: C.x * .3, y0: PY(0) - .5, y1: PY(0) + 4.9, w: 5.2, z: PZ(0) - 1.5, up: .1, top: 88, bot: 130, ease: 3 }); }
      const star = (p, s = .13, L = 4.6, c = '#fff2b0') => { st.fx.star.L.push({ p, v: v(), g: 0, l: 0, L: L * k, s, c, a: hash(p.x * 7, 1) * 6, w: .5, drag: 0, sway: 0 }); if (st.fx.star.L.length > st.fx.star.max) st.fx.star.L.shift(); }, tail = () => st.puff('star', A.position.clone().add(v(0, .45 * sa, -.05)), 1, { c: GOLDS, sp: .25, g: 0, life: .5, s: .09 });
      Snd.tone(400, 0, .7, .06, { to: 1500 }); const a0 = A.position.clone(), z = v(0, -.45 * sa, 0), p0 = C.clone().add(P[0]).add(z); await tw(.8, q => { const e = sm(0, 1, q); A.position.lerpVectors(a0, p0, e); A.position.x += sin(q * PI * 2) * 1.1; A.scale.setScalar(sa * lerp(1, .8, e)); tail(); }); let i = 0;
      await tw(2.5 * k, q => { const s = q * (P.length - 1), n = Math.min(P.length - 2, Math.floor(s)), p = P[n].clone().lerp(P[n + 1], s - n); A.position.copy(C).add(p).add(z); A.rotation.z = sin(q * 20) * .2; while (i <= Math.floor(s)) { star(C.clone().add(P[i]), i < 6 ? .11 : .15); Snd.harp(i % 11); i++; } if (Math.random() < .7) st.puff('star', C.clone().add(p), 1, { c: GOLDS, sp: .05, g: 0, life: 2.4, s: .05 }); }); A.rotation.z = 0;
      Snd.chime(); hop(A, C.clone().add(v(1.5, .5, .2)), .5, .3); await hop(B, C.clone().add(v(0, -.35, .1)), .6, .6); for (let j = 0; j < 16; j++) { const q = j / 16 * PI * 2; star(C.clone().add(v(cos(q) * .58, .1 + sin(q) * .58, .05)), .1, 1.7, '#ffffff'); } Snd.truth(); st.puff('star', C.clone().add(v(0, .1, .1)), 22, { c: GOLDS, sp: 2.2, g: 0, drag: 1, life: 1.2, s: .1 }); await w(1.15 * k); if (!quick) { this.look(); tw(.7, q => { st.sunDrop = 6 * (1 - q); }).then(() => { st.sunDrop = 0; }); await w(.2); }
    },
    // 임금님 + 궁전: 들어가서 폭죽을 쏜다
    async feast({ A, B, a, pb, sa, sb, k }) {
      face(A, a.n, 0); await hop(A, pb.clone().add(v(0, 0, .95)), .38, .7); A.rotation.y = PI / 2; Snd.wood(); await tw(.5 * k, q => { A.position.z = pb.z + lerp(.95, .4, q); A.position.y = pb.y + abs(sin(q * PI * 3)) * .06; A.scale.setScalar(sa * lerp(1, .3, q)); }); A.visible = false; Snd.tick(4); await w(.15); Snd.fanfare();
      for (let i = 0; i < 7; i++) { const x = [0, -.52, .52][i % 3] * sb, p = pb.clone().add(v(x, 1.5 * sb, 0)), e = p.clone().add(v(x * 1.6 + (hash(i, 4) - .5) * .8, 1.5 + hash(i, 8) * .9, -.3)); Snd.tone(420, 0, .24, .045, { to: 1500 }); tw(.24, q => { const s = p.clone().lerp(e, q); st.puff('star', s, 1, { c: ['#fff2b0'], sp: .1, g: 0, life: .3, s: .09 }); }).then(() => boom(st, e, [FW[i % 6], FW[(i + 2) % 6], '#ffffff'], 18, .85)); tw(.3, q => { B.scale.set(sb * (1 + sin(q * PI) * .04), sb * (1 - sin(q * PI) * .06), sb); }); await w(.3 * k); }
      A.visible = true; face(A, a.n, 0); A.scale.setScalar(sa * .42); const top = pb.clone().add(v(0, 1.68 * sb, .1)); A.position.copy(top); for (let i = 0; i < 3; i++) { await tw(.26, q => { A.position.y = top.y + sin(q * PI) * .4; A.scale.setScalar(sa * .42 * back(cl((i ? 1 : q) + .001))); }); Snd.harp(6 + i * 2); } await w(.2 * k); await tw(.3, q => { A.scale.setScalar(sa * lerp(.42, 1, q)); A.position.y = top.y + sin(q * PI * .5) * .5; });
    },
    // 호랑이 + 얼룩말: 쫓다가 돌아서면 쫓긴다
    async race({ A, B, a, b, L, k }) {
      const y0 = L(0).y, step = g => dust(g.position.clone().setY(y0), 3), run = async (ld, ch, x0, x1, g0, g1, d) => { let s = 0; const dr = Math.sign(x1 - x0); face(A, a.n, dr); face(B, b.n, dr); await tw(d * k, q => { const e = q; ld.position.x = lerp(x0, x1, e); ch.position.x = lerp(x0 - dr * g0, x1 - dr * g1, e); ld.position.y = y0 + abs(sin(q * PI * 6)) * .26; ch.position.y = y0 + abs(sin(q * PI * 6 + 1.2)) * .22; const n = Math.floor(q * 11); if (n > s) { s = n; step(ld); step(ch); Snd.tone(n % 2 ? 150 : 115, 0, .07, .09, { to: 70, w: 'triangle' }); } }); };
      Snd.cat(); face(A, a.n, 1); face(B, b.n, 1); await Promise.all([hop(B, L(-1.55), .36, .8), hop(A, L(-3.0), .36, .8)]); await run(B, A, -1.55, 3.15, 1.45, 1.05, 1.2); st.shake = .3; await Promise.all([hop(A, A.position.clone().setY(y0), .16, .3), hop(B, B.position.clone().setY(y0), .16, .2)]); pop('어?', A.position.clone().add(v(0, 1.4, 0)), 'soft'); Snd.tone(500, 0, .1, .08, { to: 700, w: 'triangle' });
      await run(A, B, 2.1, -3.0, 1.05, 1.0, 1.35); pop('잡았다!', v(-2, y0 + 1.7, A.position.z), 'good'); Snd.seq([76, 79, 84], .07, .08); st.puff('star', v(-2.5, y0 + .8, A.position.z + .2), 14, { c: GOLDS, sp: 1.8, g: 0, life: .8, s: .1 }); await Promise.all([hop(A, A.position.clone().setY(y0), .3, .6), hop(B, B.position.clone().setY(y0), .3, .5)]);
    },
  };
  // id 짝을 ka, kb 자리에서 놀게 한다. quick 이면 이미 본 짝이라 짧게, 화면도 안 옮긴다
  return async function play(id, ka, kb, quick, look) {
    const oa = sh.items[ka], ob = sh.items[kb]; if (!oa || !ob) return; const a = sh.form(oa), b = sh.form(ob), A = a.g, B = b.g; a.busy = b.busy = 1; const pa = spotAt(ka), pb = spotAt(kb), a0 = pa.clone(), b0 = pb.clone(), sa = A.scale.x || 1, sb = B.scale.x || 1, ra = A.rotation.clone(), rb = B.rotation.clone(); a0.y += a.lift; b0.y += b.lift;
    const row = Math.min(ROW - 1, Math.max(spotRC(ka)[0], spotRC(kb)[0]) + 1), L = (x, y = .04, z = .7) => v(x, PY(row) + y, PZ(row) + z), k = quick ? .62 : 1, mid = pa.clone().add(pb).multiplyScalar(.5);
    const back1 = () => { if (!quick && look) look(mid, id); }, bow = on => { if (!quick) tw(.35, q => sh.h.bow((on ? q : 1 - q) * .75)); }; back1(); bow(1); if (!quick) await w(.45);
    await SC[id].call({ look: back1 }, { A, B, a, b, pa, pb, sa, sb, L, k, quick, mid }); bow(0); A.visible = B.visible = true; const s1 = A.scale.clone(), s2 = B.scale.clone(), q1 = v(sa, sa, sa), q2 = v(sb, sb, sb);
    await Promise.all([hop(A, a0, .34, .7), hop(B, b0, .34, .6), tw(.3, q => { A.scale.copy(s1).lerp(q1, q); B.scale.copy(s2).lerp(q2, q); })]); A.rotation.copy(ra); B.rotation.copy(rb); a.busy = b.busy = 0;
  };
}

// ---- 수첩에 붙일 그림. [x, y, z, 크기, 옆으로 돌림, 기울기]
const POSE = {
  moon: { a: [0, .16, .42, .74, 0, -.06], b: [0, 0, -.1, 1.12, 0, 0] }, surf: { a: [.08, .98, .12, .86, -.3, .18], b: [0, 0, 0, 1.1, 0, 0] }, fruit: { a: [-.42, .46, .5, 1, -PI / 2 + .25, -.08, [1.02, 1.22, 1.12]], b: [.55, 0, -.3, 1.14, 0, .05] },
  tea: { a: [-.08, .66, .1, 1, .6, .35], b: [0, 0, 0, 1.02, 0, 0] }, bub: { a: [.62, .72, .2, .8, 0, 0], b: [-.45, 0, 0, 1.12, .25, 0], c: [[1.05, 1.3, 0, .5], [.2, 1.45, .1, .42], [1.2, .5, .1, .4], [.72, 1.75, 0, .32]] }, shoe: { a: [-.12, 0, 0, .94, -.25, .07], b: [.2, .04, .24, .5, PI - .1, .07] },
  draw: { a: [.72, .72, .1, .82, 0, 0], b: [-.45, .1, 0, 1.0, 0, 0] }, feast: { a: [0, 1.3, .12, .42, -PI / 2 + .3, 0], b: [0, 0, 0, .86, 0, 0] }, race: { a: [-.66, .1, .25, .76, -.3, .08], b: [.72, .06, -.1, .8, -.3, -.06] },
};
export function vignette(id) { const g = new T.Group(), P = POSE[id], put = (n, [x, y, z, s, ry, rz, q]) => { const m = FORM[n](); m.position.set(x, y, z); m.rotation.set(0, ry, rz); q ? m.scale.set(...q) : m.scale.setScalar(s); if (m.tick) m.tick(id === 'race' ? .1 : 1.23); g.add(m); }; put(ACT[DUO[id][0]][0], P.a); put(ACT[DUO[id][1]][0], P.b); for (const [x, y, z, s] of P.c || []) put('drop', [x, y, z, s, 0, 0]); return g; }
export function solo(it) { const n = ACT[it][0], m = FORM[n](), g = new T.Group(); const s = { king: 1.1, drop: 1.7, lemon: 1.7, eagle: 1.15, fish: 1.15, comet: 1.35, stars: 1.2, rabbit: 1.15, dino: .88, zebra: .98, tiger: 1.05, cup: .98, boot: .9, scent: 1.2, wave: .92 }[n] || 1; m.scale.setScalar(s); m.position.y = { fish: .75, eagle: .75, lemon: .22, drop: .22, wave: .25, comet: .1, cup: .2, boot: .1 }[n] || 0; m.position.x = { dino: .18, boot: -.14 }[n] || 0; face(m, n, SIDE[n] ? 1 : 0); if (n === 'eagle') m.rotation.y = -PI / 2 + .75; if (n === 'king') m.rotation.y = -PI / 2 + .4; if (m.tick) m.tick(1.23); g.add(m); return g; }

// ---- 행진. 다섯 층을 구불구불 내려오는 한 줄
const XR = 3.0, HOPL = 1.5, SEG = XR * 2, GAP = 1.93;
export const ROAD = SEG * ROW + HOPL * (ROW - 1);
export function road(s) { // s 만큼 걸어온 자리
  if (s <= 0) return { p: v(-XR + s, PY(0) + .05, PZ(0) + .62), d: 1, j: 0 }; let r = 0; while (r < ROW - 1 && s > SEG + HOPL) { s -= SEG + HOPL; r++; } const d = r % 2 ? -1 : 1; if (s <= SEG || r === ROW - 1) return { p: v(d * (-XR + s), PY(r) + .05, PZ(r) + .62), d, j: 0 };
  const q = (s - SEG) / HOPL; return { p: v(d * (XR + sin(q * PI) * .25), lerp(PY(r), PY(r + 1), q) + .05 + 4 * q * (1 - q) * .32, lerp(PZ(r), PZ(r + 1), q) + .62), d: q < .5 ? d : -d, j: 1 };
}
let line = null;
export function parade(sh) {
  line ||= Object.values(DUO).flat().map((it, i) => { const n = ACT[it][0], g = lit(FORM[n]()), s = (SIZE[n] || 1) * .94; g.visible = false; sh.g.add(g); return { it, n, g, s, i, d: 0 }; });
  return { L: line, on(x) { for (const o of line) { o.g.visible = x; o.g.rotation.z = 0; } },
    // s 만큼 간 줄. 앞사람부터 GAP 씩 떨어져 걷는다
    set(s, t, stop) { for (const o of line) { const q = road(s - o.i * GAP), g = o.g, up = LIFT[o.n] || 0, b = stop ? 0 : up ? sin(t * 4 + o.i) * .1 : abs(sin(t * 7 + o.i * .9)) * .17; o.p = q.p; g.position.copy(q.p); g.position.y += up + b; g.scale.setScalar(o.s); if (o.d !== q.d) { o.d = q.d; face(g, o.n, q.d); } if (!stop) g.rotation.z = o.n === 'boot' || o.n === 'cup' || o.n === 'palace' || o.n === 'apricot' || o.n === 'gate' ? sin(t * 7 + o.i) * .09 : 0; if (g.tick) g.tick(t + o.i); } },
    hop(q, h = .5) { for (const o of line) { g2(o, q, h); } }, len: ROAD - .35 };
  function g2(o, q, h) { const y = o.p.y + (LIFT[o.n] || 0); o.g.position.y = y + sin(q * PI) * h; o.g.scale.set(o.s * (1 - sin(q * PI) * .05), o.s * (1 + sin(q * PI) * .08), o.s); }
}
