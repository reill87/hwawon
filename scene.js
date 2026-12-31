// 뻥튀기 화원: 무대. 창밖 하늘과 언덕, 창가 선반, 화분, 카메라, 흩날리는 것들
import { T, v, lerp, cl, sm, back, hash, mix, col, clay, glaze, leafy, paint, at, join, blade, Batch, U, canvas, GOLD, basis } from './gfx.js';
import { make, SEED } from './plants.js';
import { Spirit } from './spirit.js';
import { potLook, PAPER, CURTAIN, prop } from './decor.js';

const PI = Math.PI, X1 = v();
export const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const SLOT = i => v((i % 3 - 1) * 1.98, i < 3 ? 3.2 : 0, 0), SOIL = .56, DESK = -1.95;
export const POTC = { sun: '#2f63c9', cac: '#f0b02c', fly: '#f3ede2', mor: '#ff7657', mim: '#58b8a6', hyd: '#8f7fd6' };
const BOX = (w, h, d) => new T.BoxGeometry(w, h, d);

// 하루의 빛. t: 0 한밤, .3 아침, .5 한낮, .76 저녁, 1 한밤
const LIGHT = [
  [0, '#0f1c4a', '#33468a', '#a9bcff', '#9db8ff', 1.0, '#8c9fe6', '#5a5078', 1.05, '#ffd4a8', .95],
  [.2, '#2b3a86', '#d98fa8', '#ffb0a0', '#c0b0f0', 1.0, '#a9a6e4', '#7a6480', 1.05, '#ffd8b0', .7],
  [.3, '#56b2f0', '#d9f0f4', '#ffdf9a', '#ffe2b4', 2.4, '#e6f2ff', '#dcb68e', 1.6, '#fff2e2', 1.35],
  [.5, '#4aaaea', '#d3eff7', '#fff7dc', '#fff3da', 2.5, '#eaf5ff', '#dfba92', 1.65, '#fff6ea', 1.45],
  [.76, '#6a6cc4', '#ffb27c', '#ff9d5c', '#ffb277', 2.0, '#f0cfe0', '#d09a78', 1.25, '#ffd9b8', 1.0],
  [.86, '#2b2f78', '#c8709a', '#ff8f8a', '#c79ad8', 1.2, '#b59fdc', '#7c5f7c', 1.0, '#ffd0a8', .75],
  [1, '#0f1c4a', '#33468a', '#a9bcff', '#9db8ff', 1.0, '#8c9fe6', '#5a5078', 1.05, '#ffd4a8', .95]].map(r => r.map((x, i) => typeof x === 'string' ? new T.Color(x) : x));

export class Stage {
  constructor(host) {
    this.host = host; const R = this.R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; host.append(R.domElement);
    this.S = new T.Scene(); this.cam = new T.PerspectiveCamera(28, 1, .5, 90); this.view = { x: 0, y: 2, h: 11, up: .14, z: 0 }; this.to = { ...this.view }; this.inset = { top: 60, bot: 110 };
    this.t = 0; this.day = .34; this.sunX = -1.6; this.cold = 0; this.pots = {}; this.mix = 1; this.shadow = 2; this.PR = Math.min(2, window.devicePixelRatio || 1); this.shake = 0;
    const L = this.L = { sun: new T.DirectionalLight('#fff', 2.4), hemi: new T.HemisphereLight('#fff', '#ccc', 1.6), front: new T.DirectionalLight('#fff', 1.3) }; L.front.position.set(2, 4, 9); const c = L.sun.shadow.camera; c.left = -5.4; c.right = 5.4; c.top = 6.8; c.bottom = -5.4; c.near = 1; c.far = 24; L.sun.castShadow = true; L.sun.shadow.mapSize.set(2048, 2048); L.sun.shadow.bias = -.0006; L.sun.shadow.normalBias = .025; L.sun.shadow.radius = 2; this.S.add(L.sun, L.sun.target, L.hemi, L.front); L.sun.target.position.set(0, 1.6, .4);
    this.sky(); this.room(); this.fxInit();
    this.weed = make('dan'); this.weed.g.position.set(-2.72, DESK, -.52); this.weed.g.rotation.y = .35; this.weed.shape({ g: 0 }); this.S.add(this.weed.g);
    this.sp = new Spirit(); this.sp.g.position.set(-1.25, DESK, 1.35); this.S.add(this.sp.g); this.sp.g.visible = false; this.spTo = this.sp.g.position.clone();
    this.resize();
  }

