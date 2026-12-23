# 공용 도구: 메시 만들기, 재질, 카메라, 렌더 설정 (Blender Python, pip install bpy)
import bpy, math, random, json, os, subprocess
import numpy as np
from mathutils import Vector, Matrix, noise as mn
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PITCH = math.radians(52)           # 전장을 내려다보는 각도
PPU = 88                           # 한 칸의 픽셀 수

def data():
    js = "require('./data.js');console.log(JSON.stringify({S:DATA.STAGES.map(s=>({id:s.id,theme:s.theme,map:s.map})),W:DATA.WHO}))"
    return json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    c.device = 'CPU'; c.samples = 40; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transparent_max_bounces = 12
    s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True
    return s

def hexc(h, a=1):
    h = h.lstrip('#'); v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in v) + (a,)

def mesh(name, verts, faces, mat=None, smooth=False, coll=None, mats=None, idx=None):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in verts], [], faces); m.update()
    if smooth: m.shade_smooth()
    for x in (mats or ([mat] if mat else [])): m.materials.append(x)
    if idx is not None: m.polygons.foreach_set('material_index', idx)
    o = bpy.data.objects.new(name, m); (coll or bpy.context.scene.collection).objects.link(o); return o

def link(src, loc=(0, 0, 0), rot=0, scale=1, coll=None):
    o = bpy.data.objects.new(src.name, src.data); o.location = loc; o.rotation_euler = (0, 0, rot) if not isinstance(rot, tuple) else rot
    o.scale = (scale,) * 3 if not isinstance(scale, tuple) else scale; (coll or bpy.context.scene.collection).objects.link(o); return o

class Geo:  # 여러 도형을 한 메시로 모은다
    def __init__(s): s.v, s.f, s.i = [], [], []
    def add(s, v, f, m=0):
        b = len(s.v); s.v += [tuple(x) for x in v]; s.f += [tuple(b + k for k in q) for q in f]; s.i += [m] * len(f)
    def box(s, c, d, m=0, rz=0, taper=1):
        x, y, z = [k / 2 for k in d]; V = []
        for sz in (-1, 1):
            t = taper if sz > 0 else 1
            for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                a, b = sx * x * t, sy * y * t; V.append((c[0] + a * math.cos(rz) - b * math.sin(rz), c[1] + a * math.sin(rz) + b * math.cos(rz), c[2] + sz * z))
        s.add(V, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m)
    def tube(s, pts, r, m=0, n=8, cap=True):  # 점을 잇는 관. r은 수 또는 점별 목록
        pts = [Vector(p) for p in pts]; R = r if isinstance(r, (list, tuple)) else [r] * len(pts); V = []; F = []; up = Vector((0, 0, 1))
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); a = d.cross(up if abs(d.z) < .95 else Vector((1, 0, 0))).normalized(); b = d.cross(a)
            for k in range(n): t = k / n * math.tau; V.append(p + (a * math.cos(t) + b * math.sin(t)) * R[i])
        for i in range(len(pts) - 1):
            for k in range(n): F.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
        if cap: F += [tuple(range(n)), tuple((len(pts) - 1) * n + k for k in reversed(range(n)))]
        s.add(V, F, m)
    def lathe(s, prof, m=0, n=16, c=(0, 0, 0), sx=1, sy=1):  # (반지름, 높이) 회전체
        V = []; F = []
        for r, z in prof:
            for k in range(n): t = k / n * math.tau; V.append((c[0] + r * math.cos(t) * sx, c[1] + r * math.sin(t) * sy, c[2] + z))
        for i in range(len(prof) - 1):
            for k in range(n): F.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
        s.add(V, F, m)
    def obj(s, name, mats, smooth=False, coll=None): return mesh(name, s.v, s.f, mats=mats, idx=s.i, smooth=smooth, coll=coll)

