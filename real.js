// 뻥튀기 화원: 진짜처럼 보이게 하는 연장통. 직접 그린 무늬, 땅, 물, 잎 뭉치, 나무 뼈대, 바위
import { T, v, U, col, mix, hash, lerp, cl, sm, geo } from './gfx.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;

// ---- 무늬: 그림이 올 때까지는 비어 있고, 끝내 못 받으면 한 가지 색으로 채운다
const PEND = [];
export function tex(name, o = {}) {
  const t = new T.Texture(), url = new URL(name, import.meta.url).href; if (!o.data) t.colorSpace = T.SRGBColorSpace; if (o.rep !== false) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = o.aniso ?? 4;
  PEND.push(new Promise(r => { const im = new Image(); let n = 0; im.onload = () => { t.image = im; t.needsUpdate = true; r(); }; im.onerror = () => { if (n++ < 3) setTimeout(() => { im.src = url + '?' + n; }, 600 * n); else { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.fillStyle = o.fill || '#808080'; x.fillRect(0, 0, 2, 2); t.image = c; t.needsUpdate = true; r(); } }; im.src = url; }));
  return t;
}
export const ready = () => Promise.all(PEND);
export const TX = {
  grass: tex('t_grass.webp', { fill: '#5d8a3a', aniso: 8 }), soil: tex('t_soil.webp', { fill: '#6b4a34' }), sand: tex('t_sand.webp', { fill: '#b8a680' }), rock: tex('t_rock.webp', { fill: '#8a8880' }),
  water: tex('t_water.webp', { data: 1, fill: '#808080' }), leaf: tex('t_leaf.webp', { rep: false, fill: 'rgba(0,0,0,0)' }),
  beach: tex('t_beach.webp', { fill: '#e2d2b2' }), palm: tex('t_bark_palm.webp', { fill: '#8a7a64' }),
  rough: tex('t_bark_rough.webp', { fill: '#5e5044' }), red: tex('t_bark_red.webp', { fill: '#8a4a30' }), birch: tex('t_bark_birch.webp', { fill: '#e4e0d4' }), smooth: tex('t_bark_smooth.webp', { fill: '#8a7a70' }), pine: tex('t_bark_pine.webp', { fill: '#9a6a48' }),
};

// 바람에 흔들리는 몸(나무 뼈대, 바위가 아닌 것들)이 함께 쓰는 꼭짓점 셰이더 조각. 뿌리에서 높을수록 많이 흔들린다
const SWAY = `float gp=modelMatrix[3].x*1.7+modelMatrix[3].y*2.3;
  mvPosition.x+=(sin(uT*1.25+gp)*.018+sin(uT*2.1+gp*2.)*.008)*hh*uWind;
  mvPosition.z+=cos(uT*.9+gp)*.01*hh*uWind;`;

