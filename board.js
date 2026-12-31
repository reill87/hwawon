// 뻥튀기 화원 3막부터: 큰 판을 그리는 틀. 칸, 작은 식물, 거대해진 식물, 받침 위의 물건, 손님
import { T, v, lerp, cl, sm, back, hash, mix, col, Batch, U, canvas, geo, paint } from './gfx.js';
import { make } from './flora.js';
import { ready as texReady } from './real.js';
import './flora2.js';
import { SCAPE } from './scapes.js';
import './scapes2.js';
import { FORM } from './actors.js';
import { ACT, SIZE as FS, HUE, lit } from './show.js';
import { itemModel } from './actors.js';
import { Snd } from './snd.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, UP = v(0, 1, 0), FWD = v(0, 0, 1), Q = new T.Quaternion();
const ORDER = ['dan', 'oak', 'gin', 'bao', 'asp', 'seq', 'coc', 'man', 'vic', 'lot', 'pos', 'wel', 'des', 'tit', 'sil', 'cor', 'zin', 'cot', 'ara', 'pep', 'ros', 'mug', 'pin', 'per', 'ric', 'fir', 'cok', 'lep', 'mag', 'met', 'bri'], WILD = 155, COLS = 10, ROWS = 16;
export const cellOf = (k, s) => ORDER.indexOf(k) * 5 + s;
export const pic = (k, s = 4) => { const c = cellOf(k, s); return `<i class="fp nw" style="background-position:${c % COLS / (COLS - 1) * 100}% ${Math.floor(c / COLS) / (ROWS - 1) * 100}%"></i>`; };
// 그림마다 원래 크기, 판 위에서 키우는 배수, 한 칸에 서는 수
const E = { dan: 1.4, oak: 2.35, gin: 2.35, bao: 2.2, asp: 2.1, seq: 2.85, coc: 2.5, man: 2.05, vic: 2.4, lot: 1.95, pos: 2.0, wel: 2.45, des: 2.1, tit: 2.1, sil: 1.5, cor: 2.35, zin: 1.6, cot: 1.75, ara: 1.85, pep: 1.6, ros: 1.75, mug: 2.0, pin: 2.9, per: 2.1, ric: 1.8, fir: 2.4, cok: 1.72, lep: 2.6, mag: 2.2, met: 2.8, bri: 2.1 };
const MS = { dan: [.95, 1, 1, 1, 1], des: [1, 1, 1, 1, 1], vic: [.75, 1.1, 1, 1, 1], lot: [.95, 1.2, 1.02, 1, 1], pos: [.9, 1, 1.05, 1.1, 1.14], sil: [1.05, 1.05, 1, 1, 1], wel: [.7, .85, 1, 1, 1], cor: [.7, .85, 1, 1, 1], ric: [0.75, 0.95, 1, 1, 1], cok: [0.6, 0.8, 1, 1, 1], lep: [0.6, 0.75, 0.95, 1, 1], pin: [0.6, 0.7, 1, 1, 1] }, M0 = [.62, .8, .94, 1, 1], YOUNG = [1.75, 1.35, 1.12, 1, 1.04];
const BIG = { dan: .78, oak: .56, gin: .56, bao: .58, asp: .62, seq: .5, coc: .56, man: .62, vic: .56, lot: .66, pos: .6, wel: .54, des: .6, tit: .6, sil: .8, cor: .54, zin: .76, cot: .7, ara: .68, pep: .76, ros: .7, mug: .72, pin: .54, per: .62, ric: .72, fir: .56, cok: .72, lep: .52, mag: .64, met: .48, bri: .64 };
const SP = { 1: [[0, .05]], 3: [[-.27, -.1], [.27, -.08], [0, .12]], 2: [[-.2, -.04], [.2, .08]] }, COUNT = { dan: 3, sil: 2, ara: 2, zin: 2, cok: 2, ric: 2 };
const TINT = [[0, '#6677c4'], [.2, '#9c90c4'], [.3, '#fff2e2'], [.5, '#ffffff'], [.66, '#ffeccc'], [.77, '#f5b092'], [.86, '#9a88c4'], [1, '#6677c4']].map(([t, c]) => [t, new T.Color(c)]);
const SRC = new URL('flora.webp', import.meta.url).href; let SHEET = null;
const sheet = () => SHEET ||= new Promise(r => { const im = new Image(); let n = 0; im.onload = () => { const tx = new T.CanvasTexture(im); tx.premultiplyAlpha = true; tx.anisotropy = 4; r(tx); }; im.onerror = () => { if (n++ < 4) setTimeout(() => { im.src = SRC + '?' + n; }, 700 * n); else r(null); }; im.src = SRC; });

