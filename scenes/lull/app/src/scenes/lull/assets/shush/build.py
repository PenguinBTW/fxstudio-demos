# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# The Shush: a gaunt, hunched papier-mâché figure (2.3 m) made of pasted book pages, with a blank oval mask for a
# face (a thin slit where a mouth would be) and very long bony hands. Its one gesture is the oldest one in a
# library: a long finger pressed to its lips — shh. It moves only when unlit, so it is five held poses
# (pose0..pose4), each its own part, toggled in code:
#   0 shh (finger to lips) · 1 pointing at you · 2 both hands reaching · 3 hands raised, fingers spread · 4 pressed to glass
# Skin modifier + subdivision on a joint skeleton, displaced lumpy. Faces −Y in Blender (= +Z in three).
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
from mathutils import Vector
reset()
paper, slit = mat('paper_skin', (0.84, 0.79, 0.68), 0.8), mat('slit_dark', (0.06, 0.04, 0.03), 0.9)

def hand(J, E, R, pre, wrist, fwd, up, side, mode):
    """Long-fingered hand. fwd = direction the fingers point, up = palm normal side. mode: 'shh' (index straight, rest
    curled into the palm), 'point', 'reach' (all straight, slight spread), 'spread' (wide), 'flat' (pressed)."""
    fwd, up = Vector(fwd).normalized(), Vector(up).normalized(); lat = fwd.cross(up).normalized() * side
    W = Vector(wrist); P = W + fwd * 0.09
    J[pre + 'pa'] = tuple(P); R[pre + 'pa'] = 0.034; E.append((pre + 'wr', pre + 'pa'))
    spreads = {'shh': 0.05, 'point': 0.05, 'reach': 0.12, 'spread': 0.35, 'flat': 0.15}[mode]
    for k in range(4):
        off = (k - 1.5) * 0.022; base = P + fwd * 0.04 + lat * off
        straight = mode in ('reach', 'spread', 'flat') or (k == 1 and mode in ('shh', 'point'))
        L = [0.075, 0.055, 0.045]; L = [l * (1.15 if k == 1 else 1.0 if k == 2 else 0.9) for l in L]
        d = (fwd + lat * spreads * (k - 1.5) * 0.7).normalized(); pts = [base]; cur = base
        for j in range(3):
            if not straight: d = (d * math.cos(1.1) - up * math.sin(1.1)).normalized()   # curl into the palm
            cur = cur + d * L[j]; pts.append(cur)
        names = [f'{pre}f{k}{j}' for j in range(4)]
        for j, (n, p) in enumerate(zip(names, pts)): J[n] = tuple(p); R[n] = [0.012, 0.011, 0.0095, 0.008][j] * (1.12 if j > 0 else 1.0)
        E.append((pre + 'pa', names[0])); E += [(names[j], names[j + 1]) for j in range(3)]
    t0 = P - fwd * 0.02 + lat * -0.04 + up * 0.01; t1 = t0 + (fwd * 0.5 - lat * 0.6).normalized() * 0.05; t2 = t1 + (fwd * 0.8 - lat * 0.2).normalized() * 0.04
    for n, p, r in ((pre + 'th0', t0, 0.013), (pre + 'th1', t1, 0.011), (pre + 'th2', t2, 0.009)): J[n] = tuple(p); R[n] = r
    E += [(pre + 'pa', pre + 'th0'), (pre + 'th0', pre + 'th1'), (pre + 'th1', pre + 'th2')]

