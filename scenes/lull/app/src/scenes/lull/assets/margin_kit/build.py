# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# Margin kit, in margin coordinates (three (x, y, z) = Blender (x, -z, y)): the damp corridor you wake in —
# carpet, mustard walls with skirting and sockets, a drop ceiling grid (one tile missing, insulation hanging),
# two 4 ft tube fixtures, a fire-extinguisher bracket, and the child-size rainbow door (rainbowdoor, hinge
# (0.39, −6.54)) in the end wall (door plane z = −6.5).
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
reset()
P = lambda x, y, z: (x, -z, y)
wall, carpet, tilem, grid, white, steel, door, insul = mat('wallpaper_mustard', (0.55, 0.45, 0.2), 0.85), mat('carpet_damp', (0.25, 0.19, 0.12), 0.95), mat('ceiling_tile', (0.75, 0.72, 0.62), 0.9), mat('ceiling_grid', (0.7, 0.7, 0.66), 0.5, 0.3), mat('paint_white', (0.88, 0.86, 0.8), 0.6), mat('steel_paint', (0.6, 0.62, 0.64), 0.4, 0.6), mat('rainbow_door', (0.92, 0.88, 0.8), 0.6), mat('insulation', (0.85, 0.7, 0.4), 0.95)
root = empty('margin_kit', part='root')
H = 2.4
def B(name, lo, hi, m, bev=0.0, parent=None):
    c = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); s = (abs(hi[0] - lo[0]), abs(hi[2] - lo[2]), abs(hi[1] - lo[1]))
    return box(name, s, P(*c), m, parent or root, bevel=bev)
B('carpet', (-1.3, -0.1, -6.7), (1.3, 0, 2.2), carpet)
B('wall_r', (1.1, 0, -6.7), (1.3, H, 2.2), wall); B('wall_l', (-1.3, 0, -6.7), (-1.1, H, 2.2), wall); B('wall_s', (-1.3, 0, 2.0), (1.3, H, 2.2), wall)
B('end_l', (-1.1, 0, -6.7), (-0.4, H, -6.5), wall); B('end_r', (0.4, 0, -6.7), (1.1, H, -6.5), wall); B('end_t', (-0.4, 1.25, -6.7), (0.4, H, -6.5), wall)
for side in (-1, 1):
    B(f'skirt{side}', (side * 1.1 - 0.02 * (side > 0) - 0.0, 0, -6.5), (side * 1.1 + 0.02 * (side < 0), 0.12, 2.0), white)
for z in (-1.0, -4.2): B(f'socket{z}', (1.08, 0.3, z - 0.06), (1.1, 0.42, z + 0.06), white, bev=0.005)
B('ext_bracket', (-1.1, 0.9, -3.3), (-1.06, 1.1, -3.1), steel)
# drop ceiling: grid T-bars every 0.6 m, tiles (one missing at z −2.4, with insulation sagging through)
for x in (-1.1, -0.5, 0.1, 0.7):
    B(f'gx{x}', (x - 0.012, H - 0.02, -6.5), (x + 0.012, H, 2.0), grid)
for k in range(15):
    z = 2.0 - k * 0.6; B(f'gz{k}', (-1.1, H - 0.02, z - 0.012), (1.1, H, z + 0.012), grid)
for i, x in enumerate((-1.1, -0.5, 0.1, 0.7)):
    for k in range(14):
        z = 2.0 - k * 0.6
        if (i, k) == (1, 7): continue
        w = 0.6 if x < 0.7 else 0.4
        B(f'tile{i}_{k}', (x + 0.012, H - 0.005 + 0.01 * ((i + k) % 3 == 0), z - 0.588), (x + w - 0.012, H + 0.01, z - 0.012), tilem)
ins = bmesh.new(); bmesh.ops.create_cube(ins, size=1); bmesh.ops.scale(ins, vec=(0.5, 0.5, 0.25), verts=ins.verts)
for v in ins.verts: v.co.z += -0.25 * (1 - (abs(v.co.x) * 2) ** 2) * (1 - (abs(v.co.y) * 2) ** 2) if v.co.z < 0 else 0
mesh_obj('insulation', ins, insul, root, loc=P(-0.2, H - 0.05, -2.1))
# tube fixtures (housings; the tube glow is drawn in code)
for z in (-4.8, -0.8): B(f'fixture{z}', (-0.12, H - 0.06, z - 0.62), (0.12, H, z + 0.62), white, bev=0.01)
# the rainbow door (child size) in the end wall
rd = empty('rainbowdoor', P(0.39, 0, -6.54), root, 'rainbowdoor')
box('rd_leaf', (0.78, 0.04, 1.23), (-0.39, 0, 0.615), door, rd, bevel=0.01)
cylinder('rd_knob', 0.025, 0.04, 16, material=mat('brass', (0.8, 0.6, 0.25), 0.3, 0.9), parent=rd, loc=(-0.68, 0.04, 0.6)).rotation_euler = (math.pi / 2, 0, 0)
bpy.context.view_layer.update()
ao_bake([o for o in bpy.data.objects if o.type == 'MESH'], rays=10, dist=0.5, strength=0.65)
export(HERE)
