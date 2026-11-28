# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# Library kit, in library coordinates (three (x, y, z) = Blender (x, -z, y)): a 10 × 15.5 m two-storey
# panelled reading room — bookcases packed with books (both levels), a gallery with balustrade, three long
# tables with banker's lamps (lampshade0..5), chairs all turned to face the door, a rocking chair (rocker),
# fireplace, gramophone, tall windows, the QUIET door (quietdoor) and the French doors (french0/french1).
import bpy, bmesh, math, os, sys, random
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
reset()
P = lambda x, y, z: (x, -z, y)
rng = random.Random(11)
panel, floor, leather, brass = mat('wood_panel', (0.23, 0.13, 0.07), 0.55), mat('floor_boards', (0.33, 0.2, 0.11), 0.5), mat('leather_red', (0.32, 0.08, 0.06), 0.45), mat('brass', (0.8, 0.6, 0.25), 0.3, 0.9)
stone, iron, glassw, rug, door = mat('stone', (0.42, 0.39, 0.35), 0.8), mat('iron', (0.06, 0.06, 0.06), 0.6, 0.6), mat('window_glass', (0.05, 0.08, 0.12), 0.1, alpha=0.5), mat('rug', (0.35, 0.1, 0.08), 0.9), mat('door_wood', (0.36, 0.2, 0.1), 0.5)
BOOKS = [mat(f'book_{k}', c, 0.6) for k, c in enumerate([(0.35, 0.08, 0.06), (0.08, 0.25, 0.15), (0.12, 0.12, 0.22), (0.4, 0.28, 0.12), (0.2, 0.12, 0.07), (0.45, 0.4, 0.3)])]
root = empty('library_kit', part='root')
def B(name, lo, hi, m, bev=0.0, parent=None):
    c = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); s = (abs(hi[0] - lo[0]), abs(hi[2] - lo[2]), abs(hi[1] - lo[1]))
    return box(name, s, P(*c), m, parent or root, bevel=bev)
# shell
B('floor', (-5.2, -0.1, -15.7), (5.2, 0, 0), floor); B('ceiling', (-5.2, 7.5, -15.7), (5.2, 7.7, 0), panel)
B('wall_l', (-5.2, 0, -15.7), (-5, 7.5, 0), panel); B('wall_r', (5, 0, -15.7), (5.2, 7.5, 0), panel)
B('entry_l', (-5, 0, -0.2), (-0.45, 7.5, 0), panel); B('entry_r', (0.45, 0, -0.2), (5, 7.5, 0), panel); B('entry_t', (-0.45, 2.05, -0.2), (0.45, 7.5, 0), panel)
B('far_l', (-5, 0, -15.7), (1.65, 7.5, -15.5), panel); B('far_r', (3.15, 0, -15.7), (5, 7.5, -15.5), panel); B('far_t', (1.65, 2.4, -15.7), (3.15, 7.5, -15.5), panel)
for x0, x1 in [(-5.0, 5.0)]:
    for z in range(0, -16, -2): B(f'beam{z}', (x0, 7.2, z - 0.15), (x1, 7.5, z + 0.15), panel)
B('rug', (-1.8, 0.0, -14.4), (1.8, 0.012, -1.6), rug)
# bookcases packed with books: (x0, x1, z0, z1, facing) along walls, both levels
def bookcase(name, x0, x1, z0, z1, y0, y1, face):
    along_x = abs(x1 - x0) > abs(z1 - z0)
    # a thin back board against the wall (or down the middle of a free-standing stack), sides at the ends
    if along_x: zc = (z0 + z1) / 2; B(name + '_back', (x0, y0, zc - 0.015), (x1, y1, zc + 0.015), panel)
    elif face > 0: B(name + '_back', (x0, y0, z1), (x0 + 0.03, y1, z0), panel)
    else: B(name + '_back', (x1 - 0.03, y0, z1), (x1, y1, z0), panel)
    for zz in ((z0, z0 - 0.03), (z1 + 0.03, z1)) if not along_x else ():
        B(name + '_end', (x0, y0, min(zz)), (x1, y1, max(zz)), panel)
    L = abs(x1 - x0) if along_x else abs(z1 - z0); depth = abs(z1 - z0) if along_x else abs(x1 - x0)
    shelves = int((y1 - y0) / 0.34)
    bms = [bmesh.new() for _ in BOOKS]
    for k in range(shelves + 1):
        y = y0 + k * 0.34; B(f'{name}_sh{k}', (x0, y, z1), (x1, y + 0.025, z0), panel)
        if k == shelves: break
        pos = 0.02
        while pos < L - 0.05:
            w = 0.025 + 0.035 * rng.random(); h = 0.2 + 0.1 * rng.random(); d = depth * (0.75 + 0.2 * rng.random())
            if rng.random() < 0.04: pos += 0.08; continue
            lean = (rng.random() - 0.5) * 0.06 if rng.random() < 0.1 else 0
            cx = (x0 + pos + w / 2) if along_x else (x0 + x1) / 2 + face * (depth - d) / 2 * 0
            cz = (z0 + z1) / 2 if along_x else (z0 - pos - w / 2)
            sz = (w, d, h) if along_x else (d, w, h)
            m = Matrix.Translation(P(cx, y + 0.026 + h / 2, cz)) @ Matrix.Rotation(lean, 4, 'Y' if along_x else 'X') @ Matrix.Diagonal((*sz, 1))
            bmesh.ops.create_cube(bms[rng.randrange(len(BOOKS))], size=1, matrix=m)
            pos += w + 0.002
    for k, b in enumerate(bms): mesh_obj(f'{name}_books{k}', b, BOOKS[k], root, smooth=False)
