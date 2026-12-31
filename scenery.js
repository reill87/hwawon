// 뻥튀기 화원: 풍경을 채우는 것들. 숲의 나무, 풀포기와 들꽃, 돌
import { T, v, lerp, cl, sm, hash, mix, col, Batch, GOLD, leafy, dir } from './gfx.js';
import { Cards, Wood, FIXED, CELL, STONE, rockG } from './real.js';
import { BLOB, crown } from './flora.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, UP = v(0, 1, 0), FWD = v(0, 0, 1);
const DARK = leafy({ thru: .1 }), CONE = (() => { const g = new T.ConeGeometry(1, 1, 9, 1, true).translate(0, .5, 0), n = g.attributes.position.count, c = new Float32Array(n * 3).fill(1); g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; })();
// 숲: 여러 그루를 한꺼번에 짓는다. L: [{p 뿌리, s 크기, kind 'leaf' | 'gold' | 'spruce', yaw, dim 어두운 정도}]
export function grove(B, L, o = {}) {
  const W = new Wood(L.length * 4, FIXED[o.bark || 'rough'], { seg: 4, rad: 6, tile: .5 }), C = new Cards(L.length * 46, { cast: !!o.leafShade, rec: false }), K = new Batch(BLOB, DARK, L.length * 3, false), N = new Batch(CONE, DARK, L.length, false);
  W.begin(); C.begin(); K.begin(); N.begin(); const q = v(), put = { put: (p, f, u, s, c, cell, n, sw) => C.put(q.copy(p).add(put.o), f, u, s, c, cell, n, sw * .5) };
  L.forEach((t, i) => {
    const s = t.s, p = t.p, ya = t.yaw ?? i * 2.4, dim = 1 - (t.dim || 0), R = (x, y, z) => v(p.x + (x * cos(ya) + z * sin(ya)) * s, p.y + y * s, p.z + (-x * sin(ya) + z * cos(ya)) * s); put.o = p;
    if (t.kind === 'palm') {
      const top = R(.16, 1.0, 0); W.tube(R(0, -.04, 0), top, .042 * s, .028 * s, { bend: v(.07 * s, 0, 0), flare: .4, c0: '#e2d8c8' });
      for (let j = 0; j < 10; j++) { const an = j * 2.4 + ya, uu = j < 3 ? .85 : j < 7 ? .3 : -.2, d = dir(an, uu), n = dir(an, uu + PI / 2); C.put(top, d, n.clone().add(v(0, .1, .45)), .66 * s * (.85 + hash(i, j) * .3), mix('#c6d8a8', '#fffbe0', hash(j, i)).multiplyScalar(dim * (uu < 0 ? .8 : 1)), [CELL.palm, 2], v(n.x * .5, .8, n.z * .5 + .2), (top.y - p.y) ** 2 * .5); }
    } else if (t.kind === 'spruce') {
      W.tube(R(0, -.04, 0), R(.01, 1.2, 0), .05 * s, .012 * s, { flare: .35, c0: '#cfc4b8' }); N.put(R(0, .28, 0), FWD, UP, [.2 * s, .95 * s, .2 * s], mix('#2c5234', '#36603c', hash(i, 3)).multiplyScalar(dim));
      for (let j = 0; j < 7; j++) { const e = j / 6, y = lerp(.26, 1.12, e), rad = lerp(.44, .1, e ** .9), n = j < 3 ? 7 : j < 5 ? 5 : 4; for (let a = 0; a < n; a++) { const an = a / n * PI * 2 + j * 1.3 + ya, d = v(cos(an), 0, sin(an)), f = d.clone().multiplyScalar(.9).add(v(0, -.42 + e * .3, 0)), u = v(d.x * .35, 1, d.z * .35 + .25), c = mix('#d6ead4', '#ffffff', hash(i * 7 + j, a) * .6 + e * .3).multiplyScalar(dim * lerp(.95, 1.5, e) * (d.z > -.3 ? 1 : .8)); C.put(R(0, y, 0).addScaledVector(d, .02 * s), f, u, rad * s * (1.5 + hash(a, j) * .3), c, CELL.spruce, v(d.x * .6, .7, d.z * .6), (y * s) ** 2 * .5); } }
      C.put(R(0, 1.08, 0), UP, FWD, .26 * s, col('#ffffff').multiplyScalar(dim * 1.5), CELL.spruce, UP, (1.1 * s) ** 2 * .5);
    } else {
      const gold = t.kind === 'gold', lean = (hash(i, 11) - .5) * .12, top = R(lean, .58, 0); W.tube(R(0, -.04, 0), top, .062 * s, .04 * s, { flare: .45, bend: v(lean * s * .5, 0, 0), c0: '#d2c8bc', c1: '#f2e8dc' });
      const Bl = [[lean, .86, 0, .36], [-.25 + lean, .66, .05, .25], [.26 + lean, .68, -.02, .26]].slice(0, s > .9 ? 3 : 2 + (i % 2)), Lw = [];
      Bl.forEach(([x, y, z, r], j) => { const c = R(x, y, z), rr = r * s; if (j) W.tube(top.clone().lerp(R(0, .4, 0), .3), c, .03 * s, .012 * s, { bend: v(0, .05 * s, 0), c0: '#e6dccf' }); Lw.push([c.x - p.x, c.y - p.y, c.z - p.z, rr]); K.put(c, FWD, UP, [rr * .66, rr * .62, rr * .66], col(gold ? '#6a5a1c' : '#22381f').multiplyScalar(dim)); });
      crown(put, Lw, { n: 34, k: (gold ? .3 : .34) * s, a: mix(gold ? '#e0d2a0' : '#b4c4a2', '#000000', 1 - dim), b: mix(gold ? '#fffbe0' : '#f6fade', '#000000', 1 - dim), cells: gold ? [CELL.asp, CELL.aspS] : [CELL.leaf, CELL.leafS], droop: -.45, mixS: .72, inner: .12, min: 8, dark: .56, back: -.2 });
    }
  });
  W.end(); C.end(); K.end(); N.end(); for (const m of [W.m, K.m, N.m, C.m]) { m.receiveShadow = true; B.g.add(m); } K.m.castShadow = N.m.castShadow = o.cast !== false; return { W, C, K, N };
}
// 풀포기, 들꽃, 고사리. L: [{p, cell, s, c, n 땅이 보는 쪽, flat 땅에 누운 것, yaw}]
export function cover(B, L, o = {}) {
  const C = new Cards(L.length, { cast: false }), f = v(), u = v(), lit = v(0, 1, .35); C.begin();
  for (const t of L) { const n = t.n || UP, a = t.yaw || 0; if (t.flat) C.put(t.p, f.set(sin(a), 0, cos(a)).addScaledVector(n, -n.z * cos(a)).normalize(), n, t.s, t.c || '#ffffff', t.cell, n, 0); else C.put(t.p, f.set(sin(a) * .12, 1, -.1), u.set(sin(a) * .2, .32, 1), t.s, t.c || '#ffffff', t.cell, lit, t.sw ?? .012); }
  C.end(); B.g.add(C.m); return C;
}
// 돌멩이. L: [{p, s 숫자나 [x,y,z], yaw, c, k 모양 번호}]
const ROCKS = [0, 1, 2].map(i => rockG(i * 5 + 2, { sub: 2, rough: .3 + i * .05, mossy: i === 1 ? .7 : .35 }));
export function rocks(B, L, o = {}) {
  const Bs = ROCKS.map((g, k) => new Batch(g, STONE, L.filter(t => (t.k || 0) % 3 === k).length + 1, o.cast !== false)), f = v();
  Bs.forEach(b => b.begin()); for (const t of L) Bs[(t.k || 0) % 3].put(t.p, f.set(sin(t.yaw || 0), 0, cos(t.yaw || 0)), UP, t.s, t.c || '#ffffff'); Bs.forEach(b => { b.end(); b.m.receiveShadow = true; B.g.add(b.m); }); return Bs;
}
