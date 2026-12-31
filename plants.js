// 뻥튀기 화원: 식물. 자란 정도 g(0~1) 하나로 싹부터 꽃까지 이어서 그린다
import { T, v, lerp, cl, sm, back, GOLD, hash, mix, col, leafy, geo, paint, at, join, blade, Batch, Stem, basis, dir } from './gfx.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI, UP = v(0, 1, 0);
export const LEAF = leafy({ thru: .75, flutter: .05, vein: 1, calm: .05, tone: .34, sheen: .12 }), PETAL = leafy({ thru: .6, flutter: .035, vein: .45 }), STEM = leafy({ thru: .12, calm: .05, tone: .2 }), FLESH = leafy({ thru: .1 }), FINE = leafy({ thru: .5, vein: .6, tone: .2 });
// 잎 모양들: t 는 뿌리 0 → 끝 1. 앞쪽 가느다란 부분은 잎자루
export const petiole = (a, f) => t => t < a ? .05 : Math.max(.05, f((t - a) / (1 - a)));
export const heart = petiole(.18, t => sin(PI * t ** .55) ** .75), oval = petiole(.06, t => sin(PI * t ** .8) ** .8), ovate = petiole(.12, t => sin(PI * t ** .66) ** .85);
export const tint = (a, b, rib, k = .5) => (t, s) => mix(mix(a, b, t * .8 + Math.abs(s) * .15), rib, s === 0 ? k : 0);

export class Plant {
  constructor() { this.g = new T.Group(); this.parts = []; this.o = { g: 0, n: 1, wilt: 0, look: 0, shut: 0, loose: 0, hue: 0 }; this.spots = []; this.tops = []; }
  use(...L) { for (const b of L) { this.parts.push(b); this.g.add(b.m); } return L[0]; }
  shape(o) { Object.assign(this.o, o); this.spots.length = 0; this.tops.length = 0; for (const b of this.parts) if (b.begin) b.begin(); this.build(this.o); for (const b of this.parts) if (b.end) b.end(); return this; }
  spot(p, n) { this.spots.push({ p: p.clone(), n: (n || v(0, 0, 1)).clone().normalize() }); }
  tick() { }
}
// 두 장짜리 떡잎. 모든 싹이 함께 쓴다
export const COTY = blade({ L: .3, W: .1, nu: 5, nv: 2, bend: .5, cup: .2, prof: oval, col: tint('#6fb84a', '#a8dc6c', '#c9f08e') });
export const sprout = (B, top, g, s = 1, yaw = .5) => { const k = back(sm(.04, .2, g)) * (1 - sm(.42, .62, g)) * s; if (k > .01) for (const a of [yaw, yaw + PI]) B.put(top, dir(a, .45), UP, k, '#ffffff'); };

