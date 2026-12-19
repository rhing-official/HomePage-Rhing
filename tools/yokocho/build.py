"""build(params): 座敷、縁側、床の間を組む。座標は、x が右、y が奥（北）、z が上。
座敷の床の上面が z=0。縁側の床は、少し低い。"""
import math

import bpy
from mathutils import Vector

import materials as M
from params import LIGHTS


class Kit:
    def __init__(self, p):
        self.p = p
        c = p["colors"]
        self.mat = {
            "wood_x": M.wood("wood_x", c["wood_dark"], c["wood_light"], grain="x"),
            "wood_y": M.wood("wood_y", c["wood_dark"], c["wood_light"], grain="y"),
            "wood_z": M.wood("wood_z", c["wood_dark"], c["wood_light"], grain="z"),
            "floor_x": M.wood("floor_x", (0.05, 0.025, 0.012), (0.26, 0.15, 0.07), rough=0.4, grain="x"),
            "ceil_x": M.wood("ceil_x", (0.02, 0.012, 0.007), (0.13, 0.075, 0.04), rough=0.75, grain="x"),
            "plaster": M.plaster("plaster", c["plaster"]),
            "sand": M.plaster("sand", c["sand_wall"], 0.6),
            "tatami": M.tatami("tatami", c["tatami"], c["tatami_edge"]),
            "edge": M.plain("edge", c["tatami_edge"], 0.8),
            "shoji": M.shoji("shoji", c["shoji"]),
            "ground": M.plain("ground", (0.12, 0.2, 0.08), 1.0),
            "lattice": M.wood("lattice", (0.2, 0.12, 0.06), (0.55, 0.38, 0.2), grain="z"),
        }
        self.n = 0

    def box(self, lo, hi, mat, bevel=0.0, name="box"):
        """lo と hi を対角とする直方体"""
        lo, hi = Vector(lo), Vector(hi)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(lo + hi) / 2)
        o = bpy.context.active_object
        o.scale = (abs(hi.x - lo.x), abs(hi.y - lo.y), abs(hi.z - lo.z))
        bpy.ops.object.transform_apply(scale=True)
        self.n += 1
        o.name = f"{name}.{self.n:03d}"
        o.data.materials.append(self.mat[mat])
        if bevel:
            b = o.modifiers.new("bevel", "BEVEL")
            b.width = bevel
            b.segments = 2
            b.limit_method = "ANGLE"
        return o

    def cyl(self, x, y, z0, z1, r, mat, name="round"):
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=z1 - z0, location=(x, y, (z0 + z1) / 2), vertices=24)
        o = bpy.context.active_object
        self.n += 1
        o.name = f"{name}.{self.n:03d}"
        o.data.materials.append(self.mat[mat])
        bpy.ops.object.shade_smooth()
        return o


def slot(name, loc):
    """商品を重ねる位置。描画には映らない。render.py が、画面の座標を書き出す"""
    e = bpy.data.objects.new(f"SLOT_{name}", None)
    e.location = loc
    bpy.context.collection.objects.link(e)
    return e


