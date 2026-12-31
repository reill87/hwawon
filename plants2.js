// 뻥튀기 화원 2막: 농원에서 새로 만나는 식물 다섯. 자란 정도 g(0~1) 로 싹부터 꽃까지
import { T, v, lerp, cl, sm, back, GOLD, hash, mix, col, leafy, geo, paint, at, join, blade, Batch, Stem, basis, dir } from './gfx.js';
import { Plant, LEAF, PETAL, STEM, FLESH, FINE, COTY, sprout, tint, oval, MAKE } from './plants.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI, UP = v(0, 1, 0), X0 = v(1, 0, 0);
const ring = (N, a) => { const [X, Y] = basis(N); return X.multiplyScalar(cos(a)).addScaledVector(Y, sin(a)); };

// ---- 튤립. 겨울을 나야 핀다
const TUL = {
  leaf: blade({ L: .82, W: .115, nu: 11, nv: 4, bend: t => -.22 + t * t * 1.15, crease: .42, wave: [9, .012], prof: t => sin(PI * (t * .93 + .06) ** .72) ** .75, col: tint('#3c8f6c', '#86c795', '#bfe6bd', .35) }),
  tepal: blade({ L: .4, W: .135, nu: 9, nv: 4, bend: t => -t * 1.72, cup: .62, prof: t => sin(PI * (t * .84 + .12) ** 1.05) ** .58, col: (t, s) => mix(mix('#ffe58a', '#f4f0ea', t * 5), '#ffffff', sm(.3, 1, t) * .5 + Math.abs(s) * .5) }),
};
const TC = [['#ee3a3f', '#ff7a4a'], ['#ffc21f', '#ffe06a'], ['#f56fa6', '#ffb3cd'], ['#8b53c9', '#bd8ee6']];
class Tul extends Plant {
  constructor() { super(); this.st = [0, 1, 2].map(() => this.use(new Stem(10, 7, STEM, '#6fae78', '#a6d48c'))); this.lf = this.use(new Batch(TUL.leaf, LEAF, 10)); this.tp = this.use(new Batch(TUL.tepal, leafy({ thru: .5 }), 18)); this.o.n = 3; this.o.hue = 0; }
  build({ g, n, hue, wilt: w }) {
    const b = sm(.8, 1, g), h0 = Math.floor(hue || 0), mixd = hue === 9;
    for (let i = 0; i < n; i++) {
      const y = [0, 2.2, -2.1][i], o = i ? .2 : .03, base = v(sin(y) * o, 0, cos(y) * o * .7), k = sm(i * .05, .72 + i * .04, g), H = [1.0, .8, .88][i] * k, c = TC[(mixd ? i : h0) % 4];
      for (let j = 0; j < 3; j++) { const a0 = .02 + i * .04 + j * .1, s = back(sm(a0, a0 + .42, g)); if (s < .02) continue; const yy = y + j * 2.2 + .9, up = lerp(1.5, 1.2 - j * .1, sm(a0, a0 + .5, g)) - w * .8; this.lf.put(base.clone().add(v(0, -.02, 0)), dir(yy, up), dir(yy + PI, .2), [s * (.9 - j * .1), s, s * (1 - j * .14) * (i ? .84 : 1)], mix('#ffffff', '#e2f4dc', hash(i, j))); }
      const kb = sm(.5, .8, g); this.st[i].m.visible = kb > .02; if (kb < .02) continue;
      const L = H * sm(.42, .8, g), f = t => base.clone().add(v(sin(y + .4) * (i ? .13 : .03) * t * t + sin(t * 2.4) * .02, L * t * (1 - w * .2 * t), cos(y) * (i ? .08 : .03) * t * t + w * .3 * t * t)); this.st[i].set(f, t => lerp(.028, .02, t)); const p = f(1), N = f(1).sub(f(.86)).normalize(), z = kb * lerp(.56, [1, .84, .9][i], b);
      for (const [m, off, r, op] of [[3, 0, .008, .98], [3, .5, .02, 1.12]]) for (let q = 0; q < m; q++) { const A = (q + off) / m * PI * 2 + i, d = ring(N, A), o2 = lerp(.86, op + (hue === 8 ? .35 : 0), b); this.tp.put(p.clone().addScaledVector(d, r * z), d.clone().multiplyScalar(sin(o2)).addScaledVector(N, cos(o2)), N.clone().multiplyScalar(sin(o2)).addScaledVector(d, -cos(o2)), [z * lerp(.82, 1, b), z, z], mix('#a4d07c', off ? c[0] : mix(c[0], c[1], .45), sm(.1, .8, b))); }
      this.tops.push({ p: p.clone().addScaledVector(N, .18 * z), n: v(0, .3, 1).normalize(), r: .26 * z });
    }
  }
}

