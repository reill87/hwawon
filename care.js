// 뻥튀기 화원: 돌보기. 할 일마다 손맛이 다르다. 물은 꾹, 해는 돌리고, 벌레는 톡, 잎은 똑, 덩굴은 빙글
import { T, v, lerp, cl, sm, hash, mix } from './gfx.js';
import { SOIL, SLOT } from './scene.js';
import { KIND } from './core.js';
import * as B from './bits.js';
import { DO } from './data.js';
import { $, el, ico } from './ui.js';
import { Snd } from './snd.js';

const PI = Math.PI, SUNSIDE = -.3;

// 서로 멀리 떨어진 자리를 골라 앉힌다
function far(p, i) { const S = p.plant.spots, U0 = p.bugs.map(g => S[g.at % S.length].p); let best = 0, b = -1; S.forEach((s, j) => { const d = Math.min(1, ...U0.map(u => u.distanceTo(s.p))) + s.p.z * .5 + hash(j, i) * .08; if (d > b) { b = d; best = j; } }); return best; }
// 바라는 것이 화분에 그대로 보이게: 기운 줄기, 진딧물, 시든 잎, 풀린 덩굴, 마른 흙
export function showWants(st, p, c, now) {
  const w = c.w, H = k => w.includes(k), n = p.plant.spots.length; p.wetTo = H('water') ? .02 : .85; if (now) p.wet = p.wetTo;
  const wilt = H('water') && c.g > 0 && c.bed !== c.day ? .2 : 0; p.wilt ??= 0; p.wiltTo = wilt;
  if (H('turn') && !p.off) { p.off = 1; p.yaw = SUNSIDE + (hash(c.g, c.slot) > .5 ? 1 : -1) * (1.75 + hash(c.g, 3) * .6); p.lean = .2; } if (!H('turn') && p.off) { p.off = 0; p.yaw = 0; p.lean = 0; }
  p.bugs ??= []; if (H('bug') && !p.bugs.length && n) for (let i = 0; i < 3 + (c.g > 2 ? 1 : 0); i++) { const g = B.bug(i); g.at = far(p, i); p.plant.g.add(g); p.bugs.push(g); } if (!H('bug')) { for (const g of p.bugs) p.plant.g.remove(g); p.bugs.length = 0; }
  p.yell ??= []; if (H('leaf') && !p.yell.length) for (let i = 0; i < 3; i++) { const g = B.yellow(), a = [-.85, .8, .02][i]; g.a = a; g.h = [.24, .34, .15][i] * (.62 + c.g * .16); g.scale.setScalar(1.3); p.plant.g.add(g); p.yell.push(g); } if (!H('leaf')) { for (const g of p.yell) p.plant.g.remove(g); p.yell.length = 0; }
  if (p.k === 'mor') { const l = H('wind') ? 1 : 0; if (p.plant.o.loose !== l) st.shape('mor', { loose: l }); }
  if (p.k === 'fly') { if (H('feed') && !p.gnat) { p.gnat = B.gnat(); p.plant.g.add(p.gnat); } if (!H('feed') && p.gnat) { p.plant.g.remove(p.gnat); p.gnat = null; } }
}
export function wantsTick(st, p, dt, t) {
  if (p.wilt !== undefined && Math.abs(p.wilt - p.wiltTo) > .004) { p.wilt += (p.wiltTo - p.wilt) * Math.min(1, dt * 4); if (Math.abs(p.wilt - p.wiltTo) <= .004) p.wilt = p.wiltTo; st.shape(p.k, { wilt: p.wilt }); }
  const S = p.plant.spots; for (const g of p.bugs || []) { const s = S[g.at % Math.max(1, S.length)]; if (!s) continue; g.position.set(s.p.x + Math.sin(t * .9 + g.ph) * .045, s.p.y + .012, s.p.z + Math.cos(t * .7 + g.ph) * .035 + .02); g.lookAt(g.parent.localToWorld(v(s.p.x + s.n.x * 2 + Math.sin(t * .4 + g.ph), s.p.y + s.n.y * .4, s.p.z + s.n.z * 2 + 1))); }
  for (const g of p.yell || []) { if (g.held) continue; const r = { cac: .36, hyd: .3, mim: .14, fly: .2, sun: .05, mor: .24 }[p.k]; g.position.set(Math.sin(g.a) * r, g.h, Math.cos(g.a) * r + .04); g.rotation.set(.75 + Math.sin(t * 1.4 + g.a * 5) * .05, g.a * 1.15, 0, 'YXZ'); g.leaf.position.set(0, 0, 0); }
  if (p.gnat && !p.gnat.eaten) { const q = p.plant.traps && p.plant.traps[0]; if (q) { p.gnat.position.copy(q.p).add(v(Math.sin(t * 2.1) * .02, .02 + Math.abs(Math.sin(t * 5)) * .015, 0)); p.gnat.rotation.set(-.4, Math.sin(t * 1.3) * .7, 0); } }
}