// 움직이지 않는 조각끼리 합쳐서 그리는 횟수를 줄인다
export function bake(g) {
  const snap = () => { const m = new Map(); g.traverse(o => { o.updateMatrix(); m.set(o, o.matrix.toArray().map(x => x.toFixed(4)).join()); }); return m; }, a = snap(); if (g.tick) g.tick(.37); const b = snap(); if (g.tick) g.tick(1.93); const c = snap(), mv = new Set([...a.keys()].filter(o => a.get(o) !== b.get(o) || b.get(o) !== c.get(o)));
  const go = n => { for (const q of n.children.slice()) if (!q.isMesh) go(q); const all = n.children.filter(o => o.isMesh && !o.isInstancedMesh && !mv.has(o) && !o.children.length && o.visible && !o.material.map && !o.material.transparent); for (const kind of [0, 1]) { const L = all.filter(o => !!o.material.isMeshBasicMaterial === !!kind); if (L.length < 2) continue; const G = L.map(o => { let q = o.geometry; q = q.index ? q.toNonIndexed() : q.clone(); const k = o.material.color, p = q.attributes.position.count, old = o.material.vertexColors && q.attributes.color, C = new Float32Array(p * 3); for (let i = 0; i < p; i++) { C[i * 3] = k.r * (old ? old.getX(i) : 1); C[i * 3 + 1] = k.g * (old ? old.getY(i) : 1); C[i * 3 + 2] = k.b * (old ? old.getZ(i) : 1); } q.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return q.applyMatrix4(o.matrix); }), tot = G.reduce((s, q) => s + q.attributes.position.count, 0), out = new T.BufferGeometry(); for (const nm of ['position', 'normal', 'color']) { const A = new Float32Array(tot * 3); let w = 0; for (const q of G) { A.set(q.attributes[nm].array, w); w += q.attributes[nm].array.length; } out.setAttribute(nm, new T.BufferAttribute(A, 3)); } const m = new T.Mesh(out, kind ? new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }) : new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); m.castShadow = L.some(o => o.castShadow); n.add(m); for (const o of L) o.visible = false; } };
  go(g); return g;
}
const circ = (r, r2) => { const s = new T.Shape(); s.absarc(0, 0, r, 0, PI * 2); if (r2) { const h = new T.Path(); h.absarc(0, 0, r2, 0, PI * 2); s.holes.push(h); } return new T.ShapeGeometry(s, 26).rotateX(-PI / 2); };

