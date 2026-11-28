# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# Pool kit, built in pool coordinates (three (x, y, z) = Blender (x, -z, y)): tiled corridor + foot-bath, the
# hall shell with skylight wells, the main basin (steps, sloping floor), a raised spa whose spillway floods the
# walkway, tiled columns, lifeguard chair, chrome ladders, lockers (two ajar), benches, east balcony, the
# QUIET PLEASE door up five steps. Animated parts: firedoor, quietdoor (hinges). Tiles are drawn in code
# (world-space grout), so surfaces only carry material names: tile_white, tile_aqua, tile_dark.
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
reset()
P = lambda x, y, z: (x, -z, y)
def B(name, lo, hi, m=None, bev=0.0, parent=None):
    """Box from three-space min/max corners."""
    c = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); s = (abs(hi[0] - lo[0]), abs(hi[2] - lo[2]), abs(hi[1] - lo[1]))
    return box(name, s, P(*c), m or W, parent or root, bevel=bev)
W, A, D = mat('tile_white', (0.86, 0.9, 0.89), 0.25), mat('tile_aqua', (0.3, 0.72, 0.72), 0.25), mat('tile_dark', (0.12, 0.3, 0.34), 0.3)
chrome, paint, wood, lock = mat('chrome', (0.85, 0.86, 0.88), 0.18, 1.0), mat('steel_paint', (0.6, 0.62, 0.64), 0.4, 0.6), mat('bench_wood', (0.55, 0.4, 0.26), 0.55), mat('locker_blue', (0.18, 0.32, 0.5), 0.45, 0.3)
red, door, brass = mat('vinyl_red', (0.78, 0.08, 0.04), 0.4), mat('door_wood', (0.36, 0.2, 0.1), 0.5), mat('brass', (0.8, 0.6, 0.25), 0.3, 0.9)
root = empty('pool_kit', part='root')
# corridor (x −1.2..1.2, z 0..−5.5, h 2.6) with the foot-bath sunk 0.12 (z −2.2..−3.4)
B('c_floor_a', (-1.4, -0.1, -2.2), (1.4, 0, 0.2), W); B('c_floor_b', (-1.4, -0.1, -5.5), (1.4, 0, -3.4), W); B('c_bath', (-1.2, -0.22, -3.4), (1.2, -0.12, -2.2), A)
B('c_wall_l', (-1.4, 0, -5.5), (-1.2, 2.6, 0.2), W); B('c_wall_r', (1.2, 0, -5.5), (1.4, 2.6, 0.2), W); B('c_ceil', (-1.4, 2.6, -5.5), (1.4, 2.7, 0.2), W)
B('c_end_l', (-1.2, 0, 0), (-0.6, 2.6, 0.2), W); B('c_end_r', (0.6, 0, 0), (1.2, 2.6, 0.2), W); B('c_end_t', (-0.6, 2.3, 0), (0.6, 2.6, 0.2), W)
fd = empty('firedoor', P(-0.58, 0, -0.03), root, 'firedoor'); box('fd_leaf', (1.18, 0.06, 2.28), (0.59, 0, 1.14), paint, fd, bevel=0.01)
box('fd_bar', (0.9, 0.08, 0.05), (0.6, 0.08, 1.0), chrome, fd, bevel=0.01)
# hall shell (x −8..16, z −5.5..−40, h 9); deck at y 0 except the basin (x 1.6..13.6, z −8..−36) and the flood (x −1.4..1.6, z −12.5..−19, y −0.02)
B('h_deck_s', (-8, -0.1, -8), (16, 0, -5.5), W); B('h_deck_n', (-8, -0.1, -40), (16, 0, -36), W)
B('h_deck_w1', (-8, -0.1, -36), (-1.4, 0, -8), W); B('h_deck_w2', (-1.4, -0.1, -12.5), (1.6, 0, -8), W); B('h_deck_w3', (-1.4, -0.1, -36), (1.6, 0, -19), W)
B('h_flood', (-1.4, -0.12, -19), (1.6, -0.02, -12.5), W); B('h_deck_e', (13.6, -0.1, -36), (16, 0, -8), W)
B('h_wall_w', (-8.2, 0, -40), (-8, 9, -5.5), W); B('h_wall_e', (16, 0, -40), (16.2, 9, -5.5), W); B('h_wall_n', (-8, 0, -40.2), (16, 9, -40), W)
B('h_wall_s1', (-8, 0, -5.7), (-1.2, 9, -5.5), W); B('h_wall_s2', (1.2, 0, -5.7), (16, 9, -5.5), W); B('h_wall_s3', (-1.2, 2.6, -5.7), (1.2, 9, -5.5), W)
# ceiling with four skylight wells (x −1..9, z ±2 around −10, −18, −26, −34), glazing bars
for k, zc in enumerate([-10, -18, -26, -34]):
    B(f'ceil_{k}a', (-8, 9, zc + 2), (16, 9.2, zc + 4)); B(f'ceil_{k}w', (-8, 9, zc - 2), (-1, 9.2, zc + 2)); B(f'ceil_{k}e', (9, 9, zc - 2), (16, 9.2, zc + 2))
    B(f'well_{k}n', (-1, 9.2, zc - 2.1), (9, 10.2, zc - 2)); B(f'well_{k}s', (-1, 9.2, zc + 2), (9, 10.2, zc + 2.1))
    for x in [-1, 1.5, 4, 6.5, 9]: B(f'bar_{k}_{x}', (x - 0.04, 10.1, zc - 2), (x + 0.04, 10.18, zc + 2), paint)