export class Care {
  constructor(g) { this.g = g; this.st = g.st; this.can = B.can(); this.can.visible = false; this.ring = B.ring(); this.ring.visible = false; this.st.S.add(this.can, this.ring); this.on = false; }
  get p() { return this.st.pots[this.k]; }
  open(k) { this.k = k; this.on = true; this.busy = false; const c = this.c = this.g.S.pots.find(p => p.k === k); $('#care').hidden = false; this.g.careHead(c); this.st.close(k, { top: 92, bot: 178, ease: 5 }); this.pick(c.w[0]); }
  close() { this.stop(); this.on = false; this.k = null; $('#care').hidden = true; }
  stop() { if (this.end) this.end(); this.end = null; this.down = this.move = this.up = this.run = null; this.held = false; $('#gauge').hidden = true; $('#gest').hidden = true; $('#tools').innerHTML = ''; }
  pick(w) { this.stop(); this.w = w || null; this.g.careHead(this.c); if (!w) return; $('#tip').textContent = DO[w].tip; this.good = true; this['do_' + w](); }
  tick(dt) { if (this.on && this.run) this.run(dt); }
  px() { return this.st.H / this.st.view.h; }                              // 1 이 화면에서 몇 점인지
  at(q, o) { return this.st.project(o ? o.localToWorld(q.clone()) : q); }
  point(e) { return { x: e.x, y: e.y }; }
  finish(good = this.good) { const w = this.w; this.stop(); this.g.cared(this.k, w, good); }

  // ---- 물: 꾹 누르면 차오르고, 초록 칸에서 떼면 딱
  do_water() {
    const st = this.st, p = this.p, [a, b] = KIND[this.k].zone, G = $('#gauge'), base = SLOT(p.slot), C = this.can; let L = 0, pour = 0, slow = 0, hinted = false; G.hidden = false; $('.zone', G).style.cssText = `bottom:${a * 100}%;height:${(b - a) * 100}%`; $('.fill', G).style.height = '0%'; G.classList.remove('hit', 'spill');
    C.visible = true; C.position.copy(base).add(v(1.5, SOIL + 1.25, 1.0)); C.rotation.set(0, .3, -.1); let tilt = -.1, x = 1.5;
    this.down = () => { this.held = true; Snd.init(); Snd.pourOn(); }; const stop = () => { this.held = false; Snd.pourOff(); };
    this.up = () => { if (!this.held) return; stop(); if (L >= a && L <= b) { G.classList.add('hit'); p.wetTo = .95; this.finish(true); } else if (L < a) this.g.pop('조금만 더!', this.at(base.clone().add(v(0, SOIL + .25, .5))), 'soft'); };
    this.run = dt => {
      const q = this.at(base.clone().add(v(0, SOIL, 0))), W = st.W; G.style.left = Math.min(W - 52, q.x + Math.min(150, W * .33)) + 'px'; G.style.top = (q.y - 178) + 'px';
      pour += ((this.held ? 1 : 0) - pour) * Math.min(1, dt * 11); tilt = lerp(-.12, .62, pour); x = lerp(1.0, .62, pour); C.position.set(base.x + x, base.y + SOIL + .98 + Math.sin(st.t * 2) * .012, .92); C.rotation.set(0, .22, tilt);
      if (this.held) { L += dt / 2.35; Snd.pour(L); p.wetTo = cl(L * 1.1, .05, 1); slow += dt; if (pour > .55) while (slow > .013) { slow -= .013; const tip = C.localToWorld(C.tip.clone()), tgt = base.clone().add(v(.06 + (Math.random() - .5) * .2, SOIL + .02, .3 + (Math.random() - .5) * .14)), tm = .3, d = tgt.clone().sub(tip); st.fx.drop.L.push({ p: tip.add(v((Math.random() - .5) * .08, 0, (Math.random() - .5) * .08)), v: v(d.x / tm, d.y / tm + .5 * 9 * tm, d.z / tm), g: 9, l: 0, L: tm * 1.05, s: .034, c: '#ffffff', a: 0, w: 0, floor: base.y + SOIL }); if (st.fx.drop.L.length > 150) st.fx.drop.L.shift(); if (Math.random() < .3) st.puff('drop', tgt, 1, { sp: .5, g: 5, life: .3, s: .016 }); }
        if (this.k === 'cac') { p.plant.plump = cl(.3 + L * 2.2); st.shape('cac', {}); }
        if (L > b + .045) { stop(); G.classList.add('spill'); this.g.spill(this.k); this.finish(false); return; } }
      $('.fill', G).style.height = Math.min(100, L * 100) + '%'; const inz = L >= a && L <= b; if (inz !== hinted) { hinted = inz; G.classList.toggle('hit', inz); if (inz) Snd.tick(6); }
    };
    this.end = () => { stop(); C.visible = false; };
  }

