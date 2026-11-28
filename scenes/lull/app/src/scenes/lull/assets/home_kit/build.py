# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# Home kit, in home coordinates (three (x, y, z) = Blender (x, -z, y)): a late-90s family house at night —
# hall with a runner and coats, a 13-step staircase with banister, kitchen (units, sink under the window,
# fridge, hob, table), and upstairs a child's bedroom (bed, bedside table). Animated part: frontdoor (hinge).
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
reset()
P = lambda x, y, z: (x, -z, y)
paper, carpet, white, wood = mat('wallpaper_floral', (0.55, 0.6, 0.48), 0.85), mat('carpet_home', (0.4, 0.28, 0.22), 0.95), mat('paint_white', (0.88, 0.86, 0.8), 0.6), mat('wood_warm', (0.42, 0.28, 0.17), 0.5)
unit, worktop, steel, red, bedding = mat('kitchen_unit', (0.75, 0.72, 0.62), 0.5), mat('worktop', (0.3, 0.28, 0.26), 0.4), mat('steel_paint', (0.7, 0.7, 0.72), 0.3, 0.8), mat('door_red', (0.5, 0.1, 0.08), 0.5), mat('bedding', (0.85, 0.8, 0.72), 0.9)
lino, glassw, coat = mat('lino', (0.6, 0.55, 0.45), 0.5), mat('window_glass', (0.05, 0.08, 0.12), 0.1), mat('coat_fabric', (0.25, 0.22, 0.3), 0.9)
root = empty('home_kit', part='root')
def B(name, lo, hi, m, bev=0.0, parent=None):
    c = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); s = (abs(hi[0] - lo[0]), abs(hi[2] - lo[2]), abs(hi[1] - lo[1]))
    return box(name, s, P(*c), m, parent or root, bevel=bev)
# ground floor shell
B('hall_floor', (-0.9, -0.1, -5.0), (1.0, 0, -0.2), carpet); B('kit_floor', (-1.6, -0.1, -9.4), (2.2, 0, -5.0), lino)
B('front_l', (-0.9, 0, -0.2), (-0.45, 2.5, 0), paper); B('front_r', (0.45, 0, -0.2), (1.0, 2.5, 0), paper); B('front_t', (-0.45, 2.0, -0.2), (0.45, 2.5, 0), paper)
B('hall_l1', (-1.1, 0, -2.0), (-0.9, 2.5, -0.2), paper); B('hall_l2', (-1.1, 0, -5.0), (-0.9, 2.5, -2.8), paper); B('hall_l3', (-1.1, 2.1, -2.8), (-0.9, 2.5, -2.0), paper)
B('hall_r', (1.0, 0, -5.0), (1.2, 5.0, -0.2), paper)
B('hall_ceil', (-0.9, 2.46, -1.5), (0.15, 2.5, -0.2), white); B('hall_ceil2', (-0.9, 2.46, -5.0), (0.15, 2.5, -1.5), white)   # just under the upstairs floor (no shared faces)
B('runner', (-0.6, 0.0, -4.8), (0.1, 0.012, -0.4), red)
for i in range(4): B(f'skirt{i}', (-0.9, 0, -4.9 + i * 1.2), (-0.88, 0.12, -3.8 + i * 1.2), white)
# coats on hooks by the door (left wall)
for i in range(3):
    c = bmesh.new(); bmesh.ops.create_cone(c, cap_ends=True, segments=16, radius1=0.2, radius2=0.08, depth=0.9)
    o = mesh_obj(f'coat{i}', c, coat, root, loc=P(-0.78, 1.25, -0.6 - i * 0.32)); o.scale = (0.6, 1, 1)
# stairs: 13 steps rising toward the front door, banister and spindles
for i in range(13):
    z0, z1 = -4.9 + 0.26 * i, -4.9 + 0.26 * (i + 1)
    B(f'step{i}', (0.15, 0, z0), (1.0, 0.2 * (i + 1), z1), wood, bev=0.01); B(f'nose{i}', (0.15, 0.2 * (i + 1) - 0.02, z1 - 0.02), (1.0, 0.2 * (i + 1) + 0.01, z1 + 0.02), carpet)
