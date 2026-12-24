// 1화부터 끝까지 레벨과 군자금을 이어 가며 전투마다 첫 도전 승률을 잰다: node tools/campaign.js [simple|smart] [횟수] [시작]
require('./load.js')(); const { play } = require('./bot.js'), D = DATA, C = CORE;
const bot = process.argv[2] || 'simple', N = +process.argv[3] || 10, clone = o => JSON.parse(JSON.stringify(o)), R = {};
function hire(G, st) {
  const ids = Object.keys(C.deploy(st, G.party)); for (const e of st.events) for (const d of e.do) if (d.spawn && d.spawn.side === 'P' && !ids.includes(d.spawn.id)) ids.push(d.spawn.id);
  const P = ids.map(i => G.party.find(m => m.id === i)).filter(m => m && !(st.bare || []).includes(m.id)), pr = k => Math.round(D.TROOP[k].cost * (G.flags.discount ? .8 : 1)); let sum = 0, ok = true, full = 0; for (const m of P) m.troops = [];
  for (let q = 0; ok; q++) { ok = false; for (const m of P) { const c = D.CLASS[m.cls]; if (m.troops.length >= Math.min(c.slots, st.cap || 9)) continue; const l = c.hire, k = l[(q + (st.boats && l.includes('navy') ? l.indexOf('navy') * (q % 2) : 0)) % l.length], pick = sum + pr(k) <= G.gold ? k : l.filter(x => sum + pr(x) <= G.gold).sort((a, b) => pr(b) - pr(a))[0]; if (pick) { m.troops.push(pick); sum += pr(pick); ok = true; } } }
  for (const m of P) full += Math.min(D.CLASS[m.cls].slots, st.cap || 9); return [sum, P.reduce((s, m) => s + m.troops.length, 0) / full, P];
}
for (let n = 0; n < N; n++) {
  const G = { party: clone(D.PARTY), gold: D.GOLD, flags: {} };
  for (const st of D.STAGES) {
    D.muster(G.party, st); const [cost, fill, P] = hire(G, st), r = R[st.no] = R[st.no] || { w: 0, n: 0, t: 0, f: 0, l: 0, e: 0, g: 0, why: {}, lost: 0 }; let S, k = 0;
    do { S = play(st, G.party, G.flags, bot); if (!k) { r.n++; if (S.over === 'win') { r.w++; r.t += S.turn; } else { const c = st.loseIf.dead.find(i => { const u = C.byId(S, i); return u && u.hp <= 0; }) || (S.over === 'time' ? 'time' : 'goal'); r.why[c] = (r.why[c] || 0) + 1; } r.f += fill; r.g += G.gold; r.l += P.reduce((s, m) => s + m.lvl, 0) / P.length; const e = S.units.filter(u => u.side === 'E' && u.isCmd); r.e += e.reduce((s, m) => s + m.lvl, 0) / e.length; } } while (S.over !== 'win' && ++k < 3);
    const kills = S.kills, F = S.units.filter(u => u.isCmd && u.side === 'P'), top = Math.max(...F.map(u => u.lvl));
    for (const m of G.party) { const u = C.byId(S, m.id); if (u && u.side === 'P') { m.lvl = u.lvl; m.xp = u.xp; } else m.lvl = Math.max(m.lvl, Math.min(top - 1, m.lvl + 1)); }
    G.gold = Math.max(0, G.gold + st.reward + kills * 3 + S.gold - cost); for (const q in S.flags) if (!['lost', 'escaped', 'wind'].includes(q)) G.flags[q] = S.flags[q];
    for (let g = 0; g < 3; g++) for (const m of G.party) { const p = D.PROMO[m.cls]; if (p && p[0] <= st.no) m.cls = p[1][n % p[1].length]; }
  }
}
if (process.env.JSON_) { console.log(JSON.stringify(R)); process.exit(); }
for (const st of D.STAGES) { const r = R[st.no]; console.log(String(st.no).padStart(2), `${Math.round(r.w / r.n * 100)}%`.padStart(4), `${(r.t / (r.w || 1)).toFixed(1)}턴`, '편성', (r.f / r.n).toFixed(2), '금', Math.round(r.g / r.n), 'Lv', (r.l / r.n).toFixed(1), '적', (r.e / r.n).toFixed(1), JSON.stringify(r.why)); }