export class Board {
  constructor(st, K) {
    this.st = st; this.K = K; this.C = K.C; this.id = K.C.id; this.T = K.C.tiles; this.N = K.N; this.g = new T.Group(); this.g.visible = false; st.S.add(this.g); this.t = 0; this.tint = new T.Color(1, 1, 1); this.shapes = new Array(this.N).fill(null); this.anim = new Array(this.N).fill(null); this.lit = new Array(this.N).fill(null); this.big = []; this.busy = 0; this.aside = null; this.hidL = new Array(K.LOTS).fill(0);
    this.sc = SCAPE[this.id](this); this.space = !!this.sc.space; this.cells(); this.crowd = this.sc.crowd ? this.sc.crowd(this) : null; this.cast = new Cast(this); this.dirty = true; this.ready = Promise.all([sheet().then(t => { this.su.map.value = t; this.dirty = true; }), this.sc.ready, texReady()]);
  }
  mesh(g, m, x = 0, y = 0, z = 0, cast = 1, rec = 1, to = this.g) { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = !!cast; o.receiveShadow = !!rec; to.add(o); return o; }
  // 칸의 자리. y 는 위로 띄우는 만큼
  at(i, y = 0) { return this.sc.at(i, y); }
  up(i) { return this.sc.up ? this.sc.up(i) : UP; }
  flat(i) { return this.sc.flat ? this.sc.flat(i) : UP; }                                     // 칸이 누운 쪽
  face(i) { return this.sc.face ? this.sc.face(i) : 1; }                                       // 이쪽을 보고 있는가
  pad(k, y = 0) { return this.sc.pad(k, y); }
  lotAt(l) { return this.sc.lot(l); }
  tagAt(i) { return this.sc.tag ? this.sc.tag(i) : this.at(i).add(v(0, -.02, .42)); }
  lotTag(l) { return this.sc.lotTag ? this.sc.lotTag(l) : this.sc.mid(l); }
  get perch() { return this.sc.perch(); }
  home(now) { const st = this.st, f = this.sc.view, bot = st.hillBot ?? 150, top = 54, free = Math.max(120, st.H - top - bot), px = Math.min(st.W / f.w, free / (f.s1 - f.s0)), h = st.H / px, s = (f.s0 + f.s1) / 2 - (bot - top) / 2 / px; st.to = { x: f.x || 0, y: s / cos(f.up), h, up: f.up, z: 0, side: 0 }; st.ease = 5; if (now) st.view = { ...st.to }; }
  // 땅 하나를 가까이 본다
  look(l, o = {}) { const st = this.st, p = this.lotAt(l).p, f = this.sc.view, w = o.w ?? this.sc.near.w, h = o.h ?? this.sc.near.h, up = o.up ?? this.sc.near.up; st.frame({ x: p.x * (o.pull ?? .82) + (o.x || 0), y0: p.y - (o.lo ?? .5) + (o.y || 0), y1: p.y + h + (o.y || 0), w, z: p.z, up, top: o.top ?? 90, bot: o.bot ?? 170, ease: o.ease ?? 3.4 }); }

  // 장면이 잘 보이게, 그 땅보다 앞에 있는 것들이 잠깐 비켜 선다
  part(l) { this.aside = l == null || this.space ? null : this.lotAt(l).p.z + .5; this.asideP = l == null ? null : this.lotAt(l).p; if (this.sc.clear) this.sc.clear(this.asideP); }
  hid(z) { return this.aside != null && z > this.aside ? 1 : 0; }

