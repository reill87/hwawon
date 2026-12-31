// 뻥튀기 화원: 돌볼 때 쓰는 것들. 진딧물, 시든 잎, 물뿌리개, 해 고리, 파리
import { T, v, lerp, cl, sm, hash, mix, clay, glaze, leafy, paint, at, join, blade, basis } from './gfx.js';
const PI = Math.PI;

const BUG = join([
  paint(new T.SphereGeometry(.062, 12, 9).scale(1, .82, 1.28).translate(0, .05, 0), (x, y) => mix('#5b2a6e', '#a85cc0', y * 9)),
  paint(new T.SphereGeometry(.04, 10, 8).translate(0, .06, .085), () => '#7c3f92'),
  ...[-1, 1].flatMap(s => [paint(new T.SphereGeometry(.02, 8, 6).translate(s * .024, .083, .112), () => '#ffffff'), paint(new T.SphereGeometry(.0095, 6, 5).translate(s * .025, .087, .13), () => '#24102e'),
    ...[0, 1, 2].map(i => paint(at(new T.CylinderGeometry(.005, .004, .07, 4), s * .062, .022, (i - 1) * .045, 0, 0, s * .9), () => '#3f1c4e')), paint(at(new T.CylinderGeometry(.003, .003, .07, 4), s * .024, .115, .11, .6, 0, -s * .45), () => '#3f1c4e')]),
]);
const bugM = clay('#ffffff', { vertexColors: true });
export function bug(i) { const g = new T.Group(), m = new T.Mesh(BUG, bugM); m.castShadow = true; g.add(m); g.scale.setScalar(1.5); g.ph = hash(i, 4) * 7; return g; }

const YL = blade({ L: .36, W: .125, nu: 9, nv: 4, bend: t => .4 + t * 1.5, crease: .3, wave: [14, .018], prof: t => t < .16 ? .07 : Math.sin(PI * ((t - .16) / .84) ** .65) ** .8, col: (t, s) => mix(mix('#e9c23f', '#c97a2c', t * .9), '#8a5426', s === 0 ? .35 : Math.abs(s) > .9 ? .3 : 0) });
const ylM = leafy({ thru: .6 });
export function yellow() { const g = new T.Group(), m = new T.Mesh(YL, ylM); m.castShadow = true; g.add(m); g.leaf = m; return g; }

export function can() { // 물뿌리개. 원점이 물구멍
  const g = new T.Group(), m = glaze('#ff7657', { side: T.DoubleSide }), y = glaze('#ffd23f'), b = new T.Group(); g.add(b); const add = (q, mm, x = 0, yy = 0, z = 0) => { const o = new T.Mesh(q, mm); o.position.set(x, yy, z); o.castShadow = true; b.add(o); return o; };
  add(new T.CylinderGeometry(.27, .32, .5, 26, 1, true), m, .74, .02); add(new T.CylinderGeometry(.315, .315, .03, 26), m, .74, -.23); add(new T.TorusGeometry(.272, .024, 8, 26).rotateX(PI / 2), y, .74, .27); add(new T.TorusGeometry(.318, .024, 8, 26).rotateX(PI / 2), y, .74, -.22);
  const sp = new T.CatmullRomCurve3([v(.46, -.14, 0), v(.26, -.1, 0), v(.1, .06, 0), v(-.02, .22, 0)]); add(new T.TubeGeometry(sp, 14, .046, 10), m); const r = add(new T.ConeGeometry(.12, .12, 18, 1, true), y, -.055, .265); r.rotation.z = .6 + PI; const f = add(new T.CylinderGeometry(.12, .12, .015, 18), glaze('#fff2c4'), -.09, .315); f.rotation.z = .6;
  add(new T.TorusGeometry(.24, .032, 8, 20, PI * 1.1), y, 1.0, .06).rotation.z = -PI * .55; add(new T.TorusGeometry(.2, .028, 8, 18, PI), y, .74, .27);
  g.tip = v(-.1, .33, 0); g.body = b; return g;
}
// 화분 둘레 고리: 햇살이 드는 쪽을 알려 준다
export function ring() {
  const g = new T.Group(), a = new T.Mesh(new T.TorusGeometry(.78, .012, 6, 60).rotateX(PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .65 })); g.add(a);
  const s = new T.Shape(); s.moveTo(0, 0); for (let i = 0; i <= 12; i++) { const q = (i / 12 - .5) * .72; s.lineTo(Math.sin(q) * 1.15, Math.cos(q) * 1.15); } const w = new T.Mesh(new T.ShapeGeometry(s).rotateX(PI / 2), new T.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false })); w.position.y = .008; g.add(w); g.wedge = w;
  const L = [paint(new T.CircleGeometry(.1, 20), () => '#ffc21a')]; for (let i = 0; i < 8; i++) { const q = i / 8 * PI * 2; L.push(at(paint(new T.CircleGeometry(.034, 3), () => '#ff9d1a'), Math.sin(q) * .15, Math.cos(q) * .15, 0, 0, 0, -q + PI / 2)); } const sun = new T.Mesh(join(L), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); g.sun = sun; g.add(sun);
  const t = new T.Shape(); t.moveTo(-.085, 0); t.lineTo(.085, 0); t.lineTo(0, .16); const ar = new T.Mesh(new T.ShapeGeometry(t).rotateX(PI / 2), new T.MeshBasicMaterial({ color: '#2f9e57', side: T.DoubleSide })); const h = new T.Group(); ar.position.set(0, .016, .6); h.add(ar); g.arrow = h; g.add(h); return g;
}
export function gnat() { const b = paint(new T.SphereGeometry(.045, 10, 8).scale(1, .9, 1.4), () => '#3b4350'), w = [-1, 1].map(s => paint(at(new T.SphereGeometry(.05, 8, 5).scale(.55, .12, 1), s * .045, .035, -.02, 0, s * .5, 0), () => '#d9f0ff')), e = [-1, 1].map(s => paint(new T.SphereGeometry(.019, 8, 6).translate(s * .024, .014, .058), () => '#d2455a')); return new T.Mesh(join([b, ...w, ...e]), bugM); }
