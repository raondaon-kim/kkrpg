// 배경 음악: 장면마다 정해진 한 곡. 두 재생기를 번갈아 써서 장면이 바뀌거나 곡이 처음으로 돌아갈 때 겹치며 잇는다
(function (root) {
  // f 파일, x 곡이 처음으로 돌아가기 시작하는 때(초), keep 잠시 바뀌었다 돌아오면 멈춘 곳부터
  const LIST = {
    title: { f: 'tabuk', n: 'Tabuk', use: '제목 화면, 천하도', x: 150.5 },
    story: { f: 'ishikari', n: 'Ishikari Lore', use: '이야기, 부대 편성', x: 162.3 },
    ally: { f: 'emperor', n: 'Mountain Emperor', use: '전투, 아군 차례', x: 187, keep: 1 },
    enemy: { f: 'armies', n: 'Five Armies', use: '전투, 적군 차례와 결전', x: 147.5, keep: 1 },
    sad: { f: 'fallen', n: 'For the Fallen', use: '죽음과 이별', x: 90.5 },
    end: { f: 'senbazuru', n: 'Senbazuru', use: '결말', x: 87.5 },
  };
  // 휴대폰은 손가락이 닿은 순간에 한 번 울린 재생기만 나중에도 소리를 낼 수 있다. 그때 쓰는 무음
  const MUTE = 'data:audio/wav;base64,UklGRkQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
  let ac = null, bus = null, decks = null, cur = 0, want = '', vol = .6, pos = {}, away = false;
  const live = () => decks && decks[cur];
  function ramp(d, v, s) { const g = d.g.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(.0001, g.value), t); g.linearRampToValueAtTime(Math.max(.0001, v), t + s); }
  function rest(d, s) { if (!d.k) return; if (LIST[d.k].keep) pos[d.k] = d.e.currentTime; ramp(d, 0, s); clearTimeout(d.t); d.t = setTimeout(() => d.e.pause(), s * 1000 + 60); }
  function go(k, s, fresh) { // 다른 재생기로 넘겨 겹치며 바꾼다
    const a = decks[cur], b = decks[cur ^= 1]; rest(a, s); clearTimeout(b.t); const at = fresh ? 0 : LIST[k].keep ? pos[k] || 0 : 0;
    if (b.k !== k) { b.k = k; b.e.src = `assets/bgm/${LIST[k].f}.mp3`; } const seek = () => { if (b.k === k && Math.abs(b.e.currentTime - at) > .3) b.e.currentTime = at; }; b.e.readyState ? seek() : b.e.addEventListener('loadedmetadata', seek, { once: true });
    b.e.play().catch(() => { }); ramp(b, 1, s);
  }
  const BGM = {
    LIST,
    unlock(ctx) { // 첫 터치나 클릭에서 부른다
      if (decks || !ctx) return; ac = ctx; bus = ac.createGain(); bus.gain.value = vol; bus.connect(ac.destination);
      decks = [0, 1].map(() => { const e = new Audio(MUTE), g = ac.createGain(), d = { e, g, k: '', t: 0 }; g.gain.value = 0; ac.createMediaElementSource(e).connect(g).connect(bus); e.play().catch(() => { }); e.addEventListener('timeupdate', () => { if (live() === d && d.k && e.currentTime > LIST[d.k].x && !e.paused) go(d.k, 2.6, true); }); e.addEventListener('ended', () => { if (live() === d && d.k) go(d.k, .3, true); }); return d; });
      if (want && vol) { const k = want; want = ''; BGM.play(k); }
    },
    play(k) { if (k === want && (!decks || !vol || live().k === k)) return; want = k; if (decks && vol && !away && live().k !== k) go(k, 1.4); },
    forget() { pos = {}; }, // 새 전투는 곡도 처음부터
    get vol() { return vol; },
    set vol(v) { const was = vol; vol = v; if (!decks) return; bus.gain.setTargetAtTime(v, ac.currentTime, .05); if (!v) decks.forEach(d => { d.e.pause(); }); else if (!was && want) { live().k === want ? live().e.play().catch(() => { }) : go(want, .8); ramp(live(), 1, .5); } },
    state: () => ({ want, on: decks && decks.map((d, i) => ({ me: i === cur, k: d.k, t: +d.e.currentTime.toFixed(1), paused: d.e.paused, g: +d.g.gain.value.toFixed(2) })) }), decks: () => decks,
  };
  document.addEventListener('visibilitychange', () => { if (!decks) return; away = document.hidden; if (away) decks.forEach(d => d.e.pause()); else if (vol && want) { if (live().k !== want) go(want, .8); else live().e.play().catch(() => { }); } });
  root.BGM = BGM;
})(window);
