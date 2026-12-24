// 전투 규칙과 AI. 화면을 전혀 모른다 → Node에서 그대로 자동 대전을 돌릴 수 있다.
(function (root) {
  const { TERRAIN, TROOP, MATCH, CLASS, SKILL, ELEMENT } = root.DATA;
  const key = (x, y) => y * 100 + x;
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const foes = (a, b) => (a === 'E') !== (b === 'E');
  const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const info = u => u.isCmd ? CLASS[u.cls] : TROOP[u.cls];
  const typeOf = u => info(u).type;
  const live = S => S.units.filter(u => u.hp > 0);
  const at = (S, x, y) => S.units.find(u => u.hp > 0 && u.x === x && u.y === y);
  const byId = (S, id) => S.units.find(u => u.id === id);
  const cmdOf = (S, u) => u.isCmd ? u : byId(S, u.cmd);
  const troopsOf = (S, c) => S.units.filter(u => u.cmd === c.id && u.hp > 0);
  const ter = (S, x, y) => TERRAIN[S.map[y][x]];
  const inside = (S, x, y) => x >= 0 && y >= 0 && x < S.w && y < S.h;
  const skillsOf = u => u.isCmd ? (CLASS[u.cls].skills || []).filter(s => u.lvl >= s[1]).map(s => s[0]).concat(u.extra || []).filter((s, i, l) => l.indexOf(s) === i) : [];
  const need = c => 60 + c.lvl * 20; // 다음 레벨까지 필요한 경험치
  const maxMp = c => 10 + c.lvl * 2 + (c.plusMp || 0);
  const radius = c => CLASS[c.cls].R + (c.plusR || 0);

  const afloat = (S, u) => S.map[u.y][u.x] === 'w';
  function cost(S, u, x, y) {
    const t = ter(S, x, y), k = typeOf(u);
    if (t.water && k === 'navy') return 1;
    if (S.map[y][x] === 'w') return S.stage.boats ? 2 : 99;
    return k === 'cav' ? t.horse : t.foot;
  }

  function addGroup(S, def, member) {
    const cls = def.cls || member.cls, lvl = def.lvl || member.lvl, [cx, cy] = def.at;
    const spot = (x, y, u) => {
      const seen = new Set([key(x, y)]), q = [[x, y]];
      while (q.length) {
        const [a, b] = q.shift();
        if (inside(S, a, b) && !at(S, a, b) && cost(S, u, a, b) < 9 && (S.map[b][a] !== 'C' || (a === x && b === y && u.isCmd))) return [a, b];
        for (const [dx, dy] of DIR) { const k = key(a + dx, b + dy); if (inside(S, a + dx, b + dy) && !seen.has(k)) { seen.add(k); q.push([a + dx, b + dy]); } }
      }
      return [x, y];
    };
    const nat = (root.DATA.WHO[def.who || def.id] || {}).nat || 'etc';
    const c = { id: def.id, who: def.who || def.id, name: def.name, title: def.title, nat: def.side === 'E' && nat === 'wu' ? 'etc' : nat, side: def.side, isCmd: true, cls, lvl, xp: member ? member.xp : 0, hp: 10, plusMp: def.mp || 0, extra: def.extra, ai: def.ai, wake: def.wake, flee: def.flee, solo: def.solo, done: false };
    if (def.side === 'P') { const F = S.flags, k = (F.drill ? 1 : 0) + (F.drill2 ? 1 : 0); c.plusA = k; c.plusD = k; if (F.horn && def.id === 'sunce') c.plusR = 1; const g = member && member.gear; if (g) { c.gear = g; c.plusA += g.A; c.plusD += g.D; c.plusMp += g.mp; if (g.sk) { if (CLASS[cls].skills.some(s => s[0] === g.sk && lvl >= s[1])) c.plusMp += root.DATA.SKILL[g.sk].c; else c.extra = [...(c.extra || []), g.sk]; } } } c.mp = maxMp(c); [c.x, c.y] = spot(cx, cy, c); S.units.push(c);
    (def.bare ? [] : member ? member.troops.slice(0, S.stage.cap || 9) : def.troops).forEach((k, i) => {
      const u = { id: def.id + '_' + i, cmd: c.id, who: { wu: 'wusoldier', wei: 'weisoldier', shu: 'shusoldier' }[c.nat] || 'soldier', nat: c.nat, side: def.side, cls: k, hp: 10, done: false };
      [u.x, u.y] = spot(c.x, c.y, u); S.units.push(u);
    });
    return c;
  }

  // 출전 장수와 자리: 꼭 나서는 장수(party)와 고른 장수(picks 명까지 pool 에서)
  function deploy(stage, party) {
    const o = { ...stage.start }; let k = 0;
    if (stage.pool) { const pick = party.filter(m => stage.pool.includes(m.id) && !o[m.id]).sort((a, b) => (b.go ? 1 : 0) - (a.go ? 1 : 0)).slice(0, stage.picks); for (const m of pick) o[m.id] = stage.spots[k++]; }
    for (const id in o) if (!party.some(m => m.id === id)) delete o[id];
    return o;
  }
  function newBattle(stage, party, flags, rng) {
    const S = { stage, map: stage.map, h: stage.map.length, w: stage.map[0].length, units: [], turn: 1, side: 'P', flags: { ...flags }, fired: {}, party, rng: rng || Math.random, over: null, kills: 0, lost: 0, gold: 0, win: stage.win, loseIf: stage.loseIf, goal: stage.goal, side2: stage.side };
    const mp = S.mp0 = (flags.sage ? 8 : 0) + (flags.music ? 8 : 0);
    const go = deploy(stage, party); for (const m of party) if (go[m.id]) addGroup(S, { id: m.id, who: (stage.look || {})[m.id], side: 'P', at: go[m.id], mp, bare: (stage.bare || []).includes(m.id) }, m);
    for (const id in stage.hurt || {}) { const u = byId(S, id); if (u) u.hp = stage.hurt[id]; }
    for (const d of stage.units) addGroup(S, d);
    return S;
  }

  // ── 능력치 ─────────────────────────────
  function stats(S, u) {
    const c = cmdOf(S, u), i = info(u), lv = c ? c.lvl - 1 : 0;
    const k = u.isCmd ? 1 : 0.5;
    let A = 0, D = 0;
    const lit = !u.isCmd && c && c.hp > 0 && dist(u, c) <= radius(c) && !(u.deb && u.deb.mute);
    if (lit) { A += CLASS[c.cls].A + (c.plusA || 0); D += CLASS[c.cls].D + (c.plusD || 0); }
    A += (u.bufA || 0) + (u.deb && u.deb.A || 0); D += u.bufD || 0;
    if (u.x != null && ter(S, u.x, u.y).water) { if (i.type === 'navy') { A += 5; D += 5; } else if (afloat(S, u)) A -= 4; }
    const g = u.isCmd && u.gear; return { at: i.at + Math.round(lv * k) + (g ? g.at : 0), df: i.df + Math.round(lv * k * 0.8) + (g ? g.df : 0), A, D, lit };
  }

  function forecast(S, a, d, ax = a.x, ay = a.y) {
    const pos = { x: a.x, y: a.y }; a.x = ax; a.y = ay;
    const range = dist(a, d), sa = stats(S, a), sd = stats(S, d), ta = typeOf(a), td = typeOf(d);
    const ma = (MATCH[ta] || {})[td] || [0, 0], md = (MATCH[td] || {})[ta] || [0, 0];
    const tA = ter(S, a.x, a.y).def, tD = ter(S, d.x, d.y).def;
    const canCounter = range === 1 || (info(d).rng || 1) >= range;
    const pw = (atk, df, t) => clamp(0.40 + (atk - df * (1 + t / 100)) / 38, 0.06, 0.92);
    const melee = u => typeOf(u) === 'bow' && range === 1 ? -4 : 0;
    const A = sa.at + sa.A + ma[0] + melee(a), D = sd.df + sd.D + md[1];
    const A2 = sd.at + sd.A + md[0] + melee(d), D2 = sa.df + sa.D + ma[1];
    const n = u => u.isCmd ? 5 + Math.floor(u.hp / 2) : u.hp;
    const pA = pw(A, D, tD), pD = canCounter ? pw(A2, D2, tA) : 0;
    a.x = pos.x; a.y = pos.y;
    return { range, pA, pD, nA: n(a), nD: canCounter ? n(d) : 0, canCounter,
      dealt: Math.min(d.hp, n(a) * pA), taken: Math.min(a.hp, (canCounter ? n(d) : 0) * pD),
      a: { at: sa.at, A: sa.A + ma[0], df: sa.df, D: sa.D + ma[1], ter: tA, adv: ma[0] > 2 },
      d: { at: sd.at, A: sd.A + md[0], df: sd.df, D: sd.D + md[1], ter: tD, adv: md[0] > 2 } };
  }

  function fight(S, a, d) {
    const f = forecast(S, a, d), roll = (n, p) => { let k = 0; for (let i = 0; i < n; i++) if (S.rng() < p) k++; return k; };
    const kd = Math.min(d.hp, roll(f.nA, f.pA)), ka = Math.min(a.hp, roll(f.nD, f.pD));
    const res = { f, a0: a.hp, d0: d.hp, killD: kd, killA: ka, gone: [], ups: [] };
    d.hp -= kd; a.hp -= ka; a.done = true;
    fell(S, a, d, kd, res); fell(S, d, a, ka, res);
    return res;
  }
  // w가 l의 병력을 k만큼 쓰러뜨린 뒤처리: 전멸·부대 해산·경험치
  function fell(S, w, l, k, res) {
    if (l.hp <= 0 && k > 0) { res.gone.push(l.id); if (l.isCmd) for (const t of S.units) if (t.cmd === l.id && t.hp > 0) { t.lastHp = t.hp; t.hp = 0; res.gone.push(t.id); } }
    gain(S, w, k * 3 + (l.hp <= 0 && k > 0 ? (l.isCmd ? 60 : 12) : 0), res);
    if (w.side === 'P') S.kills += k; if (l.side === 'P') S.lost += k;
  }
  function gain(S, w, n, res) {
    const c = cmdOf(S, w); if (!c || c.side !== 'P' || c.hp <= 0) return;
    c.xp += n; while (c.xp >= need(c) && c.lvl < 45) { const old = skillsOf(c); c.xp -= need(c); c.lvl++; c.mp += 2; res.ups.push(c.id); const nw = skillsOf(c).filter(s => !old.includes(s)); if (nw.length) (res.learn = res.learn || []).push([c.id, nw[0]]); }
  }

  // ── 이동 ─────────────────────────────
  function reach(S, u) {
    const mv = Math.max(1, info(u).mv + (u.bufM || 0) - (u.deb && u.deb.slow || 0)), out = new Map([[key(u.x, u.y), { x: u.x, y: u.y, c: 0, prev: null }]]), q = [[u.x, u.y, 0]];
        const occ = new Map(live(S).map(v => [key(v.x, v.y), v]));
    const zoc = (x, y) => DIR.some(([dx, dy]) => { const v = occ.get(key(x + dx, y + dy)); return v && foes(v.side, u.side); });
    while (q.length) {
      q.sort((a, b) => a[2] - b[2]);
      const [x, y, c] = q.shift(), k0 = key(x, y);
      if (out.get(k0).c < c) continue;
      if (c > 0 && zoc(x, y)) continue; // 적과 맞닿으면 멈춘다
      for (const [dx, dy] of DIR) {
        const nx = x + dx, ny = y + dy; if (!inside(S, nx, ny)) continue;
        const v = occ.get(key(nx, ny)); if (v && v !== u && foes(v.side, u.side)) continue;
        const nc = c + cost(S, u, nx, ny), k = key(nx, ny);
        if (nc > mv || (out.has(k) && out.get(k).c <= nc)) continue;
        out.set(k, { x: nx, y: ny, c: nc, prev: k0 }); q.push([nx, ny, nc]);
      }
    }
    for (const [k, n] of out) { const v = occ.get(k); n.stop = !v || v === u; }
    return out;
  }
  function pathTo(R, x, y) { const p = []; let k = key(x, y); while (k != null && R.has(k)) { const n = R.get(k); p.unshift([n.x, n.y]); k = n.prev; } return p; }
  function targets(S, u, x = u.x, y = u.y) {
    const r = info(u).rng || 1;
    return live(S).filter(v => foes(v.side, u.side) && dist({ x, y }, v) <= r);
  }

  // ── 기술 ─────────────────────────────
  const reachOf = (c, s) => s.to === 'self' ? (s.rad || radius(c)) : s.r;
  function affected(S, c, id, x, y) {
    const s = SKILL[id];
    if (s.to === 'self') return live(S).filter(u => (s.foe ? foes(u.side, c.side) && !(s.el === 'earth' && afloat(S, u)) : !foes(u.side, c.side)) && dist(u, c) <= reachOf(c, s));
    if (Math.abs(x - c.x) + Math.abs(y - c.y) > s.r) return [];
    if (s.to === 'zone') return live(S).filter(u => foes(u.side, c.side) && dist(u, { x, y }) <= s.rad);
    const u = at(S, x, y); if (!u) return [];
    if (s.to === 'foe') return foes(u.side, c.side) ? [u] : [];
    if (foes(u.side, c.side)) return [];
    return s.again ? (u.done && u !== c && u.side === c.side ? [u] : []) : (u.hp < 10 ? [u] : []);
  }
  function spell(S, c, id, u) { // 예상 피해
    const s = SKILL[id]; if (!s.pow) return 0;
    const st = stats(S, u), t = ELEMENT[s.el][S.map[u.y][u.x]] ?? 1;
    return Math.min(u.hp, s.pow * (1 + (c.lvl - 1) * 0.04) * clamp(1 - (st.df + st.D - 16) / 55, 0.45, 1.25) * t * (u.isCmd ? 0.6 : 1));
  }
  function cast(S, c, id, x = c.x, y = c.y) {
    const s = SKILL[id], hit = affected(S, c, id, x, y), res = { hits: [], gone: [], ups: [] };
    c.mp -= s.c; c.done = true;
    for (const u of hit) {
      const h = { u, h0: u.hp, k: 0 }; res.hits.push(h);
      if (s.pow) { h.k = Math.min(u.hp, Math.max(1, Math.round(spell(S, c, id, u) + S.rng() * 1.6 - 0.8))); u.hp -= h.k; }
      if (s.hp) { u.hp = Math.min(10, u.hp + s.hp); h.k = u.hp - h.h0; }
      if (s.bufA) u.bufA = s.bufA; if (s.bufD) u.bufD = s.bufD; if (s.bufM) u.bufM = s.bufM; if (s.again) { u.done = false; u.stay = 0; }
      if (s.deb && u.hp > 0) u.deb = { ...(u.deb || {}), ...s.deb, on: false };
      if (s.pow) fell(S, c, u, h.k, res);
    }
    if (!s.pow) gain(S, c, 10, res);
    return res;
  }

  function startPhase(S, side) {
    S.side = side; const healed = [];
    for (const u of live(S)) {
      if (u.side !== side) { if (u.deb && u.deb.on) u.deb = null; continue; } // 상태 이상은 그 부대의 턴이 끝나면 풀린다
      if (u.deb) u.deb.on = true; if (u.isCmd) u.mp = Math.min(maxMp(u), u.mp + 2);
      u.done = false; u.bufA = 0; u.bufD = 0; u.bufM = 0;
      const c = cmdOf(S, u);
      if (!u.isCmd && c && c.hp > 0 && dist(u, c) === 1 && u.hp < 10) { u.hp = Math.min(10, u.hp + 3); healed.push(u); }
    }
    return healed;
  }

  // ── 이벤트: 조건 → 결과 ─────────────────────────────
  function events(S, when) {
    const out = [];
    const hit = e => {
      if (e.when) return when === 'phase' && S.side === e.when && S.turn >= e.turn;
      if (e.dead) { const u = byId(S, e.dead); return !!u && u.hp <= 0 && !u.left_; }
      if (e.on) return when === 'after' && live(S).some(u => (e.side === 'P' ? u.side !== 'E' : u.side === 'E') && u.done && S.map[u.y][u.x] === e.on && (!e.at || (u.x === e.at[0] && u.y === e.at[1])));
      if (e.zone) { const u = byId(S, e.zone); return when === 'after' && !!u && u.hp > 0 && u.done && u.y <= e.y && S.turn >= (e.from || 1); }
      if (e.enter) { const [a, b, x, y] = e.box; return when === 'after' && live(S).some(u => u.done && (e.enter === 'P' ? u.side === 'P' : e.enter === 'E' ? u.side === 'E' : u.id === e.enter) && u.x >= a && u.x <= x && u.y >= b && u.y <= y) && S.turn >= (e.from || 1); }
      if (e.lost) return S.lost >= e.lost;
      if (e.hurt) { const u = byId(S, e.hurt); return !!u && u.hp > 0 && u.hp <= (e.at || 4); }
      return false;
    };
    for (const e of S.stage.events) {
      if (S.fired[e.id] || (e.need && !S.flags[e.need]) || (e.not && S.flags[e.not]) || !(e.any ? e.any.some(hit) : hit(e))) continue;
      S.fired[e.id] = 1;
      for (const src of e.do) {
        const d = { ...src }; out.push(d); // 원본 데이터는 건드리지 않는다
        if (d.flag) S.flags[d.flag] = true;
        if (d.gold) S.gold += d.gold;
        if (d.goal) { S.goal = d.goal.goal; S.side2 = d.goal.side; if (d.goal.win) S.win = d.goal.win; }
        if (d.spawn) { const m = S.party.find(p => p.id === d.spawn.id); d.unit = addGroup(S, { mp: d.spawn.side === 'P' ? S.mp0 : 0, ...d.spawn }, m); }
        if (d.deb) for (const u of S.units) if (u.cmd === d.deb.cmd && u.hp > 0) u.deb = { mute: d.deb.mute, slow: d.deb.slow, on: false };
        if (d.burn) { d.hits = []; for (const u of live(S)) if (foes(u.side, d.burn.by || 'P') && (d.burn.on ? d.burn.on.includes(S.map[u.y][u.x]) : d.burn.at.some(([x, y, r]) => dist(u, { x, y }) <= r))) { const k = Math.min(u.hp - (u.isCmd ? 1 : 0), d.burn.dmg); u.hp -= k; d.hits.push([u, k]); S.kills += k; } for (const [u] of d.hits) if (u.hp <= 0) u.lastHp = 0; }
        if (d.heal) for (const u of live(S)) if (u.side === d.heal) u.hp = 10;
        if (d.turncoat) for (const u of S.units) if (u.id === d.turncoat || u.cmd === d.turncoat) { u.side = d.side; u.ai = 'near'; u.done = true; u.deb = null; }
        if (d.hp) for (const id in d.hp) { const u = byId(S, id); if (u && u.hp > 0) u.hp = Math.max(1, Math.min(10, u.hp + d.hp[id])); }
        if (d.order) for (const id in d.order) { const u = byId(S, id); if (u) Object.assign(u, d.order[id]); }
        if (d.wake) { const u = byId(S, d.wake); if (u) { u.ai = 'near'; u.wake = 0; } }
        if (d.join) S.joined = [...(S.joined || []), d.join];
        if (d.leave) { d.units = S.units.filter(u => (u.id === d.leave || u.cmd === d.leave) && u.hp > 0); for (const u of d.units) { u.hp = 0; u.left_ = true; } }
        if (d.fall) { // 장수가 쓰러지고 남은 병사를 다른 장수가 거둔다
          const u = byId(S, d.fall), to = byId(S, d.give); d.at = [u.x, u.y]; u.hp = 0; to.who = to.id; // 두건을 물려받는다. 남은 아군은 숨을 고르고 다시 움직인다
          for (const t of live(S)) if (t.side === 'P') { t.hp = Math.min(10, t.hp + 3); t.done = S.side !== 'P'; }
          for (const t of S.units) if (t.cmd === u.id) { if (t.hp <= 0 && t.lastHp) t.hp = t.lastHp; t.cmd = to.id; }
        }
      }
    }
    return out;
  }
  // 승리: kill 모두 격파 · turns 그 턴이 끝날 때까지 버티기 · seize 본영 점령 · exit 한 장수가 그 칸에 닿기
  function judge(S) {
    const dead = id => { const u = byId(S, id); return !!u && u.hp <= 0; }, w = S.win;
    if (S.loseIf.dead.some(dead) || (S.loseIf.flag && S.flags[S.loseIf.flag]) || (S.loseIf.turn && S.turn > S.loseIf.turn)) S.over = 'lose';
    else if (w.kill && w.kill.every(dead)) S.over = 'win';
    else if (w.turns && S.turn > w.turns) S.over = 'win';
    else if (w.seize && live(S).some(u => u.side !== 'E' && u.done && S.map[u.y][u.x] === 'C')) S.over = 'win';
    else if (w.exit) { const u = byId(S, w.exit[0]); if (u && u.hp > 0 && Math.abs(u.x - w.exit[1]) + Math.abs(u.y - w.exit[2]) <= (w.exit[3] || 0)) S.over = 'win'; }
    return S.over;
  }

  // ── AI ─────────────────────────────
  function field(S, u, gx, gy) { // 목표까지의 지형 거리
    const D = new Map([[key(gx, gy), 0]]), q = [[gx, gy, 0]];
    while (q.length) {
      let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][2] < q[bi][2]) bi = i;
      const [x, y, c] = q.splice(bi, 1)[0]; if (D.get(key(x, y)) < c) continue;
      const step = cost(S, u, x, y);
      for (const [dx, dy] of DIR) {
        const nx = x + dx, ny = y + dy; if (!inside(S, nx, ny) || cost(S, u, nx, ny) > 9) continue;
        const nc = c + Math.min(step, 9), k = key(nx, ny); if (D.has(k) && D.get(k) <= nc) continue;
        D.set(k, nc); q.push([nx, ny, nc]);
      }
    }
    return D;
  }
  const camp = (S, u) => { let b = null, m = 1e9; S.map.forEach((r, y) => [...r].forEach((k, x) => { if (k === 'C' && !(S.lostC || []).includes(key(x, y))) { const d = dist(u, { x, y }); if (d < m) { m = d; b = { x, y }; } } })); return b; };
  const nearest = (S, u, f) => { let b = null, bd = 1e9; for (const v of live(S)) if (foes(v.side, u.side) && (!f || f(v))) { const d = dist(u, v); if (d < bd) { bd = d; b = v; } } return b; };

  function awake(S, c) {
    if (c.ai !== 'hold' && c.ai !== 'guard') return true;
    if (c.ai === 'hold' && S.turn >= c.wake) return true;
    const near = [c, ...troopsOf(S, c)].some(m => { const n = nearest(S, m); return n && dist(m, n) <= (c.ai === 'guard' ? 4 : 5); });
    if (near && c.ai === 'hold') c.wake = 0;
    return near;
  }

  // 한 유닛의 행동을 고른다: { to:[x,y], target }
  function decide(S, u, mode) {
    if (S.win.exit && u.id === S.win.exit[0] && mode !== 'rally') { const R = reach(S, u), D = field(S, u, S.win.exit[1], S.win.exit[2]); let b = null, m = 1e9; for (const n of R.values()) if (n.stop) { const k = D.get(key(n.x, n.y)) ?? 999; if (k < m) { m = k; b = n; } } const t = targets(S, u, b.x, b.y).sort((p, q) => p.hp - q.hp)[0]; return { to: [b.x, b.y], target: t && u.hp > 5 ? t.id : undefined }; }
    const c = cmdOf(S, u), R = reach(S, u), spots = [...R.values()].filter(n => n.stop);
    mode = mode || c.ai || 'near';
    if (mode === 'rally') {
      if (u.isCmd) return { to: [u.x, u.y] };
      let b = spots[0], bs = 1e9; for (const n of spots) { const s = dist(n, c) * 10 + n.c; if (s < bs) { bs = s; b = n; } }
      return { to: [b.x, b.y] };
    }
    if (mode === 'flee' && u.isCmd) { const [gx, gy] = c.flee, D = field(S, u, gx, gy); let b = null, m = 1e9; for (const n of spots) { const k = D.get(key(n.x, n.y)) ?? 999; if (k < m) { m = k; b = n; } } return { to: [b.x, b.y] }; }
    if (mode === 'hold4') { const n = nearest(S, u), k = S.stage.map; if (!n || dist(u, n) > 6) return { to: [u.x, u.y] }; mode = 'near'; }
    if (mode === 'still') { const t = targets(S, u).map(t => [forecast(S, u, t), t]).filter(([f]) => f.dealt > f.taken * .6).sort((p, q) => q[0].dealt - p[0].dealt)[0]; return { to: [u.x, u.y], target: t && t[1].id }; }
    if (mode === 'flee') mode = 'near';
    const awk = mode === 'near' || mode === 'camp' || awake(S, c);
    if (!awk) return { to: [u.x, u.y] };
    if (u.side === 'E' && S.loseIf.flag) { const n = spots.find(n => S.map[n.y][n.x] === 'C'); if (n) { const t = targets(S, u, n.x, n.y)[0]; return { to: [n.x, n.y], target: t && t.id }; } }
    const keen = S.stage.keen && u.side === 'E'; // 후반의 적은 약한 부대를 함께 노리고, 다치면 물러난다
    let best = null, bs = u.isCmd ? 8 : -2;
    for (const n of spots) for (const t of targets(S, u, n.x, n.y)) {
      const f = forecast(S, u, t, n.x, n.y);
      let s = f.dealt * 10 - f.taken * (u.isCmd ? 15 : 7) + (f.dealt >= t.hp - 0.5 ? 24 : 0) + (t.isCmd ? f.dealt * 6 + 6 : 0) + ter(S, n.x, n.y).def * 0.25;
      if (keen) s += (10 - t.hp) * 2 + (t.isCmd && S.loseIf.dead.includes(t.id) ? f.dealt * 5 : 0) + (f.dealt >= t.hp - 0.5 ? 8 : 0);
      if (!u.isCmd && c.hp > 0) s += dist(n, c) <= radius(c) ? 5 : -5 * (dist(n, c) - radius(c)) * 0.4;
      if (u.isCmd && u.hp - f.taken < (u.side === 'P' ? 7 : 4)) s -= 50;
      if (s > bs) { bs = s; best = { to: [n.x, n.y], target: t.id }; }
    }
    if (keen && u.hp <= 4 && !(best && forecast(S, u, byId(S, best.target), ...best.to).dealt >= byId(S, best.target).hp - 0.5)) { // 병사는 장수 곁으로, 장수는 적에게서 멀리
      let b = null, m = -1e9; for (const n of spots) { const e = nearest(S, { ...u, x: n.x, y: n.y }), k = (e ? Math.min(6, dist(n, e)) : 6) + (!u.isCmd && c.hp > 0 && dist(n, c) === 1 ? 8 : 0); if (k > m) { m = k; b = n; } }
      if (u.isCmd || c.hp > 0) return { to: [b.x, b.y] };
    }
    if (best) return best;
    // 이동 목표
    let g = null;
    if (mode === 'camp') g = camp(S, u);
    if (!g && u.side !== 'E') { const w = S.win; if (w.seize) g = camp(S, u); else if (w.exit) g = u.id === w.exit[0] ? { x: w.exit[1], y: w.exit[2] } : null; else if (w.kill) g = nearest(S, u, v => w.kill.includes(v.id) || w.kill.includes(v.cmd)); }
    g = g || nearest(S, u) || (u.side !== 'E' && S.stage.events.some(e => e.on === 'C' && !S.fired[e.id]) ? camp(S, u) : null);
    if (!g) return { to: [u.x, u.y] };
    const D = field(S, u, g.x, g.y); let b = null, m = 1e9;
    for (const n of spots) {
      let s = (D.has(key(n.x, n.y)) ? D.get(key(n.x, n.y)) : 200) - ter(S, n.x, n.y).def * 0.02;
      if (!u.isCmd && c.hp > 0) s += Math.max(0, dist(n, c) - radius(c) - 2) * 3;
      if (S.map[n.y][n.x] === 'w' && typeOf(u) !== 'navy') s += 1.5;
      if (u.isCmd) { const e = nearest(S, { ...u, x: n.x, y: n.y }); if (e && dist(n, e) <= 2) s += 4; }
      if (s < m) { m = s; b = n; }
    }
    return { to: [b.x, b.y] };
  }

  // 지금 자리에서 쓸 만한 기술을 고른다. 점수가 낮으면 쓰지 않는다.
  function pickSkill(S, c) {
    let best = null, bs = 27;
    for (const id of skillsOf(c)) {
      const s = SKILL[id]; if (c.mp < s.c || s.again || s.bufA || s.bufM) continue;
      const spots = s.to === 'self' ? [[c.x, c.y]] : live(S).filter(u => dist(u, c) <= s.r + (s.rad || 0)).map(u => [u.x, u.y]);
      for (const [x, y] of spots) {
        const hit = affected(S, c, id, x, y); let v = 0;
        for (const u of hit) {
          if (s.pow) { const k = spell(S, c, id, u); v += k * 10 + (k >= u.hp - 0.4 ? 22 : 0) + (u.isCmd ? k * 5 : 0); }
          if (s.hp) v += Math.min(s.hp, 10 - u.hp) * 6;
          if (s.bufD && nearest(S, u) && dist(u, nearest(S, u)) <= 6) v += 7;
          if (s.deb && !u.deb) v += s.deb.mute ? (u.isCmd ? 0 : 16) : s.deb.A ? (u.isCmd ? 30 : 14) : 5;
        }
        v -= s.c * 1.5; if (v > bs) { bs = v; best = { id, x, y }; }
      }
    }
    return best;
  }

  function nextAI(S, side, filter, mode) {
    const l = live(S).filter(u => u.side === side && !u.done && (!filter || filter(u)));
    if (!l.length) return null;
    const u = l.sort((a, b) => (a.isCmd ? 1 : 0) - (b.isCmd ? 1 : 0))[0];
    if (u.isCmd && !filter && awake(S, u)) { const k = pickSkill(S, u); if (k) return { u, skill: k }; }
    return { u, ...decide(S, u, mode) };
  }

  root.CORE = { deploy, afloat, key, dist, foes, info, typeOf, live, at, byId, cmdOf, troopsOf, ter, radius, newBattle, stats, forecast, fight, reach, pathTo, targets, skillsOf, maxMp, need, reachOf, affected, spell, cast, pickSkill, startPhase, events, judge, decide, nextAI, field, camp, awake, nearest };
})(typeof globalThis !== 'undefined' ? globalThis : this);
