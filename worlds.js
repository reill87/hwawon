// 뻥튀기 화원 3막부터: 판 여섯의 생김새와 숫자. 골짜기, 바다, 우리나라, 지구, 시간, 우주
const PI = Math.PI, cos = Math.cos, sin = Math.sin;
// pat: 처음, 한 번 더, 두 번 더 부풀릴 때 바라는 것 · v: 칸 하나가 부르는 손님 · pw: 핀 칸을 밟으면(거대해지면 밤마다) 쓰는 힘
const near8 = (T, f) => T.forEach((t, i) => { t.nb = T.map((q, j) => j).filter(j => j !== i && f(t, T[j])); });

function valley() {
  const T = []; for (let l = 0; l < 6; l++) for (let j = 0; j < 4; j++) { const lc = l % 2, lr = Math.floor(l / 2), c = lc * 2 + j % 2, r = lr * 2 + Math.floor(j / 2); T.push({ l, c, r, u: c - 1.5 + (lc ? .16 : -.16), v: r + lr * .14 }); }
  near8(T, (a, b) => Math.abs(a.c - b.c) <= 1 && Math.abs(a.r - b.r) <= 1); T.forEach((t, i) => { t.row = T.map((_, j) => j).filter(j => T[j].r === t.r); t.col = T.map((_, j) => j).filter(j => T[j].c === t.c); });
  const pads = [...Array(5)].map((_, k) => ({ u: 0, v: k + .5 + Math.floor((k + 1) / 2) * .14, r: k }));
  return { tiles: T, pads, cross: (a, b) => { const p = T[a], q = T[b]; return Math.abs(p.r - q.r) === 1 && Math.min(p.c, q.c) === 1 && Math.max(p.c, q.c) === 2 ? Math.min(p.r, q.r) : -1; }, inside: () => [], beside: k => [k - 1, k + 1].filter(j => j >= 0 && j < 5) };
}
function atolls() {
  const A = [[-1.62, .95, 5, .3], [1.52, .62, 4, .78], [-1.5, 3.42, 4, .78], [1.66, 3.2, 5, -.3], [-1.62, 5.95, 5, .3], [1.55, 5.72, 4, .78]], T = []; A.forEach(([x, y, n, o], l) => { for (let j = 0; j < n; j++) { const a = o + j / n * PI * 2; T.push({ l, j, u: x + sin(a) * (n === 5 ? 1.06 : 1.02), v: y - cos(a) * .98 }); } });
  const D = (a, b) => Math.hypot(a.u - b.u, a.v - b.v); near8(T, (a, b) => a.l === b.l ? D(a, b) < 1.55 : D(a, b) < 1.32); T.forEach((t, i) => { const f = g => T.map((_, j) => j).filter(j => g(T[j])); t.row = f(q => Math.floor(q.l / 2) === Math.floor(t.l / 2)); t.col = f(q => q.l % 2 === t.l % 2); });
  const pads = A.map(([u, v], l) => ({ u, v, l }));
  return { tiles: T, pads, rings: A, cross: () => -1, inside: P => A.map((_, l) => l).filter(l => T.every((t, i) => t.l !== l || P.includes(i))), beside: k => [k % 2 ? k - 1 : k + 1, k - 2, k + 2].filter(j => j >= 0 && j < 6) };
}
// 우리나라: 여섯 지방에 다섯 칸씩. x 는 동서, z 는 남북(아래가 남쪽)
export const KOR = [[[-2.15, -4.35], [-.95, -4.75], [-2.3, -3.05], [-1.05, -3.35], [-1.75, -1.85]], [[.35, -5.2], [1.6, -5.35], [.3, -3.85], [1.55, -4.0], [2.35, -2.75]], [[-2.7, -.6], [-1.45, -.55], [-.2, -1.35], [-2.2, .75], [-.85, .75]], [[1.15, -1.7], [2.6, -1.3], [1.05, -.3], [2.35, .1], [1.55, 1.15]], [[-2.45, 2.15], [-1.15, 2.1], [.15, 1.75], [-2.15, 3.45], [-.8, 3.45]], [[-1.35, 5.0], [-.2, 5.6], [-.6, 6.75], [-2.1, 6.75], [-2.5, 5.6]]];
function korea() {
  const T = []; KOR.forEach((L, l) => L.forEach(([u, v], j) => T.push({ l, j, u, v }))); const D = (a, b) => Math.hypot(a.u - b.u, a.v - b.v);
  near8(T, (a, b) => a.l === b.l ? D(a, b) < (a.l === 5 ? 1.75 : 1.72) : D(a, b) < 1.66); T.forEach(t => { const f = g => T.map((_, j) => j).filter(j => g(T[j])); t.row = f(q => q.l === t.l || Math.abs(q.v - t.v) < .5); t.col = f(q => (q.u > .1) === (t.u > .1) && (t.l !== 5 || q.l > 3)); });
  const pads = [[-.36, -4.05], [1.75, -2.25], [-2.05, -1.22], [.46, -1.12], [.86, 1.62], [-1.12, 4.25]].map(([u, v]) => ({ u, v })), hit = (a, b, p) => { const dx = b.u - a.u, dy = b.v - a.v, t = Math.max(0, Math.min(1, ((p.u - a.u) * dx + (p.v - a.v) * dy) / (dx * dx + dy * dy))); return Math.hypot(a.u + dx * t - p.u, a.v + dy * t - p.v); };
  return { tiles: T, pads, cross: (a, b) => { let k = -1, m = .52; pads.forEach((p, i) => { const d = hit(T[a], T[b], p); if (d < m) { m = d; k = i; } }); return k; }, inside: P => pads.map((p, k) => k).filter(k => { let c = 0; for (let i = 0; i < P.length; i++) { const a = T[P[i]], b = T[P[(i + 1) % P.length]], p = pads[k]; if ((a.v > p.v) !== (b.v > p.v) && p.u < (b.u - a.u) * (p.v - a.v) / (b.v - a.v) + a.u) c ^= 1; } return c; }), beside: k => pads.map((p, j) => [Math.hypot(p.u - pads[k].u, p.v - pads[k].v), j]).filter(x => x[1] !== k).sort((a, b) => a[0] - b[0]).slice(0, 2).map(x => x[1]) };
}
// 시간: 커다란 나무 밑동의 나이테. 여섯 시대로 나뉘고 안쪽 고리 6, 가운데 12, 바깥 18칸. a 는 위에서부터 시계 방향
export const RING = [1.02, 1.98, 2.92], OVAL = 1.5;
function rings() {
  const T = []; for (let l = 0; l < 6; l++) for (const [r, L] of [[0, [30]], [1, [15, 45]], [2, [10, 30, 50]]]) for (const d of L) { const a = (l * 60 + d) * PI / 180; T.push({ l, r, a, u: sin(a) * RING[r], v: -cos(a) * RING[r] }); }
  const D = (a, b) => Math.hypot(a.u - b.u, a.v - b.v); near8(T, (a, b) => D(a, b) < (a.r === b.r ? 1.15 : 1.24)); T.forEach(t => { const f = g => T.map((_, j) => j).filter(j => g(T[j])); t.row = f(q => q.r === t.r); t.col = f(q => q.l === t.l || q.l === (t.l + 3) % 6); });
  const pads = [...Array(6)].map((_, k) => { const a = k * PI / 3; return { u: sin(a) * 2.42, v: -cos(a) * 2.42, a }; });                          // 시대와 시대 사이에 선다. k 는 k-1 과 k 사이
  return { tiles: T, pads, cross: (a, b) => { const p = T[a], q = T[b]; if (p.l === q.l || (p.r < 1 && q.r < 1)) return -1; return (p.l + 1) % 6 === q.l ? q.l : (q.l + 1) % 6 === p.l ? p.l : -1; }, inside: () => [], beside: k => [(k + 1) % 6, (k + 5) % 6] };
}
export const LON = 9, LAT = [46, 16, -14, -44];
function globe() {
  const T = []; for (let r = 0; r < 4; r++) for (let c = 0; c < LON; c++) T.push({ l: Math.floor(r / 2) * 3 + Math.floor(c / 3), c, r, u: c, v: r }); const dc = (a, b) => { const d = Math.abs(a - b); return Math.min(d, LON - d); };
  near8(T, (a, b) => dc(a.c, b.c) <= 1 && Math.abs(a.r - b.r) <= 1); T.forEach(t => { const f = g => T.map((_, j) => j).filter(j => g(T[j])); t.row = f(q => q.r === t.r); t.col = f(q => q.c === t.c); });
  const pads = [...Array(6)].map((_, k) => ({ u: (k % 3) * 3 + 2.5, v: k > 2 ? 2.5 : .5, r: k > 2 ? 2.5 : .5 }));                  // 땅과 땅 사이에 선다
  return { tiles: T, pads, cross: (a, b) => { const p = T[a], q = T[b]; if (Math.abs(p.r - q.r) !== 1 || dc(p.c, q.c) !== 1) return -1; const r = Math.min(p.r, q.r) + .5, m = Math.abs(p.c - q.c) > 1 ? LON - .5 : Math.min(p.c, q.c) + .5; return pads.findIndex(d => d.r === r && Math.abs((d.u - m + LON * 1.5) % LON - LON / 2) < .6); }, inside: () => [], d2: (t, p) => { const d = Math.abs(t.u - p.u) % LON; return Math.min(d, LON - d) ** 2 + (t.v - p.v) ** 2; }, beside: k => [(k % 3 + 1) % 3 + (k > 2 ? 3 : 0), (k % 3 + 2) % 3 + (k > 2 ? 3 : 0), (k + 3) % 6] };
}
function stars() {
  const A = [[-1.45, .7, .74], [1.5, .3, .62], [.1, 2.35, .8], [-1.72, 3.95, .64], [1.62, 3.75, .74], [-.1, 5.6, .7]], T = []; A.forEach(([x, y, r], l) => { for (let j = 0; j < 5; j++) { const a = .3 * (l % 3) + j / 5 * PI * 2; T.push({ l, j, a, u: x + sin(a) * (r + .3), v: y - cos(a) * (r + .3) }); } });
  near8(T, (a, b) => a.l === b.l ? true : Math.hypot(a.u - b.u, a.v - b.v) < 1.25); T.forEach(t => { const f = g => T.map((_, j) => j).filter(j => g(T[j])); t.row = f(q => q.l === t.l); t.col = f(q => (A[q.l][0] > .5 ? 2 : A[q.l][0] < -.5 ? 0 : 1) === (A[t.l][0] > .5 ? 2 : A[t.l][0] < -.5 ? 0 : 1)); });
  const pads = [[.0, .75], [2.35, 1.95], [-1.35, 2.3], [.02, 4.0], [-1.85, 5.5], [1.75, 5.55]].map(([u, v]) => ({ u, v })), X = (a, b, c, d) => { const o = (p, q, r) => (q.u - p.u) * (r.v - p.v) - (q.v - p.v) * (r.u - p.u); return o(a, b, c) * o(a, b, d) < -1e-6 && o(c, d, a) * o(c, d, b) < -1e-6; };
  return { tiles: T, pads, cross: () => -1, inside: P => A.map((_, l) => l).filter(l => T.every((t, i) => t.l !== l || P.includes(i))).slice(0, 2), ok: (P, i) => { const e = T[i], s = T[P[P.length - 1]]; for (let q = 0; q < P.length - 2; q++) if (X(T[P[q]], T[P[q + 1]], s, e)) return false; return true; }, beside: k => pads.map((p, j) => [Math.hypot(p.u - pads[k].u, p.v - pads[k].v), j]).filter(x => x[1] !== k).sort((a, b) => a[0] - b[0]).slice(0, 2).map(x => x[1]), planets: A };
}

