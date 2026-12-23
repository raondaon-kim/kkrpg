// 자동 대전으로 난이도 점검: node tools/sim.js [횟수]
require('../data.js'); require('../core.js');
const C = CORE, D = DATA, N = +process.argv[2] || 200;
const clone = o => JSON.parse(JSON.stringify(o));
function run(stage, party, flags, smart) {
  const S = C.newBattle(stage, clone(party), flags), p = id => C.byId(S, id);
  const act = (side, mode, filter) => {
    let a, n = 0;
    while (!S.over && (a = C.nextAI(S, side, filter || null, mode)) && n++ < 150) {
      if (a.skill) C.cast(S, a.u, a.skill.id, a.skill.x, a.skill.y);
      else { [a.u.x, a.u.y] = a.to; a.u.done = true; if (a.target) C.fight(S, a.u, C.byId(S, a.target)); }
      C.events(S, 'after'); C.judge(S);
    }
  };
  while (!S.over && S.turn < 30) for (const s of ['P', 'A', 'E']) {
    if (S.over) break; C.startPhase(S, s); C.events(S, 'phase'); if (C.judge(S)) break;
    if (s === 'P' && smart) for (const c of C.live(S).filter(u => u.side === 'P' && u.isCmd && C.skillsOf(u).includes('charge') && u.mp >= 12)) // 돌격북은 교전 직전에만
      if (C.troopsOf(S, c).filter(t => C.live(S).some(v => v.side === 'E' && C.dist(t, v) <= 6)).length >= 3) C.cast(S, c, 'charge');
    act(s, s === 'P' ? 'near' : null); if (s === 'E') S.turn++;
  }
  return { win: S.over === 'win', turn: S.turn, lv: stage.party.map(i => p(i).lvl), left: C.live(S).filter(u => u.side === 'P').length, tot: S.units.filter(u => u.side === 'P').length, flags: S.flags, dead: stage.loseIf.dead.filter(i => p(i) && p(i).hp <= 0).join() || (S.flags.lost ? '본영' : S.over || '시간') };
}
function rep(name, stage, party, flags = {}) {
  for (const smart of [0, 1]) {
    const r = Array.from({ length: N }, () => run(stage, party, flags, smart)), av = f => (r.reduce((s, x) => s + f(x), 0) / N).toFixed(2), why = {};
    r.filter(x => !x.win).forEach(x => why[x.dead] = (why[x.dead] || 0) + 1);
    console.log((name + (smart ? ' [돌격북 사용]' : ' [단순]')).padEnd(26), '승률', av(x => x.win), '턴', av(x => x.turn), 'Lv', stage.party.map((i, k) => i + av(x => x.lv[k])).join(' '), '잔존', av(x => x.left / x.tot), '태사자', av(x => !!x.flags.taishi), JSON.stringify(why));
  }
}
const P = D.PARTY, set = o => P.map(m => ({ ...m, ...(o[m.id] || {}) }));
rep('1 양인', D.STAGES[0], P);
rep('2 현산', D.STAGES[1], set({ sunjian: { lvl: 6 }, huanggai: { lvl: 5 }, chengpu: { lvl: 5 } }));
rep('3 우저', D.STAGES[2], set({ sunce: { lvl: 5 }, zhouyu: { lvl: 5 }, huanggai: { lvl: 6 } }));
rep('3 우저+여범', D.STAGES[2], set({ sunce: { lvl: 5 }, zhouyu: { lvl: 5 }, huanggai: { lvl: 6 } }), { fleet: true });
rep('4 신정 소패왕', D.STAGES[3], set({ sunce: { lvl: 7, cls: 'conqueror', troops: ['hcav', 'cav', 'cav', 'inf', 'inf'] }, zhouyu: { lvl: 6, cls: 'admiral', troops: ['guard', 'bow', 'bow', 'navy'] }, chengpu: { lvl: 6 }, huanggai: { lvl: 7 } }));
rep('4 신정 깃발', D.STAGES[3], set({ sunce: { lvl: 7, cls: 'banner', troops: ['cav', 'cav', 'guard', 'guard', 'bow'] }, zhouyu: { lvl: 6, cls: 'sage', troops: ['inf', 'bow', 'bow', 'inf'] }, chengpu: { lvl: 6 }, huanggai: { lvl: 7 } }));