// ---- 잎 뭉치 카드. t_leaf.webp 한 장에 잔가지 그림이 8x4 칸으로 들어 있다
export const LC = 8, LR = 4, FOLS = [];
// 칸 번호. 가지(아래 가운데가 뿌리)와 뭉치(한가운데가 중심)
export const CELL = { oak: 0, oakS: 1, gin: 2, ginS: 3, asp: 4, aspS: 5, bao: 6, seq: 7, leaf: 8, leafS: 9, spruce: 10, grass: 11, seed: 12, fern: 13, clover: 14, reed: 15, man: 16, palm: 17, pine: 19, per: 20, fir: 21, hib: 22, pale: 23, mag: 24, met: 25, bri: 26, lep: 27, daisy: 28, butter: 29, azalea: 30, bush: 31 };
const MIDDLE = new Set([1, 3, 5, 9, 14, 23, 27, 30, 31]);
const cardG = (() => { // 살짝 볼록하게 휜 판. 뿌리는 원점, +z 로 뻗고 윗면은 +y
  const nx = 2, nz = 3, P = [], N = [], V = [], I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = i / nx - .5, z = j / nz, y = .09 - .36 * ((z - .5) ** 2 + x * x * .8); P.push(x, y, z); N.push(x * .58, 1, (z - .5) * .72); V.push(i / nx, z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setIndex(I); g.normalizeNormals(); return g;
})();
const CUV = `vMapUv=aCell.z>1.5?vec2((aCell.x+uv.y*aCell.z)/${LC}.,1.-(aCell.y+uv.x)/${LR}.):vec2((aCell.x+uv.x)/${LC}.,1.-(aCell.y+1.-uv.y)/${LR}.);`;   // 두 칸짜리(야자 잎)는 옆으로 누워 있다
export function foliage(o = {}) {
  const m = new T.MeshLambertMaterial({ map: TX.leaf, side: T.DoubleSide, alphaTest: o.cut ?? .4 }); m.alphaToCoverage = true; const tr = (o.thru ?? .5).toFixed(3), fl = (o.flutter ?? 1).toFixed(3);
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.t; s.uniforms.uWind = U.wind; s.uniforms.uSun = U.sun; s.uniforms.uSunC = U.sunC; s.uniforms.uThru = U.thru;
    s.vertexShader = 'attribute vec3 aCell;attribute vec4 aN;uniform float uT,uWind;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n' + CUV)
      .replace('#include <defaultnormal_vertex>', `vec3 transformedNormal=objectNormal;
      #ifdef USE_INSTANCING
        transformedNormal=normalize(mat3(instanceMatrix)*transformedNormal);
      #endif
      transformedNormal=normalize(normalMatrix*normalize(aN.xyz*1.7+transformedNormal));`)
      .replace('#include <project_vertex>', `vec4 mvPosition=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        mvPosition=instanceMatrix*mvPosition;
        float ph=instanceMatrix[3].x*5.+instanceMatrix[3].y*3.7+instanceMatrix[3].z*4.3,sz=length(instanceMatrix[2].xyz);
        mvPosition.xyz+=normalize(instanceMatrix[1].xyz+vec3(1e-5))*(sin(uT*2.2+ph)+.5*sin(uT*3.7+ph*1.7))*.035*${fl}*uWind*uv.y*sz;
        mvPosition.xyz+=normalize(instanceMatrix[0].xyz+vec3(1e-5))*sin(uT*1.6+ph*1.3)*.02*${fl}*uWind*uv.y*sz;
      #endif
      float hh=aN.w;${SWAY}
      mvPosition=modelViewMatrix*mvPosition;
      gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = 'uniform vec3 uSun,uSunC;uniform float uThru;\n' + s.fragmentShader
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directDiffuse+=diffuseColor.rgb*uSunC*max(0.,dot(-normal,uSun))*${tr}*uThru;`);
  };
  m.customProgramCacheKey = () => 'foli' + tr + fl + (o.cut ?? .4);
  FOLS.push(m); return m;
}
// 그림으로 찍어 낼 때는 가장자리를 또렷하게 자른다(투명한 바탕에 번지지 않게)
export const crisp = on => { for (const m of FOLS) { m.alphaToCoverage = !on; m.alphaTest = on ? .5 : .4; m.needsUpdate = true; } };
export const FOLI = foliage(), FOLD = (() => { const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: TX.leaf, alphaTest: .45, side: T.DoubleSide }); d.onBeforeCompile = s => { s.vertexShader = 'attribute vec3 aCell;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n' + CUV); }; d.customProgramCacheKey = () => 'fold'; return d; })();
const X = v(), Y = v(), Z = v(), M = new T.Matrix4(), WHITE = new T.Color(1, 1, 1), Q = v();
export class Cards {
  constructor(max, o = {}) {
    const g = cardG.clone();   // 틀을 함께 쓰지 않는다: 장면이 끝나 하나를 치울 때 다른 나무의 잎까지 지워지지 않게
    this.aC = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.aN = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute('aCell', this.aC); g.setAttribute('aN', this.aN);
    this.m = new T.InstancedMesh(g, o.mat || FOLI, max); this.m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); this.m.castShadow = o.cast !== false; this.m.receiveShadow = o.rec !== false; this.m.customDepthMaterial = FOLD; this.m.frustumCulled = false; this.m.count = 0; this.max = max; this.i = 0;
  }
  begin() { this.i = 0; return this; }
  // p 자리, f 뻗는 쪽, u 판이 보는 쪽, s 크기, c 색, cell 칸, n 빛을 받는 쪽(뭉치 바깥), sw 바람에 흔들리는 정도. cell 이 [칸, 칸 수] 면 옆으로 여러 칸을 쓴다
  put(p, f, u, s = 1, c = WHITE, cell = 0, n = u, sw = 0) {
    if (this.i >= this.max) return -1; const wide = cell.length ? cell[1] : 1; if (cell.length) cell = cell[0]; const i = this.i, sx = s.length ? s[0] : s / wide, sz = s.length ? s[1] : s; if (sz < .001) return -1;
    Z.copy(f).normalize(); X.crossVectors(u, Z); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X); Q.copy(p); if (MIDDLE.has(cell)) Q.addScaledVector(Z, -sz * .5);
    M.set(X.x * sx, Y.x * sz, Z.x * sz, Q.x, X.y * sx, Y.y * sz, Z.y * sz, Q.y, X.z * sx, Y.z * sz, Z.z * sz, Q.z, 0, 0, 0, 1);
    this.m.setMatrixAt(i, M); this.m.setColorAt(i, col(c)); const C = this.aC.array, N = this.aN.array, k = Math.hypot(n.x, n.y, n.z) || 1; C[i * 3] = cell % LC; C[i * 3 + 1] = Math.floor(cell / LC); C[i * 3 + 2] = wide; N[i * 4] = n.x / k; N[i * 4 + 1] = n.y / k; N[i * 4 + 2] = n.z / k; N[i * 4 + 3] = sw; return this.i++;
  }
  end() { this.m.count = this.i; this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = this.aC.needsUpdate = this.aN.needsUpdate = true; }
}

