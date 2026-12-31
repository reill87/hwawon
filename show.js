// 뻥튀기 화원 2막: 볼거리. 잇는 손길, 핀 꽃의 힘, 밤에 살아나는 물건
import { T, v, lerp, cl, sm, back, hash } from './gfx.js';
import { COL, ROW, PLOTS, SPOTS, ITEM, four, rc, spotRC, lvl } from './farm.js';
import { PX, PY, PZ, plotAt, spotAt } from './hill.js';
import { FORM, HELP, itemModel } from './actors.js';
import { Snd } from './snd.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
export const HUE = { W: '#5cc3ff', S: '#ffb52e', M: '#c98a4a', N: '#a79bff', F: '#ff7a3c', T: '#2fc2b0', I: '#9adcf7', L: '#c07bff' };
// 물건마다 무엇으로 살아나는지, 어떻게 움직이는지
export const ACT = {
  'pot-terra': ['dino', 'hop'], 'pot-stripe': ['zebra', 'run'], 'pot-tile': ['palace', 'stand'], 'pot-cup': ['cup', 'pour'], 'pot-boot': ['boot', 'stomp'], 'wall-check': ['apricot', 'stand'], 'wall-dots': ['drop', 'roll'], 'wall-bloom': ['scent', 'scent'], 'wall-night': ['stars', 'rise'],
  'curtain-lemon': ['lemon', 'run'], 'curtain-sea': ['wave', 'run'], 'curtain-wine': ['king', 'stand'], 'toy-chime': ['fish', 'fly'], 'toy-lights': ['comet', 'fall'], 'toy-bird': ['eagle', 'swoop'], 'toy-frame': ['gate', 'stand'], 'toy-radio': ['rabbit', 'radio'], 'toy-cat': ['tiger', 'hop'],
};
export const SIZE = { comet: 1, stars: .95, scent: .95, gate: .92, rabbit: .98, dino: .82, zebra: .9, tiger: .82, fish: 1.15, eagle: .92, king: .9, wave: .95, palace: .8, apricot: .95, lemon: 1.05, boot: .85, cup: .8, drop: .95 };

// 밤에도 제 빛깔로 보이게, 몸 색만큼 스스로 빛난다
const own = (sh, r) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;'); };
export const lit = (g, k = .6) => { g.traverse(m => { m.castShadow = false; const M = m.material; if (!M || !M.emissive || M.lit) return; M.lit = 1; M.emissive.setRGB(k, k, k); M.onBeforeCompile = own; M.customProgramCacheKey = () => 'lit'; M.needsUpdate = true; }); return g; };