def build(p):
    k = Kit(p)
    W, D, H = p["room_w"], p["room_d"], p["ceiling_h"]
    hw = W / 2
    post = p["post"]
    E = p["engawa_d"]
    fh = p["floor_h"]
    bw, bh = p["beam"]
    tk_w = p["tokonoma_w"]
    tk_h = p["tokonoma_h"]
    xe = -hw + tk_w  # 床の間の右端。床柱が立つ
    un = p["uchinori"]
    ot_top = un - p["otoshi_gap"]
    ot_bot = ot_top - p["otoshi_h"]
    mx, my, mz = "wood_x", "wood_y", "wood_z"

    # --- 畳（二列、四行）。間に細い隙間を残し、縁の黒い帯を付ける ---
    k.box((-hw - 0.2, -0.05, -fh), (hw + 0.2, D + 0.05, -0.06), "wood_x", name="floor_base")
    for ix in range(2):
        for iy in range(4):
            x0 = -hw + ix * (W / 2) + 0.004
            y0 = iy * (D / 4) + 0.004
            x1 = x0 + W / 2 - 0.008
            y1 = y0 + D / 4 - 0.008
            k.box((x0, y0, -0.06), (x1, y1, 0.0), "tatami", name="tatami")
            for ey in (y0, y1 - 0.028):
                k.box((x0, ey, -0.06), (x1, ey + 0.028, 0.0015), "edge", name="tatami_edge")

    # --- 縁側の床。板は、手前へ並べる ---
    n_board = 8
    for i in range(n_board):
        y0 = -E + i * (E / n_board) + 0.003
        k.box((-hw - 0.5, y0, -0.12), (hw + 0.5, y0 + E / n_board - 0.006, -0.06), "floor_x", bevel=0.002, name="engawa_board")
    k.box((-hw - 0.5, -E - 0.02, -fh), (hw + 0.5, -E, -0.06), "wood_x", name="engawa_edge")

    # --- 天井: 板と竿縁（さおぶち）---
    k.box((-hw, 0, H), (hw, D, H + 0.02), "ceil_x", name="ceiling")
    for i in range(1, 8):
        y = i * D / 8
        k.box((-hw, y - 0.015, H - 0.03), (hw, y + 0.015, H), mx, name="saobuchi")
    for y in (0.0, D / 2, D):
        k.box((-hw - post / 2, y - bw / 2, H - bh), (hw + post / 2, y + bw / 2, H), mx, bevel=0.006, name="beam")

    # --- 壁の下地と柱（真壁）---
    k.box((-hw - 0.06, 0, 0), (-hw, D, H), "plaster", name="wall_w")
    k.box((hw, 0, 0), (hw + 0.06, D, H), "sand", name="wall_e_base")
    # 北の壁: 床の間（左）をあけ、右は漆喰。床の間の上は小壁
    k.box((xe, D, 0), (hw, D + 0.06, H), "plaster", name="wall_n")
    k.box((-hw, D, ot_bot), (xe, D + 0.06, H), "plaster", name="wall_n_koikabe")
    posts_y = (0.0, D / 2, D)
    for x in (-hw, hw):
        for y in posts_y:
            k.box((x - post / 2, y - post / 2, -0.0), (x + post / 2, y + post / 2, H), mz, bevel=0.004, name="post")
        # 長押（なげし）と鴨居・敷居
    for (a, b, y) in (((-hw, hw), None, D),):
        k.box((-hw, D - 0.015, un), (hw, D + 0.015, un + 0.12), mx, bevel=0.003, name="nageshi_n")
    k.box((-hw - 0.012, 0, un), (-hw + 0.012, D, un + 0.12), my, bevel=0.003, name="nageshi_w")
    k.box((hw - 0.012, 0, un), (hw + 0.012, D, un + 0.12), my, bevel=0.003, name="nageshi_e")
    k.box((-hw, -0.03, un - 0.12), (hw, 0.05, un), mx, bevel=0.004, name="kamoi")
    k.box((-hw, -0.03, -0.045), (hw, 0.06, 0.005), mx, bevel=0.003, name="shikii")

    # --- 東の壁: 障子。紙と、格子 ---
    sw = D / 4
    for i in range(4):
        y0 = i * sw + 0.01
        y1 = y0 + sw - 0.02
        k.box((hw - 0.035, y0, 0.02), (hw - 0.03, y1, un - 0.12), "shoji", name="shoji_paper")
        # 框
        for yy in (y0, y1 - 0.025):
            k.box((hw - 0.045, yy, 0.02), (hw - 0.02, yy + 0.025, un - 0.12), mz, name="shoji_frame_v")
        for zz in (0.02, un - 0.145):
            k.box((hw - 0.045, y0, zz), (hw - 0.02, y1, zz + 0.025), my, name="shoji_frame_h")
        # 組子
        for j in range(1, 6):
            yy = y0 + j * (sw - 0.02) / 6
            k.box((hw - 0.04, yy - 0.005, 0.045), (hw - 0.025, yy + 0.005, un - 0.145), "lattice", name="kumiko_v")
        for j in range(1, 11):
            zz = 0.02 + j * (un - 0.14) / 11
            k.box((hw - 0.04, y0 + 0.025, zz - 0.005), (hw - 0.025, y1 - 0.025, zz + 0.005), "lattice", name="kumiko_h")

    # --- 床の間（左奥）。奥行き 0.9、床框、床柱、落とし掛け ---
    ad = 0.9
    k.box((-hw, D + 0.06, 0), (-hw + 0.06, D + ad + 0.06, H), "plaster", name="alcove_w")
    k.box((-hw, D + ad, 0), (xe, D + ad + 0.06, H), "sand", name="alcove_back")
    k.box((-hw, D, tk_h - 0.04), (xe, D + ad + 0.06, tk_h), "floor_x", bevel=0.002, name="alcove_floor")
    k.box((-hw, D - 0.1, 0), (xe, D, tk_h), "wood_x", bevel=0.004, name="tokogamachi")
    k.box((-hw, D, un - 0.05), (xe, D + ad + 0.06, un), "ceil_x", name="alcove_ceiling")
    k.box((-hw, D - 0.02, ot_bot), (xe, D + 0.1, ot_top), mx, bevel=0.004, name="otoshigake")
    k.cyl(xe - p["tokobashira"] / 2, D + 0.07, tk_h, ot_top, p["tokobashira"] / 2, "wood_z", name="tokobashira")
    slot("tokonoma", (-hw + tk_w / 2 - 0.05, D + 0.5, tk_h))
    slot("kakejiku", (-hw + tk_w / 2 - 0.05, D + ad - 0.02, ot_bot - 0.45))

    # --- 縁側の軒、手前の柱 ---
    eo = p["eave_out"]
    k.box((-hw - 0.5, -E - eo, H + 0.05), (hw + 0.5, 0.0, H + 0.12), "ceil_x", name="eave")
    k.box((-hw - 0.5, -E - 0.08, H - 0.02), (hw + 0.5, -E + 0.08, H + 0.05), mx, bevel=0.006, name="engawa_girder")
    for x in (-hw - 0.4, hw + 0.4):
        k.box((x - post / 2, -E - post / 2, -0.06), (x + post / 2, -E + post / 2, H), mz, bevel=0.004, name="engawa_post")

    # --- 庭 ---
    k.box((-8, -9, -fh - 0.05), (8, -E - 0.02, -fh), "ground", name="garden")

    # --- 光 ---
    lt = LIGHTS[p["light"]]
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = lt["sun_strength"]
    sun.color = lt["sun"]
    sun.angle = math.radians(1.2)
    so = bpy.data.objects.new("sun", sun)
    bpy.context.collection.objects.link(so)
    d = Vector(lt["sun_dir"]).normalized()
    so.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("sky") if not bpy.context.scene.world else bpy.context.scene.world
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (*lt["sky"], 1)
    bg.inputs["Strength"].default_value = lt["sky_strength"]
    # 床の間と棚の奥が、黒く潰れないように、弱い補助の面光源
    for name, loc, size, energy in (("fill_alcove", (-hw / 2, D + 0.3, H - 0.25), 0.8, 25), ("fill_shelf", (hw / 2, D - 0.7, H - 0.45), 1.2, 35)):
        a = bpy.data.lights.new(name, "AREA")
        a.energy = energy
        a.size = size
        a.color = (1.0, 0.82, 0.6)
        ao = bpy.data.objects.new(name, a)
        ao.location = loc
        ao.rotation_euler = (0, 0, 0)  # 真下へ向ける
        ao.visible_camera = False  # 補助の光が、画面に映らないように
        bpy.context.collection.objects.link(ao)