bookcase('bc_l', -5.0, -4.6, -0.3, -15.4, 0, 3.4, 1)
bookcase('bc_r', 4.6, 5.0, -9.4, -15.4, 0, 3.4, -1)
bookcase('bc_a1', -5.0, -2.8, -11.2, -11.6, 0, 3.4, 1); bookcase('bc_a2', -5.0, -2.8, -13.2, -13.6, 0, 3.4, 1)
bookcase('bc_gl', -5.0, -4.6, -0.3, -15.4, 3.75, 7.1, 1); bookcase('bc_gr', 4.6, 5.0, -0.3, -15.4, 3.75, 7.1, -1)
# gallery (1.2 m deep, y 3.6) with turned balusters and a handrail
for side, xg in ((-1, -3.8), (1, 3.8)):
    x0, x1 = (-5.0, -3.8) if side < 0 else (3.8, 5.0)
    B(f'gallery{side}', (x0, 3.45, -15.5), (x1, 3.65, -0.2), panel)
    for z in [-0.4 - k * 0.25 for k in range(61)]: cylinder(f'bal{side}{z:.2f}', 0.025, 0.9, 8, material=panel, parent=root, loc=P(xg, 3.65, z))
    B(f'rail{side}', (xg - 0.06, 4.55, -15.5), (xg + 0.06, 4.62, -0.2), panel, bev=0.02)