B('ceil_end', (-8, 9, -40), (16, 9.2, -36))
# basin: walls, shallow floor (y −1.2, z −8..−14), slope to the deep end (y −4, z −30..−36), entry steps, coping
B('b_wall_w', (1.4, -4.2, -36), (1.6, 0, -8), A); B('b_wall_e', (13.6, -4.2, -36), (13.8, 0, -8), A)
B('b_wall_n', (1.4, -4.2, -36.2), (13.8, 0, -36), A); B('b_wall_s', (1.4, -1.4, -8.2), (13.8, 0, -8), A)
B('b_shallow', (1.6, -1.3, -14), (13.6, -1.2, -8.2), A)
sl = bmesh.new(); vs = [sl.verts.new(P(*p)) for p in [(1.6, -1.2, -14), (13.6, -1.2, -14), (13.6, -4.0, -30), (1.6, -4.0, -30)]]; sl.faces.new(vs); mesh_obj('b_slope', sl, A, root, smooth=False)
B('b_deep', (1.6, -4.1, -36), (13.6, -4.0, -30), D)
for i in range(4): B(f'b_step{i}', (10.5, -1.2, -8.2 - i * 0.35), (13.6, -0.3 * (i + 1), -8.2 - (i + 1) * 0.35), W)
for x0, z0, z1 in [(1.6, -8, -36), (13.6, -8, -36)]: B(f'cope_{x0}', (x0 - 0.15, 0, z1), (x0 + 0.15, 0.05, z0), W, bev=0.02)
B('cope_s', (1.6, 0, -8.15), (13.6, 0.05, -7.85), W, bev=0.02); B('cope_n', (1.6, 0, -36.15), (13.6, 0.05, -35.85), W, bev=0.02)
# raised spa (x −6..−2.6, z −8..−13, rim 0.5) whose spillway lip feeds the flooded walkway
B('spa_w', (-4.95, 0, -13.2), (-4.75, 0.5, -7.8), W); B('spa_e', (-3.3, 0, -13.2), (-3.1, 0.42, -7.8), W); B('spa_n', (-4.95, 0, -13.2), (-3.1, 0.5, -13.0), W); B('spa_s', (-4.95, 0, -8.0), (-3.1, 0.5, -7.8), W)
B('spa_floor', (-4.75, 0.0, -13.0), (-3.3, 0.05, -8.0), A); B('spill', (-3.15, 0.0, -12.6), (-1.4, 0.03, -11.0), D)
# tiled columns with capitals (west and east rows)
for z in range(-10, -38, -6):
    for x in (-2.6, 14.8):
        B(f'col_{x}_{z}', (x - 0.3, 0, z - 0.3), (x + 0.3, 9, z + 0.3), W, bev=0.03); B(f'cap_{x}_{z}', (x - 0.42, 8.6, z - 0.42), (x + 0.42, 9, z + 0.42), W, bev=0.04)