  // ---- 칸 위의 것들
  cells() {
    const n = this.N; this.bed = new Batch(this.sc.bed(), this.sc.bedM || new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), n, false); this.bed.m.receiveShadow = true; this.g.add(this.bed.m);
    const R = this.sc.r; this.glow = new Batch(circ(R * 1.12, R * .94), new T.MeshBasicMaterial({ transparent: true, opacity: .95, depthWrite: false, side: T.DoubleSide }), n, false); this.fill = new Batch(circ(R * .95), new T.MeshBasicMaterial({ transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide }), n, false); this.glow.m.renderOrder = this.fill.m.renderOrder = 1; this.g.add(this.glow.m, this.fill.m);
    const sh = canvas(64, 64, x => { const q = x.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(30,20,40,.5)'); q.addColorStop(1, 'rgba(30,20,40,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); }); this.blobM = new T.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false }); this.blob = new Batch(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), this.blobM, n * 3 + 40, false); this.blob.m.renderOrder = 1; this.g.add(this.blob.m);
    const max = this.maxS = n * 3 + 60, g = new T.PlaneGeometry(1, 1).translate(0, .5, 0); this.aC = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2); this.aP = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute('aC', this.aC); g.setAttribute('aP', this.aP); this.su = { map: { value: null }, tint: { value: this.tint }, t: U.t, wind: U.wind };
    const m = new T.ShaderMaterial({ uniforms: this.su, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `attribute vec2 aC;attribute vec4 aP;varying vec2 vU;varying vec2 vL;uniform float t,wind;
      void main(){float k=max(0.,position.y-.12);vec3 q0=position;q0.x+=(sin(t*1.25+aP.x)*.04+sin(t*2.3+aP.x*2.)*.014)*k*k*aP.y*wind;vec4 w=instanceMatrix*vec4(q0,1.);vec4 m=modelViewMatrix*w;gl_Position=projectionMatrix*m;vec4 q=projectionMatrix*(m+vec4(0.,0.,${(this.sc.lift ?? .4).toFixed(2)},0.));gl_Position.z=q.z/q.w*gl_Position.w;
        vU=vec2((aC.x+position.x+.5)/${COLS}.,1.-(aC.y+1.-position.y)/${ROWS}.);vL=aP.zw;}`,
      fragmentShader: `uniform sampler2D map;uniform vec3 tint;varying vec2 vU;varying vec2 vL;
      void main(){vec4 s=texture2D(map,vU);if(s.a<.02)discard;vec3 c=pow(s.rgb/s.a,vec3(2.2))*tint;c=c*(1.+vL.x*.55)+vL.x*.07;gl_FragColor=vec4(c,s.a*vL.y);
      #include <colorspace_fragment>
      }` });
    this.sm = new T.InstancedMesh(g, m, max); this.sm.frustumCulled = false; this.sm.renderOrder = 3; this.sm.count = 0; this.g.add(this.sm);
  }
  stage(F, i) { const o = this.K.lot(F, i); if (!o) return -1; if (!o.g) return 5; const L = this.K.pat(F, i).length; return F.t[i] >= L ? 4 : Math.min(3, Math.floor(F.t[i] / L * 4)); }
  set(F, i, now) { const o = this.K.lot(F, i), s = this.stage(F, i), key = o ? o.k + s + (o.lv && o.g ? 'x' : '') : 'wild', was = this.shapes[i]; if (was && was.key === key) return false; this.shapes[i] = { key, k: o && o.k, s, sub: !!(o && o.lv && o.g), old: was }; if (now || !was) { this.shapes[i].old = null; this.anim[i] = null; } else this.anim[i] = { t: 0 }; this.dirty = true; return true; }
  sync(F, now) { for (let i = 0; i < this.N; i++) this.set(F, i, now); F.lots.forEach((o, l) => { if (this.sc.own) this.sc.own(l, !!o); const b = this.big[l], want = o && o.lv ? o.k : null; if (b && b.k !== want) this.fell(l); if (want && !this.big[l]) this.raise(l, o.k, o.lv, true); else if (this.big[l]) this.big[l].to = this.scale(o.lv); }); this.cast.sync(F); this.st.shadow = 3; }
  scale(lv) { return [0, 1, 1.17, 1.34][lv]; }
  build() {
    const M = new T.Matrix4(), C = this.aC.array, A = this.aP.array, L = []; let n = 0; this.blob.begin(); const cam = this.sc.eye ? this.sc.eye() : null;
    for (let i = 0; i < this.N; i++) { const S = this.shapes[i]; if (!S || S.s === 5 || this.hide === i || this.hideLot === this.T[i].l) continue; const f = this.face(i), hd = this.hidL[this.T[i].l]; if (f < .06 || hd > .97) continue; const a = this.anim[i], P = this.at(i), u = this.up(i), rt = this.sc.right ? this.sc.right(i) : v(1, 0, 0), dn = this.sc.near2 ? this.sc.near2(i) : FWD, z0 = this.sc.sort(i), al = cl((f - .06) * 5) * (1 - hd);
      if (!S.k) { const z = this.sc.wild ?? 1; if (z) for (let j = 0; j < 2; j++) { const h = (.62 + hash(i, j + 20) * .4) * z; L.push([z0 + j * .01, P.clone().addScaledVector(rt, (hash(i, j) - .5) * .8 * z).addScaledVector(dn, (j - .5) * .24 * z), rt, u, h * (j ? 1 : -1), h, WILD + (i + j) % 3, i + j, 1.2, this.lit[i] ? .35 : 0, al, .4 * z]); } continue; }
      let k = S.k, s = S.s, sx = 1, sy = 1; if (a) { const e = a.t; if (e < .1) { if (S.old && S.old.k && S.old.s < 5) { k = S.old.k; s = S.old.s; } else sx = sy = 0; const d = cl(e / .1); sy *= 1 - .45 * d; sx *= 1 + .2 * d; } else { const d = cl((e - .1) / .42), b = 1 + sin(d * PI * 2.2) * .26 * (1 - d) ** 1.4; sy = lerp(.55, 1, back(cl(d * 1.6))) * b; sx = lerp(1.25, 1, cl(d * 2)) * (2 - b); } } if (sx < .01) continue;
      const Z = SP[COUNT[k] || 1], sz = this.sc.z * (S.sub ? .74 : 1) * (COUNT[k] ? .92 : 1); Z.forEach(([x, z], j) => { const w = E[k] * (MS[k] || M0)[s] * BIG[k] * YOUNG[s] * (.95 + hash(i * 9 + j, 2) * .1) * sz, fl = hash(i, j) > .5 && k !== 'seq' ? -1 : 1, fd = k === 'vic' || k === 'des' ? .15 : k === 'pos' ? 1.8 : 1; L.push([z0 + z, P.clone().addScaledVector(rt, x * sz * 1.2).addScaledVector(dn, z * sz + .04), rt, u, w * sx * fl, w * sy, cellOf(k, s), i * 1.7 + j, fd, (this.lit[i] ? .35 : 0) + (a ? sin(cl(a.t / .5) * PI) * .8 : 0), al, (s < 1 ? .3 : .5) * sz * (COUNT[k] ? 1 : 1.4)]); }); }
    L.sort((p, q) => p[0] - q[0]); const X = v(), Y = v(), Zv = v(); for (const [, p, rt, u, w, h, cell, ph, amp, li, al, sh] of L) { if (n >= this.maxS) break; X.copy(rt).multiplyScalar(w); Y.copy(u).multiplyScalar(h); Zv.crossVectors(rt, u); const o = -h * .106; M.set(X.x, Y.x, Zv.x, p.x + u.x * o, X.y, Y.y, Zv.y, p.y + u.y * o, X.z, Y.z, Zv.z, p.z + u.z * o, 0, 0, 0, 1); this.sm.setMatrixAt(n, M); C[n * 2] = cell % COLS; C[n * 2 + 1] = Math.floor(cell / COLS); A[n * 4] = ph; A[n * 4 + 1] = amp; A[n * 4 + 2] = li; A[n * 4 + 3] = al; n++; if (sh && !this.sc.noShade) this.blob.put(p.clone().addScaledVector(u, .03), FWD, this.sc.slope || UP, [sh, 1, sh * .55]); }
    this.sm.count = n; this.sm.instanceMatrix.needsUpdate = this.aC.needsUpdate = this.aP.needsUpdate = true; this.blob.end();
    this.bed.begin(); for (let i = 0; i < this.N; i++) { const S = this.shapes[i]; if (!S || !S.k || this.hideLot === this.T[i].l) continue; if (S.s === 5 && this.sc.hideBed) continue; const a = this.anim[i], k = (a && S.old && !S.old.k ? back(cl(a.t / .4)) : 1) * (1 - this.hidL[this.T[i].l]); if (k < .02) continue; this.bed.put(this.at(i), this.sc.fwd ? this.sc.fwd(i) : FWD, this.flat(i), [k, 1, k], '#ffffff'); } this.bed.end();
  }
  light(i, c, soft) { const q = c ? { c: col(c), soft } : null, o = this.lit[i]; if (!q === !o && (!q || (q.soft === o.soft && q.c.equals(o.c)))) return; this.lit[i] = q; this.dirty = true; }
  dark() { for (let i = 0; i < this.N; i++) this.light(i, null); }
  glows() { this.glow.begin(); this.fill.begin(); for (let i = 0; i < this.N; i++) { const L = this.lit[i]; if (!L || this.face(i) < .05) continue; const n = this.flat(i), P = this.at(i).addScaledVector(n, .07), k = L.soft ? 1 + sin(this.t * 6) * .02 : 1, f = this.sc.fwd ? this.sc.fwd(i) : FWD; if (!L.soft || L.soft > 1) this.glow.put(P, f, n, k, L.c); this.fill.put(P, f, n, k, L.c); } this.glow.end(); this.fill.end(); }

  // ---- 거대해진 식물
  raise(l, k, lv, now) { if (this.big[l]) this.fell(l); const G = new T.Group(), L = this.lotAt(l), m = this.sc.grand[k] || [[0, 0, 1]], P = m.map(([x, z, s, y = 0, o = {}]) => { const p = make(k); p.shape({ g: 1, ...o }); p.g.position.set(x, 0, z); p.g.scale.setScalar(s); p.g.rotation.y = y; G.add(p.g); return p; }); G.position.copy(L.p); if (L.q) G.quaternion.copy(L.q); this.g.add(G); const b = this.big[l] = { k, l, g: G, P, to: this.scale(lv), s: now ? this.scale(lv) : .001, v: 0, hop: 0 }; G.scale.setScalar(b.s); this.st.shadow = 3; return b; }
  fell(l) { const b = this.big[l]; if (!b) return; this.g.remove(b.g); this.big[l] = null; this.st.shadow = 3; }
  hop(l, k = 1) { const b = this.big[l]; if (b) b.hop = Math.max(b.hop, k); }
  tick(dt) {
    this.t += dt; const d = this.st.day; let i = 0; while (i < TINT.length - 2 && d > TINT[i + 1][0]) i++; if (this.sc.tint) this.sc.tint(this.tint, d); else this.tint.copy(TINT[i][1]).lerp(TINT[i + 1][1], sm(TINT[i][0], TINT[i + 1][0], d)); let mv = !!this.sc.tick && this.sc.tick(dt, this.t);
    for (let k = 0; k < this.N; k++) { const a = this.anim[k]; if (a) { a.t += dt; mv = true; if (a.t > .85) { this.anim[k] = null; this.shapes[k].old = null; } } }
    for (let l = 0; l < this.hidL.length; l++) { const h = this.hidL[l], w = this.hid(this.lotAt(l).p.z); if (h !== w) { const n = this.hidL[l] = Math.abs(w - h) < .02 ? w : h + (w - h) * Math.min(1, dt * 8); this.dirty = true; this.st.shadow = Math.max(this.st.shadow, 1); if (this.sc.sink) this.sc.sink(l, n); } }
    for (const b of this.big) { if (!b) continue; const e = b.to - b.s; if (Math.abs(e) > .002 || Math.abs(b.v) > .01) { b.v += e * 170 * dt; b.v *= Math.exp(-9 * dt); b.s = Math.max(.001, b.s + b.v * dt); this.st.shadow = Math.max(this.st.shadow, 1); } b.hop = Math.max(0, b.hop - dt * 1.9); const q = b.hop ? sin((1 - b.hop) * PI * 3) * .09 * b.hop : 0; const hd = this.hidL[b.l], sc = b.s * (1 - hd); b.g.visible = hd < .97 && !b.mute; b.g.scale.set(sc * (1 - q * .7), sc * (1 + q), sc * (1 - q * .7)); if (this.sc.turn) this.sc.turn(b); for (const p of b.P) p.tick(dt, this.t); }
    if (mv || this.dirty) { this.dirty = false; this.build(); } this.glows(); if (this.crowd) this.crowd.tick(dt, this.t); this.cast.tick(dt, this.t);
  }
  come(by, n, o) { if (this.crowd) this.crowd.come(by, n, o); } leave() { if (this.crowd) this.crowd.leave(); } cheer(l, k = 1) { if (this.crowd) this.crowd.cheer(l, k); }
}

