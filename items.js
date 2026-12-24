// 아이템. 전투를 하나 끝낼 때마다 무기·갑옷·보물이 하나씩 새로 들어온다. 뒤로 갈수록 좋고 비싸다. 모두 하나뿐이다
(function (root) {
  const D = root.DATA;
  // 전투 번호 | 무기 | 갑옷 | 보물. 물건마다 [그림, 이름, 유래], 보물은 뒤에 책략: '+rally' 책략 추가, '*rally' 그 책략을 한 번 더 쓸 만큼 책략치 확대
  const RAW = [
    [1, ['blade', '서량 환수도', '양인성에 버려진 서량 기병의 고리칼'], ['armor', '서량 가죽갑옷', '동탁의 군사가 벗어 던지고 달아난 갑옷'], ['drum', '장사의 북채', '손견의 군사가 장사에서부터 두드린 북채', '+rally']],
    [2, ['spear', '다시 벼린 현산창', '현산에서 부러진 창을 녹여 다시 벼렸다'], ['armor', '장사군 비늘갑', '손견을 따르던 병사들이 입던 갑옷'], ['letter', '환계의 편지', '적장의 마음을 돌려 손견의 시신을 찾아온 글', '+parley']],
    [3, ['halberd', '우저의 철극', '우저 창고에서 나온 새 극'], ['shield', '뱃사람의 등나무 방패', '장강의 뱃사람들이 화살을 막던 방패'], ['book', '우저의 군량 장부', '다친 병사부터 먹이는 법이 적혀 있다', '*mend']],
    [4, ['halberd', '태사자의 단극', '신정에서 손책이 태사자의 등에서 뽑은 작은 극'], ['helm', '돌려받은 투구', '태사자가 신정에서 빼앗았다가 돌려준 투구'], ['horn', '신정의 호각', '비 내리는 고개에 울리던 호각', '+roar']],
    [5, ['sword', '월나라 청동검', '회계의 옛 무덤에서 나와도 녹슬지 않은 검'], ['armor', '회계 물소갑옷', '왕랑의 곳간에 있던 물소 가죽 갑옷'], ['lamp', '손정의 횃불', '고릉의 밤을 속인 횃불', '+fire']],
    [6, ['axe', '산월의 쌍날도끼', '백호의 산채에서 거둔 도끼'], ['armor', '산월의 등갑', '기름에 재운 등나무로 엮었다'], ['letter', '허공의 밀서 초고', '한 줄로 사람을 역적으로 만드는 글솜씨', '+hush']],
    [7, ['sword', '원술의 장식검', '황제를 자칭한 이의 검. 뜻밖에 날이 좋다'], ['armor', '원술의 금실갑옷', '환성 창고에 쌓여 있던 갑옷'], ['lute', '환성 악공의 악보', '지친 병사를 일으키는 가락', '*rally']],
    [8, ['bow', '사선의 쇠뇌', '황조의 배에 걸려 있던 쇠뇌'], ['shield', '유호군 큰 방패', '형주의 창병 오천이 들었던 방패'], ['lamp', '사선의 마른 풀단', '바람만 맞으면 배 한 척을 태운다', '*fire']],
    [9, ['spear', '단도 숲의 사냥창', '손책이 놓쳤던 사냥창'], ['armor', '대교가 누빈 속갑옷', '백 날을 누워 있던 남편을 위해 누볐다'], ['bow', '식객의 화살', '단도의 숲에서 뽑아낸 화살', '+snipe']],
    [10, ['spear', '광릉의 강철창', '진등의 병사들이 버리고 간 창'], ['armor', '진등의 비늘갑', '광릉 성벽 위에서 빛나던 갑옷'], ['lamp', '광릉의 모닥불', '불 몇 개로 십만 군사를 지어내는 꾀', '*hush']],
    [11, ['bow', '몽충의 쇠뇌', '강하의 물길을 막던 천 벌 가운데 하나'], ['shield', '몽충의 쇠가죽', '불에도 화살에도 뚫리지 않던 뱃전'], ['bell', '감녕의 방울', '감녕이 허리에서 하나 떼어 주었다', '+charge']],
    [12, ['halberd', '조조군의 철극', '적벽의 불길 속에서 건져 냈다'], ['armor', '양당개', '조조의 배에 실려 있던 갑옷'], ['flag', '동남풍의 깃발', '바람이 바뀌던 순간 돛대에 걸려 있던 깃발', '+blaze']],
    [13, ['blade', '청독도', '손권이 아끼던 세 칼 가운데 하나'], ['armor', '조인의 여벌 갑옷', '부하를 구하러 뛰쳐나가며 두고 간 갑옷'], ['map', '여몽의 벌목 도면', '험한 길을 나무로 막아 말 삼백 필을 얻은 그림', '*rock']],
    [14, ['blade', '파군의 큰칼', '엄안의 고을에서 벼린 칼'], ['armor', '협곡의 판갑', '낙석을 견디려고 겹쳐 만든 갑옷'], ['map', '협곡의 바위 지도', '어느 바위가 구를지 표시해 두었다', '+rock']],
    [15, ['blade', '누영도', '손권의 세 칼 가운데 하나. 그림자가 샌다고 한다'], ['armor', '흑광개', '유수에서 거둔 위나라의 검은 갑옷'], ['feather', '유수의 거위 깃', '백 기가 투구에 꽂고 조조의 진영을 다녀온 깃', '+laststand']],
    [16, ['blade', '백련도', '손권의 세 칼 가운데 하나. 백 번을 두드렸다'], ['armor', '여강의 고리갑옷', '주광의 무기고에서 나온 쇠고리 갑옷'], ['book', '여몽의 책', '사흘 만에 사람을 바꾼 책', '*again']],
    [17, ['halberd', '소요진의 월극', '장료의 팔백 기가 휘두르던 극'], ['armor', '겹비늘갑', '상처 많은 주태를 본떠 겹으로 엮었다'], ['flag', '진무의 깃발', '삼백 명이 다리 앞에 세웠던 깃발', '+ward']],
    [18, ['sword', '단도회의 칼', '노숙이 관우 앞에 차고 나간 한 자루'], ['armor', '형주의 철갑', '익양의 여울에서 거둔 갑옷'], ['map', '노숙의 천하 지도', '천하를 나누어 버티는 법이 그려져 있다', '*laststand']],
    [19, ['glaive', '청룡언월도', '관우의 칼. 아무나 들지 못한다', 1], ['armor', '백의선의 비늘갑', '흰옷 아래 감추어 입었던 갑옷'], ['horse', '적토마', '주인을 잃고도 하루에 천 리를 달린다', '+gale']],
    [20, ['twin', '쌍고검', '유비가 불길 속에 두고 간 한 쌍의 검'], ['armor', '촉한의 대갑', '이릉의 숲에서 타지 않고 남은 갑옷'], ['lamp', '이릉의 불씨', '칠백 리를 태운 불에서 옮겨 온 불씨', '+inferno']],
    [21, ['blade', '백벽도', '조비가 백 번 벼리게 한 보검'], ['armor', '환쇄개', '작은 고리를 이어 만든 위나라 갑옷'], ['map', '서성의 갈대 성벽', '하룻밤에 수백 리 성벽을 세운 그림', '*blaze']],
    [22, ['spear', '상산의 창', '조운이 백제성 앞에서 거꾸로 건넨 창'], ['armor', '백이병의 갑옷', '유비의 친위대가 입던 흰 깃 갑옷'], ['stone', '팔진도', '제갈량이 쌓은 돌무더기를 옮겨 그렸다', '+maze']],
    [23, ['sword', '자전검', '손권의 여섯 보검 가운데 하나'], ['armor', '위 종실의 갑옷', '석정에서 조휴가 벗어 놓은 갑옷'], ['lute', '주유의 거문고', '줄 하나가 끊어져 있다. 한 박자 늦게 울린다', '+again']],
    [24, ['sword', '청명검', '손권의 여섯 보검 가운데 하나'], ['shield', '신성의 탑방패', '만총의 성을 다섯 번 지킨 방패'], ['lamp', '만총의 기름 항아리', '사다리도 수레도 태우던 기름', '*inferno']],
    [25, ['bow', '제갈노', '한 번에 열 발을 쏘는 쇠뇌'], ['armor', '제갈량의 통수개', '스물다섯 섬 쇠뇌로도 뚫지 못한다는 갑옷'], ['fan', '깃털 부채', '오장원에서 온 마지막 편지에 싸여 있었다', '+flood']],
    [26, ['sword', '의천검', '조조가 허리에 찼던 검', 1], ['armor', '명광개', '낙양의 무기고 가장 안쪽에 있던 갑옷'], ['seal', '전국옥새', '손견이 우물에서 건졌던 도장. 먼 길을 돌아왔다', '*inferno', 2]],
    [27, ['blade', '자오곡의 큰칼', '열흘이면 장안이라던 위연의 칼'], ['armor', '진령의 눈갑옷', '눈 덮인 산을 넘은 사람들이 입었다'], ['book', '제갈량의 병서', '스물네 편 가운데 쇠뇌를 부리는 편', '+volley']],
  ];
  const PART = D.PART = { w: '무기', a: '갑옷', t: '보물' };
  const round = v => Math.round(v / 10) * 10, price = n => 220 + 52 * n + 1.3 * n * n, tier = n => n < 8 ? 1 : n < 15 ? 2 : n < 22 ? 3 : 4;
  const J = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && (c - 0xac00) % 28 ? a : b); };
  D.ITEM = {};
  for (const [no, w, a, t] of RAW) {
    const v = 2 + Math.round(no * .4), k = tier(no), h = [0, 5, 10, 15, 20, 24].filter(x => no > x).length; // h 부대 보정 1~6
    D.ITEM['w' + no] = { part: 'w', no, tier: k, icon: w[0], n: w[1], d: w[2], at: v + (w[3] || 0), A: h + (w[3] || 0), cost: round(price(no) * (w[3] ? 1.2 : 1)) };
    D.ITEM['a' + no] = { part: 'a', no, tier: k, icon: a[0], n: a[1], d: a[2], df: v, D: h, cost: round(price(no)) };
    const sk = t[3].slice(1), s = D.SKILL[sk], add = t[3][0] === '+';
    D.ITEM['t' + no] = { part: 't', no, tier: k, icon: t[0], n: t[1], d: t[2], sk, ...(add ? { add: 1 } : { mp: s.c * (t[4] || 1), times: t[4] || 1 }), cost: round(price(no) * (add ? .85 : .6 * (t[4] ? 1.6 : 1))) };
  }
  D.effect = it => it.part === 'w' ? `장수 공격 +${it.at}, 부대 공격 +${it.A}` : it.part === 'a' ? `장수 방어 +${it.df}, 부대 방어 +${it.D}` : it.add ? `책략 추가: ${D.SKILL[it.sk].n}` : `책략치 +${it.mp} (${J(D.SKILL[it.sk].n, '을', '를')} ${['', '한', '두'][it.times]} 번 더)`;
  // 가진 물건은 own = { 물건: 찬 장수 또는 '' }. 빈 값이면 보관함에 있다
  D.worn = (own, id) => { const o = {}; for (const k in own) if (own[k] === id && D.ITEM[k]) o[D.ITEM[k].part] = k; return o; };
  D.equip = (own, item, id) => { const p = D.ITEM[item].part; for (const k in own) if (own[k] === id && D.ITEM[k].part === p) own[k] = ''; own[item] = id || ''; };
  D.goods = i => Object.keys(D.ITEM).filter(k => D.ITEM[k].no <= i); // i 번 전투까지 끝냈을 때 살 수 있는 물건
  // 떠난 장수의 물건은 보관함으로 돌아온다. 돌아온 목록을 준다
  D.homecoming = (own, no) => { const l = []; for (const k in own) if (own[k] && !D.around(own[k], no)) { l.push([k, own[k]]); own[k] = ''; } return l; };
  D.gear = (own, id) => { const o = D.worn(own || {}, id), g = { at: 0, df: 0, A: 0, D: 0, mp: 0, sk: '', l: Object.values(o) }; for (const k of g.l) { const it = D.ITEM[k]; g.at += it.at || 0; g.df += it.df || 0; g.A += it.A || 0; g.D += it.D || 0; g.mp += it.mp || 0; if (it.add) g.sk = it.sk; } return g; };
  D.outfit = (party, own) => { for (const m of party) m.gear = D.gear(own, m.id); return party; };
  // 알아서 장착: 앞줄 장수부터 좋은 것을 준다
  D.autoEquip = (own, ids) => {
    const best = p => Object.keys(own).filter(k => D.ITEM[k].part === p).sort((a, b) => D.ITEM[b].no - D.ITEM[a].no);
    for (const p of ['w', 'a']) { const l = best(p); for (const k of l) own[k] = ''; ids.forEach((id, i) => { if (l[i]) own[l[i]] = id; }); }
    const free = best('t'); for (const k of free) own[k] = ''; ids.forEach(id => { if (free.length) own[free.shift()] = id; });
  };
  D.J = J;
})(typeof globalThis !== 'undefined' ? globalThis : this);