for i in range(13): cylinder(f'spindle{i}', 0.018, 0.85, 8, material=white, parent=root, loc=P(0.17, 0.2 * (i + 1), -4.9 + 0.26 * i + 0.13))
tube_along('banister', [P(0.17, 0.95, -4.95), P(0.17, 3.55, -1.5)], 0.03, 10, wood, root)
cylinder('newel', 0.05, 1.1, 10, material=white, parent=root, loc=P(0.17, 0, -4.95))
# hall table with a bowl
B('hall_table', (-0.88, 0.0, -1.75), (-0.56, 0.8, -1.05), wood, bev=0.01)
bw = bmesh.new(); bmesh.ops.create_uvsphere(bw, u_segments=24, v_segments=12, radius=0.16)
for v in bw.verts: v.co.z = max(v.co.z, -0.07) * 0.6
mesh_obj('bowl', bw, white, root, loc=P(-0.72, 0.86, -1.4))
# kitchen: walls, units + worktop + sink under the window, fridge, hob, table + chairs
B('k_back', (-1.8, 0, -9.6), (2.4, 2.6, -9.4), paper); B('k_r', (2.2, 0, -9.4), (2.4, 2.6, -5.0), paper); B('k_l', (-1.8, 0, -9.4), (-1.6, 2.6, -5.0), paper); B('k_ceil', (-1.6, 2.5, -9.4), (2.2, 2.6, -5.0), white)
B('k_units', (-0.4, 0, -9.4), (2.2, 0.86, -8.8), unit, bev=0.01); B('k_top', (-0.45, 0.86, -9.4), (2.2, 0.9, -8.75), worktop, bev=0.005)
B('k_sink', (0.6, 0.72, -9.25), (1.4, 0.9, -8.85), steel)
tube_along('tap', [P(1.0, 0.9, -9.3), P(1.0, 1.15, -9.3), P(1.0, 1.2, -9.15), P(1.0, 1.1, -9.05)], 0.015, 8, steel, root)
B('k_window', (0.4, 1.15, -9.41), (1.6, 2.05, -9.39), glassw); B('k_sill', (0.35, 1.12, -9.4), (1.65, 1.15, -9.3), white)
B('fridge', (-1.55, 0, -8.95), (-0.85, 1.8, -8.25), white, bev=0.03)
B('fridge_gap', (-1.56, 1.18, -8.96), (-0.84, 1.2, -8.24), steel); B('fridge_handle', (-0.86, 0.6, -8.32), (-0.82, 1.05, -8.28), steel, bev=0.008)
# unit doors with handles along the sink run (front face z = −8.8) and the side run (x = 1.6)
for k in range(6):
    x0 = -0.38 + k * 0.43; B(f'udoor{k}', (x0, 0.12, -8.8), (x0 + 0.41, 0.82, -8.77), unit, bev=0.005); B(f'uh{k}', (x0 + 0.3, 0.62, -8.77), (x0 + 0.34, 0.72, -8.74), steel)
for k in range(6):
    z0 = -8.78 + k * 0.43; B(f'sdoor{k}', (1.57, 0.12, z0), (1.6, 0.82, z0 + 0.41), unit, bev=0.005); B(f'sh{k}', (1.54, 0.62, z0 + 0.3), (1.57, 0.72, z0 + 0.34), steel)