def skeleton(pose):
    J, E, R = {}, [], {}
    def j(n, p, r): J[n] = p; R[n] = r
    lean = [0.0, 0.05, 0.12, 0.08, 0.25][pose]
    j('pelvis', (0, 0, 1.0), 0.11); j('spine', (0, -0.06 - lean * 0.4, 1.4), 0.085); j('chest', (0, -0.16 - lean, 1.72 - lean * 0.2), 0.125)
    j('neck', (0, -0.24 - lean * 1.1, 1.9 - lean * 0.3), 0.042)
    E += [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neck')]
    head = Vector(J['neck']) + Vector((0, -0.06 - lean * 0.3, 0.17 - lean * 0.08))
    j('nape', tuple(head + Vector((0, 0.03, -0.07))), 0.04); E.append(('neck', 'nape'))   # the neck runs up into the mask
    # arms: shoulder, elbow, wrist (+ hand); both very long (fingers reach the knee when hanging)
    arms = {
        0: [((-0.3, -0.12, 1.2), (-0.32, -0.14, 0.72), (0, -0.2, -1), (0, -1, 0)),
            ((0.24, -0.48, 1.48), (0.06, -0.5, 1.84), (-0.06, 0.12, 1), (0, -1, 0))],
        1: [((-0.3, -0.12, 1.2), (-0.32, -0.14, 0.72), (0, -0.2, -1), (0, -1, 0)), ((0.28, -0.48, 1.68), (0.22, -0.9, 1.74), (0, -1, 0.05), (0, 0, 1))],
        2: [((-0.28, -0.5, 1.55), (-0.24, -0.95, 1.58), (0, -1, 0), (0, 0, 1)), ((0.28, -0.5, 1.55), (0.24, -0.95, 1.58), (0, -1, 0), (0, 0, 1))],
        3: [((-0.34, -0.4, 1.9), (-0.32, -0.72, 2.26), (0, -0.4, 1), (0, -1, 0)), ((0.34, -0.4, 1.9), (0.32, -0.72, 2.26), (0, -0.4, 1), (0, -1, 0))],
        4: [((-0.42, -0.55, 1.72), (-0.46, -0.86, 1.98), (0, -0.25, 1), (0, -1, 0)), ((0.42, -0.55, 1.72), (0.46, -0.86, 1.98), (0, -0.25, 1), (0, -1, 0))],
    }[pose]
    modes = {0: ('flat', 'shh'), 1: ('flat', 'point'), 2: ('reach', 'reach'), 3: ('spread', 'spread'), 4: ('flat', 'flat')}[pose]
    for (side, (el, wr, fwd, up), mode) in zip((-1, 1), arms, modes):
        S = 'L' if side < 0 else 'R'
        j(f'sh{S}', (0.21 * side, -0.17 - lean, 1.78 - lean * 0.2), 0.05); j(f'el{S}', el, 0.038); j(f'{S}wr', wr, 0.028)
        j(f'el{S}b', tuple((Vector(el) * 0.85 + Vector(J[f'sh{S}']) * 0.15)), 0.042)          # knobbed elbow
        E += [('chest', f'sh{S}'), (f'sh{S}', f'el{S}b'), (f'el{S}b', f'el{S}'), (f'el{S}', f'{S}wr')]
        hand(J, E, R, S, wr, fwd, up, side, mode)
        j(f'hip{S}', (0.11 * side, 0, 0.96), 0.065); j(f'kn{S}', (0.13 * side, -0.1, 0.52), 0.05); j(f'an{S}', (0.13 * side, 0, 0.09), 0.033); j(f'to{S}', (0.13 * side, -0.17, 0.03), 0.028)
        E += [('pelvis', f'hip{S}'), (f'hip{S}', f'kn{S}'), (f'kn{S}', f'an{S}'), (f'an{S}', f'to{S}')]
    return J, E, R, head

for pose in range(5):
    J, E, R, head = skeleton(pose)
    names = list(J.keys()); ix = {n: i for i, n in enumerate(names)}
    me = bpy.data.meshes.new(f'pose{pose}'); me.from_pydata([J[n] for n in names], [(ix[a], ix[b]) for a, b in E], [])
    ob = bpy.data.objects.new(f'pose{pose}', me); link(ob, None, f'pose{pose}')
    add_mod(ob, 'SKIN')
    for i, sv in enumerate(ob.data.skin_vertices[0].data): sv.radius = (R[names[i]], R[names[i]])
    ob.data.skin_vertices[0].data[ix['pelvis']].use_root = True
    add_mod(ob, 'SUBSURF', levels=2)
    tex = bpy.data.textures.new(f'lump{pose}', 'CLOUDS'); tex.noise_scale = 0.05
    add_mod(ob, 'DISPLACE', texture=tex, strength=0.01, mid_level=0.5)
    apply_mods(ob); ob.data.materials.append(paper)
    for p in ob.data.polygons: p.use_smooth = True
    # the mask: a smooth, slightly long oval, tilted down; a thin dark slit for a mouth; faint brow ridge
    hb = bmesh.new(); hb.loops.layers.uv.new('UVMap'); bmesh.ops.create_uvsphere(hb, u_segments=32, v_segments=20, radius=1.0, calc_uvs=True)
    for v in hb.verts: v.co = Vector((v.co.x * 0.105, v.co.y * 0.12 - 0.012 * max(0.0, -v.co.y) * (1 - v.co.z ** 2), v.co.z * 0.15))
    hd = mesh_obj(f'mask{pose}', hb, paper, ob, loc=tuple(head)); hd.rotation_euler = (0.25 + [0, 0.15, 0.25, -0.15, 0.5][pose], 0, [0, 0.12, 0, 0, 0][pose])
    sb = bmesh.new(); bmesh.ops.create_cube(sb, size=1); bmesh.ops.scale(sb, vec=(0.06, 0.012, 0.006), verts=sb.verts); bmesh.ops.translate(sb, vec=(0, -0.117, -0.05), verts=sb.verts)
    mesh_obj(f'slit{pose}', sb, slit, hd)
    ob.location = (pose * 1.6, 0, 0)
bpy.context.view_layer.update()
ao_bake([o for o in bpy.data.objects if o.type == 'MESH'], rays=12, dist=0.25, strength=0.6)
for o in bpy.data.objects:
    if o.parent is None: o.location = (0, 0, 0)
export(HERE)
