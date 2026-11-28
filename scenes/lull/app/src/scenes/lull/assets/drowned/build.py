# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# The Drowned: a far-too-long pale figure floating face-down just under the surface. Blank egg of a head, arms that
# reach out ahead of it with one joint too many each, long trailing fingers, and a crest of small fingers growing
# along its spine like weed. One skin-modifier mesh 'body', laid out for the spine-follow rig: fingertips at x = 0,
# the body extending toward −X (head ≈ −2.55, feet ≈ −6.45). Blender Z = up (its back), Y = lateral.
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
from mathutils import Vector
reset()
skin = mat('drowned_skin', (0.86, 0.84, 0.8), 0.6)
J, E, R = {}, [], {}
def j(n, p, r): J[n] = p; R[n] = r
def e(a, b): E.append((a, b))
# head (a smooth elongated egg, face down), neck, chest, waist, pelvis
j('crown', (-2.32, 0, 0.04), 0.13); j('head', (-2.55, 0, 0.02), 0.165); j('neck', (-2.86, 0, 0.02), 0.05)
j('chest', (-3.2, 0, 0.04), 0.15); j('ribs', (-3.55, 0, 0.05), 0.145); j('waist', (-3.95, 0, 0.03), 0.115); j('pelvis', (-4.35, 0, 0.03), 0.15)
for a, b in [('crown', 'head'), ('head', 'neck'), ('neck', 'chest'), ('chest', 'ribs'), ('ribs', 'waist'), ('waist', 'pelvis')]: e(a, b)
for sd in (-1, 1):
    S = 'L' if sd < 0 else 'R'
    # arms reaching ahead past the head: shoulder, three elbows (one too many), wrist, palm
    pts = [(-3.15, 0.24, 0.02, 0.07), (-2.6, 0.36, -0.05, 0.05), (-1.95, 0.31, -0.09, 0.048), (-1.3, 0.35, -0.06, 0.045), (-0.78, 0.29, -0.05, 0.032), (-0.64, 0.28, -0.05, 0.04)]
    names = [f'{S}a{i}' for i in range(len(pts))]
    for n, (x, y, z, r) in zip(names, pts): j(n, (x, y * sd, z), r)
    e('chest', names[0]); [e(names[i], names[i + 1]) for i in range(len(names) - 1)]
    for i in (1, 2, 3): j(f'{S}k{i}', (pts[i][0] + 0.03, pts[i][1] * sd, pts[i][2] + 0.025), pts[i][3] * 1.12); e(names[i], f'{S}k{i}')   # knobbed joints
    # four long trailing fingers (to x ≈ 0), drooping and splayed, three phalanges each
    # a big splayed hand: four long fingers fanning wide (clearly fingers, not a paddle) and a thumb
    for k in range(4):
        prev = names[-1]; spread = (k - 1.5) * 0.11
        for s in range(3):
            x = -0.62 + 0.19 * (s + 1) * (1.0 - 0.1 * abs(k - 1.5)); yy = (0.28 + spread * (s + 1) * 0.55) * sd; z = -0.05 - 0.025 * (s + 1) * (1 + 0.4 * abs(k - 1.5))
            n = f'{S}f{k}{s}'; j(n, (x, yy, z), [0.02, 0.017, 0.013][s]); e(prev, n); prev = n
    prev = names[-1]
    for s in range(2):
        n = f'{S}th{s}'; j(n, (-0.66 + 0.1 * (s + 1), (0.28 - 0.1 * (s + 1)) * sd, -0.07), [0.02, 0.015][s]); e(prev, n); prev = n
    # legs trailing behind, slightly apart, feet pointed
    lp = [(-4.42, 0.12, 0.02, 0.1), (-5.3, 0.14, -0.02, 0.07), (-5.36, 0.14, -0.0, 0.075), (-6.2, 0.13, -0.03, 0.045), (-6.45, 0.13, -0.1, 0.03)]
    ln = [f'{S}l{i}' for i in range(len(lp))]
    for n, (x, y, z, r) in zip(ln, lp): j(n, (x, y * sd, z), r)
    e('pelvis', ln[0]); [e(ln[i], ln[i + 1]) for i in range(len(ln) - 1)]
# a crest of small fingers along the spine, curling up and back like weed
for k in range(18):
    x0 = -3.0 - k * 0.075; sd = 1 if k % 2 else -1
    base = f'c{k}'; j(base, (x0, 0.045 * sd, 0.14 - 0.01 * abs(k - 9) / 9), 0.016)
    e('chest' if x0 > -3.35 else 'ribs' if x0 > -3.75 else 'waist', base)
    prev = base
    for s in range(3):
        n = f'c{k}_{s}'; L = 0.07 + 0.03 * ((k * 7) % 5) / 4
        j(n, (x0 - L * 0.6 * (s + 1), 0.045 * sd + 0.02 * sd * (s + 1), 0.14 + L * (s + 1) * (0.8 - 0.25 * s)), [0.013, 0.011, 0.009][s]); e(prev, n); prev = n