B('kickboard', (-0.4, 0, -8.82), (2.2, 0.12, -8.78), worktop); B('splash', (-0.4, 0.9, -9.4), (2.2, 1.12, -9.38), white)
B('hob', (1.75, 0.9, -7.3), (2.15, 0.93, -6.7), steel)
B('k_units2', (1.6, 0, -8.8), (2.2, 0.86, -6.2), unit, bev=0.01); B('k_top2', (1.55, 0.86, -8.8), (2.2, 0.9, -6.2), worktop)
B('k_table', (-0.6, 0.72, -7.6), (0.5, 0.76, -6.6), wood, bev=0.01)
for (x, z) in [(-0.55, -7.55), (0.45, -7.55), (-0.55, -6.65), (0.45, -6.65)]: B(f'ktl{x}{z}', (x - 0.03, 0, z - 0.03), (x + 0.03, 0.72, z + 0.03), wood)
# kitchen chairs pulled out, a fruit bowl, mugs by the kettle
for (cx, cz, ry) in [(-0.85, -7.1, 0.2), (0.75, -7.25, 2.9), (-0.1, -7.95, 1.5)]:
    ch = empty(f'kchair{cx}', P(cx, 0, cz), root); ch.rotation_euler = (0, 0, ry)
    box('kseat', (0.42, 0.42, 0.05), (0, 0, 0.45), wood, ch, bevel=0.01); box('kback', (0.42, 0.04, 0.45), (0, 0.19, 0.72), wood, ch, bevel=0.01)
    for dx, dy in ((-0.18, -0.18), (0.18, -0.18), (-0.18, 0.18), (0.18, 0.18)): box('kleg', (0.035, 0.035, 0.44), (dx, dy, 0.22), wood, ch)
