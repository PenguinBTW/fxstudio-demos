# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# The crayon house, real: a small house front standing alone in the dark (dark-zone coordinates, door plane
# z = −9.6). Painted siding, a sash window with curtains, the red door (reddoor, hinge (0.43, −9.68)) with a
# knocker, a step, a pitched roof with gutter. Three (x, y, z) = Blender (x, -z, y).
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
reset()
P = lambda x, y, z: (x, -z, y)
siding, trim, red, brass, roof, glassw, curtain, step = mat('siding', (0.78, 0.74, 0.64), 0.8), mat('paint_white', (0.88, 0.86, 0.8), 0.6), mat('door_red', (0.5, 0.1, 0.08), 0.5), mat('brass', (0.8, 0.6, 0.25), 0.3, 0.9), mat('roof_slate', (0.2, 0.18, 0.18), 0.7), mat('house_window', (0.9, 0.7, 0.4), 0.2), mat('curtain', (0.75, 0.6, 0.45), 0.9), mat('stone', (0.42, 0.39, 0.35), 0.8)
root = empty('house_front', part='root')
def B(name, lo, hi, m, bev=0.0, parent=None):
    c = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); s = (abs(hi[0] - lo[0]), abs(hi[2] - lo[2]), abs(hi[1] - lo[1]))
    return box(name, s, P(*c), m, parent or root, bevel=bev)
# front wall with door hole (x −0.45..0.45, h 2.0) and window hole (x −2.25..−1.35, y 1.15..2.05)
B('w_l', (-3.5, 0, -9.8), (-2.25, 4.5, -9.6), siding); B('w_m', (-1.35, 0, -9.8), (-0.45, 4.5, -9.6), siding); B('w_r', (0.45, 0, -9.8), (3.5, 4.5, -9.6), siding)
B('w_wb', (-2.25, 0, -9.8), (-1.35, 1.15, -9.6), siding); B('w_wt', (-2.25, 2.05, -9.8), (-1.35, 4.5, -9.6), siding); B('w_dt', (-0.45, 2.0, -9.8), (0.45, 4.5, -9.6), siding)
for k in range(18):
    y = 0.25 * k
    spans = [(-3.52, 3.52)]
    if y < 2.1: spans = [(-3.52, -0.56), (0.56, 3.52)]
    if 1.1 < y < 2.1: spans = [(-3.52, -2.3), (-1.3, -0.56), (0.56, 3.52)]
    for i, (x0, x1) in enumerate(spans): B(f'lap{k}_{i}', (x0, y, -9.6), (x1, y + 0.03, -9.57), siding)
B('sides_l', (-3.5, 0, -14), (-3.3, 4.5, -9.8), siding); B('sides_r', (3.3, 0, -14), (3.5, 4.5, -9.8), siding); B('back', (-3.5, 0, -14.2), (3.5, 4.5, -14), siding)
# window: glowing glass, sash bars, sill, half-drawn curtains
B('win_glass', (-2.25, 1.15, -9.75), (-1.35, 2.05, -9.73), glassw)
for x in (-2.25, -1.8, -1.35): B(f'wbar{x}', (x - 0.03, 1.15, -9.62), (x + 0.03, 2.05, -9.58), trim)
for y in (1.15, 1.6, 2.05): B(f'wbarh{y}', (-2.28, y - 0.03, -9.62), (-1.32, y + 0.03, -9.58), trim)
B('sill', (-2.35, 1.08, -9.62), (-1.25, 1.15, -9.45), trim, bev=0.01)
B('curt_l', (-2.22, 1.17, -9.72), (-1.98, 2.03, -9.7), curtain); B('curt_r', (-1.62, 1.17, -9.72), (-1.38, 2.03, -9.7), curtain)
# door frame, step, the red door with a brass knocker and letterbox
B('df_l', (-0.55, 0, -9.62), (-0.45, 2.08, -9.55), trim); B('df_r', (0.45, 0, -9.62), (0.55, 2.08, -9.55), trim); B('df_t', (-0.55, 2.0, -9.62), (0.55, 2.1, -9.55), trim)
B('step', (-0.7, 0, -9.6), (0.7, 0.16, -9.2), step, bev=0.02)
rd = empty('reddoor', P(0.43, 0, -9.68), root, 'reddoor')
box('rd_leaf', (0.88, 0.05, 1.98), (-0.44, 0, 0.99), red, rd, bevel=0.01)
for (cz, sz) in [(0.5, 0.6), (1.4, 0.7)]: box(f'rd_panel{cz}', (0.62, 0.02, sz), (-0.44, -0.03, cz), red, rd, bevel=0.015)
torus('knocker', 0.05, 0.01, 24, 6, brass, rd, loc=(-0.44, -0.05, 1.45)); box('letterbox', (0.25, 0.015, 0.05), (-0.44, -0.035, 0.95), brass, rd)
cylinder('knob', 0.025, 0.04, 16, material=brass, parent=rd, loc=(-0.78, -0.05, 1.0)).rotation_euler = (math.pi / 2, 0, 0)
# pitched roof with a gutter
rf = bmesh.new(); vs = [rf.verts.new(P(*p)) for p in [(-3.7, 4.5, -9.4), (3.7, 4.5, -9.4), (3.7, 6.6, -11.9), (-3.7, 6.6, -11.9), (-3.7, 4.5, -14.4), (3.7, 4.5, -14.4)]]
rf.faces.new((vs[0], vs[1], vs[2], vs[3])); rf.faces.new((vs[3], vs[2], vs[5], vs[4])); rf.faces.new((vs[0], vs[3], vs[4])); rf.faces.new((vs[1], vs[5], vs[2]))
r = mesh_obj('roof', rf, roof, root, smooth=False); add_mod(r, 'SOLIDIFY', thickness=0.08); apply_mods(r)
tube_along('gutter', [P(-3.7, 4.45, -9.35), P(3.7, 4.45, -9.35)], 0.06, 10, trim, root)
bpy.context.view_layer.update()
ao_bake([o for o in bpy.data.objects if o.type == 'MESH'], rays=10, dist=0.6, strength=0.6)
export(HERE)