# lifeguard chair (2.0, −12.6): chrome legs, ladder rungs, red seat and back
lg = empty('lifeguard', P(2.0, 0, -12.6), root)
for dx, dz in [(-0.3, -0.3), (0.3, -0.3), (-0.3, 0.3), (0.3, 0.3)]: cylinder(f'lg_leg{dx}{dz}', 0.025, 2.0, 12, material=chrome, parent=lg, loc=(dx, -dz, 0))
for k in range(6): cylinder(f'lg_rung{k}', 0.015, 0.6, 8, material=chrome, parent=lg, loc=(-0.3, -0.3, 0.3 + k * 0.28)).rotation_euler = (0, math.pi / 2, 0)
box('lg_seat', (0.7, 0.6, 0.08), (0, 0, 2.0), red, lg, bevel=0.02); box('lg_back', (0.7, 0.06, 0.5), (0, -0.3, 2.3), red, lg, bevel=0.02)
# chrome ladders into the pool
for z in (-16.0, -28.0):
    for dz in (-0.25, 0.25):
        tube_along(f'ladder_{z}_{dz}', [P(1.7, -1.4, z + dz), P(1.7, 0.0, z + dz), P(1.45, 0.75, z + dz), P(1.25, 0.8, z + dz), P(1.2, 0.0, z + dz)], 0.022, 12, chrome, root)
    for k in range(4): cylinder(f'lrung_{z}_{k}', 0.018, 0.5, 8, material=chrome, parent=root, loc=P(1.66, -1.2 + k * 0.32, z - 0.25)).rotation_euler = (math.pi / 2, 0, 0)
# lockers along the west wall (x −7.8, z −16..−30), two doors ajar; benches in front
for k in range(24):
    z = -22 - k * 0.5; B(f'locker{k}', (-5.0, 0.15, z - 0.48), (-4.6, 2.0, z), lock, bev=0.01)
    if k in (6, 17):
        lk = empty(f'lockdoor{k}', P(-4.58, 0.15, z), root); box(f'ld{k}', (0.02, 0.46, 1.84), (0.0, 0.23, 0.92), lock, lk); lk.rotation_euler = (0, 0, -1.1 + 0.4 * (k == 17))
for z0 in (-24, -30):
    B(f'bench{z0}', (-4.2, 0.42, z0 - 3), (-3.8, 0.48, z0), wood, bev=0.02)
    for z in (z0 - 2.8, z0 - 0.2): B(f'benchleg{z}', (-4.15, 0, z - 0.04), (-3.85, 0.42, z + 0.04), paint)
# east balcony (x 13.8..16, y 3.8..4.0, z −32..−10) with a chrome rail
B('balcony', (13.8, 3.8, -32), (16, 4.0, -10), W)
for z in range(-32, -9, 2): cylinder(f'bpost{z}', 0.025, 1.0, 10, material=chrome, parent=root, loc=P(13.85, 4.0, z))
tube_along('brail', [P(13.85, 5.0, -32), P(13.85, 5.0, -10)], 0.03, 12, chrome, root)
# the QUIET PLEASE door: five steps (x −4..−2.2) up to a landing (y 1.2) and the door plane x = −5.0
for i in range(5): B(f'qstep{i}', (-2.2 - (i + 1) * 0.36, 0, -18.4), (-2.2 - i * 0.36, (i + 1) * 0.24, -16.4), W, bev=0.01)
B('qland', (-5.0, 0, -18.6), (-4.0, 1.2, -16.2), W); B('qwall_a', (-5.2, 0, -40), (-5.0, 9, -17.85), W); B('qwall_b', (-5.2, 0, -16.95), (-5.0, 9, -5.5), W); B('qwall_c', (-5.2, 3.25, -17.85), (-5.0, 9, -16.95), W)
B('qframe', (-5.05, 3.25, -17.95), (-4.95, 3.35, -16.85), door)
qd = empty('quietdoor', P(-5.08, 1.2, -16.97), root, 'quietdoor'); box('qd_leaf', (0.05, 0.88, 2.03), (0, 0.44, 1.015), door, qd, bevel=0.01)
box('qd_plaque', (0.02, 0.4, 0.12), (0.04, 0.44, 1.55), brass, qd)
bpy.context.view_layer.update()
ao_bake([o for o in bpy.data.objects if o.type == 'MESH'], rays=10, dist=0.8, strength=0.6)
export(HERE)
