// 화면·입력·연출. 규칙은 CORE, 내용은 DATA, 그림은 ART가 맡는다.
{
  const D = DATA, C = CORE, A = ART, $ = i => document.getElementById(i), T = 32;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const put = (el, c) => { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); el.append(k); return k; };
  const fill = root => { for (const e of root.querySelectorAll('[data-face]')) { put(e, A.face(e.dataset.face)); } for (const e of root.querySelectorAll('[data-unit]')) { const [cls, team, lead, size] = e.dataset.unit.split(','); put(e, A.unit({ cls, team, lead: lead || null, size: +size || 32 })); } };
  const face = id => `<span data-face="${id}"></span>`, spr = (cls, team = 'wu', lead = '', size = '') => `<span data-unit="${cls},${team},${lead},${size}"></span>`;

  // ── 저장 ─────────────────────────────
  const KEY = 'kkrpg-wu-v1';
  let G = null;
  const fresh = () => ({ i: 0, step: 'brief', party: JSON.parse(JSON.stringify(D.PARTY)), gold: D.GOLD, flags: {} });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) { } };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };

  // ── 소리 ─────────────────────────────
  let ac = null, snd = true;
  addEventListener('pointerdown', () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { } }, true);
  function tone(f, t, type = 'square', v = .06, to = f, d = 0) { if (!ac || !snd) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + d; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + t); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + t); }
  function noise(t, v = .08, hp = 1200) { if (!ac || !snd) return; const b = ac.createBuffer(1, ac.sampleRate * t, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; g.gain.value = v; s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start(); }
  const sfx = {
drum(n = 2, v = .22) { for (let i = 0; i < n; i++) { tone(150, .32, 'sine', v, 48, i * .2); tone(95, .22, 'triangle', v * .5, 40, i * .2); setTimeout(() => noise(.05, .05, 700), i * 200); } },
    pick() { tone(620, .06, 'square', .03, 760); }, step() { tone(150, .05, 'triangle', .07, 90); }, hit() { noise(.09, .1, 1800); tone(240, .07, 'square', .04, 80); },
    shot() { noise(.12, .05, 3000); tone(900, .1, 'triangle', .03, 300); }, fall() { tone(300, .35, 'sawtooth', .05, 50); }, up() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .16, 'square', .04, f, i * .09)); }, fire() { noise(.5, .11, 500); tone(120, .4, 'sawtooth', .05, 60); }, water() { noise(1, .13, 300); tone(220, .9, 'sine', .05, 90); }, quake() { noise(.6, .16, 60); tone(70, .6, 'sawtooth', .08, 35); }, hush() { [330, 311, 247].forEach((f, i) => tone(f, .5, 'sawtooth', .035, f * .7, i * .12)); }, roar() { tone(190, .35, 'sawtooth', .09, 70); noise(.25, .07, 300); }, echo() { [392, 523, 392, 523].forEach((f, i) => tone(f, .6, 'sine', .07 / (i + 1), f, i * .16)); }, no() { tone(160, .12, 'square', .04, 110); },
  };

  // ── 전투 상태 ─────────────────────────────
  let S = null, bg = null, fx = [], cam = { x: 0, y: 0, tx: 0, ty: 0 }, zoom = 1.5, VW = 480, VH = 320, tick = 0;
  let sel = null, R = null, mode = 'idle', back = null, tgt = null, busy = true, hov = null, anim = 1, aimK = null, aimAt = null, shake = 0, touch = false; // anim 0 끔 1 보통 2 빠름
  const mc = $('map'), mg = mc.getContext('2d');
  const face1 = u => A.face(u.isCmd ? u.who : u.who);
  const uname = u => u.isCmd ? u.name || D.WHO[u.who].n : D.TROOP[u.cls].n;

  function resize() {
    const r = $('view').getBoundingClientRect(); zoom = r.width >= 1150 ? 2 : r.width >= 480 ? 1.5 : 1.375;
    VW = Math.ceil(r.width / zoom); VH = Math.ceil(r.height / zoom); mc.width = VW; mc.height = VH; mc.style.width = VW * zoom + 'px'; mc.style.height = VH * zoom + 'px'; mg.imageSmoothingEnabled = false; if (S) aim(cam.tx + VW / 2, cam.ty + VH / 2, true);
  }
  function aim(px, py, snap) {
    const w = S.w * T, h = S.h * T, f = (p, v, m) => m <= v ? (m - v) / 2 : Math.max(0, Math.min(m - v, p - v / 2));
    cam.tx = f(px, VW, w); cam.ty = f(py, VH, h); if (snap || calm) { cam.x = cam.tx; cam.y = cam.ty; }
  }
  const look = u => aim(u.x * T + 16, u.y * T + 16);

  const DIG = ['757575757575757', '262272', '717471', '717171', '557111', '747171', '747571', '711111', '757571', '757171'].map((s, i) => [['111', '101', '101', '101', '111'], ['010', '110', '010', '010', '111'], ['111', '001', '111', '100', '111'], ['111', '001', '011', '001', '111'], ['101', '101', '111', '001', '001'], ['111', '100', '111', '001', '111'], ['111', '100', '111', '101', '111'], ['111', '001', '010', '010', '010'], ['111', '101', '111', '101', '111'], ['111', '101', '111', '001', '111']][i]);
  function num(g, n, x, y, c, k = 1) { const s = String(n); let X = x - s.length * 4 * k; for (const [ox, oy, col] of [[-1, 0, '#1b1a26'], [1, 0, '#1b1a26'], [0, -1, '#1b1a26'], [0, 1, '#1b1a26'], [1, 1, '#1b1a26'], [0, 0, c]]) { g.fillStyle = col; [...s].forEach((d, i) => DIG[+d].forEach((r, yy) => [...r].forEach((b, xx) => { if (b === '1') g.fillRect(X + (i * 4 + xx) * k + ox, y + yy * k + oy, k, k); }))); } }

  const grey = new Map();
  function dim(c) { if (grey.has(c)) return grey.get(c); const k = A.cv(c.width, c.height), g = k.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(52,54,72,.58)'; g.fillRect(0, 0, 99, 99); grey.set(c, k); return k; }
  function tileFill(x, y, c, e) { mg.fillStyle = c; mg.fillRect(x * T - cam.x + 1, y * T - cam.y + 1, T - 2, T - 2); if (e) { mg.strokeStyle = e; mg.lineWidth = 1; mg.strokeRect(x * T - cam.x + 1.5, y * T - cam.y + 1.5, T - 3, T - 3); } }

  function draw() {
    requestAnimationFrame(draw); tick++; if (!S || !$('scr').hidden || !$('fight').hidden) return;
    cam.x += (cam.tx - cam.x) * .16; cam.y += (cam.ty - cam.y) * .16; if (Math.abs(cam.tx - cam.x) < .4) cam.x = cam.tx; if (Math.abs(cam.ty - cam.y) < .4) cam.y = cam.ty;
    shake = Math.max(0, shake - .2); const cx = Math.round(cam.x + (Math.random() - .5) * shake), cy = Math.round(cam.y + (Math.random() - .5) * shake), ox = cam.x, oy = cam.y; cam.x = cx; cam.y = cy;
    mg.fillStyle = '#101f24'; mg.fillRect(0, 0, VW, VH); mg.drawImage(bg.cv, -cx, -cy);
    mg.fillStyle = S.stage.theme === 'snow' ? '#cfe6ee' : '#bfe6d6'; bg.glint.forEach(([x, y], i) => { const p = (tick / 16 + i * 1.7) % 9; if (p < 2) mg.fillRect(x - cx, y - cy, p < 1 ? 3 : 5, 1); });
    // 이동·공격 범위
    if (R && sel) for (const n of R.values()) if (n.stop) tileFill(n.x, n.y, sel.side === 'E' ? 'rgba(214,72,42,.36)' : 'rgba(240,248,220,.34)', sel.side === 'E' ? 'rgba(255,190,150,.55)' : 'rgba(255,255,240,.75)');
    // 북소리 범위
    const cm = sel && C.cmdOf(S, sel); if (cm && cm.hp > 0) edge(cm);
    if (mode === 'aim' && sel) aimDraw();
    if (S.stage.exit) { const [x, y] = S.stage.exit; if (tick % 60 < 40) tileFill(x, y, 'rgba(216,101,58,.5)', '#ffd9a0'); }
    const list = C.live(S).map(u => [((u.vy ?? u.y) + 1) * T, () => unit(u)]);
    S.map.forEach((r, y) => { const x = r.indexOf('C'); if (x >= 0) { const t = A.tower(S.cap); list.push([(y + .55) * T, () => mg.drawImage(t, x * T - 8 - cx, y * T - 56 - cy)]); } });
    list.sort((a, b) => a[0] - b[0]).forEach(l => l[1]());
    if (tgt) mark(tgt, '#ff7b4a'); else if (sel) mark(sel, '#fff3c4'); if (hov && !busy) { mg.strokeStyle = 'rgba(255,255,255,.8)'; mg.strokeRect(hov[0] * T - cx + .5, hov[1] * T - cy + .5, T - 1, T - 1); }
    if ((mode === 'moved' || mode === 'atk') && sel) for (const v of C.targets(S, sel)) if (v !== tgt) mark(v, tick % 40 < 20 ? '#ff7b4a' : '#ffd0a0');
    fx = fx.filter(f => { f.t += 1 / 60; if (f.t < 0) return true; f.d(f.t, cx, cy); return f.t < f.n; });
    if (S.stage.theme === 'snow' && !calm) { mg.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { const x = ((i * 97 + tick * (.25 + i % 3 * .12) - cx) % VW + VW) % VW, y = ((i * 53 + tick * (.5 + i % 4 * .14) - cy) % VH + VH) % VH; mg.fillRect(Math.round(x), Math.round(y), i % 5 ? 1 : 2, i % 5 ? 1 : 2); } }
    cam.x = ox; cam.y = oy; if (!$('menu').hidden && sel) beside($('menu'), sel); if (!$('cast').hidden && tgt) beside($('cast'), tgt);
  }
  function aimDraw() {
    const s = D.SKILL[aimK], good = !['foe', 'zone'].includes(s.to) && !s.foe, col = good ? 'rgba(130,205,178,.3)' : 'rgba(232,108,60,.28)', r = C.reachOf(sel, s);
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (C.dist({ x, y }, sel) <= r) tileFill(x, y, col, good ? 'rgba(200,245,220,.6)' : 'rgba(255,196,150,.6)');
    const p = s.to === 'self' ? [sel.x, sel.y] : touch ? aimAt : hov; if (!p) return;
    if (s.to === 'zone' && C.dist({ x: p[0], y: p[1] }, sel) <= s.r) for (let dy = -s.rad; dy <= s.rad; dy++) for (let dx = -s.rad; dx <= s.rad; dx++) if (Math.abs(dx) + Math.abs(dy) <= s.rad) tileFill(p[0] + dx, p[1] + dy, 'rgba(255,214,110,.5)', '#fff3c4');
    for (const v of C.affected(S, sel, aimK, ...p)) { mark(v, good ? '#9be8b8' : '#ff7b4a'); const k = s.pow ? Math.max(1, Math.round(C.spell(S, sel, aimK, v))) : s.hp ? Math.min(s.hp, 10 - v.hp) : 0; if (k) num(mg, k, v.x * T - cam.x + 24, v.y * T - cam.y - 8, s.pow ? '#ffb07a' : '#9be8b8', 2); }
  }
  function edge(c) {
    const r = C.radius(c), X = c.vx ?? c.x, Y = c.vy ?? c.y; mg.fillStyle = tick % 60 < 30 ? '#f7cf74' : '#e0a040';
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > r) continue; const x = Math.round((X + dx) * T - cam.x), y = Math.round((Y + dy) * T - cam.y);
      const out = (a, b) => Math.abs(a) + Math.abs(b) > r; if (out(dx + 1, dy)) mg.fillRect(x + T - 1, y, 2, T); if (out(dx - 1, dy)) mg.fillRect(x - 1, y, 2, T); if (out(dx, dy + 1)) mg.fillRect(x, y + T - 1, T, 2); if (out(dx, dy - 1)) mg.fillRect(x, y - 1, T, 2);
    }
  }
  function mark(u, c) { const x = Math.round(u.x * T - cam.x), y = Math.round(u.y * T - cam.y), o = tick % 30 < 15 ? 0 : 1; mg.fillStyle = c; for (const [a, b, p, q] of [[0, 0, 1, 1], [31, 0, -1, 1], [0, 31, 1, -1], [31, 31, -1, -1]]) { const X = x + a - p * o, Y = y + b - q * o; mg.fillRect(p > 0 ? X : X - 8, q > 0 ? Y : Y - 1, 9, 2); mg.fillRect(p > 0 ? X : X - 1, q > 0 ? Y : Y - 8, 2, 9); } }
  function unit(u) {
    const x = Math.round((u.vx ?? u.x) * T - cam.x), y = Math.round((u.vy ?? u.y) * T - cam.y); if (x < -60 || y < -60 || x > VW + 20 || y > VH + 40) return;
    const mv = u.vx != null, sea = (S.map[Math.round(u.vy ?? u.y)] || '')[Math.round(u.vx ?? u.x)] === 'w'; let s = A.unit({ cls: u.cls, team: u.nat, lead: u.isCmd ? u.who : null, pose: mv && !sea ? 'run' : 'idle', f: mv ? tick / 18 % 1 : (tick / 60 + (u.x * 3 + u.y) * .13) % 1 });
    if (u.done && u.side === S.side && !mv) s = dim(s);
    mg.fillStyle = 'rgba(24,20,38,.36)'; mg.beginPath(); mg.ellipse(x + 16, y + 28, 11, 4, 0, 0, 7); mg.fill();
    if (u.isCmd) { mg.strokeStyle = A.TEAM[u.nat].l; mg.lineWidth = 2; mg.beginPath(); mg.ellipse(x + 16, y + 28, 14, 5, 0, 0, 7); mg.stroke(); }
    const L = u.left ?? (u.side === 'E'), yy = y - 4 - (sea ? 6 + Math.round(Math.sin(tick / 26 + u.x) * 1) : 0); if (L) { mg.save(); mg.translate(x + 40, yy); mg.scale(-1, 1); mg.drawImage(s, 0, 0); mg.restore(); } else mg.drawImage(s, x - 8, yy);
    if (sea) { const b = A.boat(u.nat), by = y + 15 + Math.round(Math.sin(tick / 26 + u.x) * 1); if (L) { mg.save(); mg.translate(x + 37, by); mg.scale(-1, 1); mg.drawImage(b, 0, 0); mg.restore(); } else mg.drawImage(b, x - 5, by); }
    if (u.hp < 10) num(mg, u.hp, x + 33, y + 21, u.hp > 6 ? '#fff' : u.hp > 3 ? '#ffd76a' : '#ff8a6a', 2);
    if (!u.isCmd && C.stats(S, u).lit) { mg.fillStyle = '#1b1a26'; mg.fillRect(x + 1, y + 24, 5, 6); mg.fillStyle = '#f7cf74'; mg.fillRect(x + 2, y + 25, 3, 3); mg.fillStyle = '#c98637'; mg.fillRect(x + 1, y + 28, 5, 1); }
    if (u.deb && u.hp > 0) { const c = u.deb.mute ? '#c08be0' : u.deb.slow ? '#8fd3f2' : '#e0a060', b = tick % 40 < 20 ? 0 : 1; mg.fillStyle = '#1b1a26'; mg.fillRect(x + 23, y - 1 + b, 7, 7); mg.fillStyle = c; mg.fillRect(x + 24, y + b, 5, 2); mg.fillRect(x + 25, y + 2 + b, 3, 2); mg.fillRect(x + 26, y + 4 + b, 1, 1); }
    if (u.bufA || u.bufD) { mg.fillStyle = u.bufA ? '#ff7b4a' : '#82cdb2'; const b = tick % 20 < 10 ? 0 : 1; mg.fillRect(x + 3, y + 2 - b, 5, 2); mg.fillRect(x + 4, y - b, 3, 2); }
  }
  const pop = (x, y, txt, c) => fx.push({ t: 0, n: .9, d: (t, a, b) => num(mg, txt, x * T + 24 - a, y * T - 2 - t * 18 - b, c, 2) });
  function ringFx(c, col = '#f7cf74') { const r = C.radius(c); for (let i = 0; i < 3; i++) fx.push({ t: -i * .22, n: 1, d: (t, a, b) => { mg.fillStyle = col; const q = t * (r + .8) * T; for (let k = 0; k < 90; k++) { const an = k / 90 * 6.283; mg.fillRect(Math.round(c.x * T + 16 + Math.cos(an) * q - a), Math.round(c.y * T + 10 + Math.sin(an) * q * .8 - b), t > .7 ? 1 : 2, 2); } } }); }
  function poof(u) { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; fx.push({ t: 0, n: .5, d: (t, x, y) => { mg.fillStyle = i % 2 ? '#fff3d3' : '#c9b690'; const s = Math.ceil(5 * (1 - t * 1.8)); if (s > 0) mg.fillRect(Math.round(u.x * T + 16 + Math.cos(a) * t * 40 - x), Math.round(u.y * T + 16 + Math.sin(a) * t * 30 - y), s, s); } }); } }

  // ── 정보 패널 ─────────────────────────────
  function info(u, acts = []) {
    const el = $('info'); el.innerHTML = ''; if (!u) { el.innerHTML = `<div class="tx"><p>${busy ? (S && S.side === 'E' ? '적의 움직임을 지켜보는 중' : '') : '내 부대를 누르고 갈 곳을 고르면 바로 옆에 명령이 뜹니다. 금색 선 안쪽이 북소리가 닿는 범위입니다. 오른쪽 클릭은 취소입니다.'}</p></div>`; }
    else {
      put(el, face1(u)); const s = C.stats(S, u), i = C.info(u), t = C.ter(S, u.x, u.y), c = C.cmdOf(S, u), d = document.createElement('div'); d.className = 'tx';
      d.innerHTML = `<h3>${uname(u)}<span>${u.isCmd ? D.CLASS[u.cls].n + ' Lv' + u.lvl : (c.name || D.WHO[c.who].n) + '의 부대'}</span></h3><div class="st"><span>병력 <b>${u.hp}/10</b></span><span>공격 <b>${s.at}${s.A ? (s.A > 0 ? '+' : '') + s.A : ''}</b></span><span>방어 <b>${s.df}${s.D ? (s.D > 0 ? '+' : '') + s.D : ''}</b></span><span>이동 <b>${i.mv}</b></span><span>${t.n} <b>방어 ${t.def}%</b></span>${u.isCmd && u.side === 'P' ? `<span>경험 <b>${u.xp}/${C.need(u)}</b></span><span>책략치 <b>${u.mp}/${C.maxMp(u)}</b></span>` : ''}${!u.isCmd && c.hp > 0 && !s.lit ? `<span class="wa">${u.deb && u.deb.mute ? '허보에 속음' : '북소리가 닿지 않음'}</span>` : ''}${u.deb && u.deb.slow ? `<span class="wa">이동 −${u.deb.slow}</span>` : ''}${u.deb && u.deb.A ? `<span class="wa">공격 ${u.deb.A}</span>` : ''}${u.isCmd && C.skillsOf(u).length ? `<span>책략 <b>${C.skillsOf(u).map(k => D.SKILL[k].n).join(' · ')}</b></span>` : ''}</div>`; el.append(d);
    }
    const b = document.createElement('div'); b.id = 'acts'; for (const [n, f, k, dis] of acts) { const q = document.createElement('button'); q.textContent = n; q.className = k || ''; q.disabled = !!dis; q.onclick = f; b.append(q); } el.append(b);
  }
  function hud() { $('ttl').firstChild.textContent = `${S.stage.no}화 ${S.stage.title}`; $('sub').textContent = `${S.stage.year} ${S.stage.place} · ${S.turn}턴 · ${{ P: '아군', A: '우군', E: '적군' }[S.side]} 차례`; for (const i of ['bEnd', 'bNext', 'bGoal']) $(i).disabled = busy; }
  async function note(h, p, ms = 900) { const n = $('note'); n.innerHTML = `<h2>${h}</h2>${p ? `<p>${p}</p>` : ''}`; n.hidden = false; await wait(ms); n.hidden = true; }

  // ── 대화 ─────────────────────────────
  async function say(lines) { // 대화 사이에 { duel } 이 있으면 끊어서 보여 준다
    let cur = []; for (const l of [...lines, null]) { if (Array.isArray(l)) { cur.push(l); continue; } if (cur.length) await talkBox(cur); cur = []; if (l && l.duel) await duel(l.duel); }
  }
  function talkBox(lines) {
    return new Promise(done => {
      const el = $('say'); let i = 0; el.hidden = false;
      const show = () => {
        if (i >= lines.length) { el.hidden = true; removeEventListener('keydown', key); return done(); }
        const [w, t] = lines[i++]; el.innerHTML = `<button class="k dk">건너뛰기</button><div class="pap">${w === 'none' ? '' : face(w)}<div>${w === 'none' ? '' : `<h3>${D.WHO[w].n}</h3>`}<p>${t}</p></div></div>`; fill(el); sfx.pick();
        el.querySelector('.k').onclick = e => { e.stopPropagation(); i = lines.length; show(); };
      };
      const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } if (e.key === 'Escape') { i = lines.length; show(); } };
      el.onclick = show; addEventListener('keydown', key); show();
    });
  }

  // ── 전투 연출 ─────────────────────────────
  function cutin(a, d, res) {
    return new Promise(done => {
      const L = a.side !== 'E' ? a : d, Rr = L === a ? d : a, f = res.f, aL = L === a, el = $('fight'), g = $('fc').getContext('2d'), sp = anim === 2 || calm ? 2.6 : 1;
      const st = { L: { u: L, hp: aL ? res.a0 : res.d0, kill: aL ? res.killA : res.killD, s: aL ? f.a : f.d }, R: { u: Rr, hp: aL ? res.d0 : res.a0, kill: aL ? res.killD : res.killA, s: aL ? f.d : f.a } };
      const back = A.backdrop(S.stage.theme, S.map[L.y][L.x], S.map[Rr.y][Rr.x], S.cap), rng = f.range > 1;
      const col = (o, r) => `<div class="${r}"><div>${uname(o.u)}${o.u.isCmd ? '' : ' 부대'}</div><div>공격 ${o.s.at}<span class="up">${o.s.A ? (o.s.A > 0 ? '+' : '') + o.s.A : ''}</span> 방어 ${o.s.df}<span class="up">${o.s.D ? '+' + o.s.D : ''}</span></div><div>지형 ${o.s.ter}%${o.s.adv ? ' · <span class="up">상성 유리</span>' : ''}</div></div>`;
      $('fp').innerHTML = `<div id="f1"></div><div>${col(st.L, 'l')}</div><div class="n"><span id="nL">${st.L.hp}</span> : <span id="nR">${st.R.hp}</span></div><div>${col(st.R, 'r')}</div><div id="f2"></div>`; put($('f1'), face1(L)); put($('f2'), face1(Rr)); el.hidden = false;
      const mk = (o, dir) => { // 병력 1 = 병사 1명, 지휘관은 혼자 선다
        const cmd = o.u.isCmd, n = cmd ? 1 : o.hp, m = [];
        for (let i = 0; i < n; i++) { const row = i % 3, cl = Math.floor(i / 3), x = cmd ? 104 : 128 - cl * 27 - row * 9 - (i * 7 % 5), y = cmd ? 122 : 90 + row * 21 + (i * 5 % 4); m.push({ hx: dir > 0 ? x : 384 - x, hy: y, dir, cmd, z: cmd ? 58 : 38, r: Math.random(), dead: null }); }
        o.m = m; o.dir = dir;
        const v = [...m].sort(() => Math.random() - .5); o.ev = []; for (let i = 0; i < o.kill; i++) o.ev.push({ m: cmd ? m[0] : v[i], k: (i + .5) / o.kill, last: cmd && i === o.kill - 1 && o.hp - o.kill <= 0 });
      };
      mk(st.L, 1); mk(st.R, -1);
      const aS = aL ? st.L : st.R, dS = aL ? st.R : st.L, bowD = rng && f.canCounter, E = rng ? { a: .5, b: 1.15, c: 1.55, d: bowD ? 2.7 : 1.75, z: bowD ? 3.3 : 2.4 } : { a: .45, b: .95, c: 2.0, d: 2.45, z: 3.05 };
      el.f = 0; const parts = []; let t = 0, last = performance.now(), shake = 0, over = false, clash = 0;
      const hitAt = (o) => rng ? (o === dS ? [E.b, E.c] : [E.b + 1.1, E.c + 1.1]) : [E.b + .05, E.c - .15];
      const fin = () => { if (over) return; over = true; el.hidden = true; el.onclick = null; removeEventListener('keydown', kd); done(); }; const kd = e => { if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); fin(); } }; el.onclick = fin; addEventListener('keydown', kd);
      const frame = now => {
        if (over) return; const dt = Math.min(.05, (now - last) / 1000) * sp; last = now; t += dt; shake = Math.max(0, shake - dt * 14);
        g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, Math.round((Math.random() - .5) * shake), Math.round((Math.random() - .5) * shake)); g.drawImage(back, 0, 0);
        const all = [];
        for (const o of [st.L, st.R]) {
          const [h0, h1] = hitAt(o);
          for (const e of o.ev) if (!e.done && t > h0 + (h1 - h0) * e.k) {
            e.done = true; o.hp--; $(o === st.L ? 'nL' : 'nR').textContent = Math.max(0, o.hp); sfx.hit(); shake = 3; if (!e.m.cmd || e.last) { e.m.dead = t; if (e.last) sfx.fall(); } e.m.fl = t;
            const x = pos(o, e.m).x; for (let i = 0; i < 7; i++) parts.push({ x, y: e.m.hy - 18, vx: (Math.random() - .5) * 150, vy: -Math.random() * 110, t: .35, c: i % 2 ? '#fff6cf' : '#f7a94a' });
          }
          for (const m of o.m) all.push([m.hy, o, m]);
        }
        if (!rng && t > E.b && t < E.c && t - clash > .16) { clash = t; sfx.step(); const x = 192 + (Math.random() - .5) * 60, y = 70 + Math.random() * 60; for (let i = 0; i < 4; i++) parts.push({ x, y, vx: (Math.random() - .5) * 120, vy: -Math.random() * 90, t: .2, c: '#fff6cf' }); }
        function pos(o, m) {
          const off = Math.max(0, 1 - t / .38) * -150 * o.dir; if (rng) return { x: m.hx + off, y: m.hy, p: (o === aS || bowD) ? (t > .3 && t < E.d ? 'atk' : 'idle') : 'idle' };
          const mid = 192 - o.dir * (m.cmd ? 26 : 12 + m.r * 34), k = t < E.a ? 0 : t < E.b ? ((t - E.a) / (E.b - E.a)) ** 1.6 : t < E.c ? 1 : t < E.d ? 1 - (t - E.c) / (E.d - E.c) : 0;
          return { x: m.hx + off + (mid - m.hx) * k + (k === 1 ? Math.sin(t * 22 + m.r * 9) * 5 : 0), y: m.hy - (t > E.c && t < E.d ? Math.sin((t - E.c) / (E.d - E.c) * Math.PI) * 16 : 0), p: t < .38 || (t > E.a && t < E.b) ? 'run' : k === 1 ? (Math.sin(t * 16 + m.r * 20) > 0 ? 'atk' : 'idle') : 'idle' };
        }
        all.sort((p, q) => p[0] - q[0]);
        for (const [, o, m] of all) {
          const p = pos(o, m); let y = p.y, x = p.x, ps = p.p, al = 1; if (m.dead != null) { const q = t - m.dead; if (q > .75) continue; if (m.dx == null) m.dx = x; x = m.dx - o.dir * q * 95; y -= Math.max(0, 170 * q - 330 * q * q); ps = 'hurt'; al = q > .5 ? (Math.floor(q * 40) % 2 ? .25 : .9) : 1; }
          const sea = S.map[o.u.y][o.u.x] === 'w'; if (sea && m.dead == null) y -= 7 + Math.sin(t * 4 + m.r * 6) * 1.5;
          const s = A.unit({ cls: o.u.cls, team: o.u.nat, lead: o.u.isCmd ? o.u.who : null, pose: sea && ps === 'run' ? 'idle' : ps, f: ps === 'run' ? (t * 3.4 + m.r) % 1   : m.r, size: m.z });
          const off = m.z * .25, wd = m.z; g.globalAlpha = .34; g.fillStyle = '#1b1a26'; g.beginPath(); g.ellipse(Math.round(x), p.y - 1, wd * .32, 3.4, 0, 0, 7); g.fill(); g.globalAlpha = al; if (m.fl != null && t - m.fl < .12 && m.cmd) x -= o.dir * 5;
          g.save(); g.translate(Math.round(x), Math.round(y - m.z * .97)); if (o.dir < 0) g.scale(-1, 1); g.drawImage(s, Math.round(-m.z / 2 - off), 0); g.restore(); if (sea && m.dead == null) { const b = A.boat(o.u.nat), k = m.z / 34; g.save(); g.translate(Math.round(x), Math.round(y - 11 * k)); if (o.dir < 0) g.scale(-1, 1); g.drawImage(b, Math.round(-21 * k), 0, Math.round(42 * k), Math.round(17 * k)); g.restore(); } g.globalAlpha = 1;
        }
        if (res.spell) { if (t > .95 && !el.f) { el.f = 1; sfx.fire(); } if (t > .45 && t < 1.1) { const q = (t - .45) / .55, x = (aL ? 104 : 280) + (aL ? 1 : -1) * 170 * Math.min(1, q), y = 84 - Math.sin(Math.min(1, q) * Math.PI) * 40; flame(g, Math.round(x), Math.round(y + 8), 7, 20, t, 1); } if (t > 1 && t < 2.35) { const p = Math.min(1, (t - 1) * 5) * Math.min(1, (2.35 - t) * 4); [[-62, 92, 30], [40, 90, 34], [-20, 106, 44], [66, 112, 38], [-48, 126, 46], [10, 130, 54], [54, 136, 44]].forEach(([dx, y, h], i) => flame(g, (aL ? 288 : 96) + dx, y, 15, Math.round(h * p), t, i * 1.9)); } }
        else if (rng) for (const [o, t0, n] of [[aS, .72, aS.u.isCmd ? 5 : Math.max(3, aS.u.hp)], ...(bowD ? [[dS, 1.82, Math.max(3, dS.u.hp)]] : [])]) for (let i = 0; i < n; i++) { const q = (t - t0 - i * .035) / .5; if (q < 0 || q > 1) continue; if (i === 0 && !o.sh) { o.sh = 1; sfx.shot(); } const x0 = o.dir > 0 ? 110 - i * 5 : 274 + i * 5, x1 = o.dir > 0 ? 270 + i * 7 : 114 - i * 7, y0 = 76 + i % 3 * 20, x = x0 + (x1 - x0) * q, y = y0 - Math.sin(q * Math.PI) * 46, sl = -Math.cos(q * Math.PI) * 5 * 1; g.strokeStyle = '#1b1a26'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - o.dir * 7, y - sl * 1); g.lineTo(x + o.dir * 6, y + sl); g.stroke(); g.strokeStyle = '#fff3d3'; g.lineWidth = 1; g.stroke(); }
        for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; if (p.t > 0) { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); } }
        if (t > E.z) return fin(); requestAnimationFrame(frame);
      }; requestAnimationFrame(frame);
    });
  }

  // ── 행동 실행 ─────────────────────────────
  async function walk(u, path) {
    if (path.length < 2) return; const v = anim === 0 ? .34 : anim === 2 || S.side !== 'P' ? .2 : .15;
    for (let i = 1; i < path.length; i++) { const [a, b] = path[i - 1], [x, y] = path[i]; if (x !== a) u.left = x < a; sfx.step(); for (let k = 0; k < 1; k += v) { u.vx = a + (x - a) * k; u.vy = b + (y - b) * k; await new Promise(r => requestAnimationFrame(r)); } }
    [u.x, u.y] = path[path.length - 1]; delete u.vx; delete u.vy;
  }
  async function battle(a, d) {
    const res = C.fight(S, a, d); a.left = d.x < a.x || (d.x === a.x && a.left); d.left = a.x < d.x || (a.x === d.x && d.left);
    const see = anim && (a.side !== 'A' && d.side !== 'A' || anim === 1);
    const h = [a.hp, d.hp, res.gone.map(i => [i, C.byId(S, i)])]; const hide = h[2].map(([, u]) => u);
    if (see) { await cutin(a, d, res); } else { sfx.hit(); await wait(140); }
    if (res.killD) pop(d.x, d.y, res.killD, '#ffb07a'); if (res.killA) pop(a.x, a.y, res.killA, '#ff8a6a'); hide.forEach(poof); if (hide.some(u => u.isCmd)) sfx.fall();
    await wait(see ? 260 : 380); await levels(res);
  }
  function flame(g, x, y, w, h, t, s) { // 도트 불꽃
    for (let dx = -w; dx <= w; dx++) { const e = 1 - (dx / w) ** 2, k = h * e * (.66 + .34 * Math.sin(t * 17 + dx * 1.3 + s) * Math.sin(t * 11 + s * 3 + dx * .7)); for (const [c, m] of [['#8e2a22', 1.06], ['#e2582a', .84], ['#ffb03c', .55], ['#fff0b8', .26]]) if (Math.abs(dx) / w < m + .1) { const q = Math.round(k * m); g.fillStyle = c; if (q > 0) g.fillRect(x + dx, y - q, 1, q); } }
  }
  const WAVE = A.px(26, 26, g => { const t = A.T(g); t.p([[1, 25], [2, 12, 10, 5], [18, 0, 23, 6], [17, 6, 17, 11], [22, 14, 25, 25]], '#3f86a8'); t.p([[3, 25], [4, 14, 11, 7], [16, 4, 19, 5], [12, 9, 12, 25]], '#8fd0e0'); t.p([[9, 6], [17, 0, 24, 5], [18, 5, 16, 9], [13, 6, 9, 6]], '#f0fbf8'); });
  const ROCK = A.px(20, 18, g => { const t = A.T(g); t.p([[2, 16], [4, 6], [11, 2], [18, 9], [17, 16]], '#a57a50'); t.p([[2, 16], [4, 6], [11, 2], [9, 10]], '#d9a970'); t.p([[13, 9], [18, 9], [17, 16], [11, 16]], '#6b4a34'); });
  const at2 = (x, y, a, b) => [Math.round(x * T + 16 - a), Math.round(y * T + 28 - b)];
  async function spellFx(s, c, x, y, us) {
    const tiles = us.map(u => [u.x, u.y]), go = (t0, n, f) => fx.push({ t: -t0, n, d: f }), zone = []; if (s.to === 'zone') for (let dy = -s.rad; dy <= s.rad; dy++) for (let dx = -s.rad; dx <= s.rad; dx++) if (Math.abs(dx) + Math.abs(dy) <= s.rad && S.map[y + dy] && S.map[y + dy][x + dx]) zone.push([x + dx, y + dy]);
    if (s.fx === 'fire') { sfx.fire(); for (const [a, b] of tiles) go(0, .9, (t, i, j) => { const [X, Y] = at2(a, b, i, j); flame(mg, X, Y, 13, Math.round(34 * Math.min(1, t * 6) * Math.min(1, (.9 - t) * 5)), t, a); }); await wait(850); }
    if (s.fx === 'meteor') { zone.forEach(([a, b], k) => { const d = k * .11; go(d, .42, (t, i, j) => { const [X, Y] = at2(a, b, i, j), q = 1 - t / .42; for (let m = 4; m >= 0; m--) flame(mg, Math.round(X + (q + m * .05) * 120), Math.round(Y - (q + m * .05) * 190), 9 - m, 18 - m * 2, t, m); }); go(d + .42, .8, (t, i, j) => { if (t < .04) shake = 7; const [X, Y] = at2(a, b, i, j); flame(mg, X, Y, 14, Math.round(38 * Math.min(1, t * 9) * Math.min(1, (.8 - t) * 4)), t, a * 2 + b); }); setTimeout(() => sfx.fire(), (d + .4) * 1000); }); await wait(1750); }
    if (s.fx === 'water') { sfx.water(); go(0, 1.3, t => { mg.fillStyle = `rgba(38,96,140,${.3 * Math.min(1, t * 5) * Math.min(1, (1.3 - t) * 4)})`; mg.fillRect(0, 0, VW, VH); }); zone.forEach(([a, b], k) => { for (let m = 0; m < 3; m++) go(.1 + (a - x + 2) * .12 + m * .07, .8, (t, i, j) => { const [X, Y] = at2(a, b, i, j), h = Math.round(26 * Math.sin(Math.min(1, t / .8) * Math.PI)); if (h > 1) mg.drawImage(WAVE, 0, 0, 26, h, Math.round(X - 22 + m * 9 + t * 16), Y - h + 2, 26, h); }); }); await wait(1450); }
    if (s.fx === 'quake') { sfx.quake(); shake = 16; ringFx(c, '#d9a970'); for (const [a, b] of tiles) for (let m = 0; m < 4; m++) go(.1 + m * .05, .7, (t, i, j) => { const [X, Y] = at2(a, b, i, j); mg.drawImage(ROCK, X - 10 + (m - 1.5) * 11, Math.round(Y - 14 - Math.sin(t / .7 * Math.PI) * (20 + m * 5))); }); await wait(500); shake = 10; await wait(450); }
    if (s.fx === 'hush') { sfx.hush(); for (const [a, b] of tiles) for (let m = 0; m < 4; m++) go(m * .16, .7, (t, i, j) => { const [X, Y] = at2(a, b, i, j); mg.fillStyle = m % 2 ? '#c08be0' : '#6d4a94'; const r = 34 * (1 - t / .7); for (let k = 0; k < 40; k++) if ((k + m) % 5) { const an = k / 40 * 6.28 + t * 5, q = r + Math.sin(k * 2.4) * 3; mg.fillRect(Math.round(X + Math.cos(an) * q), Math.round(Y - 14 + Math.sin(an) * q * .8), 2, 2); } }); await wait(1150); }
    if (s.fx === 'roar') { sfx.roar(); shake = 6; const d = tiles[0] || [c.x, c.y], an = Math.atan2(d[1] - c.y, d[0] - c.x); for (let m = 0; m < 4; m++) go(m * .09, .45, (t, i, j) => { const [X, Y] = at2(c.x, c.y, i, j); mg.fillStyle = m % 2 ? '#fff3c4' : '#ff9d5a'; const r = 14 + t * 130; for (let k = -9; k <= 9; k++) { const q = an + k * .055; mg.fillRect(Math.round(X + Math.cos(q) * r), Math.round(Y - 12 + Math.sin(q) * r), 3, 2); } }); await wait(750); }
    if (s.fx === 'heal' || s.fx === 'echo') { s.fx === 'heal' ? sfx.drum() : sfx.echo(); if (s.to === 'self') ringFx(c, '#9be8b8'); else if (s.fx === 'echo') { ringFx(c, '#f7cf74'); } for (const [a, b] of tiles) for (let m = 0; m < 10; m++) go(.15 + m * .05, .7, (t, i, j) => { const [X, Y] = at2(a, b, i, j); mg.fillStyle = s.fx === 'echo' ? (m % 2 ? '#f7cf74' : '#fff3c4') : m % 2 ? '#9be8b8' : '#eafff0'; const px_ = X - 12 + (m * 7) % 25, py = Math.round(Y - t * 42); mg.fillRect(px_, py - 2, 1, 5); mg.fillRect(px_ - 2, py, 5, 1); }); await wait(1100); }
    if (s.fx === 'ward' || s.fx === 'charge') { const w = s.fx === 'ward'; sfx.drum(); ringFx(c, w ? '#82cdb2' : '#ff9d5a'); for (const [a, b] of tiles) go(.3, .8, (t, i, j) => { const [X, Y] = at2(a, b, i, j); if (w) { mg.strokeStyle = tick % 6 < 3 ? '#eafff0' : '#82cdb2'; mg.lineWidth = 2; mg.beginPath(); mg.ellipse(X, Y - 12, 15, 18 * Math.min(1, t * 5), 0, 0, 7); mg.stroke(); } else flame(mg, X, Y + 2, 12, Math.round(16 * Math.min(1, (.8 - t) * 4)), t, a); }); await wait(1150); }
  }
  async function doCast(c, id, x = c.x, y = c.y) {
    const s = D.SKILL[id], us = C.affected(S, c, id, x, y), n = $('note'); aim((x + c.x) * 16 + 16, (y + c.y) * 16 + 16); c.left = x < c.x || (x === c.x && c.left);
    n.innerHTML = `<div class="hd">${face(c.who)}<div><h2>${s.n}</h2><p>${uname(c)}</p></div></div>`; fill(n); n.hidden = false; await wait(anim === 1 ? 520 : 260); n.hidden = true;
    let r; if (s.scene && anim && us.length === 1) { r = C.cast(S, c, id, x, y); const h = r.hits[0], u = h.u, f = (q, st, t) => ({ at: st.at, A: st.A, df: st.df, D: st.D, ter: t, adv: false }); await cutin(c, u, { spell: s, a0: c.hp, d0: h.h0, killA: 0, killD: h.k, f: { range: 2, canCounter: false, a: f(c, C.stats(S, c), C.ter(S, c.x, c.y).def), d: f(u, C.stats(S, u), C.ter(S, u.x, u.y).def) } }); }
    else { await spellFx(s, c, x, y, us); r = C.cast(S, c, id, x, y); }
    for (const h of r.hits) if (h.k) pop(h.u.x, h.u.y, h.k, s.pow ? '#ffb07a' : '#9be8b8'); const dead = r.gone.map(i => C.byId(S, i)); dead.forEach(poof); if (dead.length) sfx.fall(); await wait(520); await levels(r);
  }
  async function levels(r) {
    for (const id of r.ups) { const c = C.byId(S, id); if (c.hp <= 0) continue; const l = (r.learn || []).find(q => q[0] === id); sfx.up(); look(c); ringFx(c, '#82cdb2'); await note(`${uname(c)} 레벨 ${c.lvl}`, l ? `새 책략 「${D.SKILL[l[1]].n}」을 익혔습니다` : '부대의 공격과 방어도 함께 오릅니다', l ? 1500 : 900); }
  }
  async function duel([p, q]) { // 일기토: 병력은 줄지 않는 연출
    const a = C.byId(S, p), b = C.byId(S, q); look(a); await note('일기토', `${uname(a)} 대 ${uname(b)}`, 1200); sfx.drum(4);
    for (const [x, y] of [[a, b], [b, a]]) { const f = C.forecast(S, x, y); await cutin(x, y, { f: { ...f, range: 1, canCounter: true }, a0: x.hp, d0: y.hp, killA: 0, killD: 0, gone: [], ups: [] }); }
  }
  async function rocks(id) { // 복병: 화살과 바위가 쏟아진다
    const u = C.byId(S, id) || S.units[0]; look(u); await wait(500); sfx.shot(); for (let k = 0; k < 26; k++) fx.push({ t: -k * .035, n: .45, d: (t, a, b) => { const X = u.x * T + 16 - a + (k * 37 % 90) - 45 + (1 - t / .45) * 90, Y = u.y * T + 16 - b + (k * 23 % 60) - 30 - (1 - t / .45) * 150; mg.strokeStyle = INKC; mg.lineWidth = 3; mg.beginPath(); mg.moveTo(X, Y); mg.lineTo(X + 5, Y - 9); mg.stroke(); mg.strokeStyle = '#fff3d3'; mg.lineWidth = 1; mg.stroke(); } });
    await wait(700); sfx.quake(); shake = 14; for (let k = 0; k < 12; k++) fx.push({ t: -k * .06, n: .6, d: (t, a, b) => mg.drawImage(ROCK, Math.round(u.x * T + (k * 41 % 80) - 34 - a), Math.round(u.y * T + 6 - b - (1 - t / .6) * 170)) }); await wait(1300);
  }
  const INKC = '#1b1a26';
  async function fire(when) {
    for (const d of C.events(S, when)) {
      if (d.unit) { look(d.unit); sfx.drum(3); ringFx(d.unit, A.TEAM[d.unit.nat].l); await wait(800); }
      if (d.trap) await rocks(d.trap);
      if (d.leave) { for (const u of d.units) poof(u); look(d.units[0] || S.units[0]); await wait(500); }
      if (d.fall) { const f = { x: d.at[0], y: d.at[1] }; look(f); poof(f); sfx.fall(); await wait(900); hud(); }
      if (d.gold) { sfx.up(); await note(`군자금 +${d.gold}`, '', 900); }
      if (d.goal) { hud(); await note('목표가 바뀌었습니다', d.goal.goal, 1900); }
      if (d.say) await say(d.say);
    }
  }
  async function settle() { for (const v of C.live(S)) if (S.map[v.y][v.x] === 'C' && v.done) S.cap = v.nat; await fire('after'); return C.judge(S); }

  async function autoRun(side, filter, md) {
    let a, n = 0; while (!S.over && (a = C.nextAI(S, side, filter, md)) && n++ < 120) {
      const u = a.u; if (a.skill) { look(u); await wait(200); await doCast(u, a.skill.id, a.skill.x, a.skill.y); if (await settle()) return; continue; }
      const mv = a.to[0] !== u.x || a.to[1] !== u.y; if (mv || a.target) { look(u); if (side !== 'P') await wait(anim === 1 ? 170 : 60); }
      if (mv) { const p = C.pathTo(C.reach(S, u), ...a.to); await walk(u, p); } u.done = true; if (a.target) { const d = C.byId(S, a.target); tgt = d; await wait(anim === 1 ? 260 : 90); tgt = null; await battle(u, d); } if (await settle()) return;
    }
  }
  async function phase(side) {
    const healed = C.startPhase(S, side); sel = null; R = null; mode = 'idle'; busy = true; info(null); hud();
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
    busy = true; hud(); const win = S.over === 'win'; if (!win) { sfx.fall(); await note('패배', S.stage.lose, 1500); return lose(); }
    sfx.up(); sfx.drum(4); await note('승리', S.goal, 1700); const o = S.stage.outro;
    await say(Array.isArray(o) ? o : [...(S.flags.taishi ? o.taishi : o.base), ...o.end]); won();
  }

  // ── 입력 ─────────────────────────────
  function clear() { sel = null; R = null; mode = 'idle'; tgt = null; back = null; aimK = null; aimAt = null; shut(); if (!busy) info(null); }
  const shut = () => { $('cast').hidden = true; $('menu').hidden = true; $('desc').hidden = true; tgt = null; };
  const mine = u => u && u.side === 'P' && !u.done;
  function pick(u) { clear(); sel = u; sfx.pick(); R = C.reach(S, u); if (mine(u)) mode = 'pick'; info(u); }
  // 부대 바로 옆에 창을 붙인다. 자리가 없으면 반대편으로 넘긴다.
  function beside(el, u) {
    const z = zoom, V = $('view'), x = (u.x * T - cam.x) * z, y = (u.y * T - cam.y) * z, w = el.offsetWidth, h = el.offsetHeight, W = V.clientWidth, H = V.clientHeight, q = T * z;
    let l = x + q + 12, t = y + q / 2 - h / 2; if (l + w > W - 8) l = x - w - 12; if (l < 8) { l = Math.max(8, Math.min(W - w - 8, x + q / 2 - w / 2)); t = y + q + 14 + h > H ? y - h - 14 : y + q + 14; }
    el.style.left = Math.round(l) + 'px'; el.style.top = Math.round(Math.max(8, Math.min(H - h - 8, t))) + 'px';
  }
  const tell = t => { const d = $('desc'); d.textContent = t || ''; d.hidden = !t; };
  function menu(items) {
    const m = $('menu'); shut(); m.innerHTML = ''; for (const it of items) { const b = document.createElement('button'); b.innerHTML = `<span>${it.n}</span>${it.c != null ? `<i>${it.c}</i>` : ''}`; b.disabled = !!it.off; b.className = it.k || ''; b.onclick = () => { sfx.pick(); it.f(); }; if (it.d) { b.onpointerenter = b.onfocus = () => tell(it.d); } m.append(b); }
    m.hidden = false; beside(m, sel); const f = m.querySelector('button.on:not(:disabled)') || m.querySelector('button:not(:disabled)'); if (f && !touch) f.focus({ preventScroll: true });
  }
  function orders() { // 이동을 마친 뒤의 기본 메뉴
    mode = 'moved'; aimK = null; aimAt = null; R = null; const u = sel, tg = C.targets(S, u), l = [{ n: '공격', off: !tg.length, k: tg.length ? 'on' : '', f: () => { if (tg.length === 1) return forecast(tg[0]); mode = 'atk'; shut(); tell('공격할 적을 고르세요'); } }];
    if (u.isCmd) { const k = C.skillsOf(u); l.push({ n: '책략', c: u.mp, off: !k.length, f: skills }); const tr = C.troopsOf(S, u).filter(t => !t.done); l.push({ n: '부대 명령', off: !tr.length, f: () => menu([{ n: '돌격', d: '남은 부대가 알아서 가까운 적을 공격합니다', f: () => troops('near') }, { n: '집결', d: '남은 부대가 지휘관 곁으로 모입니다', f: () => troops('rally') }, { n: '돌아가기', k: 'dk', f: orders }]) }); }
    l.push({ n: '대기', k: tg.length ? '' : 'on', f: () => run(async () => { sel.done = true; clear(); }) }); l.push({ n: '취소', k: 'dk', f: cancel }); info(u); menu(l);
  }
  function skills() { const u = sel; menu([...C.skillsOf(u).map(k => { const s = D.SKILL[k]; return { n: s.n, c: s.c, d: s.d, off: u.mp < s.c, f: () => aiming(k) }; }), { n: '돌아가기', k: 'dk', f: orders }]); tell(`책략치 ${u.mp}/${C.maxMp(u)} — 매 턴 2씩 차오릅니다`); mode = 'skill'; }
  function aiming(k) {
    const s = D.SKILL[k]; aimK = k; aimAt = null; mode = 'aim'; shut();
    if (s.to === 'self') { const n = C.affected(S, sel, k, sel.x, sel.y).length; menu([{ n: '울린다', k: 'on', off: !n, f: () => fireSkill(sel.x, sel.y) }, { n: '돌아가기', k: 'dk', f: skills }]); mode = 'aim'; aimK = k; return tell(n ? s.d : '범위 안에 대상이 없습니다'); }
    tell(`${s.d}. ${touch ? '대상을 누르고, 한 번 더 누르면 사용합니다' : '대상을 고르세요'}`);
  }
  const fireSkill = (x, y) => run(async () => { const c = sel, k = aimK; clear(); await doCast(c, k, x, y); });
  async function troops(md) { const c = sel; busy = true; hud(); shut(); mode = 'idle'; await autoRun('P', t => t.cmd === c.id, md); back = null; busy = false; hud(); if (S.over) return finish(); if (c.hp <= 0 || c.done) return clear(); sel = c; orders(); }
  function cancel() {
    if (busy) return; if (mode === 'aim') return skills(); if (mode === 'skill' || mode === 'atk' || !$('cast').hidden) return orders();
    if (mode === 'moved') { if (back) [sel.x, sel.y] = back; return pick(sel); } clear();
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
    if (u) pick(u); else { clear(); const t = S.map[y] && D.TERRAIN[S.map[y][x]]; if (t) { info(null); $('info').querySelector('p').textContent = t.def || t.foot < 9 ? `${t.n} — 방어 ${t.def}%, 이동 비용 보병 ${t.foot > 9 ? '불가' : t.foot} · 기병 ${t.horse > 9 ? '불가' : t.horse}` : `${t.n} — ${t.wall ? '지나갈 수 없습니다' : '올빼미병만 건널 수 있습니다'}`; } }
  }
  let dr = null; const at = e => { const r = mc.getBoundingClientRect(); return [(e.clientX - r.left) / zoom, (e.clientY - r.top) / zoom]; };
  mc.addEventListener('contextmenu', e => e.preventDefault()); $('view').addEventListener('contextmenu', e => { e.preventDefault(); if (S && !busy) cancel(); });
  mc.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; if (e.button) return; const [x, y] = at(e); dr = { x, y, cx: cam.tx, cy: cam.ty, mv: false }; mc.setPointerCapture(e.pointerId); });
  mc.addEventListener('pointermove', e => { const [x, y] = at(e); if (S && e.pointerType === 'mouse') { const a = Math.floor((x + cam.x) / T), b = Math.floor((y + cam.y) / T); hov = a >= 0 && b >= 0 && a < S.w && b < S.h ? [a, b] : null; tip(); } if (dr && S && (dr.mv || Math.hypot(x - dr.x, y - dr.y) > 7)) { dr.mv = true; aim(dr.cx - (x - dr.x) + VW / 2, dr.cy - (y - dr.y) + VH / 2, true); } });
  mc.addEventListener('pointerup', e => { if (dr && !dr.mv && S) { const [x, y] = at(e); tap(Math.floor((x + cam.x) / T), Math.floor((y + cam.y) / T)); } dr = null; }); mc.addEventListener('pointercancel', () => dr = null); mc.addEventListener('pointerleave', () => { hov = null; tip(); });
  function tip() { const el = $('tip'), u = !busy && hov && $('cast').hidden && mode !== 'aim' && C.at(S, ...hov); el.hidden = !u || u === sel; if (el.hidden) return; const c = C.cmdOf(S, u); el.innerHTML = `${uname(u)} <b>${u.hp}/10</b><br>${u.isCmd ? D.CLASS[u.cls].n + ' Lv' + u.lvl : (c.name || D.WHO[c.who].n) + ' 부대'}`; beside(el, u); }
  function next() { if (busy) return; const l = C.live(S).filter(mine); if (!l.length) return; const u = l[(l.indexOf(sel) + 1) % l.length]; pick(u); look(u); }
  $('bEnd').onclick = endTurn; $('bNext').onclick = next; $('bAnim').onclick = e => { anim = (anim + 1) % 3; e.target.textContent = '연출: ' + ['끔', '보통', '빠름'][anim]; }; $('bSnd').onclick = e => { snd = !snd; e.target.textContent = '소리: ' + (snd ? '켬' : '끔'); };
  $('bGoal').onclick = () => { if (!busy) goal(); }; const goal = () => say([['none', `승리: ${S.goal}. 패배: ${S.stage.lose}. 참고: ${S.side2}.`]]);
  addEventListener('keydown', e => { if (!S || !$('scr').hidden || !$('say').hidden || !$('fight').hidden) return; const mn = $('menu'); if (!mn.hidden && ['ArrowUp', 'ArrowDown'].includes(e.key)) { e.preventDefault(); const l = [...mn.querySelectorAll('button:not(:disabled)')], i = l.indexOf(document.activeElement); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); return; } if (e.key === 'Escape') cancel(); if (e.key === 'n' || e.key === 'N') next(); if (e.key === 'e' || e.key === 'E') endTurn(); const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m && e.target === document.body) aim(cam.tx + VW / 2 + m[0] * 64, cam.ty + VH / 2 + m[1] * 64); });
  addEventListener('resize', resize);

  // ── 화면들 ─────────────────────────────
  const page = h => { const s = $('scr'); s.hidden = false; s.innerHTML = h; s.scrollTop = 0; fill(s); return s; };
  const chip = n => `<i class="cp" style="background:${A.TEAM[n].m}"></i>`;
  const towns = () => ['낙양', '장안', '업', '성도', '양양', '건업', '장사', '회계'].map(n => { const [x, y] = A.geo(A.CITY[n]); return `<s style="left:${x / 4.2}%;top:${y / 3.3}%">${n}</s>`; }).join('');
  const pin = ([a, b], n, k = '') => { const [x, y] = A.geo([a, b]); return `<b class="${k}" style="left:${x / 4.2}%;top:${y / 3.3}%">${n}</b>`; };
  function titleScr() {
    S = null; const o = load(), s = page(`<div id="tt"><div class="tb"><h1>붉은 두건</h1><p>손가 삼대, 강동에서 천하까지</p></div><div class="bt"><button class="dk" id="st">전체 이야기</button><button class="dk" id="wh">인물</button>${o ? '<button id="ct">이어하기</button>' : ''}<button class="go" id="nw">새로 시작</button></div></div>`);
    $('tt').prepend(A.title()); $('nw').onclick = () => { G = fresh(); go(); }; if (o) $('ct').onclick = () => { G = o; go(); }; $('st').onclick = storyScr; $('wh').onclick = whoScr;
  }
  const go = () => { save(); ({ brief, hire: () => hire(G.i), adv: advance, map: placeScr, end: endScr }[G.step] || titleScr)(); };

  // 전투 전 설명: 언제, 어디서, 왜 싸우는가
  function brief() {
    const st = D.STAGES[G.i]; page(`<div class="pg"><div class="row"><h2>${st.no}화 ${st.title}</h2><h3>${st.year} · ${st.place}</h3></div><p class="su">${st.act}</p><div class="two"><div id="wm">${towns()}${pin(st.at, st.place)}</div><div class="card pap tx">${st.brief.map(p => `<p>${p}</p>`).join('')}<dl><dt>승리</dt><dd>${st.goal}</dd><dt>패배</dt><dd>${st.lose}</dd><dt>눈여겨볼 것</dt><dd>${st.side}</dd></dl></div></div>
    <h3>상대 장수</h3><div class="ppl">${[...st.units.map(u => u.who || u.id)].map(w => `<div class="card pap hd">${face(w)}<div><h3>${D.WHO[w].n}</h3><p>${D.WHO[w].role}</p></div></div>`).join('')}</div><div class="row"><button class="dk" id="hm">처음 화면</button><button class="go" id="nx">부대 편성</button></div></div>`);
    $('wm').prepend(A.world(st.own || D.OWN[st.id])); $('hm').onclick = titleScr; $('nx').onclick = () => { G.step = 'hire'; go(); };
  }

  const price = k => Math.round(D.TROOP[k].cost * (G.flags.discount ? .7 : 1) / 10) * 10;
  function hire(i) {
    const st = D.STAGES[i], P = st.party.map(id => G.party.find(m => m.id === id)); for (const m of P) m.troops = m.troops.filter(k => D.CLASS[m.cls].hire.includes(k)).slice(0, D.CLASS[m.cls].slots);
    const late = G.party.filter(m => !st.party.includes(m.id) && st.events.some(e => e.do.some(d => d.spawn && d.spawn.id === m.id))); P.push(...late);
    const total = () => P.reduce((s, m) => s + m.troops.reduce((a, k) => a + price(k), 0), 0); while (total() > G.gold) { const m = P.reduce((a, b) => a.troops.length > b.troops.length ? a : b); m.troops.pop(); }
    const show = () => {
      const left = G.gold - total(), y = $('scr').scrollTop;
      page(`<div class="pg"><div class="row"><h2>부대 편성</h2><h2>군자금 ${left}</h2></div><p>고용한 병사는 이번 전투까지만 함께합니다. 위쪽 칸을 누르면 고용을 취소합니다.${G.flags.discount ? ' 오경의 도움으로 30% 할인됩니다.' : ''}</p>
      <div class="cols">${P.map((m, q) => { const c = D.CLASS[m.cls]; return `<div class="card pap"><div class="hd">${face((st.look || {})[m.id] || m.id)}<div><h3>${D.WHO[m.id].n}</h3>${c.n} Lv${m.lvl}<br>북소리 ${c.R}칸, 공격+${c.A} 방어+${c.D}</div></div><div class="slots">${Array.from({ length: c.slots }, (_, k) => m.troops[k] ? `<button data-x="${q},${k}" aria-label="${D.TROOP[m.troops[k]].n} 고용 취소">${spr(m.troops[k])}</button>` : '<button class="em" disabled aria-label="빈 자리"></button>').join('')}</div><div class="tr">${c.hire.map(k => { const t = D.TROOP[k]; return `<button data-a="${q},${k}" ${left < price(k) || m.troops.length >= c.slots ? 'disabled' : ''}>${spr(k)}<span>${t.n} <small>${t.d}. 공 ${t.at} 방 ${t.df} 이동 ${t.mv}</small></span><b>${price(k)}</b></button>`; }).join('')}</div>${late.includes(m) ? '<p style="margin-top:8px">전투 도중에 합류합니다.</p>' : ''}</div>`; }).join('')}</div>
      <div class="row"><button class="dk" id="hm">전투 설명</button><button class="go" id="gg">출진</button></div></div>`); $('scr').scrollTop = y;
      for (const b of $('scr').querySelectorAll('[data-x]')) b.onclick = () => { const [q, k] = b.dataset.x.split(','); P[q].troops.splice(k, 1); sfx.pick(); show(); }; for (const b of $('scr').querySelectorAll('[data-a]')) b.onclick = () => { const [q, k] = b.dataset.a.split(','); P[q].troops.push(k); sfx.pick(); show(); };
      $('hm').onclick = () => { G.step = 'brief'; go(); }; $('gg').onclick = () => { save(); start(i, total()); };
    }; show();
  }
  async function start(i, cost) {
    const st = D.STAGES[i]; S = C.newBattle(st, G.party, G.flags); S.cost = cost; S.cap = st.id === 'yangren' ? 'wu' : 'etc'; bg = A.map(st); fx = []; $('scr').hidden = true; sel = null; R = null; mode = 'idle'; tgt = null; busy = true; shut(); resize(); const l = C.live(S).find(u => u.side === 'P' && u.isCmd); aim(l.x * T + 60, l.y * T, true); hud(); info(null);
    await say(st.intro); await phase('P'); if (st.tips) await say(st.tips);
  }
  function lose() { page(`<div class="pg"><h2>북소리가 멎었다</h2><p>${S.stage.lose}. 편성을 바꾸거나 책략을 쓰는 때를 바꿔 다시 도전해 보세요.</p><div class="cols"><div class="card pap"><h3>다시 싸울 때 살펴볼 것</h3><p>장수를 부대보다 앞세우지 마세요. 북소리 안의 병사는 훨씬 강하고, 다친 병사는 장수 곁에서 회복합니다. 돌격북은 부대가 공격하기 전에 울려야 합니다. 숲에 숨은 적과 배 위의 적에게는 화계가 잘 듣습니다.</p></div></div><div class="row"><button class="dk" id="hm">처음 화면</button><button class="go" id="re">다시 편성하기</button></div></div>`); S = null; $('hm').onclick = titleScr; $('re').onclick = go; }
  function won() {
    const st = S.stage, gain = st.reward + S.kills * 3 + S.gold, ups = [], top = Math.max(...st.party.map(i => C.byId(S, i).lvl));
    for (const m of G.party) { const u = C.byId(S, m.id); if (u && u.side === 'P') { ups.push([m.id, m.lvl, u.lvl]); m.lvl = u.lvl; m.xp = u.xp; } else m.lvl = Math.max(m.lvl, Math.min(top - 1, m.lvl + 1)); } // 쉬는 장수도 조금씩 성장한다
    G.gold += gain - S.cost; if (S.flags.taishi) G.flags.taishi = true; for (const k of ['fleet', 'discount']) if (st.no === 3) delete G.flags[k];
    const k = S.kills, lo = S.lost, tn = S.turn; S = null; G.i++; G.step = st.no === 2 ? 'map' : st.no === 3 ? 'adv' : st.no === 4 ? 'end' : 'brief'; save();
    page(`<div class="pg"><h2>${st.no}화 ${st.title}, 승리</h2><div class="cols"><div class="card pap"><h3>전과</h3><dl><dt>걸린 턴</dt><dd>${tn}</dd><dt>쓰러뜨린 병력</dt><dd>${k}</dd><dt>잃은 병력</dt><dd>${lo}</dd><dt>받은 군자금</dt><dd>${gain}</dd>${st.no === 4 ? `<dt>태사자</dt><dd>${G.flags.taishi ? '손책의 사람이 되었다' : '산속으로 사라졌다'}</dd>` : ''}</dl><div class="ppl2">${ups.filter(([id]) => id !== 'sunjian' || st.no === 1).map(([id, a, b]) => `<div>${face(id)}<span>${D.WHO[id].n}<br>Lv${a}${b > a ? ' → ' + b : ''}</span></div>`).join('')}</div></div><div class="card pap tx"><h3>역사에서는</h3><p>${st.history}</p></div></div><div class="row"><span></span><button class="go" id="nx">계속</button></div></div>`); $('nx').onclick = go;
  }
  function advance() {
    const m = G.party.find(p => D.PROMOTE[p.cls]); if (!m) { G.step = 'brief'; return go(); } const o = D.CLASS[m.cls];
    page(`<div class="pg"><div class="hd">${face(m.id)}<div><h2>${D.WHO[m.id].n}의 전직</h2>${o.n}에서 한 길을 고릅니다. 부를 수 있는 병사와 책략이 달라집니다.</div></div><div class="cols">${D.PROMOTE[m.cls].map(k => { const c = D.CLASS[k], df = (a, b) => `${a}${b > a ? ` → <em>${b}</em>` : b < a ? ` → ${b}` : ''}`; return `<button class="pick pap" data-k="${k}"><h3>${c.n}</h3><span class="sp">${spr(k, 'wu', m.id, 48)}${c.hire.slice(0, 3).map(h => spr(h)).join('')}</span><p>${c.d}</p><dl><dt>공격</dt><dd>${df(o.at, c.at)}</dd><dt>방어</dt><dd>${df(o.df, c.df)}</dd><dt>이동</dt><dd>${df(o.mv, c.mv)}</dd><dt>북소리</dt><dd>${df(o.R, c.R)}칸, 공격+${c.A} 방어+${c.D}</dd><dt>병사</dt><dd>${c.hire.map(h => D.TROOP[h].n).join(', ')} (최대 ${c.slots})</dd><dt>책략</dt><dd>${c.skills.map(([s, l]) => `${o.skills.some(q => q[0] === s) ? D.SKILL[s].n : `<em>${D.SKILL[s].n}</em>`}${l > m.lvl ? ` (Lv${l})` : ''}`).join(', ')}</dd></dl></button>`; }).join('')}</div></div>`);
    for (const b of $('scr').querySelectorAll('[data-k]')) b.onclick = () => { m.cls = b.dataset.k; sfx.drum(4); sfx.up(); go(); };
  }
  function placeScr() {
    page(`<div class="pg"><h2>강을 건너기 전 하루</h2><p>네 해가 흘렀습니다. 역양으로 떠나기 전, 한 곳에만 들를 시간이 있습니다. 군자금 ${G.gold}</p><div class="two"><div id="wm">${D.PLACES.map(p => pin(p.at, p.n)).join('')}</div><div class="col">${D.PLACES.map((p, i) => `<button class="pick pap" data-p="${i}" ${G.gold < p.cost ? 'disabled' : ''}><h3>${p.n}</h3><p>${p.d}${p.cost ? ` (군자금 ${p.cost})` : ''}</p><p><em>${p.get}</em></p></button>`).join('')}</div></div></div>`); $('wm').prepend(A.world(D.OWN.niuzhu));
    for (const b of $('scr').querySelectorAll('[data-p]')) b.onclick = () => { const p = D.PLACES[b.dataset.p]; G.gold -= p.cost; G.flags[p.flag] = true; G.step = 'brief'; save(); talk(p.say, `<h2>${p.n}</h2>`, go); };
  }
  function talk(lines, head, then) { page(`<div class="pg">${head}<div class="cols" style="grid-template-columns:minmax(0,1fr)">${lines.map(([w, t]) => `<div class="card pap hd">${w === 'none' ? '' : face(w)}<div>${w === 'none' ? '' : `<h3 style="color:#8a3420">${D.WHO[w].n}</h3>`}<p>${t}</p></div></div>`).join('')}</div><div class="row"><span></span><button class="go" id="nx">계속</button></div></div>`); $('nx').onclick = then; }
  function endScr() {
    talk([['sunce', '강동은 이제 시작입니다. 남쪽에는 회계의 왕랑, 가까이에는 엄백호와 허공이 있습니다.'], ...(G.flags.taishi ? [['taishici', '정오까지 돌아온다 하였으니, 돌아왔소.']] : []), ['none', '다음 이야기: 5화 고릉·사독. 정면이 막힌 회계를 횃불과 우회로로 빼앗는 야습전.']], '<h2>여기까지가 네 번째 전투입니다</h2><p>이어지는 스물네 전투의 줄거리는 전체 이야기에서 볼 수 있습니다.</p>', storyScr); $('nx').textContent = '전체 이야기 보기';
  }
  // 전체 이야기와 인물
  function storyScr() {
    let n = 0; page(`<div class="pg"><div class="row"><h2>전체 이야기</h2><button class="dk" id="hm">처음 화면</button></div><p>손견의 죽음까지는 역사 그대로입니다. 달라지는 것은 하나, 열일곱 손책이 그 자리에서 아버지의 마지막 말을 들었다는 것뿐입니다. 큰 전쟁은 모두 역사대로 일어나고, 그 작은 차이가 조금씩 쌓여 천하통일에 이릅니다.</p><p>${Object.entries(D.NATION).map(([k, v]) => `${chip(k)}${v} `).join('')}</p>
    ${D.STORY.map((a, k) => `<section class="act"><div class="row"><h2>${a.act}</h2><h3>${a.y}</h3></div><p>${a.sum}</p><div class="two"><div class="wm" data-w="${k}">${towns()}</div><div class="col">${a.b.map(b => { n++; return `<div class="card pap bt2"><h3>${chip(b[2])}${n}. ${b[0]} <small>${b[1]} · ${b[3]}</small>${n <= D.STAGES.length ? '<u>플레이 가능</u>' : ''}</h3><p><span>역사</span>${b[4]}</p><p><span>이 이야기</span>${b[5]}</p></div>`; }).join('')}</div></div></section>`).join('')}<div class="row"><span></span><button class="dk" id="h2">처음 화면</button></div></div>`);
    for (const e of $('scr').querySelectorAll('[data-w]')) e.prepend(put(e, A.world(D.STORY[e.dataset.w].own))); $('hm').onclick = $('h2').onclick = titleScr;
  }
  function whoScr() {
    const l = Object.entries(D.WHO).filter(([, w]) => w.role); page(`<div class="pg"><div class="row"><h2>인물</h2><button class="dk" id="hm">처음 화면</button></div>${[['wu', '손가 사람들'], ['etc', '맞서거나 스쳐 가는 사람들']].map(([k, t]) => `<h3 style="margin-top:18px">${t}</h3><div class="ppl">${l.filter(([, w]) => w.nat === k).map(([id, w]) => `<div class="card pap hd">${face(id)}<div><h3>${w.n} <small>${w.h}</small></h3><p>${w.role}</p><small>${w.life}${/[0-9]/.test(w.in) ? ` · ${w.in}화 등장` : ' · 이후 등장'}</small></div></div>`).join('')}</div>`).join('')}</div>`); $('hm').onclick = titleScr;
  }

  window.GAME = { zoomOf: () => zoom, cam, get S() { return S; }, get G() { return G; }, set G(v) { G = v; }, go, tap, endTurn, state: () => ({ busy, mode, over: S && S.over }), setAnim: v => anim = v, auto: () => run(async () => { clear(); await autoRun('P', null, 'near'); }) };
  titleScr(); draw(); (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => S && resize());
}
