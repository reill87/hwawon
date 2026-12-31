// 뻥튀기 화원: 3D 연장통. 재질, 잎과 꽃잎 틀, 줄기 틀, 많은 조각을 한 번에 그리는 묶음
import * as T from './three.lib.js';

export const V3 = T.Vector3;
export const v = (x = 0, y = 0, z = 0) => new V3(x, y, z);
export const lerp = (a, b, t) => a + (b - a) * t;
export const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const back = t => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };   // 살짝 넘쳤다 돌아오는 움직임
export const GOLD = Math.PI * (3 - Math.sqrt(5));
export const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const col = c => c.isColor ? c : new T.Color(c);
export const mix = (a, b, t) => col(a).clone().lerp(col(b), cl(t));

// 모든 재질이 함께 보는 값: 시간, 바람, 해가 있는 쪽(카메라 기준), 햇빛 색
export const U = { t: { value: 0 }, wind: { value: 1 }, sun: { value: new V3(0, 1, 0) }, sunC: { value: new T.Color(1, .95, .85) }, thru: { value: 1 }, self: { value: 0 } };

// 식물 재질: 바람에 흔들리고, 뒤에서 온 햇빛이 잎을 뚫고 비친다.
// vein: 잎맥이 보이는 정도(blade 로 만든 잎에만), calm: 색을 차분하게 가라앉히는 정도, sheen: 햇빛에 반들거리는 정도
export function leafy(o = {}) {
  const m = new T.MeshLambertMaterial({ color: o.color || 0xffffff, side: T.DoubleSide, vertexColors: true });
  const tr = (o.thru ?? .55).toFixed(3), flut = (o.flutter ?? 0).toFixed(4), self = o.self ? 'reflectedLight.directDiffuse+=diffuseColor.rgb*uSelf*3.14159;' : '', ve = (o.vein ?? 0).toFixed(3), calm = (o.calm ?? 0).toFixed(3), sheen = (o.sheen ?? 0).toFixed(3), tone = (o.tone ?? 0).toFixed(3);   // tone: 허옇게 뜬 밝은 잎을 눌러 짙게   // self: 밤에 스스로 빛나는 몸(정령)
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.t; s.uniforms.uWind = U.wind; s.uniforms.uSun = U.sun; s.uniforms.uSunC = U.sunC; s.uniforms.uThru = U.thru; s.uniforms.uSelf = U.self;
    s.vertexShader = 'uniform float uT,uWind;attribute vec2 aLeaf;varying vec2 vLeaf;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition=vec4(transformed,1.);vLeaf=aLeaf;
      #ifdef USE_INSTANCING
        mvPosition=instanceMatrix*mvPosition;
        float fl=sin(uT*2.3+instanceMatrix[3].x*9.+instanceMatrix[3].y*7.)*${flut}*uWind;
        mvPosition.xyz+=normalize(instanceMatrix[1].xyz+vec3(1e-5))*fl*transformed.z;
      #endif
      float hh=max(mvPosition.y,0.),ph=modelMatrix[3].x*1.7+modelMatrix[3].y*2.3;
      mvPosition.x+=(sin(uT*1.25+ph)*.018+sin(uT*2.1+ph*2.)*.008)*hh*hh*uWind;
      mvPosition.z+=cos(uT*.9+ph)*.01*hh*hh*uWind;
      mvPosition=modelViewMatrix*mvPosition;
      gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = 'uniform vec3 uSun,uSunC;uniform float uThru,uSelf;varying vec2 vLeaf;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float lk=step(.5,vLeaf.x)*${ve};
      if(lk>0.){float lt=vLeaf.x-1.,ls=abs(vLeaf.y),mid=smoothstep(.1,.0,ls)*smoothstep(.0,.1,lt),lq=abs(fract((lt-ls*.34)*7.)-.5),lv=smoothstep(.1,.0,lq)*(1.-ls*.5)*smoothstep(.12,.3,lt);
        diffuseColor.rgb*=1.-lk*(.13*lv*(1.-mid)+.16*ls*ls);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.22+.03,mid*lk*.75);}
      float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum)*vec3(.94,1.,.9),${calm})*mix(1.,1.-${tone},smoothstep(.1,.5,lum));`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directDiffuse+=diffuseColor.rgb*uSunC*max(0.,dot(-normal,uSun))*${tr}*uThru;${self}
      reflectedLight.directDiffuse+=uSunC*pow(max(0.,dot(normal,normalize(uSun+normalize(vViewPosition)))),26.)*${sheen};`);
  };
  m.customProgramCacheKey = () => 'leafy' + tr + flut + (self ? 's' : '') + ve + calm + sheen + tone;
  return m;
}
export const clay = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o });
export const glaze = (c, o = {}) => new T.MeshPhongMaterial({ color: c, shininess: 70, specular: 0x555555, ...o });

// 색을 꼭짓점마다 칠한 덩어리 만들기
export function geo(P, I, C, N) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (C) g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.setIndex(I); if (N) g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); else g.computeVertexNormals(); return g;
}
export function paint(g, f) { // 이미 있는 틀에 색 입히기. f(x,y,z) → 색
  const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = col(f(p.getX(i), p.getY(i), p.getZ(i))); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
}
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler();
export const at = (g, x = 0, y = 0, z = 0, a = 0, b = 0, c = 0, s = 1) => g.clone().applyMatrix4(_m.compose(v(x, y, z), _q.setFromEuler(_e.set(a, b, c)), Array.isArray(s) ? v(...s) : v(s, s, s)));
export function join(L) { // 여러 틀을 하나로
  const P = [], N = [], C = [], I = []; const has = L.every(g => g.attributes.color);
  for (const g of L) { const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); if (has) C.push(...g.attributes.color.array); if (g.index) for (const i of g.index.array) I.push(i + o); else for (let i = 0; i < g.attributes.position.count; i++) I.push(i + o); }
  return geo(P, I, has ? C : null, N);
}