names = list(J); ix = {n: i for i, n in enumerate(names)}
me = bpy.data.meshes.new('body'); me.from_pydata([J[n] for n in names], [(ix[a], ix[b]) for a, b in E], [])
ob = bpy.data.objects.new('body', me); link(ob, None, 'body')
add_mod(ob, 'SKIN')
for i, sv in enumerate(ob.data.skin_vertices[0].data): sv.radius = (R[names[i]], R[names[i]] * (0.75 if names[i] in ('chest', 'ribs', 'waist', 'pelvis') else 1.0))
ob.data.skin_vertices[0].data[ix['chest']].use_root = True
add_mod(ob, 'SUBSURF', levels=2)
tex = bpy.data.textures.new('dr_lump', 'CLOUDS'); tex.noise_scale = 0.06
add_mod(ob, 'DISPLACE', texture=tex, strength=0.008, mid_level=0.5)
apply_mods(ob); ob.data.materials.append(skin)
for p in ob.data.polygons: p.use_smooth = True
bpy.context.view_layer.update()
ao_bake([ob], rays=10, dist=0.25, strength=0.55)

# ---------------------------------------------------------------- the risen form (the scare)
# The same thing, standing up out of the deep end: an emaciated, hunched upper body, a blank head buried under long
# black wet hair that hangs in clumps over its face and down its chest and back, and the over-long arms (pivot at
# the shoulder, hanging along −Z; code swings them forward over the pool edge). Root 'risen' at the waterline.
import random
rng = random.Random(11)
hair_mat = mat('drowned_hair', (0.015, 0.014, 0.016), 0.22)
risen = empty('risen', (0, 0, 0), None, 'risen')
J, E, R = {}, [], {}
for n, p, r in [('pelvis', (0, 0.05, -1.3), 0.15), ('waist', (0, 0.0, -0.7), 0.12), ('belly', (0, -0.02, -0.15), 0.13), ('ribs', (0, -0.05, 0.3), 0.155),
                ('chest', (0, -0.1, 0.62), 0.165), ('neck', (0, -0.2, 0.92), 0.055), ('nape', (0, -0.24, 1.02), 0.06)]: J[n] = p; R[n] = r
for a, b in [('pelvis', 'waist'), ('waist', 'belly'), ('belly', 'ribs'), ('ribs', 'chest'), ('chest', 'neck'), ('neck', 'nape')]: E.append((a, b))
for sd in (-1, 1):
    S = 'L' if sd < 0 else 'R'; J[f'sh{S}'] = (0.27 * sd, -0.12, 0.7); R[f'sh{S}'] = 0.075; E.append(('chest', f'sh{S}'))
    J[f'cl{S}'] = (0.14 * sd, -0.18, 0.78); R[f'cl{S}'] = 0.03; E.append(('chest', f'cl{S}'))           # collarbones
names = list(J); ix = {n: i for i, n in enumerate(names)}
me = bpy.data.meshes.new('r_torso'); me.from_pydata([J[n] for n in names], [(ix[a], ix[b]) for a, b in E], [])
tor = bpy.data.objects.new('r_torso', me); link(tor, risen, 'r_torso')
add_mod(tor, 'SKIN')
for i, sv in enumerate(tor.data.skin_vertices[0].data): sv.radius = (R[names[i]] * 1.15, R[names[i]] * 0.8)
tor.data.skin_vertices[0].data[ix['chest']].use_root = True
add_mod(tor, 'SUBSURF', levels=2); tx = bpy.data.textures.new('r_lump', 'CLOUDS'); tx.noise_scale = 0.05
add_mod(tor, 'DISPLACE', texture=tx, strength=0.012, mid_level=0.5); apply_mods(tor); tor.data.materials.append(skin)
for p in tor.data.polygons: p.use_smooth = True
# head: a long blank egg tipped forward
hb = bmesh.new(); bmesh.ops.create_uvsphere(hb, u_segments=28, v_segments=18, radius=1.0)
for v in hb.verts: v.co = Vector((v.co.x * 0.12, v.co.y * 0.135, v.co.z * 0.165))
head = mesh_obj('r_head', hb, skin, risen, 'r_head', loc=(0, -0.3, 1.16)); head.rotation_euler = (0.35, 0, 0)
# hair: clumped wet strands from the crown, hanging over the face to the chest and down the back
hb2 = bmesh.new()
def strand(root, length, lean, sway, r0):
    pts = []; p = Vector(root); d = Vector((lean[0], lean[1], -1)).normalized()
    for k in range(9):
        u = k / 8; pts.append(p.copy()); p = p + d * (length / 8) + Vector((sway * math.sin(u * 5 + root[0] * 20) * 0.01, sway * 0.006, 0)); d = (d + Vector((0, 0, -0.35))).normalized()
    rings = []
    for k, c in enumerate(pts):
        rr = r0 * (1 - 0.75 * k / 8); ring = []
        tg = (pts[min(k + 1, 8)] - pts[max(k - 1, 0)]).normalized(); a1 = tg.orthogonal().normalized(); a2 = tg.cross(a1)
        for m in range(5): ang = 2 * math.pi * m / 5; ring.append(hb2.verts.new(c + (a1 * math.cos(ang) + a2 * math.sin(ang)) * rr))
        rings.append(ring)
    for k in range(8):
        for m in range(5): hb2.faces.new((rings[k][m], rings[k][(m + 1) % 5], rings[k + 1][(m + 1) % 5], rings[k + 1][m]))