export class Show {
  constructor(hill, tm) { this.h = hill; this.st = hill.st; this.w = tm.wait; this.tw = tm.tween; this.items = new Array(SPOTS).fill(null); this.g = new T.Group(); hill.g.add(this.g); this.help = {}; this.live = new Set(); }
  // ---- 받침돌 위의 물건
  sync(F) { for (let k = 0; k < SPOTS; k++) { const it = F.spot[k], o = this.items[k], L = it ? lvl(F, it) : 0; if (o && o.it === it) { o.big = 1 + (L - 1) * .2; continue; } if (o) { this.g.remove(o.root); this.items[k] = null; } if (it) this.items[k] = this.make(k, it, L); } this.st.shadow = 3; }
  make(k, it, L) { const m = itemModel(it), root = new T.Group(); root.position.copy(spotAt(k)); root.add(m.g); this.g.add(root); const s = 1 + (L - 1) * .2; root.scale.setScalar(s); return { it, k, m, root, big: s, s, hop: 0, form: null, out: 0 }; }
  // 물건들을 잠깐 치워 둔다
  veil(on) { for (const o of this.items) if (o) { o.out = on ? 1 : 0; o.up = 0; if (o.form) { o.form.g.visible = false; o.form.busy = 0; } } this.st.shadow = 3; }
  bounce(k, h = 1) { const o = this.items[k]; if (o) o.hop = h; }
  form(o) { if (o.form) return o.form; const [n] = ACT[o.it]; const g = lit(FORM[n]()); g.visible = false; g.scale.setScalar(.001); this.g.add(g); return o.form = { g, n, s: (SIZE[n] || 1), k: 0, lift: n === 'fish' ? .75 : n === 'eagle' ? .7 : 0 }; }
  tick(dt, t) {
    for (const o of this.items) { if (!o) continue; o.s += (o.big - o.s) * Math.min(1, dt * 7); o.hop = Math.max(0, o.hop - dt * 2.2); const e = 1 - o.hop, sq = o.hop ? sin(e * PI * 2) * .1 * o.hop : 0; const z = o.s * (1 - o.out); o.root.scale.set(Math.max(.001, z * (1 + sq)), Math.max(.001, z * (1 - sq)), Math.max(.001, z * (1 + sq))); o.root.position.y = spotAt(o.k).y + 4 * e * (1 - e) * .28 * (o.hop > 0 ? 1 : 0); if (o.m.tick) o.m.tick(t); if (o.m.glow) o.m.glow(Math.max(.25, this.st.night)); const f = o.form; if (f && f.g.visible) { if (f.g.tick) f.g.tick(t + o.k); if (!f.busy) { const p = spotAt(o.k); f.g.position.set(p.x, p.y + f.lift + (f.lift ? sin(t * 2 + o.k) * .08 : 0), p.z + .1); } } }
    for (const q of this.live) q(dt, t); const H = this.helper; if (H) { H.g.position.lerp(H.to, 1 - Math.exp(-14 * dt)); const s = H.s * (H.g.userData.s || 1); H.g.scale.x += (s - H.g.scale.x) * Math.min(1, dt * 14); H.g.scale.y = H.g.scale.z = H.g.scale.x; if (H.g.tick) H.g.tick(t); if (H.type === 'W' && H.on && Math.random() < dt * 40) this.st.puff('drop', H.g.position.clone().add(v((Math.random() - .5) * .6, -.2, 0)), 1, { dir: v(0, -1, 0), sp: 2.2, spread: .1, g: 6, life: .3, s: .03 }); }
  }
  puffAt(p, c = ['#ffffff', '#fff1d6'], n = 9) { this.st.puff('dust', p, n, { c, sp: 1.4, g: -.2, drag: 2.4, life: .6, s: .09 }); }

  // ---- 살아나기, 돌아가기
  async rise(k, quiet) { const o = this.items[k]; if (!o || o.up) return; o.up = 1; const f = this.form(o), p = spotAt(k, .5); f.g.position.copy(spotAt(k)); f.g.position.y += f.lift; f.busy = 0; f.g.rotation.set(0, { eagle: -PI / 2 + .3, king: -PI / 2 + .5, dino: -.3, tiger: -.35, zebra: -.3, fish: -.2 }[f.n] || 0, 0); this.puffAt(p); if (!quiet) { Snd.tone(320, 0, .16, .08, { to: 900, w: 'triangle' }); } f.g.visible = true; const z = f.s * (o.big * .5 + .5); if (!f.n) { o.hop = 1; await this.w(.12); return; } await this.tw(.24, q => { o.out = cl(q * 2); f.g.scale.setScalar(Math.max(.001, z * back(q))); }); this.st.shadow = 2; }
  async sleep(k) { const o = this.items[k]; if (!o || !o.up) return; o.up = 0; const f = o.form; f.busy = 0; if (!f.n) { o.hop = .8; f.g.visible = false; return; } const z = f.g.scale.x; this.puffAt(spotAt(k, .5)); await this.tw(.2, q => { f.g.scale.setScalar(Math.max(.001, z * (1 - q))); o.out = 1 - back(q); }); f.g.visible = false; o.out = 0; o.hop = 1; this.st.shadow = 2; }