// ---- 받침 위의 물건들. 여기서는 낮에도 참모습 그대로다
const FLY = { fish: 1, eagle: 1, comet: 1, stars: 1 }, YAW = { eagle: -PI / 2 + .3, king: -PI / 2 + .5, dino: -.3, tiger: -.35, zebra: -.3, fish: -.2 };
export class Cast {
  constructor(B) { this.B = B; this.st = B.st; this.L = new Array(B.K.PADS).fill(null); this.g = new T.Group(); B.g.add(this.g); }
  sync(F) { for (let k = 0; k < this.L.length; k++) { const it = F.spot[k], o = this.L[k], lv = it ? F.lv[it] || 1 : 0; if (o && o.it === it) { o.to = this.size(o, lv); continue; } if (o) { this.g.remove(o.g); this.L[k] = null; } if (!it) continue; const n = ACT[it][0], g = new T.Group(), m = lit(bake(FORM[n]()), .32); g.add(m); this.g.add(g); m.traverse(q => { if (q.isMesh) q.castShadow = !this.B.space; }); const q = this.L[k] = { it, n, k, g, m, s: .001, hop: 0, yaw: YAW[n] || 0 }; q.to = this.size(q, lv); g.position.copy(this.B.pad(k)); g.rotation.y = q.yaw; } this.st.shadow = 3; }
  size(o, lv) { return (FS[o.n] || 1) * this.B.sc.item * (1 + (lv - 1) * .16); }
  tick(dt, t) { for (const o of this.L) { if (!o) continue; o.s += (o.to - o.s) * Math.min(1, dt * 7); o.hop = Math.max(0, o.hop - dt * 2); const e = 1 - o.hop, y = 4 * e * (1 - e) * .5 * (o.hop > 0 ? 1 : 0); const pp = this.B.pad(o.k), hz = this.B.hid(pp.z) || (this.B.asideP && pp.distanceTo(this.B.asideP) < 1.05 ? 1 : 0); o.hid = (o.hid || 0) + (hz - (o.hid || 0)) * Math.min(1, dt * 8); o.g.scale.setScalar(Math.max(.001, o.s * (1 - o.hid))); if (o.m.tick) o.m.tick(t * (o.busy ? 1 : .55) + o.k); if (!o.busy) { const p = this.B.pad(o.k), f = this.B.sc.padFace ? this.B.sc.padFace(o.k) : 1; o.g.visible = f > .05; p.y += y * o.s + (FLY[o.n] ? .34 + sin(t * 2 + o.k) * .06 : 0); o.g.position.copy(p); o.g.rotation.y = o.yaw + (this.B.sc.spin || 0) * 0; } } }
  bounce(k, h = 1) { const o = this.L[k]; if (o) o.hop = h; }
  puff(p, c = ['#ffffff', '#fff1d6'], n = 9) { this.st.puff('dust', p, n, { c, sp: 1.3, g: -.2, drag: 2.4, life: .6, s: .07 }); }
  // 받침에서 나가 칸마다 들렀다 돌아온다
  async act(k, to, hit, tm) {
    const o = this.L[k], B = this.B; if (!o) { to.forEach(hit); return; } const kind = ACT[o.it][1], w = tm.wait, tw = tm.tween, S = B.pad(k), z = B.sc.item; o.busy = 1; const g = o.g, fly = FLY[o.n]; const L = to.filter(j => B.face(j) > .05), off = to.filter(j => B.face(j) <= .05); off.forEach(hit);
    const eg = o.n === 'eagle', face = d => { g.rotation.y = eg ? -PI / 2 + (d > 0 ? .55 : -.55) : (o.n === 'boot' ? -d : d) > 0 ? -.25 : PI + .25; }, arc = (a, b, d, h) => tw(d, q => { g.position.lerpVectors(a, b, q); g.position.y += 4 * q * (1 - q) * h; });
    if (['fly', 'run', 'stomp', 'hop', 'swoop', 'roll', 'fall'].includes(kind) && L.length) { let p = g.position.clone(); const T0 = L.slice(0, 8), d = Math.min(.2, 1.2 / T0.length); T0.sort((a, b) => { const A = B.at(a), C = B.at(b); return (A.x - C.x) * (S.x > 0 ? -1 : 1) + (A.z - C.z) * .3; }); if (o.n === 'dino') Snd.tone(90, 0, .3, .12, { to: 60, w: 'triangle' }); else if (eg) Snd.bird(); else if (o.n === 'tiger') Snd.cat(); else Snd.tone(420, 0, .2, .06, { to: 800, w: 'triangle' });
      for (const j of T0) { const b = B.at(j, fly ? .95 * z : .06).add(B.sc.front || v(0, 0, .3)); face(b.x - p.x || 1); await arc(p, b, d, (fly ? .35 : .75) * z); hit(j); this.touch(o.n, b); p = b; } L.slice(8).forEach(hit); const e = B.pad(k); if (fly) e.y += .34; face(e.x - p.x || 1); await arc(p, e, .24, .8 * z); face(1); }
    else { o.hop = 1; o.busy = 0; if (kind === 'radio') Snd.seq([79, 84, 88, 84], .1, .05); else if (kind === 'pour') Snd.splash(); else Snd.chime(); const c = kind === 'pour' ? null : ['#ffd84a', '#ffffff', '#ffb0d0']; this.st.puff(kind === 'scent' ? 'petal' : 'star', S.clone().add(v(0, .8 * z, .2)), 10, { c: ['#ffd84a', '#ffffff', '#ffb0d0'], sp: 1.3 * z, g: 0, life: .8, s: .08 }); if (L.length) { B.arcs ? B.arcs(S.clone().add(v(0, .8 * z, .1)), L, c) : arcs(B, S.clone().add(v(0, .8 * z, .1)), L, c); await w(.4); L.forEach(hit); } await w(.24); }
    o.busy = 0; g.rotation.y = o.yaw;
  }
  touch(n, p) { const s = this.st, z = this.B.sc.item; if (n === 'fish' || n === 'wave' || n === 'drop') { s.puff('drop', p, 12, { sp: 1.6 * z, g: 5, life: .5, s: .035 }); Snd.tone(700, 0, .1, .04, { to: 1200 }); } else if (n === 'dino' || n === 'boot' || n === 'zebra') { s.puff('dust', p, 8, { c: ['#c9a06a', '#8a5f42'], sp: 1.5 * z, g: 2, life: .45, s: .05 }); Snd.tone(110, 0, .12, .1, { to: 60, w: 'triangle' }); s.shake = Math.max(s.shake, .2); } else s.puff('star', p, 7, { c: ['#ffffff', '#ffd84a'], sp: 1.3 * z, g: 0, life: .6, s: .07 }); }
}
// 한 곳에서 여러 칸으로 뿌린다. c 가 없으면 물방울
export function arcs(B, a, to, c, T0 = .42, m = 9) { const st = B.st, kind = c ? 'star' : 'drop', fx = st.fx[kind], n = to.length > 14 ? 3 : to.length > 7 ? 5 : m; for (const j of to) { if (B.face(j) < .05) continue; const b = B.at(j, .3); for (let i = 0; i < n; i++) { const tm = T0 + i * .012, d = b.clone().sub(a), gv = 7; fx.L.push({ p: a.clone(), v: v(d.x / tm + (Math.random() - .5) * .25, d.y / tm + .5 * gv * tm, d.z / tm), g: gv, l: -i * .012, L: tm, s: (c ? .055 : .045) * (B.sc.item + .2), c: c ? c[i % c.length] : '#ffffff', a: Math.random() * 6, w: 4 }); if (fx.L.length > fx.max) fx.L.shift(); } } }