// ---- 봉선화. 씨주머니를 건드리면 터진다
const BAL = {
  leaf: blade({ L: .44, W: .072, nu: 12, nv: 2, bend: t => -.1 + t * 1.1, crease: .3, wave: [40, .006], prof: t => t < .08 ? .2 : sin(PI * ((t - .06) / .94) ** .8) ** .8, col: tint('#3a8f3c', '#86c850', '#c9ea98') }),
  flower: (() => { const L = [], P = (len, w, a, t, y = 0) => { const q = blade({ L: len, W: w, nu: 4, nv: 4, bend: t0 => -.3 + t0 * .75, cup: .2, prof: x => sin(PI * (x * .8 + .16) ** 1.15) ** .5 * (1 - .12 * (x > .92 ? 1 : 0)), col: (x, s) => mix('#ffd6e2', '#ffffff', x * 1.7 + Math.abs(s) * .2) }); L.push(at(q, 0, y, 0, -.08, a, 0)); }; P(.15, .085, 2.5, 0, .004); P(.15, .085, -2.5, 0, .004); P(.125, .068, 1.35, 0, .01); P(.125, .068, -1.35, 0, .01); P(.1, .075, 0, 0, .016); P(.075, .05, 2.0, 0, .022); P(.075, .05, -2.0, 0, .022); P(.07, .045, .7, 0, .024); P(.07, .045, -.7, 0, .024); L.push(paint(new T.SphereGeometry(.02, 8, 6).translate(0, .028, 0), () => '#fff3b8')); const sp = new T.TubeGeometry(new T.CatmullRomCurve3([v(0, 0, 0), v(0, -.05, -.02), v(0, -.09, .01), v(0, -.1, .05)]), 8, .012, 5); L.push(paint(sp, () => '#ffe3ee')); return join(L); })(),
  pod: (() => { const g = new T.SphereGeometry(1, 14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .07 * cos(a * 5); p.setXYZ(i, p.getX(i) * k * .042 * (1 - .25 * y), y * .088, p.getZ(i) * k * .042 * (1 - .25 * y)); } g.computeVertexNormals(); return paint(g, (x, y, z) => mix('#7fbf4e', '#d6ee9a', .5 + .5 * cos(Math.atan2(z, x) * 5))); })(),
  curl: blade({ L: .13, W: .016, nu: 9, nv: 1, bend: t => t * 5.4, prof: t => sin(PI * (t * .9 + .08)) ** .6, col: t => mix('#8fca55', '#dff0a6', t) }),
};
const BC = ['#f0457f', '#ff86b0', '#e0334a', '#b765d8', '#ffffff'];
class Bal extends Plant {
  constructor() { super(); this.st = this.use(new Stem(16, 9, STEM, '#d98a78', '#a5cf6e')); this.br = [0, 1].map(() => this.use(new Stem(8, 7, STEM, '#c99a78', '#a5cf6e'))); this.lf = this.use(new Batch(BAL.leaf, LEAF, 40)); this.cot = this.use(new Batch(COTY, LEAF, 2)); this.fl = this.use(new Batch(BAL.flower, leafy({ thru: .55, flutter: .02 }), 22)); this.pd = this.use(new Batch(BAL.pod, FLESH, 8)); this.cu = this.use(new Batch(BAL.curl, LEAF, 40)); this.pods = []; this.popped = {}; this.o.ripe = 0; }
  build({ g, wilt: w, ripe }) {
    const b = sm(.8, 1, g), H = .05 + 1.22 * sm(0, .84, g), f = t => v(sin(t * 2.2) * .035, H * t, sin(t * 3) * .02); this.st.set(f, t => lerp(lerp(.02, .05, sm(.1, .8, g)), .017, t)); sprout(this.cot, f(1), g, 1); this.pods.length = 0;
    const B = [[.22, 1.35, .62], [.3, -1.3, .56]].map(([t, y, L], i) => { const k = sm(.35 + i * .06, .8, g) * L; return { k, y, f: q => f(t).add(v(sin(y) * k * .72 * q ** .8, k * (.35 * q + .75 * q * q), cos(y) * k * .5 * q ** .8 + .08 * k * q)) }; }); B.forEach((q, i) => { this.br[i].m.visible = q.k > .03; if (q.k > .03) this.br[i].set(q.f, t => lerp(.028, .013, t)); });
    let id = 0; const leaves = (F, n, y0, a0, s0) => { for (let i = 0; i < n; i++) { const t = .2 + i / n * .82, a = a0 + i * .028, s = back(sm(a, a + .26, g)) * s0 * (1.05 - .5 * t); id++; if (s < .02) continue; const y = y0 + i * GOLD, up = lerp(.95, .28 + t * .4, sm(a, a + .34, g)) - w * 1.1; this.lf.put(F(t), dir(y, up), UP, s, mix('#ffffff', '#ecf7cc', hash(id, 7))); } };
    leaves(f, 18, .4, .12, 1.05); if (B[0].k > .03) leaves(B[0].f, 8, 1.2, .42, .8); if (B[1].k > .03) leaves(B[1].f, 8, 4.2, .46, .8);
    // 꽃: 잎겨드랑이에서 앞쪽으로
    const F = [[0, .93, .2], [0, .8, -.75], [0, .72, .85], [0, .6, -.1], [0, .5, .95], [0, .46, -.95], [1, .95, .7], [1, .7, 1.1], [1, .45, .1], [2, .95, -.7], [2, .68, -1.1], [2, .42, -.1], [0, .87, 1.6], [0, .66, -1.7]], bk = sm(.6, .82, g);
    if (bk > .02) F.forEach(([si, t, y], i) => { const G = si ? B[si - 1].f : f; if (si && B[si - 1].k < .05) return; const N = dir(y, .16 - w), p = G(t).addScaledVector(N, .11 * bk).add(v(0, .03, 0)), up = UP.clone().addScaledVector(N, -N.y).normalize(), z = bk * lerp(.3, 1.02 - (i % 3) * .08, back(b)); if (ripe && i % 3 === 0 && i < 12) { const q = this.pods.length, P = p.clone().add(v(0, -.07, .035)), N2 = v(sin(y) * .4, 0, 1).normalize(); this.pods.push({ p: P, n: N2 }); if (this.popped[q]) for (let j = 0; j < 5; j++) { const d = dir(j / 5 * PI * 2, .2); this.cu.put(P.clone().add(v(0, .06, 0)), d.add(v(0, -.4, 0)).normalize(), UP, 1.15); } else this.pd.put(P, X0, UP, ripe * 1.3); return; } this.fl.put(p, up, N, z, mix('#dff0b4', BC[(i * 2 + (i > 5 ? 1 : 0)) % 4], sm(0, .6, b))); this.tops.push({ p, n: N, r: .15 }); });
    this.spot(f(.5), v(0, 0, 1));
  }
}