// ---- 해바라기
const SUN = {
  leaf: blade({ L: .74, W: .3, nu: 10, nv: 6, bend: t => -.3 + t * 1.15, cup: .06, wave: [15, .02], prof: heart, col: tint('#2c7a34', '#79b84c', '#c3e08c') }),
  petal: blade({ L: .4, W: .078, nu: 5, nv: 2, bend: t => .1 - t * .5, cup: .5, prof: t => sin(PI * (t * .9 + .08) ** .8) ** .7, col: (t, s) => mix(mix('#f08a12', '#ffc21a', t * 2.2), '#ffe25a', t * t + (s ? .1 : 0)) }),
  sepal: blade({ L: .3, W: .075, nu: 5, nv: 2, bend: t => -t * 2.5, cup: .3, prof: t => (1 - t) ** .6 * (t < .1 ? .8 : 1), col: tint('#3f8a3a', '#7fbf55', '#a5d873') }),
  dome: paint(new T.SphereGeometry(1, 20, 7, 0, PI * 2, 0, PI / 2), (x, y) => mix('#3a2012', '#6b3a16', 1 - y)),
  seed: paint(new T.ConeGeometry(.5, 1.1, 5, 1), (x, y) => y > 0 ? '#ffffff' : '#a08870'),
};
class Sun extends Plant {
  constructor() {
    super(); this.st = this.use(new Stem(14, 8, STEM, '#4c9440', '#7fb850')); this.br = [0, 1].map(() => this.use(new Stem(8, 6, STEM, '#5c9f45', '#7fb850')));
    this.cot = this.use(new Batch(COTY, LEAF, 2)); this.lf = this.use(new Batch(SUN.leaf, LEAF, 12)); this.pt = this.use(new Batch(SUN.petal, PETAL, 110)); this.sp = this.use(new Batch(SUN.sepal, LEAF, 42)); this.dm = this.use(new Batch(SUN.dome, FLESH, 3)); this.sd = this.use(new Batch(SUN.seed, FLESH, 260, false));
  }
  head(c, N, s, b, big) {
    const [X, Y] = basis(N), ring = (n, r, off, open, B, k, tone) => { for (let i = 0; i < n; i++) { const a = (i + off) / n * PI * 2, q = X.clone().multiplyScalar(cos(a)).addScaledVector(Y, sin(a)), o = open(i), f = q.clone().multiplyScalar(sin(o)).addScaledVector(N, cos(o)), u = N.clone().multiplyScalar(sin(o)).addScaledVector(q, -cos(o)); B.put(c.clone().addScaledVector(q, r * s), f, u, k(i), tone(i)); } };
    const R = .2;
    const cc = c; c = cc.clone().addScaledVector(N, -.05 * s * b); ring(big ? 14 : 11, lerp(.1, .16, b), .3, i => lerp(1.25, 2.2, sm(0, .55, b)), this.sp, () => s * lerp(1, .6, sm(0, .6, b)), i => mix('#ffffff', '#cfe8b0', hash(i))); c = cc;
    if (b > .02) {
      ring(big ? 19 : 15, R * .9, 0, i => lerp(.1, 1.5 + hash(i, 3) * .16, back(b)), this.pt, i => { const k = s * (.95 + hash(i, 1) * .16); return [k, k, k * lerp(.2, 1.02, b)]; }, i => mix('#ffffff', '#ffd98a', hash(i, 7) * .6));
      ring(big ? 17 : 13, R * .82, .5, i => lerp(.05, 1.22 + hash(i, 5) * .14, back(b)), this.pt, i => { const k = s * (.86 + hash(i, 2) * .14); return [k, k, k * lerp(.2, .95, b)]; }, i => mix('#fff6d8', '#ffffff', hash(i, 9)));
    }
    const k = s * R * lerp(.75, 1.08, b); this.dm.put(c.clone().addScaledVector(N, .012 * s), X, N, [k, k * .42, k]);
    const m = big ? 130 : 60; for (let i = 0; i < m; i++) { const r = Math.sqrt((i + .5) / m), a = i * GOLD, h = Math.sqrt(1 - r * r * .96) * .42; const p = c.clone().addScaledVector(X, cos(a) * r * k).addScaledVector(Y, sin(a) * r * k).addScaledVector(N, h * k + .01 * s); const z = N.clone().addScaledVector(X, cos(a) * r * .7).addScaledVector(Y, sin(a) * r * .7);
      const y = k * (big ? .2 : .27) * (r > .72 ? 1.25 : 1); this.sd.put(p, basis(z)[0], z, y, r < .36 ? mix('#7f8a30', '#a3a544', hash(i)) : r < .7 ? mix('#5a3014', '#8a4c1e', hash(i)) : mix('#e0901c', '#ffcf48', hash(i))); }
    this.tops.push({ p: c.clone(), n: N.clone(), r: .62 * s });
  }
  build({ g, n, wilt: w, look }) {
    const h = .06 + 1.62 * sm(0, .84, g), b = sm(.8, 1, g), th = lerp(.018, .05, sm(.1, .8, g));
    const f = t => v(sin(t * 2.7) * .05 * h + w * .12 * t * t, h * (t - w * .2 * t * t * t), (b * .1 + w * .34) * t ** 3 * h * .6);
    this.st.set(f, t => lerp(th * 1.15, th * .8, t));
    sprout(this.cot, f(1), g, 1.15);
    for (let i = 0; i < 9; i++) { const a = .27 + i * .055, s = back(sm(a, a + .24, g)); if (s < .02) continue; const t = .16 + i * .082, p = f(t), y = i * 2.4 + .7, up = lerp(1.1, .42 - i * .02, sm(a, a + .3, g)) - w * 1.15; const k = s * (1.05 - i * .052); const d = dir(y, up); this.lf.put(p, d, v(0, 1, .55), k, mix('#ffffff', '#e8f5c0', hash(i, 4))); this.spot(p.clone().addScaledVector(d, k * .42).add(v(0, .03, 0)), v(0, 1, .3)); }
    for (let i = 1; i < 5; i++) this.spot(f(i / 5).add(v(0, 0, th)), v(0, 0, 1));
    const bud = sm(.5, .78, g); this.br.forEach(q => { q.m.visible = false; });
    if (bud > .02) {
      const face = dir(look, lerp(1.25, .28, b) - w * 1.1); this.head(f(1), face, lerp(.35, 1.02, bud) * lerp(.82, 1, b), b, true);
      const kb = sm(.62, .85, g); for (let i = 0; i < n - 1; i++) { const p = f(.4 + i * .13), y = i ? -1.35 : 1.3, L = .6 * kb, e = t => p.clone().add(v(sin(y) * L * 1.12 * sin(t * 1.5), L * .62 * t * t + t * .04, cos(y) * L * t * .5 + t * .28 * L)); this.br[i].m.visible = kb > .02; this.br[i].set(e, t => lerp(.03, .022, t)); this.head(e(1), dir(look + y * .55, lerp(1.2, .3, b) - w), lerp(.2, .56, kb) * lerp(.8, 1, b), b, false); }
    }
  }
}

