// 뻥튀기 화원: 저장. 이 기기에 저장하고, 로그인한 사람은 자기만 보는 저장 공간에도 둔다. 온라인이 없어도 그대로 돈다
export const Store = (() => {
  const KEY = 'bbung-garden-1';
  let G = null, C = null, timer = 0, busy = false, again = false, had = false, loadedAt = 0;
  const len = g => g ? (g.day || 0) + ['farm', 'val', 'sea', 'kor', 'earth', 'age', 'star'].reduce((a, k) => a + (g[k] ? g[k].day : 0), 0) : 0, pack = () => ({ at: G.at || 0, n: len(G), s: JSON.stringify(G) });
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch { } };
  function load() { try { const g = JSON.parse(localStorage.getItem(KEY)); if (g && g.v === 1) { had = true; loadedAt = g.at || 0; return G = g; } } catch { } return null; }
  function save(g) { if (C && C.hold) return; G = g; if (!C || !C.wait) G.at = Date.now(); keep(); if (C && !C.wait) { clearTimeout(timer); timer = setTimeout(push, 1200); } }   // 온라인 판을 읽기 전에는 저장한 때를 바꾸지 않는다
  async function push() { if (!C || C.wait || !G) return; if (busy) { again = true; return; } busy = true; try { await C.doc.set(pack()); } catch { } busy = false; if (again) { again = false; push(); } }
  // 온라인 판으로 갈아탄다. 이야기 도중이면 끝날 때까지 기다리고, 그동안은 아무것도 적지 않는다
  let swapIn = () => true; const take = X => { X.hold = true; if (swapIn(G)) { X.hold = false; keep(); } };
  // 온라인 판과 견준다. 더 오래 한 판이 밀려나면 버리지 않고 garden_old 에 둔다
  async function link(get, swap) {
    swapIn = swap; try {
      const c = window.claude; if (!c || !c.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
      const X = { doc: db.doc(`data/users/${id}/garden`), old: db.doc(`data/users/${id}/garden_old`), wait: true }; C = X; const snap = await X.doc.get(); G = G || get();
      if (!snap.exists && snap.metadata && snap.metadata.fromCache) { C = null; return; }                       // 있는지 없는지 확실할 때만 저장한다
      if (snap.exists) { const d = snap.data();
        if (!had || d.at > loadedAt) { if (had && G && len(G) > d.n) X.old.set(pack()).catch(() => { }); G = JSON.parse(d.s); had = true; X.wait = false; take(X); }
        else { if (G && d.n > len(G)) X.old.set({ at: d.at, n: d.n, s: d.s }).catch(() => { }); X.wait = false; push(); }
      } else { X.wait = false; if (G && had) push(); }
      document.addEventListener('visibilitychange', async () => { if (document.hidden) { clearTimeout(timer); push(); return; } try { const q = await X.doc.get(); if (q.exists && q.data().at > ((G && G.at) || 0)) { G = JSON.parse(q.data().s); take(X); } } catch { } });
    } catch { C = null; }
  }
  return { load, save, link, push, took() { if (C) { C.hold = false; keep(); } }, mark() { had = true; }, get online() { return !!C && !C.wait; }, KEY };
})();