# tables, banker's lamps, chairs turned toward the door
k = 0
for z0, z1 in [(-2, -5.6), (-6.2, -9.8), (-10.4, -14)]:
    B(f'table{z0}', (-0.6, 0.72, z1), (0.6, 0.78, z0), panel, bev=0.01)
    for z in (z0 - 0.3, z1 + 0.3):
        for x in (-0.5, 0.5): B(f'tleg{z}{x}', (x - 0.04, 0, z - 0.04), (x + 0.04, 0.72, z + 0.04), panel)
    for f in (0.28, 0.72):
        z = z0 + (z1 - z0) * f
        cylinder(f'lampbase{k}', 0.07, 0.03, 16, material=brass, parent=root, loc=P(0, 0.78, z)); cylinder(f'lampstem{k}', 0.012, 0.32, 8, material=brass, parent=root, loc=P(0, 0.8, z))
        sh = bmesh.new(); bmesh.ops.create_cone(sh, cap_ends=False, segments=24, radius1=0.17, radius2=0.11, depth=0.32, matrix=Matrix.Translation((0, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
        lo = mesh_obj(f'lampshade{k}', sh, mat('lamp_green', (0.07, 0.35, 0.18), 0.2), root, loc=P(0, 1.12, z)); lo.scale = (1, 1, 0.55)
        k += 1
    for c in range(4):
        for x in (-1.0, 1.0):
            z = z0 + (z1 - z0) * (c + 0.5) / 4
            ch = empty(f'chair{z:.1f}{x}', P(x, 0, z), root); ch.rotation_euler = (0, 0, math.pi + (0.35 if x < 0 else -0.35))
            # a spindle-back reading chair: shaped seat with a leather pad, splayed tapered legs, bow top rail
            box('seat', (0.46, 0.44, 0.045), (0, 0, 0.44), panel, ch, bevel=0.015); box('pad', (0.4, 0.38, 0.03), (0, -0.01, 0.475), leather, ch, bevel=0.012)
            for dx, dy in ((-0.19, -0.17), (0.19, -0.17), (-0.18, 0.18), (0.18, 0.18)):
                lg = cylinder('cleg', 0.022, 0.43, 10, r2=0.015, material=panel, parent=ch, loc=(dx * 1.08, dy * 1.08, 0.0)); lg.rotation_euler = (-dy * 0.25, dx * 0.25, 0)
            tube_along('bow', [(-0.2, 0.2, 0.47), (-0.21, 0.23, 0.75), (-0.12, 0.25, 0.92), (0.0, 0.255, 0.95), (0.12, 0.25, 0.92), (0.21, 0.23, 0.75), (0.2, 0.2, 0.47)], 0.014, 8, panel, ch)
            for k in range(5): cylinder('spindle', 0.008, 0.42, 6, material=panel, parent=ch, loc=(-0.12 + k * 0.06, 0.22, 0.47))
# rocking chair by the fire (rocks about its runners' centre)
rk = empty('rocker', P(-3.6, 0, -6.6), root, 'rocker')
box('rk_seat', (0.55, 0.55, 0.07), (0, 0, 0.45), leather, rk, bevel=0.03); box('rk_back', (0.55, 0.07, 0.75), (0, 0.27, 0.86), leather, rk, bevel=0.03)
for dx in (-0.25, 0.25):
    pts = [(dx, -0.45 + 0.9 * u, 0.06 + 0.12 * (2 * u - 1) ** 2) for u in [i / 10 for i in range(11)]]
    tube_along(f'runner{dx}', pts, 0.02, 8, panel, rk)
# fireplace (left wall, z −7): stone surround, iron grate, logs
B('fp_back', (-5.0, 0, -8.0), (-4.7, 1.5, -6.0), stone, bev=0.03); B('fp_mantel', (-5.0, 1.45, -8.2), (-4.55, 1.6, -5.8), stone, bev=0.03)
B('fp_l', (-5.0, 0, -8.0), (-4.6, 1.45, -7.6), stone, bev=0.02); B('fp_r', (-5.0, 0, -6.4), (-4.6, 1.45, -6.0), stone, bev=0.02)
for i in range(5): cylinder(f'grate{i}', 0.012, 0.6, 6, material=iron, parent=root, loc=P(-4.75, 0.1 + i * 0.07, -7.3)).rotation_euler = (math.pi / 2, 0, 0)
for i in range(3): cylinder(f'log{i}', 0.06, 0.55, 10, material=panel, parent=root, loc=P(-4.8 + 0.05 * i, 0.15 + 0.08 * (i % 2), -7.27)).rotation_euler = (math.pi / 2, 0, 0.3 * i)
# gramophone on a side table
B('gram_table', (3.3, 0, -3.7), (3.9, 0.75, -3.1), panel, bev=0.02); B('gram_box', (3.4, 0.75, -3.6), (3.8, 0.95, -3.2), panel, bev=0.02)
hn = bmesh.new(); bmesh.ops.create_cone(hn, cap_ends=False, segments=24, radius1=0.03, radius2=0.26, depth=0.5)
ho = mesh_obj('gram_horn', hn, brass, root, loc=P(3.6, 1.3, -3.45)); ho.rotation_euler = (0.9, 0, 0)
# tall windows on the right wall (z −3, −6.5): frames + glazing bars
for z in (-3, -6.5):
    B(f'win{z}', (4.95, 1.0, z - 0.7), (5.0, 4.4, z + 0.7), glassw)
    for d in (-0.72, 0.72): B(f'wf{z}{d}', (4.9, 1.0, z + d - 0.04), (5.0, 4.4, z + d + 0.04), panel)
    for y in (1.0, 2.1, 3.2, 4.4): B(f'wb{z}{y}', (4.9, y - 0.03, z - 0.72), (5.0, y + 0.03, z + 0.72), panel)
# doors
qd = empty('quietdoor', P(0.43, 0, -0.08), root, 'quietdoor'); box('qd_leaf', (0.88, 0.05, 2.03), (-0.44, 0, 1.015), door, qd, bevel=0.01)
for i, (hx, sgn) in enumerate([(1.66, 1), (3.14, -1)]):
    fr = empty(f'french{i}', P(hx, 0, -15.58), root, f'french{i}')
    for (cx, cz, sx, sz) in [(0.37 * sgn, 0.05, 0.74, 0.1), (0.37 * sgn, 2.33, 0.74, 0.1), (0.03 * sgn, 1.19, 0.06, 2.38), (0.71 * sgn, 1.19, 0.06, 2.38), (0.37 * sgn, 1.19, 0.03, 2.3), (0.37 * sgn, 0.8, 0.7, 0.03), (0.37 * sgn, 1.6, 0.7, 0.03)]:
        box('ff', (sx, 0.05, sz), (cx, 0, cz), panel, fr)
bpy.context.view_layer.update()
ao_bake([o for o in bpy.data.objects if o.type == 'MESH' and 'books' not in o.name and not o.name.startswith('bal')], rays=8, dist=0.6, strength=0.6)
export(HERE)