// ---- 선인장
const CAC = {
  rad: y => y < .5 ? lerp(.8, 1, sin(y * PI)) : Math.max(0, 1 - ((y - .5) / .5) ** 2.8) ** .5,
  spine: (() => { const L = []; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + .3, k = i === 0 ? 0 : 1; L.push(at(new T.ConeGeometry(.007, k ? .1 : .14, 3, 1, true).translate(0, k ? .05 : .07, 0), 0, 0, 0, 0, a, k * 1.02)); } return paint(join(L), (x, y, z) => mix('#fff3d0', '#e8a25a', Math.hypot(x, y, z) * 6)); })(),
  petal: blade({ L: .3, W: .062, nu: 6, nv: 2, bend: t => -.45 + t * 1.2, cup: .3, prof: t => sin(PI * (t * .88 + .1)) ** .75, col: t => mix('#ff2f92', '#ff9fd0', t * 1.15) }),
  hair: paint(new T.CylinderGeometry(.006, .004, .11, 4).translate(0, .055, 0), (x, y) => y > .08 ? '#ffe14a' : '#fff6c8'),
};
class Cac extends Plant {
  constructor() {
    super(); this.R = 11; this.N = 66; this.M = 15; this.bodies = [0, 1, 2].map(() => { const n = (this.N + 1) * (this.M + 1), I = []; for (let i = 0; i < this.M; i++) for (let j = 0; j < this.N; j++) { const a = i * (this.N + 1) + j, b = a + this.N + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const q = geo(new Array(n * 3).fill(0), I, new Array(n * 3).fill(1)); const m = new T.Mesh(q, FLESH); m.castShadow = true; m.frustumCulled = false; this.g.add(m); return m; });
    this.sp = this.use(new Batch(CAC.spine, FINE, 260, false)); this.pt = this.use(new Batch(CAC.petal, PETAL, 90)); this.hr = this.use(new Batch(CAC.hair, FINE, 60, false)); this.plump = 1;
  }
  body(m, c, r, h, plump) { // 물을 머금으면 골이 펴진다
    const { R, N, M } = this, P = m.geometry.attributes.position.array, C = m.geometry.attributes.color.array, dep = .17 - .11 * plump, rad = CAC.rad; let k = 0; m.visible = r > .01; if (!m.visible) return;
    const lo = col('#2f7d5a'), hi = col('#7cc47a'), top = col('#b7e08a');
    for (let i = 0; i <= M; i++) { const y = i / M, q = i === 0 ? .55 : i === M ? 0 : rad(y); for (let j = 0; j <= N; j++) { const a = j / N * PI * 2, w = .5 + .5 * cos(a * R), rr = r * q * (1 - dep + dep * w ** .7); P[k] = c.x + sin(a) * rr; P[k + 1] = c.y + y * h; P[k + 2] = c.z + cos(a) * rr; const cc = lo.clone().lerp(hi, w ** 1.3).lerp(top, Math.max(0, y - .72) * 1.4); C[k] = cc.r; C[k + 1] = cc.g; C[k + 2] = cc.b; k += 3; } }
    m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true; m.geometry.computeVertexNormals();
    const rows = Math.max(3, Math.round(h * 9)); for (let i = 0; i < rows; i++) { const y = (i + .7) / (rows + .4), q = rad(y); for (let j = 0; j < R; j++) { const a = j / R * PI * 2, n = dir(a, (y - .45) * 1.4), p = v(c.x + sin(a) * r * q, c.y + y * h, c.z + cos(a) * r * q); this.sp.put(p, basis(n)[0], n, .5 + r * 1.1); if (cos(a) > .3 && i % 2) this.spot(p, n); } }
  }
  build({ g, n, wilt: w }) {
    const s = sm(-.05, .8, g), b = sm(.8, 1, g), pl = cl(this.plump - w * 1.1, 0, 1), r = lerp(.07, .37, s) * (1 - w * .1), h = lerp(.1, 1.0, s) * (1 - w * .08);
    this.body(this.bodies[0], v(0, -.03, 0), g < .01 ? 0 : r, h, pl);
    const k = sm(.45, .85, g); this.body(this.bodies[1], v(r * 1.05, -.05, .1), k * .16, k * .3, pl); this.body(this.bodies[2], v(-r * .95, -.05, .2), sm(.6, 1, g) * .12, sm(.6, 1, g) * .22, pl);
    if (g > .62) for (let q = 0; q < n; q++) {
      const a = q ? (q === 1 ? 1.15 : -1.2) : 0, t = q ? .27 : 0, N = v(sin(a) * (q ? 1.0 : .1), q ? .8 : 1, cos(a) * (q ? 1 : .55) + (q ? .2 : 0)).normalize(), c = v(sin(a) * t, h - .035 - (q ? .11 : 0), cos(a) * t + (q ? .02 : .05)), z = (q ? .95 : 1.3) * sm(.62, .82, g), [X, Y] = basis(N);
      for (const [m, o0, o1, sc, tone] of [[11, .1, 1.42, 1.12, '#ffffff'], [10, .06, 1.0, 1, '#ffe8f4'], [8, .03, .62, .8, '#fff4fa']]) for (let i = 0; i < m; i++) { const A = (i + (m % 2) * .5) / m * PI * 2, d = X.clone().multiplyScalar(cos(A)).addScaledVector(Y, sin(A)), o = lerp(o0, o1, back(b)), f = d.clone().multiplyScalar(sin(o)).addScaledVector(N, cos(o)), u = N.clone().multiplyScalar(sin(o)).addScaledVector(d, -cos(o)); this.pt.put(c.clone().addScaledVector(d, .03 * z), f, u, [z * sc * lerp(.6, 1, b), z * sc, z * sc * lerp(.62, 1, b)], tone); }
      if (b > .2) for (let i = 0; i < 15; i++) { const A = i * GOLD, d = X.clone().multiplyScalar(cos(A)).addScaledVector(Y, sin(A)), f = N.clone().addScaledVector(d, .12 + i * .03); this.hr.put(c.clone().addScaledVector(d, .012 + i * .0018), basis(f)[0], f, z * (.7 + b * .5)); }
      this.tops.push({ p: c.clone().addScaledVector(N, .1 * z), n: N, r: .4 * z });
    }
  }
}

// ---- 파리지옥
const FLY = {
  lobe: (() => { // 덫 한 짝. 안쪽은 붉고 바깥은 풀빛. 가장자리에 속눈썹 같은 이
    const nu = 12, nv = 5, P = [], C = [], I = [], L = .4, W = .2; const f = (a, b) => { const e = Math.sqrt(Math.max(0, 1 - (2 * a - 1) ** 2)) ** .75; return v(b * e * W + .004, -sin(b * PI * .55) * .055 * e + b * b * .03 * e, (a - .5) * L); };
    for (const inner of [1, 0]) { const o = P.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = f(i / nu, j / nv); P.push(p.x, p.y - (inner ? 0 : .012), p.z); const c = inner ? mix(mix('#d3283f', '#f0566a', j / nv), '#ffb08a', j === nv ? .5 : 0) : mix('#6fae3e', '#a9d15a', j / nv); C.push(c.r, c.g, c.b); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j, b = a + nv + 1; inner ? I.push(a, b, a + 1, b, b + 1, a + 1) : I.push(a, a + 1, b, b, a + 1, b + 1); } }
    const q = geo(P, I, C), T0 = []; for (let i = 0; i < 11; i++) { const a = .1 + i * .08, p = f(a, 1), c = paint(new T.ConeGeometry(.0085, .115, 4, 1).translate(0, .055, 0), (x, y) => mix('#8fc452', '#e6f3a2', y * 8)); T0.push(at(c, p.x - .004, p.y, p.z, (a - .5) * .9, 0, -1.02)); } return join([q, ...T0]);
  })(),
  hair: paint(new T.ConeGeometry(.005, .06, 3).translate(0, .03, 0), () => '#5b0f1c'),
  wing: blade({ L: .5, W: .1, nu: 7, nv: 4, bend: t => -.25 + t * .7, crease: .35, prof: t => t < .12 ? .25 + t * 2 : t > .93 ? .16 : .45 + .55 * sin(PI * t ** 1.4), col: tint('#3f9140', '#9ccf55', '#cfe98a') }),
  petal: blade({ L: .24, W: .1, nu: 4, nv: 4, bend: t => -.3 + t * 1.1, cup: .25, prof: t => sin(PI * (t * .86 + .1) ** 1.3) ** .7, col: (t, s) => mix('#dff0c0', '#ffffff', t * 2 + Math.abs(s) * .4) }),
};
class Fly extends Plant {
  constructor() { super(); this.wg = this.use(new Batch(FLY.wing, LEAF, 9)); this.lb = this.use(new Batch(FLY.lobe, leafy({ thru: .45 }), 18)); this.hr = this.use(new Batch(FLY.hair, FINE, 54, false)); this.cot = this.use(new Batch(COTY, LEAF, 2)); this.st = this.use(new Stem(12, 6, STEM, '#5f9e46', '#a5cf66')); this.tw = [0, 1, 2].map(() => this.use(new Stem(5, 5, STEM, '#8bbf58', '#a5cf66'))); this.pt = this.use(new Batch(FLY.petal, PETAL, 15)); this.eye = this.use(new Batch(paint(new T.IcosahedronGeometry(.032, 1), () => '#d9c94a'), FINE, 3)); this.snap = new Array(7).fill(0); this.traps = []; }
  build({ g, n, wilt: w, shut }) {
    const b = sm(.8, 1, g), N = 7; this.traps.length = 0; sprout(this.cot, v(0, .03, 0), g, .8);
    for (let i = 0; i < N; i++) {
      const a0 = .1 + i * .085, s = back(sm(a0, a0 + .24, g)); if (s < .02) continue; const front = i === 0, yaw = front ? .1 : i * 2.39 + .25, up = (front ? .62 : i % 2 ? .52 : .95) - w * .8, k = s * (front ? 1.18 : .98 - i * .03), d = dir(yaw, up), base = dir(yaw, 0).multiplyScalar(.04); base.y = .01;
      this.wg.put(base, d, UP, k, mix('#ffffff', '#e4f7c0', hash(i)));
      const c = Math.cos(.05), e = base.clone().addScaledVector(d, .46 * k).add(v(0, -.012, 0)), F = dir(yaw, up - .12), Uu = v().crossVectors(F, v().crossVectors(UP, F)).normalize(), S = v().crossVectors(Uu, F).normalize(), m = e.clone().addScaledVector(F, .19 * k);
      const o = cl(Math.max(i === 0 ? shut : 0, this.snap[i])), th = lerp(.72, 1.5, o);              // 벌린 각
      for (const q of [1, -1]) { const side = S.clone().multiplyScalar(q), f = F.clone().multiplyScalar(q), x = side.clone().multiplyScalar(cos(th)).addScaledVector(Uu, sin(th)), u = v().crossVectors(f, x); this.lb.put(m, f, u, k * 1.12, mix('#ffffff', '#ffe9e0', hash(i, 3)));
        if (o < .8) for (let j = 0; j < 3; j++) this.hr.put(m.clone().addScaledVector(x, .1 * k).addScaledVector(u, -.028 * k).addScaledVector(F, (j - 1) * .07 * k), basis(u)[0], u, k * (1 - o)); }
      this.traps.push({ p: m.clone().addScaledVector(Uu, .1 * k), n: Uu.clone().addScaledVector(v(0, 0, 1), .4).normalize(), i }); if (!front) this.spot(e.clone().addScaledVector(F, .1 * k).addScaledVector(Uu, -.035 * k).add(v(0, .05, .06)), v(0, 1, .6)); this.spot(base.clone().addScaledVector(d, .3 * k).add(v(0, .03, .02)), v(0, 1, .4));
    }
    const k = sm(.6, .84, g), h = 1.38 * k; this.st.m.visible = k > .02; this.tw.forEach((q, i) => { q.m.visible = k > .3 && i < n; }); if (k < .02) return;
    const f = t => v(sin(t * 2) * .05 - .04, h * t * (1 - w * .15 * t), -.06 + sin(t * 3) * .03 + w * .3 * t * t); this.st.set(f, t => lerp(.024, .017, t));
    for (let i = 0; i < n; i++) { const y = [.2, 2.1, -1.9][i], p = f([1, .93, .86][i]), L = .2 * k, e = t => p.clone().add(v(sin(y) * L * t, L * .75 * t, cos(y) * L * t)); this.tw[i].set(e, .012); const c = e(1), Nn = v(sin(y) * .5, .55, .75).normalize(), [X, Y] = basis(Nn); for (let j = 0; j < 5; j++) { const A = j / 5 * PI * 2 + i, q = X.clone().multiplyScalar(cos(A)).addScaledVector(Y, sin(A)), o = lerp(.12, 1.25, back(b)); this.pt.put(c, q.clone().multiplyScalar(sin(o)).addScaledVector(Nn, cos(o)), Nn.clone().multiplyScalar(sin(o)).addScaledVector(q, -cos(o)), [k * lerp(.6, 1, b), k, k * lerp(.45, 1, b)]); } if (b > .3) this.eye.put(c.clone().addScaledVector(Nn, .025), X, Nn, b); this.tops.push({ p: c, n: Nn, r: .26 }); }
  }
}