// ---- 달맞이꽃. 해가 지면 핀다
const MOO = {
  leaf: blade({ L: .5, W: .07, nu: 10, nv: 2, bend: t => -.15 + t * 1.1, crease: .28, wave: [16, .012], prof: t => sin(PI * (t * .95 + .04) ** .8) ** .8, col: tint('#3d8a48', '#8cc568', '#f2c9b0', .5) }),
  petal: blade({ L: .23, W: .155, nu: 7, nv: 6, bend: t => -.55 + t * 1.15, cup: .12, prof: t => t < .1 ? .16 + t * 1.6 : sin(PI * .5 * cl(t * 1.12)) ** 1.25 * (t > .93 ? .82 : 1), col: (t, s) => mix(mix('#e9d94a', '#fff48a', t * 1.8), '#fffbd0', Math.abs(s) * .5 * t) }),
  bud: paint(new T.ConeGeometry(.032, .26, 7).translate(0, .13, 0), (x, y) => mix('#b9cf6a', '#f0b08a', y * 4)),
  sta: paint(new T.CylinderGeometry(.004, .005, .11, 4).translate(0, .055, 0), (x, y) => y > .08 ? '#ffe070' : '#f3f2b0'),
};
class Moo extends Plant {
  constructor() { super(); this.st = this.use(new Stem(16, 7, STEM, '#a86a55', '#9cc96e')); this.lf = this.use(new Batch(MOO.leaf, LEAF, 36)); this.cot = this.use(new Batch(COTY, LEAF, 2)); this.pt = this.use(new Batch(MOO.petal, leafy({ thru: .7, flutter: .03 }), 32)); this.bd = this.use(new Batch(MOO.bud, STEM, 12)); this.sa = this.use(new Batch(MOO.sta, FINE, 70, false)); this.o.shut = 0; }
  build({ g, wilt: w, shut }) {
    const b = sm(.8, 1, g) * (1 - shut), H = .04 + 1.42 * sm(.08, .84, g), f = t => v(sin(t * 2) * .05, H * t, sin(t * 2.6) * .03 + w * .2 * t * t); this.st.set(f, t => lerp(lerp(.014, .036, sm(.1, .8, g)), .018, t)); sprout(this.cot, v(0, .04, 0), g, .9);
    for (let i = 0; i < 30; i++) { const t = i < 9 ? .02 : .08 + (i - 9) / 21 * .82, a = .06 + i * .022, s = back(sm(a, a + .26, g)) * (i < 9 ? 1 : 1.02 - .52 * t); if (s < .02) continue; const y = i * GOLD, up = (i < 9 ? .22 : .5 + t * .25) - w * 1.1; this.lf.put(f(t), dir(y, up), UP, s, mix('#ffffff', '#e8f3cc', hash(i, 3))); }
    const k = sm(.6, .82, g); if (k < .02) return;
    [[1, .15, .55], [.97, 1.15, .28], [.95, -1.1, .3], [.88, .5, .12], [.86, -.55, .05], [.79, 1.5, .1], [.77, -1.45, .1]].forEach(([t, y, up], i) => {
      const N = dir(y, up - w).normalize(), p = f(t), c = p.clone().addScaledVector(N, .15 * k), z = k * [1.08, .96, .98, .9, .92, .8, .82][i], o = lerp(.06, 1.12, back(cl(b * 1.25 - i * .035))); this.bd.put(p, basis(N)[0], N, [k * .8, k * .85, k * .8]);
      for (let j = 0; j < 4; j++) { const A = j / 4 * PI * 2 + .78 + (1 - b) * 1.9, d = ring(N, A); this.pt.put(c, d.clone().multiplyScalar(sin(o)).addScaledVector(N, cos(o)), N.clone().multiplyScalar(sin(o)).addScaledVector(d, -cos(o)), [z * lerp(.32, 1, cl(b * 1.3)), z, z * lerp(.8, 1, b)], mix('#e4d878', '#ffffff', b)); }
      if (b > .3) for (let j = 0; j < 8; j++) { const d = ring(N, j / 8 * PI * 2), q = N.clone().addScaledVector(d, .42).normalize(); this.sa.put(c.clone().addScaledVector(N, .02), basis(q)[0], q, z * b); } this.tops.push({ p: c, n: N, r: .24 * z });
    });
    for (let i = 0; i < 5; i++) { const y = i * 1.3 + .3, N = dir(y, 1.15 - i * .05), p = f(1).add(v(0, .02, 0)); this.bd.put(p, basis(N)[0], N, k * (.62 - i * .05)); }
  }
}

