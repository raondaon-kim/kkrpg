// 전장 지형을 붓질하듯 만든다. 같은 순서로 칠하면 언제나 같은 지도가 나온다.
(function (root) {
  const H = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  function Land(w, h, seed = 1, base = '.') {
    const g = Array.from({ length: h }, () => Array(w).fill(base)); let k = 0;
    const put = (x, y, c, keep = '') => { if (x >= 0 && y >= 0 && x < w && y < h && !keep.includes(g[y][x])) g[y][x] = c; };
    const L = {
      blob(c, list, keep = 'wbs#GCHr') { k++; for (const [cx, cy, r, ry = r] of list) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot((x - cx) / r, (y - cy) / ry); if (d < .78 + H(x, y, seed + k) * .42) put(x, y, c, keep); } return L; },
      hill: l => L.blob('h', l), wood: l => L.blob('f', l, 'wbs#GCHrh'), field: (x, y, a, b) => L.rect('p', x, y, a, b),
      rect(c, x, y, a, b, keep = '') { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) put(x + i, y + j, c, keep); return L; },
      line(c, pts, wd = 1, keep = '') { for (let i = 1; i < pts.length; i++) { let [x, y] = pts[i - 1]; const [u, v] = pts[i], n = Math.max(Math.abs(u - x), Math.abs(v - y)) * 3; for (let t = 0; t <= n; t++) { const X = x + (u - x) * t / n, Y = y + (v - y) * t / n; for (let a = 0; a < wd; a++) { const o = a - (wd - 1) / 2, st = Math.abs(u - x) > Math.abs(v - y); put(Math.round(X + (st ? 0 : o)), Math.round(Y + (st ? o : 0)), c, keep); } } } return L; },
      river: (pts, wd = 2) => L.line('w', pts, wd),
      road(pts) { // 길은 네 방향으로 이어지고, 강을 만나면 다리가 된다
        for (let i = 1; i < pts.length; i++) { let [x, y] = pts[i - 1]; const [u, v] = pts[i]; const step = () => put(x, y, 'wbs'.includes(g[y] && g[y][x]) ? 'b' : 'r', '#GC'); step(); while (x !== u || y !== v) { const dx = Math.abs(u - x), dy = Math.abs(v - y); if (dx && (dx >= dy ? H(x, y, seed) < dx / (dx + dy) + .25 : H(x, y, seed) < dx / (dx + dy) - .1 || !dy)) x += Math.sign(u - x); else if (dy) y += Math.sign(v - y); else x += Math.sign(u - x); step(); } } return L; },
      ford(l) { for (const [x, y] of l) put(x, y, 's'); return L; },
      city(x, y, a, b, gates, houses = []) { for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) put(x + i, y + j, i && j && i < a - 1 && j < b - 1 ? '.' : '#'); for (const [i, j] of gates) put(x + i, y + j, 'G'); return L.house(houses.map(([i, j]) => [x + i, y + j])); },
      wall(pts) { return L.line('#', pts, 1); }, gate(l) { for (const [x, y] of l) put(x, y, 'G'); return L; },
      house(l) { for (const [x, y] of l) L.rect('H', x, y, 2, 2); return L; }, camp(x, y) { put(x, y, 'C'); return L; }, clear(x, y, a, b) { return L.rect('.', x, y, a, b, 'wbs#GCH'); },
      set(l, c) { for (const [x, y] of l) put(x, y, c); return L; }, done: () => g.map(r => r.join('')),
    }; return L;
  }
  root.Land = Land;
})(typeof globalThis !== 'undefined' ? globalThis : this);