hc = Vector((0, -0.3, 1.16))
for c in range(34):
    th = rng.uniform(-1.25, 1.25); ph = rng.uniform(0.1, 1.2)                     # around the crown
    front = math.cos(th) > 0.2 and rng.random() < 0.6                              # a curtain over the face
    base = hc + Vector((0.11 * math.sin(th), -0.12 * math.cos(th) * (1 if front else -0.6), 0.1 + 0.05 * math.cos(ph)))
    L = rng.uniform(0.75, 1.0) if front else rng.uniform(1.0, 1.45)
    lean = (0.25 * math.sin(th), -0.35 if front else 0.4)
    for k in range(5):
        off = Vector((rng.uniform(-0.02, 0.02), rng.uniform(-0.02, 0.02), rng.uniform(-0.01, 0.01)))
        strand(base + off, L * rng.uniform(0.85, 1.05), lean, rng.uniform(0.5, 1.5), rng.uniform(0.006, 0.011))
hair = mesh_obj('r_hair', hb2, hair_mat, risen, 'r_hair')
for p in hair.data.polygons: p.use_smooth = True
# arms (pivot at the shoulder, hanging down −Z), three elbows, long splayed fingers
for sd in (-1, 1):
    S = 'L' if sd < 0 else 'R'; J, E, R = {}, [], {}
    pts = [(0, 0, 0, 0.07), (0.02 * sd, 0, -0.52, 0.05), (0.01 * sd, -0.02, -1.0, 0.048), (0.02 * sd, -0.03, -1.45, 0.044), (0.02 * sd, -0.03, -1.85, 0.032), (0.02 * sd, -0.04, -1.97, 0.04)]
    nm = [f'a{i}' for i in range(len(pts))]
    for n, (x, y, z, r) in zip(nm, pts): J[n] = (x, y, z); R[n] = r
    for i in range(len(nm) - 1): E.append((nm[i], nm[i + 1]))
    for i in (1, 2, 3): J[f'k{i}'] = (pts[i][0], pts[i][1] + 0.03, pts[i][2] + 0.02); R[f'k{i}'] = pts[i][3] * 1.15; E.append((nm[i], f'k{i}'))
    for k in range(4):
        prev = nm[-1]; spread = (k - 1.5) * 0.06
        for s in range(3):
            n = f'f{k}{s}'; J[n] = (0.02 * sd + spread * (s + 1) * 0.8 * sd, -0.04 - 0.015 * (s + 1), -1.97 - 0.13 * (s + 1)); R[n] = [0.018, 0.015, 0.012][s]; E.append((prev, n)); prev = n
    prev = nm[-1]
    for s in range(2): n = f'th{s}'; J[n] = ((0.02 + 0.05 * (s + 1)) * -sd * -1, -0.07 * (s + 1), -1.97 - 0.06 * (s + 1)); R[n] = 0.016; E.append((prev, n)); prev = n
    names = list(J); ix = {n: i for i, n in enumerate(names)}
    me = bpy.data.meshes.new(f'r_arm{S}'); me.from_pydata([J[n] for n in names], [(ix[a], ix[b]) for a, b in E], [])
    ob = bpy.data.objects.new(f'r_arm{S}', me); link(ob, risen, f'r_arm{S}')
    add_mod(ob, 'SKIN')
    for i, sv in enumerate(ob.data.skin_vertices[0].data): sv.radius = (R[names[i]], R[names[i]])
    ob.data.skin_vertices[0].data[ix['a0']].use_root = True
    add_mod(ob, 'SUBSURF', levels=2); apply_mods(ob); ob.data.materials.append(skin)
    for p in ob.data.polygons: p.use_smooth = True
    ob.location = (0.27 * sd, -0.12, 0.7)
export(HERE)