// ---- 대나무. 하룻밤에도 쑥쑥 크는 풀
const BAM = {
  leaf: blade({ L: .4, W: .034, nu: 7, nv: 2, bend: t => .1 + t * .95, crease: .3, prof: t => t < .06 ? .3 : sin(PI * ((t - .04) / .96) ** .6) ** .8, col: tint('#3a9a4a', '#97d45c', '#d3f2a0', .4) }),
  node: (() => { const g = new T.TorusGeometry(1, .16, 5, 14).rotateX(PI / 2); return paint(g, (x, y) => y > 0 ? '#eaf6c8' : '#4e9a4c'); })(),
  sheath: blade({ L: .3, W: .1, nu: 7, nv: 6, bend: t => -.05 - t * .12, cup: 1.6, prof: t => (1 - t) ** .55, col: (t, s) => mix(mix('#8a5a34', '#c79a5c', t + Math.abs(s) * .3), '#5f8a3c', t > .85 ? .8 : 0) }),
  rib: paint(new T.CylinderGeometry(.006, .01, 1, 5).translate(0, .5, 0), () => '#8cc65a'),
};
class Bam extends Plant {
  constructor() { super(); this.st = [0, 1, 2, 3, 4].map(() => this.use(new Stem(44, 9, FLESH, '#4a9c4c', '#a6d565'))); this.nd = this.use(new Batch(BAM.node, FLESH, 90)); this.sh = this.use(new Batch(BAM.sheath, STEM, 60)); this.lf = this.use(new Batch(BAM.leaf, leafy({ thru: .8, flutter: .09 }), 260)); this.rb = this.use(new Batch(BAM.rib, STEM, 60)); this.o.tall = 1; }
  build({ g, tall, wilt: w }) {
    const C = [[0, 0, 1.0, .062], [-.27, -.12, .84, .05], [.26, -.1, .9, .054], [-.12, .2, .68, .044], [.2, .2, .56, .04]];
    C.forEach(([x, z, h, R], i) => {
      const k = sm(.02 + i * .05, .78 + i * .045, g), H = 1.78 * h * k * (i < 3 ? tall : 1 + (tall - 1) * .4), lean = [.02, -.09, .1, -.05, .12][i], f = t => v(x + lean * H * t * t, H * t, z), NN = 9, r = t => R * lerp(1, .5, t * sm(.3, .9, g)) * (1 + .1 * Math.exp(-((((t * NN) % 1 - .02) * 16) ** 2))); this.st[i].m.visible = k > .01; if (k < .01) return; const up = sm(.3, .62, g); this.st[i].set(f, t => r(t) * lerp(lerp(1.15, .12, t), 1, up));
      if (up > .5) for (let j = 1; j < NN; j++) { const t = j / NN, q = r(t) * 1.04 * lerp(lerp(1.15, .12, t), 1, up); this.nd.put(f(t), X0, UP, [q, q * .8, q]); }
      const sh = 1 - sm(.52, .72, g); if (sh > .02) for (let j = 0; j < 11; j++) { const t = j / 11, q = R * lerp(1.5, .5, t) * (1 + .5 * (1 - up)), y = j * 2.5 + i; this.sh.put(f(t * .8).add(v(sin(y) * q * .8, -.03, cos(y) * q * .8)), dir(y, lerp(1.62, 1.72, t)), dir(y + PI, .1), [q * 15 * sh, q * 11, Math.max(.32, H * 1.5) * (1 - t * .3)], mix('#ffffff', '#e8d8b0', hash(j, i))); }
      const lk = sm(.62, 1, g); if (lk > .02) for (let j = 0; j < (i < 3 ? 9 : 6); j++) { const t = .34 + j / 9 * .7, p = f(Math.min(1, t)), y = j * 2.35 + i * 1.7, L = lerp(.36, .16, t) * lk, d = dir(y, .62); this.rb.put(p, basis(d)[0], d, [1, L, 1]); const e = p.clone().addScaledVector(d, L); for (let q = 0; q < 5; q++) { const s = lk * (.98 - q * .07) * (.8 + hash(j, i) * .3); this.lf.put(p.clone().lerp(e, 1 - q * .17), dir(y + (q % 2 ? 1 : -1) * (.25 + q * .19), .28 - q * .1 - w), UP, s, mix('#ffffff', '#e9f8c4', hash(j * 5 + q, i))); } }
      this.tops.push({ p: f(1), n: v(0, 1, 0), r: .3 });
    });
  }
}

