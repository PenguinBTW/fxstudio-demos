# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# Playroom kit: everything solid in the soft play, built at its final place in playroom coordinates
# (three (x, y, z) = Blender (x, -z, y)). Animated parts: carousel (spins about its centre), horse0..5 (bob),
# firedoor (hinge), rainbowdoor (hinge). Two real climbing frames stand beside the Playmate so it blends in.
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
reset()
P = lambda x, y, z: (x, -z, y)
RED, BLUE, YEL, GRN = (0.78, 0.08, 0.04), (0.04, 0.12, 0.62), (0.92, 0.6, 0.02), (0.05, 0.42, 0.1)
M = {'red': mat('vinyl_red', RED), 'blue': mat('vinyl_blue', BLUE), 'yel': mat('vinyl_yellow', YEL), 'grn': mat('vinyl_green', GRN),
     'ring': mat('foam_ring', (0.85, 0.82, 0.74)), 'tube': mat('tube_red', (0.75, 0.05, 0.03), 0.18, alpha=0.6), 'net': mat('net_rope', (0.1, 0.1, 0.1)),
     'rubber': mat('rubber', (0.04, 0.04, 0.045)), 'steel': mat('steel_paint', (0.6, 0.62, 0.64), 0.4, 0.6), 'wood': mat('cubby_wood', (0.6, 0.45, 0.3), 0.6),
     'white': mat('vinyl_white', (0.85, 0.83, 0.78), 0.45), 'gold': mat('brass', (0.8, 0.6, 0.25), 0.3, 0.9), 'bulb': mat('bulb', (1, 0.85, 0.6), 0.3, emit=(1, 0.8, 0.5)),
     'door': mat('door_grey', (0.55, 0.57, 0.6), 0.5, 0.3), 'glass': mat('door_glass', (0.6, 0.7, 0.75), 0.1, alpha=0.4)}
COLS = ['red', 'yel', 'grn', 'blue']
root = empty('playroom_kit', part='root')

def post(x, z, h, col, r=0.2):
    o = cylinder(f'post_{x}_{z}', r, h, 20, material=M[col], parent=root, loc=P(x, 0, z), bevel=0.03)
    torus(f'postcap_{x}_{z}', r * 0.9, r * 0.35, 20, 8, M['ring'], root, loc=P(x, h, z)); return o