  // ---- 물건 하나가 제 일을 한다. hit(밭) 을 부르면 그 밭이 자란다
  async act(k, to, hit) {
    const o = this.items[k]; if (!o) { for (const j of to) hit(j); return; } const f = this.form(o), kind = ACT[o.it][1], S = spotAt(k), g = f.g, [r, c] = spotRC(k), z = g.scale.x || 1; f.busy = 1; const eg = f.n === 'eagle', face = d => { g.rotation.y = eg ? -PI / 2 + (d > 0 ? .55 : -.55) : (f.n === 'boot' ? -d : d) > 0 ? -.25 : PI + .25; };
    const arc = (a, b, d, h, m = 0) => this.tw(d, q => { g.position.lerpVectors(a, b, q); g.position.y += 4 * q * (1 - q) * h; if (m) g.rotation.z = sin(q * PI) * m; }); const left = new Set(to), rowGo = async (rr, y, zz, d, gait) => { const L = v(-3.25, PY(rr) + y, PZ(rr) + zz), R = v(3.25, PY(rr) + y, PZ(rr) + zz), a = g.position.clone(); const dir = c ? -1 : 1, A = dir > 0 ? L : R, B = dir > 0 ? R : L; face(A.x - a.x); await arc(a, A, .22, .5); face(dir); const n = to.map(j => [PX(j % COL), j]).sort((p, q) => (p[0] - q[0]) * dir);
      await this.tw(d, q => { g.position.lerpVectors(A, B, q); if (gait) g.position.y += Math.abs(sin(q * PI * gait)) * .16; while (n.length && (g.position.x - n[0][0]) * dir >= -.1) { const j = n.shift()[1]; left.delete(j); hit(j); this.touch(f.n, j, g.position); } }); for (const [, j] of n) { left.delete(j); hit(j); } face(-dir); await arc(B, a, .22, .6); face(1); };
    if (kind === 'fly') await rowGo(r, 1.5, .32, .72, 0); else if (kind === 'run') await rowGo(r + 1, .04, .74, .66, f.n === 'zebra' ? 5 : 0); else if (kind === 'stomp') await rowGo(r + 1, .04, .74, .8, 4);
    else if (kind === 'hop') { const a = g.position.clone(); let p = a.clone(); const L = to.length ? to : [(r + 1) * COL + c, (r + 1) * COL + c + 1]; if (f.n === 'dino') Snd.tone(90, 0, .3, .12, { to: 60, w: 'triangle' }); else Snd.cat(); for (const j of L) { const b = plotAt(j, .06).add(v(0, 0, .72)); face(b.x - p.x || 1); await arc(p, b, .2, .8); hit(j); this.touch(f.n, j, b); p = b; } face(a.x - p.x || 1); await arc(p, a, .2, .7); face(1); }
    else if (kind === 'swoop') { const a = g.position.clone(); let p = a.clone(); Snd.bird(); for (const j of to.length ? to : [r * COL + (c ? 0 : 2), (r + 1) * COL + 1]) { const b = plotAt(j, 1.15).add(v(0, 0, .3)); face(b.x - p.x || 1); await this.tw(.32, q => { g.position.lerpVectors(p, b, sm(0, 1, q)); g.position.y += sin(q * PI) * 1.1 - sin(q * PI) * sin(q * PI) * .3; g.rotation.z = -sin(q * PI) * .35; }); hit(j); this.touch('eagle', j, b); p = b; } face(a.x - p.x || 1); await arc(p, a, .3, .7); g.rotation.z = 0; face(1); }
    else if (kind === 'roll') { // 물방울 둘이 계단을 통통 굴러 내려간다
      const g2 = (f.g2 ||= (() => { const q = FORM.drop(); this.g.add(q); return q; })()); g2.visible = true; g2.scale.setScalar(z * .9); const P = [g.position.clone(), g.position.clone()]; for (let q = r + 1; q < ROW; q++) { const N = [0, 1].map(i => v(PX(c + i) + (q % 2 ? .1 : -.1), PY(q) + .06, PZ(q) + .72)); await this.tw(.17, e => { [g, g2].forEach((m, i) => { m.position.lerpVectors(P[i], N[i], e); m.position.y += 4 * e * (1 - e) * .5; m.rotation.x = e * 5; m.scale.set(z * (1 + .16 * (e > .8 ? 1 : 0)), z * (1 - .2 * (e > .8 ? 1 : 0)), z); }); }); [0, 1].forEach(i => { const j = q * COL + c + i; this.st.puff('drop', N[i], 7, { sp: 1.7, g: 6, life: .5, s: .035 }); if (left.has(j)) { left.delete(j); hit(j); } }); Snd.tone(520 + q * 60, 0, .09, .07, { to: 300 }); P[0] = N[0]; P[1] = N[1]; }
      this.st.puff('drop', P[0], 14, { sp: 2.2, g: 6, life: .6, s: .045 }); this.st.puff('drop', P[1], 14, { sp: 2.2, g: 6, life: .6, s: .045 }); g2.visible = false; g.rotation.x = 0; g.position.copy(S); await this.tw(.12, e => g.scale.setScalar(Math.max(.001, z * e))); }
    else if (kind === 'fall') { Snd.seq([91, 88, 84, 79], .07, .06); const a = g.position.clone(), tail = () => this.st.puff('star', g.position.clone().add(v(-.2, .7, -.1)), 1, { c: ['#fff2b0', '#ffd84a', '#ffffff'], sp: .3, g: 0, life: .5, s: .12 }); await this.tw(.24, q => { g.position.y = a.y + q * 1.5; tail(); }); let p = g.position.clone(); for (const j of to.length ? to : [r * COL + (c ? 0 : 2), (r + 1) * COL + (c ? 2 : 0)]) { const b = plotAt(j, .35).add(v(0, 0, .35)); await this.tw(.27, q => { g.position.lerpVectors(p, b, q); g.position.y += sin(q * PI) * 1.3; g.rotation.z = (p.x < b.x ? -1 : 1) * q * PI * 2; tail(); }); g.rotation.z = 0; hit(j); this.burst(j, ['#ffd84a', '#fff2b0', '#ffffff']); p = b; } await arc(p, a, .3, 1.1); }
    else if (kind === 'rise') { Snd.harp(3); const L = to.slice().sort((a, b) => b - a), a = g.position.clone(); this.tw(1.1, q => { g.position.y = a.y + sin(q * PI) * .75; g.rotation.y = sin(q * PI) * .5; }); if (!L.length) await this.w(1.1); await Promise.all(L.map(async (j, i) => { await this.w(i * .08); const b = plotAt(j, .5), a = S.clone().add(v(0, .5, .1)); await this.tw(.4, q => { const p = a.clone().lerp(b, q); p.y += sin(q * PI) * .8; this.st.puff('star', p, 2, { c: ['#fff2b0', '#ffffff', '#b9c4ff'], sp: .25, g: 0, life: .45, s: .12 }); }); hit(j); this.burst(j, ['#fff2b0', '#b9c4ff']); })); }
    else if (kind === 'pour') { Snd.splash(); await this.tw(.24, q => { g.rotation.z = sin(q * PI) * -.6; g.position.y = S.y + sin(q * PI) * .4; }); this.arcs(S.clone().add(v(0, .9, .2)), to, '#e0a060'); await this.w(.42); to.forEach(hit); g.rotation.z = 0; }
    else { g.position.copy(S); const pk = kind === 'scent'; if (kind === 'radio') Snd.seq([79, 84, 88, 84], .1, .05); this.tw(.55, q => { g.position.y = S.y + Math.abs(sin(q * PI * 2)) * .2; if (pk) g.rotation.z = sin(q * PI * 2) * .25; }); this.st.puff(pk ? 'petal' : 'star', S.clone().add(v(0, .7, .2)), 12, { c: ['#ffd84a', '#ffffff', '#ffb0d0'], sp: 1.4, g: 0, life: pk ? 1.8 : .7, s: pk ? .12 : .09, drag: pk ? 1 : 0, sway: pk ? 1.4 : 0 }); Snd.chime(); await this.w(.3); to.forEach(hit); left.clear(); await this.w(.27); }
    f.busy = 0;
  }
  touch(n, j, p) { if (n === 'fish') { this.st.puff('drop', p.clone(), 16, { dir: v(0, -1, 0), sp: 1.6, spread: 1, g: 5, life: .5, s: .038 }); Snd.tone(700, 0, .12, .05, { to: 1300 }); } else if (n === 'wave') this.st.puff('drop', p.clone().add(v(0, .4, 0)), 14, { sp: 2, g: 6, life: .6, s: .045 }); else if (n === 'dino' || n === 'boot' || n === 'zebra') { this.st.puff('dust', p.clone(), 10, { c: ['#c9a06a', '#8a5f42'], sp: 1.7, g: 2, life: .5, s: .06 }); Snd.tone(110, 0, .14, .12, { to: 60, w: 'triangle' }); this.st.shake = Math.max(this.st.shake, n === 'zebra' ? .15 : .4); } else if (n === 'lemon') this.burst(j, ['#ffe13a', '#fff6b0']); else this.burst(j, ['#ffffff', '#ffd84a']); }
  burst(j, c, n = 9) { this.st.puff('star', plotAt(j, .55).add(v(0, 0, .3)), n, { c, sp: 1.5, g: -.1, life: .7, s: .085, r: .7 }); }
  arcs(a, to, c = '#7cc8ff', kind = 'drop', T0 = .42) { for (const j of to) { const b = plotAt(j, .3).add(v(0, 0, .2)); for (let i = 0; i < 11; i++) { const tm = T0 + i * .01, d = b.clone().sub(a); this.st.fx[kind].L.push({ p: a.clone(), v: v(d.x / tm + (Math.random() - .5) * .3, d.y / tm + .5 * 9 * tm, d.z / tm), g: 9, l: -i * .012, L: tm, s: kind === 'drop' ? .05 : .055, c: kind === 'drop' ? '#ffffff' : Array.isArray(c) ? c[i % c.length] : c, a: Math.random() * 6, w: 4 }); if (this.st.fx[kind].L.length > this.st.fx[kind].max) this.st.fx[kind].L.shift(); } } }

