# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# The Playmate: the soft-play climbing frame that is a creature. Folded, it is a two-level frame with a tube
# slide; standing, a 7 m six-legged arch with a tube-slide neck and a padded crawl-tunnel head.
# Blender axes: +X = head end, +Z up. Parts (fx_part) with pivots at their joints:
#   deck · hip0..5 (top of each leg) · knee0..5 · neck0..7 (tube sections, each pivots at its base) · head
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
reset()

RED, BLUE, YEL, GRN = (0.78, 0.08, 0.04), (0.04, 0.12, 0.62), (0.92, 0.6, 0.02), (0.05, 0.42, 0.1)
M = {
    'red': mat('vinyl_red', RED, 0.38), 'blue': mat('vinyl_blue', BLUE, 0.38), 'yel': mat('vinyl_yellow', YEL, 0.38), 'grn': mat('vinyl_green', GRN, 0.38),
    'ring': mat('foam_ring', (0.85, 0.82, 0.74), 0.7), 'tube': mat('tube_red', (0.75, 0.05, 0.03), 0.18, alpha=0.6),
    'net': mat('net_rope', (0.12, 0.1, 0.09), 0.8), 'rubber': mat('rubber', (0.04, 0.04, 0.045), 0.75),
    'dark': mat('tunnel_dark', (0.03, 0.025, 0.03), 0.9), 'pink': mat('foam_pink', (0.95, 0.55, 0.62), 0.8), 'pblue': mat('foam_blue', (0.5, 0.7, 0.95), 0.8),
}
COLS = ['red', 'yel', 'grn', 'blue']

def padded(name, r, h, m, parent, part=None, down=True, loc=(0, 0, 0)):
    """Padded vinyl column: 4 pillowed panels around, stitched bands every ~0.6 m. Hangs down from its pivot."""
    bm = bmesh.new(); seg, rings = 32, max(3, int(h / 0.3))
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, -h / 2 if down else h / 2))
    side = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-4]
    bmesh.ops.subdivide_edges(bm, edges=side, cuts=rings, use_grid_fill=True)
    band = max(0.45, h / max(1, round(h / 0.6)))
    for v in bm.verts:
        a = math.atan2(v.co.y, v.co.x); d = math.hypot(v.co.x, v.co.y)
        if d < 1e-5: continue
        pil = 0.5 - 0.5 * math.cos(4 * a)            # 4 pillow panels, seams at the low points
        z = abs(v.co.z); bz = (z % band) / band
        stitch = math.exp(-((min(bz, 1 - bz)) / 0.06) ** 2)
        k = 1 + 0.045 * pil * (1 - stitch) - 0.02 * stitch
        v.co.x *= k; v.co.y *= k
    ob = mesh_obj(name, bm, m, parent, part, loc)
    return ob

root = empty('playmate', part='root')
deck = empty('deck', parent=root, part='deck')
box('deck_base', (6.4, 3.2, 0.62), (0, 0, -0.06), M['blue'], deck, bevel=0.12, seg=4)
for i, x in enumerate([-2.25, -0.75, 0.75, 2.25]):
    box(f'deck_cushion{i}', (1.46, 3.0, 0.2), (x, 0, 0.32), M[COLS[i % 4]], deck, bevel=0.08, seg=4)
# railing posts + cargo net walls along both long sides and the tail
nets = bmesh.new()
def rope(a, b, r=0.014):
    a, b = Vector(a), Vector(b); d = b - a; L = d.length
    if L < 1e-4: return
    mtx = Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.create_cone(nets, cap_ends=False, segments=6, radius1=r, radius2=r, depth=L, matrix=mtx)
for sy in (-1.45, 1.45):
    for x in [-3.0, -1.5, 0.0, 1.5, 3.0]: padded(f'post_{x}_{sy}', 0.07, 1.0, M['yel'], deck, loc=(x, sy, 0.18), down=False)
    for k in range(9): rope((-3.0, sy, 0.3 + k * 0.1), (3.0, sy, 0.3 + k * 0.1), 0.01)
    for k in range(25): x = -3.0 + k * 0.25; rope((x, sy, 0.25), (x, sy, 1.15), 0.01)
for k in range(13): y = -1.45 + k * 0.24; rope((-3.05, y, 0.25), (-3.05, y, 1.15), 0.01)
# sagging cargo-net belly with a few balls caught in it
sag = lambda x, y: -0.25 - 0.9 * (1 - (x / 3.0) ** 2) * (1 - (y / 1.4) ** 2)
for k in range(25):
    x = -3.0 + k * 0.25; rope((x, -1.4, sag(x, -1.4)), (x, 0, sag(x, 0)), 0.012); rope((x, 0, sag(x, 0)), (x, 1.4, sag(x, 1.4)), 0.012)