// ---- 나팔꽃
const MOR = {
  leaf: blade({ L: .42, W: .19, nu: 9, nv: 6, bend: t => -.2 + t * 1.1, cup: .16, prof: petiole(.26, t => sin(PI * t ** .5) ** .7 * (1 - .25 * t)), col: tint('#2f8a45', '#7cc65c', '#bfe894') }),
  pole: paint(new T.CylinderGeometry(.017, .02, 1, 7).translate(0, .5, 0), (x, y) => mix('#c99a52', '#ecc985', y)),
  cup: blade({ L: .1, W: .022, nu: 3, nv: 2, bend: -.6, prof: t => 1 - t * .8, col: tint('#4d9a44', '#8fcf66', '#8fcf66') }),
};
class Mor extends Plant {
  constructor() {
    super(); this.pl = this.use(new Batch(MOR.pole, FLESH, 3)); this.st = this.use(new Stem(84, 5, STEM, '#4b9446', '#93c95e')); this.lf = this.use(new Batch(MOR.leaf, LEAF, 18)); this.cot = this.use(new Batch(COTY, LEAF, 2)); this.cp = this.use(new Batch(MOR.cup, LEAF, 45)); this.tube = [0, 1, 2].map(() => this.use(new Stem(6, 5, STEM, '#5da24a', '#93c95e')));
    const A = this.A = 40, H = this.H = 13, I = []; for (let i = 0; i < H; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const n = (A + 1) * (H + 1); this.fg = geo(new Array(n * 3).fill(0), I, new Array(n * 3).fill(1)); this.fl = this.use(new Batch(this.fg, leafy({ thru: .8 }), 9));
  }
  trumpet(b) { // 봉오리는 비틀어 말려 있고, 피면 나팔처럼 벌어진다. 살 다섯 줄은 옅은 별 모양
    const { A, H } = this, P = this.fg.attributes.position.array, C = this.fg.attributes.color.array; let k = 0; const deep = col('#4a34c8'), rim = col('#7d6bf0'), white = col('#fff4e0'), star = col('#c9b8ff'), pk = col('#b04fd8');
    for (let i = 0; i <= H; i++) { const t = i / H, c0 = .03 + .035 * sin(PI * cl(t * 1.05) ** .7) * (t < .98 ? 1 : .2), fl = cl((t - .42) / .58), o0 = .032 + .022 * t + .27 * fl ** 2.1, z0 = t * .4, z1 = .3 * sin(cl(t * 1.12) * PI / 2) + .015 * t - .02 * fl ** 6;
      for (let j = 0; j <= A; j++) { const a = j / A * PI * 2, ray = (.5 + .5 * cos(a * 5)), tw = (1 - b) * t * 2.6, r = lerp(c0 * (1 - .22 * ray * t), o0 * (1 + .035 * ray * fl - .02 * (1 - ray) * fl), b); P[k] = cos(a + tw) * r; P[k + 1] = lerp(z0, z1, b); P[k + 2] = sin(a + tw) * r;
        const c = white.clone().lerp(pk, sm(.28, .5, t) * .75).lerp(deep, sm(.45, .72, t)).lerp(rim, sm(.8, 1, t) * .55).lerp(star, sm(.35, .55, t) * cl((ray - .72 - t * .12) * 4.5)); if (b < .5) c.lerp(ray > .5 ? white : deep, (1 - b * 2) * .55); C[k] = c.r; C[k + 1] = c.g; C[k + 2] = c.b; k += 3; } }
    this.fg.attributes.position.needsUpdate = this.fg.attributes.color.needsUpdate = true; this.fg.computeVertexNormals();
  }
  build({ g, n, wilt: w, loose, look }) {
    const b = sm(.8, 1, g), up = sm(.1, .8, g), TOP = 1.72, R = .3, apex = v(0, TOP, 0), pk = sm(.02, .2, g);
    if (pk > .02) for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + .5, p = v(sin(a) * R, -.05, cos(a) * R), d = apex.clone().add(v(-sin(a) * .06, .06, -cos(a) * .06)).sub(p); this.pl.put(p, basis(d.clone().normalize())[0], d, [1, d.length() * pk, 1]); }
    const len = lerp(.03, 1, up), rad = y => lerp(R * .98, .035, cl(y / TOP)) + .02, turns = 3.1, tight = 1 - loose * .42;
    const hel = t => { const y = t * len * TOP * .97 + .02, a = .5 - t * len * turns * PI * 2 * -1; return v(sin(a) * rad(y), y, cos(a) * rad(y)); };   // 위에서 보면 시계 반대 방향
    const E = hel(tight), Tn = hel(tight).sub(hel(tight - .02)).normalize().multiplyScalar(.9).add(v(.55, .2, .55)).normalize(), f = t => { if (g < .3) { const y = t * (.05 + g * .9); return v(sin(t * 2) * .03, y, .02 * t).lerp(hel(t), sm(.18, .3, g)); } if (t <= tight) return hel(t); const s = (t - tight) * 2.1; return E.clone().addScaledVector(Tn, s).add(v(0, -s * s * 1.1, 0)); };
    this.st.set(f, t => lerp(.021, .009, t)); sprout(this.cot, f(1), g, .9);
    for (let i = 0; i < 16; i++) { const a = .24 + i * .034, s = back(sm(a, a + .2, g)); if (s < .02) continue; const t = .05 + i * .058, p = f(t), out = v(p.x, 0, p.z).normalize(), y = Math.atan2(out.x, out.z) + (i % 2 ? .45 : -.45), d = dir(y, .5 - w * 1.4), k = s * (1.08 - i * .028); this.lf.put(p, d, v(out.x * .5, 1, out.z * .5), k, mix('#ffffff', '#e2f8c8', hash(i, 2))); if (cos(y) > -.2) this.spot(p.clone().addScaledVector(d, .24 * k).addScaledVector(out, .02), out.clone().add(v(0, .8, .4))); }
    this.trumpet(back(b) > 1.06 ? 1.06 : back(b)); const N = n * 2 + 1, k = sm(.6, .8, g); this.tube.forEach(q => { q.m.visible = false; });
    // 꽃은 앞쪽을 보게 고른다
    if (k > .02) for (let i = 0; i < N; i++) { const y0 = [.98, .56, .74, .33, .82, .2, .5][i], ang = [.1, -.75, .95, .55, -1.1, -.55, 1.5][i], yy = y0 * TOP * .93, r = rad(yy) + .1, hang = y0 > tight * len * .92 ? 1 - cl(loose * 3) : 1, p = v(sin(ang) * r, yy, cos(ang) * r), nn = v(sin(ang + look * .4) * 1.0, .42 - w, cos(ang) * 1).normalize(), s = k * (i % 3 === 1 ? .8 : .88) * hang; if (s < .02) continue; this.fl.put(p, basis(nn)[0], nn, s, ['#ffffff', '#ffe3f6', '#eaf0ff'][i % 3]); const [X, Y] = basis(nn); for (let j = 0; j < 5; j++) { const A = j / 5 * PI * 2, q = X.clone().multiplyScalar(cos(A)).addScaledVector(Y, sin(A)); this.cp.put(p.clone().addScaledVector(q, .026 * s).addScaledVector(nn, -.01), nn.clone().addScaledVector(q, .45), q, s); } this.tops.push({ p: p.clone().addScaledVector(nn, .3 * s), n: nn, r: .3 * s }); }
  }
}