def netwall(a, b, y0, y1, step=0.22, r=0.01):
    bm = bmesh.new(); A, B = Vector(P(*a)), Vector(P(*b)); L = (B - A).length
    def rope(p, q):
        d = q - p; mtx = Matrix.Translation((p + q) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.create_cone(bm, cap_ends=False, segments=5, radius1=r, radius2=r, depth=d.length, matrix=mtx)
    n = max(1, int(L / step))
    for k in range(n + 1):
        p = A + (B - A) * (k / n); rope(p + Vector((0, 0, y0)), p + Vector((0, 0, y1)))
    for j in range(int((y1 - y0) / step) + 1):
        y = y0 + j * step; rope(A + Vector((0, 0, y)), B + Vector((0, 0, y)))
    return mesh_obj('net', bm, M['net'], root)

def frame(x0, z0, nx, nz, levels, seed):
    """Climbing frame: padded posts on a 2 m grid, padded decks, net walls, an obstacle of punch bags."""
    for i in range(nx + 1):
        for k in range(nz + 1):
            post(x0 + i * 2, z0 - k * 2, levels * 2.2 + 1.0, COLS[(i + k + seed) % 4])
    for lv in range(1, levels + 1):
        y = lv * 2.2
        for i in range(nx):
            for k in range(nz):
                if (i + k + lv + seed) % 3 == 0 and lv > 1: continue
                box(f'deck_{x0}_{lv}_{i}_{k}', (1.9, 1.9, 0.22), P(x0 + i * 2 + 1, y, z0 - k * 2 - 1), M[COLS[(i + k + lv + seed + 1) % 4]], root, bevel=0.06, seg=3)
        for i in range(nx): netwall((x0 + i * 2, 0, z0), (x0 + i * 2 + 2, 0, z0), y + 0.1, y + 1.0)
        for k in range(nz): netwall((x0, 0, z0 - k * 2), (x0, 0, z0 - k * 2 - 2), y + 0.1, y + 1.0)
    for b in range(4):
        x, z = x0 + 1 + (b % nx) * 2, z0 - 1 - (b // nx) * 0.6
        cylinder(f'bag_{x0}_{b}', 0.2, 1.1, 18, material=M[COLS[(b + seed) % 4]], parent=root, loc=P(x, 0.9, z), bevel=0.05)
        cylinder(f'bagrope_{x0}_{b}', 0.015, 1.2, 6, material=M['net'], parent=root, loc=P(x, 2.0, z))

def spiral_slide(cx, cz, top, turns=2.0, R=1.6):
    pts = []
    for k in range(int(turns * 48) + 1):
        u = k / (turns * 48); a = u * turns * 2 * math.pi
        pts.append(P(cx + R * math.cos(a), top - u * (top - 0.6), cz + R * math.sin(a)))
    tube_along('spiral_slide', pts, 0.42, 24, M['tube'], root)
    for k in range(0, len(pts) - 1, 12):
        d = Vector(pts[k + 1]) - Vector(pts[k]); rg = torus(f'sring{k}', 0.44, 0.05, 24, 6, M['red'], root, loc=pts[k]); rg.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    cylinder('spiral_core', 0.18, top + 0.5, 16, material=M['yel'], parent=root, loc=P(cx, 0, cz))

# --- the two real frames beside the Playmate (east wall, and north-west), with a spiral slide and a wavy slide
frame(11.0, -5.0, 4, 2, 3, 0)
spiral_slide(10.0, -12.0, 6.6)
frame(-18.0, -24.0, 3, 2, 2, 2)
wav = bmesh.new()
for k in range(40):
    u0, u1 = k / 40, (k + 1) / 40
    def zz(u): return -24.0 + 6.0 * u
    def yy(u): return 4.4 * (1 - u) + 0.35 * math.sin(u * math.pi * 5) * (1 - u)
    bmesh.ops.create_cube(wav, size=1, matrix=Matrix.Translation(P(-12.0, (yy(u0) + yy(u1)) / 2, (zz(u0) + zz(u1)) / 2)) @ Matrix.Diagonal((1.2, 0.12, 0.16, 1)))
mesh_obj('wavy_slide', wav, M['yel'], root)
# --- ball pit walls (x −10..−2, z −15..−9), padded, with a mesh window strip
for (a, b) in [((-10.3, -15.3), (-1.7, -15.0)), ((-10.3, -9.0), (-1.7, -8.7)), ((-10.3, -15.0), (-10.0, -9.0)), ((-2.0, -15.0), (-1.7, -9.0))]:
    c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); s = (abs(b[0] - a[0]), abs(b[1] - a[1]))
    box('pitwall', (s[0], s[1], 0.75), P(c[0], 0.375, c[1]), M['red'], root, bevel=0.08, seg=4)
    box('pitcap', (s[0] + 0.06, s[1] + 0.06, 0.12), P(c[0], 0.8, c[1]), M['yel'], root, bevel=0.05)
# --- foam blocks pile (cubes, wedges, cylinders) by the north wall
for i, (x, z, sz, kind) in enumerate([(-5, -21, 0.9, 0), (-4, -21.3, 0.9, 1), (-4.5, -21.1, 0.6, 2), (-6.1, -20.6, 0.7, 0), (-3.2, -20.4, 0.8, 2), (-5.4, -21.8, 0.9, 1)]):
    y = 0.45 if i < 4 else 0.4
    if i == 2: y = 1.2
    if kind == 0: box(f'block{i}', (sz, sz, sz), P(x, sz / 2 if i != 2 else y, z), M[COLS[i % 4]], root, bevel=0.08, seg=4)
    elif kind == 1:
        bm = bmesh.new(); v = [bm.verts.new(P(x + dx, dy, z + dz)) for dx, dy, dz in [(-sz/2, 0, -sz/2), (sz/2, 0, -sz/2), (sz/2, 0, sz/2), (-sz/2, 0, sz/2), (-sz/2, sz, -sz/2), (-sz/2, sz, sz/2)]]
        for f in [(0, 1, 2, 3), (0, 3, 5, 4), (1, 4, 5, 2), (0, 4, 1), (3, 2, 5)]: bm.faces.new([v[j] for j in f])
        ob = mesh_obj(f'wedge{i}', bm, M[COLS[i % 4]], root, smooth=False); add_mod(ob, 'BEVEL', width=0.05, segments=3); apply_mods(ob)
    else: cylinder(f'roll{i}', sz / 2, sz * 1.4, 24, material=M[COLS[i % 4]], parent=root, loc=P(x, 0, z), bevel=0.06)
# --- carousel (spins about its centre at (3.5, −11)), six spring-pole horses, bulbs round the canopy
car = empty('carousel', P(5.5, 0, -6.2), root, 'carousel')
cylinder('car_base', 2.3, 0.3, 48, material=M['yel'], parent=car, bevel=0.05)
cylinder('car_col', 0.22, 3.3, 24, material=M['gold'], parent=car)
cone = cylinder('car_canopy', 2.6, 0.9, 32, r2=0.25, material=M['red'], parent=car, loc=(0, 0, 3.3))
for k in range(16):
    a = 2 * math.pi * k / 16
    box(f'scallop{k}', (0.9, 0.06, 0.32), (2.55 * math.cos(a), 2.55 * math.sin(a), 3.2), M['white' if k % 2 else 'red'], car, bevel=0.03).rotation_euler = (0, 0, a + math.pi / 2)
    b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=10, v_segments=8, radius=0.05); mesh_obj(f'bulb{k}', b, M['bulb'], car, loc=(2.62 * math.cos(a + 0.2), 2.62 * math.sin(a + 0.2), 3.05))