// ---- 나무 뼈대: 휘고 가늘어지는 관 여러 개를 한 덩어리로. 껍질 무늬가 감긴다
export function bark(map, o = {}) {
  const m = new T.MeshLambertMaterial({ map, vertexColors: true });
  m.onBeforeCompile = s => { s.uniforms.uT = U.t; s.uniforms.uWind = U.wind; s.vertexShader = 'uniform float uT,uWind;\n' + s.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        mvPosition=instanceMatrix*mvPosition;
      #endif
      float hh=max(mvPosition.y,0.);hh*=hh*${o.still ? '0.' : '1.'};${SWAY}
      mvPosition=modelViewMatrix*mvPosition;
      gl_Position=projectionMatrix*mvPosition;`); };
  m.customProgramCacheKey = () => 'bark' + (o.still ? 0 : 1); return m;
}
export const BARK = { rough: bark(TX.rough), red: bark(TX.red), birch: bark(TX.birch), smooth: bark(TX.smooth), pine: bark(TX.pine), palm: bark(TX.palm) }, FIXED = { rough: bark(TX.rough, { still: 1 }), pine: bark(TX.pine, { still: 1 }), birch: bark(TX.birch, { still: 1 }) };   // FIXED: 숲처럼 여러 그루를 한 덩어리로 지을 때(흔들리지 않는다)
const A = v(), B = v(), C0 = v(), Pp = v(), Tn = v(), Rf = v(), Bn = v(), K1 = new T.Color(), K2 = new T.Color();
export class Wood {
  constructor(max, mat, o = {}) {
    const seg = this.seg = o.seg || 6, rad = this.rad = o.rad || 7, per = this.per = (seg + 1) * (rad + 1), n = max * per, I = [];
    for (let t = 0; t < max; t++) for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = t * per + i * (rad + 1) + j, b = a + 1, c = a + rad + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = this.g = new T.BufferGeometry(); for (const [k, d] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * d), d)); g.setIndex(I);
    this.m = new T.Mesh(g, mat); this.m.castShadow = true; this.m.receiveShadow = true; this.m.frustumCulled = false; this.max = max; this.n = 0; this.tile = o.tile || .5;
  }
  begin() { this.n = 0; return this; }
  // a 에서 b 까지. r0, r1 굵기. o.bend 가운데가 휘는 쪽과 크기(벡터), o.flare 밑동이 벌어지는 정도, o.c0/c1 색, o.pow 가늘어지는 모양
  tube(a, b, r0, r1, o = {}) {
    if (this.n >= this.max) return; const { seg, rad, per } = this, P = this.g.attributes.position.array, Nn = this.g.attributes.normal.array, Cc = this.g.attributes.color.array, Uu = this.g.attributes.uv.array, o0 = this.n * per;
    A.copy(a); B.copy(b); C0.copy(a).add(b).multiplyScalar(.5); if (o.bend) C0.add(o.bend); K1.set(o.c0 || '#ffffff'); K2.set(o.c1 || o.c0 || '#ffffff');
    const L = A.distanceTo(B), rm = (r0 + r1) / 2, nu = Math.max(1, Math.round(2 * PI * rm / this.tile)), pw = o.pow || 1, fl = o.flare || 0; let len = 0;
    Rf.set(.31, .12, .94);
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, u = 1 - t; Pp.set(u * u * A.x + 2 * u * t * C0.x + t * t * B.x, u * u * A.y + 2 * u * t * C0.y + t * t * B.y, u * u * A.z + 2 * u * t * C0.z + t * t * B.z);
      Tn.set(2 * u * (C0.x - A.x) + 2 * t * (B.x - C0.x), 2 * u * (C0.y - A.y) + 2 * t * (B.y - C0.y), 2 * u * (C0.z - A.z) + 2 * t * (B.z - C0.z)).normalize();
      Rf.addScaledVector(Tn, -Rf.dot(Tn)); if (Rf.lengthSq() < 1e-6) Rf.set(Tn.y, -Tn.x, .1).addScaledVector(Tn, -Tn.dot(Rf)); Rf.normalize(); Bn.crossVectors(Tn, Rf);
      const R = lerp(r0, r1, t ** pw) * (1 + fl * Math.exp(-t * seg * .9)); if (i) len += L / seg;
      for (let j = 0; j <= rad; j++) {
        const w = j / rad * PI * 2, c = cos(w), s = sin(w), k = o0 + i * (rad + 1) + j, nx = Rf.x * c + Bn.x * s, ny = Rf.y * c + Bn.y * s, nz = Rf.z * c + Bn.z * s, rr = R * (1 + (fl && i === 0 ? .22 * sin(w * 3 + 1) : 0));
        P[k * 3] = Pp.x + nx * rr; P[k * 3 + 1] = Pp.y + ny * rr; P[k * 3 + 2] = Pp.z + nz * rr; Nn[k * 3] = nx; Nn[k * 3 + 1] = ny; Nn[k * 3 + 2] = nz;
        const q = 1 - (o.ao || 0) * (1 - t); Cc[k * 3] = lerp(K1.r, K2.r, t) * q; Cc[k * 3 + 1] = lerp(K1.g, K2.g, t) * q; Cc[k * 3 + 2] = lerp(K1.b, K2.b, t) * q; Uu[k * 2] = j / rad * nu; Uu[k * 2 + 1] = (o.v0 || 0) + len / this.tile;
      }
    }
    this.n++;
  }
  end() { const g = this.g; g.setDrawRange(0, this.n * this.seg * this.rad * 6); for (const k of ['position', 'normal', 'color', 'uv']) g.attributes[k].needsUpdate = true; }
}

// ---- 땅: 풀, 흙, 자갈이 섞인다. 꼭짓점마다 aMix(흙, 자갈, 가꾼 풀밭)로 섞는 정도를 준다
export function ground(o = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: o.side ?? T.FrontSide }), u = { tG: { value: TX.grass }, tS: { value: TX.soil }, tP: { value: o.P || TX.sand }, uLush: { value: new T.Color(...(o.lush || [.98, 1.24, .7])) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec3 aMix;varying vec3 vMix;varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wq=instanceMatrix*wq;
      #endif
      vMix=aMix;vWp=(modelMatrix*wq).xyz;`);
    s.fragmentShader = 'uniform sampler2D tG,tS,tP;uniform vec3 uLush;varying vec3 vMix;varying vec3 vWp;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec2 gp=vWp.xz;
      vec3 g1=texture2D(tG,gp*.47).rgb,g2=texture2D(tG,gp*.113+vec2(.37,.11)).rgb,gr=g1*.7+g2*.3;
      gr=mix(gr,(g1*.85+g2*.15)*uLush,vMix.z);
      float nz=g2.g*2.4+g1.g*1.2;
      float ws=clamp((vMix.x-.5)*3.2+(nz-.62)*1.5+.5,0.,1.),wp=clamp((vMix.y-.5)*3.+(nz-.62)*1.1+.5,0.,1.);
      vec3 so=texture2D(tS,gp*.83).rgb,pe=texture2D(tP,gp*.62).rgb;
      diffuseColor.rgb*=mix(mix(gr,so,ws),pe,wp);`);
  };
  m.customProgramCacheKey = () => 'ground'; m.u = u; return m;
}

// ---- 바위: 울퉁불퉁한 덩어리. 무늬는 세 방향에서 입혀 늘어나지 않는다
const vn = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, s = t => t * t * (3 - 2 * t), a = (p, q, r) => hash(p * 1.3 + r * 7.1, q * 1.7 + r * 3.3); const u = s(f), w = s(g), e = s(h); return lerp(lerp(lerp(a(i, j, k), a(i + 1, j, k), u), lerp(a(i, j + 1, k), a(i + 1, j + 1, k), u), w), lerp(lerp(a(i, j, k + 1), a(i + 1, j, k + 1), u), lerp(a(i, j + 1, k + 1), a(i + 1, j + 1, k + 1), u), w), e); };
export const noise3 = (x, y, z) => vn(x, y, z) * .6 + vn(x * 2.1 + 5, y * 2.1 + 3, z * 2.1 + 1) * .28 + vn(x * 4.3 + 1, y * 4.3 + 7, z * 4.3 + 4) * .12;
// 같은 자리에 겹친 꼭짓점끼리 면의 방향을 모아 둥글게 보이게 한다
export function smooth(g) { const p = g.attributes.position, n = g.attributes.normal, M = new Map(), key = i => Math.round(p.getX(i) * 4e3) + ',' + Math.round(p.getY(i) * 4e3) + ',' + Math.round(p.getZ(i) * 4e3); for (let i = 0; i < p.count; i++) { const k = key(i), a = M.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); M.set(k, a); } for (let i = 0; i < p.count; i++) { const a = M.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } return g; }
export function rockG(seed = 1, o = {}) {
  const g = new T.IcosahedronGeometry(1, o.sub ?? 3), p = g.attributes.position, C = new Float32Array(p.count * 3), k = o.rough ?? .34, a = col(o.a || '#85847f'), b = col(o.b || '#c4c2bb'), ms = col(o.moss || '#75914e'), flat = o.flat ?? 0, memo = new Map();   // 면마다 꼭짓점이 겹쳐 있으니 같은 자리는 한 번만 셈한다
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const key = Math.round(x * 4e3) + ',' + Math.round(y * 4e3) + ',' + Math.round(z * 4e3); let r = memo.get(key);
    if (!r) { const n = noise3(x * 1.3 + seed * 3.1, y * 1.3 + seed, z * 1.3 - seed * 2.3), f = 1 + (n - .5) * 2 * k, cr = Math.abs(noise3(x * 2.4 - seed, y * 2.4 + 9, z * 2.4) - .5), q = f * (1 - (o.crack ?? .12) * sm(.05, 0, cr)) * (1 + (o.ledge || 0) * sin(y * 7 + n * 5));
      x *= q; y *= q; z *= q; if (flat && y > flat) y = flat + (y - flat) * .12; if (y < -.55) y = -.55 + (y + .55) * .2;
      const t = cl(.2 + n * .9 + y * .25), m = (o.mossy ?? .5) * sm(.35, .8, y / (flat || 1) + (noise3(x * 3 + 4, z * 3, seed) - .5) * .9) * (o.moss === 0 ? 0 : 1), c = mix(mix(a, b, t), ms, m * .85).multiplyScalar(1 - .3 * sm(.04, 0, cr)); r = [x * (o.sx || 1), y * (o.sy || 1), z * (o.sz || 1), c.r, c.g, c.b]; memo.set(key, r); }
    p.setXYZ(i, r[0], r[1], r[2]); C[i * 3] = r[3]; C[i * 3 + 1] = r[4]; C[i * 3 + 2] = r[5];
  }
  g.setAttribute('color', new T.BufferAttribute(C, 3)); g.computeVertexNormals(); if (!o.facet) smooth(g); return g;   // facet: 면이 각진 바위
}
export function stone(o = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true }), u = { tR: { value: TX.rock } }, sc = (o.scale ?? 1.7).toFixed(3);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'varying vec3 vWp;varying vec3 vWn;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;
      #ifdef USE_INSTANCING
        wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
      #endif
      vWp=(modelMatrix*wq).xyz;vWn=normalize(mat3(modelMatrix)*wn);`);
    s.fragmentShader = 'uniform sampler2D tR;varying vec3 vWp;varying vec3 vWn;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec3 bw=pow(abs(vWn),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 q=vWp*${sc};
      vec3 rk=texture2D(tR,q.zy).rgb*bw.x+texture2D(tR,q.xz).rgb*bw.y+texture2D(tR,q.xy).rgb*bw.z;
      diffuseColor.rgb*=rk*5.2;`);
  };
  m.customProgramCacheKey = () => 'stone' + sc; return m;
}
export const STONE = stone();

// ---- 흐르는 물. 띠의 uv: x 는 가운데 0 에서 물가 ±1, y 는 흐르는 쪽으로 잰 거리
export function water(o = {}) {
  const u = { tW: { value: TX.water }, t: U.t, tint: { value: o.tint || new T.Color(1, 1, 1) }, shallow: { value: col(o.shallow || '#9ccfc0') }, deep: { value: col(o.deep || '#3f8ea2') }, sky: { value: col(o.sky || '#e4f3ff') }, sunC: U.sunC, flow: { value: o.flow ?? 1 }, still: { value: o.still ? 0 : 1 } };
  const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'attribute float aFoam;varying vec2 vU;varying float vF;void main(){vU=uv;vF=aFoam;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tW;uniform float t,flow,still;uniform vec3 tint,shallow,deep,sky,sunC;varying vec2 vU;varying float vF;
      void main(){float bank=abs(vU.x),tt=t*flow*still;vec2 q=vec2(vU.x*.42,vU.y*.5);
        vec3 a=texture2D(tW,q+vec2(0.,-tt*.19)).rgb,b=texture2D(tW,q*1.83+vec2(.31,-tt*.31)).rgb;
        vec2 n=a.rg+b.rg-1.;float dp=smoothstep(1.02,.28,bank);
        vec3 c=mix(shallow,deep,dp);
        float sk=clamp(.4+n.y*1.1+n.x*.45,0.,1.);c=mix(c,sky,sk*sk*.42);
        float gl=smoothstep(.86,1.2,a.b*b.b*2.6+sk*.25);c+=gl*sunC*.3;
        float web=a.b*.6+b.b*.6,ed=smoothstep(.74,1.02,bank+(web-.5)*.3);
        float fo=clamp(ed*.85+vF*smoothstep(.75-vF*.6,1.05-vF*.5,web+vF*.35),0.,1.);
        c=mix(c,vec3(.93,.97,1.),fo*.86);
        gl_FragColor=vec4(c*tint,min(1.,mix(.5,.94,dp)+fo*.4+gl*.25));
        #include <colorspace_fragment>
      }` });
  m.u = u; return m;
}
// 길을 따라 띠를 만든다. pts: [{p, w(반폭), f(거품)}]
export function ribbon(pts, nx = 4) {
  const P = [], V = [], F = [], I = []; let len = 0;
  pts.forEach((q, i) => { if (i) len += q.p.distanceTo(pts[i - 1].p); const d = (pts[Math.min(pts.length - 1, i + 1)].p.clone().sub(pts[Math.max(0, i - 1)].p)).normalize(), s = q.side || v(d.z, 0, -d.x).normalize(); for (let j = 0; j <= nx; j++) { const e = j / nx * 2 - 1; P.push(q.p.x + s.x * e * q.w, q.p.y + s.y * e * q.w + (q.lift ? q.lift(e) : 0), q.p.z + s.z * e * q.w); V.push(e, len); F.push(q.f || 0); } if (i) for (let j = 0; j < nx; j++) { const a = (i - 1) * (nx + 1) + j, b = a + nx + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setAttribute('aFoam', new T.Float32BufferAttribute(F, 1)); g.setIndex(I); return g;
}