// ---- 미모사
const MIM = {
  leaflet: blade({ L: .088, W: .0175, nu: 3, nv: 2, bend: .15, cup: .3, prof: t => t < .02 ? .3 : sin(PI * (t * .9 + .06) ** .85) ** .55, col: tint('#3c9a4e', '#86d06a', '#a8e48c', .35) }),
  rib: paint(new T.CylinderGeometry(.0045, .0065, 1, 4).translate(0, .5, 0), (x, y) => mix('#a8705a', '#7cbf5c', y)),
  hair: paint(new T.CylinderGeometry(.0022, .0032, .125, 3, 1, true).translate(0, .0625, 0), (x, y) => y > .1 ? '#ffe9f6' : mix('#ff5fb4', '#ffa6dc', y * 9)),
  core: paint(new T.IcosahedronGeometry(.045, 1), () => '#e0559f'),
};
class Mim extends Plant {
  constructor() { super(); this.st = [0, 1, 2, 3].map(() => this.use(new Stem(9, 6, STEM, '#8a5a48', '#6fae52'))); this.rb = this.use(new Batch(MIM.rib, STEM, 80)); this.lt = this.use(new Batch(MIM.leaflet, leafy({ thru: .7, flutter: .03 }), 1000)); this.cot = this.use(new Batch(COTY, LEAF, 2)); this.hr = this.use(new Batch(MIM.hair, FINE, 520, false)); this.cr = this.use(new Batch(MIM.core, FINE, 7)); this.fold = new Array(14).fill(0); this.leaves = []; }
  build({ g, n, wilt: w }) {
    const b = sm(.8, 1, g), H = sm(.05, .82, g); this.leaves.length = 0; sprout(this.cot, v(0, .1 * sm(0, .15, g), 0), g, .8);
    const stem = [[.1, .98, .1], [1.75, .82, .42], [-1.6, .8, .46], [3.0, .66, .5]], S = stem.map(([y, h, o], i) => { const k = sm(i * .1, .55 + i * .1, g), L = h * k; return { k, f: t => v(sin(y) * o * L * t ** 1.2, L * t * (1 - .12 * t), cos(y) * o * L * t ** 1.2 * .8), y }; });
    S.forEach((s, i) => { this.st[i].m.visible = s.k > .02; if (s.k > .02) this.st[i].set(s.f, t => lerp(.024, .012, t)); });
    // 잎: 잎자루 끝에서 손가락처럼 네 갈래, 갈래마다 작은 잎이 마주난다
    const LV = [[0, .98, .2], [0, .66, -1.1], [0, .5, 1.3], [1, .97, 1.0], [1, .6, 2.2], [2, .97, -1.0], [2, .6, .1], [3, .97, 2.9], [0, .82, 2.7], [1, .8, .15], [2, .8, -2.3]];
    LV.forEach(([si, t, y], i) => {
      const a0 = .2 + i * .045, s = back(sm(a0, a0 + .22, g)); if (s < .03 || S[si].k < .1) return; const F = cl(this.fold[i] + w * .9), p = S[si].f(t), up = lerp(.55, -.75, F), P = .2 * s, d = dir(y, up), e = p.clone().addScaledVector(d, P); this.rb.put(p, basis(d)[0], d, [1.2, P, 1.2]);
      for (let q = 0; q < 4; q++) { const sp = (q - 1.5) * lerp(.46, .1, F), r = dir(y + sp, lerp(.12, -.55, F) + (q % 3 ? .06 : -.06)), L = .36 * s * (q % 3 ? 1.05 : .92); this.rb.put(e, basis(r)[0], r, [.8, L, .8]); const sd = v().crossVectors(r, MUP).normalize(), nn = v().crossVectors(sd, r).normalize();
        for (let j = 0; j < 11; j++) { const u = (j + .9) / 11.4, c = e.clone().addScaledVector(r, L * u), z = s * (.75 + .5 * sin(PI * u ** .8)); for (const m of [1, -1]) { const f = sd.clone().multiplyScalar(m * lerp(1, .16, F)).addScaledVector(r, lerp(.3, 1, F)).addScaledVector(nn, lerp(.08, .42, F)); this.lt.put(c, f, nn.clone().addScaledVector(sd, -m * F * 2.2), z, F > .5 ? '#d8efc8' : '#ffffff'); } } }
      this.leaves.push({ i, p: e.clone().addScaledVector(dir(y, .1), .17 * s) }); this.spot(e, v(0, 1, .4));
    });
    const N = n * 2, k = sm(.62, .82, g); if (k > .02) for (let i = 0; i < N; i++) { const [si, t, y, L] = [[0, .9, .3, .34], [1, .85, .8, .3], [2, .86, -.6, .3], [0, .72, -1.4, .3], [1, .66, .2, .3], [2, .62, .5, .32]][i], p = S[si].f(t), d = dir(y, .95 - w * 1.6), c = p.clone().addScaledVector(d, L * k); this.rb.put(p, basis(d)[0], d, [1.1, L * k, 1.1]); const z = k * lerp(.42, 1, back(b)); this.cr.put(c, X0, UP, z); for (let j = 0; j < 84; j++) { const q = 1 - (j + .5) / 84 * 2, r = Math.sqrt(1 - q * q), a = j * GOLD, nn = v(cos(a) * r, q, sin(a) * r); this.hr.put(c.clone().addScaledVector(nn, .03 * z), basis(nn)[0], nn, [z, z * lerp(.35, 1, b), z], hash(j, i) > .5 ? '#ffffff' : '#ffd9ef'); } this.tops.push({ p: c, n: v(0, .4, 1).normalize(), r: .24 }); }
  }
}
const X0 = v(1, 0, 0), MUP = v(0, 1, .7).normalize();

