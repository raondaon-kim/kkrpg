// 난이도 조정(5~28화). 이름 없는 적장은 더하지 않는다. 이미 나오는 적장의 병사를 늘리고, 새 적장은 그 전투에 얽힌 인물만 이유와 함께 나온다.
// lv 상대 레벨 보정, more 더 거느리는 병사, set 자리와 태도, add 처음부터 나오는 인물, late 도중에 오는 인물, keen 약한 부대를 함께 노리고 다치면 물러나는 적. 확인은 tools/campaign.js
(function (root) {
  const D = root.DATA; if (root.NO_BALANCE) return;
  const U = (id, cls, at, troops, ai, d = 0) => ({ side: 'E', id, cls, at, troops: troops.split(' '), d, ...(typeof ai === 'number' ? { ai: 'hold', wake: ai } : { ai }) });
  const LV = D.LV = { 5: 0, 6: 2, 7: 2, 8: 1, 9: 0, 10: 1, 11: 3, 12: 4, 13: 1, 14: 0, 15: 2, 16: -1, 17: 5, 18: 5, 19: -3, 20: 3, 21: 0, 22: 3, 23: -1, 24: 5, 25: 5, 26: 3, 27: 5, 28: 3 };
  if (root.LV_) Object.assign(LV, root.LV_);
  D.BALANCE = {
    5: { more: { gl: 'inf', wanglang: 'pike' } },
    6: { more: { yanyu: 'cav bow inf', yanbaihu: 'guard guard bow', xugong: 'bow bow' }, set: { yanyu: { wake: 2 }, yanbaihu: { wake: 2 }, xugong: { lvl: 10 } }, goal: ['엄여와 엄백호를 쓰러뜨린다', { kill: ['yanyu', 'yanbaihu'] }], add: [U('guest1', 'stalker', [15, 7], 'bow bow inf inf', 2), U('guest2', 'stalker', [15, 10], 'bow inf inf', 2)],
      say: [['guest1', 'P', 1, 'guest1: 허 태수께 밥을 얻어먹은 몸이다. 저 붉은 두건의 얼굴을 똑똑히 봐 두어라.']], dead: { guest1: 'guest1: …얼굴은 외웠다. 오늘이 아니어도 된다. (숲속으로 사라진다)', guest2: 'guest2: 산으로 흩어져라. 태수님의 은혜는 언젠가 갚는다.' }, who: { guest1: '6·9', guest2: '6·9' } },
    7: { more: { hc: 'inf', liuxun: 'cav', huangshe: 'navy' } },
    8: { more: { huangzu: 'guard bow', liuhu: 'pike', hanxi: 'navy' }, set: { liuhu: { at: [8, 6] }, hanxi: { at: [8, 10] } }, add: [U('huangshe', 'fleet', [13, 8], 'navy navy navy bow', 2)],
      say: [['huangshe', 'P', 1, 'huangshe: 아버지, 말씀드린 그대로입니다. 손책이 강을 거슬러 왔습니다! 앞은 제가 막겠습니다!']], dead: { huangshe: 'huangshe: 아버지… 배를… 배를 내십시오….' }, who: { huangshe: '7·8' } },
    10: { more: { chendeng: 'guard', gg: 'guard', g1: 'cav', g2: 'cav' } },
    11: { more: { mc1: 'navy bow', mc2: 'navy bow', huangzu: 'pike bow' } },
    12: { more: { caimao: 'navy', zhangyun: 'navy', caocao: 'guard' } },
    13: { more: { niujin: 'inf', w2: 'cav', caoren: 'guard' }, late: [[4, U('yuejin', 'brute', [22, 1], 'inf inf cav bow', 'near'), 'yuejin: 양양의 악진이다! 자효, 성문을 닫지 마라. 내가 먼저 들어간다!']],
      dead: { yuejin: 'yuejin: 쳇, 다리가 짧아 늦은 게 아니다…. 물러나라!' }, who: { yuejin: '13·17' }, brief: '북쪽 양양에는 악진이 있다. 강릉에서 싸움이 길어지면 그가 내려온다.' },
    14: { more: { b1: 'bow', b2: 'pike', yanyan: 'pike' } },
    15: { more: {} },
    16: { keen: 1, more: { w3: 'pike' } },
    17: { keen: 1, more: { zhangliao: 'hcav', lidian: 'pike pike', yuejin: 'cav cav' }, set: { yuejin: { ai: 'near' } } },
    18: { keen: 1, more: { zhoucang: 'pike inf', s1: 'cav inf', guanyu: 'hcav inf' }, set: { guanyu: { wake: 2 } }, late: [[2, U('guanping', 'fleet', [14, 5], 'navy navy navy bow', 'camp'), 'guanping: 형주의 수군이 왔다! 여울만 지키고 있으니 강 한가운데가 비었구나. 배를 내라!'], [3, U('liaohua', 'captain', [2, 5], 'navy navy pike bow', 'camp'), 'liaohua: 관 장군의 주부 요화가 상류를 맡겠소!']],
      dead: { guanping: 'guanping: 물살이 이리 셌던가…. 아버님, 배를 물리겠습니다!', liaohua: 'liaohua: 붓 잡던 손이라 그런가…. 오늘은 물러나겠소!' }, who: { guanping: '18·19', liaohua: '18~20·28' }, brief: '관우의 곁에는 맏아들 관평과 주부 요화가 있다. 관평은 형주의 수군을 부린다. 여울만 막아서는 부족하다.' },
    19: { keen: 1, more: { mifang: 'guard' }, late: [['guanyu', U('liaohua', 'captain', [19, 1], 'inf pike bow', 'near'), 'liaohua: 장군, 저도 함께 가겠습니다. 어머니가 강릉성에 계십니다!']],
      dead: { liaohua: 'none: 요화가 눈밭에 쓰러졌다. 병사들은 그가 죽은 줄 알았다. 밤이 되자 그는 일어나 어머니를 업고 서쪽으로 걸었다.' } },
    20: { keen: 1, more: { shamoke: 'inf bow', fengxi: 'pike', huangquan: 'navy', liubei: 'hcav' }, add: [U('liaohua', 'captain', [11, 7], 'inf inf pike bow', 4)],
      say: [['liaohua', 'P', 2, 'liaohua: 죽은 척하고 어머니를 업고 돌아왔다. 관 장군의 원수를 앞에 두고 뒤에 설 수는 없다!']], dead: { liaohua: 'liaohua: 또 살아남는 것인가…. 폐하, 이쪽입니다! 길을 열겠습니다!' } },
    21: { keen: 1, more: { caoren: 'pike' }, late: [[4, U('zhangliao', 'raider', [27, 2], 'hcav cav cav', 'camp', -2), 'zhangliao: 병들었다고 누워 있을 장료가 아니다. 소요진의 아이들이 얼마나 컸는지 보자!']],
      dead: { zhangliao: 'zhangliao: 몸이… 예전 같지 않구나. 강동의 아이들아, 이제 울음을 그쳐도 되겠다.' }, who: { zhangliao: '15·17·21' }, brief: '조비는 병석의 장료까지 배에 태워 조휴에게 보냈다. 손권이 말한다. "병들었어도 장료다. 조심하라."', history: '병든 장료가 조휴와 함께 강가에 나온 일도 기록에 있으며, 그는 그해 세상을 떠났습니다.' },
    22: { keen: 1, more: { zhaoyun: 'pike', chendao: 'guard', s1: 'pike' } },
    23: { keen: 1, more: { caoxiu: 'guard', w1: 'cav', w2: 'cav', jiakui: 'cav' } },
    24: { keen: 1, more: { manchong: 'guard', w1: 'bow', w2: 'bow', w3: 'cav', w4: 'cav cav' } },
    25: { keen: 1, more: { huzhi: 'pike guard bow', w1: 'pike guard bow', wangchang: 'cav pike bow', amb: 'inf bow' }, late: [[7, U('simashi', 'royal', [23, 3], 'hcav cav guard bow', 'near'), 'simashi: 아버님보다 한발 먼저 왔다. 제갈량이 없는 지금, 양양을 내줄 까닭이 없다!']],
      dead: { simashi: 'simashi: 늦었군. 물러난다. 낙양에서 다시 보자.' }, who: { simashi: '25·26' }, set: { huzhi: { at: [20, 8] }, wangchang: { wake: 1 }, w1: { ai: 'hold', wake: 3 } } },
    26: { keen: 1, more: { simayi: 'hcav', simashi: 'guard', guohuai: 'cav', w2: 'cav' }, add: [U('wangchang', 'schemer', [15, 10], 'pike guard bow bow', 'guard')],
      say: [['wangchang', 'P', 1, 'wangchang: 번성을 잃고 여기까지 물러났소. 이 문마저 내줄 수는 없소.']], dead: { wangchang: 'wangchang: 신중히 물러나고 또 물러났건만… 이제 물러날 곳이 없구려.' }, who: { wangchang: '25·26' } },
    27: { keen: 1, more: { weiyan: 'pike bow', s1: 'cav', s2: 'pike' } },
    28: { keen: 1, more: { jiangwei: 'guard', zhangyi: 'pike', liaohua: 'pike', s1: 'pike' }, add: [U('wangping', 'spearman', [22, 5], 'pike guard bow bow', 'guard')],
      say: [['wangping', 'P', 1, 'wangping: 한중의 은혜는 잊지 않았소, 노장군. 그래도 이 산길을 지키는 것이 내 일이오.']], dead: { wangping: 'wangping: 글자는 열 개도 모르지만… 물러날 때는 아오. 병사들을 집으로 보내 주시오.' }, who: { wangping: '27·28' } },
  };
  for (const st of D.STAGES) {
    const b = D.BALANCE[st.no] || {}, lv = LV[st.no] || 0; if (b.keen) st.keen = 1;
    const E = [...st.units, ...st.events.flatMap(e => e.do.map(d => d.spawn).filter(Boolean))].filter(x => x.side === 'E'), l0 = E.length ? Math.round(E.reduce((s, x) => s + x.lvl, 0) / E.length) : 1;
    for (const x of E) { x.lvl = Math.max(1, x.lvl + lv); if (b.more && b.more[x.id]) x.troops = [...x.troops, ...b.more[x.id].split(' ')]; if (b.set && b.set[x.id]) Object.assign(x, b.set[x.id]); }
    const mk = ({ d, ...x }) => ({ ...x, lvl: Math.max(1, l0 + lv + d) });
    for (const x of b.add || []) st.units.push(mk(x));
    for (const [id, when, turn, t] of b.say || []) st.events.push({ id: 'say_' + id, when, turn, do: [{ say: D.T(t) }] });
    for (const [turn, x, t] of b.late || []) { const d = [{ spawn: mk(x) }, { say: D.T(t) }]; if (typeof turn === 'number') st.events.push({ id: 'in_' + x.id, when: 'E', turn, do: d }); else { const e = st.events.find(e => e.do.some(q => q.spawn && q.spawn.id === turn)); const i = e.do.map(q => !!q.spawn).lastIndexOf(true); e.do.splice(i + 1, 0, d[0]); e.do.push(d[1]); } }
    for (const id in b.dead || {}) st.events.push({ id: 'out_' + id, dead: id, do: [{ say: D.T(b.dead[id]) }] });
    if (b.goal) [st.goal, st.win] = b.goal;
    if (b.brief) st.brief.push(b.brief); if (b.history) st.history += ' ' + b.history;
    for (const id in b.who || {}) D.WHO[id].in = b.who[id];
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
