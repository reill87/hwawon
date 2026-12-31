// 뻥튀기 화원 2막: 밤 수첩. 짝 아홉 쌍과 밤 모습 열여덟 가지, 그리고 마지막 장
import * as F from './farm.js';
import { vignette, solo } from './duo.js';
import { NIGHT } from './data2.js';
import { DUOS } from './data3.js';
import { ico } from './ui.js';

export const ALL = Object.keys(F.ITEM).length + Object.keys(F.DUO).length;
export const count = A => Object.keys(A.nt.f).length + Object.keys(A.nt.d).length;
// 물건의 낮 모습 그림은 look, 이름은 name 이 준다
export function Pages({ st, look, name, get }) {
  const pic = {}, BG = '#4a5796';
  // 그림은 수첩을 연 뒤 몇 장씩 나눠 찍는다. 한꺼번에 찍으면 휴대폰이 잠깐 멈춘다
  const img = k => `<img class="ph" alt="" data-p="${k}"${pic[k] ? ` src="${pic[k]}"` : ''}>`, drop = g => g.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
  function fill() { const E = [...document.querySelectorAll('#sheet img[data-p]')]; for (const e of E) if (!e.src && pic[e.dataset.p]) e.src = pic[e.dataset.p]; const N = [...new Set(E.filter(e => !e.src).map(e => e.dataset.p))]; if (!N.length) return; const duo = !!F.DUO[N[0]], L = N.filter(k => !!F.DUO[k] === duo).slice(0, 3).map(k => [k, duo ? vignette(k) : solo(k)]); Object.assign(pic, duo ? st.photos(L, 300, 210, { y: .82, r: 1.12, bg: BG }) : st.photos(L, 200, 176, { y: .72, r: 1.02, bg: BG })); L.forEach(x => drop(x[1])); setTimeout(fill, 40); }
  const me = () => pic.me ||= (() => { const s = st.sp, m = s.mood; s.set('happy'); s.lookY = 0; for (let i = 0; i < 40; i++) s.tick(.03, 0); const r = s.g.scale.x, u = st.photo(s.g, 300, 300, { y: .56 * r, r: .86 * r, bg: BG }); s.set(m); return u; })();
  const page = d => { const { A, S } = get(), [a, b] = F.DUO[d], D = DUOS[d];
    if (A.nt.d[d]) return `<div class="np">${img(d)}<h3>${D.name}</h3><span class="fl">${name(a)} + ${name(b)}</span><p>${D.did}.</p><p class="lf">아침에 남은 것: ${D.left}</p></div>`;
    const told = A.nt.told && A.nt.told[d]; return `<div class="np q"><div class="pp"><img alt="" src="${look(a)}"><b>+</b>${told ? `<img alt="" src="${look(b)}">` : '<i>?</i>'}</div><div><h3>${D.who} 짝은 누굴까요</h3><p>${D.hint}.</p><span class="fl">${name(a)}${S.own[a] ? '' : ' · 꾸미기에서 들일 수 있어요'}</span></div></div>`; };
  const cell = it => { const { A } = get(), on = A.nt.f[it]; return `<div class="nc ${on ? '' : 'q'}">${on ? img(it) : `<img alt="" src="${look(it)}">`}${on ? NIGHT[it][0] : `${name(it)}<small>밤에는?</small>`}</div>`; };
  const html = () => { const { A } = get(), n = Object.keys(A.nt.d).length, m = Object.keys(A.nt.f).length; const D = Object.keys(F.DUO), its = Object.values(F.DUO).flat();
    return `<p class="nh">물건 둘을 나란히 놓고 하루를 마쳐 보세요. 짝이면 밤에 같이 놀아요.</p><h4>짝 <b>${n}</b> / ${D.length}</h4>${[...D.filter(d => A.nt.d[d]).sort((a, b) => A.nt.d[b] - A.nt.d[a]), ...D.filter(d => !A.nt.d[d])].map(page).join('')}<h4>밤 모습 <b>${m}</b> / ${its.length}</h4><div class="ng">${its.map(cell).join('')}</div><h4>마지막 장</h4>${A.flags.march ? `<div class="np"><div class="five"><img class="ph" alt="" src="${me()}">${HAND}</div><h3>짝!</h3><span class="fl">허풍이 + 나</span><p>처음부터 짝이었어요.</p><button class="go wide" type="button" data-a="march">${ico('moon', 22)}행진 다시 보기</button></div>` : `<div class="np q"><div class="pp"><i>?</i></div><div><h3>아직 비어 있어요</h3><p>${count(A) >= ALL ? '하루에 손님 천 명이 오면 마지막 장이 열려요.' : '짝과 밤 모습을 다 모으면 마지막 장이 열려요.'}</p></div></div>`}`; };
  return { html, fill, me };
}
export const HAND = '<svg class="hd5" viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffcf9e" stroke="#7a4326" stroke-width="1.200" stroke-linejoin="round" d="M6.200 13.200V7a1.300 1.300 0 0 1 2.600 0V4.200a1.300 1.300 0 0 1 2.600 0V3.400a1.300 1.300 0 0 1 2.600 0v1.200a1.300 1.300 0 0 1 2.600 0v7.600l1.500-2.200c1-1.400 3-.200 2.200 1.300l-3 6.200c-1.200 2.600-2.900 4.100-5.700 4.100-3.300 0-5.400-2.300-5.400-5.600z"/><path d="M8.800 11.500V7M11.400 11V4.200M14 11.300V4.600" stroke="#7a4326" stroke-width="1.100" stroke-linecap="round" fill="none"/></svg>';