// ---- 수국
const HYD = {
  leaf: blade({ L: .62, W: .23, nu: 11, nv: 6, bend: t => -.25 + t * 1.35, crease: .28, wave: [34, .012], prof: ovate, col: (t, s) => mix(mix('#2a7440', '#5fae52', t * .6 + Math.abs(s) * .3), '#a9dc86', s === 0 ? .5 : (Math.abs(s) < .7 && Math.round(t * 11) % 2 ? .16 : 0)) }),
  floret: (() => { const p = blade({ L: .088, W: .047, nu: 3, nv: 2, bend: t => -.35 + t * .9, cup: .18, prof: t => sin(PI * (t * .82 + .12) ** .95) ** .6, col: t => mix('#ffffff', '#dfe6ff', 1 - t) }), L = []; for (let i = 0; i < 4; i++) L.push(at(p, 0, 0, 0, -.12, i * PI / 2, 0)); const d = paint(new T.OctahedronGeometry(.011), () => '#fff6c0'); L.push(at(d, 0, .012, 0)); return join(L); })(),
};
class Hyd extends Plant {
  constructor() { super(); this.st = [0, 1, 2].map(() => this.use(new Stem(9, 7, STEM, '#8d6a48', '#6fa552'))); this.lf = this.use(new Batch(HYD.leaf, LEAF, 22)); this.cot = this.use(new Batch(COTY, LEAF, 2)); this.fl = this.use(new Batch(HYD.floret, leafy({ thru: .5, flutter: .05 }), 330)); }
  tone(h, r) { const a = h < 0 ? mix('#a884ea', '#4f86f5', -h) : mix('#a884ea', '#ff6fae', h), b = h < 0 ? mix('#c4a4f4', '#93c4ff', -h) : mix('#c4a4f4', '#ffb4cf', h); return mix(a, b, r); }
  build({ g, n, wilt: w, hue }) {
    const b = sm(.8, 1, g); sprout(this.cot, v(0, .12 * sm(0, .18, g), 0), g, 1);
    const S = [[.15, .92, .1], [1.5, .74, .5], [-1.45, .7, .52]].map(([y, h, o], i) => { const k = sm(i * .08, .6 + i * .08, g), L = h * k; return { k, y, f: t => v(sin(y) * o * L * t, L * t * (1 - w * .28 * t * t) - w * .1 * t ** 3, cos(y) * o * L * t * .5 + (i ? .1 * t * L : 0) + w * .22 * t * t) }; });
    S.forEach((s, i) => { this.st[i].m.visible = s.k > .02; if (s.k > .02) this.st[i].set(s.f, t => lerp(.032, .021, t)); });
    let id = 0; S.forEach((s, i) => { for (let j = 0; j < 3; j++) { const a0 = .2 + i * .05 + j * .11, z = back(sm(a0, a0 + .26, g)); if (z < .02 || s.k < .1) continue; const t = .3 + j * .27, p = s.f(t); for (const m of [0, PI]) { const y = s.y + j * 1.45 + m + .5, d = dir(y, .42 - w * 1.35), k = z * (1.02 - j * .1); this.lf.put(p, d, UP, k, mix('#ffffff', '#dff2c4', hash(id++, 5))); if (cos(y) > -.3) this.spot(p.clone().addScaledVector(d, .36 * k).add(v(0, .04, 0)), v(0, 1, .4)); } } });
    const k = sm(.55, .82, g); if (k > .02) S.forEach((s, i) => {
      const open = i < n; if (!open && b > 0) { } const p = s.f(1), z = k * (i ? .82 : 1) * lerp(.55, open ? 1 : .62, b), R = .335 * z, N = v(sin(s.y) * .3 * (i ? 1 : 0), 1, .5 - w * .2).normalize(), c = p.clone().addScaledVector(N, R * .62), m = i ? 92 : 124;
      for (let j = 0; j < m; j++) { const q = 1 - (j + .5) / m * 1.72, r = Math.sqrt(Math.max(0, 1 - q * q)), a = j * GOLD + i, [X, Y] = basis(N), d = N.clone().multiplyScalar(q).addScaledVector(X, cos(a) * r).addScaledVector(Y, sin(a) * r), bump = 1 + (hash(j, i) - .5) * .12, col1 = this.tone(cl(hue + (hash(j, i + 4) - .5) * .5, -1, 1), hash(j, 8)); this.fl.put(c.clone().add(d.clone().multiply(v(1, .84, 1)).multiplyScalar(R * bump)), basis(d)[0].applyAxisAngle(d, hash(j, 2) * 3), d, z * lerp(.5, 1.28, open ? b : b * .2) * (.9 + hash(j, 6) * .2), mix(mix('#b9d98a', '#e6f0c4', hash(j, 3)), col1, open ? sm(.15, .95, b + (hash(j, 9) - .5) * .5) : 0)); }
      this.tops.push({ p: c, n: v(0, .3, 1).normalize(), r: R });
    });
  }
}