export const WORLDS = {
  val: { id: 'val', ...valley(), hands: 4, reach: 7, from: 1083, goal: 10000, rate: 420, pet: 1, first: 4, dream: 3, lots: 6, land: [40, 160, 280, 420, 600],
    FK: {
      dan: { pat: ['WS', 'WSWS', 'WSMWS'], v: 6, pw: { a: 'far', n: 1 } }, oak: { pat: ['WSMWSM', 'WMSWSMW', 'SWMWSWMS'], v: 10, pw: { a: 'far', n: 2 } }, gin: { pat: ['SWMSWMS', 'SMWSMWSM', 'MSWMSWMSW'], v: 17, pw: { a: 'near', w: 'M' } },
      bao: { pat: ['SSWSWSM', 'WSSWSMSW', 'SWSSWSNSM'], v: 27, pw: { a: 'near2', w: 'W' } }, asp: { pat: ['WWSWMWS', 'WSWWMWSM', 'SWWMWSWMW'], v: 45, pw: { a: 'col' } }, seq: { pat: ['SFWSMFSW', 'FSWMFSWFS', 'SFWMSFWMSF'], v: 73, pw: { a: 'row' } },
    }, order: ['oak', 'gin', 'bao', 'asp', 'seq'], step: [[0, 'oak'], [1370, 'gin'], [1820, 'bao'], [2510, 'asp'], [3550, 'seq']], gx: 1.32, grow: [70, 230], puff: 1.6, ups: { hand: [900], reach: [240, 560] } },
  sea: { id: 'sea', ...atolls(), loop: true, hands: 4, reach: 8, from: 1e4, goal: 1e6, rate: 3000, pet: 4, first: 4, dream: 4, lots: 6, land: [250, 900, 1600, 2600, 3800],
    FK: {
      dan: { pat: ['WS', 'WSWS', 'WSMWS'], v: 420, pw: { a: 'far', n: 1 } }, coc: { pat: ['STWSTW', 'WTSWTST', 'STWSTWST'], v: 900, pw: { a: 'far', n: 2 } }, man: { pat: ['TWMTWMT', 'WTMWTMTW', 'TMWTWMTWM'], v: 1950, pw: { a: 'near', w: '*' } },
      vic: { pat: ['WSNWMWS', 'SWWNSWMW', 'WSWMNSWWM'], v: 4300, pw: { a: 'jump' } }, lot: { pat: ['WMSWSMW', 'MWSNWSMW', 'WSMWSNWMS'], v: 9300, pw: { a: 'mix' } }, pos: { pat: ['TWTSWTWM', 'WTTSWTMTW', 'TWTSTWTWSM'], v: 20000, pw: { a: 'row' } },
    }, order: ['coc', 'man', 'vic', 'lot', 'pos'], step: [[0, 'coc'], [24000, 'man'], [52000, 'vic'], [120000, 'lot'], [280000, 'pos']], gx: 1.55, grow: [250, 800], puff: 9, ups: { hand: [5200], reach: [1300, 3200] } },
  kor: { id: 'kor', ...korea(), loop: true, season: ['W', 'S', 'M', 'I'], hands: 5, reach: 9, from: 1e6, goal: 5.1e7, rate: 9000, pet: 10, first: 0, dream: 5, lots: 6, land: [380, 950, 1700, 3000, 4800], region: ['경기', '강원', '충청', '경상', '전라', '제주'],
    FK: {
      dan: { pat: ['WS', 'WSMS', 'WSMIW'], v: 3900, pw: { a: 'far', n: 2 }, home: 1 }, mug: { pat: ['SWSMSI', 'WSSMSWI', 'SMSWSISW'], v: 9700, pw: { a: 'near' }, home: 0 }, ric: { pat: ['WWSMSM', 'WSWMSMS', 'WMSWSMSW'], v: 2.4e4, pw: { a: 'row' }, home: 4 },
      pin: { pat: ['ISWMIS', 'SIMWISW', 'IMSWISWI'], v: 6.6e4, pw: { a: 'far', n: 3 }, home: 2 }, per: { pat: ['SMWSMI', 'MSIWSMS', 'SMWSIMSM'], v: 1.8e5, pw: { a: 'col' }, home: 3 }, fir: { pat: ['IIWSIM', 'IWIMSIS', 'SIIWIMIS'], v: 4.5e5, pw: { a: 'all', w: 'I' }, home: 5 },
    }, order: ['mug', 'ric', 'pin', 'per', 'fir'], step: [[0, 'mug'], [1.22e6, 'ric'], [1.91e6, 'pin'], [3.57e6, 'per'], [7.46e6, 'fir']], gx: 1.75, grow: [420, 1250], puff: 24, ups: { hand: [11000], reach: [2400, 8000] } },
  earth: { id: 'earth', ...globe(), loop: true, hands: 5, reach: 10, from: 5.1e7, goal: 83e8, rate: 22000, pet: 25, first: 1, dream: 6, lots: 6, land: [900, 2000, 4200, 8000, 13000], region: ['북아메리카', '유럽', '시베리아', '남아메리카', '아프리카', '동남아시아'],
    FK: {
      dan: { pat: ['WS', 'WSWS', 'WSMWS'], v: 2.9e5, pw: { a: 'far', n: 2 }, home: 1 }, wel: { pat: ['SSWSWS', 'SWSSWSW', 'SSWSWSWS'], v: 8e5, pw: { a: 'row' }, home: 4 }, des: { pat: ['SSNSWSW', 'SNSSWWSW', 'SSNSWSWSW'], v: 2.7e6, pw: { a: 'all', w: 'W' }, home: 3 },
      tit: { pat: ['MWMSWMW', 'WMMSWMWM', 'MWMWSMWMS'], v: 9.8e6, pw: { a: 'near2' }, home: 5 }, sil: { pat: ['IINSWIS', 'INISWSIW', 'IIWNSISIW'], v: 3.2e7, pw: { a: 'hand' }, home: 2 }, cor: { pat: ['SWMSFWFS', 'WSMFSWFSF', 'SWFMSFWSFW'], v: 9.8e7, pw: { a: 'far', n: 4 }, home: 0 },
    }, order: ['wel', 'des', 'tit', 'sil', 'cor'], step: [[0, 'wel'], [6.26e7, 'des'], [1.05e8, 'tit'], [2.6e8, 'sil'], [7.08e8, 'cor']], gx: 2.05, grow: [420, 1300], puff: 44, ups: { hand: [18000], reach: [4200, 13000] } },
  age: { id: 'age', ...rings(), loop: true, echo: true, hands: 5, reach: 11, from: 83e8, goal: 1.17e11, rate: 60000, pet: 60, first: 3, dream: 6, lots: 6, land: [3000, 6500, 11000, 17000, 26000], region: ['4억 년 전', '3억 년 전', '1억 년 전', '5천만 년 전', '5천 년 전', '오늘'],
    FK: {
      dan: { pat: ['WS', 'WSWS', 'WSMWS'], v: 1.4e7, pw: { a: 'far', n: 2 }, home: 5 }, cok: { pat: ['TWTWSW', 'WTTWSWT', 'TWTSWTWS'], v: 4e7, pw: { a: 'near' }, home: 0 }, lep: { pat: ['WMTWMFS', 'MWMTWSMF', 'WMFWMTWFS'], v: 1e8, pw: { a: 'row', w: 'M' }, home: 1 },
      mag: { pat: ['SWNSMWM', 'WSMNWSWM', 'SMWNSWMSW'], v: 2.6e8, pw: { a: 'near2', w: 'S' }, home: 2 }, met: { pat: ['WTSMWTS', 'SWTMWSTM', 'WTMSWTMST'], v: 5.9e8, pw: { a: 'col' }, home: 3 }, bri: { pat: ['IMISMIW', 'SIMIWIMI', 'IMSINIMIW'], v: 1.2e9, pw: { a: 'far', n: 5 }, home: 4 },
    }, order: ['cok', 'lep', 'mag', 'met', 'bri'], step: [[0, 'cok'], [9.12e9, 'lep'], [1.11e10, 'mag'], [1.58e10, 'met'], [2.67e10, 'bri']], gx: 1.7, grow: [2600, 7600], puff: 170, ups: { hand: [60000], reach: [14000, 42000] } },
  star: { id: 'star', ...stars(), loop: true, free: true, hands: 5, reach: 12, from: 1.17e11, goal: 1e12, rate: 200000, pet: 200, first: 5, dream: 5, lots: 6, land: [20000, 42000, 70000, 110000, 160000],
    FK: {
      dan: { pat: ['WS', 'WSLS', 'WSLSW'], v: 1e8, pw: { a: 'far', n: 2 } }, zin: { pat: ['WLSWLM', 'LWSLMSW', 'WLSWLSML'], v: 3.2e8, pw: { a: 'near' } }, cot: { pat: ['SLWSNLW', 'LSWNLSWL', 'SLWLSNWLS'], v: 7.6e8, pw: { a: 'all', w: 'S' } },
      ara: { pat: ['MLWLSWL', 'LMWLSLWM', 'MLWLSMLWS'], v: 1.5e9, pw: { a: 'all', w: 'L' } }, pep: { pat: ['SWLMSWLS', 'WSLMLSWL', 'SLWMSLWLS'], v: 2.9e9, pw: { a: 'row' } }, ros: { pat: ['LSWLMLSW', 'SLWLMLSWL', 'LSLWLMLSWS'], v: 5e9, pw: { a: 'col' } },
    }, order: ['zin', 'cot', 'ara', 'pep', 'ros'], step: [[0, 'zin'], [1.23e11, 'cot'], [1.38e11, 'ara'], [1.72e11, 'pep'], [2.3e11, 'ros']], gx: 1.65, grow: [12000, 34000], puff: 620, ups: { hand: [260000], reach: [90000] } },
};
for (const W of Object.values(WORLDS)) W.lots = [...Array(W.lots)].map((_, l) => ({ l }));
export const CHAIN = ['val', 'sea', 'kor', 'earth', 'age', 'star'];