  // ---- 창밖
  sky() {
    const u = this.su = { top: { value: new T.Color() }, bot: { value: new T.Color() }, glow: { value: new T.Color() }, sun: { value: new T.Vector2(0, 6) }, night: { value: 0 }, cold: { value: 0 }, t: U.t, big: { value: 1 }, ph: { value: -1 } };
    const m = new T.ShaderMaterial({ uniforms: u, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 top,bot,glow;uniform vec2 sun;uniform float night,cold,t,big,ph;varying vec2 p;
        float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.55);}
        float puff(vec2 q,float s){q/=s;float d=length(q*vec2(.62,1.5))-.62;d=min(d,length(q-vec2(-.55,.2))-.42);d=min(d,length(q-vec2(.1,.42))-.52);d=min(d,length(q-vec2(.68,.18))-.4);return max(d,-.12-q.y);}
        void main(){float y=smoothstep(-1.,8.5,p.y);vec3 c=mix(bot,top,y);float d=length(p-sun);
          c+=glow*(exp(-d*d*.1)*.26+exp(-d*.9)*.2)*(1.-cold*.8);
          vec2 g=floor(p*2.6);vec2 o=vec2(h(g),h(g+7.));float st=(1.-smoothstep(.0,.09,length(fract(p*2.6)-.2-o*.6)))*step(.72,h(g+3.));c+=st*night*(.55+.45*sin(t*2.+h(g)*40.))*vec3(1.,.96,.85);
          float disc=1.-smoothstep(.9,.97,d/big);vec3 dc=mix(vec3(1.,.93,.62),vec3(1.,.98,.9),night);c=mix(c,dc,disc*(1.-cold*.75));
          if(night>.01){vec2 m=(p-sun)/big;float cr=smoothstep(.93,1.,length(m-vec2(.42,.3)));if(ph>=0.){m/=.93;float e=cos(ph)*sqrt(max(0.,1.-m.y*m.y)),w=ph<3.14159?m.x:-m.x;cr=smoothstep(-.05,.05,w-e)*.94+.06;}c=mix(c,mix(bot,top,y)+glow*.12,disc*(1.-cr)*night);}
          float cl=0.;for(int i=0;i<5;i++){float f=float(i);vec2 q=p-vec2(mod(f*7.3+t*(.09+.03*f)+9.,34.)-17.,4.+mod(f*2.3,4.6));cl=max(cl,(1.-smoothstep(-.02,.05,puff(q,1.05+.35*mod(f*1.7,1.))))*.85);}
          c=mix(c,mix(vec3(1.),bot,.25)*(1.-night*.62),cl*(.75-night*.35));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }` });
    const q = new T.Mesh(new T.PlaneGeometry(110, 64), m); q.position.set(0, 4, -18); q.renderOrder = -5; this.S.add(q); this.skyM = q; this.outG = new T.Group(); this.S.add(this.outG);
    // 언덕 셋과 작은 마을
    this.far = []; const hill = (f, z, c, y0) => { const s = new T.Shape(); s.moveTo(-15, -8); for (let i = 0; i <= 60; i++) { const x = -15 + i * .5; s.lineTo(x, f(x)); } s.lineTo(15, -8); const m = new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color: c })); m.position.z = z; this.outG.add(m); this.far.push([m.material, new T.Color(c)]); return m; };
    this.h1 = x => 2.5 + Math.sin(x * .42 + 1) * .75 + Math.sin(x * .9) * .22; this.h2 = x => 1.25 + Math.sin(x * .5 + 3.6) * .6 + Math.sin(x * 1.3) * .1; this.h3 = x => .15 + Math.sin(x * .62 + .6) * .42;
    hill(this.h1, -14, '#9fd0b4'); hill(this.h2, -12, '#7fc08a'); hill(this.h3, -10, '#63ad68');
    const H = [], W = [], K = [], tr = []; for (const [x, w, h, c, r] of [[-4.1, .62, .5, '#fff3dc', '#e8705a'], [-3.2, .5, .72, '#ffe2b8', '#4f8fc9'], [2.6, .66, .55, '#fffaf0', '#e8925a'], [3.5, .5, .8, '#ffd9c8', '#c95a6e'], [4.4, .6, .5, '#fdf0d0', '#5aa08a'], [-.9, .54, .5, '#fff3dc', '#d9784a']]) { const y = this.h2(x) - .12; H.push(paint(at(new T.PlaneGeometry(w, h), x, y + h / 2, 0), () => c)); const s = new T.Shape(); s.moveTo(-w * .62, 0); s.lineTo(0, w * .55); s.lineTo(w * .62, 0); H.push(paint(at(new T.ShapeGeometry(s), x, y + h, .01), () => r)); for (const q of [-.16, .14]) W.push(at(new T.PlaneGeometry(.11, .13), x + q, y + h * .52, .02)); }
    for (const [x, s, k] of [[-5.2, .7, 2], [-2.4, .5, 2], [1.7, .62, 2], [5.3, .8, 2], [-1.7, .42, 2], [0.2, .5, 2]]) { const y = this.h2(x) - .1; tr.push(paint(at(new T.PlaneGeometry(.08, .4), x, y + .18, 0), () => '#8a6448')); tr.push(paint(at(new T.CircleGeometry(s * .55, 14), x, y + .3 + s * .5, .01), (px, py) => mix('#4b9c5c', '#86c96f', (py - y) / 1.1))); }
    const hm = new T.MeshBasicMaterial({ vertexColors: true }); this.far.push([hm, new T.Color('#fff')]); const hs = new T.Mesh(join([...H, ...tr]), hm); hs.position.z = -11.9; this.outG.add(hs); this.win = new T.MeshBasicMaterial({ color: '#7fa6b8' }); const ws = new T.Mesh(join(W), this.win); ws.position.z = -11.85; this.outG.add(ws);
    // 마지막에 언덕을 덮을 민들레
    this.gold = new Batch(paint(new T.CircleGeometry(.085, 8), (x, y) => Math.hypot(x, y) < .02 ? '#ffb400' : '#ffe13a'), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), 560, false); this.outG.add(this.gold.m); this.goldK = 0;
  }
  bloomHills(k) { this.goldK = k; const B = this.gold.begin(); if (k > 0) for (let i = 0; i < 540; i++) { const lay = i % 3, x = (hash(i) * 2 - 1) * (5.8 + (2 - lay) * .8), f = [this.h1, this.h2, this.h3][lay], y = f(x) - .06 - hash(i, 2) ** 1.4 * (lay === 2 ? 2.4 : 1.15), s = back(sm(hash(i, 4) * .75, hash(i, 4) * .75 + .25, k)) * [.6, .82, 1.15][lay] * (.75 + hash(i, 5) * .5); B.put(v(x, y, [-13.95, -11.7, -9.95][lay]), v(0, 0, 1), v(0, 1, 0), s, mix('#ffffff', '#ffe9b0', hash(i, 6))); } B.end(); }

  // ---- 방: 벽, 창틀, 선반, 책상, 커튼
  room() {
    const g = this.roomG = new T.Group(); this.S.add(g); const add = (geo, m, x, y, z, cast = 1, rec = 1) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = !!cast; o.receiveShadow = !!rec; g.add(o); return o; };
    const X = 3.22, Y0 = -.28, Y1 = 6.75, Z = -1.02;
    const s = new T.Shape(); s.moveTo(-34, -20); s.lineTo(34, -20); s.lineTo(34, 24); s.lineTo(-34, 24); s.closePath(); const h = new T.Path(); h.moveTo(-X, Y0); h.lineTo(-X, Y1); h.lineTo(X, Y1); h.lineTo(X, Y0); h.closePath(); s.holes.push(h);
    this.wallM = clay('#ffffff'); this.wall = add(new T.ShapeGeometry(s), this.wallM, 0, 0, Z + .16, 1, 1);
    const white = clay('#fbfaf4'), W = this.woodM = new T.MeshLambertMaterial({ map: this.wood('#e0b07a', '#c98f58') }), edge = clay('#f0c997'), D = new T.MeshLambertMaterial({ map: this.wood('#b9794a', '#96592f', 9) });
    for (const x of [-X, X]) add(BOX(.2, Y1 - Y0 + .2, .5), white, x, (Y0 + Y1) / 2, Z + .1); add(BOX(X * 2 + .4, .2, .5), white, 0, Y1, Z + .1); add(BOX(X * 2 + .7, .16, .8), white, 0, Y0 - .02, Z + .22);
    for (const x of [-.99, .99]) add(BOX(.075, Y1 - Y0, .09), white, x, (Y0 + Y1) / 2, Z); for (const y of [1.55, 4.75]) add(BOX(X * 2, .06, .08), white, 0, y, Z);
    for (const y of [0, 3.2]) { add(BOX(6.3, .13, 1.42), W, 0, y - .066, .02); add(BOX(6.3, .135, .03), edge, 0, y - .066, .74); for (const x of [-2.95, 2.95]) { const b = add(BOX(.08, .42, .08), white, x, y - .33, -.7); add(BOX(.08, .08, .8), white, x, y - .17, -.3); } }
    this.desk = add(BOX(60, .18, 3.9), D, 0, DESK - .09, .95); add(BOX(60, 9, .1), clay('#7f4b28'), 0, DESK - 4.68, 2.82); add(BOX(60, .05, .12), clay('#d39a66'), 0, DESK - .02, 2.88);
    // 벽 아래 판자
    const pm = clay('#eef3ea'); this.panM = pm; add(BOX(60, 1.7, .06), pm, 0, -1.22, Z + .2, 0); const gv = clay('#cfdccb'), gL = []; for (let i = -40; i <= 40; i++) gL.push(at(BOX(.03, 1.5, .02), i * .62, -1.2, Z + .24)); add(join(gL), gv, 0, 0, 0, 0, 0); add(BOX(60, .1, .14), white, 0, -.42, Z + .24, 0);
    // 창틀 틈: 민들레가 나는 자리
    const cr = new T.Shape(); cr.moveTo(-.2, 0); cr.lineTo(-.05, .035); cr.lineTo(.08, .02); cr.lineTo(.24, .05); cr.lineTo(.1, -.02); cr.lineTo(-.04, -.03); const crack = new T.Mesh(new T.ShapeGeometry(cr), new T.MeshBasicMaterial({ color: '#3a2114' })); crack.rotation.x = -PI / 2; crack.position.set(-2.72, DESK + .004, -.5); crack.scale.setScalar(1.5); g.add(crack);
    this.curt = new T.Group(); g.add(this.curt); this.props = {}; this.propG = new T.Group(); g.add(this.propG); add(new T.CylinderGeometry(.035, .035, 7.6, 10).rotateZ(PI / 2), clay('#d9a441'), 0, Y1 + .32, Z + .5, 0, 0);
    this.box = { X, Y0, Y1, Z };
  }
  wood(a, b, n = 2) { return canvas(256, 128, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { x.strokeStyle = b; x.globalAlpha = .1 + hash(i, 9) * .28; x.lineWidth = .6 + hash(i) * 2; const y = hash(i, 3) * h; x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= 8; k++) x.lineTo(k * 32, y + Math.sin(k * .9 + i) * 2.4); x.stroke(); } x.globalAlpha = .35; x.fillStyle = b; for (const y of [42, 85]) x.fillRect(0, y, w, 1.5); }, [n, 1]); }
  decor(use) { // 벽지, 커튼, 소품, 화분
    const p = PAPER[use.wall] || PAPER.green; this.wallM.map = p.tex(); this.wallM.needsUpdate = true; this.panM.color.set(p.panel);
    this.curt.clear(); const c = CURTAIN[use.curtain] || CURTAIN.white, { X, Y1 } = this.box, m = new T.MeshLambertMaterial({ map: c.tex(), side: T.DoubleSide });
    for (const s of [-1, 1]) { const g = new T.PlaneGeometry(1.5, 8.3, 40, 10), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), k = (4.15 - y) / 8.3, gath = 1 - .34 * Math.exp(-(((k - .62) / .16) ** 2)); a.setXYZ(i, x * gath + s * (1 - gath) * .75, y, Math.sin(x * 13 + s) * .09 * (.6 + k * .6)); } g.computeVertexNormals(); const o = new T.Mesh(g, m); o.position.set(s * (X + .52), Y1 + .32 - 4.15, this.box.Z + .55); o.castShadow = true; o.receiveShadow = true; this.curt.add(o); const tie = new T.Mesh(new T.CylinderGeometry(.53, .53, .17, 26, 1, true), clay(c.tie, { side: T.DoubleSide })); tie.scale.set(1, 1, .3); tie.position.set(s * (X + .77), Y1 + .32 - 8.3 * .62, this.box.Z + .56); this.curt.add(tie); }
    for (const k of ['lights', 'chime', 'cat', 'radio', 'frame', 'bird']) { const on = !!use[k]; if (on && !this.props[k]) { const o = prop(k); if (o) { this.props[k] = o; this.propG.add(o.g); } } else if (!on && this.props[k]) { this.propG.remove(this.props[k].g); delete this.props[k]; } }
    if (this.potStyle !== use.pot) { this.potStyle = use.pot; for (const p of Object.values(this.pots)) this.dress(p); } this.shadow = 3;
  }
  dress(p) { if (p.pm) { p.body.remove(p.pm); } p.pm = potLook(this.potStyle || 'glaze', POTC[p.k] || '#ffffff', p.k); p.body.add(p.pm); }

  // ---- 화분
  addPot(k, slot) {
    const p = { k, slot, g: new T.Group(), body: new T.Group(), plant: make(k), yaw: 0, lean: 0, wob: 0, wv: 0, gv: 0, sq: 0, wet: .35, wetTo: .35, hop: 0 };
    p.g.position.copy(SLOT(slot)); p.g.add(p.body); p.soil = new T.Mesh(paint(new T.SphereGeometry(.43, 22, 5, 0, PI * 2, 0, PI / 2).scale(1, .16, 1), () => '#ffffff'), clay('#6b4530', { vertexColors: true })); p.soil.position.y = SOIL - .035; p.soil.receiveShadow = true; p.body.add(p.soil);
    p.tilt = new T.Group(); p.tilt.position.y = SOIL; p.tilt.add(p.plant.g); p.body.add(p.tilt); this.dress(p); p.plant.shape({ g: 0 });
    const m = new T.MeshPhongMaterial({ color: '#d8f2ff', transparent: true, opacity: .2, shininess: 140, specular: 0xffffff, depthWrite: false, side: T.DoubleSide }); p.dome = new T.Group(); const pts = [[.62, 0], [.62, 1.55], [.56, 1.86], [.4, 2.1], [.2, 2.22], [0, 2.25]].map(a => new T.Vector2(...a)); const d = new T.Mesh(new T.LatheGeometry(pts, 28), m); d.renderOrder = 4; p.dome.add(d); const kn = new T.Mesh(new T.SphereGeometry(.07, 12, 8), glaze('#ffd166')); kn.position.y = 2.31; p.dome.add(kn); p.dome.visible = false; p.dome.position.y = .48; p.g.add(p.dome);
    p.g.visible = !this.out; this.S.add(p.g); this.pots[k] = p; this.shadow = 3; return p;
  }
  clearPots() { for (const p of Object.values(this.pots)) this.S.remove(p.g); this.pots = {}; this.shadow = 3; }
  movePot(k, slot) { const p = this.pots[k]; p.slot = slot; p.mv = { a: p.g.position.clone(), b: SLOT(slot), t: 0 }; }
  shape(k, o) { const p = this.pots[k]; p.plant.shape(o); this.shadow = 2; }
  topOf(p) { const T0 = p.plant.tops; let y = .3; for (const t of T0) y = Math.max(y, t.p.y + (t.r || .2) * .7); const g = p.plant.o.g; y = Math.max(y, { sun: 1.7, cac: 1, fly: .75, mor: 1.75, mim: 1.05, hyd: 1.05 }[p.k] * sm(0, .85, g)); return y + SOIL; }
  wiggle(k, f = 1) { const p = this.pots[k]; if (p) p.wv += 5 * f; }

  // ---- 카메라: 가운데 x, 아래 y0, 위 y1, 폭 w 가 화면의 빈 곳에 들어오게 물러선다
  frame(o, now) {
    const W = this.W, H = this.H, top = o.top ?? this.inset.top, bot = o.bot ?? this.inset.bot, free = Math.max(120, H - top - bot), px = Math.min(W / o.w, free / (o.y1 - o.y0)), h = H / px, cy = (o.y0 + o.y1) / 2 - ((bot - top) / 2) / px;
    this.to = { x: o.x || 0, y: cy, h, up: o.up ?? .14, z: o.z || 0, side: o.side || 0 }; this.ease = o.ease || 5; if (now) this.view = { ...this.to };
  }
  get out() { return !!this.place && this.place !== 'room'; }
  // 허풍이가 앉는 자리
  get perch() { return this.B ? this.B.perch : this.hill.roof; }
  home(now) { if (this.B) return this.B.home(now); if (this.place === 'hill') return this.frame({ x: 0, y0: -1.05, y1: this.H < 460 ? 7 : 8.9, w: 7.05, up: .3, top: 54, bot: this.hillBot ?? 150 }, now); this.frame({ x: 0, y0: DESK - .35, y1: 6.5, w: 6.7 }, now); }
  // 방과 언덕을 오간다
  go(k) { this.place = k; const r = k === 'room'; this.roomG.visible = this.outG.visible = this.weed.g.visible = r; for (const p of Object.values(this.pots)) p.g.visible = r; if (this.hill) this.hill.g.visible = k === 'hill'; for (const b of Object.values(this.boards || {})) b.g.visible = b.id === k; const B = this.B = (this.boards || {})[k] || null; this.skyM.visible = !B || !(B.space || B.sc.dark); this.propG.visible = r; this.L.sun.target.position.set(0, r ? 1.6 : B ? 0 : 2.2, r ? .4 : 0); this.shade(); this.home(true); }
  shade() { const c = this.L.sun.shadow.camera, r = !this.out, w = this.W / this.H > .8 ? 12 : r ? 5.4 : this.B ? 6.2 : 5.8; c.left = -w; c.right = w; c.top = r ? 6.8 : 7.6; c.bottom = r ? -5.4 : -7.2; c.updateProjectionMatrix(); this.shadow = 3; }
  close(k, o = {}) { const p = this.pots[k], s = SLOT(p.slot), top = this.topOf(p); this.frame({ x: s.x, y0: s.y - .12, y1: s.y + Math.max(1.75, top + .25), w: o.w || 2.35, up: .2, ...o }); }
  project(p) { const q = p.clone().project(this.cam); return { x: (q.x * .5 + .5) * this.W, y: (-q.y * .5 + .5) * this.H }; }
  resize() { const W = this.W = this.host.clientWidth || 390, H = this.H = this.host.clientHeight || 700; this.R.setPixelRatio(this.PR); this.R.setSize(W, H); this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); this.shade(); this.home(true); }

  // 달이 있는 곳. 하늘은 z -18 에 서 있다
  moonAt() { const s = this.su.sun.value; return v(s.x, s.y + 4, -17.4); }

  // ---- 빛
  light() {
    const t = this.day; let i = 0; while (i < LIGHT.length - 2 && t > LIGHT[i + 1][0]) i++; const a = LIGHT[i], b = LIGHT[i + 1], k = sm(0, 1, (t - a[0]) / (b[0] - a[0])), c = (j, o) => o.copy(a[j]).lerp(b[j], k), n = j => lerp(a[j], b[j], k), S = this.su, L = this.L, cd = this.cold;
    c(1, S.top.value).lerp(col('#8ea3b4'), cd * .8); c(2, S.bot.value).lerp(col('#e3ebee'), cd * .8); c(3, S.glow.value); c(4, L.sun.color).lerp(col('#dfeaf4'), cd * .8); L.sun.intensity = n(5) * (1 - cd * .5); c(6, L.hemi.color); c(7, L.hemi.groundColor); L.hemi.intensity = n(8) * (1 - cd * .06); c(9, L.front.color); L.front.intensity = n(10);
    const night = this.night = cl(1 - sm(.14, .27, t) + sm(.83, .94, t)), hill = this.out; S.night.value = night; S.cold.value = cd; if (hill) { L.front.color.lerp(col('#a8baff'), night); L.front.intensity *= 1 - night * .28; L.hemi.groundColor.lerp(col('#4c5a96'), night); } const arc = night > .5 ? 5.4 : 5.9 - Math.abs(t - .5) * 5 * (1 - (this.follow || 0)); S.sun.value.set(hill ? this.sunX * .62 + .2 : this.sunX * 1.62, arc - 4 - .1 + (hill ? 2.05 : 0) - (this.sunDrop || 0)); S.big.value = this.sunBig || 1; S.ph.value = this.moon ?? -1;
    U.self.value = hill ? night * .13 : 0; U.sunC.value.copy(L.sun.color).multiplyScalar(.36 * L.sun.intensity); const dimm = new T.Color(1, 1, 1).lerp(new T.Color('#3b4d8e'), night * .82).lerp(new T.Color('#c3ced6'), cd * .5); const warm = sm(.62, .78, t) * (1 - night); dimm.lerp(new T.Color('#f0b8a0'), warm * .55); for (const [m, base] of this.far) m.color.copy(base).multiply(dimm); this.win.color.set('#86a8ba').multiply(dimm).lerp(col('#ffd76a'), sm(.35, .8, night)); this.gold.m.material.color.copy(dimm);
    L.sun.position.set(this.sunX * .95, 8.2, -5.8).add(L.sun.target.position); U.sun.value.copy(L.sun.position).sub(L.sun.target.position).normalize().transformDirection(this.cam.matrixWorldInverse);
    if (this.tint) { S.top.value.lerp(this.tintC, this.tint * .8); S.bot.value.lerp(this.tintC, this.tint * .55); L.hemi.color.lerp(this.tintC, this.tint * .6); L.front.color.lerp(this.tintC, this.tint * .4); }
    const lt = this.props.lights; if (lt) lt.glow(Math.max(.25, night)); if (this.B && this.B.sc.light) this.B.sc.light(this, night);
  }

  // ---- 흩날리는 것들
  fxInit() {
    const star = (() => { const s = new T.Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, r = i % 2 ? .3 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new T.ShapeGeometry(s); })();
    const pet = blade({ L: 1, W: .36, nu: 4, nv: 2, bend: .9, cup: .3, prof: t => Math.sin(PI * (t * .85 + .1)) ** .7, col: t => mix('#ffffff', '#f4e6ea', t) });
    const mk = (g, m, n, sh) => { const b = new Batch(g, m, n, !!sh); b.L = []; b.m.renderOrder = 5; this.S.add(b.m); return b; };
    this.fx = { drop: mk(new T.SphereGeometry(1, 7, 5), new T.MeshPhongMaterial({ color: '#7cc8ff', shininess: 120, specular: 0xffffff, transparent: true, opacity: .85 }), 160), star: mk(star, new T.MeshBasicMaterial({ side: T.DoubleSide }), 240), petal: mk(pet, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }), 120), dust: mk(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial(), 130), leaf: mk(blade({ L: 1, W: .34, nu: 6, nv: 4, bend: 1.1, crease: .25, prof: t => t < .15 ? .08 : Math.sin(PI * ((t - .15) / .85) ** .7) ** .8, col: (t, s) => mix('#e2b53c', '#c4752c', t * .8 + (s ? 0 : .2)) }), new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), 24), snow: mk(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85 }), 130), seed: mk(SEED, leafy({ thru: 1 }), 130) };
  }
  puff(kind, p, n, o = {}) { const b = this.fx[kind]; for (let i = 0; i < n; i++) { if (b.L.length >= b.max) b.L.shift(); const sp = o.sp ?? 1, d = o.dir ? o.dir.clone().multiplyScalar(sp).add(v((Math.random() - .5) * (o.spread ?? .6), (Math.random() - .5) * (o.spread ?? .6), (Math.random() - .5) * (o.spread ?? .6))) : v((Math.random() - .5) * 2, Math.random() * 1.2 + .2, (Math.random() - .5) * 2).normalize().multiplyScalar(sp * (.5 + Math.random() * .7)); b.L.push({ p: p.clone().add(v((Math.random() - .5) * (o.r || 0), (Math.random() - .5) * (o.r || 0), (Math.random() - .5) * (o.r || 0))), v: d, g: o.g ?? 2, l: 0, L: (o.life || 1) * (.75 + Math.random() * .5), s: (o.s || .05) * (.7 + Math.random() * .6), c: Array.isArray(o.c) ? o.c[i % o.c.length] : o.c || '#ffffff', a: Math.random() * 7, w: (Math.random() - .5) * 8, floor: o.floor, drag: o.drag || 0, sway: o.sway || 0, end: o.end }); } }
  fxTick(dt) {
    const f = v(), u = v(); for (const [k, b] of Object.entries(this.fx)) { if (!b.L.length && !b.m.count) continue; b.begin(); b.L = b.L.filter(q => { q.l += dt; if (q.l > q.L) return false; q.v.y -= q.g * dt; if (q.drag) q.v.multiplyScalar(Math.exp(-q.drag * dt)); if (q.sway) { q.v.x += Math.sin(this.t * 2 + q.a) * q.sway * dt; } if (q.to) q.v.addScaledVector(X1.copy(q.to).sub(q.p), .16 * dt); q.p.addScaledVector(q.v, dt); if (q.floor != null && q.p.y < q.floor) { q.p.y = q.floor; if (k === 'drop') return false; q.v.set(0, 0, 0); q.w = 0; } q.a += q.w * dt; const e = q.l / q.L, s = q.s * (k === 'star' ? Math.sin(PI * Math.min(1, e * 1.02)) : e > .8 ? (1 - e) * 5 : Math.min(1, e * 12));
      if (k === 'star') { u.set(Math.sin(q.a * .3), Math.cos(q.a * .3), 0); f.set(0, 0, 1); b.put(q.p, f, u, s, q.c); } else if (k === 'drop') { f.copy(q.v).normalize(); b.put(q.p, f, u.set(.1, .3, 1), [s * .7, s * .7, s * 1.35], q.c); } else if (k === 'seed') { u.set(Math.sin(q.a * .2) * .35, 1, .15).normalize(); b.put(q.p, basis(u)[0], u, s, q.c); } else { f.set(Math.sin(q.a), .3, Math.cos(q.a)); u.set(Math.cos(q.a * .7) * .8, 1, Math.sin(q.a * .9) * .8); b.put(q.p, f, u, s, q.c); } return true; }); b.end(); }
  }

  // 물건 하나만 따로 찍어 그림으로 돌려준다
  photo(obj, W, H, o) {
    const R = this.R, par = obj.parent, pos = obj.position.clone(), vis = obj.visible, S = this.ps ||= (() => { const s = new T.Scene(), a = new T.DirectionalLight('#fff3da', 2.2), b = new T.DirectionalLight('#fff6ea', 1.5); a.position.set(-3, 7, -3); b.position.set(2, 4, 8); s.add(a, b, new T.HemisphereLight('#eef6ff', '#dcb68e', 1.75)); return s; })(), c = this.pc ||= new T.PerspectiveCamera(24, 1, .1, 60);
    const at = o.at || v(0, o.y, 0); if (!o.at) obj.position.set(0, 0, 0); S.add(obj); obj.visible = true; c.aspect = W / H; const d = o.r / Math.tan(12 * PI / 180) * Math.max(1, .92 / c.aspect); c.position.set(at.x + d * .06, at.y + d * (o.up ?? .24), at.z + d); c.lookAt(at); c.updateProjectionMatrix(); c.updateMatrixWorld(); const sv = U.sun.value.clone(); U.sun.value.set(-3, 7, -3).normalize().transformDirection(c.matrixWorldInverse);
    const sh = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setPixelRatio(1); R.setSize(W, H, false); R.setClearColor(o.bg || '#d7e6dd', 1); R.info.render.frame++; R.render(S, c); const q = document.createElement('canvas'); q.width = W; q.height = H; q.getContext('2d').drawImage(R.domElement, 0, 0); const url = q.toDataURL('image/jpeg', .9);
    S.remove(obj); obj.visible = vis; if (!o.at) obj.position.copy(pos); if (par) par.add(obj); U.sun.value.copy(sv); R.shadowMap.enabled = sh; R.setPixelRatio(this.PR); R.setSize(this.W, this.H); this.shadow = 2; this.draw(); return url;
  }

  // 여러 물건을 한 번에 찍는다. 목록은 [이름, 물건]
  photos(L, W, H, o) {
    this.photo(new T.Group(), 8, 8, { y: 0, r: 1 }); const R = this.R, S = this.ps, c = this.pc, N = 6, M = Math.ceil(L.length / N), out = {}, sh = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setPixelRatio(1); R.setSize(W * N, H * M, false); R.setClearColor(o.bg, 1); R.setScissorTest(true); c.aspect = W / H; const d = o.r / Math.tan(12 * PI / 180) * Math.max(1, .92 / c.aspect); c.position.set(d * .06, o.y + d * .24, d); c.lookAt(0, o.y, 0); c.updateProjectionMatrix();
    L.forEach(([, g], i) => { const x = i % N * W, y = (M - 1 - Math.floor(i / N)) * H; R.setViewport(x, y, W, H); R.setScissor(x, y, W, H); S.add(g); R.render(S, c); S.remove(g); }); const all = document.createElement('canvas'); all.width = W * N; all.height = H * M; all.getContext('2d').drawImage(R.domElement, 0, 0); R.setScissorTest(false); R.shadowMap.enabled = sh; R.setPixelRatio(this.PR); R.setSize(this.W, this.H); this.shadow = 2; this.draw();
    L.forEach(([k], i) => { const q = document.createElement('canvas'); q.width = W; q.height = H; q.getContext('2d').drawImage(all, i % N * W, Math.floor(i / N) * H, W, H, 0, 0, W, H); out[k] = q.toDataURL('image/jpeg', .9); }); return out;
  }

  // ---- 한 장면
  tick(dt) {
    this.t += dt; U.t.value = still ? 0 : this.t; const V = this.view, G = this.to, k = still ? 1 : 1 - Math.exp(-(this.ease || 5) * dt); for (const q of ['x', 'y', 'h', 'up', 'z', 'side']) V[q] = (V[q] || 0) + ((G[q] || 0) - (V[q] || 0)) * k;
    const d = V.h / 2 / Math.tan(14 * PI / 180), sh = this.shake > 0 ? Math.sin(this.t * 60) * this.shake * .05 : 0; this.shake = Math.max(0, this.shake - dt * 2); this.cam.position.set(V.x + (V.side || 0) * d + sh, V.y + Math.sin(V.up) * d, V.z + Math.cos(V.up) * d); this.cam.lookAt(V.x + sh, V.y, V.z); this.cam.near = Math.max(.5, Math.min(d - 9, d * .4)); this.cam.far = d + (this.B && this.B.sc.dark ? 130 : 26); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); this.light();
    for (const p of Object.values(this.pots)) {
      p.wv += -p.wob * 120 * dt; p.wv *= Math.exp(-5 * dt); p.wob += p.wv * dt; p.tilt.rotation.z = p.wob * .09 + Math.sin(p.leanA || 0) * p.lean; p.tilt.rotation.x = Math.cos(p.leanA || 0) * p.lean; p.body.rotation.y += (p.yaw - p.body.rotation.y) * Math.min(1, dt * 16);
      p.wet += (p.wetTo - p.wet) * Math.min(1, dt * 3); p.soil.material.color.set('#8a5f42').lerp(col('#3d2417'), p.wet);
      if (p.mv) { p.mv.t = Math.min(1, p.mv.t + dt * 2.2); const e = sm(0, 1, p.mv.t); p.g.position.lerpVectors(p.mv.a, p.mv.b, e); p.g.position.z = Math.sin(e * PI) * 1.2; p.g.position.y += Math.sin(e * PI) * .3; this.shadow = 2; if (p.mv.t >= 1) p.mv = null; }
      if (p.hop > 0) { p.hop = Math.max(0, p.hop - dt * 2.4); const e = 1 - p.hop; p.body.position.y = 4 * e * (1 - e) * .16; p.body.scale.y = 1 - Math.sin(e * PI * 2) * .07; if (!p.hop) { p.body.position.y = 0; p.body.scale.y = 1; } }
      p.plant.tick(dt, this.t);
    }
    if (this.sp.g.visible) { const a = this.sp.g.position, e = 1 - Math.exp(-4.5 * dt); a.lerp(this.spTo, e); const z = this.sp.g.scale; if (this.spS) { const q = z.x + (this.spS - z.x) * e; if (Math.abs(z.x - z.y) < .01) z.setScalar(q); } this.sp.tick(dt, this.t); }
    for (const o of Object.values(this.props)) if (o.tick) o.tick(dt, this.t);
    if (this.cold > .3 && !still && Math.random() < dt * 26 * this.cold) this.puff('snow', v(-6 + Math.random() * 9, 7 + Math.random(), -4 - Math.random() * 4), 1, { dir: v(1, -.55, 0), sp: 2.6, g: 0, life: 4.5, s: .05, spread: .8 });
    this.fxTick(dt);
  }
  draw() { if (this.shadow > 0) { this.shadow--; this.R.shadowMap.needsUpdate = true; } if (this.B) this.R.setClearColor(this.B.sc.dark || this.B.sc.base || '#8fcaa8', 1); this.R.render(this.S, this.cam); }
}