for k in range(13):
    y = -1.4 + k * (2.8 / 12)
    for j in range(24): x0, x1 = -3.0 + j * 0.25, -3.0 + (j + 1) * 0.25; rope((x0, y, sag(x0, y)), (x1, y, sag(x1, y)), 0.012)
mesh_obj('nets', nets, M['net'], deck, 'nets')
for i, (x, y) in enumerate([(-1.2, 0.3), (-0.9, -0.2), (0.6, 0.1), (0.9, 0.5), (-0.2, -0.4)]):
    b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=16, v_segments=10, radius=0.036)
    mesh_obj(f'ball{i}', b, M[COLS[i % 4]], deck, loc=(x, y, sag(x, y) + 0.05))
# six legs: hip (pivot at the deck underside) → upper column → knee → lower column → rubber foot
LEG_X = [-2.4, 0.0, 2.4]
for i in range(6):
    x, sy = LEG_X[i // 2], (-1.25 if i % 2 == 0 else 1.25)
    hip = empty(f'hip{i}', (x, sy, -0.18), deck, f'hip{i}')
    torus(f'hipring{i}', 0.4, 0.17, 32, 12, M['ring'], hip)
    padded(f'upper{i}', 0.36, 3.3, M[COLS[i % 4]], hip)
    knee = empty(f'knee{i}', (0, 0, -3.4), hip, f'knee{i}')
    torus(f'kneering{i}', 0.42, 0.18, 32, 12, M['ring'], knee)
    padded(f'lower{i}', 0.32, 3.4, M[COLS[(i + 1) % 4]], knee)
    cylinder(f'foot{i}', 0.46, 0.16, 28, material=M['rubber'], parent=knee, loc=(0, 0, -3.58), bevel=0.04)
# neck: eight translucent tube-slide sections with flange rings, each pivoting at its base (+X chain)
prev = deck; base = (3.1, 0, 0.0)
for k in range(8):
    seg = empty(f'neck{k}', base, prev, f'neck{k}')
    t = tube_along(f'tube{k}', [(0, 0, 0), (0.45, 0, 0), (0.9, 0, 0)], 0.6 - 0.015 * k, 28, M['tube'], seg)
    flange = torus(f'flange{k}', 0.62 - 0.015 * k, 0.07, 32, 8, M['red'], seg); flange.rotation_euler = (0, math.pi / 2, 0)
    prev = seg; base = (0.9, 0, 0)
# head: padded crawl-tunnel ring facing +X, dark throat, pastel foam spikes receding inside
head = empty('head', (0.9, 0, 0), prev, 'head')
ring = torus('head_ring', 1.0, 0.4, 48, 18, M['yel'], head); ring.rotation_euler = (0, math.pi / 2, 0); ring.location = (0.35, 0, 0)
throat = tube_along('throat', [(0.4, 0, 0), (-0.4, 0, 0), (-0.9, 0, 0)], 0.82, 32, M['dark'], head)
hood = box('head_hood', (1.3, 2.3, 0.5), (-0.1, 0, 1.15), M['red'], head, bevel=0.2, seg=4)
chin = box('head_chin', (1.1, 1.9, 0.36), (-0.1, 0, -1.08), M['blue'], head, bevel=0.15, seg=4)
sp = bmesh.new(); sp2 = bmesh.new()
for ringi in range(5):
    for k in range(14):
        a = 2 * math.pi * (k + 0.5 * (ringi % 2)) / 14; xx = 0.1 - ringi * 0.22
        p = Vector((xx, 0.8 * math.cos(a), 0.8 * math.sin(a))); n = -Vector((0, math.cos(a), math.sin(a)))
        L = 0.36 - 0.04 * ringi
        mtx = Matrix.Translation(p + n * L / 2) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.create_cone(sp if (k + ringi) % 2 else sp2, cap_ends=True, segments=8, radius1=0.075, radius2=0.012, depth=L, matrix=mtx)
mesh_obj('spikes_pink', sp, M['pink'], head); mesh_obj('spikes_blue', sp2, M['pblue'], head)
# hanging punch-bags under the deck (soft-play obstacles; they swing when it walks)
for i, (x, y) in enumerate([(-2.0, -0.5), (-1.0, 0.55), (0.0, -0.3), (1.0, 0.45), (2.0, -0.55), (-0.5, 0.0)]):
    bag = empty(f'bag{i}', (x, y, -0.4), deck, f'bag{i}')
    cylinder(f'bagrope{i}', 0.02, 0.9, 6, material=M['net'], parent=bag, loc=(0, 0, -0.9))
    padded(f'bagbody{i}', 0.24, 1.2, M[COLS[(i + 2) % 4]], bag, loc=(0, 0, -0.9))
# rest pose = folded climbing frame is set in code; AO is baked on the standing-neutral pose
bpy.context.view_layer.update()
ao_bake([o for o in bpy.data.objects if o.type == 'MESH'], rays=16, dist=0.7, strength=0.7)
export(HERE)
