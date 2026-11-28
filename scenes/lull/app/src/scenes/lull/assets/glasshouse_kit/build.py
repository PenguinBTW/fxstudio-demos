# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# Glasshouse kit, in greenhouse coordinates (three (x, y, z) = Blender (x, -z, y)): a Victorian palm house
# 14 × 24 m — dwarf brick walls, cast-iron elliptical arch ribs every 2 m with purlins, the library's stone wall
# with the French doors (french0/french1), a garden door (gardendoor), brick paths, a raised central bed, slatted
# potting benches, terracotta pots and fern/palm fronds (UV'd strips for the code-drawn frond texture).
import bpy, bmesh, math, os, sys, random
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
reset()
P = lambda x, y, z: (x, -z, y)
rng = random.Random(5)
brick, soil, iron, stone, wood = mat('brick', (0.42, 0.22, 0.16), 0.85), mat('soil', (0.12, 0.08, 0.05), 0.95), mat('iron_white', (0.82, 0.84, 0.82), 0.45, 0.3), mat('stone', (0.42, 0.39, 0.35), 0.8), mat('bench_wood', (0.45, 0.33, 0.22), 0.6)
terra, frond, trunk, glassd = mat('terracotta', (0.6, 0.3, 0.18), 0.7), mat('frond', (0.15, 0.35, 0.12), 0.6), mat('palm_trunk', (0.3, 0.22, 0.15), 0.85), mat('door_glass', (0.6, 0.7, 0.75), 0.1, alpha=0.4)
root = empty('glasshouse_kit', part='root')
def B(name, lo, hi, m, bev=0.0, parent=None):
    c = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); s = (abs(hi[0] - lo[0]), abs(hi[2] - lo[2]), abs(hi[1] - lo[1]))
    return box(name, s, P(*c), m, parent or root, bevel=bev)
# floor, paths, central bed with a brick kerb
B('floor', (-7.2, -0.1, -24.2), (7.2, 0, -0.2), brick); B('bed', (-3, 0, -16), (3, 0.14, -8), soil)
for (lo, hi) in [((-3.15, 0, -16.15), (3.15, 0.25, -16)), ((-3.15, 0, -8), (3.15, 0.25, -7.85)), ((-3.15, 0, -16), (-3, 0.25, -8)), ((3, 0, -16), (3.15, 0.25, -8))]: B('kerb', lo, hi, brick, bev=0.02)
# the library's stone wall (z −0.2..0) with the French-door hole (x −0.75..0.75, h 2.4), and the French doors
B('lib_l', (-7.2, 0, -0.2), (-0.75, 9.2, 0), stone); B('lib_r', (0.75, 0, -0.2), (7.2, 9.2, 0), stone); B('lib_t', (-0.75, 2.4, -0.2), (0.75, 9.2, 0), stone)
for i, (hx, sgn) in enumerate([(-0.74, 1), (0.74, -1)]):
    fr = empty(f'french{i}', P(hx, 0, -0.08), root, f'french{i}')
    for (cx, cz, sx, sz) in [(0.37 * sgn, 0.05, 0.74, 0.1), (0.37 * sgn, 2.33, 0.74, 0.1), (0.03 * sgn, 1.19, 0.06, 2.38), (0.71 * sgn, 1.19, 0.06, 2.38), (0.37 * sgn, 1.19, 0.03, 2.3), (0.37 * sgn, 0.8, 0.7, 0.03), (0.37 * sgn, 1.6, 0.7, 0.03)]:
        box('ff', (sx, 0.05, sz), (cx, 0, cz), mat('wood_panel', (0.23, 0.13, 0.07), 0.55), fr)
# dwarf brick walls (0.6 m) on three sides; the garden door gap in the left wall (z −16.55..−17.45)
B('dw_l1', (-7.2, 0, -16.55), (-7.0, 0.6, -0.2), brick, bev=0.02); B('dw_l2', (-7.2, 0, -24.2), (-7.0, 0.6, -17.45), brick, bev=0.02)
B('dw_r', (7.0, 0, -24.2), (7.2, 0.6, -0.2), brick, bev=0.02); B('dw_n', (-7.2, 0, -24.4), (7.2, 0.6, -24.2), brick, bev=0.02)
gd = empty('gardendoor', P(-7.03, 0, -16.57), root, 'gardendoor')
for (cy, cz, sy, sz) in [(-0.44, 0.04, 0.88, 0.08), (-0.44, 2.04, 0.88, 0.08), (-0.02, 1.04, 0.05, 2.08), (-0.86, 1.04, 0.05, 2.08), (-0.44, 1.0, 0.85, 0.04)]:
    box('gdf', (0.05, sy, sz), (0, cy, cz), iron, gd)
# cast-iron arch ribs every 2 m (wall posts to 4 m, ellipse 7 wide × 5 tall above), purlins along the length
for z in [-0.5 - 2 * k for k in range(12)] + [-23.9]:
    pts = [P(-7.05, 0.6, z), P(-7.05, 4, z)] + [P(-7.05 * math.cos(a), 4 + 5 * math.sin(a), z) for a in [math.pi * i / 24 for i in range(1, 24)]] + [P(7.05, 4, z), P(7.05, 0.6, z)]
    tube_along(f'rib{z}', pts, 0.045, 8, iron, root)
