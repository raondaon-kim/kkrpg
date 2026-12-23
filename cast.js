// 5화 이후의 인물, 병과, 책략, 합류. data.js 의 표에 이어 붙인다.
(function (root) {
  const D = root.DATA;
  // 대사 묶음: "누구: 말" 한 줄씩. "?물음|답=깃발|답=깃발" 은 선택지, "!duel a b" 는 일기토
  D.T = s => s.trim().split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    if (l[0] === '?') { const [q, ...o] = l.slice(1).split('|'); return { ask: q, opts: o.map(x => x.split('=')) }; }
    if (l[0] === '@') return { art: l.slice(1) };
    if (l.startsWith('!duel')) return { duel: l.split(' ').slice(1) };
    const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  });
  // 상대 장수 한 줄 정의. ai: 숫자면 그 턴까지 기다림, [x,y] 면 그 칸으로 달아남
  D.U = (id, cls, lvl, at, troops, ai = 'near', o = {}) => ({ id, side: 'E', cls, lvl, at, troops: troops ? troops.split(' ') : [], ...(typeof ai === 'number' ? { ai: 'hold', wake: ai } : Array.isArray(ai) ? { ai: 'flee', flee: ai } : { ai }), ...o });

  Object.assign(D.SKILL, {
    gale: { n: '질풍', c: 8, to: 'self', bufA: 3, bufM: 2, fx: 'charge', d: '북소리가 닿는 아군의 이동을 2, 공격을 3 올린다' },
    laststand: { n: '결사', c: 9, to: 'self', bufA: 4, bufD: 5, fx: 'ward', d: '북소리가 닿는 아군의 공격을 4, 방어를 5 올린다' },
    snipe: { n: '저격', c: 5, to: 'foe', r: 5, pow: 4.8, el: 'arrow', fx: 'arrow', d: '다섯 칸 밖의 적 하나를 정확히 쏜다' },
    volley: { n: '일제사격', c: 8, to: 'zone', r: 5, rad: 1, pow: 2.8, el: 'arrow', fx: 'arrow', d: '다섯 칸에 화살비를 내린다. 산에서는 덜 듣는다' },
    parley: { n: '설득', c: 5, to: 'foe', r: 4, deb: { mute: 1, slow: 2, A: -5 }, fx: 'hush', d: '적 하나의 마음을 흔든다. 지휘 보정을 잃고 공격과 이동이 준다' },
    inferno: { n: '연영화공', c: 14, to: 'zone', r: 5, rad: 2, pow: 3.1, el: 'fire', fx: 'meteor', d: '이어진 진영을 통째로 태운다. 열세 칸을 불바다로 만든다' },
    maze: { n: '팔진', c: 9, to: 'zone', r: 5, rad: 2, deb: { mute: 1, slow: 4 }, fx: 'hush', d: '돌로 쌓은 진에 가둔다. 넓은 곳의 적이 지휘를 잃고 거의 움직이지 못한다' },
  });
  D.ELEMENT.arrow = { h: .75, f: .8, '.': 1.05, r: 1.1, b: 1.2 };

  const K = (n, type, at, df, mv, A, Dd, R, slots, hire, skills, d, o = {}) => ({ n, type, at, df, mv, A, D: Dd, R, slots, hire: hire.split(' ').filter(Boolean), skills: skills.split(' ').filter(Boolean).map(s => { const [k, l] = s.split('@'); return [k, +(l || 1)]; }), ...(d ? { d } : {}), ...o });
  Object.assign(D.CLASS, {
    // 아군
    twin: K('쌍극의 용사', 'cav', 29, 22, 7, 5, 3, 3, 3, 'cav bow inf', 'snipe roar charge@9'),
    shield: K('호위대장', 'inf', 25, 27, 5, 3, 7, 3, 3, 'guard inf pike', 'ward roar laststand@12'),
    lord: K('젊은 주군', 'inf', 22, 23, 6, 4, 5, 4, 4, 'guard bow navy inf', 'mend rally again@12'),
    king: K('오의 주인', 'inf', 26, 28, 6, 6, 7, 5, 5, 'guard bow navy hcav', 'mend rally again parley', '사람을 부리는 길. 북소리가 멀리 닿고 회복과 재정비를 함께 쓴다.'),
    silk: K('금범의 도적', 'navy', 30, 21, 7, 6, 2, 3, 4, 'navy inf cav', 'gale roar charge@14'),
    student: K('오하의 아몽', 'inf', 26, 22, 6, 4, 4, 3, 4, 'inf navy bow', 'charge hush@13'),
    whiteclad: K('백의도독', 'inf', 27, 26, 7, 5, 6, 4, 5, 'navy bow guard inf', 'hush gale again mend', '싸우지 않고 이기는 길. 흰옷으로 강을 건너 적의 마음을 먼저 무너뜨린다.'),
    vanguard: K('호위장군', 'inf', 32, 25, 6, 8, 3, 4, 5, 'inf hcav navy', 'charge laststand rock fire', '먼저 성벽에 오르는 길. 공격 보정이 크고 돌격과 결사를 쓴다.'),
    brave: K('복수의 쌍검', 'inf', 28, 23, 6, 5, 4, 3, 3, 'inf cav navy', 'charge roar laststand@15'),
    envoy: K('큰 곳간의 책사', 'inf', 20, 22, 6, 4, 5, 4, 4, 'bow guard inf', 'parley mend rally again@15'),
    bulwark: K('강을 지키는 벽', 'navy', 25, 26, 5, 3, 6, 3, 3, 'navy guard bow', 'ward volley hush@15'),
    snowblade: K('눈 속의 칼', 'inf', 30, 23, 6, 6, 3, 3, 3, 'inf guard navy', 'charge gale@15 roar'),
    steady: K('흔들리지 않는 성', 'pike', 26, 27, 5, 4, 6, 3, 4, 'pike guard bow', 'ward mend rock laststand'),
    vigor: K('유수독', 'cav', 30, 24, 7, 6, 3, 3, 4, 'cav pike inf', 'charge roar hush'),
    clerk: K('서생', 'inf', 21, 22, 6, 5, 5, 4, 4, 'bow inf guard', 'fire hush mend@18 blaze@20'),
    firelord: K('불의 대도독', 'inf', 26, 26, 6, 7, 5, 5, 5, 'bow guard hcav inf', 'fire inferno hush rally', '한 번에 태우는 길. 이릉의 불을 다시 일으키는 연영화공을 쓴다.'),
    warden: K('사직의 신하', 'inf', 25, 29, 6, 5, 8, 5, 5, 'guard pike bow navy', 'blaze maze ward again', '무너지지 않는 길. 제갈량의 팔진을 배워 적을 가둔다.'),
    hegemon: K('강동의 패왕', 'cav', 36, 27, 8, 9, 4, 4, 5, 'hcav cav navy inf', 'charge roar rock gale', '맨 앞에서 부수는 길의 끝. 더 멀리 달리고 질풍으로 모두를 이끈다.'),
    drumking: K('북을 치는 왕', 'cav', 31, 30, 7, 7, 8, 6, 5, 'cav guard navy bow', 'charge rally again laststand', '모두와 함께 달리는 길의 끝. 북소리가 여섯 칸까지 닿는다.'),
    grand: K('적벽의 대도독', 'navy', 29, 27, 6, 7, 6, 5, 5, 'navy bow guard', 'fire inferno mend rally', '강 전체를 태우는 길의 끝. 연영화공을 쓴다.'),
    oracle: K('천하이분의 책사', 'inf', 26, 26, 6, 6, 7, 6, 5, 'bow guard inf navy', 'flood hush again maze', '판을 뒤집는 길의 끝. 팔진으로 넓은 곳의 적을 묶는다.'),
    prodigy: K('재기 넘치는 조카', 'inf', 29, 25, 6, 6, 5, 4, 4, 'inf guard bow', 'parley fire volley'),
    // 상대
    magnate: K('회계태수', 'inf', 20, 21, 4, 3, 5, 4, 0, '', 'rally hush'),
    tigerking: K('백호', 'inf', 27, 20, 6, 4, 2, 3, 0, '', 'roar charge'),
    stalker: K('식객', 'bow', 27, 18, 6, 0, 0, 2, 0, '', '', '', { rng: 2 }),
    fleet: K('수군대장', 'navy', 25, 22, 6, 4, 4, 4, 0, '', 'volley'),
    schemer: K('광릉태수', 'inf', 23, 24, 5, 4, 5, 5, 0, '', 'hush fire rally'),
    lordwei: K('위공', 'cav', 28, 27, 6, 7, 6, 5, 0, '', 'rally hush blaze'),
    raider: K('소요진의 악몽', 'cav', 38, 28, 8, 7, 4, 4, 0, '', 'roar'),
    bastion: K('철벽', 'inf', 26, 29, 5, 3, 7, 4, 0, '', 'ward rock'),
    engineer: K('성을 지키는 자', 'bow', 24, 28, 5, 4, 7, 5, 0, '', 'fire ward volley', '', { rng: 2 }),
    royal: K('종실의 용장', 'cav', 31, 25, 7, 6, 4, 4, 0, '', 'charge'),
    fox: K('늙은 여우', 'cav', 30, 31, 6, 7, 8, 5, 0, '', 'hush flood blaze rally'),
    captain: K('부장', 'inf', 25, 23, 5, 3, 3, 3, 0, '', ''),
    horseman: K('기병대장', 'cav', 27, 22, 7, 4, 2, 3, 0, '', ''),
    spearman: K('창병대장', 'pike', 25, 24, 5, 3, 4, 3, 0, '', ''),
    bowman: K('궁병대장', 'bow', 25, 20, 5, 4, 2, 3, 0, '', 'volley@12', '', { rng: 2 }),
    warsaint: K('한수정후', 'cav', 38, 30, 7, 7, 6, 4, 0, '', 'flood roar'),
    liege: K('한중왕', 'inf', 27, 27, 6, 5, 6, 5, 0, '', 'rally mend'),
    wildking: K('오계만왕', 'inf', 34, 23, 6, 6, 2, 3, 0, '', 'roar'),
    dragon: K('상산의 창', 'cav', 37, 31, 8, 6, 6, 4, 0, '', 'laststand'),
    rebel: K('뒤통수의 뼈', 'inf', 36, 27, 6, 7, 4, 4, 0, '', 'roar charge rock'),
    successor: K('기린의 후계자', 'cav', 35, 30, 7, 7, 6, 5, 0, '', 'fire rock maze'),
    gorge: K('관문의 노장', 'bow', 27, 26, 5, 4, 6, 4, 0, '', 'rock volley', '', { rng: 2 }),
  });
  // 전직: [이 전투를 마친 뒤, 고를 수 있는 길]
  D.PROMO = { heir: [3, ['conqueror', 'banner']], scholar: [3, ['admiral', 'sage']], conqueror: [13, ['hegemon']], banner: [13, ['drumking']], admiral: [14, ['grand']], sage: [14, ['oracle']], student: [16, ['whiteclad', 'vanguard']], lord: [17, ['king']], clerk: [20, ['firelord', 'warden']] };

  // 합류하는 장수. no 부터 쓸 수 있고, till 까지 함께한다(역사에서 세상을 떠난 때)
  D.JOIN = {
    taishici: { no: 5, till: 10, cls: 'twin', troops: ['cav', 'cav', 'bow'] },
    zhoutai: { no: 9, till: 21, cls: 'shield', troops: ['guard', 'inf', 'inf'] },
    sunquan: { no: 10, till: 28, cls: 'lord', troops: ['guard', 'bow', 'inf'] },
    lvmeng: { no: 11, till: 19, cls: 'student', troops: ['inf', 'inf', 'navy', 'bow'] },
    ganning: { no: 11, till: 20, cls: 'silk', troops: ['navy', 'navy', 'inf'] },
    lingtong: { no: 11, till: 17, cls: 'brave', troops: ['inf', 'inf', 'navy'] },
    lusu: { no: 12, till: 18, cls: 'envoy', troops: ['bow', 'guard', 'inf'] },
    xusheng: { no: 15, till: 23, cls: 'bulwark', troops: ['navy', 'guard', 'bow'] },
    dingfeng: { no: 13, till: 28, cls: 'snowblade', troops: ['inf', 'inf', 'guard'] },
    luxun: { no: 19, till: 28, cls: 'clerk', troops: ['bow', 'bow', 'guard', 'inf'] },
    zhuran: { no: 19, till: 28, cls: 'steady', troops: ['pike', 'guard', 'bow'] },
    zhuhuan: { no: 21, till: 28, cls: 'vigor', troops: ['cav', 'pike', 'cav'] },
    zhugeke: { no: 25, till: 28, cls: 'prodigy', troops: ['inf', 'guard', 'bow'] },
  };
  const LAST = { sunjian: 2, huanggai: 13, chengpu: 14, zhouyu: 23 };
  // 이 전투에 나설 수 있는 장수를 채우고, 뒤처진 장수는 부대 수준에 맞춘다
  D.muster = (party, st) => {
    for (const [id, j] of Object.entries(D.JOIN)) if (st.no >= j.no && st.no <= j.till && !party.some(m => m.id === id)) party.push({ id, cls: j.cls, lvl: (st.lv || 5) - 1, xp: 0, troops: [...j.troops] });
    if (st.lv) for (const m of party) m.lvl = Math.max(m.lvl, st.lv - 1);
    return party;
  };
  D.around = (id, no) => no <= ((D.JOIN[id] || {}).till ?? LAST[id] ?? 99);

  const W = (n, h, nat, life, i, role, o = {}) => ({ n, h, nat, life, in: i, role, ...o });
  Object.assign(D.WHO.sunce, { in: '2~28', life: '175~ (역사에서는 200년에 죽음)', age: [[10, 'sunce2'], [20, 'sunce3']] });
  Object.assign(D.WHO.zhouyu, { in: '3~23', life: '175~228 (역사에서는 210년에 죽음)', age: [[18, 'zhouyu2']] });
  Object.assign(D.WHO.sunquan, { in: '10~28', life: '182~', age: [[18, 'sunquan2']] });
  D.WHO.chengpu.in = '1~14'; D.WHO.huanggai.in = '1~13'; D.WHO.jiangqin.in = '3·15·17'; D.WHO.zhoutai.in = '3~21'; D.WHO.huangzu.in = '2·8·11'; D.WHO.taishici.in = '4~10'; D.WHO.yuanshu.in = '이야기 속';
  Object.assign(D.WHO, {
    sunce2: { n: '손책', nat: 'wu' }, sunce3: { n: '손책', nat: 'wu' }, zhouyu2: { n: '주유', nat: 'wu' }, sunquan2: { n: '손권', nat: 'wu' },
    captain: { n: '부장', nat: 'etc' }, weicaptain: { n: '위의 부장', nat: 'wei' }, shucaptain: { n: '촉의 부장', nat: 'shu' }, weisoldier: { n: '위 병사', nat: 'wei' }, shusoldier: { n: '촉 병사', nat: 'shu' },
    // 오
    sunjing: W('손정', '孫靜 유대', 'wu', '?', '5', '손견의 막내아우. 고향을 지키며 벼슬을 마다했지만, 사독으로 돌아가는 길을 조카에게 일러 준다.'),
    yufan: W('우번', '虞翻 중상', 'wu', '164~233', '5·19', '왕랑을 끝까지 따른 선비. 손책의 벗이 되고, 바른말을 참지 못해 평생 손해를 본다.'),
    daqiao: W('대교', '大喬', 'wu', '?', '7·9·28', '환성 교공의 큰딸. 손책의 아내. 붉은 두건이 해질 때마다 다시 꿰맨 사람.'),
    xiaoqiao: W('소교', '小喬', 'wu', '?', '7·14·23', '환성 교공의 작은딸. 주유의 아내. 거문고가 틀리면 주유가 돌아본다는 걸 알고 일부러 틀린다.'),
    lvmeng: W('여몽', '呂蒙 자명', 'wu', '178~219', '11~19', '글을 모르던 싸움꾼에서 나라의 도독이 된 사람. 흰옷을 입고 강을 건너 형주를 얻는다.'),
    ganning: W('감녕', '甘寧 흥패', 'wu', '?~220년 무렵', '11~20', '비단 돛에 방울을 단 강도였다. 황조에게 푸대접을 받다가 오로 넘어온다. 능통의 아버지를 죽인 사람이기도 하다.'),
    lingtong: W('능통', '凌統 공적', 'wu', '189~217', '11~17', '열다섯에 아버지를 잃었다. 원수 감녕과 한편에서 싸워야 하는 젊은 장수.'),
    lusu: W('노숙', '魯肅 자경', 'wu', '172~217', '12~18', '곳간 하나를 통째로 내준 호걸. 유비와 손잡아야 산다고 끝까지 믿은 사람.'),
    dingfeng: W('정봉', '丁奉 승연', 'wu', '?~271', '13~28', '눈 속에서 갑옷을 벗고 단도만 들고 달린 용사. 손가 삼대 뒤까지 살아남는다.'),
    xusheng: W('서성', '徐盛 문향', 'wu', '?~225년 무렵', '15~21', '하룻밤에 가짜 성벽 수백 리를 세워 조비를 돌려보낸 장수.'),
    chenwu: W('진무', '陳武 자열', 'wu', '177~215', '17', '눈이 붉은 여강의 용사. 소요진에서 손권의 등을 지키다 죽는다.'),
    luxun: W('육손', '陸遜 백언', 'wu', '183~245', '19~28', '손책과 악연이 있는 육씨 집안의 서생. 이릉의 불로 나라를 구한다.'),
    zhuran: W('주연', '朱然 의봉', 'wu', '182~249', '19~28', '키는 작아도 물러난 적이 없는 장수. 강릉을 여섯 달 지켜 낸다.'),
    panzhang: W('반장', '潘璋 문규', 'wu', '?~234', '19', '빚쟁이에 난봉꾼이지만 싸움터에서는 누구보다 먼저 길목을 막는다.'),
    zhuhuan: W('주환', '朱桓 휴목', 'wu', '177~238', '21~28', '병사 만 명의 이름을 외운 장수. 텅 빈 유수에서 조인을 맞는다.'),
    zhoufang: W('주방', '周魴 자어', 'wu', '?', '23', '머리카락을 잘라 거짓 항복을 믿게 한 파양태수.'),
    zhugeke: W('제갈각', '諸葛恪 원손', 'wu', '203~253', '25~28', '제갈근의 아들이자 제갈량의 조카. 말로는 누구에게도 지지 않는다.'),
    sunshangxiang: W('손부인', '孫夫人', 'wu', '?', '13·22', '손책과 손권의 누이. 칼 찬 시녀 백 명을 거느렸다. 유비에게 시집갔다가 돌아온다.'),
    zhangzhao: W('장소', '張昭 자포', 'wu', '156~236', '9·12·23', '손책이 스승처럼 모신 문신. 늘 가장 듣기 싫은 말을 가장 먼저 한다.'),
    // 군웅
    wanglang: W('왕랑', '王朗 경흥', 'etc', '?~228', '5', '회계태수. 학문이 깊은 선비로, 이길 수 없는 줄 알면서도 땅을 지키려 한다.'),
    zhouxin: W('주흔', '周昕 대명', 'etc', '?~196', '5', '왕랑의 장수. 사독으로 돌아온 손책을 막으러 달려온다.'),
    yanbaihu: W('엄백호', '嚴白虎', 'etc', '?', '6', '오정 산채의 우두머리. 만여 명을 모아 스스로 백호라 부른다.'),
    yanyu: W('엄여', '嚴輿', 'etc', '?~197년 무렵', '6', '엄백호의 아우. 담판하러 왔다가 손책의 손극에 놀란다.'),
    xugong: W('허공', '許貢', 'etc', '?~200년 무렵', '6', '전 오군태수. 손책을 항우에 빗대어 조조에게 밀서를 보낸다.'),
    liuxun: W('유훈', '劉勳 자대', 'etc', '?', '7', '여강태수. 창고를 털러 나갔다가 집을 빼앗긴다.'),
    huangshe: W('황사', '黃射', 'etc', '?', '7', '황조의 맏아들. 수군 오천을 이끌고 유훈을 도우러 온다.'),
    liuhu: W('유호', '劉虎', 'etc', '?~199', '8', '유표의 조카. 긴 창 부대 오천을 이끌고 황조를 돕는다.'),
    hanxi: W('한희', '韓晞', 'etc', '?~199', '8', '유표가 보낸 구원군의 선봉장.'),
    guest1: W('허공의 식객', '', 'etc', '?~200', '9', '주인의 원수를 갚으려고 세 해를 기다린 이름 없는 사람들.'),
    guest2: { n: '식객', nat: 'etc' }, guest3: { n: '식객', nat: 'etc' },
    yanyan: W('엄안', '嚴顏', 'etc', '?', '14', '익주의 늙은 장수. 머리 잘린 장군은 있어도 항복하는 장군은 없다고 말한 사람.'),
    panghxi: W('방희', '龐羲', 'etc', '?', '14', '유장의 사돈. 파군의 관문을 지킨다.'),
    // 위
    chendeng: W('진등', '陳登 원룡', 'wei', '163~201년 무렵', '10', '조조가 임명한 광릉태수. 적은 병사로 두 번이나 강동군을 물리쳤다.'),
    caocao: W('조조', '曹操 맹덕', 'wei', '155~220', '12·15', '천하의 절반을 쥔 사람. "아들을 낳으려면 손중모 같아야 한다"고 감탄한다.'),
    caimao: W('채모', '蔡瑁 덕규', 'wei', '?', '12', '형주의 수군을 이끌고 조조에게 넘어간 장수.'),
    zhangyun: W('장윤', '張允', 'wei', '?', '12', '채모와 함께 형주 수군을 맡은 장수.'),
    caoren: W('조인', '曹仁 자효', 'wei', '168~223', '13·21', '포위된 부하를 구하러 수십 기로 뛰어드는 위의 철벽.'),
    niujin: W('우금', '牛金', 'wei', '?', '13', '조인의 부장. 삼백 명으로 수천을 향해 나선다.'),
    zhangliao: W('장료', '張遼 문원', 'wei', '169~222', '15·17', '팔백 명으로 십만을 꺾은 장수. 강동에서는 그 이름에 아이도 울음을 그쳤다.'),
    zhuguang: W('주광', '朱光', 'wei', '?', '16', '여강태수. 환성에 논을 일구어 조조의 군량을 댄다.'),
    lidian: W('이전', '李典 만성', 'wei', '?', '17', '장료와 사이가 나빴지만, 나라의 일이라며 함께 문을 연다.'),
    yuejin: W('악진', '樂進 문겸', 'wei', '?~218', '17', '몸집은 작지만 늘 먼저 성벽에 오른 장수.'),
    caopi: W('조비', '曹丕 자환', 'wei', '187~226', '21', '한나라를 끝내고 위의 황제가 된 사람. 장강 앞에서 세 번 돌아선다.'),
    caoxiu: W('조휴', '曹休 문열', 'wei', '?~228', '21·23', '조조가 "우리 집 천리마"라 부른 장수. 석정에서 모든 것을 잃는다.'),
    changdiao: W('상조', '常雕', 'wei', '?~223', '21', '조인의 명으로 오군 가족들이 있는 섬을 치는 장수.'),
    jiakui: W('가규', '賈逵 양도', 'wei', '174~228', '23', '패배를 예감하고 밤낮으로 달려온 예주자사.'),
    manchong: W('만총', '滿寵 백녕', 'wei', '?~242', '24', '합비 서쪽에 새 성을 쌓은 노장. 불로 공성 무기를 태운다.'),
    huzhi: W('호질', '胡質 문덕', 'wei', '?~250', '25', '형주자사. 번성을 지키는 청렴한 장수.'),
    wangchang: W('왕창', '王昶 문서', 'wei', '?~259', '25', '신중하고 빈틈없는 위의 장수.'),
    simayi: W('사마의', '司馬懿 중달', 'wei', '179~251', '26', '제갈량도 끝내 꺾지 못한 기다림의 명수. 낙양 앞에서 손책과 마주한다.'),
    simashi: W('사마사', '司馬師 자원', 'wei', '208~255', '26', '사마의의 맏아들. 전투 전날에도 푹 잤다는 사람.'),
    guohuai: W('곽회', '郭淮 백제', 'wei', '?~255', '26', '서쪽 국경에서 평생 촉과 싸운 장수.'),
    caorui: W('조예', '曹叡 원중', 'wei', '204?~239', '26', '위의 황제. 궁궐을 짓느라 나라를 비웠지만 싸움을 보는 눈은 밝았다.'),
    // 촉
    liubei: W('유비', '劉備 현덕', 'shu', '161~223', '12·20·22', '짚신을 삼던 황실의 먼 자손. 아우의 원수를 갚으려다 모든 것을 태운다.'),
    zhugeliang: W('제갈량', '諸葛亮 공명', 'shu', '181~234', '12·25', '천하를 셋으로 나눈 사람. 오장원의 가을바람에 진다.'),
    guanyu: W('관우', '關羽 운장', 'shu', '?~219', '18·19', '형주를 지키던 미염공. 북쪽을 떨게 한 순간, 등 뒤에서 강을 건너온다.'),
    zhoucang: W('주창', '周倉', 'shu', '소설의 인물', '18·19', '관우의 칼을 들고 따른 사람. 정사에는 나오지 않는다.'),
    guanping: W('관평', '關平', 'shu', '?~219', '19', '관우의 맏아들. 끝까지 아버지 곁에 남는다.'),
    mifang: W('미방', '麋芳 자방', 'shu', '?', '19', '유비의 처남이자 남군태수. 관우의 꾸짖음이 두려워 성문을 연다.'),
    huangquan: W('황권', '黃權 공형', 'shu', '?~240', '20', '강을 따라 내려가지 말라고 말렸던 사람.'),
    shamoke: W('사마가', '沙摩柯', 'shu', '?~222', '20', '오계의 만왕. 유비를 도우러 산에서 내려왔다.'),
    fengxi: W('풍습', '馮習 휴원', 'shu', '?~222', '20', '이릉에서 촉군 전체를 이끈 대독.'),
    zhaoyun: W('조운', '趙雲 자룡', 'shu', '?~229', '22', '백제성으로 달려온 구원군. 오와 싸우면 안 된다고 가장 먼저 말한 장수다.'),
    chendao: W('진도', '陳到 숙지', 'shu', '?', '22', '유비의 친위대 백이병을 이끄는 장수.'),
    liushan: W('유선', '劉禪 공사', 'shu', '207~271', '22·27·28', '유비의 아들. 싸움을 싫어한다. 비웃음을 사지만 사람을 덜 죽이는 길을 안다.'),
    weiyan: W('위연', '魏延 문장', 'shu', '?~234 (이 이야기에서는 236)', '27', '자오곡으로 단숨에 장안을 치자던 용장. 제갈량이 죽자 홀로 남는다.'),
    wangping: W('왕평', '王平 자균', 'shu', '?~248', '27', '글자는 열 개도 몰랐지만 산을 읽을 줄 알았던 장수.'),
    jiangwei: W('강유', '姜維 백약', 'shu', '202~264', '27·28', '제갈량이 고른 마지막 제자. 나라보다 오래 싸운다.'),
    zhangyi: W('장익', '張翼 백공', 'shu', '?~264', '28', '원정을 가장 반대했지만 가장 끝까지 따라간 장수.'),
    liaohua: W('요화', '廖化 원검', 'shu', '?~264', '28', '관우의 옛 부하. 죽은 척하고 어머니를 업은 채 촉으로 돌아왔다.'),
  });
  D.WHO.taishici.nat = 'wu';
  { const o = D.STAGES[3].outro; D.STAGES[3].outro = { flag: 'taishi', yes: o.taishi, no: o.base, end: o.end }; }
  D.STOPS = { 3: { h: '강을 건너기 전 하루', t: '네 해가 흘렀습니다. 역양으로 떠나기 전, 한 곳에만 들를 시간이 있습니다.', own: 'niuzhu', list: D.PLACES } };
  D.PLACES.forEach(p => { if (p.flag !== 'sage') p.once = 3; });
})(typeof globalThis !== 'undefined' ? globalThis : this);
