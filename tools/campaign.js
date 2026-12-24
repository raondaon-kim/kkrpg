// 1화부터 끝까지 레벨과 군자금을 이어 가며 전투마다 첫 도전 승률을 잰다: node tools/campaign.js [simple|smart] [횟수] [살림]
// 살림: 1 용병을 늘 가득 채운다(물건은 남는 돈으로만), 0.6 가득 채우는 비용의 60%만 쓰고 나머지로 물건을 산다, 0.6@20 그렇게 모았다가 20화부터 산다
require('./load.js')(); const { play } = require('./bot.js'), D = DATA, C = CORE;
const bot = process.argv[2] || 'simple', N = +process.argv[3] || 10, [FR, FROM] = (process.argv[4] || '1').split('@').map(Number), clone = o => JSON.parse(JSON.stringify(o)), R = {};
const ORDER = ['sunce', 'luxun', 'sunquan', 'zhouyu', 'lvmeng', 'zhuran', 'zhuhuan', 'dingfeng', 'zhugeke', 'ganning', 'xusheng', 'zhoutai', 'lusu', 'taishici', 'chengpu', 'huanggai', 'lingtong'];
const team = (G, st) => { const ids = Object.keys(C.deploy(st, G.party)); for (const e of st.events) for (const d of e.do) if (d.spawn && d.spawn.side === 'P' && !ids.includes(d.spawn.id)) ids.push(d.spawn.id); return ids.map(i => G.party.find(m => m.id === i)).filter(Boolean); };
const fullCost = (G, st) => team(G, st).filter(m => !(st.bare || []).includes(m.id)).reduce((s, m) => { const c = D.CLASS[m.cls]; for (let i = 0; i < Math.min(c.slots, st.cap || 9); i++) s += D.TROOP[c.hire[i % c.hire.length]].cost; return s; }, 0);
function shop(G, st) { // 병사 몫을 떼어 두고 남는 돈으로 산다
  D.homecoming(G.own, st.no); const T = team(G, st).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)), full = fullCost(G, st), fr = st.no === 1 || st.no === 28 ? 1 : FR, keep = FR < 1 && st.no > 25 && st.no < 28 ? 1500 : 0; let left = G.gold - Math.round(fr * full) - keep; if (st.no < 2) return full; // 절약하는 사람은 마지막 전투의 병사 값을 남겨 둔다
  D.autoEquip(G.own, T.map(m => m.id)); if (FROM && st.no < FROM) return full;
  for (let go = 1; go;) { go = 0; for (const p of ['w', 'a', 't']) for (const m of T) { const now = D.worn(G.own, m.id)[p], a = now ? D.ITEM[now].no : 0, k = D.goods(st.no - 1).filter(k => D.ITEM[k].part === p && !(k in G.own) && D.ITEM[k].cost <= left && (!now || (p !== 't' && D.ITEM[k].no >= a + 7)) && (p !== 't' || (D.ITEM[k].add && !D.CLASS[m.cls].skills.some(s => s[0] === D.ITEM[k].sk)))).sort((x, y) => D.ITEM[y].no - D.ITEM[x].no)[0]; if (k) { D.equip(G.own, k, m.id); left -= D.ITEM[k].cost; G.gold -= D.ITEM[k].cost; G.spent += D.ITEM[k].cost; go = 1; } } }
  D.autoEquip(G.own, T.map(m => m.id)); return full;
}
function hire(G, st, cap) {
  const ids = Object.keys(C.deploy(st, G.party)); for (const e of st.events) for (const d of e.do) if (d.spawn && d.spawn.side === 'P' && !ids.includes(d.spawn.id)) ids.push(d.spawn.id);
  const P = ids.map(i => G.party.find(m => m.id === i)).filter(m => m && !(st.bare || []).includes(m.id)), pr = k => Math.round(D.TROOP[k].cost * (G.flags.discount ? .8 : 1)); let sum = 0, ok = true, full = 0; for (const m of P) m.troops = [];
  for (let q = 0; ok; q++) { ok = false; for (const m of P) { const c = D.CLASS[m.cls]; if (m.troops.length >= Math.min(c.slots, st.cap || 9)) continue; const l = c.hire, k = l[(q + (st.boats && l.includes('navy') ? l.indexOf('navy') * (q % 2) : 0)) % l.length], pick = sum + pr(k) <= cap ? k : l.filter(x => sum + pr(x) <= cap).sort((a, b) => pr(b) - pr(a))[0]; if (pick) { m.troops.push(pick); sum += pr(pick); ok = true; } } }
  for (const m of P) full += Math.min(D.CLASS[m.cls].slots, st.cap || 9); return [sum, P.reduce((s, m) => s + m.troops.length, 0) / full, P];
}
for (let n = 0; n < N; n++) {
  const G = { party: clone(D.PARTY), gold: D.GOLD, flags: {}, own: {}, spent: 0 };
  for (const st of D.STAGES) {
    D.muster(G.party, st); const full = shop(G, st); D.outfit(G.party, G.own); const [cost, fill, P] = hire(G, st, FR < 1 && st.no > 1 && st.no < 28 ? Math.min(G.gold, Math.round(FR * full)) : G.gold), r = R[st.no] = R[st.no] || { w: 0, n: 0, t: 0, f: 0, l: 0, e: 0, g: 0, why: {}, full: 0, inc: 0, own: 0, sp: 0, wear: 0 }; let S, k = 0;
    do { S = play(st, G.party, G.flags, bot); if (!k) { r.n++; if (S.over === 'win') { r.w++; r.t += S.turn; } else { const c = st.loseIf.dead.find(i => { const u = C.byId(S, i); return u && u.hp <= 0; }) || (S.over === 'time' ? 'time' : 'goal'); r.why[c] = (r.why[c] || 0) + 1; } r.f += fill; r.g += G.gold; r.l += P.reduce((s, m) => s + m.lvl, 0) / P.length; const e = S.units.filter(u => u.side === 'E' && u.isCmd); r.e += e.reduce((s, m) => s + m.lvl, 0) / e.length; } } while (S.over !== 'win' && ++k < 3);
    const kills = S.kills, F = S.units.filter(u => u.isCmd && u.side === 'P'), top = Math.max(...F.map(u => u.lvl));
    for (const m of G.party) { const u = C.byId(S, m.id); if (u && u.side === 'P') { m.lvl = u.lvl; m.xp = u.xp; } else m.lvl = Math.max(m.lvl, Math.min(top - 1, m.lvl + 1)); }
    r.full += full; r.inc += st.reward + kills * 3 + S.gold; r.own += Object.keys(G.own).length; r.wear += Object.values(G.own).filter(Boolean).length / (team(G, st).length * 3); r.sp += G.spent; G.gold = Math.max(0, G.gold + st.reward + kills * 3 + S.gold - cost); for (const q in S.flags) if (!['lost', 'escaped', 'wind'].includes(q)) G.flags[q] = S.flags[q];
    for (let g = 0; g < 3; g++) for (const m of G.party) { const p = D.PROMO[m.cls]; if (p && p[0] <= st.no) m.cls = p[1][n % p[1].length]; }
  }
}
if (process.env.JSON_) { console.log(JSON.stringify(R)); process.exit(); }
for (const st of D.STAGES) { const r = R[st.no]; console.log(String(st.no).padStart(2), `${Math.round(r.w / r.n * 100)}%`.padStart(4), `${(r.t / (r.w || 1)).toFixed(1)}턴`, '편성', (r.f / r.n).toFixed(2), '금', Math.round(r.g / r.n), '가득', Math.round(r.full / r.n), '수입', Math.round(r.inc / r.n), '물건', (r.own / r.n).toFixed(1), '착용', (r.wear / r.n).toFixed(2), 'Lv', (r.l / r.n).toFixed(1), '적', (r.e / r.n).toFixed(1), JSON.stringify(r.why)); }
