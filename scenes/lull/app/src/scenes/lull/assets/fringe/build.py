# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# The Fringe: a 9 m flat, waxy, eyeless ribbon (head at x = 0, tail at x = −9, width along y) with a closed slit
# under the rounded head, and one human finger in three phalanges (finger_a/b/c, each pivoting at its base,
# pointing +x). The scene bends the body along its swim path in a vertex shader and instances ~120 fingers.
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
reset()
skin, nail, dark = mat('skin_wax', (0.86, 0.8, 0.72), 0.45), mat('nail', (0.8, 0.72, 0.62), 0.25), mat('slit_dark', (0.25, 0.12, 0.1), 0.6)
NX, NY, L, Wd = 120, 10, 9.0, 1.2
bm = bmesh.new(); grid = []
for i in range(NX + 1):
    u = i / NX; x = -u * L
    taper = min(1.0, (u / 0.07) ** 0.5) * (1 - max(0.0, (u - 0.75) / 0.25) ** 1.6)   # rounded head, pointed tail
    w = Wd * 0.5 * max(0.04, taper)
    row = []
    for j in range(NY + 1):
        v = j / NY * 2 - 1; y = v * w
        th = 0.035 * max(0.15, taper) * (1 - v * v) ** 0.5 + 0.004        # thicker along the midline
        ripple = 0.004 * math.sin(u * 140) * (1 - v * v)                 # faint transverse wrinkles
        row.append((bm.verts.new((x, y, th + ripple)), bm.verts.new((x, y, -th * 0.8))))
    grid.append(row)
for i in range(NX):
    for j in range(NY):
        bm.faces.new((grid[i][j][0], grid[i + 1][j][0], grid[i + 1][j + 1][0], grid[i][j + 1][0]))
        bm.faces.new((grid[i][j][1], grid[i][j + 1][1], grid[i + 1][j + 1][1], grid[i + 1][j][1]))
for i in range(NX):
    for j in (0, NY):
        a, b = grid[i][j], grid[i + 1][j]
        bm.faces.new((a[0], a[1], b[1], b[0]) if j == 0 else (a[0], b[0], b[1], a[1]))
for j in range(NY):
    a, b = grid[0][j], grid[0][j + 1]; bm.faces.new((a[0], a[1], b[1], b[0]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
body = mesh_obj('body', bm, skin, None, 'body')
add_mod(body, 'SUBSURF', levels=1); apply_mods(body)
# the closed slit under the head
sl = bmesh.new(); bmesh.ops.create_cube(sl, size=1); bmesh.ops.scale(sl, vec=(0.05, 0.42, 0.012), verts=sl.verts); bmesh.ops.translate(sl, vec=(-0.32, 0, -0.03), verts=sl.verts)
mesh_obj('slit', sl, dark, body)
# one finger in three phalanges (lengths 0.11 / 0.075 / 0.06, radius tapering 0.013 → 0.009), knuckle bulges, a nail
def phalanx(name, length, r0, r1, part, with_nail=False):
    b = bmesh.new(); seg, rings = 12, 8; rows = []
    for k in range(rings + 1):
        u = k / rings; x = u * length
        r = r0 + (r1 - r0) * u
        r *= 1 + 0.18 * math.exp(-((u - 0.0) / 0.12) ** 2) + 0.12 * math.exp(-((u - 1.0) / 0.12) ** 2)   # knuckles
        if with_nail: r *= 1 - 0.55 * max(0.0, (u - 0.8) / 0.2) ** 2
        rows.append([b.verts.new((x, r * math.cos(2 * math.pi * s / seg), r * 0.85 * math.sin(2 * math.pi * s / seg))) for s in range(seg)])
    for k in range(rings):
        for s in range(seg): b.faces.new((rows[k][s], rows[k][(s + 1) % seg], rows[k + 1][(s + 1) % seg], rows[k + 1][s]))
    b.faces.new(list(reversed(rows[0]))); b.faces.new(rows[-1])
    ob = mesh_obj(name, b, skin, None, part)
    if with_nail:
        nb = bmesh.new(); bmesh.ops.create_cube(nb, size=1); bmesh.ops.scale(nb, vec=(0.024, 0.016, 0.003), verts=nb.verts); bmesh.ops.translate(nb, vec=(length - 0.016, 0, r1 * 0.85), verts=nb.verts)
        mesh_obj(name + '_nail', nb, nail, ob)
    return ob
fa = phalanx('finger_a', 0.11, 0.013, 0.012, 'finger_a'); fa.location = (0, 3, 0)
fb = phalanx('finger_b', 0.075, 0.012, 0.0105, 'finger_b'); fb.location = (0, 3.2, 0)
fc = phalanx('finger_c', 0.06, 0.0105, 0.009, 'finger_c', True); fc.location = (0, 3.4, 0)
bpy.context.view_layer.update()
ao_bake([body], rays=12, dist=0.3, strength=0.5)
export(HERE)
