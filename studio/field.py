# 전장 렌더링: python3 field.py [전투번호 ...]   결과: assets/map/<id>.webp
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import *; import props; from props import Kit, rv, R
from PIL import Image
TH = {
 'loess': dict(grass=['#6d5a30', '#8a7440', '#a08a50', '#b59c62'], road=['#8c6a44', '#b08a5c'], soil='#7a5c38', slope=['#8a6a40', '#b8925c'], water=('#3c4430', '#6a6a48'), blade=['#7a6a34', '#9a8644', '#b8a45c', '#6a5e30'], sun=((48, 8, -38), 4.6, '#ffe2b0'), sky=('#8fb0d0', '#e8d8b0', .55), crop=['#b8942c', '#d8b848', '#8a7020']),
 'autumn': dict(grass=['#34401c', '#4c5426', '#6a6830', '#80763a'], road=['#6e4e32', '#94704a'], soil='#4e3a24', slope=['#5c5046', '#80736a'], water=('#0f2c38', '#2c5a64'), blade=['#4a5222', '#6a682c', '#8a7a34', '#3a441c'], sun=((56, 14, -58), 4.4, '#ffc488'), sky=('#6a80b0', '#f0c090', .5), crop=['#b8942c', '#d8b848', '#8a7020']),
 'jiangnan': dict(grass=['#1e3c1a', '#2f5624', '#487432', '#64903e'], road=['#8a6c48', '#b09468'], soil='#54452c', slope=['#4c5a40', '#6e7a58'], water=('#0c3440', '#2a6a74'), blade=['#2c5a22', '#447a2e', '#6a9c40', '#8ab850'], sun=((44, 10, -36), 4.6, '#fff0cc'), sky=('#88b4e0', '#dce8dc', .6), crop=['#4c8a30', '#74b044', '#2f6626']),
}
def blur(a, k):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')); from PIL import ImageFilter; return np.asarray(im.filter(ImageFilter.GaussianBlur(k))).astype('f') / 255
def fbm(w, h, sc, seed, oct=5):
    r = np.random.RandomState(seed); out = np.zeros((h, w), 'f'); a = 1; tot = 0
    for o in range(oct):
        s = sc * 2 ** o; g = r.rand(int(h / w * s * 1) + 3, int(s) + 3).astype('f'); im = Image.fromarray(g).resize((w, h), Image.BICUBIC); out += np.asarray(im) * a; tot += a; a *= .5
    return out / tot