  // ---- 핀 꽃이 터뜨리는 힘
  async power(i, k, to) {
    const p = plotAt(i, .8).add(v(0, 0, .3)); this.h.cheer(i, .6);
    if (k === 'sun') { Snd.seq([76, 79, 83], .05, .07); this.arcs(p, to, ['#ffd84a', '#ffb52e', '#fff2b0'], 'star', .34); } else if (k === 'cac') { Snd.splash(); this.arcs(p, to); } else if (k === 'fly') { Snd.snap(); this.arcs(p, to, ['#8a5f42', '#c9a06a'], 'dust'); }
    else if (k === 'bal') { Snd.snap(); Snd.tone(900, 0, .12, .1, { to: 300 }); this.arcs(p, to, ['#5b3a22', '#f58ab4', '#e0334a'], 'dust', .36); this.st.puff('petal', p, 10, { c: ['#f0457f', '#ff86b0', '#b765d8'], sp: 2, g: 1.4, drag: 1, life: 1, s: .12 }); } else if (k === 'bam') { Snd.wood(); Snd.tone(300, .05, .3, .08, { to: 900, w: 'triangle' }); this.arcs(p, to, ['#8ed05a', '#c9efa0'], 'dust', .36); }
    await this.w(.36);
  }

  // ---- 잇는 손길
  helpOn(type, i, left) { let H = this.helper; if (H && H.type !== type) { this.helpOff(); H = null; } if (!H) { const g = this.help[type] ||= (() => { const m = HELP[type](); m.userData.s = type === 'M' ? .95 : .9; this.g.add(m); return m; })(); g.visible = true; g.position.copy(plotAt(i, 2.2)); g.scale.setScalar(.01); H = this.helper = { g, type, to: v(), s: 1, on: 0 }; } H.to.copy(this.helpAt(type, i)); H.s = .62 + left * .075; return H; }
  helpAt(type, i) { return type === 'M' ? plotAt(i, .06).add(v(0, 0, .74)) : plotAt(i, 1.62).add(v(0, 0, .3)); }
  helpOff() { const H = this.helper; if (!H) return; this.helper = null; H.on = 0; this.tw(.16, q => H.g.scale.setScalar(Math.max(.001, H.g.scale.x * (1 - q)))).then(() => { if (!this.helper || this.helper.g !== H.g) H.g.visible = false; }); }
}
