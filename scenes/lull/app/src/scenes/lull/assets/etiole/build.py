# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# The Etiole: grown in the dark, it turns toward the brightest light and smothers it. Parts:
#   disc    — a 1.6 m slightly concave head (face normal +Z here = +Y in three) packed with ~340 seed-nubs in a
#             golden-angle spiral, a fleshy irregular rim, ribbed underside and a short neck.
#   segment — one fibrous stalk section (length 1 along +Z from its base, r 0.17) that the scene chains along a curve.
#   leaf    — a papery, translucent etiolated leaf (UV'd) hung off the stalk.
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
reset()
tissue, nub, leafm = mat('etiole_tissue', (0.9, 0.87, 0.72), 0.55), mat('etiole_nub', (0.78, 0.7, 0.5), 0.5), mat('etiole_leaf', (0.85, 0.85, 0.62), 0.6)
GA = math.pi * (3 - math.sqrt(5))
# disc: concave dish built as rings, rim wobble
bm = bmesh.new(); R, rings, seg = 0.8, 14, 64; rows = []
for i in range(rings + 1):
    u = i / rings; r = R * u
    row = []
    for k in range(seg):
        a = 2 * math.pi * k / seg; wob = 1 + 0.05 * math.sin(a * 5 + 1) + 0.03 * math.sin(a * 11) if i == rings else 1
        z = 0.1 * u * u + (0.08 * math.sin(a * 7) * u ** 6)
        row.append(bm.verts.new((r * wob * math.cos(a), r * wob * math.sin(a), z)))
    rows.append(row)
c = bm.verts.new((0, 0, 0))
for k in range(seg): bm.faces.new((c, rows[1][k], rows[1][(k + 1) % seg]))
for i in range(1, rings):
    for k in range(seg): bm.faces.new((rows[i][k], rows[i + 1][k], rows[i + 1][(k + 1) % seg], rows[i][(k + 1) % seg]))