// 잎과 꽃잎의 틀. 뿌리는 원점, +z 로 뻗고 윗면은 +y
// L 길이, W 반폭, prof(t) 폭의 모양, bend 아래로 휘는 정도, cup 가장자리가 들리는 정도, col(t,s) 색
export function blade(o) {
  const nu = o.nu || 8, nv = o.nv || 4, L = o.L || 1, W = o.W || .3, P = [], C = [], I = []; let y = 0, z = 0;
  for (let i = 0; i <= nu; i++) {
    const t = i / nu, a = (typeof o.bend === 'function' ? o.bend(t) : (o.bend || 0) * t); if (i) { z += Math.cos(a) * L / nu; y -= Math.sin(a) * L / nu; }
    const w = Math.max(0, o.prof(t)) * W;
    for (let j = 0; j <= nv; j++) {
      const s = j / nv * 2 - 1, up = (o.cup || 0) * s * s * w + (o.crease || 0) * Math.abs(s) * w + (o.wave ? Math.sin(t * o.wave[0] + (s > 0 ? 0 : 1.3)) * o.wave[1] * Math.abs(s) ** 2 : 0);
      P.push(s * w, y + Math.cos(a) * up, z + Math.sin(a) * up); const c = col(o.col(t, s)); C.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = geo(P, I, C), F = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) F.push(1 + i / nu, j / nv * 2 - 1); g.setAttribute('aLeaf', new T.Float32BufferAttribute(F, 2)); return g;   // aLeaf: 잎맥을 그릴 자리(길이 쪽 1~2, 폭 쪽 -1~1)
}

// 같은 틀을 여러 번 놓는 묶음
const X = v(), Y = v(), Z = v(), M = new T.Matrix4(), WHITE = new T.Color(1, 1, 1);
export class Batch {
  constructor(g, m, max, cast = true) { this.m = new T.InstancedMesh(g, m, max); this.m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); this.m.castShadow = cast; this.m.frustumCulled = false; this.m.count = 0; this.max = max; this.i = 0; }
  begin() { this.i = 0; return this; }
  // p 자리, f 뻗는 쪽, u 윗면이 보는 쪽, s 크기(숫자나 [폭, 두께, 길이])
  put(p, f, u, s = 1, c = WHITE) {
    if (this.i >= this.max) return -1; const sx = s.length ? s[0] : s, sy = s.length ? s[1] : s, sz = s.length ? s[2] : s; if (sz < .001 && sx < .001) return -1;
    Z.copy(f).normalize(); X.crossVectors(u, Z); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X);
    M.set(X.x * sx, Y.x * sy, Z.x * sz, p.x, X.y * sx, Y.y * sy, Z.y * sz, p.y, X.z * sx, Y.z * sy, Z.z * sz, p.z, 0, 0, 0, 1);
    this.m.setMatrixAt(this.i, M); c = col(c); this.m.setColorAt(this.i, c); return this.i++;
  }
  end() { this.m.count = this.i; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
}

// 줄기: 길을 따라 굵기가 변하는 관. 마디 수가 그대로라 자라는 동안 다시 만들지 않는다
export class Stem {
  constructor(seg, rad, mat, ca, cb) {
    this.seg = seg; this.rad = rad; const n = (seg + 1) * rad, I = [], C = new Float32Array(n * 3);
    for (let i = 0; i <= seg; i++) for (let j = 0; j < rad; j++) { const c = mix(ca, cb || ca, i / seg), k = (i * rad + j) * 3; C[k] = c.r; C[k + 1] = c.g; C[k + 2] = c.b; }
    for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * rad + j, b = i * rad + (j + 1) % rad, c = a + rad, d = b + rad; I.push(a, b, c, b, d, c); }
    const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(I);
    this.m = new T.Mesh(g, mat); this.m.castShadow = true; this.m.frustumCulled = false; this.P = Array.from({ length: seg + 1 }, () => v());
  }
  // f(t) 가 길, r(t) 가 굵기
  set(f, r) {
    const { seg, rad, P } = this, p = this.g.attributes.position.array, n = this.g.attributes.normal.array, t = v(), a = v(), b = v();
    for (let i = 0; i <= seg; i++) P[i].copy(f(i / seg));
    a.set(1, 0, 0);
    for (let i = 0; i <= seg; i++) {
      t.subVectors(P[Math.min(seg, i + 1)], P[Math.max(0, i - 1)]).normalize(); a.addScaledVector(t, -a.dot(t)); if (a.lengthSq() < 1e-6) a.set(0, 0, 1).addScaledVector(t, -t.z); a.normalize(); b.crossVectors(t, a);
      const R = typeof r === 'function' ? r(i / seg) : r;
      for (let j = 0; j < rad; j++) { const w = j / rad * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), k = (i * rad + j) * 3, nx = a.x * c + b.x * s, ny = a.y * c + b.y * s, nz = a.z * c + b.z * s; n[k] = nx; n[k + 1] = ny; n[k + 2] = nz; p[k] = P[i].x + nx * R; p[k + 1] = P[i].y + ny * R; p[k + 2] = P[i].z + nz * R; }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; return this;
  }
}

// 방향 n 에 수직인 두 축
export function basis(n) { const a = Math.abs(n.y) > .95 ? v(1, 0, 0) : v(0, 1, 0), x = v().crossVectors(a, n).normalize(), y = v().crossVectors(n, x); return [x, y]; }
export const dir = (yaw, up) => v(Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up));   // yaw 0 이 앞(+z)

export function canvas(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } t.anisotropy = 4; return t; }
export { T };
