// 자동 대전 두 가지. simple: 가까운 적부터 치는 초보, smart: 힘을 모으고 장수를 지키며 책략을 쓰는 사람에 가까운 상대
const C = CORE, D = DATA;
const E_ = S => C.live(S).filter(u => u.side === 'E');
function exec(S, a) {
  if (a.skill) C.cast(S, a.u, a.skill.id, a.skill.x, a.skill.y);
  else { [a.u.x, a.u.y] = a.to; a.u.done = true; const t = a.target && C.byId(S, a.target); if (t && t.hp > 0) C.fight(S, a.u, t); }
  C.events(S, 'after'); C.judge(S);
}
function ai(S, side, mode) { let a, n = 0; while (!S.over && (a = C.nextAI(S, side, null, mode)) && n++ < 200) exec(S, a); }
function simple(S) {
  for (const c of C.live(S).filter(u => u.side === 'P' && u.isCmd)) for (const k of ['charge', 'gale', 'laststand']) if (C.skillsOf(c).includes(k) && c.mp >= D.SKILL[k].c + 6 && !c.done && C.troopsOf(S, c).filter(t => E_(S).some(v => C.dist(t, v) <= 6)).length >= 3) { C.cast(S, c, k); break; }
  for (const u of C.live(S)) if (u.side === 'P' && u.isCmd) u.ai = 'near';
  ai(S, 'P', S.win.turns ? 'hold4' : 'near');
}
function goalOf(S, u) {
  const w = S.win; if (w.seize) return C.camp(S, u); if (w.exit) return u.id === w.exit[0] ? { x: w.exit[1], y: w.exit[2] } : C.nearest(S, u);
  if (w.turns) return null;
  if (w.kill) { const k = C.nearest(S, u, v => w.kill.includes(v.id)); if (k) return k; if (S.stage.events.some(e => e.on === 'C' && !S.fired[e.id])) return C.camp(S, u); }
  const f = S.stage.events.find(e => !S.fired[e.id] && e.box && e.do.some(d => d.goal)); if (f && w.kill && w.kill[0] === 'none') return { x: (f.box[0] + f.box[2]) >> 1, y: (f.box[1] + f.box[3]) >> 1 };
  return w.kill && w.kill[0] === 'none' ? null : C.nearest(S, u);
}
function smart(S) {
  const key = new Set(S.loseIf.dead), near = r => t => E_(S).some(v => C.dist(t, v) <= r); let n = 0;
  const exp = new Map(), harm = (e, u) => { const k = e.id + u.id; if (!exp.has(k)) exp.set(k, C.forecast(S, e, u, e.x, e.y).dealt || e.hp * .3); return exp.get(k); };
  const threat = (u, p) => { const l = []; for (const e of E_(S)) { const i = C.info(e), r = i.mv + (i.rng || 1); if (C.dist(e, p) <= r) { const c = C.cmdOf(S, e); l.push(harm(e, u) * (c && c.ai === 'still' && C.dist(e, p) > 2 ? 0 : c && !C.awake(S, c) ? .4 : 1)); } } let m = 0; for (const e of E_(S)) if (e.isCmd && C.awake(S, e)) for (const k of C.skillsOf(e)) { const s = D.SKILL[k]; if (s.pow && e.mp + 2 >= s.c && C.dist(e, p) <= (e.ai === 'still' ? 0 : C.info(e).mv * .7) + (s.r || 0) + (s.rad || 0)) { m += C.spell(S, e, k, u) * .8; break; } }
    return l.sort((a, b) => b - a).slice(0, 4).reduce((a, b, i) => a + b * [1, .9, .7, .5][i], 0) * .85 * (1 - C.ter(S, p.x, p.y).def / 120) + m; };
  // 지키는 전투에서는 맡은 본영을 멀리 떠나지 않는다
  if (S.win.turns && S.loseIf.flag && !S.home) { S.home = {}; for (const c of C.live(S)) if (c.side === 'P' && c.isCmd) S.home[c.id] = C.camp(S, c); }
  const home = u => S.home && S.home[u.isCmd ? u.id : u.cmd], away = (u, p) => { const h = home(u); return h ? Math.max(0, C.dist(p, h) - 3) * 7 : 0; }, sitter = new Set(); if (S.home) for (const h of new Map(Object.values(S.home).map(h => [h.x + ',' + h.y, h])).values()) { const on = C.at(S, h.x, h.y), g = on && on.side !== 'E' ? on : C.live(S).filter(u => u.side === 'P' && !u.isCmd).sort((a, b) => C.dist(a, h) - C.dist(b, h))[0]; if (g) { sitter.add(g.id); g.sit = h; } }
  // 돌격북처럼 부대를 북돋우는 책략은 공격보다 먼저
  for (const c of C.live(S).filter(u => u.side === 'P' && u.isCmd)) {
    const sk = C.skillsOf(c), T = C.troopsOf(S, c).filter(t => C.dist(t, c) <= C.radius(c) && !t.done), hot = T.filter(t => E_(S).some(v => C.dist(t, v) <= C.info(t).mv)).length;
    const k = ['laststand', 'gale', 'charge'].find(k => sk.includes(k) && c.mp >= D.SKILL[k].c); if (k && hot >= 3) C.cast(S, c, k);
  }
  while (!S.over && n++ < 220) {
    const todo = C.live(S).filter(u => u.side === 'P' && !u.done); if (!todo.length) break;
    let best = null, bs = 0;
    for (const c of todo) if (c.isCmd) { const k = C.pickSkill(S, c); if (k) { best = { u: c, skill: k }; bs = 1e9; break; } }
    if (!best) for (const u of todo) {
      const R = [...C.reach(S, u).values()].filter(p => p.stop), care = u.isCmd ? key.has(u.id) ? 26 : 15 : 6;
      const aim = E_(S).filter(e => C.dist(u, e) <= C.info(u).mv + (C.info(u).rng || 1) + 1); if (!aim.length) continue;
      for (const p of R) for (const t of C.targets(S, u, p.x, p.y)) {
        const f = C.forecast(S, u, t, p.x, p.y), kill = f.dealt >= t.hp - .4, left = u.hp - f.taken;
        let v = f.dealt * 10 - f.taken * care + (kill ? 26 : 0) + (10 - t.hp) * 1.2;
        if (t.isCmd) v += f.dealt * 9 + (kill ? 40 + C.troopsOf(S, t).length * 14 : 0) + (S.win.kill && S.win.kill.includes(t.id) ? 12 : 0);
        const th = threat(u, p); v -= Math.min(th, left) * (u.isCmd ? 7 : 1.6); if (u.isCmd && th + f.taken > u.hp * (key.has(u.id) ? .5 : .9)) v -= key.has(u.id) ? 260 : 60;
        if (!u.isCmd) { const c = C.cmdOf(S, u); if (c && c.hp > 0) v += C.dist(p, c) <= C.radius(c) ? 5 : -4; }
        v -= away(u, p); if (sitter.has(u.id) && u.sit && (p.x !== u.sit.x || p.y !== u.sit.y)) v -= 500;
        if (v > bs) { bs = v; best = { u, to: [p.x, p.y], target: t.id }; }
      }
    }
    if (best) { exec(S, best); exp.clear(); continue; }
    // 칠 상대가 없으면 자리를 잡는다. 병사가 먼저, 장수는 뒤따른다
    const u = todo.sort((a, b) => a.isCmd - b.isCmd)[0], R = [...C.reach(S, u).values()].filter(p => p.stop), c = C.cmdOf(S, u);
    const g = goalOf(S, u), F = g && C.field(S, u, g.x, g.y), late = S.loseIf.turn || (S.win.exit ? 16 : 0), hurry = u.isCmd && S.win.exit && u.id === S.win.exit[0];
    const flag = S.loseIf.flag === 'lost' && !u.isCmd ? C.camp(S, u) : null, own = u.isCmd ? C.troopsOf(S, u) : [];
    let b = null, m = -1e9; for (const p of R) {
      let v = -threat(u, p) * (u.isCmd ? (key.has(u.id) ? 9 + Math.max(0, threat(u, p) - u.hp * .5) * 6 : 4) : u.hp <= 5 ? 3 : .7) * (hurry || S.win.exit ? .6 : 1);
      if (F) v -= (F.get(p.x + ',' + p.y) ?? F.get(C.key(p.x, p.y)) ?? 60) * (hurry ? 2.6 : late ? 2 : 1.3);
      if (!u.isCmd && c && c.hp > 0) { const d = C.dist(p, c); v -= Math.max(0, d - C.radius(c)) * 1.6; if (u.hp < 8 && d === 1) v += 9; }
      if (own.length) v -= own.reduce((a, t) => a + C.dist(t, p), 0) / own.length * 1.1;
      v -= away(u, p); if (sitter.has(u.id) && u.sit) v -= C.dist(p, u.sit) * 60;
      if (flag && p.x === flag.x && p.y === flag.y && E_(S).some(e => C.dist(e, flag) <= 9)) v += 40;
      if (S.win.seize && S.map[p.y][p.x] === 'C') v += 500; if (S.stage.events.some(e => e.on === 'C' && e.side === 'P' && !S.fired[e.id]) && S.map[p.y][p.x] === 'C') v += 60;
      v += C.ter(S, p.x, p.y).def * .06; if (v > m) { m = v; b = p; }
    }
    exec(S, { u, to: [b.x, b.y] });
  }
}
const BOT = { simple, smart };
function play(st, party, flags, bot, max = 40) {
  const S = C.newBattle(st, JSON.parse(JSON.stringify(party)), flags || {});
  while (!S.over && S.turn < max) for (const s of ['P', 'A', 'E']) {
    if (S.over) break; C.startPhase(S, s); C.events(S, 'phase'); if (C.judge(S)) break;
    if (s === 'P' && st.bare && S.turn < 4) for (const id of st.bare) { const u = C.byId(S, id); if (!u || u.hp <= 0 || u.done) continue; let b = null, m = -1; for (const n of C.reach(S, u).values()) if (n.stop) { const f = E_(S).reduce((a, v) => Math.min(a, C.dist(n, v)), 99) + C.ter(S, n.x, n.y).def / 20 - n.x * .3; if (f > m) { m = f; b = n; } } u.x = b.x; u.y = b.y; u.done = true; }
    if (s === 'P') BOT[bot](S); else ai(S, s, null);
    if (s === 'E' && !S.over) S.turn++;
  }
  S.over = S.over || 'time'; return S;
}
module.exports = { play, BOT };