# underside: a shallow cone back to the neck
back = [bm.verts.new((0.82 * R * math.cos(2 * math.pi * k / seg), 0.82 * R * math.sin(2 * math.pi * k / seg), -0.12)) for k in range(seg)]
neck = [bm.verts.new((0.16 * math.cos(2 * math.pi * k / seg), 0.16 * math.sin(2 * math.pi * k / seg), -0.45)) for k in range(seg)]
for k in range(seg):
    bm.faces.new((rows[rings][(k + 1) % seg], rows[rings][k], back[k], back[(k + 1) % seg]))
    bm.faces.new((back[(k + 1) % seg], back[k], neck[k], neck[(k + 1) % seg]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
disc = mesh_obj('disc', bm, tissue, None, 'disc')
add_mod(disc, 'SUBSURF', levels=1); apply_mods(disc)
# seed-nubs in a golden-angle spiral (phyllotaxis), bigger toward the rim
nb = bmesh.new()
for n in range(340):
    r = 0.74 * math.sqrt(n / 340); a = n * GA; s = (0.014 + 0.032 * (n / 340) ** 0.7) * (0.7 + 0.6 * ((n * 0.618) % 1))
    z = 0.1 * (r / R) ** 2
    m = Matrix.Translation((r * math.cos(a), r * math.sin(a), z + s * 0.4)) @ Matrix.Diagonal((s, s, s * 0.8, 1))
    bmesh.ops.create_uvsphere(nb, u_segments=8, v_segments=5, radius=1, matrix=m)
mesh_obj('nubs', nb, nub, disc)
# wilted petals round the rim: long pale tongues, most drooping back over the edge, a few torn short
pb = bmesh.new(); puv = pb.loops.layers.uv.new('UVMap'); prng = __import__('random').Random(7)
for k in range(26):
    a0 = 2 * math.pi * k / 26 + prng.random() * 0.12; L = (0.55 + 0.45 * prng.random()) * (0.45 if prng.random() < 0.2 else 1.0)
    droop = 0.6 + 0.9 * prng.random(); W = 0.09 + 0.04 * prng.random(); NL = 8; rows = []
    d = Vector((math.cos(a0), math.sin(a0), 0)); side = Vector((-math.sin(a0), math.cos(a0), 0))
    for i in range(NL + 1):
        u = i / NL; w = W * math.sin(math.pi * min(1.0, 0.15 + u * 0.95)) + 0.006
        c = d * (0.76 + L * u * math.cos(droop * u)) + Vector((0, 0, 0.08 - L * math.sin(droop * u) * u))
        curl = 0.02 * math.sin(u * 7 + k)
        rows.append((pb.verts.new(c - side * w + Vector((0, 0, curl))), pb.verts.new(c + side * w - Vector((0, 0, curl)))))
    for i in range(NL):
        f = pb.faces.new((rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]))
        for l, (x, y) in zip(f.loops, [(0, i / NL), (1, i / NL), (1, (i + 1) / NL), (0, (i + 1) / NL)]): l[puv].uv = (x, y)
mesh_obj('petals', pb, mat('etiole_petal', (0.93, 0.9, 0.72), 0.6), disc)
# ribs under the dish (veins)
rb = bmesh.new()
for k in range(18):
    a = 2 * math.pi * k / 18
    for j in range(8):
        u0, u1 = j / 8, (j + 1) / 8
        p0 = Vector((0.16 + (0.66 - 0.16) * u0, 0, -0.45 + 0.33 * u0)); p1 = Vector((0.16 + (0.66 - 0.16) * u1, 0, -0.45 + 0.33 * u1))
        rot = Matrix.Rotation(a, 3, 'Z'); A, Bv = rot @ p0, rot @ p1; d = Bv - A
        mtx = Matrix.Translation((A + Bv) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.create_cone(rb, cap_ends=False, segments=6, radius1=0.022, radius2=0.018, depth=d.length, matrix=mtx)
mesh_obj('ribs', rb, tissue, disc)
# stalk segment: fibrous ridges, slight twist
sg = bmesh.new(); segs, rws = 16, 6; rr = []
for i in range(rws + 1):
    z = i / rws; row = []
    for k in range(segs):
        a = 2 * math.pi * k / segs + z * 0.4; r = 0.17 * (1 + 0.08 * math.cos(a * 8 / (2 * math.pi) * 2 * math.pi / 8 * 8))
        r = 0.17 * (1 + 0.07 * math.cos(8 * a))
        row.append(sg.verts.new((r * math.cos(a), r * math.sin(a), z)))
    rr.append(row)
for i in range(rws):
    for k in range(segs): sg.faces.new((rr[i][k], rr[i][(k + 1) % segs], rr[i + 1][(k + 1) % segs], rr[i + 1][k]))
segment = mesh_obj('segment', sg, tissue, None, 'segment'); segment.location = (3, 0, 0)
# leaf: a drooping papery blade with UVs (u along, v across)
lf = bmesh.new(); uv = lf.loops.layers.uv.new('UVMap'); NL, NW = 10, 4; grid = []
for i in range(NL + 1):
    u = i / NL; w = 0.22 * math.sin(math.pi * min(1, u * 1.1)) + 0.01
    grid.append([lf.verts.new((-w + 2 * w * (j / NW), u * 0.9, -0.35 * u * u + 0.04 * math.sin(j / NW * math.pi))) for j in range(NW + 1)])
for i in range(NL):
    for j in range(NW):
        f = lf.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
        for l, (a, b) in zip(f.loops, [(j / NW, i / NL), ((j + 1) / NW, i / NL), ((j + 1) / NW, (i + 1) / NL), (j / NW, (i + 1) / NL)]): l[uv].uv = (a, b)
leaf = mesh_obj('leaf', lf, leafm, None, 'leaf'); leaf.location = (4, 0, 0)
bpy.context.view_layer.update()
ao_bake([disc] + list(disc.children), rays=10, dist=0.2, strength=0.6)
for o in (segment, leaf): o.location = (0, 0, 0)
export(HERE)