# ── 재질 ─────────────────────────────
class N:
    def __init__(s, mat): s.t = mat.node_tree; s.n = s.t.nodes; s.l = s.t.links
    def new(s, t, **k):
        n = s.n.new(t)
        for a, b in k.items():
            if a.startswith('i_'):
                q = a[2:].replace('_', ' '); (n.inputs[int(q)] if q.isdigit() else n.inputs[q]).default_value = b
            else: setattr(n, a, b)
        return n
    def link(s, a, b): s.l.new(a, b)
    def ramp(s, fac, stops, mode='LINEAR'):
        r = s.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = mode; e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for el, (p, c) in zip(e, stops): el.position = p; el.color = hexc(c) if isinstance(c, str) else (c, c, c, 1)
        s.link(fac, r.inputs[0]); return r.outputs[0]
    def noise(s, scale, detail=4, rough=.55, vec=None, dist=0):
        n = s.new('ShaderNodeTexNoise', i_Scale=scale, i_Detail=detail, i_Roughness=rough, i_Distortion=dist)
        if vec: s.link(vec, n.inputs['Vector'])
        return n.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        m = s.new('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        for v, k in ((f, 0), (a, 6), (b, 7)):
            if hasattr(v, 'is_output'): s.link(v, m.inputs[k])
            else: m.inputs[k].default_value = hexc(v) if isinstance(v, str) else v
        return m.outputs[2]
    def math(s, op, a, b=0):
        m = s.new('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b)):
            if hasattr(v, 'is_output'): s.link(v, m.inputs[i])
            else: m.inputs[i].default_value = v
        return m.outputs[0]
    def bump(s, h, k=.3, d=.05):
        b = s.new('ShaderNodeBump', i_Strength=k, i_Distance=d); s.link(h, b.inputs['Height']); return b.outputs[0]

def material(name, color='#888888', rough=.8, metal=0, var=.12, scale=6, bump=0, bscale=30, sheen=0, trans=0, spec=.3, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = N(m); b = n.n['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    co = n.new('ShaderNodeTexCoord').outputs['Object']; f = n.noise(scale, 4, .6, co); c = hexc(color)
    lo = tuple(x * (1 - var * 2) for x in c[:3]) + (1,); hi = tuple(min(1, x * (1 + var * 2)) for x in c[:3]) + (1,)
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .7; r.color_ramp.elements[0].color = lo; r.color_ramp.elements[1].color = hi; n.link(f, r.inputs[0])
    n.link(r.outputs[0], b.inputs['Base Color'])
    if bump: n.link(n.bump(n.noise(bscale, 5, .6, co), bump, .03), b.inputs['Normal'])
    if trans: b.inputs['Transmission Weight'].default_value = 0; b.inputs['Subsurface Weight'].default_value = trans; b.inputs['Subsurface Radius'].default_value = (.05, .05, .02)
    if sheen: b.inputs['Sheen Weight'].default_value = sheen
    if emit: n.link(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    return m

def leafmat(name, cols, rough=.7):  # 잎마다 색이 조금씩 다르다
    m = bpy.data.materials.new(name); m.use_nodes = True; n = N(m); b = n.n['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = .2
    g = n.new('ShaderNodeNewGeometry').outputs['Random Per Island']; o = n.new('ShaderNodeObjectInfo').outputs['Random']
    f = n.math('ADD', n.math('MULTIPLY', g, .62), n.math('MULTIPLY', o, .38)); c = n.ramp(f, [(i / (len(cols) - 1), k) for i, k in enumerate(cols)])
    n.link(c, b.inputs['Base Color']); tr = n.new('ShaderNodeBsdfTranslucent'); n.link(c, tr.inputs[0]); mx = n.new('ShaderNodeMixShader', i_0=.28); n.link(b.outputs[0], mx.inputs[1]); n.link(tr.outputs[0], mx.inputs[2]); n.link(mx.outputs[0], n.n['Material Output'].inputs[0]); return m

def sun(rot, energy, color, angle=3):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = energy; l.color = hexc(color)[:3]; l.angle = math.radians(angle); o = bpy.data.objects.new('sun', l); o.rotation_euler = [math.radians(a) for a in rot]; bpy.context.scene.collection.objects.link(o); return o
def sky(top, bottom, strength=1):
    n = N(bpy.context.scene.world); bg = n.n.get('Background') or n.new('ShaderNodeBackground'); out = n.n.get('World Output') or n.new('ShaderNodeOutputWorld'); n.link(bg.outputs[0], out.inputs[0])
    g = n.new('ShaderNodeTexCoord').outputs['Generated']; z = n.new('ShaderNodeSeparateXYZ'); n.link(g, z.inputs[0]); n.link(n.ramp(n.math('ADD', n.math('MULTIPLY', z.outputs[2], .5), .5), [(.35, bottom), (.8, top)]), bg.inputs[0]); bg.inputs[1].default_value = strength

def render(path, w, h, samples=40, film=False):
    s = bpy.context.scene; s.render.resolution_x = int(w); s.render.resolution_y = int(h); s.render.resolution_percentage = 100; s.cycles.samples = samples; s.render.film_transparent = film
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA' if film else 'RGB'; s.render.filepath = path; bpy.ops.render.render(write_still=True)
def ortho(cx, cy, width, pitch=PITCH, dist=60):
    c = bpy.data.cameras.new('cam'); c.type = 'ORTHO'; c.ortho_scale = width; c.clip_end = 200; o = bpy.data.objects.new('cam', c); bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = (math.pi / 2 - pitch, 0, 0); o.location = (cx, cy - math.cos(pitch) * dist, math.sin(pitch) * dist); bpy.context.scene.camera = o; return o
