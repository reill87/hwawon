// 뻥튀기 화원 3막부터: 끝까지 부푼 식물의 버릇. 아무도 안 시켜도 혼자서 뻥을 또 친다
import { v, lerp, sm, back } from './gfx.js';
import { FORM } from './actors.js';
import { CRIT, train } from './critters.js';
import { bake } from './board.js';
import { lit } from './show.js';
import { Snd } from './snd.js';
const PI = Math.PI, sin = Math.sin, R = Math.random, W = '#ffffff';
export function Habits(O) {
  const { G, st, tm } = O, tw = tm.tween, busy = new Set(), POOL = new Map(), once = (k, f) => { if (!POOL.has(k)) POOL.set(k, f()); return POOL.get(k); };   // 한 번 만든 손님은 다시 쓴다
  return async function (l) {
    const B = O.B, b = B.big[l]; if (!b || busy.has(b) || b.hop > .2) return; const k = b.k, m = b.P[0], L = B.lotAt(l), z = B.space ? .62 : 1, at = (x, y, d) => { const p = v(x * z, y * z * b.s, d * z); if (L.q) p.applyQuaternion(L.q); return p.add(L.p); }, say = (t, y = 1.5) => { if (B.face(B.K.lotT[l][0]) > .1) G.pop(t, st.project(at(0, y, .3)), 'num'); }, fly = (kind, c, n = 9, y = 1.3, o = {}) => st.puff(kind, at(0, y, .35), n, { c, sp: 1.4 * z, g: 1, drag: 1, sway: 1.2, life: 1.6, s: .1 * z, ...o }), hop = (h = .7) => B.hop(l, h);
    busy.add(b); const pop = async (mk, s, x, y, d, t = 1.5) => { const g = once(mk, () => lit(bake(mk()), .2)), p = at(x, y, d); if (g.parent) return; g.rotation.set(0, 0, 0); g.position.copy(p); g.scale.setScalar(.001); B.g.add(g); await tw(t, q => { const e = q < .15 ? back(q / .15) : q > .86 ? Math.max(0, (1 - q) / .14) : 1; g.scale.setScalar(Math.max(.001, e * s * z)); g.position.y = p.y + Math.abs(sin(q * PI * 4)) * .1 * z; if (g.tick) g.tick(st.t); }); B.g.remove(g); }, shape = (t, f) => tw(t, q => m.shape(f(q))); const same = () => B === O.B && B.big[l] === b;
    try {
      switch (k) {
        case 'dan': hop(.5); st.puff('seed', at(0, 1.6, .2), 9, { sp: .8, g: -.12, life: 2.6, s: 1.3 * z, sway: .8 }); break;
        case 'oak': say('이자!'); fly('dust', ['#d9963f', '#8a4f22'], 5, 1.4, { g: 4, s: .06 }); await pop(CRIT.squirrel, .7, .8, 0, .9); break;
        case 'gin': say('우수수', 1.7); fly('petal', ['#ffd23f', '#f3a91c', '#ffe98a'], 18); hop(.5); break;
        case 'bao': say('졸졸졸'); hop(.6); st.puff('drop', at(0, .9, .6), 16, { sp: 1.5, g: 5, life: .7, s: .05 }); Snd.splash(); break;
        case 'asp': for (const t of ['킥킥', '히히']) { say(t, 1.4 + R() * .4); hop(.45); Snd.tone(700 + R() * 300, 0, .09, .04, { w: 'triangle', to: 900 }); await tm.wait(.35); } break;
        case 'seq': { say('칙칙폭폭'); const t = once('train', () => train(3)), P = q => at(lerp(0, 2.4, q * q), .03, lerp(.45, 1.2, sm(0, .5, q))); B.g.add(t); await tw(2.0, q => t.cars.forEach((c, i) => { const u = q * 1.4 - i * .13, p = P(Math.max(0, Math.min(1, u))); c.visible = u > .02 && u < 1; c.position.copy(p); if (B.ground) c.position.y = B.ground(p.x, p.z) + .04; c.rotation.y = -.5 + u * .5; c.scale.setScalar(.62 * Math.min(1, u * 8, (1 - u) * 8) + .01); if (!i && c.visible && R() < .3) st.puff('dust', c.position.clone().add(v(0, .5, 0)), 1, { c: W, sp: .5, g: -.7, life: .7, s: .09 }); })); B.g.remove(t); break; }
        case 'coc': say('출항!', 1.8); hop(.6); st.puff('drop', at(0, .1, 1.4), 12, { sp: 1.4, g: 5, life: .6, s: .04 }); break;
        case 'man': await shape(1.5, q => ({ step: sin(q * PI) < .04 ? 0 : q * PI * 4 })); m.shape({ step: 0 }); break;
        case 'vic': say('개굴', .8); await pop(CRIT.frog, .9, 0, .12, .1); break;
        case 'lot': say('5분만…', 1.7); Snd.tone(260, 0, .4, .03, { to: 190, w: 'triangle' }); break;
        case 'pos': say('꼭!', 1.1); hop(.8); st.puff('drop', at(0, .3, .8), 12, { sp: 1.3, g: 4, life: .6, s: .04 }); break;
        case 'mug': say('무궁화 꽃이…', 1.9); await shape(.45, q => ({ turn: lerp(1, -1, sm(0, 1, q)) })); await tm.wait(.8); await shape(.3, q => ({ turn: lerp(-1, 1, q) })); break;
        case 'ric': say('안녕하세요', 1.2); await shape(1.5, q => ({ bow: sin(q * PI) * .7 })); m.shape({ bow: 0 }); break;
        case 'pin': say('어서 오세요', 1.9); await shape(1.6, q => ({ lift: 1 - sin(q * PI * 2) ** 2 * .7 })); m.shape({ lift: 1 }); break;
        case 'per': say('깍깍!', 1.7); fly('dust', ['#ff9d3a', '#e8691c'], 3, 1.3, { g: 4, s: .08 }); await pop(CRIT.magpie, .75, .35, 1.42, .4); break;
        case 'fir': await shape(1.8, q => ({ light: Math.min(1, q * 1.5), star: Math.min(1, q * 2) })); say('반짝', 2.0); break;
        case 'wel': fly('leaf', null, 6, .4, { s: .14 }); hop(.6); say('칭칭', .9); break;
        case 'des': fly('petal', ['#ff5fa8', '#ffd23f', '#c77dff', W], 18, .5); say('활짝', .8); break;
        case 'tit': say(['윽!', '으악!', '코 막아!'][Math.floor(R() * 3)], 1.6); st.puff('dust', at(0, 1.3, .2), 7, { c: ['#c3cc4e', '#a9b84a'], sp: .6, g: -.5, drag: .8, sway: .7, life: 1.8, s: .1 * z }); break;
        case 'sil': fly('star', ['#d6f3ff', W], 14, .9, { g: 0 }); say('3만 살!', 1.2); break;
        case 'cor': say('뻥!', 1.8); Snd.pang(.5); hop(.8); fly('snow', '#fff6da', 14, 1.1, { sp: 2.4, g: 4, s: .08 * z }); break;
        case 'cok': say('영차', 1.2); hop(1); break;
        case 'lep': say('번쩍!', 2.0); fly('star', ['#9fe3ff', W], 14, .9, { g: 0 }); break;
        case 'mag': say('찰칵', 1.7); Snd.tone(1900, 0, .03, .04); await pop(FORM.dino, .42, -.9, 0, .9); break;
        case 'met': say('까꿍!', 1.9); await tw(.3, q => { b.g.scale.setScalar(b.s * Math.max(.05, 1 - q)); b.to = .05; }); b.s = .05; await tm.wait(.4); if (same()) { b.to = B.scale(3); b.hop = .6; } break;
        case 'bri': say('시원하다~', 1.6); await pop(CRIT.man, .8, .75, 0, .95); break;
        case 'zin': st.puff('drop', at(0, .3, .4), 9, { sp: .8, g: -.4, life: 1.3, s: .05 }); say('쏙!', 1.1); break;
        case 'cot': fly('dust', [W, '#eef4ff'], 9, 1, { g: -.2, sp: .7 }); say('폭신', 1.4); break;
        case 'ara': fly('star', ['#d3f7c0', '#8fe07a', W], 14, .8, { g: 0 }); say('파릇', 1.3); break;
        case 'pep': say('푸화악!', 1.4); st.puff('dust', at(0, 1, .4), 12, { c: ['#ff8a2a', '#ffd23f', '#ff4a2a'], sp: 1.6, g: -1, life: .7, s: .08 }); Snd.hiss(0, .4, .06, 700, 1800); break;
        case 'ros': say('킁킁', 1.3); fly('petal', ['#ff7f9c', '#ffd0dc'], 12, 1); break;
      }
    } finally { busy.delete(b); if (same() && b.to !== B.scale(3) && b.k === k) b.to = B.scale(3); }
  };
}