for i in range(6):
    a = 2 * math.pi * i / 6; hz = empty(f'horse{i}', (1.65 * math.cos(a), 1.65 * math.sin(a), 0.3), car, f'horse{i}'); hz.rotation_euler = (0, 0, a + math.pi / 2)
    cylinder(f'hpole{i}', 0.03, 3.0, 10, material=M['gold'], parent=hz)
    sk = bpy.data.meshes.new(f'horsebody{i}')
    V = [(-0.38, 0, 0.75), (0.32, 0, 0.78), (0.5, 0, 1.08), (0.66, 0, 1.12), (-0.3, 0.1, 0.45), (-0.3, -0.1, 0.45), (0.28, 0.1, 0.45), (0.28, -0.1, 0.45), (-0.55, 0, 0.62)]
    E = [(0, 1), (1, 2), (2, 3), (0, 4), (0, 5), (1, 6), (1, 7), (0, 8)]
    sk.from_pydata(V, E, []); ob = bpy.data.objects.new(f'horsebody{i}', sk); link(ob, hz)
    add_mod(ob, 'SKIN'); add_mod(ob, 'SUBSURF', levels=2)
    rad = [0.17, 0.16, 0.1, 0.11, 0.045, 0.045, 0.045, 0.045, 0.05]
    for vi, sv in enumerate(ob.data.skin_vertices[0].data): sv.radius = (rad[vi], rad[vi])
    apply_mods(ob); ob.data.materials.append(M[['white', 'blue', 'grn', 'white', 'yel', 'red'][i]])
    for p in ob.data.polygons: p.use_smooth = True
    box(f'saddle{i}', (0.32, 0.3, 0.06), (0, 0, 0.94), M['red' if i % 2 else 'blue'], hz, bevel=0.02)
# --- cloakroom partition, cubbies and the lost-property shelves (faces +x at x = −3.5)
box('partition', (0.2, 5.4, 2.1), P(-3.6, 1.05, -3.5), M['white'], root, bevel=0.03)
for k in range(3): box(f'shelf{k}', (0.38, 1.8, 0.04), P(-3.31, 0.56 + k * 0.32, -4.5), M['wood'], root)
box('shelfside', (0.38, 0.04, 1.32), P(-3.31, 0.66, -3.6), M['wood'], root); box('shelfside2', (0.38, 0.04, 1.32), P(-3.31, 0.66, -5.4), M['wood'], root)
# open cubbies: back, shelves and dividers (shoes go in from code)
box('cub_back', (0.02, 2.0, 0.66), P(-3.49, 0.34, -2.13), M['wood'], root)
for k in range(3): box(f'cub_sh{k}', (0.3, 2.0, 0.02), P(-3.34, 0.02 + k * 0.32, -2.13), M['wood'], root)
for j in range(7): box(f'cub_dv{j}', (0.3, 0.02, 0.66), P(-3.34, 0.34, -1.13 - j * 0.333), M['wood'], root)
# --- height chart pillar, fire door (hinge at (−21.03, −14.42)), EXIT box, rainbow door from inside
cylinder('pillar', 0.36, 14, 32, material=M['white'], parent=root, loc=P(1.6, 0, -7))
fd = empty('firedoor', P(-21.03, 0, -14.42), root, 'firedoor')
box('fd_leaf', (0.06, 1.18, 2.28), (0, -0.59, 1.14), M['door'], fd, bevel=0.01)
box('fd_bar', (0.08, 0.9, 0.05), (0.08, -0.6, 1.0), M['steel'], fd, bevel=0.01)
box('fd_glass', (0.065, 0.3, 0.6), (0, -0.59, 1.6), M['glass'], fd)
box('fd_frame_t', (0.12, 1.3, 0.08), P(-21.0, 2.34, -15.0), M['steel'], root)
rd = empty('rainbowdoor', P(0.39, 0, -0.04), root, 'rainbowdoor')
box('rd_leaf', (0.78, 0.04, 1.23), (-0.39, 0, 0.615), M['white'], rd, bevel=0.01)
bpy.context.view_layer.update()
ao_bake([o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith(('net', 'bulb'))], rays=12, dist=0.6, strength=0.65)
export(HERE)
