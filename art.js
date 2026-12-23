// 그림 창고: 초상화·병사·전장·배경 이미지를 불러오고, 필요한 크기로 줄여 둔다. 규칙은 모른다.
(function (root) {
  const D = root.DATA, dpr = () => Math.min(2, root.devicePixelRatio || 1);
  const TEAM = { wu: { d: '#6e1a1c', m: '#b8322b', l: '#ff8d6b' }, wei: { d: '#1c3268', m: '#3560ad', l: '#8fb8ff' }, shu: { d: '#1d4a2c', m: '#3c8450', l: '#9be0a4' }, etc: { d: '#5a4228', m: '#8f6d43', l: '#e2bf8a' } };
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  // ── 불러오기 ─────────────────────────────
  const pool = new Map();
  function img(src) { let i = pool.get(src); if (!i) { i = new Image(); i.decoding = 'async'; i.ready = new Promise(r => { i.onload = () => { i.ok = true; r(i); }; i.onerror = () => r(i); }); i.src = 'assets/' + src + '.webp'; pool.set(src, i); } return i; }
  const need = l => Promise.all([...new Set(l)].map(s => img(s).ready));

  // ── 초상화 ─────────────────────────────
  let now = 1; // 지금 몇 화인가: 나이에 맞는 얼굴을 고른다
  const who = (id, no = now) => { let k = id; for (const [n, v] of (D.WHO[id] || {}).age || []) if (no >= n) k = v; return k; };
  const faceSrc = (id, no) => 'face/' + who(id, no);

  // ── 병사와 장수 ─────────────────────────────
  const FW = 400, FH = 300, AX = 170, AY = 290; // 한 칸 크기와 발 위치
  const OWN = new Set('sunjian sunce sunce2 sunce3 chengpu huanggai zhouyu sunquan sunquan2 taishici zhoutai lvmeng ganning lingtong lusu dingfeng xusheng luxun zhuran zhuhuan zhugeke lubu huaxiong yanbaihu huangzu guest yanyan caocao zhangliao caoren simayi caoxiu manchong guanyu liubei zhaoyun weiyan jiangwei shamoke'.split(' '));
  const SAME = { sunce0: 'sunce', zhouyu2: 'zhouyu', lugong: 'huangzu', guest1: 'guest', guest2: 'guest', guest3: 'guest', chenwu: 'zhoutai', panzhang: 'zhuran', jiangqin: 'ganning' };
  const LORD = new Set('governor magnate schemer envoy lordwei'.split(' '));
  function sprite(cls, nat, lead) { // 그림 파일 이름
    if (!lead) return 'unit/' + cls + '_' + nat; const k = who(lead), n = SAME[k] || k; if (OWN.has(n)) return 'unit/' + n;
    return 'unit/g_' + (LORD.has(cls) ? 'lord' : D.CLASS[cls].type) + '_' + nat;
  }
  const cut = new Map();
  // body 는 보병 키 기준 높이(화면 px). 줄인 그림을 기억해 둔다
  function unit({ cls, team, lead, pose = 'idle', f = 0, body = 36, dim = false, scale = 1 }) {
    const src = sprite(cls, team, lead), i = img(src); if (!i.ok) return null; const n = Math.round(i.width / FW), fr = n === 4 ? { idle: 0, run: f < .5 ? 1 : 2, atk: 3, hurt: 0 }[pose] : { idle: 0, run: 1, atk: 1, hurt: 0 }[pose];
    const k = body / 188 * scale, w = Math.round(FW * k), h = Math.round(FH * k), key = src + fr + '|' + w + (dim ? 'd' : ''); let c = cut.get(key);
    if (!c) { if (cut.size > 900) cut.clear(); c = cv(w, h); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, fr * FW, 0, FW, FH, 0, 0, w, h); if (dim) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(38,36,46,.56)'; g.fillRect(0, 0, w, h); } c.ax = AX * k; c.ay = AY * k; cut.set(key, c); }
    return c;
  }
  const boat = (nat, k = 0) => img(`unit/boat${k}_${nat}`);

  // ── 전장 ─────────────────────────────
  const TOP = 72, TW = 80, TH = 64; // 전장 그림의 위 여백과 칸 크기
  const map = st => img('map/' + st.id);
  // 본영에 꽂히는 깃발
  function flag(g, x, y, h, nat, t) {
    const T = TEAM[nat] || TEAM.etc; g.save(); g.translate(x, y); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(6, 1, 11, 3, 0, 0, 7); g.fill(); const p = g.createLinearGradient(-1.6, 0, 1.6, 0); p.addColorStop(0, '#8d6a42'); p.addColorStop(1, '#3d2a1a'); g.fillStyle = p; g.fillRect(-1.3, -h, 2.6, h); g.fillStyle = '#e9c46a'; g.beginPath(); g.arc(0, -h, 2.4, 0, 7); g.fill();
    const w = h * .62, q = h * .42, top = -h + 3; for (let i = 0; i < 18; i++) { const a = i / 18, s = Math.sin(t * 3.4 - a * 5) * 2.6 * a, sh = Math.cos(t * 3.4 - a * 5) * .22 * a; g.fillStyle = T.m; g.fillRect(1.3 + a * w, top + s, w / 18 + .5, q); g.fillStyle = sh > 0 ? `rgba(255,235,200,${sh})` : `rgba(0,0,0,${-sh * 1.6})`; g.fillRect(1.3 + a * w, top + s, w / 18 + .5, q); if (i > 1 && i < 16) { g.fillStyle = 'rgba(247,215,140,.85)'; g.fillRect(1.3 + a * w, top + s + q * .12, w / 18 + .5, 1); g.fillRect(1.3 + a * w, top + s + q * .85, w / 18 + .5, 1); } }
    g.restore();
  }

  // ── 전투 장면 배경 ─────────────────────────────
  const BACK = { '.': 'b_field', r: 'b_field', p: 'b_farm', f: 'b_forest', h: 'b_hill', w: 'b_river', s: 'b_river', b: 'b_river', '#': 'b_city', G: 'b_city', C: 'b_city', H: 'b_city' };
  const backOf = (st, k) => st.theme === 'snow' && '.rpf'.includes(k) ? 'bg/b_snow' : st.theme === 'loess' && '.r'.includes(k) ? 'bg/b_farm' : 'bg/' + (BACK[k] || 'b_field');
  function backdrop(st, L, R, w, h) {
    const a = backOf(st, L), b = backOf(st, R), k = 'BD' + [a, b, w, h, st.light].join(); let c = cut.get(k); if (c) return c; const A = img(a), B = img(b); if (!A.ok || !B.ok) return null;
    c = cv(w, h); const g = c.getContext('2d'), s = Math.max(w / A.width, h * 1.25 / A.height), y = i => -i.height * s * .38 + h * .33; g.imageSmoothingQuality = 'high'; g.drawImage(A, (w - A.width * s) / 2, y(A), A.width * s, A.height * s);
    if (a !== b) { const q = cv(w, h), z = q.getContext('2d'); z.drawImage(B, (w - B.width * s) / 2, y(B), B.width * s, B.height * s); z.globalCompositeOperation = 'destination-in'; const m = z.createLinearGradient(w * .42, 0, w * .58, h * .12); m.addColorStop(0, 'transparent'); m.addColorStop(1, '#000'); z.fillStyle = m; z.fillRect(0, 0, w, h); g.drawImage(q, 0, 0); }
    const T = TINT[st.light]; if (T) { g.globalCompositeOperation = 'multiply'; g.fillStyle = T; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
    const v = g.createRadialGradient(w / 2, h * .55, h * .5, w / 2, h * .55, w * .62); v.addColorStop(0, 'transparent'); v.addColorStop(1, 'rgba(10,6,12,.55)'); g.fillStyle = v; g.fillRect(0, 0, w, h); cut.set(k, c); return c;
  }
  // 하늘빛: 전장과 전투 장면에 함께 곱한다
  const TINT = { night: '#8492d6', dusk: '#f6c6a2', dawn: '#f5dad5', mist: '#dbe2e6' };

  // ── 빛나는 입자 ─────────────────────────────
  const GLOW = {}; const glow = c => GLOW[c] || (GLOW[c] = (() => { const k = cv(64, 64), g = k.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, c); q.addColorStop(.35, c.replace(/[\d.]+\)$/, '.45)')); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return k; })());
  // 여덟 장짜리 효과 그림: fire 불, wave 물결, hit 칼빛, dust 흙먼지
  const FX = {}; for (const n of ['fire', 'wave', 'hit', 'dust']) FX[n] = () => img('fx/' + n);
  function anim(g, n, q, x, y, w, h, a = 1, o = {}) { const i = FX[n](); if (!i.ok || a <= 0) return; const f = Math.max(0, Math.min(7, Math.floor(q * 8))); g.save(); g.globalAlpha *= Math.min(1, a); if (o.add) g.globalCompositeOperation = 'lighter'; g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); g.drawImage(i, f * 192, 0, 192, 256, -w / 2, o.mid ? -h / 2 : -h, w, h); g.restore(); }
  function fire(g, x, y, w, h, t, s = 0, a = 1) { // 아래쪽 가운데가 (x,y). w 는 반폭
    if (h <= 1 || a <= 0) return; const H = h * 1.7, W = w * 3.1, L = glow('rgba(255,120,40,1)'); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .3; g.drawImage(L, x - w * 2.4, y - h * .9, w * 4.8, h * 1.5); g.restore();
    anim(g, 'fire', (t * 1.5 + s * .37) % 1, x, y + H * .02, W, H, a * .95, { flip: s % 2 > 1 }); anim(g, 'fire', (t * 1.5 + s * .37 + .45) % 1, x + w * .16, y + H * .02, W * .8, H * .82, a * .5, { add: 1, flip: s % 2 <= 1 });
  }

  // ── 천하도 ─────────────────────────────
  const CITY = { 낙양: [112.4, 34.7], 장안: [108.9, 34.3], 업: [114.4, 36.3], 허창: [113.9, 34], 하비: [118, 34.3], 북해: [119, 36.7], 유주: [116.3, 39.9], 병주: [112.5, 37.8], 서량: [103.5, 35.6], 한중: [107, 33.1], 성도: [104.1, 30.7], 남중: [103.5, 26.2], 양양: [112.1, 32], 강릉: [112.2, 30.3], 장사: [113, 28.2], 계양: [112.8, 25.6], 강하: [114.4, 30.5], 수춘: [116.8, 32.6], 건업: [118.8, 32], 오: [120.6, 31.2], 회계: [120.6, 30], 시상: [116, 29.4], 건안: [118.3, 26.8], 교주: [110.5, 23] };
  const LON = 101.5, LAT = 41, KX = 19.6, KY = 17.4, geo = ([a, b]) => [(a - LON) * KX, (LAT - b) * KY];
  function world(own = {}) { // 그림 지도 위에 나라 색을 물들인다
    const c = cv(1050, 825), i = img('art/world'), k = 2.5; i.ready.then(() => {
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; if (i.ok) g.drawImage(i, 0, 0, 1050, 825);
      const w = 210, h = 165, q = cv(w, h), z = q.getContext('2d'), im = z.createImageData(w, h), d = im.data, P = Object.entries(CITY).map(([n, p]) => [...geo(p).map(v => v / 2), own[n] || 'etc']), rgb = s => [1, 3, 5].map(j => parseInt(s.substr(j, 2), 16)), C = {}; for (const n in TEAM) C[n] = rgb(TEAM[n].m); C.none = C.etc;
      const S = cv(w, h), sg = S.getContext('2d', { willReadFrequently: true }); if (i.ok) sg.drawImage(i, 0, 0, w, h); const sd = i.ok ? sg.getImageData(0, 0, w, h).data : null;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (sd && sd[o + 2] > sd[o] + 4) continue; const wx = x + Math.sin(y * .23) * 2.4 + Math.sin(y * .61 + x * .2) * 1.3, wy = y + Math.sin(x * .19) * 2.2; let m = 1e9, m2 = 1e9, b = 'etc'; for (const [a, e, n] of P) { const v = (a - wx) ** 2 + (e - wy) ** 2; if (v < m) { if (n !== b) m2 = m; m = v; b = n; } else if (n !== b && v < m2) m2 = v; } const e = Math.sqrt(m2) - Math.sqrt(m), t = C[b]; d[o] = t[0]; d[o + 1] = t[1]; d[o + 2] = t[2]; d[o + 3] = b === 'etc' ? (e < 1.6 ? 120 : 34) : e < 1.6 ? 225 : 112; }
      z.putImageData(im, 0, 0); g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .95; g.drawImage(q, 0, 0, 1050, 825); g.restore();
      for (const [n, p] of Object.entries(CITY)) { const [x, y] = geo(p).map(v => v * k), t = TEAM[own[n]] || TEAM.etc; g.fillStyle = 'rgba(20,12,10,.55)'; g.beginPath(); g.arc(x + 1, y + 2, 9, 0, 7); g.fill(); g.fillStyle = t.m; g.strokeStyle = '#f6e6bd'; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, 7.4, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(x - 2, y - 2.4, 2, 0, 7); g.fill(); }
    }); return c;
  }

  root.ART = { TEAM, cv, dpr, img, need, who, faceSrc, sprite, unit, boat, map, flag, backOf, backdrop, TINT, glow, anim, fire, geo, CITY, world, TOP, TW, TH, get no() { return now; }, set no(v) { now = v; } };
})(typeof globalThis !== 'undefined' ? globalThis : this);