// ---- 대왕호박. 하루에 수십 킬로씩 불어난다
const PUM = {
  leaf: blade({ L: .56, W: .34, nu: 12, nv: 8, bend: t => -.15 + t * .85, cup: .12, wave: [20, .018], prof: t => t < .16 ? .035 : (sin(PI * ((t - .16) / .84) ** .62) ** .62) * (1 - .16 * Math.abs(sin(t * 13))), col: tint('#2f7f3a', '#77b84e', '#c9e79a', .45) }),
  petal: blade({ L: .2, W: .085, nu: 6, nv: 3, bend: t => -.6 + t * 1.5, crease: .2, prof: t => sin(PI * (t * .9 + .08) ** .85) ** .7, col: t => mix('#ff9d1c', '#ffd23a', t) }),
  tend: new T.TubeGeometry(new T.CatmullRomCurve3([...Array(18)].map((_, i) => v(sin(i * 1.1) * .035, .02 + i * .012, cos(i * 1.1) * .035 + i * .01))), 40, .006, 4),
};
class Pum extends Plant {
  constructor() {
    super(); const N = this.N = 72, M = this.M = 22, I = []; for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } const n = (N + 1) * (M + 1); this.bg = geo(new Array(n * 3).fill(0), I, new Array(n * 3).fill(1)); this.body = new T.Mesh(this.bg, FLESH); this.body.castShadow = true; this.body.frustumCulled = false; this.g.add(this.body);
    this.lf = this.use(new Batch(PUM.leaf, LEAF, 16)); this.vn = [0, 1, 2].map(() => this.use(new Stem(16, 6, STEM, '#5f9a45', '#9cc862'))); this.pe = [0, 1, 2, 3, 4, 5, 6, 7].map(() => this.use(new Stem(5, 5, STEM, '#7fb257', '#9cc862'))); this.pt = this.use(new Batch(PUM.petal, PETAL, 15)); this.cot = this.use(new Batch(COTY, LEAF, 2)); this.sk = this.use(new Stem(9, 8, STEM, '#8a9a4a', '#6f7a38')); const tm = new T.Mesh(PUM.tend, new T.MeshLambertMaterial({ color: '#a9d06a' })); this.g.add(tm); this.tend = tm;
    // 집이 된 호박: 문, 창문, 굴뚝
    const H = this.home = new T.Group(); this.g.add(H); H.visible = false; const lit = this.lit = new T.MeshBasicMaterial({ color: '#ffe27a' }), wd = new T.MeshLambertMaterial({ color: '#8a4f2c' }), fr = new T.MeshLambertMaterial({ color: '#fff3dc' }); this.dr = []; const add = (geo2, m, a, y, r = 1.0) => { const o = new T.Mesh(geo2, m); o.userData = { a, y, r }; H.add(o); this.dr.push(o); return o; };
    const arch = (w, h) => { const s = new T.Shape(); s.moveTo(-w, 0); s.lineTo(-w, h - w); s.absarc(0, h - w, w, PI, 0, true); s.lineTo(w, 0); return new T.ShapeGeometry(s, 10); }; add(arch(.135, .36), fr, 0, .05, 1.012); add(arch(.108, .325), wd, 0, .05, 1.03); add(new T.SphereGeometry(.016, 8, 6), lit, .1, .2, 1.05); for (const a of [-.72, .72]) { add(new T.CircleGeometry(.108, 20), fr, a, .42, 1.012); add(new T.CircleGeometry(.084, 20), lit, a, .42, 1.03); add(new T.PlaneGeometry(.17, .016), fr, a, .42, 1.045); add(new T.PlaneGeometry(.016, .17), fr, a, .42, 1.045); }
    const ch = new T.Mesh(new T.CylinderGeometry(.055, .065, .26, 10), new T.MeshLambertMaterial({ color: '#d9694a' })), cap = new T.Mesh(new T.CylinderGeometry(.075, .075, .05, 10), fr); ch.position.set(.3, .9, -.05); cap.position.set(.3, 1.04, -.05); H.add(ch, cap); this.chim = [ch, cap]; this.o.puff = 1; this.o.house = 0; this.o.crack = 0;
  }
  skin(R, H, green) { // 골이 진 몸통
    const { N, M } = this, P = this.bg.attributes.position.array, C = this.bg.attributes.color.array, lo = col('#d4601a').clone(), hi = col('#ff9d2e').clone(), g1 = col('#3f8a3c'), g2 = col('#9ccc5a'); lo.lerp(g1, green); hi.lerp(g2, green); let k = 0;
    for (let i = 0; i <= M; i++) { const a = i / M * PI, y0 = -cos(a), s = sin(a) ** .82; for (let j = 0; j <= N; j++) { const b = j / N * PI * 2, w = Math.abs(cos(b * 6)) ** .55, top = y0 > 0 ? 1 - .2 * Math.exp(-((s / .32) ** 2)) : 1, r = R * s * (.86 + .14 * w) * (1 + .03 * sin(b * 2 + 1)); P[k] = sin(b) * r; P[k + 1] = H * .5 * (1 + y0 * (.94 + .06 * w) * top); P[k + 2] = cos(b) * r; const c = lo.clone().lerp(hi, w ** 1.6 * (.75 + .25 * y0)); C[k] = c.r; C[k + 1] = c.g; C[k + 2] = c.b; k += 3; } }
    this.bg.attributes.position.needsUpdate = this.bg.attributes.color.needsUpdate = true; this.bg.computeVertexNormals();
  }
  build({ g, puff, house, wilt: w }) {
    const fr = sm(.6, 1, g), R = (.05 + .57 * fr) * puff, H = (.06 + .8 * fr) * puff ** .8, has = fr > .02; this.body.visible = this.sk.m.visible = has; this.R = R; this.H = H; sprout(this.cot, v(0, .06 * sm(0, .15, g), 0), g, 1.6);
    if (has) { this.skin(R, H, 1 - sm(.45, .95, fr)); const y = H * .86; this.sk.set(t => v(.05 * t * t + sin(t * 2) * .03, y + t * .2 * (.4 + fr), -.02 * t), t => lerp(.07, .034, t ** .5) * (.35 + .65 * fr) * (t > .92 ? 1.25 : 1)); }
    const V = [[2.2, 1], [-2.0, .95], [.5, .5]].map(([y, L], i) => { const k = sm(.12 + i * .08, .66 + i * .06, g) * L; return { y, k, f: t => v(sin(y + t * .7) * .92 * k * t + sin(t * 7) * .04 * k, .05 + .1 * sin(t * PI * .9) * k, cos(y + t * .5) * .55 * k * t - .1) }; }); V.forEach((q, i) => { this.vn[i].m.visible = q.k > .03; if (q.k > .03) this.vn[i].set(q.f, t => lerp(.026, .013, t)); });
    const LV = [[0, .25], [0, .6], [0, .95], [1, .3], [1, .65], [1, .97], [2, .5], [2, .95]]; LV.forEach(([i, t], j) => { const a0 = .14 + j * .045, s = back(sm(a0, a0 + .24, g)), q = V[i]; this.pe[j].m.visible = s > .03 && q.k > .05; if (s < .03 || q.k < .05) return; const p = q.f(t), y = q.y + (j % 2 ? .8 : -.5), h = (.24 + hash(j) * .14) * s * (1 - w * .5), e = u => p.clone().add(v(sin(y) * .06 * u, h * u, cos(y) * .06 * u)); this.pe[j].set(e, .012); this.lf.put(e(1), dir(y, .12 - w), v(0, 1, .25), s * (.86 + hash(j, 3) * .22), mix('#ffffff', '#e4f3c4', hash(j, 5))); });
    // 노란 꽃: 열매가 커지기 전에 앞에서 핀다
    const fk = sm(.5, .66, g) * (1 - .35 * sm(.85, 1, g)); if (fk > .02) [[.62, .26, .3], [-.62, .2, .34], [.8, .42, -.1]].forEach(([x, y, z], i) => { const N = v(x * .3, .55, 1).normalize(), c = v(x * (1 + (puff - 1) * .6), y, z + .12); for (let j = 0; j < 5; j++) { const d = ring(N, j / 5 * PI * 2 + i), o = .82; this.pt.put(c, d.clone().multiplyScalar(sin(o)).addScaledVector(N, cos(o)), N.clone().multiplyScalar(sin(o)).addScaledVector(d, -cos(o)), fk * (i === 2 ? .8 : 1)); } });
    this.tend.visible = g > .4; this.tend.position.set(-.5, .02, .42); this.tend.scale.setScalar(.6 + .6 * sm(.4, .8, g));
    this.home.visible = house > .02; if (house > .02) { for (const o of this.dr) { const { a, y, r } = o.userData, yy = y * H / .86 + (y < .1 ? 0 : 0), q = (yy / H - .5) * 2, s = Math.sqrt(Math.max(0, 1 - q * q)) ** .82, rr = R * s * (.86 + .14 * Math.abs(cos(a * 6)) ** .55) * r; const yaw = a, lift = (y < .1 ? R * .985 : Math.max(R * s, R * .82)) * r; o.position.set(sin(yaw) * lift, yy, cos(yaw) * lift + (y < .1 ? .02 : 0)); o.rotation.set(-q * .25, yaw, 0, 'YXZ'); o.scale.setScalar(Math.max(.001, house * (R / .62))); } this.chim.forEach((o, i) => { o.scale.setScalar(house * R / .62); o.position.set(R * .5, H * .93 + (i ? .14 : 0) * R / .62, -.05); }); }
    this.tops.push({ p: v(0, H * .8, R * .4), n: v(0, .3, 1), r: R });
  }
}

Object.assign(MAKE, { tul: Tul, bal: Bal, moo: Moo, bam: Bam, pum: Pum });
export { make } from './plants.js';
