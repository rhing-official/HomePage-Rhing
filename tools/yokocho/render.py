"""使い方: blender -b -P render.py -- [出力先ディレクトリ] [light] [samples]
出力先の既定は ~/ピクチャ/古民家
座敷を描いて、PNG と、商品の置き場の画面座標（slots.json）を出す。"""
import json
import math
import os
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import build  # noqa: E402
from params import PARAMS  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
out_dir = argv[0] if argv and argv[0] else os.path.expanduser("~/ピクチャ/古民家")
light = argv[1] if len(argv) > 1 else PARAMS["light"]
samples = int(argv[2]) if len(argv) > 2 else 96
os.makedirs(out_dir, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
p = dict(PARAMS, light=light)
build(p)

scene = bpy.context.scene
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "OPTIX"
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == "OPTIX"
scene.cycles.device = "GPU"
scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 8
scene.render.resolution_x, scene.render.resolution_y = p["camera"]["res"]
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"

cam_data = bpy.data.cameras.new("cam")
cam_data.lens = p["camera"]["lens"]
cam = bpy.data.objects.new("cam", cam_data)
bpy.context.collection.objects.link(cam)
scene.camera = cam
hw, D = p["room_w"] / 2, p["room_d"]
cam.location = (0.15, -0.55, 1.1)
target = Vector((-0.1, D, 0.95))
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

bpy.context.view_layer.update()
slots = {}
for o in bpy.data.objects:
    if o.name.startswith("SLOT_"):
        v = world_to_camera_view(scene, cam, o.matrix_world.translation)
        slots[o.name[5:]] = {"x": round(v.x, 4), "y": round(1 - v.y, 4), "depth": round(v.z, 3), "visible": 0 <= v.x <= 1 and 0 <= v.y <= 1 and v.z > 0}

scene.render.filepath = os.path.join(out_dir, f"zashiki_{light}.png")
bpy.ops.render.render(write_still=True)
with open(os.path.join(out_dir, f"slots_{light}.json"), "w") as f:
    json.dump(slots, f, ensure_ascii=False, indent=2)
print("DONE", scene.render.filepath, slots)
