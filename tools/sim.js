// 자동 대전으로 난이도 점검: node tools/sim.js [횟수] [전투번호 …]
const load = require('./load.js'); load(); const C = CORE, D = DATA, N = +process.argv[2] || 40, only = process.argv.slice(3).map(Number);
const clone = o => JSON.parse(JSON.stringify(o));
const MIX = { hcav: 3, guard: 2, cav: 2, bow: 2, inf: 1, pike: 1, navy: 1 };
// 이 전투 무렵의 부대: 이력을 따라 전직하고 자리를 채운다
function army(st, path) {
  const P = clone(D.PARTY); for (const s of D.STAGES) { if (s.no > st.no) break; D.muster(P, s); if (s.no < st.no) for (const m of P) { const p = D.PROMO[m.cls]; if (p && p[0] <= s.no) m.cls = p[1][path % p[1].length]; } }
  const base = [3, 5, 5, 6][st.no - 1]; for (const m of P) { if (base) m.lvl = Math.max(m.lvl, base + (st.no === 4 && m.id === 'sunce' ? 1 : 0)); const c = D.CLASS[m.cls]; if (st.no > 4) { m.troops = []; for (let i = 0; i < c.slots; i++) m.troops.push(c.hire[st.boats && c.hire.includes('navy') && i % 2 ? c.hire.indexOf('navy') : i % c.hire.length]); } m.lvl += st.no > 4 ? 1 : 0; }
  return P;
}
const onMap = st => { const ids = new Set(Object.keys(st.start)); for (const e of st.events) for (const d of e.do) if (d.spawn && d.spawn.side === 'P') ids.add(d.spawn.id); return ids; };
function run(st, party, flags, smart) {
  const S = C.newBattle(st, clone(party), flags);
  const act = (side, mode, filter) => { let a, n = 0; while (!S.over && (a = C.nextAI(S, side, filter || null, mode)) && n++ < 160) { if (a.skill) C.cast(S, a.u, a.skill.id, a.skill.x, a.skill.y); else { [a.u.x, a.u.y] = a.to; a.u.done = true; if (a.target) C.fight(S, a.u, C.byId(S, a.target)); } C.events(S, 'after'); C.judge(S); } };
  while (!S.over && S.turn < 32) for (const s of ['P', 'A', 'E']) {
    if (S.over) break; C.startPhase(S, s); C.events(S, 'phase'); if (C.judge(S)) break;
    if (s === 'P' && smart) for (const c of C.live(S).filter(u => u.side === 'P' && u.isCmd)) for (const k of ['charge', 'gale', 'laststand']) if (C.skillsOf(c).includes(k) && c.mp >= D.SKILL[k].c + 6 && !c.done && C.troopsOf(S, c).filter(t => C.live(S).some(v => v.side === 'E' && C.dist(t, v) <= 6)).length >= 3) { C.cast(S, c, k); break; }
    if (s === 'P') for (const u of C.live(S)) if (u.side === 'P' && u.isCmd) u.ai = 'near';
    if (s === 'P' && st.bare && S.turn < 4) for (const id of st.bare) { const u = C.byId(S, id); if (!u || u.hp <= 0 || u.done) continue; let b = null, m = -1; for (const n of C.reach(S, u).values()) if (n.stop) { const f = C.live(S).filter(v => v.side === 'E').reduce((a, v) => Math.min(a, C.dist(n, v)), 99) + C.ter(S, n.x, n.y).def / 20 - n.x * .3; if (f > m) { m = f; b = n; } } u.x = b.x; u.y = b.y; u.done = true; }
    act(s, s === 'P' ? (S.win.turns ? 'hold4' : 'near') : null); if (s === 'E') S.turn++;
  }
  const P = S.units.filter(u => u.side === 'P');
  return { win: S.over === 'win', turn: S.turn, kills: S.kills, left: P.filter(u => u.hp > 0).length / P.length, dead: st.loseIf.dead.filter(i => { const u = C.byId(S, i); return u && u.hp <= 0; }).join() || Object.keys(S.flags).filter(f => ['lost', 'escaped'].includes(f)).join() || S.over || '시간', fl: S.flags };
}
for (const st of D.STAGES) {
  if (only.length && !only.includes(st.no)) continue; const out = [];
  for (const path of [0, 1]) { const P = army(st, path), ids = onMap(st), cost = P.filter(m => ids.has(m.id) && !(st.bare || []).includes(m.id)).reduce((s, m) => s + m.troops.slice(0, st.cap || 9).reduce((a, k) => a + D.TROOP[k].cost, 0), 0);
    const r = Array.from({ length: N }, () => run(st, P, {}, 1)), av = f => r.reduce((s, x) => s + f(x), 0) / N, why = {}; r.filter(x => !x.win).forEach(x => why[x.dead] = (why[x.dead] || 0) + 1);
    out.push(`${(av(x => x.win) * 100).toFixed(0).padStart(3)}% ${av(x => x.turn).toFixed(1)}턴 잔존${av(x => x.left).toFixed(2)} ${JSON.stringify(why)} 비용${cost} 수입${Math.round(st.reward + av(x => x.kills) * 3)}`); }
  console.log(String(st.no).padStart(2), st.title.padEnd(12), out.join('  |  '));
}