  // ---- 해: 화분을 돌려 햇살이 드는 쪽을 보게 한다
  do_turn() {
    const st = this.st, p = this.p, R = this.ring; R.visible = true; R.position.copy(SLOT(p.slot)).y += .02; R.wedge.rotation.y = SUNSIDE; R.sun.position.set(Math.sin(SUNSIDE) * 1.0, .16, Math.cos(SUNSIDE) * 1.0); const off = () => Math.atan2(Math.sin(p.yaw - SUNSIDE), Math.cos(p.yaw - SUNSIDE)); let lx = 0, lifts = 0, last = 0, first = Math.abs(off());
    this.down = e => { this.held = true; lx = e.x; if (++lifts > 2) this.good = false; };   // 화면 가운데서 한 번 밀면 닿는 거리. 두 번 안에 맞추면 딱
    this.move = e => { if (!this.held) return; const d = (e.x - lx) * 5.8 / Math.min(st.W, 420); lx = e.x; p.yaw += d; const err = Math.abs(off()), k = Math.floor(p.yaw / .26); if (k !== last) { last = k; Snd.tick(Math.round((1 - Math.min(1, err / 2)) * 8)); } p.lean = .2 * cl(err / first); st.shadow = 1; if (err < .17) { p.body.rotation.y -= Math.round((p.yaw - SUNSIDE) / (PI * 2)) * PI * 2; p.yaw = SUNSIDE; p.lean = 0; p.off = 0; Snd.snap(); st.puff('star', SLOT(p.slot).add(v(0, SOIL + .7, .5)), 12, { c: ['#ffd84a', '#fff2b0'], sp: 1.6, g: .4, life: .8, s: .07 }); setTimeoutG(this.g, .5, () => { p.yaw = 0; }); this.finish(); } };
    this.up = () => { this.held = false; }; this.run = () => { R.arrow.rotation.y = p.body.rotation.y; R.sun.scale.setScalar(1 + Math.sin(st.t * 4) * .08); R.wedge.material.opacity = .42 + Math.sin(st.t * 4) * .12; R.sun.quaternion.copy(st.cam.quaternion); }; this.end = () => { R.visible = false; };
    this.gesture('swipe');
  }
  // ---- 벌레
  do_bug() {
    const st = this.st, p = this.p; let t = 0, n = 0; const lim = 1.6 + p.bugs.length * 1.0;
    this.down = e => { let best = null, d0 = 54; for (const g of p.bugs) { const q = this.at(v(0, .06, 0), g), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < d0) { d0 = d; best = g; } } if (!best) { st.wiggle(this.k, .4); return; } const w = best.getWorldPosition(v()); p.plant.g.remove(best); p.bugs.splice(p.bugs.indexOf(best), 1); st.puff('dust', w, 7, { c: ['#9a4fb5', '#c98be0'], sp: 1.1, g: 3, life: .5, s: .03 }); st.puff('star', w, 4, { c: '#ffffff', sp: 1, g: 0, life: .4, s: .06 }); Snd.squish(n++); st.wiggle(this.k, .6); if (!p.bugs.length) this.finish(t <= lim); };
    this.run = dt => { if (n) t += dt; };
  }
  // ---- 시든 잎: 잡고 당기면 똑
  do_leaf() {
    const st = this.st, p = this.p; let cur = null, sx = 0, sy = 0;
    this.down = e => { let d0 = 64; for (const g of p.yell) { const q = this.at(v(0, -.05, .2), g), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < d0) { d0 = d; cur = g; } } if (cur) { cur.held = true; sx = e.x; sy = e.y; Snd.tick(0); } };
    this.move = e => { if (!cur) return; const dx = e.x - sx, dy = e.y - sy, d = Math.hypot(dx, dy), k = 1 / this.px(), q = v(dx * k * .55, -dy * k * .55, .05); cur.leaf.position.copy(q.applyQuaternion(cur.getWorldQuaternion(new T.Quaternion()).invert())); st.pots[this.k].wob = cl(-dx * .02, -1.4, 1.4); if (d > 44) { const w = cur.leaf.getWorldPosition(v()); p.plant.g.remove(cur); p.yell.splice(p.yell.indexOf(cur), 1); cur = null; Snd.pluck(); st.wiggle(this.k, 1.4); st.puff('leaf', w, 1, { dir: v(dx * .02, 1, .5), sp: 1, spread: .2, g: 2.2, drag: 1.4, sway: 2, life: 1.8, s: .32 }); if (!p.yell.length) this.finish(); } };
    this.up = () => { if (cur) { cur.held = false; cur = null; this.good = false; Snd.back(); $('#tip').textContent = '조금 더 세게 당겨 보세요'; } };
  }
  // ---- 유리 덮개
  do_cover() {
    const st = this.st, p = this.p, D = p.dome, top = st.topOf(p) - SOIL, Y0 = .48, hi = Y0 + 1.55; D.visible = true; D.scale.set(1.32, Math.max(.62, (top + .3) / 2.2), 1.32); let y = hi, sy = 0, y0 = hi, vy = 0, got = false;
    this.down = e => { this.held = true; sy = e.y; y0 = y; }; this.move = e => { if (this.held) y = cl(y0 - (e.y - sy) / this.px(), Y0, hi + .2); }; this.up = () => { this.held = false; };
    this.run = dt => { if (!this.held && !got) { if (y < Y0 + .5) y = Math.max(Y0, y - dt * 4); else y += (hi - y) * Math.min(1, dt * 5); } D.position.y = y + (y > Y0 + .5 ? Math.sin(st.t * 2.4) * .03 : 0); if (y <= Y0 + .002 && !got) { got = true; D.position.y = Y0; Snd.clink(); st.shadow = 2; p.covered = 1; this.finish(true); } };
    this.end = () => { if (!got) D.visible = false; }; this.gesture('down');
  }
  // ---- 파리지옥: 톡, 톡. 두 번째가 늦으면 까먹는다
  do_feed() {
    const st = this.st, p = this.p, M = $('#gest'); let n = 0, t = 0; const TM = 1.9, where = () => this.at(p.plant.traps[0].p, p.plant.g);
    this.down = e => { const q = where(); if (Math.hypot(q.x - e.x, q.y - e.y) > 78) { st.wiggle(this.k, .4); return; } n++; if (n === 1) { t = 0; Snd.tick(3); st.wiggle(this.k, .8); this.g.pop('하나!', { x: q.x, y: q.y - 34 }, 'num'); M.hidden = false; M.className = 'memo'; } else { M.hidden = true; this.g.pop('둘!', { x: q.x, y: q.y - 34 }, 'num'); Snd.snap(); if (p.gnat) p.gnat.eaten = 1; this.down = null; this.g.tween(.09, k => { st.shape('fly', { shut: k }); if (p.gnat && k > .6) p.gnat.visible = false; }).then(() => { st.shake = 1; st.wiggle('fly', 1.6); p.shut = 1; this.finish(); }); this.run = null; } };
    this.run = dt => { const q = where(); M.style.left = q.x + 'px'; M.style.top = q.y + 'px'; if (n === 1) { t += dt; M.style.setProperty('--m', 1 - t / TM); if (t > TM) { n = 0; this.good = false; M.hidden = true; Snd.back(); this.g.pop('까먹었대요', { x: q.x, y: q.y - 34 }, 'soft'); } } };
  }
  // ---- 나팔꽃: 시계 반대 방향으로 빙글빙글
  do_wind() {
    const st = this.st, p = this.p, c = () => this.at(SLOT(p.slot).add(v(0, SOIL + .8, 0))), NEED = PI * 3.4; let a0 = null, acc = 0, last = 0, warned = 0; this.gesture('spin');
    this.down = e => { const q = c(); this.held = true; a0 = Math.atan2(-(e.y - q.y), e.x - q.x); };
    this.move = e => { if (!this.held) return; const q = c(), a = Math.atan2(-(e.y - q.y), e.x - q.x); let d = a - a0; if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; if (Math.hypot(e.x - q.x, e.y - q.y) < 14) return; a0 = a; acc = Math.max(-1.2, acc + d); if (acc < -.7 && !warned) { warned = 1; this.good = false; this.g.pop('반대로!', { x: q.x, y: q.y - 70 }, 'soft'); } const k = Math.floor(acc / .5); if (k !== last) { last = k; Snd.tick(Math.max(0, k)); } st.shape('mor', { loose: 1 - cl(acc / NEED) }); if (acc >= NEED) { p.plant.o.loose = 0; Snd.pluck(); st.wiggle('mor', 1.2); this.finish(); } };
    this.up = () => { this.held = false; }; this.run = () => { const q = c(), M = $('#gest'); M.style.left = q.x + 'px'; M.style.top = q.y + 'px'; };
  }
  // ---- 미모사: 쓸어 주면 차르르 접힌다
  do_brush() {
    const st = this.st, p = this.p, L = p.plant.leaves, F = p.foldTo ??= new Array(14).fill(0); F.fill(0); let n = 0, lifts = 0; const all = L.length;
    let px = null; const touch = e => { for (const q of p.plant.leaves) { if (F[q.i]) continue; const s = this.at(q.p, p.plant.g); if (Math.hypot(s.x - e.x, s.y - e.y) < 46) { F[q.i] = 1; Snd.harp(n++); st.puff('dust', p.plant.g.localToWorld(q.p.clone()), 5, { c: ['#e9e2d0', '#cfc7b4'], sp: .5, g: -.2, life: .9, s: .02 }); } } if (all && n >= Math.ceil(all * .8)) { F.fill(1); setTimeoutG(this.g, 3.4, () => F.fill(0)); this.finish(); } };
    this.down = e => { this.held = true; if (++lifts > 1) this.good = false; px = e; touch(e); };
    this.move = e => { if (!this.held) return; const d = Math.hypot(e.x - px.x, e.y - px.y), n = Math.max(1, Math.ceil(d / 14)), a = px; px = e; for (let i = 1; i <= n && this.w === 'brush'; i++) touch({ x: lerp(a.x, e.x, i / n), y: lerp(a.y, e.y, i / n) }); }; this.up = () => { this.held = false; };   // 빨리 그어도 지나간 잎을 빼먹지 않게 사이를 채운다
  }
  // ---- 수국: 흙에 무엇을 넣을까. 정답은 없다
  do_soil() {
    const st = this.st, p = this.p, c = this.c, T0 = $('#tools'); T0.innerHTML = `<div class="hue"><i style="left:${(c.hue + 1) * 50}%"></i></div><button data-h="-1"><b>백반</b><small>파란 쪽으로</small></button><button data-h="1"><b>석회</b><small>분홍 쪽으로</small></button>`;
    T0.onclick = e => { const b = e.target.closest('button'); if (!b || this.busy) return; this.busy = true; const h = +b.dataset.h, from = c.hue, to = cl(from + h * .55, -1, 1), at = SLOT(p.slot).add(v(0, SOIL + .75, .3)); Snd.powder(); st.puff('dust', at, 34, { c: h < 0 ? ['#cfe0ff', '#ffffff', '#9dbcff'] : ['#ffe0ea', '#ffffff', '#ffb0cc'], sp: .35, r: .22, g: 2.6, life: .8, s: .022, floor: SLOT(p.slot).y + SOIL + .02 }); c.hue = to; this.g.tween(.6, k => { $('.hue i', T0).style.left = (lerp(from, to, k) + 1) * 50 + '%'; p.plant.o.hue = lerp(from, to, k); }).then(() => { this.busy = false; st.shape('hyd', { hue: to }); this.finish(true); }); };
  }
  gesture(k) { const M = $('#gest'), p = this.p, q = this.at(SLOT(p.slot).add(v(0, SOIL + (k === 'down' ? 1.2 : .1), .5))); M.hidden = false; M.className = k; M.style.left = q.x + 'px'; M.style.top = (k === 'swipe' ? q.y + 86 : q.y) + 'px'; if (k !== 'spin') { const d = this.down; this.down = e => { M.hidden = true; d(e); }; } }
}
const setTimeoutG = (g, s, f) => g.wait(s).then(f);
export const foldTick = (st, p, dt) => { if (p.k !== 'mim' || !p.foldTo) return; const F = p.plant.fold; let ch = false; for (let i = 0; i < F.length; i++) { const d = p.foldTo[i] - F[i]; if (Math.abs(d) > .01) { F[i] += d * Math.min(1, dt * (d > 0 ? 9 : 1.6)); ch = true; } } if (ch) st.shape('mim', {}); };
