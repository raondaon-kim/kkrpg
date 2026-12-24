// 화면·입력·연출. 규칙은 CORE, 내용은 DATA, 그림은 ART가 맡는다.
{
  const D = DATA, C = CORE, A = ART, $ = i => document.getElementById(i), T = 32, V = 25.6; // 한 칸은 가로 32, 세로 25.6 (비스듬히 내려다보는 비율)
  const wait = ms => new Promise(r => setTimeout(r, ms)), TAU = Math.PI * 2;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const face = (id, c = '') => `<img class="fc ${c}" src="assets/${A.faceSrc(id)}.webp" alt="${(D.WHO[id] || {}).n || ''}" draggable="false">`;
  const spr = (cls, team = 'wu', lead = '') => `<span class="spr" data-unit="${cls},${team},${lead}"></span>`;
  const fill = root => { for (const e of root.querySelectorAll('[data-unit]')) { const [cls, team, lead] = e.dataset.unit.split(','), s = A.sprite(cls, team, lead || null), n = /unit\/(inf|pike|cav|bow|navy|guard|hcav)_/.test(s) ? 4 : 2; e.style.backgroundImage = `url(assets/${s}.webp)`; e.style.backgroundSize = n * 100 + '% 100%'; } };

  // ── 저장 ─────────────────────────────
  const KEY = 'kkrpg-wu-v2', OPT = 'kkrpg-opt';
  let G = null;
  const fresh = () => ({ i: 0, step: 'brief', party: JSON.parse(JSON.stringify(D.PARTY)), gold: D.GOLD, flags: {}, log: [], own: {}, fresh: [] });
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }, fetch_ = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const save = () => { store(KEY, G); }, load = () => fetch_(KEY);

  // ── 소리 ─────────────────────────────
  let ac = null, sv = .8, sg_ = null; // sv 효과음 크기
  const out = () => { if (!sg_) { sg_ = ac.createGain(); sg_.connect(ac.destination); } sg_.gain.value = sv * 1.25; return sg_; };
  for (const n of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); if (n !== 'pointerdown') BGM.unlock(ac); } catch (e) { } }, true); // 아이폰은 손을 뗄 때부터 소리를 허락한다
  const SAD = ['e_death', 'e_guanyu', 'e_baidi', 'e_zhouyu']; let scene = '', veil = ''; // 장면의 곡, 그림이 잠시 덮어쓰는 곡
  const tune = k => { scene = k; BGM.play(veil || k); };
  function tone(f, t, type = 'square', v = .06, to = f, d = 0) { if (!ac || !sv) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + d; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + t); o.connect(g).connect(out()); o.start(n); o.stop(n + t); }
  function noise(t, v = .08, hp = 1200, d = 0) { if (!ac || !sv) return; const b = ac.createBuffer(1, ac.sampleRate * t, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / c.length) ** 2; const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; g.gain.value = v; s.buffer = b; s.connect(f).connect(g).connect(out()); s.start(ac.currentTime + d); }
  const sfx = {
    drum(n = 2, v = .22) { for (let i = 0; i < n; i++) { tone(150, .42, 'sine', v, 46, i * .2); tone(95, .3, 'triangle', v * .5, 38, i * .2); noise(.06, .05, 700, i * .2); } },
    pick() { tone(520, .07, 'triangle', .04, 640); }, step() { noise(.04, .03, 900); }, hit() { noise(.1, .1, 1800); tone(1900, .09, 'triangle', .025, 900); tone(200, .08, 'square', .03, 80); },
    shot() { noise(.14, .05, 3000); tone(900, .1, 'triangle', .03, 300); }, fall() { tone(260, .45, 'sawtooth', .05, 45); noise(.3, .06, 200); }, up() { [392, 523, 587, 784].forEach((f, i) => tone(f, .3, 'triangle', .06, f, i * .1)); }, fire() { noise(.9, .12, 300); tone(110, .6, 'sawtooth', .04, 50); }, water() { noise(1.1, .13, 300); tone(220, .9, 'sine', .05, 90); }, quake() { noise(.7, .16, 60); tone(70, .6, 'sawtooth', .08, 35); }, hush() { [330, 311, 247].forEach((f, i) => tone(f, .6, 'sine', .06, f * .7, i * .12)); }, roar() { tone(190, .35, 'sawtooth', .09, 70); noise(.25, .07, 300); }, echo() { [392, 523, 392, 523].forEach((f, i) => tone(f, .6, 'sine', .07 / (i + 1), f, i * .16)); }, no() { tone(160, .12, 'square', .03, 110); },
  };

  // ── 전투 상태 ─────────────────────────────
  let S = null, fx = [], cam = { x: 0, y: 0, tx: 0, ty: 0 }, zoom = 1.5, VW = 480, VH = 320, tick = 0, now = 0, glints = [];
  let sel = null, R = null, mode = 'idle', back = null, tgt = null, busy = true, hov = null, anim = 1, aimK = null, aimAt = null, shake = 0, touch = false; // anim 0 끔 1 보통 2 빠름
  { const o = fetch_(OPT); if (o) { anim = o.anim ?? 1; sv = o.sv ?? (o.snd === false ? 0 : .8); BGM.vol = o.mv ?? .6; } } const keepOpt = () => store(OPT, { anim, sv, mv: BGM.vol });
  const mc = $('map'), mg = mc.getContext('2d'), LAB = '"Gowun Batang","Nanum Myeongjo",serif';
  const uname = u => u.isCmd ? u.name || D.WHO[u.who].n : D.TROOP[u.cls].n;
  const cname = u => { const c = C.cmdOf(S, u); return c.name || D.WHO[c.who].n; };

  function resize() {
    const r = $('view').getBoundingClientRect(), d = A.dpr(); zoom = r.width >= 1500 ? 2.3 : r.width >= 1150 ? 2 : r.width >= 700 ? 1.7 : 1.45;
    VW = r.width / zoom; VH = r.height / zoom; mc.width = Math.round(r.width * d); mc.height = Math.round(r.height * d); mc.style.width = r.width + 'px'; mc.style.height = r.height + 'px'; if (S) aim(cam.tx + VW / 2, cam.ty + VH / 2, true);
  }
  const TOPL = A.TOP * T / A.TW; // 그림 위쪽 여백(논리 px)
  function aim(px, py, snap) {
    const w = S.w * T, h = S.h * V, f = (p, v, m, t = 0) => m + t <= v ? (m - v - t) / 2 : Math.max(-t, Math.min(m - v, p - v / 2));
    cam.tx = f(px, VW, w); cam.ty = f(py, VH, h, TOPL); if (snap || calm) { cam.x = cam.tx; cam.y = cam.ty; }
  }
  const look = u => aim(u.x * T + T / 2, u.y * V + V / 2);
  const cx = x => x * T + T / 2 - cam.x, fy = y => y * V + V * .8 - cam.y; // 칸 가운데, 발이 닿는 높이

  function text(g, s, x, y, size, c = '#fff', o = {}) { g.save(); g.font = `${o.w || 700} ${size}px ${LAB}`; g.textAlign = o.a || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = o.s || 'rgba(16,10,12,.9)'; g.lineWidth = o.lw || size * .28; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); g.restore(); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function tile(x, y, c, e, p = 1.2) { rr(mg, x * T - cam.x + p, y * V - cam.y + p, T - p * 2, V - p * 2, 3); mg.fillStyle = c; mg.fill(); if (e) { mg.strokeStyle = e; mg.lineWidth = 1; mg.stroke(); } }

  function draw(ts = 0) {
    requestAnimationFrame(draw); tick++; now = ts / 1000; if (!S || !$('scr').hidden || !$('fight').hidden || !$('pic').hidden) return;
    const m = A.map(S.stage), d = A.dpr() * zoom, st = S.stage;
    cam.x += (cam.tx - cam.x) * .14; cam.y += (cam.ty - cam.y) * .14; shake = Math.max(0, shake - .22); const ox = cam.x, oy = cam.y; cam.x += (Math.random() - .5) * shake; cam.y += (Math.random() - .5) * shake;
    mg.setTransform(d, 0, 0, d, 0, 0); mg.imageSmoothingEnabled = true; mg.imageSmoothingQuality = 'high'; mg.fillStyle = '#15100f'; mg.fillRect(0, 0, VW, VH);
    if (m.ok) mg.drawImage(m, -cam.x, -cam.y - TOPL, S.w * T, S.h * V + TOPL);
    if (!calm) { mg.save(); mg.globalCompositeOperation = 'lighter'; for (const [x, y, s] of glints) { const a = Math.sin(now * .9 + s * 9); if (a > .3) { mg.globalAlpha = (a - .3) * .5; mg.fillStyle = '#cfeee6'; mg.beginPath(); mg.ellipse(x - cam.x + Math.sin(now * .4 + s * 5) * 3, y - cam.y, 3.4 * a, .55, 0, 0, 7); mg.fill(); } } mg.restore(); }
    // 칸 눈금은 아주 옅게
    mg.strokeStyle = 'rgba(20,14,8,.13)'; mg.lineWidth = .6; mg.beginPath(); for (let x = 1; x < S.w; x++) { mg.moveTo(x * T - cam.x, -cam.y); mg.lineTo(x * T - cam.x, S.h * V - cam.y); } for (let y = 1; y < S.h; y++) { mg.moveTo(-cam.x, y * V - cam.y); mg.lineTo(S.w * T - cam.x, y * V - cam.y); } mg.stroke();
    const e = S.win.exit; if (e) { const r = e[3] || 0, p = .5 + .5 * Math.sin(now * 3); for (let y = e[2] - r; y <= e[2] + r; y++) for (let x = e[1] - r; x <= e[1] + r; x++) if (Math.abs(x - e[1]) + Math.abs(y - e[2]) <= r && S.map[y] && D.TERRAIN[S.map[y][x]] && !D.TERRAIN[S.map[y][x]].wall) tile(x, y, `rgba(255,214,110,${.22 + p * .22})`, '#ffe9a8'); text(mg, '여기로', cx(e[1]), e[2] * V - cam.y - 6 - p * 3, 9, '#ffe9a8'); }
    if (R && sel) for (const n of R.values()) if (n.stop) tile(n.x, n.y, sel.side === 'E' ? 'rgba(214,52,34,.32)' : 'rgba(96,170,255,.30)', sel.side === 'E' ? 'rgba(255,170,140,.55)' : 'rgba(208,232,255,.72)');
    const cm = sel && C.cmdOf(S, sel); if (cm && cm.hp > 0) edge(cm);
    $('aimx').hidden = !(touch && !busy && mode === 'aim' && D.SKILL[aimK].to !== 'self'); // 터치에는 오른쪽 클릭이 없으니 단추로 취소한다
    if (mode === 'aim' && sel) aimDraw();
    if (tgt) mark(tgt, '#ff6a3c'); else if (sel) mark(sel, '#ffe9a8'); if (hov && !busy) { rr(mg, hov[0] * T - cam.x + 1, hov[1] * V - cam.y + 1, T - 2, V - 2, 3); mg.strokeStyle = 'rgba(255,248,225,.9)'; mg.lineWidth = 1.2; mg.stroke(); }
    if ((mode === 'moved' || mode === 'atk') && sel) for (const v of C.targets(S, sel)) if (v !== tgt) mark(v, tick % 40 < 20 ? '#ff6a3c' : '#ffc09a');
    tint(st);
    const list = C.live(S).map(u => [(u.vy ?? u.y) + .8, () => unit(u)]);
    S.map.forEach((r, y) => [...r].forEach((k, x) => { if (k === 'C') list.push([y + .1, () => A.flag(mg, x * T + 5 - cam.x, y * V + 5 - cam.y, 34, S.cap[C.key(x, y)], now)]); }));
    list.sort((a, b) => a[0] - b[0]).forEach(l => l[1]());
    sky(st);
    for (const u of C.live(S)) plate(u);
    fx = fx.filter(f => { f.t += 1 / 60; if (f.t < 0) return true; f.d(f.t); return f.t < f.n; });
    cam.x = ox; cam.y = oy; if (!$('menu').hidden && sel) beside($('menu'), sel); if (!$('cast').hidden && tgt) beside($('cast'), tgt);
  }
  // 하늘빛과 날씨
  function tint(st) {
    const c = A.TINT[st.light]; if (!c) return; mg.save(); { mg.globalCompositeOperation = 'multiply'; mg.fillStyle = c; mg.fillRect(0, 0, VW, VH); }
    if (st.light === 'night') { mg.globalCompositeOperation = 'lighter'; const L = A.glow('rgba(255,170,70,1)'); S.map.forEach((r, y) => [...r].forEach((k, x) => { if ('GC'.includes(k) || (k === 'H' && (x + y) % 3 === 0)) { const p = .30 + Math.sin(now * 5 + x * 3 + y) * .035; mg.globalAlpha = p; const q = k === 'H' ? 44 : 66; mg.drawImage(L, cx(x) - q, y * V - cam.y - q * .8, q * 2, q * 1.7); } })); for (const u of C.live(S)) if (u.isCmd) { mg.globalAlpha = .26; mg.drawImage(L, cx(u.vx ?? u.x) - 46, fy(u.vy ?? u.y) - 52, 92, 74); } }
    mg.restore();
  }
  function sky(st) {
    if (calm) return; mg.save();
    if (st.light === 'mist') { const F = A.glow('rgba(236,240,240,1)'); for (let i = 0; i < 9; i++) { mg.globalAlpha = .17; const w = 260 + i * 17, x = ((i * 173 + now * (6 + i % 3 * 3)) % (S.w * T + w * 2)) - w - cam.x, y = (i * 97) % (S.h * V) - cam.y; mg.drawImage(F, x, y - 50, w, 110); } }
    if (st.theme === 'snow') { mg.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const z = 1 + i % 3, x = ((i * 97 + Math.sin(now * .7 + i) * 9 + now * z * 6 - cam.x) % VW + VW) % VW, y = ((i * 53 + now * 16 * z - cam.y) % VH + VH) % VH; mg.globalAlpha = .35 + i % 3 * .22; mg.beginPath(); mg.arc(x, y, .5 + z * .32, 0, 7); mg.fill(); } }
    if (st.theme === 'autumn') for (let i = 0; i < 14; i++) { const x = ((i * 131 + now * 15 - cam.x) % VW + VW) % VW, y = ((i * 77 + now * (9 + i % 3 * 4) - cam.y) % VH + VH) % VH; mg.save(); mg.translate(x, y); mg.rotate(now * 1.4 + i); mg.scale(1, .4 + .6 * Math.abs(Math.sin(now * 2 + i))); mg.fillStyle = ['#c9452a', '#d98a2b', '#b8342a'][i % 3]; mg.beginPath(); mg.ellipse(0, 0, 2.2, 1.3, 0, 0, 7); mg.fill(); mg.restore(); }
    mg.restore(); const v = mg.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .45, VW / 2, VH / 2, Math.max(VW, VH) * .72); v.addColorStop(0, 'rgba(12,6,8,0)'); v.addColorStop(1, 'rgba(12,6,8,.42)'); mg.fillStyle = v; mg.fillRect(0, 0, VW, VH);
  }
  function aimDraw() {
    const s = D.SKILL[aimK], good = !['foe', 'zone'].includes(s.to) && !s.foe, r = C.reachOf(sel, s);
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (C.dist({ x, y }, sel) <= r) tile(x, y, good ? 'rgba(110,214,160,.26)' : 'rgba(236,92,48,.24)', good ? 'rgba(200,250,220,.5)' : 'rgba(255,190,150,.5)');
    const p = s.to === 'self' ? [sel.x, sel.y] : touch ? aimAt : hov; if (!p) return;
    if (s.to === 'zone' && C.dist({ x: p[0], y: p[1] }, sel) <= s.r) for (let dy = -s.rad; dy <= s.rad; dy++) for (let dx = -s.rad; dx <= s.rad; dx++) if (Math.abs(dx) + Math.abs(dy) <= s.rad) tile(p[0] + dx, p[1] + dy, 'rgba(255,210,96,.42)', '#fff0b8');
    for (const v of C.affected(S, sel, aimK, ...p)) { mark(v, good ? '#9be8b8' : '#ff6a3c'); const k = s.pow ? Math.max(1, Math.round(C.spell(S, sel, aimK, v))) : s.hp ? Math.min(s.hp, 10 - v.hp) : 0; if (k) later(() => text(mg, (s.pow ? '−' : '+') + k, cx(v.x), v.y * V - cam.y - 20, 13, s.pow ? '#ffb07a' : '#9be8b8')); }
  }
  const later = d => fx.push({ t: 0, n: .001, d });
  function edge(c) { // 북소리가 닿는 테두리
    const r = C.radius(c), X = c.vx ?? c.x, Y = c.vy ?? c.y, P = new Path2D(); for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > r) continue; const x = (X + dx) * T - cam.x, y = (Y + dy) * V - cam.y, o = (a, b) => Math.abs(a) + Math.abs(b) > r; if (o(dx + 1, dy)) { P.moveTo(x + T, y); P.lineTo(x + T, y + V); } if (o(dx - 1, dy)) { P.moveTo(x, y); P.lineTo(x, y + V); } if (o(dx, dy + 1)) { P.moveTo(x, y + V); P.lineTo(x + T, y + V); } if (o(dx, dy - 1)) { P.moveTo(x, y); P.lineTo(x + T, y); } }
    mg.save(); mg.lineCap = 'round'; mg.strokeStyle = 'rgba(255,190,70,.28)'; mg.lineWidth = 5; mg.stroke(P); mg.strokeStyle = c.side === 'E' ? '#ff9a7a' : '#ffdf8e'; mg.lineWidth = 1.5; mg.setLineDash([5, 3.4]); mg.lineDashOffset = -now * 9; mg.stroke(P); mg.restore();
  }
  function mark(u, c) { const o = 1.2 + Math.sin(now * 5) * 1.1, x = u.x * T - cam.x - o, y = u.y * V - cam.y - o, w = T + o * 2, h = V + o * 2, q = 8; mg.save(); mg.strokeStyle = c; mg.lineWidth = 2.2; mg.lineCap = 'round'; mg.shadowColor = c; mg.shadowBlur = 6; mg.beginPath(); for (const [a, b, p, s] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { mg.moveTo(a + q * p, b); mg.lineTo(a, b); mg.lineTo(a, b + q * s); } mg.stroke(); mg.restore(); }
  const sea = u => (S.map[Math.round(u.vy ?? u.y)] || '')[Math.round(u.vx ?? u.x)] === 'w';
  function unit(u) {
    const x = cx(u.vx ?? u.x), y = fy(u.vy ?? u.y); if (x < -70 || y < -70 || x > VW + 70 || y > VH + 80) return;
    const mv = u.vx != null, on = sea(u), k = zoom * A.dpr(), c = A.unit({ cls: u.cls, team: u.nat, lead: u.isCmd ? u.who : null, pose: mv && !on ? 'run' : 'idle', f: now * 3.4 % 1, body: u.isCmd ? 32 : 28.5, scale: k, dim: u.done && u.side === S.side && !mv });
    const L = u.left ?? (u.side === 'E'), bob = on ? Math.sin(now * 1.8 + u.x * 2 + u.y) * .9 : mv ? -Math.abs(Math.sin(now * 11)) * 1.8 : 0, by = on ? 1 : 0;
    if (!on) { const t = A.TEAM[u.nat], q = u.isCmd ? 14.4 : 11.6; mg.save(); mg.fillStyle = 'rgba(12,8,10,.42)'; mg.beginPath(); mg.ellipse(x + 1.8, y + 1, q + .6, 4.6, 0, 0, 7); mg.fill(); mg.globalAlpha = .62; mg.fillStyle = t.m; mg.beginPath(); mg.ellipse(x, y, q, 4.4, 0, 0, 7); mg.fill(); mg.globalAlpha = 1; mg.strokeStyle = t.l; mg.lineWidth = u.isCmd ? 1.5 : .7; mg.stroke(); mg.restore(); }
    if (u.bufA || u.bufD) { mg.save(); mg.globalCompositeOperation = 'lighter'; mg.globalAlpha = .4 + Math.sin(now * 6) * .12; mg.drawImage(A.glow(u.bufA ? 'rgba(255,96,40,1)' : 'rgba(90,220,190,1)'), x - 20, y - 26, 40, 34); mg.restore(); }
    if (!c) return; const w = c.width / k, h = c.height / k, br = 1 + (mv ? 0 : Math.sin(now * 2 + u.x * 1.7 + u.y) * .011);
    mg.save(); mg.translate(x, y + bob - by); mg.scale(L ? -1 : 1, br); mg.drawImage(c, -c.ax / k, -c.ay / k, w, h); mg.restore();
    if (on) { const b = A.boat(u.nat, u.isCmd ? 1 : 0); if (b.ok) { const bw = u.isCmd ? 54 : 48, bh = bw * b.height / b.width; mg.save(); mg.translate(x, y + bob); mg.scale(L ? -1 : 1, 1); if (u.isCmd) { mg.beginPath(); mg.rect(-40, -bh * .40, 80, 40); mg.clip(); } mg.drawImage(b, -bw / 2, 5 - bh * .82, bw, bh); mg.restore(); mg.save(); mg.globalAlpha = .4; mg.strokeStyle = '#d8f2ec'; mg.lineWidth = .8; mg.beginPath(); mg.ellipse(x, y + 5, 20 + Math.sin(now * 2 + u.x), 2.6, 0, .2, 2.9); mg.stroke(); mg.restore(); } }
  }
  function plate(u) { // 병력 표시와 상태
    const x = cx(u.vx ?? u.x), y = fy(u.vy ?? u.y); if (x < -40 || y < -40 || x > VW + 40 || y > VH + 40) return; const w = 21, t = A.TEAM[u.nat], X = x - w / 2, Y = y + 3.2;
    if (u.hp < 10) { mg.fillStyle = 'rgba(14,9,11,.82)'; mg.fillRect(X - 1, Y - 1, w + 2, 4.4); mg.fillStyle = u.hp > 6 ? t.l : u.hp > 3 ? '#ffc94d' : '#ff5a3a'; mg.fillRect(X, Y, w * u.hp / 10, 2.4); mg.fillStyle = 'rgba(255,255,255,.35)'; mg.fillRect(X, Y, w * u.hp / 10, .8); text(mg, u.hp, x + 14.5, y - 1.5, 10, u.hp > 6 ? '#fff' : u.hp > 3 ? '#ffd76a' : '#ff8a6a'); }
    if (!u.isCmd && C.stats(S, u).lit) { mg.fillStyle = '#ffd36e'; mg.strokeStyle = 'rgba(20,10,8,.9)'; mg.lineWidth = .8; mg.beginPath(); mg.arc(X - 1.4, Y + 1.2, 2.1, 0, 7); mg.fill(); mg.stroke(); }
    if (u.deb && u.hp > 0) { const c = u.deb.mute ? '#c792ea' : u.deb.slow ? '#8fd3f2' : '#ffae66', b = Math.sin(now * 5) * 1.2; text(mg, u.deb.mute ? '혼' : u.deb.slow ? '묶' : '겁', x + 12, y - 29 + b, 8.5, c); }
  }

  // ── 지도 위 연출 ─────────────────────────────
  const go_ = (t0, n, d) => fx.push({ t: -t0, n, d }), wx = x => x * T + T / 2 - cam.x, wy = y => y * V + V * .75 - cam.y;
  const pop = (x, y, s, c) => go_(0, 1, t => { mg.globalAlpha = Math.min(1, (1 - t) * 3); text(mg, s, wx(x), wy(y) - 26 - Math.min(1, t * 5) * 9 - t * 6, 17, c); mg.globalAlpha = 1; });
  function ringFx(c, col = '#ffd36e') { const r = C.radius(c); for (let i = 0; i < 3; i++) go_(i * .2, .9, t => { mg.save(); mg.globalAlpha = (1 - t / .9) * .85; mg.strokeStyle = col; mg.lineWidth = 3.4 * (1 - t); mg.shadowColor = col; mg.shadowBlur = 8; mg.beginPath(); mg.ellipse(wx(c.x), wy(c.y) - 4, t * (r + 1) * T, t * (r + 1) * V, 0, 0, 7); mg.stroke(); mg.restore(); }); }
  function poof(u) { go_(0, .75, t => A.anim(mg, 'dust', t / .75, wx(u.x), wy(u.y) + 4, 44, 48, .95)); for (let i = 0; i < 0; i++) { const a = i / 10 * TAU, s = .6 + Math.random() * .7; go_(0, .7, t => { mg.save(); mg.globalAlpha = (1 - t / .7) * .5; const r = 6 + t * 16; mg.drawImage(A.glow('rgba(222,206,178,1)'), wx(u.x) + Math.cos(a) * t * 26 * s - r, wy(u.y) - 6 + Math.sin(a) * t * 14 * s - t * 8 - r, r * 2, r * 2); mg.restore(); }); } }

  // ── 정보 패널 ─────────────────────────────
  const sg = v => v ? `<em>${v > 0 ? '+' : ''}${v}</em>` : '';
  function info(u, acts = []) {
    const el = $('info'); if (!u) { el.innerHTML = `<p class="hint">${busy ? (S && S.side === 'E' ? '적의 움직임을 지켜보는 중' : '') : '내 부대를 누르고 갈 곳을 고르면 바로 옆에 명령이 뜹니다. 금색 점선 안쪽이 북소리가 닿는 범위이고, 그 안의 병사에게는 노란 점이 켜집니다. 오른쪽 클릭은 취소입니다.'}</p>`; return; }
    const s = C.stats(S, u), i = C.info(u), t = C.ter(S, u.x, u.y), c = C.cmdOf(S, u);
    el.innerHTML = `${face(u.who)}<div class="tx"><h3>${uname(u)}<small>${u.isCmd ? D.CLASS[u.cls].n + ' · 레벨 ' + u.lvl : cname(u) + '의 부대'}</small></h3><div class="st"><span>병력 <b>${u.hp}/10</b></span><span>공격 <b>${s.at}${sg(s.A)}</b></span><span>방어 <b>${s.df}${sg(s.D)}</b></span><span>이동 <b>${i.mv}</b></span><span>${t.n} <b>방어 ${t.def}%</b></span>${u.isCmd && u.side === 'P' ? `<span>경험 <b>${u.xp}/${C.need(u)}</b></span><span>책략치 <b>${u.mp}/${C.maxMp(u)}</b></span>` : ''}${!u.isCmd && c.hp > 0 && !s.lit ? `<span class="wa">${u.deb && u.deb.mute ? '마음이 흔들림' : '북소리가 닿지 않음'}</span>` : ''}${u.deb && u.deb.slow ? `<span class="wa">이동 −${u.deb.slow}</span>` : ''}${u.deb && u.deb.A ? `<span class="wa">공격 ${u.deb.A}</span>` : ''}${u.gear && u.gear.l.length ? `<span class="gr">아이템 <b>${u.gear.l.map(k => D.ITEM[k].n).join(', ')}</b></span>` : ''}${u.isCmd && C.skillsOf(u).length ? `<span>책략 <b>${C.skillsOf(u).map(k => D.SKILL[k].n).join(' · ')}</b></span>` : ''}</div></div>`;
  }
  function hud() { $('ttl').firstChild.textContent = `${S.stage.no}화 ${S.stage.title}`; $('sub').textContent = `${S.stage.year} ${S.stage.place} · ${S.turn}턴 · ${{ P: '아군', A: '우군', E: '적군' }[S.side]} 차례`; for (const i of ['bEnd', 'bNext', 'bGoal']) $(i).disabled = busy; $('gl').innerHTML = `<b>목표</b> ${S.goal}${S.win.turns ? ` (${S.turn}/${S.win.turns}턴)` : S.loseIf.turn ? ` (${S.turn}/${S.loseIf.turn}턴)` : ''}`; }
  async function note(h, p, ms = 900, k = '') { const n = $('note'); n.className = k; n.innerHTML = `<h2>${h}</h2>${p ? `<p>${p}</p>` : ''}`; n.hidden = false; await wait(ms); n.hidden = true; }

  // ── 대화 ─────────────────────────────
  async function say(lines) { // 대화 사이에 일기토, 그림, 선택지가 낄 수 있다
    let cur = [], skip = false; const flush = async () => { if (cur.length && !skip) skip = await talkBox(cur); cur = []; };
    for (const l of lines) { if (Array.isArray(l)) { cur.push(l); continue; } await flush(); if (l.duel) { if (!skip) await duel(l.duel); } if ('art' in l) await pic(l.art); if (l.ask) { skip = false; await choose(l); } }
    await flush(); await pic('');
  }
  async function pic(n) { const el = $('pic'); if (scene !== 'end') { veil = SAD.includes(n) ? 'sad' : ''; BGM.play(veil || scene); } if (!n) { if (!el.hidden) { el.classList.remove('on'); await wait(calm ? 0 : 350); el.hidden = true; } return; } await A.need(['art/' + n]); el.style.backgroundImage = `url(assets/art/${n}.webp)`; el.hidden = false; void el.offsetWidth; el.classList.add('on'); await wait(calm ? 0 : 900); }
  function talkBox(lines) {
    return new Promise(done => {
      const el = $('say'); let i = 0, full = null, timer = 0; el.hidden = false;
      const end = sk => { clearInterval(timer); el.hidden = true; el.onclick = null; removeEventListener('keydown', key); done(sk); };
      const show = () => {
        if (full) return full(); if (i >= lines.length) return end(false);
        const [w, t] = lines[i++], no = w === 'none', W = D.WHO[w] || {}, L = no || W.nat === 'wu'; el.className = no ? 'nar' : L ? 'lf' : 'rt';
        el.innerHTML = `${no ? '' : face(w, 'big')}<div class="bx"><button class="k">건너뛰기</button>${no ? '' : `<h3 class="n-${W.nat}">${W.n}</h3>`}<p></p><i class="nx"></i></div>`; const p = el.querySelector('p'); sfx.pick();
        const set = n => p.innerHTML = t.slice(0, n) + (n < t.length ? `<span class="gh">${t.slice(n)}</span>` : ''); let n = calm ? t.length : 0; full = () => { clearInterval(timer); set(t.length); full = null; el.classList.add('rd'); }; if (calm) full(); else { set(0); timer = setInterval(() => { n += 2; if (n >= t.length) full && full(); else set(n); }, 24); }
        el.querySelector('.k').onclick = e => { e.stopPropagation(); full = null; end(true); };
      };
      const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } if (e.key === 'Escape') end(true); };
      el.onclick = show; addEventListener('keydown', key); show();
    });
  }
  function choose(q) { return new Promise(done => { const el = $('say'); el.hidden = false; el.onclick = null; el.className = 'nar ask'; el.innerHTML = `<div class="bx"><h3>${q.ask}</h3><div class="op">${q.opts.map(([t], i) => `<button data-o="${i}">${t}</button>`).join('')}</div></div>`; for (const b of el.querySelectorAll('[data-o]')) b.onclick = e => { e.stopPropagation(); const f = q.opts[b.dataset.o][1], F = S ? S.flags : G.flags; q.opts.forEach(o => { if (o[1]) delete F[o[1]]; }); if (f) F[f] = true; sfx.drum(1); el.hidden = true; done(); }; el.querySelector('button').focus(); }); }

  // ── 전투 장면 ─────────────────────────────
  const FCW = 520, FCH = 236;
  function cutin(a, d, res) {
    return new Promise(done => {
      const L = a.side !== 'E' ? a : d, Rr = L === a ? d : a, f = res.f, aL = L === a, el = $('fight'), fc = $('fc'), g = fc.getContext('2d'), sp = anim === 2 || calm ? 2.5 : 1.08;
      const st = { L: { u: L, hp: aL ? res.a0 : res.d0, kill: aL ? res.killA : res.killD, s: aL ? f.a : f.d }, R: { u: Rr, hp: aL ? res.d0 : res.a0, kill: aL ? res.killD : res.killA, s: aL ? f.d : f.a } };
      const tl = S.map[L.y][L.x], tr = S.map[Rr.y][Rr.x], rng = f.range > 1, seaOf = o => S.map[o.u.y][o.u.x] === 'w';
      const col = (o, r) => `<div class="${r}"><h3 class="n-${o.u.nat}">${uname(o.u)}${o.u.isCmd ? '' : ' 부대'}</h3><div>공격 ${o.s.at}${sg(o.s.A)}　방어 ${o.s.df}${sg(o.s.D)}</div><div>지형 ${o.s.ter}%${o.s.adv ? '　<em>상성 유리</em>' : ''}</div></div>`;
      $('fp').innerHTML = `${face(L.who)}${col(st.L, 'l')}<div class="n"><span id="nL">${st.L.hp}</span><i></i><span id="nR">${st.R.hp}</span></div>${col(st.R, 'r')}${face(Rr.who)}`; el.hidden = false;
      const bw = el.clientWidth || 800, z = Math.min(2, A.dpr() * bw / FCW); fc.width = Math.round(FCW * z); fc.height = Math.round(FCH * z);
      const mk = (o, dir) => { // 병력 1 = 병사 한 명, 장수는 혼자 선다
        const cmd = o.u.isCmd, n = cmd ? 1 : o.hp, m = [], big = ['cav', 'hcav'].includes(o.u.cls);
        for (let i = 0; i < n; i++) { const row = i % 3, cl = Math.floor(i / 3), x = cmd ? 150 : 186 - cl * (big ? 46 : 38) - row * 15 - (i * 7 % 6), y = cmd ? 196 : 146 + row * 32 + (i * 5 % 6); m.push({ hx: dir > 0 ? x : FCW - x, hy: y, dir, cmd, b: cmd ? 92 : 52 + (y - 146) * .16, r: Math.random(), dead: null }); }
        o.m = m; o.dir = dir; const v = [...m].sort(() => Math.random() - .5); o.ev = []; for (let i = 0; i < o.kill; i++) o.ev.push({ m: cmd ? m[0] : v[i], k: (i + .5) / o.kill, last: cmd && i === o.kill - 1 && o.hp - o.kill <= 0 });
      };
      mk(st.L, 1); mk(st.R, -1);
      const aS = aL ? st.L : st.R, dS = aL ? st.R : st.L, bowD = rng && f.canCounter, E = rng ? { a: .5, b: 1.15, c: 1.6, d: bowD ? 2.75 : 1.8, z: bowD ? 3.4 : 2.5 } : { a: .5, b: .95, c: 2.05, d: 2.5, z: 3.1 }; if (res.spell) E.z = 2.9;
      const parts = [], slash = []; let t = 0, last = performance.now(), shk = 0, over = false, clash = 0, fired = 0;
      const hitAt = o => rng ? (o === dS ? [E.b, E.c + (res.spell ? .4 : 0)] : [E.b + 1.1, E.c + 1.1]) : [E.b + .05, E.c - .15];
      const fin = () => { if (over) return; over = true; el.hidden = true; el.onclick = null; removeEventListener('keydown', kd); done(); }, kd = e => { if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); fin(); } }; el.onclick = fin; addEventListener('keydown', kd);
      const pos = (o, m) => {
        const off = Math.max(0, 1 - t / .42) ** 2 * -230 * o.dir; if (rng) return { x: m.hx + off, y: m.hy, p: (o === aS || bowD) && t > .32 && t < E.d ? 'atk' : 'idle', k: 0 };
        const mid = FCW / 2 - o.dir * (m.cmd ? 44 : 20 + m.r * 46), k = t < E.a ? 0 : t < E.b ? ((t - E.a) / (E.b - E.a)) ** 1.7 : t < E.c ? 1 : t < E.d ? 1 - (t - E.c) / (E.d - E.c) : 0;
        return { x: m.hx + off + (mid - m.hx) * k + (k === 1 ? Math.sin(t * 17 + m.r * 9) * 8 : 0), y: m.hy - (t > E.c && t < E.d ? Math.sin((t - E.c) / (E.d - E.c) * Math.PI) * 14 : k > 0 && k < 1 ? Math.abs(Math.sin(t * 15 + m.r * 6)) * 5 : 0), p: t < .42 || (t > E.a && t < E.b) ? 'run' : k === 1 ? (Math.sin(t * 13 + m.r * 20) > -.2 ? 'atk' : 'idle') : 'idle', k };
      };
      const frame = ts => {
        if (over) return; const dt = Math.max(0, Math.min(.05, (ts - last) / 1000)) * sp; last = ts; t += dt; shk = Math.max(0, shk - dt * 16);
        const zoomIn = rng ? 1 + Math.min(1, t / E.z) * .03 : 1 + (t > E.a ? Math.min(1, (t - E.a) * 2) * .07 : 0) - (t > E.c ? Math.min(1, (t - E.c) * 2) * .05 : 0);
        g.setTransform(z, 0, 0, z, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.translate(FCW / 2 + (Math.random() - .5) * shk, FCH * .7 + (Math.random() - .5) * shk); g.scale(zoomIn, zoomIn); g.translate(-FCW / 2, -FCH * .7);
        const bk = A.backdrop(S.stage, tl, tr, fc.width, fc.height); if (bk) g.drawImage(bk, 0, 0, FCW, FCH); else { g.fillStyle = '#2a201c'; g.fillRect(-20, -20, FCW + 40, FCH + 40); }
        const all = [];
        for (const o of [st.L, st.R]) {
          const [h0, h1] = hitAt(o);
          for (const e of o.ev) if (!e.done && t > h0 + (h1 - h0) * e.k) {
            e.done = true; o.hp--; const nn = $(o === st.L ? 'nL' : 'nR'); nn.textContent = Math.max(0, o.hp); nn.className = 'bump'; void nn.offsetWidth; nn.className = 'bump on'; sfx.hit(); shk = m0(e) ? 9 : 5; if (!e.m.cmd || e.last) { e.m.dead = t; if (e.last) sfx.fall(); } e.m.fl = t;
            const p = pos(o, e.m), x = p.x, y = e.m.hy - e.m.b * .55; slash.push({ x, y, t, a: (Math.random() - .5) * .9, f: o.dir > 0, s: e.m.b * .75 }); for (let i = 0; i < 12; i++) parts.push({ x, y, vx: (Math.random() - .5) * 260, vy: -Math.random() * 190, t: .4 + Math.random() * .2, l: .5, k: 's' });
          }
          for (const m of o.m) all.push([m.hy, o, m]);
        }
        if (!rng && t > E.a && t < E.b) for (const [, o, m] of all) if (Math.random() < .28) { const p = pos(o, m); parts.push({ x: p.x - o.dir * 14, y: m.hy, vx: -o.dir * 30, vy: -14 - Math.random() * 20, t: .55, l: .55, k: 'd', r: 7 + Math.random() * 8 }); }
        if (!rng && t > E.b && t < E.c && t - clash > .11) { clash = t; if (Math.random() < .6) { sfx.step(); tone(1500 + Math.random() * 1300, .06, 'triangle', .012, 700); } const x = FCW / 2 + (Math.random() - .5) * 100, y = 100 + Math.random() * 84; for (let i = 0; i < 6; i++) parts.push({ x, y, vx: (Math.random() - .5) * 220, vy: -Math.random() * 130, t: .25, l: .3, k: 's' }); parts.push({ x, y: y + 30, vx: 0, vy: -12, t: .6, l: .6, k: 'd', r: 16 }); }
        all.sort((p, q) => p[0] - q[0]);
        for (const [, o, m] of all) {
          const p = pos(o, m); let { x, y, p: ps } = p, al = 1, rot = 0; if (m.dead != null) { const q = t - m.dead; if (q > .95) continue; m.dx ??= x; x = m.dx - o.dir * q * 120; y -= Math.max(0, 210 * q - 330 * q * q); rot = -o.dir * Math.min(1.35, q * 2.6); ps = 'hurt'; al = q > .55 ? 1 - (q - .55) / .4 : 1; }
          const on = seaOf(o), lie = m.dead == null; if (on && lie) y -= 6 + Math.sin(t * 3 + m.r * 6) * 2;
          const c = A.unit({ cls: o.u.cls, team: o.u.nat, lead: m.cmd ? o.u.who : null, pose: on && ps === 'run' ? 'idle' : ps, f: (t * 3.6 + m.r) % 1, body: Math.round(m.b), scale: z }); if (!c) continue;
          if (m.fl != null && t - m.fl < .16 && m.cmd) x -= o.dir * 9 * (1 - (t - m.fl) / .16);
          g.save(); g.globalAlpha = al * .42; g.fillStyle = '#0c0808'; g.beginPath(); g.ellipse(x, m.hy + 1, m.b * .42, m.b * .1, 0, 0, 7); g.fill(); g.globalAlpha = al; g.translate(x, y); g.rotate(rot); g.scale(o.dir, 1); g.drawImage(c, -c.ax / z, -c.ay / z, c.width / z, c.height / z);
          if (m.fl != null && t - m.fl < .09) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55; g.drawImage(c, -c.ax / z, -c.ay / z, c.width / z, c.height / z); } g.restore();
          if (on && lie) { const b = A.boat(o.u.nat, m.cmd ? 1 : 0), w = m.b * 1.55; if (b.ok) { const h = w * b.height / b.width; g.save(); g.translate(x, y); g.scale(o.dir, 1); if (m.cmd) { g.beginPath(); g.rect(-w, -h * .28, w * 2, h * 2); g.clip(); } g.drawImage(b, -w / 2, m.b * .1 - h * .72, w, h); g.restore(); } }
        }
        if (res.spell) { const x0 = aL ? 150 : FCW - 150, tx = aL ? FCW - 140 : 140; if (t > .95 && !fired) { fired = 1; sfx.fire(); shk = 10; } if (t > .4 && t < 1.05) { const q = (t - .4) / .65; for (let i = 0; i < 4; i++) A.fire(g, x0 + (tx - x0) * Math.max(0, q - i * .05), 130 - Math.sin(Math.max(0, q - i * .05) * Math.PI) * 60, 13 - i * 2, 26, t * 2, i, .9); } if (t > .98 && t < 2.7) { const p = Math.min(1, (t - .98) * 4) * Math.min(1, (2.7 - t) * 2.2); [[-90, 156, 74], [62, 152, 80], [-34, 172, 104], [98, 180, 92], [-76, 194, 104], [16, 200, 122], [72, 208, 100]].forEach(([dx, y, h], i) => A.fire(g, tx + dx, y, 26, h * p, t * 1.2, i * 1.9, p)); } }
        else if (rng) for (const [o, t0, n] of [[aS, .66, aS.u.isCmd ? 6 : Math.max(4, aS.u.hp + 2)], ...(bowD ? [[dS, 1.8, Math.max(4, dS.u.hp + 2)]] : [])]) for (let i = 0; i < n; i++) {
          const q = (t - t0 - i * .03) / .52; if (q < 0 || q > 1.25) continue; if (!i && !o.sh) { o.sh = 1; sfx.shot(); } const Q = Math.min(1, q), x0 = o.dir > 0 ? 170 - i * 8 : FCW - 170 + i * 8, x1 = o.dir > 0 ? 330 + i * 13 % 140 : FCW - 330 - i * 13 % 140, y0 = 108 + i % 3 * 28, y1 = 126 + (i * 29) % 70, x = x0 + (x1 - x0) * Q, y = y0 + (y1 - y0) * Q - Math.sin(Q * Math.PI) * 74, an = Math.atan2((y1 - y0) - Math.cos(Q * Math.PI) * Math.PI * 74, x1 - x0);
          g.save(); g.globalAlpha = q > 1 ? 1 - (q - 1) * 4 : 1; g.translate(x, y); g.rotate(an); g.strokeStyle = 'rgba(20,12,8,.9)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-15, 0); g.lineTo(9, 0); g.stroke(); g.strokeStyle = '#e7d3a6'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = '#dfe6ee'; g.beginPath(); g.moveTo(14, 0); g.lineTo(7, -2.4); g.lineTo(7, 2.4); g.fill(); g.fillStyle = '#b8322b'; g.fillRect(-16, -2.2, 5, 4.4); g.restore(); }
        for (const s of slash) { const q = (t - s.t) / .42; if (q < 1) A.anim(g, 'hit', .12 + q * .88, s.x, s.y, s.s * 2.1, s.s * 2.8, 1, { mid: 1, add: 1, rot: s.a, flip: s.f }); }
        for (let i = parts.length; i--;) { const p = parts[i]; p.t -= dt; if (p.t <= 0) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 's') { p.vy += 460 * dt; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, p.t * 4); g.strokeStyle = '#ffcf7a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .025, p.y - p.vy * .025); g.stroke(); g.restore(); } else { A.anim(g, 'dust', 1 - p.t / p.l, p.x, p.y + 4, p.r * 3.6, p.r * 4.2, .55); } }
        if (t > E.z) return fin(); requestAnimationFrame(frame);
      }; const m0 = e => e.m.cmd; A.need(['bg/' + A.backOf(S.stage, tl).slice(3), 'bg/' + A.backOf(S.stage, tr).slice(3), A.sprite(L.cls, L.nat, L.isCmd ? L.who : null), A.sprite(Rr.cls, Rr.nat, Rr.isCmd ? Rr.who : null)]).then(() => { last = performance.now(); requestAnimationFrame(frame); });
    });
  }

  // ── 행동 실행 ─────────────────────────────
  async function walk(u, path) {
    if (path.length < 2) return; const ms = anim === 0 ? 45 : anim === 2 || S.side !== 'P' ? 85 : 115; let t0 = performance.now(), n = path.length - 1, seen = -1;
    await new Promise(done => { const f = t => { const q = Math.max(0, Math.min(n, (t - t0) / ms)), i = Math.min(n - 1, Math.floor(q)), k = q - i, [a, b] = path[i], [x, y] = path[i + 1]; if (i !== seen) { seen = i; if (x !== a) u.left = x < a; sfx.step(); } u.vx = a + (x - a) * k; u.vy = b + (y - b) * k; q >= n ? done() : requestAnimationFrame(f); }; requestAnimationFrame(f); });
    [u.x, u.y] = path[path.length - 1]; delete u.vx; delete u.vy;
  }
  async function battle(a, d) {
    const res = C.fight(S, a, d); a.left = d.x < a.x || (d.x === a.x && a.left); d.left = a.x < d.x || (a.x === d.x && d.left);
    const see = anim && (a.side !== 'A' && d.side !== 'A' || anim === 1), hide = res.gone.map(i => C.byId(S, i));
    if (see) await cutin(a, d, res); else { sfx.hit(); shake = 3; await wait(140); }
    if (res.killD) pop(d.x, d.y, '−' + res.killD, '#ffb07a'); if (res.killA) pop(a.x, a.y, '−' + res.killA, '#ff8a6a'); hide.forEach(poof); if (hide.some(u => u.isCmd)) sfx.fall();
    await wait(see ? 260 : 380); await levels(res);
  }
  function rockAt(x, y, r, s) { mg.save(); mg.translate(x, y); mg.rotate(s); mg.fillStyle = '#5b4a3c'; mg.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, q = r * (.8 + (i * 37 % 10) / 28); mg[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } mg.fill(); mg.fillStyle = 'rgba(214,184,146,.6)'; mg.beginPath(); mg.ellipse(-r * .25, -r * .35, r * .5, r * .3, -.4, 0, 7); mg.fill(); mg.restore(); }
  function arrowRain(tiles, n, spread = 20) { for (const [a, b] of tiles) for (let k = 0; k < n; k++) go_(k * .035 + Math.random() * .05, .5, t => { const q = t / .5, X = wx(a) + (k * 37 % 100 / 100 - .5) * spread * 1.6 + (1 - Math.min(1, q * 1.3)) * 70, Y = wy(b) + (k * 23 % 100 / 100 - .5) * spread - (1 - Math.min(1, q * 1.3)) * 150; mg.save(); mg.globalAlpha = q > .8 ? (1 - q) * 5 : 1; mg.strokeStyle = 'rgba(20,12,8,.85)'; mg.lineWidth = 2.2; mg.beginPath(); mg.moveTo(X, Y); mg.lineTo(X + 5, Y - 12); mg.stroke(); mg.strokeStyle = '#f0dcae'; mg.lineWidth = 1; mg.stroke(); mg.restore(); }); }
  const blaze = (a, b, d, n = 1.2, h = 34) => go_(d, n, t => { if (t < .03) shake = Math.max(shake, 5); const p = Math.min(1, t * 6) * Math.min(1, (n - t) * 3); A.fire(mg, wx(a), wy(b) + 2, 11, h * p, now * 1.1, a * 3 + b, p); });
  async function spellFx(s, c, x, y, us) {
    const tiles = us.map(u => [u.x, u.y]), zone = []; if (s.to === 'zone') for (let dy = -s.rad; dy <= s.rad; dy++) for (let dx = -s.rad; dx <= s.rad; dx++) if (Math.abs(dx) + Math.abs(dy) <= s.rad && S.map[y + dy] && S.map[y + dy][x + dx]) zone.push([x + dx, y + dy]);
    if (s.fx === 'fire') { sfx.fire(); for (const [a, b] of tiles) blaze(a, b, 0, 1.3, 40); await wait(1000); }
    if (s.fx === 'meteor') { const g = zone.length > 6 ? .06 : .12; zone.sort((p, q) => Math.abs(p[0] - x) + Math.abs(p[1] - y) - Math.abs(q[0] - x) - Math.abs(q[1] - y)).forEach(([a, b], k) => { const d = k * g; go_(d, .4, t => { const q = 1 - t / .4; A.fire(mg, wx(a) + q * 90, wy(b) - q * 170, 8, 18, now * 2, k, .95); }); blaze(a, b, d + .38, 1.4, 42); setTimeout(() => sfx.fire(), (d + .36) * 1000); }); await wait(1500 + zone.length * g * 1000); }
    if (s.fx === 'arrow') { sfx.shot(); setTimeout(() => sfx.shot(), 160); arrowRain(s.to === 'zone' ? zone : tiles, s.to === 'zone' ? 9 : 6); await wait(850); sfx.hit(); }
    if (s.fx === 'water') { sfx.water(); go_(0, 1.5, t => { mg.fillStyle = `rgba(24,80,120,${.26 * Math.min(1, t * 4) * Math.min(1, (1.5 - t) * 3)})`; mg.fillRect(0, 0, VW, VH); }); for (const [a, b] of zone) for (let m = 0; m < 2; m++) go_(.08 + (a - x + 2) * .13 + m * .16, .95, t => A.anim(mg, 'wave', t / .95, wx(a) - 5 + m * 10, wy(b) + 6, 42, 50, .95, { flip: m })); await wait(1500); }
    if (s.fx === 'quake') { sfx.quake(); shake = 14; ringFx(c, '#d9a970'); for (const [a, b] of tiles) for (let m = 0; m < 5; m++) go_(.08 + m * .06, .7, t => { const q = t / .7; rockAt(wx(a) + (m - 2) * 6, wy(b) - (1 - q) * (1 - q) * 90, 5 + m % 3, m + t * 5); if (q > .7) { mg.save(); mg.globalAlpha = (1 - q) * 1.6; mg.drawImage(A.glow('rgba(200,176,140,1)'), wx(a) - 16, wy(b) - 14, 32, 20); mg.restore(); } }); await wait(550); shake = 9; await wait(500); }
    if (s.fx === 'hush') { sfx.hush(); for (const [a, b] of (s.to === 'zone' ? zone : tiles)) for (let m = 0; m < 3; m++) go_(m * .16, .9, t => { const q = t / .9, r = 20 * (1 - q * .6); mg.save(); mg.globalAlpha = Math.sin(q * Math.PI) * .8; mg.strokeStyle = m % 2 ? '#e2c2ff' : '#9a63cf'; mg.lineWidth = 1.6; mg.shadowColor = '#b57cf0'; mg.shadowBlur = 8; mg.beginPath(); mg.ellipse(wx(a), wy(b) - 10 + m * 3, r, r * .5, t * 4, t * 7, t * 7 + 4.4); mg.stroke(); mg.restore(); }); await wait(1150); }
    if (s.fx === 'roar') { sfx.roar(); shake = 7; const d = tiles[0] || [c.x, c.y], an = Math.atan2((d[1] - c.y) * V, (d[0] - c.x) * T); for (let m = 0; m < 5; m++) go_(m * .08, .5, t => { mg.save(); mg.globalAlpha = 1 - t * 2; mg.strokeStyle = m % 2 ? '#fff0c2' : '#ff9d5a'; mg.lineWidth = 3; mg.beginPath(); mg.arc(wx(c.x), wy(c.y) - 12, 12 + t * 130, an - .5, an + .5); mg.stroke(); mg.restore(); }); await wait(750); }
    if (s.fx === 'heal' || s.fx === 'echo') { const e = s.fx === 'echo'; e ? sfx.echo() : sfx.drum(); if (s.to === 'self' || e) ringFx(c, e ? '#ffd36e' : '#9be8b8'); for (const [a, b] of tiles) { go_(.1, 1, t => { mg.save(); mg.globalCompositeOperation = 'lighter'; mg.globalAlpha = Math.sin(t * Math.PI) * .7; mg.drawImage(A.glow(e ? 'rgba(255,200,90,1)' : 'rgba(110,240,170,1)'), wx(a) - 22, wy(b) - 40, 44, 50); mg.restore(); }); for (let m = 0; m < 9; m++) go_(.1 + m * .06, .8, t => { mg.save(); mg.globalAlpha = 1 - t / .8; mg.fillStyle = e ? '#ffe9a8' : '#d6ffe4'; mg.beginPath(); mg.arc(wx(a) - 12 + m * 7 % 25 + Math.sin(t * 6 + m) * 2, wy(b) - t * 40, 1.3, 0, 7); mg.fill(); mg.restore(); }); } await wait(1100); }
    if (s.fx === 'ward' || s.fx === 'charge') { const w = s.fx === 'ward'; sfx.drum(); ringFx(c, w ? '#8fe6cf' : '#ff9d5a'); for (const [a, b] of tiles) go_(.25, .95, t => { mg.save(); mg.globalCompositeOperation = 'lighter'; mg.globalAlpha = Math.sin(t / .95 * Math.PI); if (w) { mg.strokeStyle = '#a9f5e0'; mg.lineWidth = 1.8; mg.shadowColor = '#5fdcc0'; mg.shadowBlur = 10; mg.beginPath(); mg.ellipse(wx(a), wy(b) - 12, 15, 19, 0, 0, 7); mg.stroke(); } else { mg.restore(); mg.save(); A.fire(mg, wx(a), wy(b) + 1, 9, 22, now * 1.6, a, Math.sin(t / .95 * Math.PI) * .8); } mg.restore(); }); await wait(1150); }
  }
  async function doCast(c, id, x = c.x, y = c.y) {
    const s = D.SKILL[id], us = C.affected(S, c, id, x, y), n = $('skl'); aim((x + c.x) * T / 2 + T / 2, (y + c.y) * V / 2 + V / 2); c.left = x < c.x || (x === c.x && c.left);
    n.className = 'n-' + c.nat + (c.side === 'E' ? ' rt' : ''); n.innerHTML = `<div class="im" style="background-image:url(assets/${A.faceSrc(c.who)}.webp)"></div><div><small>${uname(c)}</small><h2>${s.n}</h2></div>`; n.hidden = false; sfx.drum(1, .16); await wait(anim === 1 ? 820 : 380); n.hidden = true;
    let r; if (s.scene && anim && us.length === 1) { r = C.cast(S, c, id, x, y); const h = r.hits[0], u = h.u, f = (st, t) => ({ at: st.at, A: st.A, df: st.df, D: st.D, ter: t, adv: false }); await cutin(c, u, { spell: s, a0: c.hp, d0: h.h0, killA: 0, killD: h.k, f: { range: 2, canCounter: false, a: f(C.stats(S, c), C.ter(S, c.x, c.y).def), d: f(C.stats(S, u), C.ter(S, u.x, u.y).def) } }); }
    else { await spellFx(s, c, x, y, us); r = C.cast(S, c, id, x, y); }
    for (const h of r.hits) if (h.k) pop(h.u.x, h.u.y, (s.pow ? '−' : '+') + h.k, s.pow ? '#ffb07a' : '#9be8b8'); const dead = r.gone.map(i => C.byId(S, i)); dead.forEach(poof); if (dead.length) sfx.fall(); await wait(520); await levels(r);
  }
  async function levels(r) {
    for (const id of r.ups) { const c = C.byId(S, id); if (c.hp <= 0) continue; const l = (r.learn || []).find(q => q[0] === id); sfx.up(); look(c); ringFx(c, '#8fe6cf'); await note(`${uname(c)} 레벨 ${c.lvl}`, l ? `새 책략 「${D.SKILL[l[1]].n}」을 익혔습니다` : '부대의 공격과 방어도 함께 오릅니다', l ? 1500 : 850); }
  }
  async function duel([p, q]) { // 일기토: 병력은 줄지 않는 연출
    const a = C.byId(S, p), b = C.byId(S, q); look(a); $('vs').innerHTML = `${face(a.who)}<b>대</b>${face(b.who)}`; $('vs').hidden = false; sfx.drum(4); await wait(1700); $('vs').hidden = true;
    for (const [x, y] of [[a, b], [b, a]]) { const f = C.forecast(S, x, y); await cutin(x, y, { f: { ...f, range: 1, canCounter: true }, a0: x.hp, d0: y.hp, killA: 0, killD: 0, gone: [], ups: [] }); }
  }
  async function rocks(id) { // 복병: 화살과 바위가 쏟아진다
    const u = C.byId(S, id) || S.units[0]; look(u); await wait(500); sfx.shot(); setTimeout(() => sfx.shot(), 200); arrowRain([[u.x, u.y], [u.x + 1, u.y], [u.x - 1, u.y], [u.x, u.y + 1], [u.x, u.y - 1]], 9);
    await wait(700); sfx.quake(); shake = 14; for (let k = 0; k < 14; k++) go_(k * .05, .6, t => rockAt(wx(u.x) + (k * 41 % 90) - 45, wy(u.y) + (k * 17 % 40) - 20 - (1 - t / .6) ** 2 * 150, 5 + k % 4, k + t * 6)); await wait(1200);
  }
  async function fire(when) {
    for (const d of C.events(S, when)) {
      if (d.unit) { need1(d.unit); { const e = C.live(S).filter(u => C.foes(u.side, d.unit.side)), m = e.reduce((s, u) => s + u.x, 0) / (e.length || 1); for (const u of [d.unit, ...C.troopsOf(S, d.unit)]) u.left = m < u.x; } look(d.unit); sfx.drum(3); ringFx(d.unit, A.TEAM[d.unit.nat].l); await wait(800); }
      if (d.trap) await rocks(d.trap);
      if (d.burn) { const h = d.hits, m = h[0] && h[0][0]; if (m) aim(h.reduce((s, q) => s + q[0].x, 0) / h.length * T, h.reduce((s, q) => s + q[0].y, 0) / h.length * V); sfx.fire(); setTimeout(() => sfx.fire(), 500); shake = 10; const at = new Set(h.map(([u]) => u.x + ',' + u.y)); S.map.forEach((r, y) => [...r].forEach((k, x) => { const near = d.burn.at && d.burn.at.some(([a, b, q]) => Math.abs(a - x) + Math.abs(b - y) <= q); if (at.has(x + ',' + y) || near || (d.burn.on && d.burn.on.includes(k) && (x * 7 + y * 13) % 5 === 0)) blaze(x, y, Math.random() * .7, 2.2, 44); })); await wait(1100); for (const [u, k] of h) if (k) pop(u.x, u.y, '−' + k, '#ffb07a'); h.filter(([u]) => u.hp <= 0).forEach(([u]) => poof(u)); await wait(1500); }
      if (d.hp) for (const id in d.hp) { const u = C.byId(S, id); if (u) { look(u); sfx.hit(); shake = 6; pop(u.x, u.y, (d.hp[id] > 0 ? '+' : '−') + Math.abs(d.hp[id]), '#ff8a6a'); await wait(600); } }
      if (d.turncoat) { const u = C.byId(S, d.turncoat); if (u) { look(u); sfx.drum(3); ringFx(u, '#ffd36e'); await note(`${uname(u)}, 이쪽으로 돌아섰다`, '', 1300); } }
      if (d.leave) { for (const u of d.units) poof(u); look(d.units[0] || S.units[0]); await wait(500); }
      if (d.fall) { const f = { x: d.at[0], y: d.at[1] }; look(f); poof(f); sfx.fall(); await wait(900); hud(); }
      if (d.gold) { sfx.up(); await note(`군자금 +${d.gold}`, '', 900); }
      if (d.goal) { if (['chibi', 'yiling'].includes(S.stage.id)) { S.big = true; tune('enemy'); } hud(); sfx.drum(3); await note('목표가 바뀌었습니다', d.goal.goal, 2000); }
      if (d.say) await say(d.say);
    }
  }
  const need1 = u => A.need([A.sprite(u.cls, u.nat, u.isCmd ? u.who : null), A.faceSrc(u.who), ...C.troopsOf(S, u).map(t => A.sprite(t.cls, t.nat))]);
  async function settle() { for (const v of C.live(S)) if (S.map[v.y][v.x] === 'C' && v.done) S.cap[C.key(v.x, v.y)] = v.nat; await fire('after'); return C.judge(S); }

  async function autoRun(side, filter, md) {
    let a, n = 0; while (!S.over && (a = C.nextAI(S, side, filter, md)) && n++ < 120) {
      const u = a.u; if (a.skill) { look(u); await wait(200); await doCast(u, a.skill.id, a.skill.x, a.skill.y); if (await settle()) return; continue; }
      const mv = a.to[0] !== u.x || a.to[1] !== u.y; if (mv || a.target) { look(u); if (side !== 'P') await wait(anim === 1 ? 170 : 60); }
      if (mv) { const p = C.pathTo(C.reach(S, u), ...a.to); await walk(u, p); } u.done = true; if (a.target) { const d = C.byId(S, a.target); tgt = d; await wait(anim === 1 ? 260 : 90); tgt = null; await battle(u, d); } if (await settle()) return;
    }
  }
  async function phase(side) {
    const healed = C.startPhase(S, side); sel = null; R = null; mode = 'idle'; busy = true; info(null); hud(); tune(side === 'E' || S.big ? 'enemy' : 'ally');
    if (side !== 'A') { sfx.drum(side === 'P' ? 3 : 2, side === 'P' ? .22 : .16); await note(side === 'P' ? `${S.turn}턴` : '적의 차례', side === 'P' ? '아군이 움직입니다' : '적군이 움직입니다', side === 'P' ? 850 : 700); }
    healed.forEach(u => pop(u.x, u.y, 3, '#9be8b8')); await fire('phase');
    if (side === 'P') { busy = false; hud(); info(null); const f = C.live(S).find(u => u.side === 'P' && u.isCmd); if (f) look(f); return; }
    await autoRun(side, null, null);
  }
  async function endTurn() {
    if (busy) return; clear(); busy = true; hud();
    for (const s of ['A', 'E']) { if (s === 'A' && !C.live(S).some(u => u.side === 'A')) continue; await phase(s); if (S.over) return finish(); }
    S.turn++; await phase('P'); if (C.judge(S)) finish();
  }
  async function finish() {
    busy = true; hud(); const win = S.over === 'win'; if (!win) { tune('sad'); sfx.fall(); await note('패배', S.stage.lose, 1600, 'bad'); return lose(); }
    tune('story'); sfx.up(); sfx.drum(4); await note('승리', S.goal, 1800, 'good'); const o = S.stage.outro, pc = (D.PIC[S.stage.id] || [])[1], head = pc ? [{ art: pc }] : [];
    if (Array.isArray(o)) await say([...head, ...o]); else { if (o.first) await say([...head, ...o.first]); await say([...(o.first ? [] : head), ...(S.flags[o.flag] ? o.yes : o.no), ...o.end]); } won();
  }

  // ── 입력 ─────────────────────────────
  function clear() { sel = null; R = null; mode = 'idle'; tgt = null; back = null; aimK = null; aimAt = null; shut(); if (!busy) info(null); }
  const shut = () => { $('cast').hidden = true; $('menu').hidden = true; $('desc').hidden = true; tgt = null; };
  const mine = u => u && u.side === 'P' && !u.done;
  function pick(u) { clear(); sel = u; sfx.pick(); if (mine(u) && u.stay === S.turn) { back = null; return orders(); } // 이번 턴에 이미 옮긴 장수는 자리를 지키고 명령만 고른다
    R = C.reach(S, u); if (mine(u)) mode = 'pick'; info(u); }
  // 부대 바로 옆에 창을 붙인다. 자리가 없으면 반대편으로 넘긴다.
  function beside(el, u) {
    const z = zoom, N = $('view'), x = (u.x * T - cam.x) * z, y = (u.y * V - cam.y) * z, w = el.offsetWidth, h = el.offsetHeight, W = N.clientWidth, H = N.clientHeight, q = T * z;
    let l = x + q + 12, t = y + q / 2 - h / 2; const tg = el.id === 'menu' && S ? C.targets(S, u) : [], left = tg.filter(v => v.x > u.x).length > tg.filter(v => v.x < u.x).length; if ((left && x - w - 12 >= 8) || l + w > W - 8) l = x - w - 12; /* 적이 있는 쪽은 가리지 않는다 */ if (l < 8) { l = el.id === 'cast' ? (W - w) / 2 : Math.max(8, Math.min(W - w - 8, x + q / 2 - w / 2)); t = y + q + 14 + h > H ? y - h - 14 : y + q + 14; }
    el.style.left = Math.round(l) + 'px'; el.style.top = Math.round(Math.max(8, Math.min(H - h - 8, t))) + 'px';
  }
  const tell = t => { const d = $('desc'); d.textContent = t || ''; d.hidden = !t; };
  function menu(items) {
    const m = $('menu'); shut(); m.innerHTML = ''; for (const it of items) { const b = document.createElement('button'); b.innerHTML = `<span>${it.n}</span>${it.c != null ? `<i${it.lack ? ' class="lack"' : ''}>${it.c}</i>` : ''}`; b.disabled = !!it.off; b.className = it.k || ''; b.onclick = () => { sfx.pick(); it.f(); }; if (it.d) { b.onpointerenter = b.onfocus = () => tell(it.d); } m.append(b); }
    m.hidden = false; beside(m, sel); const f = m.querySelector('button.on:not(:disabled)') || m.querySelector('button:not(:disabled)'); if (f && !touch) f.focus({ preventScroll: true });
  }
  function orders() { // 이동을 마친 뒤의 기본 메뉴
    mode = 'moved'; aimK = null; aimAt = null; R = null; const u = sel, tg = C.targets(S, u), l = [{ n: '공격', off: !tg.length, k: tg.length ? 'on' : '', f: () => { if (tg.length === 1) return forecast(tg[0]); mode = 'atk'; shut(); tell('공격할 적을 고르세요'); } }];
    if (u.isCmd) { const k = C.skillsOf(u); const can = k.some(s => u.mp >= D.SKILL[s].c); l.push({ n: '책략', c: k.length && !can ? `${u.mp} 부족` : u.mp, lack: k.length && !can, off: !can, f: skills }); const tr = C.troopsOf(S, u).filter(t => !t.done); l.push({ n: '부대 명령', off: !tr.length, f: () => menu([{ n: '돌격', d: '남은 부대가 알아서 가까운 적을 공격합니다', f: () => troops('near') }, { n: '집결', d: '남은 부대가 지휘관 곁으로 모입니다', f: () => troops('rally') }, { n: '돌아가기', k: 'dk', f: orders }]) }); }
    l.push({ n: '대기', k: tg.length ? '' : 'on', f: () => run(async () => { sel.done = true; clear(); }) }); l.push({ n: '취소', k: 'dk', f: cancel }); info(u); menu(l);
  }
  function skills() { const u = sel; menu([...C.skillsOf(u).map(k => { const s = D.SKILL[k]; const lack = u.mp < s.c; return { n: s.n, c: lack ? `${s.c} 필요` : s.c, lack, d: s.d, off: lack, f: () => aiming(k) }; }), { n: '돌아가기', k: 'dk', f: orders }]); tell(`책략치 ${u.mp}/${C.maxMp(u)} — 매 턴 2씩 차오릅니다`); mode = 'skill'; }
  function aiming(k) {
    const s = D.SKILL[k]; aimK = k; aimAt = null; mode = 'aim'; shut();
    if (s.to === 'self') { const n = C.affected(S, sel, k, sel.x, sel.y).length; menu([{ n: '울린다', k: 'on', off: !n, f: () => fireSkill(sel.x, sel.y) }, { n: '돌아가기', k: 'dk', f: skills }]); mode = 'aim'; aimK = k; return tell(n ? s.d : '범위 안에 대상이 없습니다'); }
    tell(`${s.d}. ${touch ? '대상을 누르고, 한 번 더 누르면 사용합니다' : '대상을 고르세요'}`);
  }
  const fireSkill = (x, y) => run(async () => { const c = sel, k = aimK; clear(); if (c.mp < D.SKILL[k].c) return sfx.no(); await doCast(c, k, x, y); });
  async function troops(md) { const c = sel; if (back && (back[0] !== c.x || back[1] !== c.y)) c.stay = S.turn; busy = true; hud(); shut(); mode = 'idle'; await autoRun('P', t => t.cmd === c.id, md); back = null; busy = false; hud(); if (S.over) return finish(); if (c.hp <= 0 || c.done) return clear(); sel = c; orders(); }
  function cancel() {
    if (busy) return; if (mode === 'aim') return skills(); if (mode === 'skill' || mode === 'atk' || !$('cast').hidden) return orders();
    if (mode === 'moved') { if (sel.stay === S.turn) return clear(); if (back) [sel.x, sel.y] = back; return pick(sel); } clear();
  }
  async function run(f) { if (busy) return; busy = true; shut(); hud(); await f(); if (!S.over) await settle(); busy = false; if (S.over) return finish(); hud(); if (!sel) info(null); if (!C.live(S).some(mine)) endTurn(); }
  async function moveTo(x, y) { busy = true; back = [sel.x, sel.y]; await walk(sel, C.pathTo(R, x, y)); busy = false; orders(); }
  function forecast(d) {
    shut(); mode = 'moved'; tgt = d; const f = C.forecast(S, sel, d), el = $('cast'), side = (u, s, n, k) => `<div>${uname(u)}<div class="n">${u.hp} → <i>${Math.max(0, Math.round(u.hp - k))}</i></div>공격 ${s.at + s.A} · 방어 ${s.df + s.D}<br>지형 ${s.ter}% ${s.adv ? '<span class="adv">상성 유리</span>' : ''}</div>`;
    el.innerHTML = `<div class="v">${side(sel, f.a, f.nA, f.taken)}<h3>대</h3>${side(d, f.d, f.nD, f.dealt)}</div><p style="text-align:center;margin-top:6px">${f.canCounter ? '예상 병력입니다. 적을 한 번 더 눌러도 공격합니다.' : '사정거리 밖이라 반격받지 않습니다.'}</p><div class="b"><button class="go" id="atk">공격</button><button class="dk" id="no">취소</button></div>`; el.hidden = false; beside(el, d); if (!touch) $('atk').focus({ preventScroll: true });
    $('no').onclick = cancel; $('atk').onclick = () => run(async () => { const a = sel; el.hidden = true; const q = d; sel = null; R = null; mode = 'idle'; tgt = null; await battle(a, q); clear(); });
  }
  async function tap(x, y) {
    if (busy || !S) return; const u = C.at(S, x, y);
    if (mode === 'aim') { const s = D.SKILL[aimK]; if (s.to === 'self') return; if (!C.affected(S, sel, aimK, x, y).length) { sfx.no(); aimAt = null; return; } if (touch && !(aimAt && aimAt[0] === x && aimAt[1] === y)) { aimAt = [x, y]; return sfx.pick(); } return fireSkill(x, y); }
    if (mode === 'moved' || mode === 'atk' || mode === 'skill') { if (tgt && u === tgt) return $('atk').click(); if (u && C.targets(S, sel).includes(u)) return forecast(u); return cancel(); }
    if (mode === 'pick') {
      if (u && C.foes(u.side, 'P')) { // 적을 바로 누르면 가장 유리한 자리로 이동
        let b = null, bs = -1e9; for (const n of R.values()) if (n.stop && C.targets(S, sel, n.x, n.y).includes(u)) { const f = C.forecast(S, sel, u, n.x, n.y), s = f.dealt * 10 - f.taken * 8 + C.ter(S, n.x, n.y).def * .2 - n.c * .1 + (!sel.isCmd && C.dist(n, C.cmdOf(S, sel)) <= C.radius(C.cmdOf(S, sel)) ? 4 : 0); if (s > bs) { bs = s; b = n; } }
        if (b) { await moveTo(b.x, b.y); return forecast(u); } return pick(u);
      }
      if (u === sel) { back = [u.x, u.y]; return orders(); } const n = R.get(C.key(x, y)); if (!u && n && n.stop) return moveTo(x, y); if (u) return pick(u); return clear();
    }
    if (u) pick(u); else { clear(); const t = S.map[y] && D.TERRAIN[S.map[y][x]]; if (t) { info(null); $('info').querySelector('p').textContent = t.def || t.foot < 9 ? `${t.n}. 방어 ${t.def}%, 이동 비용은 보병 ${t.foot}, 기병 ${t.horse}` : `${t.n}. ${t.wall ? '지나갈 수 없습니다' : S.stage.boats ? '배를 타고 건넙니다. 수군만 제 힘을 냅니다' : '수군만 건널 수 있습니다'}`; } }
  }
  let dr = null; const at = e => { const r = mc.getBoundingClientRect(); return [(e.clientX - r.left) / zoom, (e.clientY - r.top) / zoom]; };
  mc.addEventListener('contextmenu', e => e.preventDefault()); $('view').addEventListener('contextmenu', e => { e.preventDefault(); if (S && !busy) cancel(); });
  mc.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; if (e.button) return; const [x, y] = at(e); dr = { x, y, cx: cam.tx, cy: cam.ty, mv: false }; mc.setPointerCapture(e.pointerId); });
  mc.addEventListener('pointermove', e => { const [x, y] = at(e); if (S && e.pointerType === 'mouse') { const a = Math.floor((x + cam.x) / T), b = Math.floor((y + cam.y) / V); hov = a >= 0 && b >= 0 && a < S.w && b < S.h ? [a, b] : null; tip(); } if (dr && S && (dr.mv || Math.hypot(x - dr.x, y - dr.y) > 7)) { dr.mv = true; aim(dr.cx - (x - dr.x) + VW / 2, dr.cy - (y - dr.y) + VH / 2, true); } });
  mc.addEventListener('pointerup', e => { if (dr && !dr.mv && S) { const [x, y] = at(e); tap(Math.floor((x + cam.x) / T), Math.floor((y + cam.y) / V)); } dr = null; }); mc.addEventListener('pointercancel', () => dr = null); mc.addEventListener('pointerleave', () => { hov = null; tip(); });
  function tip() { const el = $('tip'), u = !busy && hov && $('cast').hidden && mode !== 'aim' && C.at(S, ...hov); el.hidden = !u || u === sel; if (el.hidden) return; const c = C.cmdOf(S, u); el.innerHTML = `${uname(u)} <b>${u.hp}/10</b><br>${u.isCmd ? D.CLASS[u.cls].n + ' 레벨 ' + u.lvl : cname(u) + ' 부대'}`; beside(el, u); }
  function next() { if (busy) return; if (sel && back && !sel.done && ['moved', 'atk', 'skill', 'aim'].includes(mode)) [sel.x, sel.y] = back; // 마치지 않은 이동은 되돌린다
    const l = C.live(S).filter(mine); if (!l.length) return; const u = l[(l.indexOf(sel) + 1) % l.length]; pick(u); look(u); }
  $('aimx').onclick = () => { sfx.pick(); cancel(); };
  $('bEnd').onclick = endTurn; $('bNext').onclick = next; const lab = () => { $('bAnim').textContent = '연출 ' + ['끔', '보통', '빠름'][anim]; }; lab(); $('bAnim').onclick = () => { anim = (anim + 1) % 3; keepOpt(); lab(); }; $('bSnd').onclick = $('mb').onclick = audio;
  $('bGoal').onclick = () => { if (!busy) goal(); }; const goal = () => say([['none', `승리: ${S.goal}. 패배: ${S.stage.lose}. 참고: ${S.side2}.`]]);
  addEventListener('keydown', e => { if (!S || !$('scr').hidden || !$('say').hidden || !$('fight').hidden) return; const mn = $('menu'); if (!mn.hidden && ['ArrowUp', 'ArrowDown'].includes(e.key)) { e.preventDefault(); const l = [...mn.querySelectorAll('button:not(:disabled)')], i = l.indexOf(document.activeElement); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); return; } if (e.key === 'Escape') cancel(); if (e.key === 'n' || e.key === 'N') next(); if (e.key === 'e' || e.key === 'E') endTurn(); const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m && e.target === document.body) aim(cam.tx + VW / 2 + m[0] * 64, cam.ty + VH / 2 + m[1] * 64); });
  addEventListener('resize', resize);
  // ── 화면들 ─────────────────────────────
  const page = (h, bg = '') => { const s = $('scr'); s.hidden = false; $('pic').hidden = true; s.className = bg ? 'art' : ''; s.style.setProperty('--bg', bg ? `url(assets/art/${bg}.webp)` : 'none'); s.innerHTML = h; s.scrollTop = 0; fill(s); return s; };
  const chip = n => `<i class="cp" style="background:${A.TEAM[n].m}"></i>`;
  const [MW, MH] = [420, 330], put = ([a, b]) => { const [x, y] = A.geo([a, b]); return `left:${x / MW * 100}%;top:${y / MH * 100}%`; };
  const towns = () => ['낙양', '장안', '업', '성도', '양양', '건업', '장사', '회계'].map(n => `<s style="${put(A.CITY[n])}">${n}</s>`).join('');
  const pin = (at, n) => `<b style="${put(at)}">${n}</b>`;
  const OW = o => { if (!o) return {}; if (typeof o === 'string') { const r = {}; for (const n of o.split(' ')) r[n] = 'wu'; return r; } const r = {}; for (const k of ['wu', 'wei', 'shu']) if (typeof o[k] === 'string') { for (const n of o[k].split(' ').filter(Boolean)) r[n] = k; } else return o; return r; };
  const ownOf = st => st.own ? OW(st.own) : D.OWN[st.id] || {};
  const STG = () => D.STAGES[G.i];

  // 소리 크기 창
  function audio() {
    const el = $('aud'), row = (id, n, v) => `<label for="${id}">${n}</label><input type="range" id="${id}" min="0" max="100" step="5" value="${Math.round(v * 100)}"><output>${Math.round(v * 100)}</output>`; if (!el.hidden) { el.hidden = true; return; }
    el.innerHTML = `<h3>소리</h3><div class="rows">${row('vM', '음악', BGM.vol)}${row('vS', '효과음', sv)}</div><button id="aX">닫기</button>`; el.hidden = false; const f = (id, g) => $(id).oninput = e => { e.target.nextElementSibling.textContent = e.target.value; g(e.target.value / 100); keepOpt(); };
    f('vM', v => BGM.vol = v); f('vS', v => sv = v); $('vS').onchange = () => sfx.hit(); $('aX').onclick = () => el.hidden = true; $('vM').focus();
  }
  function creditScr() {
    page(`<div class="pg nr"><header class="top"><h1>만든 재료</h1></header><div class="card tx"><h3>음악</h3><p>모든 곡: Kevin MacLeod (<a href="https://incompetech.com" target="_blank" rel="noopener">incompetech.com</a>)<br>Licensed under Creative Commons: By Attribution 4.0 License<br><a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">creativecommons.org/licenses/by/4.0</a></p><dl class="gd">${Object.values(BGM.LIST).map(t => `<dt>${t.n}</dt><dd>${t.use}</dd>`).join('')}</dl><p>게임에 맞게 음량을 고르고 끝부분의 여운을 잘랐습니다.</p></div><div class="card tx"><h3>그림</h3><p>초상화, 병사, 배경, 이야기 그림은 이미지 생성 AI(OpenAI Codex)로 만들었습니다.</p></div><div class="card tx"><h3>글꼴</h3><p>고운바탕, 송명. SIL Open Font License 1.1</p></div></div><footer><span></span><button class="go" id="hm">처음 화면</button></footer>`); $('hm').onclick = titleScr;
  }

  function titleScr() {
    S = null; tune('title'); const o = load(), s = page(`<div id="tt"><div class="tb"><h1>붉은 두건</h1><p>손가 삼대, 강동에서 천하까지</p><div class="bt">${o ? `<button class="go" id="ct">이어하기<small>${o.step === 'end' ? '결말' : (D.STAGES[o.i] || {}).no + '화 ' + (D.STAGES[o.i] || {}).title}</small></button>` : ''}<button class="${o ? '' : 'go'}" id="nw">처음부터</button><button id="st">전체 이야기</button><button id="wh">인물</button><div class="pair"><button id="au">소리</button><button id="cr">만든 재료</button></div></div></div></div>`); $('au').onclick = audio; $('cr').onclick = creditScr;
    let sure = false; $('nw').onclick = e => { if (o && !sure) { sure = true; e.target.textContent = '저장을 지우고 시작'; return; } gone = []; G = fresh(); go(); }; if (o) $('ct').onclick = () => { G = o; go(); }; $('st').onclick = storyScr; $('wh').onclick = whoScr;
  }
  const go = () => { save(); A.no = G.i < D.STAGES.length ? STG().no : 28; ({ brief, hire: () => hire(G.i), adv: advance, map: placeScr, shop: shopScr, end: endScr }[G.step] || titleScr)(); };

  // 전투 전 설명: 언제, 어디서, 왜 싸우는가
  function brief() {
    tune('story'); const st = STG(), p = (D.PIC[st.id] || [])[0], first = !D.STAGES[G.i - 1] || D.STAGES[G.i - 1].act !== st.act; D.muster(G.party, st); A.img('map/' + st.id);
    page(`<div class="pg"><header class="top"><p class="act">${st.act}</p><h1>${st.no}화<span>${st.title}</span></h1><p class="when">${st.year} · ${st.place}</p></header>
    <div class="two"><div class="card tx">${st.brief.map(q => `<p>${q}</p>`).join('')}</div><div><div class="wm">${towns()}${pin(st.at, st.place)}</div><dl class="gd"><dt>승리</dt><dd>${st.goal}</dd><dt>패배</dt><dd>${st.lose}</dd><dt>주의</dt><dd>${st.side}</dd></dl></div></div>
    <h2 class="sec">상대 장수</h2><div class="ppl">${[...new Map(st.units.filter(u => u.side === 'E').map(u => [u.who || u.id, u]))].map(([w, u]) => `<div class="who">${face(w)}<div><h3 class="n-${D.WHO[w].nat}">${u.name || D.WHO[w].n}</h3><p>${D.WHO[w].role || D.CLASS[u.cls].n + '. 레벨 ' + u.lvl}</p></div></div>`).join('')}</div></div><footer><button id="hm">처음 화면</button><button class="go" id="nx">부대 편성</button></footer>`, p || (first ? D.ACTPIC[st.act] : '') || '');
    $('scr').querySelector('.wm').prepend(A.world(ownOf(st))); $('hm').onclick = titleScr; $('nx').onclick = () => { G.step = 'hire'; go(); };
  }

  const price = k => Math.round(D.TROOP[k].cost * (G.flags.discount ? .7 : 1) / 10) * 10;
  // ── 군기고: 물건을 사고 장수에게 채운다 ─────────────────────────────
  let tab = 'all', gone = [];
  const ico = k => { const t = D.ITEM[k]; return `<span class="it t${t.tier}"><svg viewBox="0 0 32 32" aria-hidden="true">${D.ICON[t.icon]}</svg></span>`; };
  const knows = (m, k) => { const t = D.ITEM[k]; return !!(m && t.add && D.CLASS[m.cls].skills.some(s => s[0] === t.sk && m.lvl >= s[1])); };
  const eff = (k, m) => knows(m, k) ? `이미 아는 책략이라 책략치 +${D.SKILL[D.ITEM[k].sk].c}` : D.effect(D.ITEM[k]);
  const slotBtns = m => { const w = D.worn(G.own, m.id); return `<div class="gs">${Object.entries(D.PART).map(([p, n]) => `<button data-s="${m.id},${p}" aria-label="${D.WHO[m.id].n} ${n} ${w[p] ? D.ITEM[w[p]].n : '비어 있음'}">${w[p] ? ico(w[p]) : '<span class="it no"></span>'}<span>${w[p] ? D.ITEM[w[p]].n : `${n} 없음`}</span></button>`).join('')}</div>`; };
  const tidy = () => { G.own = G.own || {}; G.fresh = G.fresh || []; for (const b of D.homecoming(G.own, STG().no)) gone.push(b); };
  const crew = () => { const L = lineup(STG()).P, st = STG(); const bare = (st.bare || []).map(i => G.party.find(m => m.id === i)).filter(Boolean), A_ = [...bare, ...L]; return [A_, G.party.filter(m => !A_.includes(m) && D.around(m.id, st.no))]; };
  function dlg(h, rows, on) { // 고르는 창
    const el = $('dlg'); el.innerHTML = `<div class="bx" role="dialog" aria-label="${h}"><h3>${h}</h3><div class="ls">${rows.join('') || '<p class="mu">고를 것이 없습니다.</p>'}</div><button id="dX">닫기</button></div>`; el.hidden = false;
    const shut_ = () => { el.hidden = true; }; el.onclick = e => { if (e.target === el) shut_(); }; $('dX').onclick = shut_; for (const b of el.querySelectorAll('[data-v]')) b.onclick = () => { shut_(); on(b.dataset.v); }; (el.querySelector('[data-v]') || $('dX')).focus();
  }
  function pickItem(m, p, done) { // 장수의 빈칸에 채울 물건
    const now = D.worn(G.own, m.id)[p], l = Object.keys(G.own).filter(k => D.ITEM[k].part === p).sort((a, b) => D.ITEM[b].no - D.ITEM[a].no);
    dlg(`${D.WHO[m.id].n}의 ${D.PART[p]}`, [...(now ? [`<button data-v="-"><span class="it no"></span><span><b>벗어서 보관함에 둔다</b></span></button>`] : []), ...l.map(k => `<button data-v="${k}" ${k === now ? 'disabled' : ''}>${ico(k)}<span><b>${D.ITEM[k].n}</b><small>${eff(k, m)}</small></span><i>${k === now ? '차고 있음' : G.own[k] ? D.WHO[G.own[k]].n : '보관함'}</i></button>`)], v => { if (v === '-') G.own[now] = ''; else D.equip(G.own, v, m.id); sfx.pick(); save(); done(); });
  }
  function pickWho(k, done) { // 물건을 받을 장수
    const p = D.ITEM[k].part, [a, b] = crew(), row = m => { const w = D.worn(G.own, m.id)[p]; return `<button data-v="${m.id}" ${G.own[k] === m.id ? 'disabled' : ''}>${face(m.id)}<span><b>${D.WHO[m.id].n}</b><small>${w ? `지금은 ${D.ITEM[w].n} (${eff(w, m)})` : `${D.PART[p]} 없음`}${knows(m, k) ? '. ' + eff(k, m) : ''}</small></span><i>${b.includes(m) ? '이번에는 쉼' : ''}</i></button>`; };
    dlg(`${D.J(D.ITEM[k].n, '을', '를')} 누구에게 줄까`, [...a, ...b].map(row), v => { D.equip(G.own, k, v); sfx.pick(); save(); done(); });
  }
  const wire = (root, again) => { for (const b of root.querySelectorAll('[data-s]')) b.onclick = () => { const [id, p] = b.dataset.s.split(','); pickItem(G.party.find(m => m.id === id), p, again); }; };
  function shopScr() {
    tune('story'); const st = STG(); if (!G.i) { G.step = 'brief'; return go(); } D.muster(G.party, st); tidy();
    const show = () => {
      const y = $('scr').scrollTop, [on, off] = crew(), all = D.goods(G.i), news = all.filter(k => D.ITEM[k].no === G.i), old = all.filter(k => D.ITEM[k].no < G.i && !(k in G.own)).sort((a, b) => D.ITEM[b].no - D.ITEM[a].no), stock = tab === 'all' ? old : old.filter(k => D.ITEM[k].part === tab), bag = Object.keys(G.own).filter(k => !G.own[k]).sort((a, b) => D.ITEM[b].no - D.ITEM[a].no);
      const row = k => { const t = D.ITEM[k], own = k in G.own; return `<div class="gd1${own ? ' own' : ''}">${ico(k)}<div><b>${t.n}</b><small class="ef">${D.effect(t)}</small><small>${t.d}</small></div>${own ? `<span class="ac"><button data-g="${k}">${G.own[k] ? D.WHO[G.own[k]].n : '보관함'}</button>${G.fresh.includes(k) ? `<button data-r="${k}">무르기</button>` : ''}</span>` : `<button class="by" data-b="${k}" ${G.gold < t.cost ? 'disabled' : ''}><i>${t.cost}</i>사기</button>`}</div>`; };
      const man = m => `<section class="gm">${face(m.id)}<div><h3>${D.WHO[m.id].n}<small>${D.CLASS[m.cls].n}, 레벨 ${m.lvl}</small></h3>${slotBtns(m)}</div></section>`;
      page(`<div class="pg shop"><header class="top"><p class="act">${st.no}화 ${st.title}</p><h1>군기고</h1><p class="when">전투가 끝날 때마다 새 아이템이 들어옵니다. 하나씩뿐입니다.</p></header>
      ${gone.length ? `<div class="card nb">${gone.map(([k, w]) => `<p>${D.J(D.WHO[w].n, '이', '가')} 떠나며 남긴 <b>${D.J(D.ITEM[k].n, '을', '를')}</b> 보관함에 넣어 두었습니다.</p>`).join('')}</div>` : ''}
      <div class="two"><div class="col"><div class="card"><h2>새로 들어온 아이템</h2>${news.map(row).join('')}</div>${old.length ? `<div class="card"><h2>지난 아이템</h2><div class="tabs">${[['all', '모두'], ...Object.entries(D.PART)].map(([k, n]) => `<button data-t="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</div>${stock.map(row).join('') || '<p class="mu">남은 아이템이 없습니다.</p>'}</div>` : ''}</div>
      <div class="col"><div class="card"><h2>이번에 나설 장수</h2>${on.map(man).join('')}</div>${bag.length ? `<div class="card"><h2>보관함</h2><div class="bag">${bag.map(k => `<button data-g="${k}">${ico(k)}<span>${D.ITEM[k].n}</span></button>`).join('')}</div></div>` : ''}${off.length ? `<div class="card"><h2>이번에는 쉬는 장수</h2>${off.map(man).join('')}</div>` : ''}</div></div></div>
      <footer><span class="gold">군자금 <b>${G.gold}</b></span><button id="ae" ${Object.keys(G.own).length ? '' : 'disabled'}>알아서 장착</button><button class="go" id="nx">전투 준비</button></footer>`); $('scr').scrollTop = y;
      const s = $('scr'), q = (a, f) => { for (const b of s.querySelectorAll(`[data-${a}]`)) b.onclick = () => f(b.dataset[a]); }; wire(s, show);
      q('t', v => { tab = v; show(); }); q('g', k => pickWho(k, show)); q('b', k => { G.gold -= D.ITEM[k].cost; G.own[k] = ''; G.fresh.push(k); sfx.up(); save(); show(); pickWho(k, show); });
      q('r', k => { G.gold += D.ITEM[k].cost; delete G.own[k]; G.fresh = G.fresh.filter(x => x !== k); sfx.pick(); save(); show(); });
      $('ae').onclick = () => { D.autoEquip(G.own, on.map(m => m.id)); sfx.drum(1); save(); show(); }; $('nx').onclick = () => { gone = []; G.step = 'brief'; go(); };
    }; show();
  }

  function lineup(st) { const ids = Object.keys(st.start), late = []; for (const e of st.events) for (const d of e.do) if (d.spawn && d.spawn.side === 'P' && !ids.includes(d.spawn.id) && !late.includes(d.spawn.id)) late.push(d.spawn.id); const f = id => G.party.find(m => m.id === id); return { P: [...ids, ...late].map(f).filter(m => m && !(st.bare || []).includes(m.id)), late: late.map(f) }; }
  function hire(i) {
    tune('story'); const st = D.STAGES[i]; D.muster(G.party, st); tidy(); const { P, late } = lineup(st), max = m => Math.min(D.CLASS[m.cls].slots, st.cap || 9);
    for (const m of P) m.troops = m.troops.filter(k => D.CLASS[m.cls].hire.includes(k)).slice(0, max(m));
    const total = () => P.reduce((s, m) => s + m.troops.reduce((a, k) => a + price(k), 0), 0); while (total() > G.gold) { const m = P.reduce((a, b) => a.troops.length > b.troops.length ? a : b); m.troops.pop(); }
    const auto = () => { for (const m of P) m.troops = []; let ok = true; for (let q = 0; ok; q++) { ok = false; for (const m of P) { const c = D.CLASS[m.cls]; if (m.troops.length >= max(m)) continue; const l = [...c.hire], k = l[(q + (st.boats && c.hire.includes('navy') ? c.hire.indexOf('navy') * (q % 2) : 0)) % l.length], pick = total() + price(k) <= G.gold ? k : l.filter(x => total() + price(x) <= G.gold).sort((a, b) => price(b) - price(a))[0]; if (pick) { m.troops.push(pick); ok = true; } } } };
    const show = () => {
      const left = G.gold - total(), y = $('scr').scrollTop;
      page(`<div class="pg"><header class="top"><p class="act">${st.no}화 ${st.title}</p><h1>부대 편성</h1><p class="when">고용한 병사는 이번 전투까지만 함께합니다. 위쪽 칸을 누르면 고용을 취소합니다.${G.flags.discount ? ' 오경의 도움으로 30% 할인됩니다.' : ''}${st.cap ? ` 이번에는 장수마다 ${st.cap}부대까지만 데려갈 수 있습니다.` : ''}${st.bare ? ' 손책은 부대 없이 혼자 시작합니다.' : ''}</p></header>
      <div class="cols">${P.map((m, q) => { const c = D.CLASS[m.cls]; return `<section class="card cmd"><div class="hd">${face(m.id)}<div><h3>${D.WHO[m.id].n}<small>레벨 ${m.lvl}</small></h3><p>${c.n}${late.includes(m) ? ' · 전투 도중에 합류' : ''}</p><p class="mu">북소리 ${c.R}칸, 공격 +${c.A}, 방어 +${c.D}${(g => g.A || g.D ? ` <em>(아이템 공격 +${g.A}, 방어 +${g.D})</em>` : '')(D.gear(G.own, m.id))}</p></div></div>${G.i ? slotBtns(m) : ''}<div class="slots">${Array.from({ length: max(m) }, (_, k) => m.troops[k] ? `<button data-x="${q},${k}" title="${D.TROOP[m.troops[k]].n} 고용 취소" aria-label="${D.TROOP[m.troops[k]].n} 고용 취소">${spr(m.troops[k])}</button>` : '<span class="em"></span>').join('')}</div><div class="tr">${c.hire.map(k => { const t = D.TROOP[k]; return `<button data-a="${q},${k}" ${left < price(k) || m.troops.length >= max(m) ? 'disabled' : ''}>${spr(k)}<span><b>${t.n}</b><small>${t.d}. 공격 ${t.at}, 방어 ${t.df}, 이동 ${t.mv}</small></span><i>${price(k)}</i></button>`; }).join('')}</div></section>`; }).join('')}</div></div><footer><span class="gold">군자금 <b>${left}</b></span><button id="hm">전투 설명</button>${G.i ? '<button id="sh">군기고</button>' : ''}<button id="au">알아서 편성</button><button class="go" id="gg">출진</button></footer>`); $('scr').scrollTop = y;
      for (const b of $('scr').querySelectorAll('[data-x]')) b.onclick = () => { const [q, k] = b.dataset.x.split(','); P[q].troops.splice(k, 1); sfx.pick(); show(); }; for (const b of $('scr').querySelectorAll('[data-a]')) b.onclick = () => { const [q, k] = b.dataset.a.split(','); P[q].troops.push(k); sfx.pick(); show(); };
      wire($('scr'), show); if (G.i) $('sh').onclick = () => { G.step = 'shop'; go(); }; $('hm').onclick = () => { G.step = 'brief'; go(); }; $('au').onclick = () => { auto(); sfx.drum(1); show(); }; $('gg').onclick = () => { save(); start(i, total()); };
    }; if (!P.some(m => m.troops.length)) auto(); show();
  }
  async function start(i, cost) {
    const st = D.STAGES[i]; A.no = st.no; page(`<div class="ld"><h1>${st.no}화<span>${st.title}</span></h1><p>${st.year} · ${st.place}</p></div>`, (D.PIC[st.id] || [])[0] || '');
    BGM.forget(); D.outfit(G.party, G.own); const Z = C.newBattle(st, G.party, G.flags); Z.big = ['luoyang', 'chengdu'].includes(st.id); Z.cost = cost; Z.cap = {}; const def = st.loseIf.flag === 'lost' ? 'wu' : (Z.units.find(u => u.side === 'E') || {}).nat; st.map.forEach((r, y) => [...r].forEach((k, x) => { if (k === 'C') Z.cap[C.key(x, y)] = def; }));
    await Promise.all([A.need(['map/' + st.id, 'unit/boat0_wu', 'fx/fire', 'fx/hit', 'fx/dust', 'fx/wave', ...Z.units.flatMap(u => [A.sprite(u.cls, u.nat, u.isCmd ? u.who : null), 'unit/boat0_' + u.nat, 'unit/boat1_' + u.nat, A.faceSrc(u.who)])]), wait(calm ? 0 : 900)]); for (const k of 'b_field b_forest b_hill b_river b_city b_farm b_snow'.split(' ')) A.img('bg/' + k);
    { const e = Z.units.filter(u => u.side === 'E'), m = e.reduce((s, u) => s + u.x, 0) / e.length, p = Z.units.filter(u => u.side !== 'E'), q = p.reduce((s, u) => s + u.x, 0) / p.length; for (const u of Z.units) u.left = u.side === 'E' ? q < u.x : m < u.x; }
    S = Z; glints = []; st.map.forEach((r, y) => [...r].forEach((k, x) => { if (k === 'w' && (x * 7 + y * 5) % 3 === 0) glints.push([x * T + (x * 37 + y * 11) % T, y * V + (x * 13 + y * 29) % V, (x * 17 + y * 31) % 100 / 10]); }));
    fx = []; $('scr').hidden = true; sel = null; R = null; mode = 'idle'; tgt = null; busy = true; shut(); resize(); const l = C.live(S).find(u => u.side === 'P' && u.isCmd); aim(l.x * T + 60, l.y * V, true); hud(); info(null);
    await wait(500); await say(st.intro); await phase('P'); if (st.tips) await say(st.tips); if (S && C.judge(S)) finish();
  }
  function lose() { tune('sad'); const st = S.stage; S = null; page(`<div class="pg nr"><header class="top"><h1>북소리가 멎었다</h1><p class="when">패배 조건: ${st.lose}.</p></header><div class="card tx"><p>장수를 부대보다 앞세우지 마세요. 북소리 안의 병사는 훨씬 강하고, 다친 병사는 장수 곁에서 회복합니다.</p><p>돌격북과 질풍은 부대가 공격하기 전에 울려야 합니다. 숲에 숨은 적과 배 위의 적에게는 불이 잘 듣습니다.</p></div></div><footer><button id="hm">처음 화면</button><button class="go" id="re">다시 편성하기</button></footer>`, 'e_lose'); $('hm').onclick = titleScr; $('re').onclick = () => { G.step = 'hire'; go(); }; }
  function won() {
    const st = S.stage, gain = st.reward + S.kills * 3 + S.gold, ups = [], fought = S.units.filter(u => u.isCmd && u.side === 'P'), top = Math.max(...fought.map(u => u.lvl));
    for (const m of G.party) { const u = C.byId(S, m.id); if (u && u.side === 'P') { ups.push([m.id, m.lvl, u.lvl]); m.lvl = u.lvl; m.xp = u.xp; } else m.lvl = Math.max(m.lvl, Math.min(top - 1, m.lvl + 1)); } // 쉬는 장수도 조금씩 성장한다
    G.gold = Math.max(0, G.gold + gain - S.cost); for (const k in S.flags) if (!['lost', 'escaped', 'wind'].includes(k)) G.flags[k] = S.flags[k]; if (st.no === 3) { delete G.flags.fleet; delete G.flags.discount; }
    const k = S.kills, lo = S.lost, tn = S.turn; S = null; G.i++; G.fresh = []; const nx = D.STAGES[G.i]; G.step = !nx ? 'end' : 'next'; const after = () => { G.step = G.party.some(m => promo(m, st.no)) ? 'adv' : nextStep(); }; if (nx) after(); save(); const next = () => go();
    page(`<div class="pg nr"><header class="top"><p class="act">${st.no}화 ${st.title}</p><h1>승리</h1></header><div class="two"><div class="card"><dl class="gd"><dt>걸린 턴</dt><dd>${tn}</dd><dt>쓰러뜨린 병력</dt><dd>${k}</dd><dt>잃은 병력</dt><dd>${lo}</dd>${nx ? `<dt>받은 군자금</dt><dd>${gain}</dd>` : ''}</dl><div class="ups">${ups.filter(([id]) => D.around(id, st.no + 1) || id !== 'sunjian').map(([id, a, b]) => `<div>${face(id)}<span>${D.WHO[id].n}<br>${b > a ? `<em>${a} → ${b}</em>` : a}</span></div>`).join('')}</div></div><div class="card tx"><h3>역사에서는</h3><p>${st.history}</p></div></div></div><footer><span></span><button class="go" id="nx">계속</button></footer>`, (D.PIC[st.id] || [])[1] || ''); $('nx').onclick = next;
  }
  // 전직과 다음 단계
  const promo = (m, no) => { const p = D.PROMO[m.cls]; return p && p[0] <= no && D.around(m.id, no + 1) ? p[1] : null; };
  const nextStep = () => D.STOPS[STG().no] && !G.flags['stop' + STG().no] ? 'map' : 'shop';
  function advance() {
    tune('story'); const no = STG().no - 1, m = G.party.find(p => promo(p, no)); if (!m) { G.step = nextStep(); return go(); } const o = D.CLASS[m.cls], L = promo(m, no);
    page(`<div class="pg"><header class="top hd">${face(m.id, 'xl')}<div><p class="act">전직</p><h1>${D.WHO[m.id].n}</h1><p class="when">${L.length > 1 ? `${o.n}에서 한 길을 고릅니다. 부를 수 있는 병사와 책략이 달라집니다.` : `${o.n}에서 한 걸음 더 나아갑니다.`}</p></div></header><div class="cols">${L.map(k => { const c = D.CLASS[k], df = (a, b) => `${a}${b > a ? ` → <em>${b}</em>` : b < a ? ` → ${b}` : ''}`; return `<button class="pick card" data-k="${k}"><h3>${c.n}</h3><p>${c.d}</p><span class="sp">${c.hire.map(h => spr(h)).join('')}</span><dl class="gd"><dt>공격</dt><dd>${df(o.at, c.at)}</dd><dt>방어</dt><dd>${df(o.df, c.df)}</dd><dt>이동</dt><dd>${df(o.mv, c.mv)}</dd><dt>북소리</dt><dd>${df(o.R, c.R)}칸, 공격 +${c.A}, 방어 +${c.D}</dd><dt>병사</dt><dd>${c.hire.map(h => D.TROOP[h].n).join(', ')} (최대 ${c.slots}부대)</dd><dt>책략</dt><dd>${c.skills.map(([s, l]) => `${o.skills.some(q => q[0] === s) ? D.SKILL[s].n : `<em>${D.SKILL[s].n}</em>`}${l > m.lvl ? ` (레벨 ${l})` : ''}`).join(', ')}</dd></dl><span class="ch">이 길로</span></button>`; }).join('')}</div></div>`);
    for (const b of $('scr').querySelectorAll('[data-k]')) b.onclick = () => { m.cls = b.dataset.k; sfx.drum(4); sfx.up(); go(); };
  }
  function placeScr() {
    tune('title'); const no = STG().no, P = D.STOPS[no]; if (!P) { G.step = 'shop'; return go(); }
    page(`<div class="pg"><header class="top"><h1>${P.h}</h1><p class="when">${P.t} 지금 군자금은 ${G.gold}입니다.</p></header><div class="two"><div class="wm">${P.list.map(p => pin(p.at, p.n)).join('')}</div><div class="col">${P.list.map((p, i) => `<button class="pick card" data-p="${i}" ${G.gold < p.cost ? 'disabled' : ''}><h3>${p.n}</h3><p>${p.d}${p.cost ? ` (군자금 ${p.cost})` : ''}</p><p><em>${p.get}</em></p></button>`).join('')}</div></div></div>`); $('scr').querySelector('.wm').prepend(A.world(P.own === 'niuzhu' ? D.OWN.niuzhu : ownOf(D.STAGES.find(s => s.id === P.own) || STG())));
    for (const b of $('scr').querySelectorAll('[data-p]')) b.onclick = () => { const p = P.list[b.dataset.p]; G.gold += (p.gold || 0) - p.cost; if (p.flag) G.flags[p.flag] = true; G.flags['stop' + no] = true; G.step = 'shop'; save(); talk(p.say, p.n, go); };
  }
  function talk(lines, head, then) { tune('story'); page(`<div class="pg nr"><header class="top"><h1>${head}</h1></header>${lines.map(([w, t]) => `<div class="card ln${w === 'none' ? ' na' : ''}">${w === 'none' ? '' : face(w)}<div>${w === 'none' ? '' : `<h3 class="n-${D.WHO[w].nat}">${D.WHO[w].n}</h3>`}<p>${t}</p></div></div>`).join('')}</div><footer><span></span><button class="go" id="nx">계속</button></footer>`); $('nx').onclick = then; }
  async function endScr() { // 결말
    veil = ''; tune('end'); $('scr').hidden = true; await pic('e_open'); let first = true; for (const l of [D.EPILOGUE(G.flags)]) await say2(l); void first;
    page(`<div class="fin"><h1>붉은 두건</h1><p>대장은 홀로 달리지 않는다</p><p class="mu">28화를 모두 마쳤습니다. 끝까지 함께해 주셔서 고맙습니다.</p><div><button id="st">전체 이야기</button><button class="go" id="hm">처음 화면</button></div></div>`, 'e_drum'); $('hm').onclick = titleScr; $('st').onclick = storyScr;
  }
  async function say2(lines) { let cur = [], sk = false; for (const l of [...lines, null]) { if (Array.isArray(l)) { cur.push(l); continue; } if (cur.length && !sk) sk = await talkBox(cur); cur = []; if (l && l.art) await pic(l.art); } await wait(600); }

  // 전체 이야기와 인물
  function storyScr() {
    if (scene !== 'end') tune('title');
    const o = load(), max = o ? o.i : 0; let n = 0; page(`<div class="pg"><header class="top"><h1>전체 이야기</h1><p class="when">손견의 죽음까지는 역사 그대로입니다. 달라지는 것은 하나, 열일곱 손책이 그 자리에서 아버지의 마지막 말을 들었다는 것뿐입니다. 큰 전쟁은 모두 역사대로 일어나고, 그 작은 차이가 조금씩 쌓여 천하통일에 이릅니다. 결말까지 적혀 있으니 먼저 플레이하실 분은 나중에 보세요.</p><p class="lg">${Object.entries(D.NATION).map(([k, v]) => `${chip(k)}${v}`).join('')}</p></header>
    ${D.STORY.map((a, k) => `<section class="acts"><h2>${a.act}<small>${a.y}</small></h2><p>${a.sum}</p><div class="two"><div class="wm" data-w="${k}">${towns()}</div><div class="col">${a.b.map(b => { n++; const st = D.STAGES[n - 1]; return `<div class="bt2"><h3>${chip(b[2])}${n}. ${st.title}<small>${b[0]} · ${b[1]} · ${b[3]}</small></h3><p><span>역사</span>${b[4]}</p><p><span>이 이야기</span>${b[5]}</p></div>`; }).join('')}</div></div></section>`).join('')}</div><footer><span></span><button class="go" id="hm">처음 화면</button></footer>`);
    for (const e of $('scr').querySelectorAll('[data-w]')) e.prepend(A.world(D.STORY[e.dataset.w].own)); $('hm').onclick = titleScr;
  }
  function whoScr() {
    const l = Object.entries(D.WHO).filter(([, w]) => w.role); A.no = 1; page(`<div class="pg"><header class="top"><h1>인물</h1><p class="when">생몰년과 행적은 정사를 따랐고, 이 이야기에서 달라진 사람은 따로 적었습니다.</p></header>${[['wu', '오'], ['wei', '위'], ['shu', '촉'], ['etc', '군웅']].map(([k, t]) => `<h2 class="sec">${chip(k)}${t}</h2><div class="ppl">${l.filter(([, w]) => w.nat === k).map(([id, w]) => `<div class="who">${face(id)}<div><h3 class="n-${w.nat}">${w.n}<small>${w.h || ''}</small></h3><p>${w.role}</p><p class="mu">${w.life} · ${w.in}${/\d$/.test(w.in) ? '화' : ''}</p></div></div>`).join('')}</div>`).join('')}</div><footer><span></span><button class="go" id="hm">처음 화면</button></footer>`); $('hm').onclick = titleScr;
  }

  window.GAME = { zoomOf: () => zoom, V, cam, get S() { return S; }, get G() { return G; }, set G(v) { G = v; }, go, tap, endTurn, state: () => ({ busy, mode, over: S && S.over }), setAnim: v => anim = v, auto: () => run(async () => { clear(); await autoRun('P', null, 'near'); }), force: w => { S.over = w; finish(); }, fresh, cutin, spellFx, get sel() { return sel; } };
  titleScr(); requestAnimationFrame(draw); (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => S && resize());
}
