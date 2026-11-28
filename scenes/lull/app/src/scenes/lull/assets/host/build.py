# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# The Host: a huge hunched mound (2.8 m) under a heavy patchwork quilt that drapes in folds to a fraying hem,
# a small bowed hood with a dark hollow where a face should be, and two very long pale arms with long gentle
# fingers. Faces −Y in Blender (= +Z in three). Parts: body (quilt, UV'd for the patch texture), hood, armL,
# armR (pivot at the shoulder; each arm hangs/reaches along its local −Z with a hand at the end).
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
reset()
quilt, skin, hollow = mat('quilt', (0.8, 0.7, 0.6), 0.9), mat('host_skin', (0.88, 0.82, 0.74), 0.5), mat('tunnel_dark', (0.02, 0.015, 0.02), 0.95)
# the body under the quilt: a kneeling, hunched proxy (back hump, shoulders, bowed head, folded legs) — collision only
S = 1.15
proxies = []
def sph(name, c, r):
    b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=24, v_segments=14, radius=r * S)
    o = mesh_obj(name, b, None, None, None, loc=tuple(Vector(c) * S)); proxies.append(o); return o
def cap(name, a, c, r):
    a, c = Vector(a) * S, Vector(c) * S; d = c - a
    b = bmesh.new(); bmesh.ops.create_cone(b, cap_ends=True, segments=20, radius1=r * S, radius2=r * S, depth=d.length,
        matrix=Matrix.Translation((a + c) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    o = mesh_obj(name, b, None, None, None); proxies.append(o); sph(name + 'a', a / S, r); sph(name + 'b', c / S, r); return o
cap('torso', (0, 0.15, 0.75), (0, -0.3, 1.7), 0.5)
sph('hump', (0.08, 0.28, 1.45), 0.52); sph('shL', (-0.52, -0.32, 1.66), 0.3); sph('shR', (0.5, -0.36, 1.6), 0.31)
sph('head', (0.05, -0.74, 1.86), 0.27)
for sx in (-1, 1):
    cap('thigh' + str(sx), (0.3 * sx, 0.1, 0.62), (0.36 * sx, -0.45, 0.26), 0.22)
    cap('shin' + str(sx), (0.36 * sx, -0.45, 0.2), (0.36 * sx, 0.42, 0.13), 0.17)
gb = bmesh.new(); bmesh.ops.create_grid(gb, x_segments=2, y_segments=2, size=6.0); floor = mesh_obj('floor', gb, None, None, None); proxies.append(floor)
for o in proxies:
    m = o.modifiers.new('col', 'COLLISION'); o.collision.thickness_outer = 0.02; o.collision.cloth_friction = 8.0
# the quilt: a heavy subdivided sheet dropped over it and simulated until it settles (real folds, sag and pooling hem)
qb = bmesh.new(); qb.loops.layers.uv.new('UVMap'); bmesh.ops.create_grid(qb, x_segments=72, y_segments=72, size=2.35 * S, calc_uvs=True)
body = mesh_obj('body', qb, quilt, None, 'body', loc=(0.02, -0.12 * S, 2.35 * S))
cl = body.modifiers.new('cloth', 'CLOTH'); st = cl.settings
st.quality = 6; st.mass = 0.9; st.tension_stiffness = 25; st.compression_stiffness = 25; st.shear_stiffness = 12; st.bending_stiffness = 4.0
st.air_damping = 2.0; cl.collision_settings.distance_min = 0.012; cl.collision_settings.use_self_collision = False
scn = bpy.context.scene; scn.frame_start = 1; scn.frame_end = 90; cl.point_cache.frame_start = 1; cl.point_cache.frame_end = 90
for f in range(1, 91): scn.frame_set(f)
bpy.context.view_layer.objects.active = body
bpy.ops.object.modifier_apply(modifier='cloth')
for o in proxies: bpy.data.objects.remove(o, do_unlink=True)
add_mod(body, 'SOLIDIFY', thickness=0.035, offset=-1.0); add_mod(body, 'SUBSURF', levels=1); apply_mods(body)
for p in body.data.polygons: p.use_smooth = True
# re-centre so the hem rests on the floor at the origin
zmin = min((body.matrix_world @ v.co).z for v in body.data.vertices); body.location.z -= zmin
# hood: small bowed bump on the front-top with a dark hollow facing forward/down
hb = bmesh.new(); hb.loops.layers.uv.new('UVMap'); bmesh.ops.create_uvsphere(hb, u_segments=32, v_segments=20, radius=0.42, calc_uvs=True)
for v in hb.verts: v.co.y *= 1.1
# an open cowl: cut the front of the hood away, so there is a deep dark cavity where a face should be
for f in [f for f in hb.faces if f.calc_center_median().y < -0.18 and abs(f.calc_center_median().z) < 0.3 and abs(f.calc_center_median().x) < 0.26]: hb.faces.remove(f)
hood = mesh_obj('hood', hb, quilt, None, 'hood'); hood.location = (0.05 * 1.15, -0.82 * 1.15, 1.9 * 1.15); hood.rotation_euler = (0.3, 0, 0)
hl = bmesh.new(); bmesh.ops.create_uvsphere(hl, u_segments=24, v_segments=14, radius=0.36)
for v in hl.verts: v.co.y *= 0.55; v.co.z *= 1.15
mesh_obj('hollow', hl, hollow, hood, loc=(0, -0.05, -0.03))
# arms: skin-modifier limbs (2.2 m) with long-fingered hands, pivot at the shoulder, hanging along −Z
def arm(name, side):
    """Long, bony arm: knobbed elbow and wrist, a thin two-bone forearm, a long-fingered hand (index straight and
    longest, the others loosely curled), and the quilt's sleeve falling from the shoulder to the elbow."""
    J = {'sh': (0, 0, 0), 'bi': (0.01 * side, -0.05, -0.5), 'el': (0.02 * side, -0.1, -1.0), 'el2': (0.02 * side, -0.11, -1.06),
         'fa': (0.025 * side, -0.115, -1.5), 'wr': (0.03 * side, -0.12, -1.95), 'pa': (0.03 * side, -0.14, -2.1)}
    E = [('sh', 'bi'), ('bi', 'el'), ('el', 'el2'), ('el2', 'fa'), ('fa', 'wr'), ('wr', 'pa')]
    R = {'sh': 0.07, 'bi': 0.048, 'el': 0.058, 'el2': 0.05, 'fa': 0.03, 'wr': 0.04, 'pa': 0.052}
    for k in range(4):
        dx = (-0.05 + 0.033 * k) * side; idx_f = (k == 2); curl = 0.0 if idx_f else 0.05 + 0.02 * k
        L = 1.25 if idx_f else (0.8 if k == 0 else 1.0)
        J[f'k{k}'] = (0.03 * side + dx, -0.15, -2.2)
        J[f'n{k}'] = (0.03 * side + dx * 1.15, -0.16 - curl * 0.5, -2.2 - 0.13 * L)
        J[f'm{k}'] = (0.03 * side + dx * 1.25, -0.17 - curl * 1.4, -2.2 - 0.24 * L + curl * 0.6)
        J[f't{k}'] = (0.03 * side + dx * 1.3, -0.18 - curl * 2.2, -2.2 - 0.33 * L + curl * 1.6)
        E += [('pa', f'k{k}'), (f'k{k}', f'n{k}'), (f'n{k}', f'm{k}'), (f'm{k}', f't{k}')]
        R[f'k{k}'] = 0.017; R[f'n{k}'] = 0.016; R[f'm{k}'] = 0.0135; R[f't{k}'] = 0.01
    J['th'] = (0.075 * side, -0.16, -2.12); J['th2'] = (0.11 * side, -0.21, -2.25); J['th3'] = (0.12 * side, -0.24, -2.34)
    E += [('pa', 'th'), ('th', 'th2'), ('th2', 'th3')]; R['th'] = 0.017; R['th2'] = 0.014; R['th3'] = 0.011
    names = list(J); ix = {n: i for i, n in enumerate(names)}
    me = bpy.data.meshes.new(name); me.from_pydata([J[n] for n in names], [(ix[a], ix[b]) for a, b in E], [])
    ob = bpy.data.objects.new(name, me); link(ob, None, name)
    add_mod(ob, 'SKIN')
    for i, sv in enumerate(ob.data.skin_vertices[0].data): sv.radius = (R[names[i]], R[names[i]])
    ob.data.skin_vertices[0].data[ix['sh']].use_root = True
    add_mod(ob, 'SUBSURF', levels=2)
    tex = bpy.data.textures.new(name + '_wr', 'CLOUDS'); tex.noise_scale = 0.02
    add_mod(ob, 'DISPLACE', texture=tex, strength=0.003, mid_level=0.5)
    apply_mods(ob); ob.data.materials.append(skin)
    for p in ob.data.polygons: p.use_smooth = True
    sl = tube_along(name + '_sleeve', [(0, 0, 0.05), (0.005 * side, -0.02, -0.3), (0.012 * side, -0.05, -0.62), (0.015 * side, -0.07, -0.8)], 0.15, 24, quilt, ob)
    for v in sl.data.vertices:
        z = -v.co.z; k = 1 + 0.25 * max(0.0, (z - 0.55) / 0.25)
        v.co.x *= k; v.co.y = (v.co.y + 0.04) * k - 0.04
    ob.location = (0.62 * side * 1.15, -0.5 * 1.15, 1.55 * 1.15)
    return ob
arm('armL', -1); arm('armR', 1)
bpy.context.view_layer.update()
ao_bake([o for o in bpy.data.objects if o.type == 'MESH'], rays=10, dist=0.5, strength=0.6)
export(HERE)