// ---- 민들레. 화분이 아니라 창틀 틈에서 혼자 자란다
const DAN = {
  leaf: blade({ L: .5, W: .1, nu: 22, nv: 2, bend: t => -.35 + t * .85, crease: .2, prof: t => { const q = t * 6.2, z = q - Math.floor(q); return t < .1 ? .16 : (.25 + .75 * z) * sin(PI * cl(t * .93 + .06)) ** .6 * (.5 + t * .8); }, col: tint('#2f8a34', '#76c244', '#d6c79a', .4) }),
  petal: blade({ L: .17, W: .017, nu: 3, nv: 1, bend: t => -.5 + t * .9, prof: t => t > .97 ? .75 : .7 + .3 * t, col: t => mix('#ffb400', '#ffe13a', t * 1.4) }),
  green: blade({ L: .16, W: .026, nu: 4, nv: 1, bend: t => -t * 1.2, prof: t => 1 - t * .85, col: () => '#5da04a' }),
  seed: (() => { // 씨앗 하나: 갈색 씨, 가는 자루, 위로 펼친 갓털
    const L = [paint(new T.ConeGeometry(.0065, .04, 4).translate(0, .02, 0), () => '#8a5a32'), paint(new T.CylinderGeometry(.0016, .0016, .1, 3, 1, true).translate(0, .08, 0), () => '#e8efe2')]; for (let i = 0; i < 11; i++) { const h = paint(new T.CylinderGeometry(.0009, .0019, .075, 3, 1, true).translate(0, .0375, 0), () => '#ffffff'); L.push(at(h, 0, .13, 0, 0, i / 11 * PI * 2, 1.12)); } return join(L); })(),
  core: paint(new T.SphereGeometry(.028, 8, 6), () => '#c9d8a4'),
};
export const SEED = DAN.seed;
class Dan extends Plant {
  constructor() { super(); this.lf = this.use(new Batch(DAN.leaf, LEAF, 12)); this.st = this.use(new Stem(12, 7, STEM, '#b98a7a', '#a9cf7c')); this.gr = this.use(new Batch(DAN.green, LEAF, 14)); this.pt = this.use(new Batch(DAN.petal, PETAL, 110)); this.sd = this.use(new Batch(DAN.seed, leafy({ thru: .9 }), 90, false)); this.cr = this.use(new Batch(DAN.core, FLESH, 1)); this.gone = 0; this.o.puff = 0; }
  // g 0~.6 잎만, .6~.8 꽃대, .8~1 노란 꽃. puff 0~1 홀씨
  build({ g, puff }) {
    for (let i = 0; i < 11; i++) { const a0 = i * .045, s = back(sm(a0, a0 + .3, g + .08)); if (s < .02) continue; const y = i * 2.4 + .4; this.lf.put(v(0, .01, 0), dir(y, .32 + hash(i) * .25 + (i > 7 ? .3 : 0)), UP, s * (.95 - i * .035), mix('#ffffff', '#e6f6c8', hash(i, 3))); }
    const k = sm(.55, .8, g), b = sm(.8, 1, g), h = .95 * k; this.st.m.visible = k > .02; if (k < .02) return;
    const f = t => v(sin(t * 1.8) * .06, h * t, sin(t * 2.2) * .05); this.st.set(f, t => lerp(.021, .016, t)); const c = f(1), N = v(0, 1, .42).normalize(), [X, Y] = basis(N), ye = b * (1 - sm(0, .35, puff)), pf = sm(.45, 1, puff);
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, q = X.clone().multiplyScalar(cos(a)).addScaledVector(Y, sin(a)), o = lerp(lerp(.75, 2.1, ye), 2.7, pf); this.gr.put(c.clone().addScaledVector(N, -.03 * ye), q.clone().multiplyScalar(sin(o)).addScaledVector(N, cos(o)), N.clone().multiplyScalar(sin(o)).addScaledVector(q, -cos(o)), k); }
    if (pf < .9) for (const [m, o, z] of [[30, 1.45, 1.15], [28, 1.16, 1.06], [24, .86, .95], [18, .55, .82], [10, .25, .7]]) for (let i = 0; i < m; i++) { const a = (i + hash(m, i) * .5) / m * PI * 2, q = X.clone().multiplyScalar(cos(a)).addScaledVector(Y, sin(a)), oo = lerp(.08, o, back(ye)), s = z * k * (1 - pf); this.pt.put(c.clone().addScaledVector(N, .02), q.clone().multiplyScalar(sin(oo)).addScaledVector(N, cos(oo)), N.clone().multiplyScalar(sin(oo)).addScaledVector(q, -cos(oo)), [s, s, s * lerp(.6, 1, ye)], hash(i, m) > .5 ? '#ffffff' : '#fff2c0'); }
    this.head = c.clone().addScaledVector(N, .03); this.seeds = [];
    if (pf > .02) { this.cr.put(this.head, X, N, 1); const m = 84; for (let i = 0; i < m; i++) { const q = 1 - (i + .5) / m * 1.9, r = Math.sqrt(Math.max(0, 1 - q * q)), a = i * GOLD, d = N.clone().multiplyScalar(q).addScaledVector(X, cos(a) * r).addScaledVector(Y, sin(a) * r), p = this.head.clone().addScaledVector(d, .024); this.seeds.push({ p, d }); if (i < this.gone) continue; this.sd.put(p, basis(d)[0], d, pf * 1.25); } }
    this.tops.push({ p: c, n: N, r: .22 });
  }
}

export const MAKE = { sun: Sun, cac: Cac, fly: Fly, mor: Mor, mim: Mim, hyd: Hyd, dan: Dan };
export const make = k => new MAKE[k]();