def build(st, extra=2):
    M = st['map']; H, W = len(M), len(M[0]); T = TH[st['theme']]; Q = 24; E = extra; X, Y = W + 2 * E, H + 2 * E
    g = lambda x, y: M[max(0, min(H - 1, y))][max(0, min(W - 1, x))]
    def mask(cs): return np.kron(np.array([[1. if g(x - E, y - E) in cs else 0. for x in range(X)] for y in range(Y)], 'f'), np.ones((Q, Q), 'f'))
    w, h = X * Q, Y * Q; wob = fbm(w, h, X * 1.6, 3); wob2 = fbm(w, h, X * 5, 5)
    soft = lambda cs, k=.42: blur(mask(cs), Q * k)
    edge = lambda a, t=.5, s=.1: np.clip((a + (wob - .5) * .42 + (wob2 - .5) * .22 - t) / s + .5, 0, 1)
    road, wat, hill, wood, crop = edge(soft('rbGC'), .5, .16), edge(soft('wbs'), .5, .1), soft('h', .5), edge(soft('f', .5), .42, .4), edge(soft('p', .12), .5, .1); shoal = soft('s')
    rock = np.clip(hill * 1.35 - .2 + (wob - .5) * .5, 0, 1)
    ridge = 1 - np.abs(fbm(w, h, X * 1.1, 11, 5) - .5) * 4.2; ridge = np.clip(ridge, 0, 1)
    z = (fbm(w, h, X * .5, 8) - .5) * .16 + (wob2 - .5) * .035; z += rock * (.34 + .95 * ridge ** 1.4 + .3 * (fbm(w, h, X * 3, 21) - .5)); wd = blur(wat, Q * .16); z = z * (1 - blur(wat, Q * .5)) - wd * .42; z -= road * (1 - wat) * .03; flat = blur(mask('HC#G'), Q * .4); z = z * (1 - np.clip(flat * 1.4, 0, 1))
    np.save('/tmp/z.npy', z); s = reset(); S = 3  # 격자 간격
    zz = z[::S, ::S]; gh, gw = zz.shape; px = lambda i: i * S / Q - E; V = [(px(i), -(px(j)), float(zz[j, i])) for j in range(gh) for i in range(gw)]
    F = [(j * gw + i, (j + 1) * gw + i, (j + 1) * gw + i + 1, j * gw + i + 1) for j in range(gh - 1) for i in range(gw - 1)]
    m = bpy.data.materials.new('ground'); m.use_nodes = True; n = N(m); b = n.n['Principled BSDF']; b.inputs['Roughness'].default_value = .95; b.inputs['Specular IOR Level'].default_value = .15; co = n.new('ShaderNodeTexCoord'); ob = co.outputs['Object']
    def img(a, name):
        im = bpy.data.images.new(name, w, h, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; k = np.ones((h, w, 4), 'f'); k[..., 0], k[..., 1], k[..., 2] = [c[::-1] for c in a]; im.pixels.foreach_set(k.ravel()); t = n.new('ShaderNodeTexImage'); t.image = im; t.extension = 'EXTEND'; mp = n.new('ShaderNodeMapping'); n.link(ob, mp.inputs[0]); mp.inputs['Scale'].default_value = (1 / X, 1 / Y, 1); mp.inputs['Location'].default_value = (E / X, (Y - E) / Y, 0); n.link(mp.outputs[0], t.inputs[0]); q = n.new('ShaderNodeSeparateColor'); n.link(t.outputs[0], q.inputs[0]); return q.outputs
    A = img((road, wd, rock), 'A'); B = img((wood, crop, shoal), 'B'); n1 = n.noise(.55, 6, .62, ob); n2 = n.noise(6, 6, .7, ob); n3 = n.noise(40, 3, .6, ob)
    G = n.ramp(n.math('ADD', n.math('MULTIPLY', n1, .62), n.math('MULTIPLY', n2, .38)), [(.3, T['grass'][0]), (.45, T['grass'][1]), (.58, T['grass'][2]), (.74, T['grass'][3])]); G = n.mix(n.math('MULTIPLY', n.ramp(n2, [(.55, 0.), (.7, 1.)]), .45), G, T['soil'])
    c = n.mix(n.math('MULTIPLY', B[0], .7), G, n.ramp(n2, [(.3, T['soil']), (.7, T['grass'][0])])); c = n.mix(B[1], c, T['soil'])
    geo = n.new('ShaderNodeNewGeometry'); sp = n.new('ShaderNodeSeparateXYZ'); n.link(geo.outputs['Normal'], sp.inputs[0]); steep = n.ramp(n.math('ADD', sp.outputs[2], n.math('MULTIPLY', n.math('SUBTRACT', n2, .5), .5)), [(.62, 1.), (.9, 0.)]); rk = n.ramp(n.noise(3.5, 8, .7, ob), [(.3, T['slope'][0]), (.65, T['slope'][1])]); c = n.mix(n.math('MULTIPLY', A[2], steep), c, rk)
    c = n.mix(A[0], c, n.ramp(n.math('ADD', n.math('MULTIPLY', n2, .6), n.math('MULTIPLY', n1, .4)), [(.3, T['road'][0]), (.65, T['road'][1])])); c = n.mix(n.ramp(A[1], [(.05, 0.), (.4, 1.)]), c, n.ramp(n2, [(.3, '#4a3e2c'), (.7, '#8a7a5a')])); n.link(c, b.inputs['Base Color'])
    n.link(n.bump(n.math('ADD', n.math('MULTIPLY', n2, .7), n.math('MULTIPLY', n3, .3)), .55, .08), b.inputs['Normal']); mesh('ground', V, F, m, True)
    # 물
    wm = bpy.data.materials.new('water'); wm.use_nodes = True; n = N(wm); b = n.n['Principled BSDF']; ob = n.new('ShaderNodeTexCoord').outputs['Object']; mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 2.6, 1); n.link(ob, mp.inputs[0]); wv = n.noise(3.2, 5, .6, mp.outputs[0], .6)
    b.inputs['Roughness'].default_value = .12; b.inputs['Specular IOR Level'].default_value = .6; n.link(n.ramp(n.math('ADD', n.math('MULTIPLY', n.noise(.4, 3, .5, ob), .5), n.math('MULTIPLY', wv, .5)), [(.35, T['water'][0]), (.68, T['water'][1])]), b.inputs['Base Color']); n.link(n.bump(wv, .35, .12), b.inputs['Normal']); b.inputs['Alpha'].default_value = .9
    mesh('water', [(-E, E, -.13), (-E, -H - E, -.13), (W + E, -H - E, -.13), (W + E, E, -.13)], [(0, 1, 2, 3)], wm)
    foam = blur(wat, Q * .1); K = Kit(st['theme'])
    at = lambda x, y: float(z[max(0, min(h - 1, int((y + E) * Q))), max(0, min(w - 1, int((x + E) * Q)))]); sm = lambda a, x, y: float(a[max(0, min(h - 1, int((y + E) * Q))), max(0, min(w - 1, int((x + E) * Q)))])
    props.R.seed(hash(st['id']) % 1000 if False else sum(map(ord, st['id'])))
    # 풀포기
    gr = Geo(); cnt = 0
    for _ in range(int(X * Y * 150)):
        x, y = rv(-E, W + E), rv(-E, H + E)
        if sm(road, x, y) > .3 or sm(wat, x, y) > .12 or sm(flat, x, y) > .75 or sm(rock, x, y) > .7 or sm(crop, x, y) > .3: continue
        if mn.noise(Vector((x * .9, y * .9, 3))) < rv(-.5, .25): continue
        p = Vector((x, -y, at(x, y))); L = rv(.045, .11); a = rv(0, math.pi); v = Vector((math.cos(a), math.sin(a), 0)) * .013; t = Vector((rv(-.04, .04), rv(-.04, .04), L)); gr.add([p - v, p + v, p + t], [(0, 1, 2)])
    gr.obj('grass', [leafmat('blade', T['blade'])])
    cr = Geo()  # 밭
    for y in range(H):
        for x in range(W):
            if M[y][x] == 'p':
                for r in range(6):
                    for k in range(46):
                        X0, Y0 = x + (k + rv(-.4, .4)) / 46, y + (r + .5) / 6 + rv(-.035, .035); L = rv(.13, .24); a = rv(0, 3.1); v = Vector((math.cos(a), math.sin(a), 0)) * .016; p = Vector((X0, -Y0, at(X0, Y0))); cr.add([p - v, p + v, p + Vector((rv(-.05, .05), rv(-.05, .05), L))], [(0, 1, 2)])
    if cr.v: cr.obj('crop', [leafmat('cropm', T['crop'])])
    fl = Geo()  # 들꽃과 자갈
    for _ in range(int(X * Y * 5)):
        x, y = rv(-E, W + E), rv(-E, H + E)
        if sm(wat, x, y) > .1 or sm(road, x, y) > .3 or sm(flat, x, y) > .6: continue
        if mn.noise(Vector((x * .5, y * .5, 9))) > .1: fl.box((x, -y, at(x, y) + rv(.05, .1)), (.03, .03, .012), 0, rv(0, 3))
    fl.obj('flower', [leafmat('petal', {'loess': ['#e8d8a0', '#c8a860'], 'autumn': ['#e8d090', '#d89040', '#f0e8d0'], 'jiangnan': ['#f4f0e0', '#e8a0b0', '#f0d870']}[st['theme']])])
    for _ in range(int(X * Y * 1.4)):  # 바위
        x, y = rv(-E, W + E), rv(-E, H + E); k = sm(rock, x, y); e = sm(wat, x, y)
        if sm(road, x, y) > .3 or sm(flat, x, y) > .3: continue
        if k > .25 or .15 < e < .8 or R.random() < .1: q = rv(.08, .2) * (1.8 if k > .4 and R.random() < .4 else 1); link(R.choice(K.rocks), (x, -y, at(x, y) + q * .1), rv(0, 6.3), (q * 2, q * 2, q * 1.8))
    # 나무
    for y in range(-E, H + E):
        for x in range(-E, W + E):
            c = g(x, y); inb = 0 <= x < W and 0 <= y < H; nn = 4 if c == 'f' else (1 if c == 'h' and R.random() < .5 else 0)
            if not nn and c == '.' and R.random() < .035: nn = 1
            for i in range(nn):
                a = (i % 2 * .5 + .25 + rv(-.17, .17), i // 2 * .5 + .25 + rv(-.17, .17)) if nn > 1 else (rv(.15, .85), rv(.1, .5)); X0, Y0 = x + a[0], y + a[1]
                if sm(wat, X0, Y0) > .1 or sm(road, X0, Y0) > .5: continue
                t = R.choice(K.trees); sc = rv(.72, 1.02) * (.8 if c == 'h' else 1); link(t, (X0, -Y0, at(X0, Y0) - .03), rv(0, 6.3), (sc, sc, sc * rv(.9, 1.1)))
    # 건물
    seen = set(); hv = 0
    for y in range(H):
        for x in range(W):
            c = M[y][x]
            if c == 'H' and (x, y) not in seen: seen |= {(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)}; link(K.houses[hv % 3], (x + 1, -(y + 1.05), 0), rv(-.05, .05), 1.08); hv += 1
            if c == 'b': bridge(K, x, y)
    walls(K, M, W, H)
    for y in range(H):
        for x in range(W):
            if M[y][x] == 'C': K.tower(x + .5, -(y + .42))
    a = T['sun']; sun(a[0], a[1], a[2], 2.5); sky(*T['sky']); return M, W, H, K, at
def bridge(K, x, y):
    g = Geo()
    for i in range(7): g.box((x + (i + .5) / 7, -y - .5, .07 + math.sin((i + .5) / 7 * math.pi) * .0), (.125, .82, .05), 0, rv(-.02, .02))
    for sy in (-.42, .42):
        g.box((x + .5, -y - .5 + sy, .27), (1, .045, .05), 1)
        for i in (0, .5): g.box((x + i + .02, -y - .5 + sy, .16), (.06, .06, .34), 1)
        g.box((x + .25, -y - .5 + sy * .8, -.25), (.1, .1, .6), 1)
    g.obj('bridge', [K.beam, K.wood])
def walls(K, M, W, H):
    g = Geo(); t = lambda x, y: 0 <= x < W and 0 <= y < H and M[y][x] in '#G'; hh = .78; d = .62
    for y in range(H):
        for x in range(W):
            if M[y][x] not in '#G': continue
            cx, cy = x + .5, -(y + .5); hz = t(x - 1, y) or t(x + 1, y); vt = t(x, y - 1) or t(x, y + 1); gate = M[y][x] == 'G'
            def seg(dx, dy, L):
                horiz = dx != 0 or (dx == 0 and dy == 0 and hz); a, b = (L, d) if horiz else (d, L); g.box((cx + dx, cy + dy, hh / 2), (a, b, hh), 0); g.box((cx + dx, cy + dy, hh + .015), (a + .02, b + .06, .05), 1); n = max(1, round(L / .2))
                for i in range(n):
                    o = -L / 2 + (i + .5) * L / n
                    for s in (-1, 1): p = (cx + dx + o, cy + dy + s * (d / 2 - .03)) if horiz else (cx + dx + s * (d / 2 - .03), cy + dy + o); g.box((*p, hh + .1), ((.11, .07, .14) if horiz else (.07, .11, .14)), 0)
            if gate:
                if hz:
                    for s in (-1, 1): seg(s * .36, 0, .28)
                    g.box((cx, cy, hh - .06), (.5, d, .16), 0); g.box((cx, cy + .02, .33), (.44, .1, .62), 2)
                    for s in (-1, 1): g.box((cx + s * .13, cy - .1, .31), (.2, .05, .58), 3)
                    for s in (-1, 1):
                        for k in range(3): g.box((cx + s * .13, cy - .13, .14 + k * .17), (.17, .015, .025), 6)
                else:
                    for s in (-1, 1): seg(0, s * .36, .28)
                    g.box((cx, cy, hh - .06), (d, .5, .16), 0)
                z = hh + .04; w2, d2 = (.8, .52) if hz else (.52, .8); g.box((cx, cy, z + .16), (w2 - .08, d2 - .08, .32), 4); g.box((cx, cy - d2 / 2 + .02, z + .17), (w2 * .6, .03, .18), 7)
                for sx in (-1, 0, 1):
                    for sy in (-1, 1): g.tube([(cx + sx * w2 / 2, cy + sy * d2 / 2, z), (cx + sx * w2 / 2, cy + sy * d2 / 2, z + .34)], .028, 3, 8)
                K.roof(g, cx, cy, z + .34, w2, d2, .3, 5, 8, .16)
            else:
                if t(x - 1, y): seg(-.25, 0, .5)
                if t(x + 1, y): seg(.25, 0, .5)
                if t(x, y - 1): seg(0, .25, .5)
                if t(x, y + 1): seg(0, -.25, .5)
                if hz and vt: g.box((cx, cy, .45), (.86, .86, .9), 0, taper=.94); g.box((cx, cy, .92), (.88, .88, .06), 1); [g.box((cx + a * .36, cy + b * .36, 1.0), (.14, .14, .16), 0) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b]
    if g.v: g.obj('wall', [K.brick, K.stone, K.dark, K.wood, K.wall, K.tile, K.gold, K.lamp, K.ridge])
if __name__ == '__main__':
    D = data(); os.makedirs(ROOT + '/assets/map', exist_ok=True); want = [int(a) for a in sys.argv[1:] if a.isdigit()] or [1, 2, 3, 4]; prev = 'prev' in sys.argv
    for i in want:
        st = D['S'][i - 1]; M, W, H, K, at = build(st); sy = math.sin(PITCH); p = PPU // 2 if prev else PPU
        ortho(W / 2, -H / 2, W); hp = round(H * sy * p); render('/tmp/map_%s.png' % st['id'], W * p, hp, 16 if prev else 56)
        im = Image.open('/tmp/map_%s.png' % st['id']).convert('RGB'); im.save(ROOT + '/assets/map/%s.webp' % st['id'], quality=88, method=6) if not prev else None; print('MAP', st['id'], im.size)
