"""材質。画像を使わず、Blender のノードで、木目・漆喰・畳・土壁を数値から作る。"""
import bpy


def _new(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m, nt, bsdf


def _pos(nt):
    """世界座標の位置。物体の寸法や原点に、模様が引きずられない"""
    return nt.nodes.new("ShaderNodeNewGeometry").outputs["Position"]


def _mix_color(nt, a, b, fac_socket):
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value = (*a, 1)
    mix.inputs[7].default_value = (*b, 1)
    nt.links.new(fac_socket, mix.inputs[0])
    return mix


GRAIN = {"x": (2.0, 28.0, 28.0), "y": (28.0, 2.0, 28.0), "z": (28.0, 28.0, 2.0)}


def wood(name, dark, light, rough=0.55, grain="x"):
    """木目。grain の向きに引き伸ばした波と、細かい雑音を重ねる。"""
    grain_scale = GRAIN[grain]
    m, nt, bsdf = _new(name)
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = grain_scale
    nt.links.new(_pos(nt), mp.inputs["Vector"])
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.bands_direction = "DIAGONAL"
    wave.inputs["Scale"].default_value = 3.0
    wave.inputs["Distortion"].default_value = 6.0
    wave.inputs["Detail"].default_value = 3.0
    nt.links.new(mp.outputs["Vector"], wave.inputs["Vector"])
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 25.0
    nt.links.new(mp.outputs["Vector"], noise.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeMath")
    # 色の混ぜ具合 = 波 × 0.55 + 雑音 × 0.35 − 0.1。0〜1 に収まり、明暗の差が出る
    ramp.operation = "MULTIPLY"
    ramp.inputs[1].default_value = 0.75
    nt.links.new(wave.outputs["Fac"], ramp.inputs[0])
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "MULTIPLY_ADD"
    add.inputs[1].default_value = 0.18
    nt.links.new(noise.outputs["Fac"], add.inputs[0])
    nt.links.new(ramp.outputs[0], add.inputs[2])
    col = _mix_color(nt, dark, light, add.outputs[0])
    nt.links.new(col.outputs[2], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.25
    nt.links.new(wave.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def plaster(name, base, bump_strength=0.35):
    """漆喰と土壁。大小の雑音で、色むらと、細かい凹凸を付ける。"""
    m, nt, bsdf = _new(name)
    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = 1.6
    n1.inputs["Detail"].default_value = 10.0
    nt.links.new(_pos(nt), n1.inputs["Vector"])
    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 180.0
    nt.links.new(_pos(nt), n2.inputs["Vector"])
    dark = tuple(c * 0.55 for c in base)
    col = _mix_color(nt, dark, base, n1.outputs["Fac"])
    nt.links.new(col.outputs[2], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.92
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.002
    nt.links.new(n2.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def tatami(name, base, edge):
    """畳。縦の細い筋と、縁の黒い帯。筋は、畳表の目。"""
    m, nt, bsdf = _new(name)
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 220.0, 1.0)
    nt.links.new(_pos(nt), mp.inputs["Vector"])
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "Y"
    wave.inputs["Scale"].default_value = 1.0
    wave.inputs["Distortion"].default_value = 0.8
    nt.links.new(mp.outputs["Vector"], wave.inputs["Vector"])
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 12.0
    nt.links.new(_pos(nt), noise.inputs["Vector"])
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    nt.links.new(wave.outputs["Fac"], add.inputs[0])
    nt.links.new(noise.outputs["Fac"], add.inputs[1])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 0.5
    nt.links.new(add.outputs[0], mul.inputs[0])
    dark = tuple(c * 0.7 for c in base)
    col = _mix_color(nt, dark, base, mul.outputs[0])
    nt.links.new(col.outputs[2], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.8
    return m


def shoji(name, paper, strength=2.2):
    """障子紙。外の光を通すので、弱く自分でも光る面にする。"""
    m, nt, bsdf = _new(name)
    bsdf.inputs["Base Color"].default_value = (*paper, 1)
    bsdf.inputs["Roughness"].default_value = 0.9
    bsdf.inputs["Emission Color"].default_value = (*paper, 1)
    bsdf.inputs["Emission Strength"].default_value = strength
    return m


def plain(name, color, rough=0.6):
    m, nt, bsdf = _new(name)
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    return m
