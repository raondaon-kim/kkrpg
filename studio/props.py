# 나무·바위·건물·성벽·깃발 모형
from lib import *
R = random.Random(7)
def rv(a, b): return R.uniform(a, b)

def leaves(g, c, r, n, size, m=0, flat=.75, shell=.55):  # 잎 카드 구름
    for _ in range(n):
        d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); k = r * (shell + (1 - shell) * R.random() ** .5); p = Vector(c) + Vector((d.x * k, d.y * k, d.z * k * flat))
        q = (d + Vector((R.gauss(0, .5), R.gauss(0, .5), R.gauss(.25, .5)))).normalized(); a = q.cross(Vector((0, 0, 1)) if abs(q.z) < .9 else Vector((1, 0, 0))).normalized(); b = q.cross(a); t = rv(0, math.tau); a, b = a * math.cos(t) + b * math.sin(t), b * math.cos(t) - a * math.sin(t); s = size * rv(.65, 1.3)
        g.add([p - a * s, p - b * s * .55, p + a * s, p + b * s * .55], [(0, 1, 2, 3)], m)

class Kit:
    def __init__(s, theme):
        s.theme = theme; s.col = bpy.data.collections.new('kit'); T = theme
        s.bark = material('bark', '#4a3626' if T != 'jiangnan' else '#54432f', .95, bump=.6, bscale=25)
        pal = {'autumn': [['#5e1f12', '#8f3214', '#b8501c', '#d07a26', '#8f3a18'], ['#7a4a10', '#b07a1c', '#d8a530', '#c08a24', '#8a5a14'], ['#3a4018', '#5a5a20', '#807028', '#9a7a2c', '#4a4a1c']],
               'loess': [['#3f4420', '#5a5c2a', '#77723a', '#8a7c44', '#4c4a22'], ['#6b5a26', '#8c7434', '#a88c44', '#7a6630', '#5c4c20'], ['#36401f', '#4c5628', '#666a34', '#55582c', '#3d4622']],
               'jiangnan': [['#1f4a22', '#2f6a2c', '#4a8a36', '#6aa844', '#2a5a28'], ['#2a5a30', '#3f7a3a', '#5c9a48', '#80b458', '#356a34'], ['#1c4028', '#2c5a34', '#3f7440', '#56904c', '#244c2c']]}[T]
        s.leaf = [leafmat('leaf%d' % i, p) for i, p in enumerate(pal)]; s.needle = leafmat('needle', ['#13261c', '#1d3a28', '#2a4e34', '#3a6040', '#182e20'] if T != 'loess' else ['#1e2c1c', '#2c3e26', '#3c5030', '#4c5c38', '#242f1e'])
        s.rock = material('rock', {'autumn': '#6f665c', 'loess': '#a08258', 'jiangnan': '#747b72'}[T], .95, var=.25, scale=3, bump=.8, bscale=9)
        s.trees = [s.round(i % 3) for i in range(5)] + [s.pine() for _ in range(3)]
        if T == 'jiangnan': s.trees = [s.round(0), s.round(1), s.willow(), s.willow(), s.bamboo(), s.bamboo(), s.bamboo(), s.round(2)]
        s.rocks = [s.boulder() for _ in range(5)]
        w = s; w.wall = material('plaster', {'loess': '#b9966a', 'autumn': '#c9bfa8', 'jiangnan': '#d9d4c6'}[T], .9, var=.12, scale=2.5, bump=.25, bscale=18); w.wood = material('wood', '#5a2a1c', .6, var=.2, scale=8, bump=.2); w.dark = material('dark', '#1d1512', .9); w.beam = material('beam', '#6b4a30', .8, var=.2, bump=.3)
        w.tile = material('tile', {'loess': '#6d5a48', 'autumn': '#454a52', 'jiangnan': '#3b444e'}[T], .55, var=.22, scale=5, bump=.2, spec=.5); w.ridge = material('ridge', {'loess': '#8a765e', 'autumn': '#6a6e74', 'jiangnan': '#5c6670'}[T], .6); w.stone = material('stone', '#8b857a', .9, var=.2, scale=3, bump=.5, bscale=14)
        w.brick = s.brickmat({'loess': ('#a5834f', '#8c6d40'), 'autumn': ('#8d867c', '#6f6a62'), 'jiangnan': ('#8f8f88', '#6e6f6a')}[T]); w.lamp = material('lamp', '#ffb552', .6, emit=2.2); w.gold = material('gold', '#c79a3c', .35, metal=.9)
        s.houses = [s.house(i) for i in range(3)]
    def brickmat(s, c):
        m = bpy.data.materials.new('brick'); m.use_nodes = True; n = N(m); b = n.n['Principled BSDF']; b.inputs['Roughness'].default_value = .92; co = n.new('ShaderNodeTexCoord').outputs['Object']
        t = n.new('ShaderNodeTexBrick', i_Scale=1.0); t.inputs['Color1'].default_value = hexc(c[0]); t.inputs['Color2'].default_value = hexc(c[1]); t.inputs['Mortar'].default_value = hexc('#4e4439'); t.inputs['Mortar Size'].default_value = .012; t.inputs['Brick Width'].default_value = .3; t.inputs['Row Height'].default_value = .12
        mp = n.new('ShaderNodeCombineXYZ'); sp = n.new('ShaderNodeSeparateXYZ'); n.link(co, sp.inputs[0]); n.link(n.math('ADD', sp.outputs[0], sp.outputs[1]), mp.inputs[0]); n.link(sp.outputs[2], mp.inputs[1]); n.link(mp.outputs[0], t.inputs['Vector'])
        n.link(n.mix(.45, t.outputs[0], n.ramp(n.noise(2.2, 5, .6, co), [(.3, '#5c4a36'), (.7, '#c4a988')]), 'OVERLAY'), b.inputs['Base Color']); n.link(n.bump(t.outputs[1], -.5, .03), b.inputs['Normal']); return m
    def put(s, g, name, mats, smooth=False): o = g.obj(name, mats, smooth, s.col); return o
    def round(s, k):
        g = Geo(); h = rv(.45, .65); p = [(0, 0, -.1), (rv(-.03, .03), 0, h * .5), (rv(-.06, .06), rv(-.05, .05), h)]; g.tube(p, [.075, .055, .04], 0, 7); top = Vector(p[-1])
        for i in range(5): a = i / 5 * math.tau + rv(-.3, .3); e = top + Vector((math.cos(a) * .28, math.sin(a) * .28, rv(.1, .3))); g.tube([top, e], [.03, .012], 0, 5); leaves(g, e + Vector((0, 0, .05)), rv(.24, .32), 420, .05, 1)
        leaves(g, top + Vector((0, 0, .38)), .34, 620, .05, 1); return s.put(g, 'tree', [s.bark, s.leaf[k]])
    def pine(s):
        g = Geo(); H = rv(1.25, 1.6); g.tube([(0, 0, -.1), (0, 0, H)], [.06, .01], 0, 7)
        for i in range(9):
            z = H * (.2 + .78 * i / 9); r = .44 * (1 - i / 9.6)
            for k in range(int(90 * (1 - i / 12))): a = rv(0, math.tau); q = r * rv(.35, 1); c = Vector((math.cos(a) * q, math.sin(a) * q, z - q * .38 + rv(-.03, .03))); d = Vector((math.cos(a), math.sin(a), -.5)).normalized() * .085; e = Vector((-math.sin(a), math.cos(a), 0)) * .032; g.add([c - d - e, c - d + e, c + d], [(0, 1, 2)], 1)
        return s.put(g, 'pine', [s.bark, s.needle])
    def willow(s):
        g = Geo(); top = Vector((rv(-.1, .1), 0, .75)); g.tube([(0, 0, -.1), (rv(-.05, .05), 0, .4), top], [.09, .07, .05], 0, 8); leaves(g, top + Vector((0, 0, .2)), .42, 500, .05, 1, .5)
        for i in range(70):
            a = rv(0, math.tau); r = rv(.2, .55); p = top + Vector((math.cos(a) * r, math.sin(a) * r, .3 - r * .35)); L = rv(.35, .75)
            for j in range(10): q = p + Vector((math.cos(a) * .012 * j, math.sin(a) * .012 * j, -L * j / 10)); t = rv(0, 6.3); v = Vector((math.cos(t) * .022, math.sin(t) * .022, 0)); g.add([q - v, q + Vector((0, 0, -.075)), q + v, q + Vector((0, 0, .02))], [(0, 1, 2, 3)], 1)
        return s.put(g, 'willow', [s.bark, s.leaf[1]])
    def bamboo(s):
        g = Geo()
        for i in range(8):
            x, y = rv(-.32, .32), rv(-.3, .3); H = rv(1.1, 1.65); l = (rv(-.14, .14), rv(-.1, .1)); P = [(x + l[0] * t * t, y + l[1] * t * t, H * t - .08) for t in (0, .25, .5, .75, 1)]; g.tube(P, [.022, .021, .018, .014, .006], 0, 6)
            for k in range(85):
                t = rv(.35, 1); c = Vector((x + l[0] * t * t, y + l[1] * t * t, H * t)); a = rv(0, 6.3); d = Vector((math.cos(a), math.sin(a), rv(-.7, .1))); c += d * rv(.04, .2); w = d.cross(Vector((0, 0, 1))).normalized() * .014; g.add([c - w, c + d * .1, c + w, c - d * .02], [(0, 1, 2, 3)], 1)
        cul = material('culm', '#6f8a3a', .5, var=.25); return s.put(g, 'bamboo', [cul, s.leaf[0]])
    def boulder(s):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=.5); o = bpy.context.object; sd = rv(0, 99); sq = (rv(.8, 1.2), rv(.7, 1.1), rv(.55, .9))
        for v in o.data.vertices: p = v.co.copy(); k = 1 + mn.noise(p * 2.2 + Vector((sd, 0, 0))) * .5 + mn.noise(p * 6 + Vector((0, sd, 0))) * .14; v.co = Vector((p.x * sq[0], p.y * sq[1], p.z * sq[2])) * k
        o.data.materials.append(s.rock); bpy.context.scene.collection.objects.unlink(o); s.col.objects.link(o); return o
    def roof(s, g, cx, cy, z, w, d, h, tm, rm, over=.16, hip=.45):  # 처마가 들린 기와지붕
        W, D = w / 2 + over, d / 2 + over; rw = w / 2 * hip; nx, ny = 26, 9
        def P(u, t):  # u: -1..1 폭, t: 0 용마루 1 처마
            x = u * (rw + (W - rw) * t); return x, t
        for sy in (-1, 1):
            V = [];
            for j in range(ny + 1):
                t = j / ny; zz = h * (1 - t) ** 1.55
                for i in range(nx + 1): u = i / nx * 2 - 1; lift = .13 * abs(u) ** 4 * t ** 2; V.append((cx + u * (rw + (W - rw) * t), cy + sy * D * t, z + zz + lift))
            F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]; g.add(V, F if sy > 0 else [f[::-1] for f in F], tm)
            for i in range(0, nx + 1): g.tube([Vector(V[j * (nx + 1) + i]) + Vector((0, 0, .012)) for j in range(ny + 1)], .017, tm, 5)  # 수키와
        for sx in (-1, 1):
            V = []; m = 7
            for j in range(ny + 1):
                t = j / ny; zz = h * (1 - t) ** 1.55
                for i in range(m + 1): u = i / m * 2 - 1; V.append((cx + sx * (rw + (W - rw) * t), cy + u * D * t, z + zz + .13 * abs(u) ** 4 * t ** 2))
            F = [(j * (m + 1) + i, j * (m + 1) + i + 1, (j + 1) * (m + 1) + i + 1, (j + 1) * (m + 1) + i) for j in range(ny) for i in range(m)]; g.add(V, F[::-1] if sx < 0 else [f[::-1] for f in F], tm)
            for i in range(m + 1): g.tube([Vector(V[j * (m + 1) + i]) + Vector((sx * .008, 0, .01)) for j in range(ny + 1)], .015, tm, 5)
            for sy in (-1, 1): g.tube([(cx + sx * (rw + (W - rw) * t), cy + sy * D * t, z + h * (1 - t) ** 1.55 + .13 * t ** 2 + .025) for t in [k / 8 for k in range(9)]] , [.03] * 8 + [.036], rm, 6)
        g.tube([(cx - rw - .03, cy, z + h + .05), (cx - rw * .5, cy, z + h + .02), (cx, cy, z + h + .015), (cx + rw * .5, cy, z + h + .02), (cx + rw + .03, cy, z + h + .05)], .04, rm, 6)
    def house(s, v):
        g = Geo(); w, d = 1.45, .92; h = .48; g.box((0, 0, .04), (w + .3, d + .3, .16), 5); g.box((0, 0, .12 + h / 2), (w, d, h), 0)
        for x in (-w / 2, -w / 4, w / 4, w / 2):
            for y in (-d / 2, d / 2): g.tube([(x, y, .1), (x, y, .12 + h)], .032, 1, 8)
        for z in (.13, .12 + h): g.box((0, -d / 2 - .005, z), (w, .05, .045), 1)
        g.box((0, -d / 2 - .012, .32), (.3, .03, .4), 2); g.box((-.075, -d / 2 - .03, .31), (.135, .02, .37), 1); g.box((.075, -d / 2 - .03, .31), (.135, .02, .37), 1)
        for x in (-w * .36, w * .36):
            g.box((x, -d / 2 - .012, .36), (.26, .03, .2), 6 if v % 2 else 2)
            for k in range(5): g.box((x - .1 + k * .05, -d / 2 - .03, .36), (.012, .015, .2), 1)
            g.box((x, -d / 2 - .03, .36), (.26, .015, .012), 1)
        s.roof(g, 0, 0, .12 + h, w, d, .42, 3, 4); g.box((w * .28, .12, .12 + h + .36), (.1, .1, .22), 5); return s.put(g, 'house', [s.wall, s.wood, s.dark, s.tile, s.ridge, s.stone, s.lamp])
    def tower(s, cx, cy, flag=None):  # 본영 누각
        g = Geo(); g.box((0, 0, .1), (1.0, .9, .34), 5, taper=.92)
        for i in range(4): g.box((0, -.47 - .05 * (3 - i), .035 + i * .06), (.34, .1, .06 + i * .001), 5)
        def tier(z, w, d, h, rh):
            g.box((0, 0, z + h / 2), (w - .1, d - .1, h), 0); g.box((0, -(d - .1) / 2 - .01, z + h * .48), (w * .5, .03, h * .6), 6)
            for k in range(7): g.box((-w * .24 + k * w * .08, -(d - .1) / 2 - .03, z + h * .48), (.012, .015, h * .6), 1)
            for x in (-w / 2, -w / 6, w / 6, w / 2):
                for y in (-d / 2, d / 2): g.tube([(x, y, z), (x, y, z + h)], .03, 1, 8)
            for y in (-d / 2, d / 2): g.box((0, y, z + h - .02), (w + .04, .05, .05), 1); g.box((0, y, z + .1), (w, .02, .025), 1)
            s.roof(g, 0, 0, z + h, w, d, rh, 3, 4, .2)
        tier(.27, .82, .72, .42, .26); tier(.86, .56, .5, .32, .34); g.lathe([(.0, .3), (.035, .24), (.02, .18), (.045, .1), (.03, 0)], 7, 10, (0, 0, 1.52)); o = g.obj('tower', [s.wall, s.wood, s.dark, s.tile, s.ridge, s.stone, s.lamp, s.gold]); o.location = (cx, cy, 0); return o
    def flag(s, x, y, color, h=1.5, w=.55, z=0, rot=0):
        g = Geo(); g.tube([(0, 0, 0), (0, 0, h)], .016, 0, 6); g.lathe([(0, .08), (.03, .03), (0, 0)], 2, 8, (0, 0, h)); nx, nz = 14, 8; V = []
        for j in range(nz + 1):
            for i in range(nx + 1): u = i / nx; V.append((u * w, math.sin(u * 7 + j * .3) * .05 * u, h - .04 - j / nz * h * .42 - u * u * .05))
        g.add(V, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)], 1); o = g.obj('flag', [s.beam, material('cloth' + color, color, .8, var=.15, sheen=.4), s.gold]); o.location = (x, y, z); o.rotation_euler = (0, 0, rot); return o