cylinder('fruitbowl', 0.14, 0.07, 20, r2=0.1, material=white, parent=root, loc=P(-0.05, 0.76, -7.1))
for k in range(3): cylinder(f'mug{k}', 0.04, 0.09, 14, material=[red, white, mat('mug_blue', (0.2, 0.3, 0.6), 0.4)][k], parent=root, loc=P(1.75 + 0.1 * k, 0.9, -7.7))
# upstairs landing + bedroom (floor 2.6, ceiling 5.0)
B('up_floor', (-4.2, 2.5, -3.4), (0.12, 2.6, -0.2), carpet); B('up_landing', (0.12, 2.5, -1.5), (1.0, 2.6, -0.2), carpet)   # open over the stairwell
B('bed_w', (-4.4, 2.6, -3.6), (-4.2, 5.0, 0), paper); B('bed_n', (-4.2, 2.6, -3.6), (-0.9, 5.0, -3.4), paper); B('bed_s', (-4.2, 2.6, -0.2), (-0.9, 5.0, 0), paper)
B('bed_e1', (-1.1, 2.6, -3.4), (-0.9, 5.0, -1.3), paper); B('bed_e2', (-1.1, 2.6, -0.5), (-0.9, 5.0, -0.2), paper); B('bed_e3', (-1.1, 4.7, -1.3), (-0.9, 5.0, -0.5), paper)
B('bed_ceil', (-4.2, 5.0, -3.4), (-0.9, 5.1, -0.2), white)
B('bed_frame', (-4.1, 2.6, -2.5), (-2.65, 2.9, -0.5), wood, bev=0.02); B('mattress', (-4.05, 2.9, -2.45), (-2.7, 3.08, -0.55), bedding, bev=0.04)
B('pillow', (-4.0, 3.08, -1.0), (-3.45, 3.2, -0.6), bedding, bev=0.05); B('headboard', (-4.12, 2.6, -2.55), (-2.63, 3.5, -2.45), wood, bev=0.02)
B('bedside', (-2.55, 2.6, -0.6), (-2.15, 3.1, -0.2), wood, bev=0.01)
# the stairwell is closed above: ceiling, the far wall and the landing-side wall (no void over the stairs)
B('sw_ceil', (0.12, 5.0, -5.2), (1.2, 5.1, -0.2), white); B('land_ceil', (-0.9, 5.0, -3.6), (0.12, 5.1, -0.2), white)
B('land_n', (-0.9, 2.5, -3.6), (0.12, 5.0, -3.4), paper); B('land_s', (-0.9, 2.5, -0.2), (1.2, 5.0, 0.0), paper)   # the landing is a closed room: ceiling, end wall, front wall
B('sw_back', (0.12, 2.5, -5.2), (1.2, 5.0, -5.0), paper); B('sw_left', (0.1, 2.6, -5.0), (0.15, 5.0, -1.95), paper)
B('k_ceil_trim', (-1.6, 2.45, -9.4), (2.2, 2.5, -9.3), white)
# the kitchen's hall-side wall either side of the hall opening (it was open to the void)
B('k_front_l', (-1.8, 0, -5.2), (-0.9, 2.6, -5.0), paper); B('k_front_r', (1.0, 0, -5.2), (2.4, 2.6, -5.0), paper)
# kitchen: wall cabinets, a steel pot with handles on the hob, a kettle, a dish rack with plates, the sink's plug and a plate in it
for k in range(4): B(f'wcab{k}', (-0.35 + k * 0.62, 1.55, -9.4), (0.22 + k * 0.62, 2.25, -9.1), unit, bev=0.01)
pot = cylinder('pot', 0.13, 0.16, 24, material=steel, parent=root, loc=P(1.95, 0.93, -7.0)); cylinder('pot_rim', 0.135, 0.01, 24, material=steel, parent=root, loc=P(1.95, 1.09, -7.0))
for dz in (-0.16, 0.16): B(f'pot_h{dz}', (1.93, 1.03, -7.0 + dz - 0.03), (1.97, 1.05, -7.0 + dz + 0.03), steel)
cylinder('kettle', 0.09, 0.2, 20, r2=0.07, material=red, parent=root, loc=P(1.9, 0.9, -8.2))
for k in range(5): B(f'plate{k}', (0.12 + k * 0.035, 0.92, -9.25), (0.13 + k * 0.035, 1.12, -9.0), white, bev=0.004)
B('rack', (0.05, 0.9, -9.3), (0.35, 0.94, -8.95), steel)
cylinder('sinkplate', 0.11, 0.012, 24, material=white, parent=root, loc=P(1.0, 0.75, -9.05))
# the child's bedroom: a window with curtains, a chest of drawers, a toy box, a rug, a small bookshelf
B('bwin', (-3.2, 3.55, -0.22), (-1.9, 4.45, -0.2), glassw); B('bwin_sill', (-3.25, 3.5, -0.3), (-1.85, 3.55, -0.2), white)
B('curtL', (-3.4, 3.4, -0.3), (-3.05, 4.6, -0.26), mat('curtain_kid', (0.55, 0.65, 0.8), 0.9)); B('curtR', (-2.05, 3.4, -0.3), (-1.7, 4.6, -0.26), mat('curtain_kid', (0.55, 0.65, 0.8), 0.9))
B('drawers', (-4.18, 2.6, -3.35), (-3.6, 3.5, -2.75), wood, bev=0.01)
for k in range(3): B(f'drw{k}', (-3.61, 2.7 + k * 0.27, -3.3), (-3.59, 2.92 + k * 0.27, -2.8), wood)
B('toybox', (-1.9, 2.6, -3.35), (-1.2, 3.0, -2.95), mat('toybox_blue', (0.2, 0.35, 0.7), 0.5), bev=0.02)
B('brug', (-3.9, 2.6, -2.9), (-1.5, 2.612, -0.6), mat('rug_kid', (0.7, 0.45, 0.3), 0.95))
B('bshelf', (-4.18, 3.6, -1.9), (-3.95, 3.63, -0.9), wood); 
for k in range(9): B(f'bbook{k}', (-4.16, 3.63, -1.85 + k * 0.1), (-3.98, 3.63 + 0.14 + 0.05 * (k % 3), -1.78 + k * 0.1), mat(f'kidbook{k % 3}', [(0.8, 0.3, 0.2), (0.2, 0.5, 0.3), (0.9, 0.75, 0.2)][k % 3], 0.6))
fd = empty('frontdoor', P(0.43, 0, -0.08), root, 'frontdoor'); box('fd_leaf', (0.88, 0.05, 1.98), (-0.44, 0, 0.99), red, fd, bevel=0.01)
bpy.context.view_layer.update()
ao_bake([o for o in bpy.data.objects if o.type == 'MESH'], rays=10, dist=0.6, strength=0.65)
export(HERE)
