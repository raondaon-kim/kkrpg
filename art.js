// 모든 그래픽을 코드로 그린다. 벡터로 그린 뒤 픽셀 격자로 떠서 외곽선을 두른다.
// 이미지 에셋으로 바꾸려면 ART.unit / ART.face / ART.map 세 함수만 교체하면 된다.
// 나라 색은 TEAM 한곳에서 정한다: 오 붉은색 · 위 파란색 · 촉 초록색 · 군웅 갈색
(function (root) {
  const INK = '#1b1a26';
  const TEAM = {
    wu: { m: '#c23a2e', d: '#7a1f27', l: '#f0795a', s: '#f3dfb6' },
    wei: { m: '#3566b0', d: '#1f3a70', l: '#7aa8e6', s: '#e3e8ef' },
    shu: { m: '#3b8a4a', d: '#1f5233', l: '#86c97c', s: '#efe6c4' },
    etc: { m: '#94683c', d: '#573a24', l: '#cfa068', s: '#e2d3b0' },
  };
  const MET = { m: '#a9aea6', d: '#6b7078', l: '#eef0df' }, IRON = { m: '#6d6877', d: '#423d50', l: '#aaa4ad' };
  const SK = { m: '#f2c199', d: '#cf8c68' }, SK2 = { m: '#c98a5e', d: '#945a3e' }, LEA = { m: '#8a5632', d: '#57331f', l: '#b97f4c' };
  const BRONZE = { m: '#c98637', d: '#7d4a22', l: '#f7cf74' };

  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function px(w, h, draw, o = {}) {
    const S = 6, hi = cv(w * S, h * S), g = hi.getContext('2d', { willReadFrequently: true });
    g.scale(S * (o.k || 1), S * (o.k || 1)); g.lineCap = 'round'; g.lineJoin = 'round'; draw(g);
    const src = g.getImageData(0, 0, w * S, h * S).data, out = cv(w, h), q = out.getContext('2d'), im = q.createImageData(w, h), d = im.data;
    const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] === 255 && !mark[y * w + x];
    const mark = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = ((y * S + 3) * w * S + x * S + 3) * 4, t = (y * w + x) * 4;
      if (src[s + 3] > 130) { d[t] = src[s]; d[t + 1] = src[s + 1]; d[t + 2] = src[s + 2]; d[t + 3] = 255; }
    }
    if (o.line !== false) {
      const add = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!d[(y * w + x) * 4 + 3] && (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1))) add.push(y * w + x);
      const c = [27, 26, 38]; for (const i of add) { d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
    }
    q.putImageData(im, 0, 0); return out;
  }
  // 짧은 도형 도구
  const T = g => ({
    e(x, y, rx, ry, f, r = 0) { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, 7); g.fill(); },
    p(pts, f) { g.fillStyle = f; g.beginPath(); pts.forEach((p, i) => p.length === 4 ? g.quadraticCurveTo(...p) : i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); },
    l(x1, y1, x2, y2, c, w) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); },
    c(pts, c, w) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => p.length === 4 ? g.quadraticCurveTo(...p) : i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); },
    r(x, y, w, h, f) { g.fillStyle = f; g.fillRect(x, y, w, h); },
  });
  // ── 유닛 ─────────────────────────────
  // hat: scarf 두건 · helm 투구 · horn 뿔투구 · plume 꿩깃 · crown 관 · gentle 선비건 · knot 상투 / beard: '' stub goat must full long
  const DK = ['#2b2530', '#554a5c'], GR = ['#8d8c92', '#cfcfd2'], BR = ['#4a3226', '#7c573f'];
  const LOOK = {
    sunjian: { hat: 'scarf', hair: DK, beard: 'full', brow: 2.2, w: 'dao', eye: '#5a3b26' }, sunce: { hat: 'scarf', hair: DK, tail: 1, brow: 1.4, w: 'lance', eye: '#7a4a24', young: 1 },
    sunce0: { hat: 'knot', hair: DK, tail: 1, brow: 1.2, w: 'lance', eye: '#7a4a24', young: 1 }, zhouyu: { hat: 'gentle', hair: DK, tail: 1, brow: .6, w: 'sword', eye: '#4a5f8a', young: 1, cape: '#efe7d6' }, chengpu: { hat: 'helm', hair: GR, beard: 'long', brow: 1.6, w: 'snake', eye: '#4a4452' },
    huanggai: { hat: 'knot', hair: GR, beard: 'full', brow: 2.4, w: 'whip', eye: '#5a3b26', tan: 1 }, zumao: { hat: 'knot', hair: BR, beard: 'goat', brow: 1, w: 'sword', eye: '#4a4452' },
    jiangqin: { hat: 'band', hair: BR, beard: 'stub', brow: 1.4, w: 'hook', eye: '#3f6f7a', tan: 1 }, zhoutai: { hat: 'knot', hair: DK, beard: 'stub', brow: 2.4, w: 'dao', eye: '#4a4452', tan: 1, scar: 1 },
    taishici: { hat: 'helm', hair: DK, beard: 'must', brow: 1.6, w: 'halberd', eye: '#5a3b26', back: 1 }, sunquan: { hat: 'crown', hair: ['#5a3040', '#93546a'], brow: 1, w: 'sword', eye: '#3f8b6e', young: 1 },
    huanjie: { hat: 'gentle', hair: BR, beard: 'goat', brow: .4, w: 'sword', eye: '#4a4452' }, yuanshu: { hat: 'crown', hair: BR, beard: 'must', brow: 2, w: 'sword', eye: '#6a4a24', gold: 1 },
    huzhen: { hat: 'helm', hair: BR, beard: 'must', brow: 2.8, w: 'dao', eye: '#5a3b26' }, huaxiong: { hat: 'horn', hair: DK, beard: 'full', brow: 2.8, w: 'dao', eye: '#7a3224', tan: 1 },
    lubu: { hat: 'plume', hair: DK, tail: 1, brow: 2.2, w: 'halberd', eye: '#a0522d', gold: 1 }, huangzu: { hat: 'helm', hair: GR, beard: 'goat', brow: 2, w: 'bow', eye: '#4a4452' },
    lugong: { hat: 'band', hair: DK, beard: 'must', brow: 2, w: 'bow', eye: '#4a4452' }, zhangying: { hat: 'band', hair: BR, beard: 'full', brow: 2, w: 'hook', eye: '#4a4452', tan: 1 },
    fanneng: { hat: 'bald', hair: DK, beard: 'full', brow: 3, w: 'axe', eye: '#5a3b26', tan: 1 }, yumi: { hat: 'knot', hair: DK, beard: 'must', brow: 2.6, w: 'pike', eye: '#4a4452' },
    liuyao: { hat: 'crown', hair: BR, beard: 'long', brow: .4, w: 'sword', eye: '#4a4452' }, xueli: { hat: 'helm', hair: BR, beard: 'goat', brow: 1.6, w: 'sword', eye: '#4a4452' },
  };
  const helmet = (t, x, y, r, C, M, horn) => {
    t.p([[x - r * 1.05, y + r * .55], [x - r * 1.1, y - r * 1.15, x, y - r * 1.2], [x + r * 1.02, y - r * 1.15, x + r * 1.05, y - r * .1], [x + r * .3, y - r * .32], [x - r * .45, y - r * .2], [x - r * .55, y + r * .75]], M.m);
    t.p([[x - r * .8, y - r * .3], [x - r * .75, y - r * 1.05, x - r * .05, y - r * 1.12], [x - r * .35, y - r * .7, x - r * .35, y - r * .3]], M.l);
    t.p([[x - r * 1.05, y - r * .28], [x, y - r * .62, x + r * 1.08, y - r * .2], [x + r * 1.05, y + r * .02], [x, y - r * .36, x - r * 1.05, y]], C.d);
    if (horn) { t.p([[x - r * .7, y - r * .8], [x - r * 1.3, y - r * 1.3], [x - r * 1.2, y - r * 2.1], [x - r * .35, y - r * 1.1]], '#e8dcc0'); t.p([[x + r * .55, y - r * .8], [x + r * 1.2, y - r * 1.3], [x + r * 1.15, y - r * 2.1], [x + r * .25, y - r * 1.1]], '#e8dcc0'); }
    else { t.l(x, y - r * 1.1, x, y - r * 1.7, BRONZE.m, r * .22); t.p([[x, y - r * 1.75], [x - r * .9, y - r * 2, x - r * 1.3, y - r * .9], [x - r * .7, y - r * 1.2, x, y - r * 1.3]], C.m); t.p([[x, y - r * 1.75], [x - r * .6, y - r * 1.9, x - r * .9, y - r * 1.4], [x - r * .4, y - r * 1.5, x, y - r * 1.5]], C.l); }
  };
  const scarf = (t, x, y, r, C) => {
    t.p([[x - r * .8, y - r * .5], [x - r * 1.9, y - r * .75], [x - r * 1.6, y - r * .2], [x - r * 2, y + r * .4], [x - r * .85, y + r * .05]], C.d);
    t.p([[x - r * 1.06, y + r * .1], [x - r * 1.15, y - r * 1.2, x, y - r * 1.22], [x + r * 1.05, y - r * 1.15, x + r * 1.04, y - r * .22], [x, y - r * .6, x - r * 1.06, y + r * .1]], C.m);
    t.p([[x - r * .82, y - r * .35], [x - r * .8, y - r * 1.05, x, y - r * 1.12], [x - r * .3, y - r * .75, x - r * .35, y - r * .55]], C.l);
    t.c([[x - r * 1.02, y - r * .02], [x, y - r * .7, x + r * 1.02, y - r * .3]], C.d, r * .2);
  };
  function head(t, g, x, y, r, o) {
    const C = TEAM[o.team] || TEAM.etc, L = LOOK[o.lead], sk = L && L.tan ? SK2 : SK, H = L ? L.hair : DK;
    if (L && L.tail) t.c([[x - r * .7, y - r * .3], [x - r * 1.7, y + r * .5, x - r * 1.3, y + r * 1.7]], H[0], r * .42);
    t.e(x, y, r, r * .95, sk.m); t.e(x - r * .5, y + r * .4, r * .42, r * .42, sk.d);
    t.r(x + r * .12, y - r * .04, r * .2, r * .46, INK); t.r(x + r * .58, y - r * .04, r * .2, r * .46, INK);
    if (L) {
      const b = L.beard; if (b === 'full' || b === 'long') t.p([[x - r * .5, y + r * .3], [x + r * .1, y + r * .5], [x + r * .95, y + r * .4], [x + r * .8, y + r * (b === 'long' ? 1.9 : 1.15)], [x + r * .1, y + r * (b === 'long' ? 1.7 : 1.1)]], H[0]);
      if (b === 'goat') t.p([[x + r * .3, y + r * .7], [x + r * .8, y + r * .7], [x + r * .6, y + r * 1.4]], H[0]); if (b === 'must' || b === 'goat') t.c([[x + r * .05, y + r * .62], [x + r * .5, y + r * .45, x + r * .95, y + r * .6]], H[0], r * .2);
      const cap = () => t.p([[x - r * 1.05, y + r * .4], [x - r * 1.2, y - r * 1.1, x, y - r * 1.1], [x + r * 1.05, y - r * 1.05, x + r * .98, y - r * .2], [x + r * .3, y - r * .55], [x - r * .45, y - r * .3], [x - r * .6, y + r * .55]], H[0]);
      if (L.hat === 'scarf') scarf(t, x, y, r, C);
      else if (L.hat === 'helm' || L.hat === 'horn') helmet(t, x, y, r, C, IRON, L.hat === 'horn');
      else if (L.hat === 'plume') { cap(); t.c([[x, y - r * .9], [x - r * 1, y - r * 3.2, x - r * 2.6, y - r * 2.4]], '#d9a441', r * .24); t.c([[x + r * .3, y - r * .9], [x, y - r * 3.4, x - r * 1.4, y - r * 3.4]], '#b2442f', r * .24); t.p([[x - r * .8, y - r * .5], [x, y - r * 1.5], [x + r * .9, y - r * .5]], BRONZE.m); t.p([[x - r * .4, y - r * .6], [x, y - r * 1.4], [x + r * .1, y - r * .6]], BRONZE.l); }
      else if (L.hat === 'crown') { cap(); t.p([[x - r * .6, y - r * .8], [x - r * .5, y - r * 1.7], [x + r * .5, y - r * 1.7], [x + r * .6, y - r * .8]], L.gold ? BRONZE.m : INK); t.r(x - r * .6, y - r * 1.05, r * 1.2, r * .22, BRONZE.l); }
      else if (L.hat === 'gentle') { cap(); t.p([[x - r * .85, y - r * .6], [x - r * .8, y - r * 1.75], [x + r * .35, y - r * 1.6], [x + r * .6, y - r * .8]], C.d); t.p([[x - r * .85, y - r * .6], [x - r * .8, y - r * 1.75], [x - r * .3, y - r * 1.68], [x - r * .3, y - r * .7]], C.m); }
      else if (L.hat === 'band') { cap(); t.c([[x - r, y - r * .1], [x, y - r * .75, x + r, y - r * .4]], C.m, r * .36); t.p([[x - r * .9, y - r * .3], [x - r * 1.8, y - r * .1], [x - r * 1.3, y + r * .4]], C.m); }
      else if (L.hat === 'knot') { cap(); t.e(x - r * .1, y - r * 1.25, r * .36, r * .36, H[0]); t.r(x - r * .45, y - r * 1.05, r * .7, r * .2, C.m); }
      return;
    }
    const heavy = ['guard', 'hcav', 'cav', 'pike'].includes(o.cls);
    if (heavy || o.team === 'wei') helmet(t, x, y, r, C, o.cls === 'guard' || o.cls === 'hcav' ? MET : IRON);
    else if (o.team === 'etc') { t.p([[x - r * 1.05, y + r * .25], [x - r * 1.15, y - r * 1.15, x, y - r * 1.15], [x + r * 1.05, y - r * 1.1, x + r, y - r * .25], [x, y - r * .5, x - r * 1.05, y + r * .25]], C.m); t.e(x - r * .15, y - r * 1.25, r * .4, r * .36, C.d); t.p([[x - r * .8, y - r * .4], [x - r * .8, y - r, x - r * .1, y - r * 1.05], [x - r * .35, y - r * .6]], C.l); t.c([[x - r, y + r * .05], [x, y - r * .6, x + r, y - r * .3]], C.d, r * .18); }
    else scarf(t, x, y, r, C);
  }
  function weapon(t, g, hx, hy, a, o) {
    const C = TEAM[o.team]; g.save(); g.translate(hx, hy); g.rotate(a);
    const k = (LOOK[o.lead] || {}).w && !['bow'].includes(o.kind) ? LOOK[o.lead].w : o.kind;
    if (k === 'halberd') { t.l(-7, 0, 15, 0, LEA.d, 1.7); t.p([[14, -1.5], [21, 0], [14, 1.5]], MET.l); t.p([[11, 0], [9.5, -5], [15, -4.6], [15.5, 0]], MET.m); t.p([[11, 0], [10.5, 3.6], [14, 3.2], [15, 0]], MET.d); g.restore(); return; }
    if (k === 'snake') { t.l(-9, 0, 13, 0, LEA.d, 1.6); t.c([[13, 0], [15, -2.4, 17, 0], [19, 2.2, 22, -.6]], MET.l, 1.7); g.restore(); return; }
    if (k === 'whip') { t.l(-2, 0, 12, 0, IRON.m, 2.3); for (let i = 2; i < 12; i += 2.4) t.l(i, -1.3, i, 1.3, IRON.l, .8); t.l(-3, 0, 0, 0, LEA.m, 2.4); g.restore(); return; }
    if (k === 'dao') { t.p([[0, -1.2], [11, -2.6], [14.5, .4], [11, 1.8], [0, 1.2]], MET.m); t.p([[0, -1.2], [11, -2.6], [12.5, -1.2], [0, 0]], MET.l); t.l(-3, 0, 0, 0, LEA.m, 2.2); t.e(-3.4, 0, 1.3, 1.3, BRONZE.l); g.restore(); return; }
    if (k === 'hook') { t.l(-3, 0, 11, 0, LEA.m, 1.7); t.c([[11, 0], [16, -.5, 14.5, 4]], MET.l, 1.7); g.restore(); return; }
    if (k === 'pike') { t.l(-9, 0, 17, 0, LEA.m, 1.5); t.p([[16, -1.7], [22, 0], [16, 1.7]], MET.l); t.p([[12, 0], [13.5, 3.4], [16, .6]], C.l); }
    else if (k === 'lance') { t.l(-6, 0, 15, 0, LEA.l, 1.8); t.p([[14, -1.5], [20, 0], [14, 1.5]], MET.l); t.e(2, 0, 1.4, 2.6, MET.m); }
    else if (k === 'axe') { t.l(-3, 0, 12, 0, LEA.d, 1.7); t.p([[8, 0], [7, -5.5], [14, -5.5, 14, 0]], MET.l); }
    else { t.l(1, 0, 11.5, 0, MET.m, 2.4); t.l(1, -.6, 11.5, -.3, MET.l, 1); t.l(0, -2.4, 0, 2.4, C.l, 1.4); }
    g.restore();
  }
  // o: cls team lead pose(idle run atk hurt) f(0..1)
  function unitDraw(o) {
    return g => {
      const t = T(g), C = TEAM[o.team] || TEAM.etc, L = LOOK[o.lead] || {}, ph = o.f * Math.PI * 2, run = o.pose === 'run', atk = o.pose === 'atk', D = root.DATA;
      const ty = o.lead ? D.CLASS[o.cls].type : D.TROOP[o.cls].type;
      const sw = run ? Math.sin(ph) * 3.6 : atk ? 2.6 : 0, bob = run ? -Math.abs(Math.cos(ph)) * 1.4 : o.pose === 'idle' && o.f > .5 ? .6 : 0;
      if (o.pose === 'hurt') { g.translate(16, 20); g.rotate(-1.1); g.translate(-16, -20); }
      const mounted = ty === 'cav';
      if (o.lead) { // 장수 표식: 등 뒤의 장군기
        t.l(6.5, 27, 6.5, 0, LEA.d, 1.4); t.p([[6.5, .5], [-.5, 1.2 + bob], [-1, 6], [-.2, 11 + bob], [6.5, 11.5]], C.m); t.p([[6.5, .5], [3.5, .8], [3.2, 11.3], [6.5, 11.5]], C.l); t.r(1.2, 3.8, 2.6, 3.8, C.s); t.e(6.5, .3, 1.1, 1.1, BRONZE.l);
      }
      if (L.back) { t.l(9, 21, 3, 9, MET.m, 1.5); t.l(12, 21, 8, 8, MET.m, 1.5); }
      if (ty === 'cav') {
        const heavy = o.cls === 'hcav' || o.cls === 'conqueror' || o.cls === 'peerless', H = o.lead === 'lubu' ? { m: '#a23a2a', d: '#5f1f22', l: '#d96a4a' } : (o.lead || '').startsWith('sunce') || o.lead === 'taishici' ? { m: '#e2d7bf', d: '#a08d74', l: '#fdf7e6' } : o.team === 'etc' ? { m: '#4d4350', d: '#2e2833', l: '#7a6c78' } : { m: '#99623c', d: '#5f3823', l: '#c98f5f' };
        g.translate(0, bob);
        for (const [x, s, c] of [[9, 1, H.d], [21, -1, H.d], [7, -1, H.m], [19.5, 1, H.m]]) { const k = sw * s * 1.05; t.c([[x, 22], [x + k * .4, 26, x + k, 29.6 - bob - Math.max(0, k * .5)]], c, 2.5); t.r(x + k - 1.3, 28.6 - bob - Math.max(0, k * .5), 2.7, 1.6, INK); }
        t.c([[5, 19], [1, 20, 1.5, 26]], H.d, 2.6);
        t.e(13.5, 20.5, 9.5, 4.9, H.m); t.e(12, 18.6, 7, 2, H.l);
        t.p([[17, 22], [19, 14, 23, 10], [27, 11], [25, 16, 22, 22]], H.m); t.p([[22, 11], [26, 8.5, 29, 12], [31, 15.5], [29, 17.3], [24, 14.5]], H.m); t.p([[23, 9.5], [23.6, 6.8], [25.6, 9.6]], H.d);
        t.c([[23, 10], [18.5, 13, 18, 19]], H.d, 2.2); t.r(26.4, 11.6, 1.3, 1.4, INK);
        if (heavy) { t.p([[5, 17], [21, 17], [22, 26], [15, 24], [4.5, 26.5]], C.m); t.r(5, 23, 16.5, 1.3, C.l); t.p([[23, 9.5], [27, 9], [29.5, 13], [26.5, 14.5]], MET.m); t.p([[20, 14], [24, 11.5], [25, 15.5], [21, 21]], C.d); } else t.p([[8.5, 17], [17.5, 17], [17, 23], [9, 23]], C.d);
        t.p([[9, 18.5], [9.4, 11.5], [17, 11.5], [17.3, 18.5]], C.m); t.p([[9, 18.5], [9.4, 11.5], [11.5, 11.5], [11.5, 18.5]], C.l); t.r(9, 16, 8.3, 1.5, LEA.d); t.l(14, 18, 15.5, 23, LEA.d, 2.6);
        head(t, g, 13.6, 7.6, 4.7, o);
        weapon(t, g, atk ? 20 : 18, 15.5, atk ? .12 : run ? -.18 : -.75, { ...o, kind: 'lance' }); t.e(atk ? 20 : 18, 15.5, 1.6, 1.6, SK.m);
        return;
      }
      // 보행 병종
      g.translate(0, bob);
      if (o.lead) t.p([[11, 16], [6 - (run ? 3 : 0), 22, 7 - (run ? 3 : 0), 28.5], [14, 28], [17, 17]], L.cape || C.d);
      t.l(13.5, 25, 13.5 - sw, 29 - bob, LEA.d, 3.4); t.l(18, 25, 18 + sw, 29 - bob, LEA.d, 3.4); t.r(12.2 - sw, 28.6 - bob, 4.2, 1.6, INK); t.r(16.8 + sw, 28.6 - bob, 4.2, 1.6, INK);
      t.p([[10.5, 26.5], [10.8, 18, 13, 17], [19, 17], [21.6, 19, 21.4, 26.5]], C.m); t.p([[10.5, 26.5], [10.8, 18, 13, 17], [14.5, 17], [13, 21, 13.4, 26.5]], C.l); t.p([[18.6, 26.5], [19.6, 21, 19, 17], [21.6, 19, 21.4, 26.5]], C.d);
      t.r(10.5, 22.6, 11, 1.7, LEA.d);
      if (ty !== 'navy' || o.lead) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) t.r(12.6 + k * 2.7, 18.4 + i * 2.6 + (i > 1 ? .9 : 0), 1.5, 1.1, i % 2 ? C.d : C.l); // 비늘 갑옷
      else { t.p([[12.6, 17], [19, 17], [18, 22.4], [14, 22.4]], SK2.m); t.p([[12.6, 17], [14, 17], [14.8, 22.4], [14, 22.4]], SK2.d); }
      if (o.team === 'wu' && !o.lead) t.p([[11.5, 16.2], [20.6, 16.2], [20, 18.2], [12, 18.2]], C.s);
      const kind = ty === 'pike' ? 'pike' : ty === 'bow' ? 'bow' : ty === 'navy' ? 'hook' : 'sword';
      const hx = atk ? 24 : 21.5, hy = 21.5;
      if (kind === 'pike') { weapon(t, g, hx - 2, hy, atk ? 0 : run ? -.25 : -1.2, { ...o, kind }); }
      head(t, g, 16.3, 11.4, 6.1, o);
      if (kind === 'bow') {
        g.save(); g.translate(hx + 1, hy - 2); if (!atk) g.rotate(.15);
        t.c([[-1.5, -8.5], [5.5, 0, -1.5, 8.5]], LEA.l, 1.9); t.c([[-1.5, -8.5], [atk ? -6 : -1.5, 0], [-1.5, 8.5]], '#efe6cf', .8); if (atk) { t.l(-6, 0, 6, 0, LEA.m, 1.1); t.p([[5, -1.4], [8, 0], [5, 1.4]], MET.l); } g.restore();
        t.p([[7.5, 16], [10.5, 15], [12, 22.5], [9.5, 23.5]], LEA.m); t.l(8, 16, 7, 12.5, '#efe6cf', 1); t.l(10, 15.5, 9.6, 12, '#efe6cf', 1);
      } else if (kind !== 'pike') weapon(t, g, hx, hy, atk ? .25 : run ? -1.0 : -1.15, { ...o, kind });
      t.e(hx - (kind === 'pike' ? 2 : 0), hy, 1.8, 1.8, SK.m);
      if (o.cls === 'guard' || (ty === 'inf' && !o.lead)) {
        const b = o.cls === 'guard', w = b ? 4.6 : 3.7, h = b ? 13 : 10; // 긴 네모 방패
        t.p([[10.4 - w, 16.5], [10.4, 15, 10.4 + w, 16.5], [10.4 + w, 16.5 + h], [10.4, 18 + h, 10.4 - w, 16.5 + h]], b ? MET.d : LEA.d); t.p([[11.4 - w, 17.5], [10.4, 16.2, 9.4 + w, 17.5], [9.4 + w, 15.5 + h], [10.4, 17 + h, 11.4 - w, 15.5 + h]], C.m); t.p([[11.4 - w, 17.5], [10.4, 16.2], [10.4, 16.8 + h], [11.4 - w, 15.5 + h]], C.l); t.e(10.4, 16.5 + h / 2, 1.7, 1.7, b ? MET.l : BRONZE.l);
      }
    };
  }
  const memo = {};
  function unit(o) { // 캐시된 스프라이트
    const f = Math.round((o.f || 0) * 8) / 8 % 1, z = o.size || 32, k = [o.cls, o.team, o.lead || '', o.pose || 'idle', f, z].join();
    return memo[k] || (memo[k] = px(Math.round(z * 1.5), z + 2, g => { g.translate(8, 1); unitDraw({ pose: 'idle', ...o, f })(g); }, { k: z / 32 }));
  }

  const boats = {};
  const boat = nat => boats[nat] || (boats[nat] = px(42, 17, g => { const t = T(g), C = TEAM[nat] || TEAM.etc; t.p([[1, 3], [5, 7, 21, 7], [37, 7, 41, 1], [38, 12, 33, 15], [9, 15], [3, 13, 1, 3]], LEA.m); t.p([[1, 3], [5, 7, 21, 7], [37, 7, 41, 1], [40, 5], [36, 9.4, 21, 9.4], [5, 9.4, 1.6, 6]], LEA.l); t.p([[7, 13], [36, 13], [33, 15], [9, 15]], LEA.d); for (const x of [10, 18, 26]) t.r(x, 9.6, 5, 3, C.m); }));

  // ── 초상화 72×72 ─────────────────────────────
  const BGC = { wu: ['#6d1f27', '#c4583f'], wei: ['#1f3a66', '#5f8fc4'], shu: ['#1f4a33', '#6aa560'], etc: ['#4a3528', '#a37a4c'] };
  function face(id) {
    if (memo['F' + id]) return memo['F' + id];
    const W = root.DATA.WHO[id] || {}, nat = W.nat || 'etc', C = TEAM[nat], B = BGC[nat], grunt = id === 'soldier' || id === 'wusoldier' || id === 'weisoldier' || id === 'shusoldier';
    const L = LOOK[id] || { hat: nat === 'wu' ? 'scarf' : nat === 'wei' ? 'helm' : 'cloth', hair: DK, beard: nat === 'etc' ? 'stub' : '', brow: 1.4, eye: '#4a4452' }, sk = L.tan ? SK2 : SK, [h, hl] = L.hair, hd = mix(h, INK, .4);
    return memo['F' + id] = px(72, 72, g => {
      const t = T(g), old = L.hair === GR; for (let i = 0; i < 8; i++) t.r(0, i * 9, 72, 10, mix(B[0], B[1], i / 7));
      if (!grunt) { t.p([[50, 0], [72, 0], [72, 40], [58, 30]], mix(B[0], C.m, .5)); }
      if (L.back) { t.l(8, 60, 2, 6, MET.m, 4); t.p([[-2, 14], [2, -2], [8, 12]], MET.l); t.l(66, 60, 70, 6, MET.m, 4); }
      if (L.tail) { t.c([[20, 26], [8, 44, 12, 72]], h, 9); t.c([[17, 34], [10, 48, 13, 66]], hl, 2); }
      if (L.hat !== 'bald') t.p([[19, 26], [17, 44, 22, 48], [52, 48], [58, 42, 56, 26]], hd);
      // 어깨와 갑옷
      const heavy = L.hat === 'helm' || L.hat === 'horn' || L.hat === 'plume', A = L.gold ? BRONZE : heavy ? IRON : C;
      t.p([[3, 72], [5, 60, 24, 55], [50, 55], [68, 60, 71, 72]], C.m); t.p([[3, 72], [5, 60, 24, 55], [30, 55], [19, 62, 17, 72]], C.l); t.p([[57, 72], [57, 62, 50, 55], [68, 60, 71, 72]], C.d);
      if (L.hat !== 'gentle' && L.hat !== 'crown') { for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { t.p([[5 + k * 5 - r, 61 + r * 4 - k], [9 + k * 5 - r, 60 + r * 4 - k], [9 + k * 5 - r, 63 + r * 4 - k], [5 + k * 5 - r, 64 + r * 4 - k]], A.l); t.p([[51 + k * 5 + r, 58 + r * 4 + k], [55 + k * 5 + r, 59 + r * 4 + k], [55 + k * 5 + r, 62 + r * 4 + k], [51 + k * 5 + r, 61 + r * 4 + k]], A.d); } }
      t.p([[28, 44], [46, 44], [47, 58], [37, 66], [27, 58]], sk.d);
      if (L.hat === 'gentle' || L.hat === 'crown') { t.p([[22, 56], [30, 54], [40, 72], [30, 72]], L.cape || C.s); t.p([[52, 56], [45, 54], [34, 72], [46, 72]], mix(L.cape || C.s, INK, .2)); } else t.p([[24, 55], [37, 64, 50, 55], [54, 62], [37, 72, 20, 62]], nat === 'wu' ? C.s : C.d);
      // 얼굴
      const wide = L.beard === 'full' || L.hat === 'bald'; t.p([[21, 26], [20, 42, wide ? 23 : 25, 50], [cxOf(-5), 58, 37, 58.5], [43, 58, wide ? 52 : 50, 50], [55, 42, 54, 26], [48, 10, 37, 10], [24, 10, 21, 26]], sk.m);
      t.p([[54, 26], [55, 42, 50, 49], [43, 58, 38, 58.5], [46, 50, 47.5, 40], [49, 32, 47, 22]], sk.d); t.p([[26, 20], [48, 20], [47, 27], [38, 24], [27, 28]], sk.d);
      t.e(19.8, 38, 3, 5, sk.m); t.e(20.2, 38.5, 1.4, 3, sk.d);
      if (L.beard === 'stub') t.p([[24, 46], [30, 52], [37, 49], [45, 52], [51, 46], [47, 56], [37, 59, 28, 56]], mix(sk.m, h, .38));
      if (L.beard === 'full' || L.beard === 'long') { const d = L.beard === 'long' ? 72 : 63; t.p([[22, 40], [26, 47], [31, 48], [37, 46.5], [44, 48], [50, 46], [53.5, 39], [55, 54, 46, d - 2], [37, d + 2, 29, d - 2], [19, 54, 22, 40]], h); t.c([[27, 50], [26, 57, 31, d - 5]], hl, 1.8); t.c([[37, 55], [36, 60, 37, d - 3]], hl, 1.5); t.p([[31, 51.5], [37, 50, 44, 51.5], [37, 55, 31, 51.5]], '#7a3a34'); }
      if (L.beard === 'must' || L.beard === 'goat') { t.p([[37, 47], [30, 46.5, 25.5, 53.5], [31, 50.5, 37.5, 49.5], [44, 50.5, 50, 53.5], [45, 46.5, 37, 47]], h); if (L.beard === 'goat') t.p([[33, 55], [37, 54, 42, 55], [40, 64, 37.5, 67], [34, 63, 33, 55]], h); }
      const ey = 36.5, eh = L.young ? 4.4 : 3;
      for (const [x, w] of [[29.5, 5], [44.5, 4.4]]) {
        t.e(x, ey, w, eh, '#fbf6ea'); t.e(x + .8, ey + .2, w * .5, eh * .94, L.eye); t.e(x + 1, ey + .3, w * .25, eh * .55, INK); t.r(x - .8, ey - eh * .7, 1.7, 1.7, '#fff');
        t.c([[x - w - .4, ey - eh * .2], [x, ey - eh * 1.45, x + w + .4, ey - eh * .25]], INK, 1.8); const q = x < 40 ? 1 : -1, up = L.brow;
        t.c([[x - w - .5, ey - eh - 4 - (q > 0 ? up * .8 : -up)], [x, ey - eh - 4.8, x + w + .5, ey - eh - 4 + (q > 0 ? up : -up * .8)]], old ? '#e8e6e0' : hd, L.young ? 2.1 : 3);
        if (old) t.c([[x - 3, ey + 6], [x, ey + 7.4, x + 4, ey + 6]], sk.d, 1);
      }
      t.c([[39, 38], [42, 44, 38.6, 45]], sk.d, 1.6); if (!['full', 'long'].includes(L.beard)) t.c([[33, L.beard ? 53 : 51.5], [38, L.beard ? 53.6 : 52.4, 42.5, L.young ? 50.4 : 52.6]], '#8a4238', 1.6);
      if (L.scar) { t.l(44, 27, 49, 46, '#7a3a34', 1.6); t.l(27, 43, 33, 47, '#7a3a34', 1.4); }
      // 머리와 쓰개
      const cap = () => { t.p([[19, 40], [14, 12, 36, 8], [60, 10, 56, 38], [52, 25], [46, 20], [30, 20], [23, 27]], h); t.c([[23, 22], [28, 13, 42, 13]], hl, 2.6); };
      if (L.hat === 'scarf') { if (L.young) t.p([[20, 40], [19, 26], [30, 24], [26, 32], [23, 30]], h); t.p([[17, 25], [18, 3, 38, 3], [57, 4, 58, 24], [37, 13, 17, 25]], C.m); t.p([[21, 20], [23, 7, 36, 5], [30, 10, 29, 16]], C.l); t.p([[46, 5], [57, 6, 58, 24], [51, 17, 45, 15.5]], C.d); t.p([[16, 28], [37, 14, 58, 26], [58, 20], [37, 9, 16, 22]], C.d); t.p([[17, 22], [3, 14], [8, 24], [1, 33], [17, 28]], C.m); t.p([[17, 25], [8, 24], [1, 33], [17, 28]], C.d); }
      else if (L.hat === 'helm' || L.hat === 'horn') { t.p([[15, 50], [13, 6, 37, 4], [61, 6, 59, 50], [54, 48], [55, 28], [37, 20], [20, 28], [21, 48]], IRON.m); t.p([[17, 44], [16, 10, 34, 7], [25, 14, 22, 26], [20, 30], [20, 46]], IRON.l); t.p([[50, 10], [61, 14, 59, 50], [54, 48], [55, 28]], IRON.d); t.p([[17, 30], [37, 17, 58, 29], [58, 24], [37, 12, 17, 24]], C.m); t.e(37, 18.5, 3, 3, BRONZE.l);
        if (L.hat === 'horn') { t.p([[20, 14], [6, 8], [8, -6], [28, 7]], '#e8dcc0'); t.p([[53, 14], [67, 8], [65, -6], [46, 7]], '#c9b58f'); } else { t.r(35.4, -2, 3.2, 8, BRONZE.m); t.p([[37, -4], [20, -4, 12, 14], [24, 4, 37, 5]], C.m); t.p([[37, -4], [26, -3, 19, 5], [28, 0, 37, 1]], C.l); } }
      else if (L.hat === 'plume') { cap(); t.c([[32, 8], [22, -8, 2, 6]], '#d9a441', 4); t.c([[42, 8], [54, -8, 71, 8]], '#d9a441', 4); for (let i = 0; i < 4; i++) { t.l(8 + i * 5, 3 - i * 1.4, 9 + i * 5, 6 - i * 1.4, '#7a3a24', 1.4); t.l(52 + i * 4, -1 + i * 2, 51 + i * 4, 3 + i * 2, '#7a3a24', 1.4); } t.p([[22, 21], [30, 6], [37, 12], [44, 6], [53, 21], [37, 15, 22, 21]], BRONZE.m); t.p([[24, 19], [30, 8], [35, 13]], BRONZE.l); t.e(37, 15.5, 2.6, 2.6, '#c23a2e'); }
      else if (L.hat === 'crown') { cap(); const K = L.gold ? BRONZE : { m: '#2f2a3a', d: INK, l: '#5a5266' }; t.p([[25, 14], [27, -4], [48, -4], [50, 14]], K.m); t.p([[25, 14], [27, -4], [34, -4], [33, 14]], K.l); t.r(23, 11, 29, 4, BRONZE.l); t.l(18, 6, 57, 6, BRONZE.m, 1.8); }
      else if (L.hat === 'gentle') { cap(); t.p([[19, 20], [20, -4], [42, -6], [54, 2, 55, 21], [37, 9, 19, 20]], C.d); t.p([[19, 20], [20, -4], [29, -5], [28, 14]], C.m); t.c([[19, 21], [37, 11, 55, 22]], BRONZE.l, 2.2); if (L.young) { t.c([[24, 24], [21, 34, 24, 46]], h, 3); t.c([[52, 24], [55, 34, 52, 44]], h, 2.6); } }
      else if (L.hat === 'band') { cap(); t.p([[17, 29], [37, 14, 57, 27], [57, 20], [37, 8, 17, 21]], C.m); t.p([[17, 23], [5, 24], [9, 36], [18, 29]], C.d); }
      else if (L.hat === 'knot') { cap(); t.e(37, 5, 7, 6, h); t.r(31, 8, 12, 3, C.m); t.e(35, 3, 2.4, 2, hl); }
      else if (L.hat === 'bald') { t.p([[21, 26], [22, 9, 37, 8], [53, 9, 54, 26], [48, 16, 37, 15], [26, 16, 21, 26]], sk.m); t.e(31, 14, 5, 2.4, mix(sk.m, '#ffffff', .35)); }
      else { t.p([[17, 27], [18, 4, 37, 4], [57, 5, 57, 26], [37, 15, 17, 27]], C.m); t.p([[21, 21], [23, 8, 35, 7], [30, 12, 29, 17]], C.l); t.e(36, 3, 8, 5, C.d); t.c([[17, 28], [37, 16, 57, 27]], C.d, 3); }
    }, { line: false });
  }
  const cxOf = d => 37 + d;
  function mix(a, b, t) { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

  // ── 지형 ─────────────────────────────
  const H2 = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), r = v * v * (3 - 2 * v); return (H2(a, b) * (1 - s) + H2(a + 1, b) * s) * (1 - r) + (H2(a, b + 1) * (1 - s) + H2(a + 1, b + 1) * s) * r; };
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .5);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const PAL = {
    autumn: { g: ['#5f6b34', '#78803b', '#8f9444', '#a8a552'], road: ['#a77a4b', '#c2965d', '#d6b077'], edge: '#7c5a36', wat: ['#1e4f63', '#2a6b7c', '#3b8a93'], foam: '#b9dccb', bank: '#4a4a30', crop: ['#c99a3a', '#e6c05a', '#8a6328'], fl: ['#e8d9a0', '#d9713c'] },
    loess: { g: ['#8a7446', '#a58a53', '#bda165', '#d2b97c'], road: ['#9a6f45', '#b98a58', '#d0a472'], edge: '#7a5636', wat: ['#5d6a4a', '#7a8458', '#98a06c'], foam: '#d8cfa0', bank: '#5f4d31', crop: ['#a88a3c', '#cdb052', '#7a5c2c'], fl: ['#e2cf98', '#8a9a4c'] },
    jiangnan: { g: ['#3f6b3c', '#568344', '#6f9c4e', '#8cb35c'], road: ['#a98a5c', '#c4a670', '#dac088'], edge: '#6b5638', wat: ['#1f5a73', '#2c7690', '#4797a8'], foam: '#c8e8dc', bank: '#33492f', crop: ['#7fae4a', '#a9cc62', '#4f7a38'], fl: ['#f0ecc8', '#e08a9a'] },
    snow: { g: ['#aebccb', '#c6d2dc', '#dbe4e8', '#eff4f2'], road: ['#8d8184', '#a79b99', '#beb3ab'], edge: '#746b78', wat: ['#22405f', '#2f5a7b', '#4c7f9b'], foam: '#e8f4f6', bank: '#7d8ca3', crop: ['#c6d2dc', '#dbe4e8', '#aebccb'], fl: ['#ffffff', '#8fa0b3'] },
  };
  function trees(theme) {
    const mk = (c, kind) => px(34, 42, g => {
      const t = T(g); t.r(15, 30, 4, 10, '#4b3026'); t.r(15, 30, 1.5, 10, '#7a5238');
      if (kind) for (let i = 0; i < 4; i++) { const y = 32 - i * 8, w = 13 - i * 2.6; t.p([[17 - w, y], [17, y - 13], [17 + w, y], [17, y + 3]], c[0]); t.p([[17 - w, y], [17, y - 13], [17, y - 1]], c[1]); if (theme === 'snow') t.p([[17 - w * .9, y - 1.4], [17, y - 13], [17 + w * .35, y - 7], [17 - w * .1, y - 5], [17 - w * .4, y - 2.5]], '#eef4f4'); }
      else { t.e(17, 19, 14, 13, c[0]); t.e(9, 24, 7.5, 7, c[0]); t.e(25, 24, 7.5, 7, c[0]); t.e(15, 16, 11, 10, c[1]); t.e(9.5, 21.5, 5, 4.4, c[1]); t.e(23, 21, 4.6, 4, c[1]); t.e(12, 12, 5.6, 4.6, c[2]); t.e(20, 16, 3, 2.4, c[2]); t.e(8, 19, 2.4, 1.8, c[2]); }
    });
    const willow = () => px(38, 42, g => { const t = T(g); t.c([[18, 40], [17, 28, 21, 18]], '#5a4330', 4); t.e(19, 14, 15, 11, '#3f7a3f'); for (let i = 0; i < 9; i++) t.c([[5 + i * 3.4, 12], [3 + i * 3.6, 22, 4 + i * 3.6, 27 + (i * 5 % 7)]], i % 2 ? '#3f7a3f' : '#6aa84c', 2.4); t.e(15, 10, 9, 6, '#7fbf58'); t.e(12, 8, 4.6, 2.8, '#b4dc78'); });
    const bamboo = () => px(34, 44, g => { const t = T(g); for (const [x, h] of [[8, 6], [15, 1], [22, 4], [28, 10]]) { t.l(x, 42, x + 1, h, '#4f8a3f', 2.6); t.l(x - .6, 42, x + .4, h, '#9ccf62', 1); for (let y = 36; y > h; y -= 7) t.r(x - 1.4, y, 3.6, 1, '#2f5c30'); for (let k = 0; k < 4; k++) t.p([[x + 1, h + k * 5], [x + (k % 2 ? 9 : -8), h + k * 5 + 1], [x + (k % 2 ? 5 : -4), h + k * 5 + 5]], k % 2 ? '#6fb04c' : '#3f7d3c'); } });
    if (theme === 'jiangnan') return [willow(), bamboo(), mk(['#2c5a38', '#478246', '#7db45a']), bamboo()];
    if (theme === 'loess') return [mk(['#5a5a2c', '#7d7a38', '#aaa24e']), mk(['#3a4a30', '#55683c'], 1), mk(['#6e5a2c', '#97803c', '#c4ab58'])];
    return theme === 'snow' ? [mk(['#26424f', '#3c6467'], 1), mk(['#2b3d52', '#456277'], 1)] : [mk(['#8c3f27', '#c4642f', '#ec9b45']), mk(['#8a6420', '#c4942f', '#f1cc5c']), mk(['#39492c', '#5b6d35', '#8b9646']), mk(['#2c4537', '#476848'], 1)];
  }
  const hill = theme => px(40, 36, g => {
    const t = T(g), c = theme === 'loess' ? ['#7a5836', '#a87f4e', '#dcb679', '#97864a'] : theme === 'jiangnan' ? ['#3b5a3c', '#5a7d4c', '#93b468', '#4f7d42'] : theme === 'snow' ? ['#5e6478', '#8a90a2', '#f1f5f5', '#c7d1dc'] : ['#6b4a34', '#9a6f48', '#cf9f66', '#7d8240'];
    t.p([[1, 34], [6, 14, 16, 5], [20, 2, 24, 6], [36, 18, 39, 34]], c[1]); t.p([[22, 4], [36, 18, 39, 34], [24, 34], [28, 22, 20, 12]], c[0]); t.p([[4, 30], [8, 14, 16, 5], [21, 2, 22, 5], [16, 14, 17, 20], [10, 22, 9, 32]], c[2]);
    if (theme === 'snow') t.p([[10, 13], [18, 0, 26, 8], [30, 13, 32, 17], [26, 14], [23, 19], [19, 13], [14, 18]], '#fff'); else { t.c([[25, 14], [29, 21, 27, 28]], '#4d3427', 1.4); t.c([[12, 18], [15, 24, 13, 30]], '#8b6040', 1.3); t.e(7, 33, 6, 2.6, c[3]); t.e(33, 33.4, 6, 2.4, c[3]); }
  });
  // 처마가 들린 기와지붕
  const eave = (t, x, y, w, h, R) => {
    t.p([[x - w - 5, y - 2], [x - w * .6, y - h * .25, x - w * .42, y - h], [x + w * .42, y - h], [x + w * .6, y - h * .25, x + w + 5, y - 2], [x + w - 1, y + 2], [x - w + 1, y + 2]], R[0]);
    t.p([[x + w * .1, y - h], [x + w * .42, y - h], [x + w * .6, y - h * .25, x + w + 5, y - 2], [x + w - 1, y + 2], [x + w * .25, y + 2]], R[1]); t.r(x - w * .46, y - h - 1.6, w * .92, 2.6, R[2]);
    for (let i = -3; i <= 3; i++) t.l(x + i * w * .13, y - h + 2, x + i * w * .27, y, R[1], .9); t.l(x - w + 1, y + 1.6, x + w - 1, y + 1.6, '#3a2a2c', 1.4);
  };
  const TILE = { loess: ['#8a6a4a', '#5f4632', '#b8946a'], autumn: ['#5a5f6b', '#3b3f4c', '#8b909a'], jiangnan: ['#4a5566', '#2f3747', '#7d8a9a'], snow: ['#dfe7ec', '#a9b8c8', '#ffffff'] };
  const house = (theme, v) => px(66, 70, g => {
    const t = T(g), R = TILE[theme], mud = theme === 'loess';
    t.p([[8, 40], [58, 40], [58, 66], [8, 66]], mud ? '#c9a774' : '#ece4d0'); t.p([[43, 40], [58, 40], [58, 66], [43, 66]], mud ? '#a07e52' : '#c4b89e'); t.r(6, 63, 54, 4.5, '#7d746c');
    for (const x of [8, 23, 40, 55]) t.r(x, 40, 3, 24, '#8a3a2c'); t.r(27, 47, 12, 17, '#3f2822'); t.r(28.4, 48.4, 4.6, 15, '#8a5638'); t.r(33.6, 48.4, 4.2, 15, '#6e432c');
    for (const x of [12.5, 45]) { t.r(x, 47, 9, 8, '#4a2f28'); t.r(x + 1, 48, 7, 6, v % 2 ? '#ffd98a' : '#d8c8a0'); for (let i = 0; i < 3; i++) t.r(x + 2.4 + i * 2, 48, .8, 6, '#4a2f28'); t.r(x + 1, 50.6, 7, .8, '#4a2f28'); }
    eave(t, 33, 41, 28, 23, R); if (v % 3 === 0) { t.r(28, 12, 10, 7, '#8a3a2c'); eave(t, 33, 12, 9, 7, R); }
  });
  const WALL = { loess: ['#c8a570', '#a5824f', '#7d5f39', '#e0c48e'], autumn: ['#a39a90', '#7f766f', '#5b5452', '#c9c1b4'], jiangnan: ['#aaa69a', '#858177', '#5d5b57', '#d0ccbd'], snow: ['#b9c4d0', '#8c98a8', '#646f80', '#eef3f5'] };
  // 본영 누각. 주인이 바뀌면 깃발 색이 바뀐다.
  const pavilion = nat => px(48, 86, g => {
    const t = T(g), C = TEAM[nat] || TEAM.etc, R = ['#4f6a62', '#33473f', '#86a898'];
    t.p([[5, 84], [8, 70], [40, 70], [43, 84]], '#b7ab98'); t.p([[28, 70], [40, 70], [43, 84], [29, 84]], '#8b8074'); t.r(20, 70, 8, 14, '#6d645c'); for (let i = 0; i < 4; i++) t.r(20, 72 + i * 3.4, 8, 1, '#c9beac');
    t.r(10, 48, 28, 22, '#3a2a2c'); t.r(12, 50, 24, 20, '#e6d4ac'); t.r(26, 50, 10, 20, '#bfa980'); for (const x of [10, 19, 26, 35]) t.r(x, 48, 3, 22, '#a8372b'); eave(t, 24, 49, 20, 12, R);
    t.r(14, 24, 20, 13, '#3a2a2c'); t.r(16, 26, 16, 10, '#ffdf96'); for (const x of [14, 22.5, 31]) t.r(x, 24, 3, 13, '#a8372b'); eave(t, 24, 25, 15, 13, R);
    t.l(41, 40, 41, 6, LEA.d, 1.8); t.p([[41, 7], [29, 8, 28, 10], [31, 15], [27, 21], [41, 22]], C.m); t.p([[41, 7], [36, 7.4], [36, 21.8], [41, 22]], C.l); t.r(31, 11, 4, 5, C.s);
  });
  let bf = {}; const tower = nat => bf[nat] || (bf[nat] = pavilion(nat));
  const gr = {}, gateRoof = th => gr[th] || (gr[th] = px(44, 28, g => { const t = T(g); t.r(9, 16, 26, 9, '#3a2a2c'); t.r(11, 17, 22, 7, '#ffdf96'); for (const x of [9, 17, 24, 32]) t.r(x, 16, 3, 9, '#a8372b'); eave(t, 22, 16, 17, 12, TILE[th]); }));
  function map(stage) {
    const M = stage.map, H = M.length, W = M[0].length, w = W * 32, h = H * 32, P = PAL[stage.theme], c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    const is = (set, x, y) => { x = Math.max(0, Math.min(W - 1, x)); y = Math.max(0, Math.min(H - 1, y)); return set.includes(M[y][x]) ? 1 : 0; };
    const fld = (set, px_, py) => { const x = px_ / 32 - .5, y = py / 32 - .5, a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; return (is(set, a, b) * (1 - u) + is(set, a + 1, b) * u) * (1 - v) + (is(set, a, b + 1) * (1 - u) + is(set, a + 1, b + 1) * u) * v; };
    const G = P.g.map(rgb), R = P.road.map(rgb), WA = P.wat.map(rgb), FO = rgb(P.foam), BK = rgb(P.bank), ED = rgb(P.edge), CR = P.crop.map(rgb), FL = P.fl.map(rgb), glint = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, by = BAY[(y & 3) * 4 + (x & 3)], n = vn(x / 38, y / 38) * .6 + vn(x / 11 + 9, y / 11) * .3 + H2(x, y) * .1, ch = M[y >> 5][x >> 5];
      let q = G[Math.max(0, Math.min(3, Math.floor(n * 4.6 - .4 + by * .55)))];
      const r1 = H2(x >> 1, y >> 1); if (r1 > .9965) q = FL[0]; else if (r1 < .002) q = FL[1];
      if (ch === 'p' ) { const k = (x + Math.round(vn(y / 9, 3) * 2)) % 8; q = k < 2 ? CR[2] : k < 5 ? CR[0] : CR[1]; if (H2(x, y >> 2) > .85) q = CR[1]; if ((x & 31) === 0 && M[y >> 5][(x >> 5) - 1] !== 'p' || (y & 31) < 2 && (M[(y >> 5) - 1] || '')[x >> 5] !== 'p') q = BK; }
      const wob = (vn(x / 7, y / 7) - .5) * .26, rd = fld('rbCG', x, y) + wob * .9;
      if (rd > .44) { q = rd < .5 ? ED : R[Math.max(0, Math.min(2, Math.floor(vn(x / 16, y / 10 + 40) * 2.6 + by * .7 + .2)))]; if (rd > .6 && H2(x, y) > .985) q = ED; }
      const wa = fld('wbs', x, y) + wob;
      if (wa > .42) {
        const sh = ch === 's' || fld('s', x, y) > .42;
        if (wa < .47) q = BK; else if (wa < .515) q = FO;
        else { const e = vn(x / 20, y / 6 + 7); q = WA[Math.max(0, Math.min(2, Math.floor(e * 2.4 + by * .6 + (sh ? 1.1 : 0))))]; if (sh && vn(x / 5, y / 4) > .74) q = R[1]; if (sh && H2(x >> 2, y) > .955) q = FO; else if (H2(x * 3, y) > .9992) glint.push([x, y]); }
      }
      d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const TR = trees(stage.theme), HI = hill(stage.theme), sd = (x, y, rx, ry) => { g.fillStyle = 'rgba(28,24,44,.34)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    const items = []; let hv = 0; const done = {};
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = M[y][x], X = x * 32, Y = y * 32, a = H2(x + 5, y + 11), b = H2(x + 31, y + 2);
      if (k === 'f') { for (const [ox, oy, v] of [[-3 + a * 5, -13, a], [8 + b * 4, -8 + a * 4, b]]) items.push([Y + oy + 40, () => { sd(X + ox + 20, Y + oy + 39, 13, 4); g.drawImage(TR[Math.floor(v * 7.99) % TR.length], Math.round(X + ox), Math.round(Y + oy)); }]); }
      if (k === 'h') items.push([Y + 30, () => { sd(X + 21, Y + 30, 20, 5); g.save(); if (a > .5) { g.translate(X + 36, Y - 5); g.scale(-1, 1); g.drawImage(HI, 0, 0); } else g.drawImage(HI, X - 4, Y - 5); g.restore(); }]);
      if (k === 'H' && !done[x + ',' + y]) { for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) done[(x + i) + ',' + (y + j)] = 1; const v = hv++; items.push([Y + 60, () => { g.fillStyle = 'rgba(28,24,44,.34)'; g.fillRect(X + 8, Y + 54, 62, 9); g.drawImage(house(stage.theme, v), X - 1, Y - 8); }]); }
      if (k === '#' || k === 'G') items.push([Y + 31, () => {
        const Q = WALL[stage.theme], dn = '#G'.includes((M[y + 1] || '')[x] || '-'), F = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(X + a, Y + b, w, h); };
        if (!dn) { g.fillStyle = 'rgba(28,24,44,.34)'; g.fillRect(X, Y + 30, 34, 6); }
        F(Q[0], 0, -8, 32, 40); if (dn) { F(Q[2], 0, -8, 4, 40); F(Q[3], 4, -8, 2, 40); F(Q[2], 28, -8, 4, 40); for (let i = 0; i < 4; i++) { F(Q[3], 0, -8 + i * 10, 4, 5); F(Q[1], 28, -8 + i * 10, 4, 5); } }
        else { F(Q[1], 0, 8, 32, 24); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) F(Q[2], ((i * 9 + (r % 2) * 4) % 32), 13 + r * 5, 7, 1); F(Q[2], 0, 30, 32, 2); F(Q[3], 0, 6, 32, 2); for (let i = 0; i < 4; i++) { F(Q[0], i * 8 + 1, 1, 5, 7); F(Q[3], i * 8 + 1, 1, 5, 1.5); } }
        if (k === 'G') { const side = '#G'.includes(M[y][x - 1] || '-'); if (side) { F('#3a2a2c', 5, 6, 22, 26); F('#8a5638', 7, 9, 18, 23); F('#6e432c', 16, 9, 9, 23); F('#3a2a2c', 15.5, 9, 1, 23); } else { F('#8a5638', 3, 0, 26, 32); F('#a86f48', 3, 0, 26, 4); F('#5f3b27', 3, 28, 26, 4); for (let i = 1; i < 4; i++) F('#6e432c', 3, i * 8, 26, 1); } g.drawImage(gateRoof(stage.theme), X - 6, Y - 26); }
      }]);
      if (k === 'b') items.push([Y, () => {
        const vert = false; g.fillStyle = 'rgba(20,20,40,.4)'; g.fillRect(X, Y + 28, 32, 6);
        for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#a9754a' : '#94623d'; g.fillRect(X + i * 8, Y + 3, 8, 26); g.fillStyle = '#5f3b27'; g.fillRect(X + i * 8, Y + 3, 1, 26); }
        for (const yy of [1, 27]) { g.fillStyle = '#5f3b27'; g.fillRect(X, Y + yy, 32, 4); g.fillStyle = '#c99460'; g.fillRect(X, Y + yy, 32, 1.5); } g.fillStyle = '#3e2620'; g.fillRect(X + 14, Y - 3, 4, 8); g.fillRect(X + 14, Y + 24, 4, 9);
      }]);
    }
    items.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());
    return { cv: c, glint };
  }
  // ── 전투 배경 384×150 ─────────────────────────────
  function backdrop(theme, L, R, cap = 'etc') {
    const k = 'B' + theme + L + R + cap; if (memo[k]) return memo[k];
    const w = 384, h = 150, c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, sn = theme === 'snow';
    const sky = ({ snow: ['#4d6a92', '#7f9cba', '#b4c8d6', '#e6e7dd'], loess: ['#5f86a8', '#93b0b8', '#d8cfa8', '#f3e2b0'], jiangnan: ['#4a8ab8', '#86b8d0', '#c0dcd8', '#eef0d8'] }[theme] || ['#4b6a86', '#b98a86', '#efb069', '#fbe0a0']).map(rgb), far = rgb({ snow: '#93a7c2', loess: '#b79a78', jiangnan: '#86a8b0' }[theme] || '#9a7a86'), far2 = rgb({ snow: '#7088a8', loess: '#94764f', jiangnan: '#5a8478' }[theme] || '#6f5c74'), P = PAL[theme], hz = 62;
    const ground = { '.': P.g, p: [P.crop[2], P.crop[0], P.crop[1], P.crop[1]], r: [P.edge, ...P.road], b: ['#5f3b27', '#94623d', '#a9754a', '#c99460'], C: ['#7b6a55', '#a48f6a', '#c9b690', '#e3d5b0'], G: ['#6b5c50', '#8f7f6c', '#b3a288', '#d0c2a4'], w: [P.wat[0], P.wat[1], P.wat[1], P.wat[2]], f: theme === 'jiangnan' ? ['#2c4a2c', '#3f6636', '#578244', '#76a052'] : theme === 'loess' ? ['#5c5230', '#7a6b3a', '#978548', '#b8a25a'] : sn ? ['#7f92a8', '#a4b4c4', '#c6d2dc', '#dbe4e8'] : ['#4a3b26', '#6b5a2c', '#8c6a30', '#b5762f'], h: sn ? ['#6a7085', '#8a90a2', '#b7c1ce', '#e8eef0'] : ['#5b4030', '#80593c', '#a5774d', '#c79763'], s: [P.wat[0], P.wat[1], P.wat[2], P.foam] };
    const GL = (ground[L] || ground['.']).map(rgb), GR = (ground[R] || ground['.']).map(rgb);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const by = BAY[(y & 3) * 4 + (x & 3)], i = (y * w + x) * 4; let q;
      if (y < hz) {
        q = sky[Math.max(0, Math.min(3, Math.floor(y / hz * 3.6 + by * .9)))];
        const cl = vn(x / 46 + 3, y / 7); if (cl > .74 && y < 40) q = sky[3];
        const m1 = 30 + vn(x / 40, 1) * 22 + vn(x / 9, 5) * 6, m2 = 42 + vn(x / 28 + 20, 2) * 14;
        if (y > m1) { q = far; if (sn && y < m1 + 6 + vn(x / 4, 8) * 7) q = [238, 244, 246]; } if (y > m2) q = far2;
      } else {
        const z = (y - hz) / (h - hz), G = x + (vn(y / 6, 2) - .5) * 30 < w / 2 ? GL : GR, t = G === GL ? L : R, s = 1 / (0.12 + z);
        let n = vn((x - w / 2) * s / 26 + 50, s * 5) * .65 + vn((x - w / 2) * s / 6, s * 17) * .35;
        if (t === 'p') n = ((x - w / 2) * s / 14 % 1 + 1) % 1; if (t === 'b') n = ((s * 7) % 1) * .9; if (t === 's' || t === 'w') n = vn(x / 22, y / 3) * .8 + (t === 'w' && H2(x >> 2, y) > .97 ? .3 : 0);
        q = G[Math.max(0, Math.min(3, Math.floor(n * 4.2 - .3 + z * .5 + by * .8)))];
      }
      d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const TR = trees(theme), row = (x0, x1, dens) => { for (let x = x0; x < x1; x += dens) { const v = H2(x, 77); g.drawImage(TR[Math.floor(v * TR.length)], Math.round(x + v * 6), Math.round(hz - 34 + v * 5)); } };
    if (L !== 'G') row(-10, w / 2 - 10, L === 'f' ? 12 : L === 'w' ? 80 : 46); if (R !== 'G') row(w / 2, w, R === 'f' ? 12 : R === 'w' ? 86 : 52);
    const HI = hill(theme); if (L === 'h') { g.drawImage(HI, 4, 32, 80, 48); g.drawImage(HI, 84, 38, 56, 34); } if (R === 'h') { g.drawImage(HI, 300, 32, 80, 48); g.drawImage(HI, 240, 38, 56, 34); }
    const post = (k, x) => { if (k === 'C') g.drawImage(tower(cap), x, -14); if (k === 'G') { const Q = WALL[theme]; for (let i = -3; i < 6; i++) { const X = x + i * 26 - 10; g.fillStyle = Q[1]; g.fillRect(X, 34, 26, 32); g.fillStyle = Q[2]; for (let r = 0; r < 5; r++) g.fillRect(X + (r % 2) * 8, 40 + r * 5, 12, 1); g.fillStyle = Q[0]; g.fillRect(X, 30, 26, 5); g.fillRect(X + 2, 24, 8, 6); g.fillRect(X + 15, 24, 8, 6); } g.drawImage(gateRoof(theme), x, 4); g.fillStyle = '#3a2a2c'; g.fillRect(x + 10, 42, 24, 24); g.fillStyle = '#8a5638'; g.fillRect(x + 12, 45, 20, 21); } }; post(L, 40); post(R, 296);
    return memo[k] = c;
  }

  // ── 제목 화면 400×225 ─────────────────────────────
  const SUN = ['11110111111', '00010010000', '00010100010', '00100010100', '00100001000', '00110010010', '11101111101', '00100001000', '00100101010', '00101001001', '01100001000']; // 孫
  const glyph = (g, G, x, y, k, c) => { g.fillStyle = c; G.forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') g.fillRect(x + i * k, y + j * k, k, k); })); };
  function title() {
    const w = 400, h = 225, c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    const sky = ['#2a3558', '#5a4a6e', '#a04f5e', '#d9694a', '#f29a54', '#fbd68c'].map(rgb), wat = ['#1f2f4a', '#33466a', '#7a4f66', '#c9684c', '#f0a85e'].map(rgb), sx = 286, sy = 104, hz = 122;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const by = BAY[(y & 3) * 4 + (x & 3)], i = (y * w + x) * 4; let q;
      if (y < hz) {
        q = sky[Math.max(0, Math.min(5, Math.floor(y / hz * 5.7 + by * .9)))]; if (vn(x / 58, y / 8 + 3) > .69 && y < 90) q = sky[Math.min(5, Math.floor(y / hz * 5.7) + 2)];
        const ds = Math.hypot(x - sx, y - sy); if (ds < 24) q = [255, 238, 186]; else if (ds < 36 + by * 12) q = sky[5];
        if (y > 104 - vn(x / 40, 1) * 26 - vn(x / 9, 7) * 4) q = rgb('#8a5266'); if (y > 114 - vn(x / 30 + 9, 2) * 16) q = rgb('#5c4260');
      } else {
        const z = (y - hz) / (h - hz), n = vn(x / 26, y / 2.6) * .7 + by * .22, glow = Math.max(0, 1 - Math.abs(x - sx) / (14 + z * 60)); q = wat[Math.max(0, Math.min(4, Math.floor(n * 2.2 + glow * 2.8 - z * .5)))];
      }
      const cliff = 150 - x * .22 + vn(x / 14, 4) * 12 - 8; if (x < 300 && y > cliff + (x > 170 ? (x - 170) * 1.35 : 0)) { const n = vn(x / 9, y / 12) + by * .3, top = y < cliff + 9 + (x > 170 ? (x - 170) * 1.35 : 0); q = rgb(top ? (n > .5 ? '#6f7a3e' : '#4f5a34') : n > .6 ? '#6b4438' : n > .3 ? '#4b3034' : '#33242e'); }
      d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const ship = (x, y, k) => { const s = px(70, 62, z => { const t = T(z), C = TEAM.wu; t.l(34, 52, 34, 4, '#2c2030', 2); t.p([[34, 6], [58, 12, 60, 44], [34, 46]], C.m); t.p([[34, 6], [46, 9, 46, 45], [34, 46]], C.l); for (let i = 0; i < 4; i++) t.l(34, 14 + i * 8, 59, 17 + i * 7, C.d, 1.2); t.p([[34, 10], [16, 18, 14, 42], [34, 45]], C.d); t.p([[2, 46], [16, 52, 34, 52], [58, 52, 68, 44], [62, 58], [10, 58]], '#3a2630'); t.p([[2, 46], [16, 52, 34, 52], [58, 52, 68, 44], [66, 49], [34, 55, 5, 50]], '#7a4a3c'); }); g.drawImage(s, x, y, 70 * k, 62 * k); g.fillStyle = 'rgba(31,30,52,.5)'; g.fillRect(x + 4 * k, y + 58 * k, 60 * k, 3 * k); };
    ship(322, 84, .5); ship(352, 92, .62); ship(262, 98, .62); ship(306, 118, 1); ship(238, 126, 1);
    const TR = trees('autumn'); for (const [x, y, k] of [[-8, 104, 0], [14, 110, 2], [-4, 124, 1]]) g.drawImage(TR[k], x, y);
    // 큰 깃발
    const flag = px(120, 190, z => { const t = T(z), C = TEAM.wu; t.l(16, 190, 16, 4, '#3a2630', 5); t.l(15, 190, 15, 4, '#8a5638', 1.6); t.e(16, 4, 4, 4, BRONZE.l); t.p([[18, 12], [50, 4, 72, 14], [94, 22, 114, 12], [108, 40, 113, 62], [116, 82, 108, 98], [86, 110, 66, 98], [44, 88, 18, 100]], C.m); t.p([[18, 12], [40, 6, 52, 8], [44, 50, 50, 92], [34, 92, 18, 100]], C.l); t.p([[88, 19], [102, 19, 114, 12], [108, 40, 113, 62], [116, 82, 108, 98], [98, 104, 86, 103], [94, 60, 88, 19]], C.d); });
    g.drawImage(flag, 40, 10); glyph(g, SUN, 76, 30, 5, '#5e1620'); glyph(g, SUN, 75, 28, 5, '#ffe9b8');
    g.drawImage(unit({ cls: 'conqueror', team: 'wu', lead: 'sunce', size: 60 }), 116, 92); g.drawImage(unit({ cls: 'scholar', team: 'wu', lead: 'zhouyu', size: 54 }), 62, 100);
    return c;
  }

  // ── 천하도 420×330. 도시마다 주인을 주면 땅을 나라 색으로 칠한다 ─────────────────────────────
  const LON = 101.5, LAT = 41, KX = 19.6, KY = 17.4, geo = ([a, b]) => [(a - LON) * KX, (LAT - b) * KY];
  const COAST = [[121, 41], [119.8, 39.9], [117.8, 39.1], [118.9, 37.6], [120.8, 37.8], [122.4, 37.2], [120.3, 36], [119.3, 34.9], [120.6, 33.5], [121.8, 31.8], [121.9, 30.9], [120.8, 30.4], [121.9, 29.9], [121.6, 28.3], [119.8, 25.9], [118.1, 24.4], [116.5, 22.9], [113.8, 22.2], [110.5, 21.2], [108.5, 21.7]];
  const RIVERS = [[[101.5, 36.2], [103.8, 36], [106.7, 38.5], [107.5, 40.7], [110.5, 40.2], [110.4, 37], [110.3, 34.6], [112.5, 34.9], [114.3, 35.2], [116, 36.3], [118.7, 37.6]], [[101.5, 26.5], [104.6, 28.8], [106.5, 29.5], [109.5, 31], [111.3, 30.6], [112.2, 30.2], [113.1, 29.4], [114.3, 30.5], [116, 29.7], [117.5, 30.7], [118.4, 31.4], [118.8, 32.1], [120.3, 31.9], [121.8, 31.6]], [[107, 33.1], [109, 32.7], [112.1, 32], [112.7, 31], [114.2, 30.5]], [[111.6, 26], [112.9, 28.2], [113.1, 29.4]]];
  const CITY = { 낙양: [112.4, 34.7], 장안: [108.9, 34.3], 업: [114.4, 36.3], 허창: [113.9, 34], 하비: [118, 34.3], 북해: [119, 36.7], 유주: [116.3, 39.9], 병주: [112.5, 37.8], 서량: [103.5, 35.6], 한중: [107, 33.1], 성도: [104.1, 30.7], 남중: [103.5, 26.2], 양양: [112.1, 32], 강릉: [112.2, 30.3], 장사: [113, 28.2], 계양: [112.8, 25.6], 강하: [114.4, 30.5], 수춘: [116.8, 32.6], 건업: [118.8, 32], 오: [120.6, 31.2], 회계: [120.6, 30], 시상: [116, 29.4], 건안: [118.3, 26.8], 교주: [110.5, 23] };
  function world(own = {}, mark) {
    const w = 420, h = 330, key = 'W' + JSON.stringify([own, mark]); if (memo[key]) return memo[key];
    const c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, sea = ['#1f4a5e', '#2a6074', '#3b7a88'].map(rgb), coast = COAST.map(geo), P = {}; for (const n in TEAM) P[n] = [mix(TEAM[n].d, '#e8d6a8', .42), mix(TEAM[n].m, '#efdcae', .46), mix(TEAM[n].l, '#f3e4bd', .46)].map(rgb);
    P.none = ['#b39a68', '#c8b080', '#dcc798'].map(rgb); const cs = Object.entries(CITY).map(([n, p]) => [...geo(p), own[n] || 'none']);
    const land = (x, y) => { let b = coast[0]; for (let i = 1; i < coast.length; i++) { const [a, v] = coast[i - 1], [u, q] = coast[i]; if ((y >= v && y < q) || (y < v && y >= q)) { const X = a + (u - a) * (y - v) / (q - v); b = X; } } return typeof b === 'number' ? x < b : y < 100; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const by = BAY[(y & 3) * 4 + (x & 3)], i = (y * w + x) * 4, wx = x + (vn(x / 14, y / 14) - .5) * 16, wy = y + (vn(x / 14 + 50, y / 14) - .5) * 16; let q;
      const south = y > 325 - (x < 170 ? (170 - x) * .12 : 0); const L = !south && land(wx, y) , L2 = land(wx + 3, y);
      if (!L) q = sea[Math.max(0, Math.min(2, Math.floor(vn(x / 18, y / 5) * 2.4 + by * .6)))]; else {
        let m = 1e9, o = 'none', m2 = 1e9, o2 = 'none'; for (const [a, b, n] of cs) { const k = (a - wx) ** 2 + (b - wy) ** 2; if (k < m) { if (n !== o) { m2 = m; o2 = o; } m = k; o = n; } else if (k < m2 && n !== o) { m2 = k; o2 = n; } }
        const n = vn(x / 20, y / 20) * .6 + vn(x / 6, y / 6) * .4; q = P[o][Math.max(0, Math.min(2, Math.floor(n * 3 + by * .5)))]; if (o2 !== o && Math.sqrt(m2) - Math.sqrt(m) < 2.2) q = P[o][0].map(v => v * .72); if (!L2) q = rgb('#f0e2b8');
      }
      d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    const rv = px(w, h, z => { for (const R of RIVERS) { z.strokeStyle = '#2a6074'; z.lineWidth = R === RIVERS[1] ? 4 : R === RIVERS[0] ? 3.2 : 2; z.beginPath(); R.map(geo).forEach(([x, y], i) => i ? z.lineTo(x + Math.sin(i * 5) * 2, y) : z.moveTo(x, y)); z.stroke(); } }, { line: false }); g.drawImage(rv, 0, 0);
    for (const [x, y] of [[62, 96], [84, 110], [96, 126], [118, 128], [140, 116], [78, 150], [60, 170], [156, 158], [140, 176], [212, 78], [218, 96], [286, 176], [268, 262], [300, 232], [226, 270], [180, 236], [96, 232], [120, 250]]) { g.drawImage(MT, x, y); }
    for (const [n, p] of Object.entries(CITY)) { const [x, y] = geo(p).map(Math.round), C = TEAM[own[n]] || { m: '#6d5a40', l: '#a08a62' }; g.fillStyle = INK; g.fillRect(x - 4, y - 4, 9, 8); g.fillStyle = C.m; g.fillRect(x - 3, y - 2, 7, 5); g.fillStyle = C.l; g.fillRect(x - 3, y - 3, 2, 2); g.fillRect(x, y - 3, 1, 2); g.fillRect(x + 2, y - 3, 2, 2); }
    return memo[key] = c;
  }
  const MT = px(20, 14, g => { const t = T(g); t.p([[1, 13], [7, 2], [10, 7], [13, 4], [19, 13]], '#8f7a50'); t.p([[1, 13], [7, 2], [8, 7], [6, 13]], '#d8c08a'); t.p([[13, 4], [19, 13], [13, 13]], '#6a5838'); });

  root.ART = { geo, CITY, boat, afloatY: 12, px, T, unit, face, map, tower, backdrop, title, world, TEAM, mix, cv };
})(typeof globalThis !== 'undefined' ? globalThis : this);