for a in [math.pi * i / 10 for i in range(1, 10)] + [0.0, math.pi]:
    x, y = -7.05 * math.cos(a), 4 + 5 * math.sin(a)
    tube_along(f'purlin{a:.2f}', [P(x, y, -0.3), P(x, y, -24.0)], 0.025, 6, iron, root)
for y in (1.6, 2.8): tube_along(f'rail_l{y}', [P(-7.05, y, -0.3), P(-7.05, y, -24)], 0.02, 6, iron, root); tube_along(f'rail_r{y}', [P(7.05, y, -0.3), P(7.05, y, -24)], 0.02, 6, iron, root)
# slatted potting benches (left, by the hiding place; right, under the grow lights)
for (x0, x1, z0, z1) in [(-7.0, -5.7, -9.6, -14.2), (5.6, 7.0, -8.0, -18.0)]:
    for k in range(int((x1 - x0) / 0.12)): B('slat', (x0 + k * 0.12, 0.86, z1), (x0 + k * 0.12 + 0.09, 0.9, z0), wood)
    for z in (z0 - 0.1, z1 + 0.1, (z0 + z1) / 2):
        for x in (x0 + 0.06, x1 - 0.06): B('bleg', (x - 0.035, 0, z - 0.035), (x + 0.035, 0.86, z + 0.035), wood)
    B('shelf', (x0, 0.25, z1), (x1, 0.28, z0), wood)
# terracotta pots (lathe), on benches and the floor
def pot(name, loc, s):
    bm = bmesh.new(); prof = [(0.0, 0.0), (0.09, 0.0), (0.11, 0.02), (0.14, 0.18), (0.155, 0.19), (0.155, 0.22), (0.135, 0.22), (0.13, 0.05), (0.0, 0.05)]
    seg = 20; rows = [[bm.verts.new((r * s * math.cos(2 * math.pi * k / seg), r * s * math.sin(2 * math.pi * k / seg), z * s)) for k in range(seg)] for r, z in prof]
    for i in range(len(rows) - 1):
        for k in range(seg): bm.faces.new((rows[i][k], rows[i][(k + 1) % seg], rows[i + 1][(k + 1) % seg], rows[i + 1][k]))
    o = mesh_obj(name, bm, terra, root, loc=loc); return o
for i in range(16): pot(f'potL{i}', P(-6.9 + 0.3 * (i % 4), 0.9, -9.8 - 0.55 * (i // 4) - 0.2 * rng.random()), 0.9 + 0.4 * rng.random())
for i in range(22): pot(f'potR{i}', P(5.75 + 0.33 * (i % 4), 0.9, -8.3 - 0.9 * (i // 4)), 0.8 + 0.3 * rng.random())
for i in range(10): pot(f'potF{i}', P(-6.4 + rng.random() * 0.8 if i % 2 else 6.0 + rng.random() * 0.6, 0, -2 - i * 2.1), 2.2 + rng.random())
# fronds: UV'd drooping strips, rosettes for ferns, crowns for palms
def frond_strip(bm, uv, base, yaw, pitch, L, Wd):
    NL = 8; vs = []
    for i in range(NL + 1):
        u = i / NL; w = Wd * math.sin(math.pi * min(1, u * 1.05)) + 0.005
        d = Vector((math.cos(yaw), math.sin(yaw), 0)); up = Vector((0, 0, 1)); side = d.cross(up)
        ang = pitch - 1.6 * u * u
        c = Vector(base) + d * (L * u * math.cos(pitch)) + up * (L * (u * math.sin(pitch) - 0.45 * u * u))
        vs.append((bm.verts.new(c - side * w), bm.verts.new(c + side * w)))
    for i in range(NL):
        f = bm.faces.new((vs[i][0], vs[i][1], vs[i + 1][1], vs[i + 1][0]))
        for l, (a, b) in zip(f.loops, [(0, i / NL), (1, i / NL), (1, (i + 1) / NL), (0, (i + 1) / NL)]): l[uv].uv = (a, b)
fb = bmesh.new(); fuv = fb.loops.layers.uv.new('UVMap')
for i in range(14):
    side = 1 if i % 2 else -1; x = side * (6.3 - 0.4 * rng.random()); z = -2.0 - (i // 2) * 2.9 - rng.random()
    if -17.6 < z < -16.4 and side < 0: continue
    for k in range(9): frond_strip(fb, fuv, P(x, 0.3 if abs(x) > 6 else 0.15, z), 2 * math.pi * k / 9 + rng.random() * 0.3, 0.9 + 0.3 * rng.random(), 1.1 + 0.4 * rng.random(), 0.16)
for (x, z, h) in [(2.2, -10, 4.6), (-2.2, -14, 5.2), (1.4, -15.2, 3.8), (-5.4, -21, 4.0), (5.0, -3.5, 3.4)]:
    cylinder(f'trunk{x}', 0.16, h, 12, r2=0.12, material=trunk, parent=root, loc=P(x, 0.14, z))
    for k in range(10): frond_strip(fb, fuv, P(x, h + 0.1, z), 2 * math.pi * k / 10 + rng.random() * 0.3, 0.5 + 0.3 * rng.random(), 2.0 + 0.5 * rng.random(), 0.3)
mesh_obj('fronds', fb, frond, root, smooth=True)
bpy.context.view_layer.update()
ao_bake([o for o in bpy.data.objects if o.type == 'MESH' and o.name not in ('fronds',) and not o.name.startswith(('rib', 'purlin', 'rail'))], rays=8, dist=0.6, strength=0.6)
export(HERE)
