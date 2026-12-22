"""Bộ dựng khối dùng chung cho các script mô hình (CN-16, CN-18): lưới, vật liệu, xuất GLB, ảnh xem thử.

Quy ước: gốc giữa đáy, đế rộng 2,40 (X) sâu 2,04 (Y), mặt tiền -Y (thành +Z trong GLB), ba vật liệu chung.
"""
import math
import os
import sys
from contextlib import contextmanager

import bpy
from mathutils import Matrix, Vector

W, D = 2.40, 2.04

PALETTE, SIGNAL, PULSE = 0, 1, 2
INK, STEEL, IRON, PALE = "#232B4A", "#4C5A8A", "#36416B", "#A9B8DC"
GLASS, ORANGE, GREEN, WARM = "#16304F", "#FF9A3D", "#3DBE8B", "#FFE3A0"


def linear(hex_color):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    return tuple(ch(int(hex_color[i : i + 2], 16)) for i in (1, 3, 5)) + (1.0,)


class Model:
    """Gom mặt của mọi bộ phận vào một lưới; mỗi mặt mang vật liệu và màu riêng."""

    def __init__(self):
        self.verts, self.faces, self.mats, self.colors = [], [], [], []
        self.frame = Matrix.Identity(4)

    def add(self, verts, faces, color=INK, mat=PALETTE, at=(0, 0, 0), rot=(0, 0, 0)):
        m = self.frame @ Matrix.Translation(at) @ (
            Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
        )
        n = len(self.verts)
        self.verts += [tuple(m @ Vector(v)) for v in verts]
        for f in faces:
            self.faces.append([n + i for i in f])
            self.mats.append(mat)
            self.colors.append(linear(color))

    @contextmanager
    def placed(self, x, y, z, scale=1.0, yaw=0.0):
        """Mọi khối thêm vào bên trong được dời, xoay quanh Z và thu theo khung này."""
        before = self.frame
        self.frame = before @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, "Z") @ Matrix.Scale(scale, 4)
        try:
            yield self
        finally:
            self.frame = before

    def box(self, x, y, z, w, d, h, color=INK, mat=PALETTE, rot=(0, 0, 0), bottom=False):
        """Khối hộp, (x, y) giữa đáy, z là đáy. Mặt đáy bỏ đi trừ khi nhìn thấy được."""
        a, b = w / 2, d / 2
        v = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a, -b, h), (a, -b, h), (a, b, h), (-a, b, h)]
        f = [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        if bottom:
            f.append((3, 2, 1, 0))
        self.add(v, f, color, mat, (x, y, z), rot)

    def prism(self, x, y, z, r0, r1, h, n=8, color=INK, mat=PALETTE, rot=(0, 0, 0), sx=1.0, sy=1.0, turn=None, bottom=False):
        """Lăng trụ hay nón cụt n cạnh; r1 = 0 thì thành chóp."""
        t = math.pi / n if turn is None else turn
        ring = lambda r, zz: [(sx * r * math.cos(t + 2 * math.pi * i / n), sy * r * math.sin(t + 2 * math.pi * i / n), zz) for i in range(n)]
        v = ring(r0, 0)
        if r1 > 0:
            v += ring(r1, h)
            f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n))]
        else:
            v += [(0, 0, h)]
            f = [(i, (i + 1) % n, n) for i in range(n)]
        if bottom:
            f.append(tuple(reversed(range(n))))
        self.add(v, f, color, mat, (x, y, z), rot)

    def slab(self, x, y, z, w, d, h, cut, color=INK, mat=PALETTE):
        """Tấm chữ nhật vát bốn góc."""
        a, b, c = w / 2, d / 2, cut
        ring = [(a - c, -b), (a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c), (-a + c, -b)]
        v = [(p, q, 0) for p, q in ring] + [(p, q, h) for p, q in ring]
        f = [(i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i) for i in range(8)] + [tuple(range(8, 16))]
        self.add(v, f, color, mat, (x, y, z))

    def gable(self, x, y, z, w, d, h, color, over=0.0):
        """Mái dốc hai bên, sống mái chạy theo Y."""
        a, b = w / 2 + over, d / 2 + over
        v = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (0, -b, h), (0, b, h)]
        self.add(v, [(0, 1, 4), (2, 3, 5), (1, 2, 5, 4), (3, 0, 4, 5), (3, 2, 1, 0)], color, PALETTE, (x, y, z))

    def awning(self, x, y, z, w, d, drop, color, other, n=6):
        """Mái bạt sọc dốc ra phía trước (-Y); (x, y) là giữa mép sau."""
        s = w / n
        for i in range(n):
            x0 = -w / 2 + i * s
            v = [(x0, 0, 0), (x0 + s, 0, 0), (x0 + s, -d, -drop), (x0, -d, -drop), (x0, -d, -drop - 0.1), (x0 + s, -d, -drop - 0.1)]
            self.add(v, [(3, 2, 1, 0), (4, 5, 2, 3)], color if i % 2 == 0 else other, PALETTE, (x, y, z))
        self.box(x, y - d / 2, z - drop - 0.12, w, d, 0.02, INK, bottom=True)

    def base(self, accent, light=SIGNAL):
        """Đế chung của mọi mẫu: tấm vát góc, gờ màu khu, đèn viền trước và bậc cửa."""
        self.slab(0, 0, 0, W, D, 0.16, 0.22, INK)
        self.slab(0, 0, 0.16, W - 0.14, D - 0.14, 0.06, 0.18, accent)
        self.slab(0, 0, 0.22, W - 0.3, D - 0.3, 0.04, 0.14, IRON)
        self.box(0, -D / 2 - 0.005, 0.06, W - 0.6, 0.02, 0.05, PALE, light)

    def door(self, x, y, z, w=0.42, h=0.62, light=PULSE):
        self.box(x, y, z, w, 0.06, h, GLASS)
        for s in (-1, 1):
            self.box(x + s * (w / 2 + 0.03), y - 0.02, z, 0.05, 0.08, h + 0.05, PALE, light)

    def key(self, x, y, z, r, light=PULSE):
        """Dấu chìa khoá: đĩa quay ra trước, vòng sáng và thân có răng."""
        back = (math.pi / 2, 0, 0)
        self.prism(x, y, z, r, r, 0.1, 10, PALE, light, back)
        self.prism(x, y - 0.03, z, r * 0.84, r * 0.84, 0.09, 10, INK, PALETTE, back)
        self.prism(x, y - 0.05, z + r * 0.28, r * 0.36, r * 0.36, 0.09, 8, PALE, light, back)
        self.box(x, y - 0.1, z - r * 0.6, r * 0.16, 0.07, r * 0.66, PALE, light)
        self.box(x + r * 0.16, y - 0.1, z - r * 0.56, r * 0.26, 0.07, r * 0.15, PALE, light)

    def antenna(self, x, y, z, h, light=SIGNAL):
        self.prism(x, y, z, 0.05, 0.03, h, 5, PALE)
        for i, w in enumerate((0.42, 0.3)):
            self.box(x, y, z + h * (0.55 + 0.2 * i), w, 0.05, 0.05, PALE, bottom=True)
        self.prism(x, y, z + h, 0.07, 0.07, 0.12, 6, PALE, light)

    def sign(self, x, y, z, w, h, light=PULSE, bars=4, d=0.12):
        """Biển dọc: khung sáng, nền tối, các vạch chữ cách điệu."""
        self.box(x, y, z, w, d, h, PALE, light, bottom=True)
        self.box(x, y - 0.03, z + 0.05, w - 0.1, d, h - 0.1, INK)
        step = (h - 0.24) / bars
        for i in range(bars):
            self.box(x, y - 0.06, z + 0.14 + i * step, w * 0.44, d, step * 0.5, PALE, light)

    def windows(self, y, z, xs, w, h, colors):
        for i, x in enumerate(xs):
            c = colors[i % len(colors)]
            self.box(x, y, z, w, 0.05, h, PALE if c in (SIGNAL, PULSE) else c, c if c in (SIGNAL, PULSE) else PALETTE)

    def dish(self, x, y, z, r, color, tilt=0.7, yaw=0.0):
        """Đĩa thu: chậu nông ngửa lên và nghiêng ra trước."""
        rot = (tilt, 0, yaw)
        n = 10
        ring = lambda q, zz: [(q * math.cos(2 * math.pi * i / n), q * math.sin(2 * math.pi * i / n), zz) for i in range(n)]
        v = ring(r * 0.25, 0) + ring(r, r * 0.38) + [(0, 0, r * 0.1)]
        f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        self.add(v, f, STEEL, PALETTE, (x, y, z), rot)
        self.add(v, [(2 * n, n + i, n + (i + 1) % n) for i in range(n)], color, PALETTE, (x, y, z), rot)
        m = Matrix.Rotation(yaw, 4, "Z") @ Matrix.Rotation(tilt, 4, "X")
        tip = m @ Vector((0, 0, r * 0.62))
        self.prism(x, y, z, 0.03, 0.03, r * 0.6, 4, PALE, PALETTE, rot)
        self.prism(x + tip.x, y + tip.y, z + tip.z, 0.08, 0.08, 0.1, 6, PALE, PULSE, rot, bottom=True)


def container(m, x, y, z, w, d, h, color, ribs=5):
    m.box(x, y, z, w, d, h, color, bottom=True)
    for i in range(ribs):
        m.box(x - w / 2 + w * (i + 0.5) / ribs, y - d / 2 - 0.01, z + 0.06, w / ribs * 0.4, 0.06, h - 0.12, IRON)
    for s in (-1, 1):
        m.box(x + s * (w / 2 - 0.03), y - d / 2 - 0.02, z, 0.08, 0.08, h, PALE)


def make_materials():
    def mat(name, color=None, strength=0.0):
        x = bpy.data.materials.new(name)
        x.use_nodes = True
        b = next(n for n in x.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Metallic"].default_value = 0.0
        b.inputs["Roughness"].default_value = 0.7
        if color:
            b.inputs["Base Color"].default_value = linear(color)
            b.inputs["Emission Color"].default_value = linear(color)
            b.inputs["Emission Strength"].default_value = strength
        else:
            v = x.node_tree.nodes.new("ShaderNodeVertexColor")
            v.layer_name = "Color"
            x.node_tree.links.new(v.outputs["Color"], b.inputs["Base Color"])
        return x

    return [mat("Palette"), mat("Signal", "#10F5FF", 1.6), mat("Pulse", "#FF177F", 1.8)]


def to_object(name, m, mats):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(m.verts, [], m.faces)
    for x in mats:
        mesh.materials.append(x)
    mesh.polygons.foreach_set("material_index", m.mats)
    layer = mesh.color_attributes.new("Color", "BYTE_COLOR", "CORNER")
    for poly, color in zip(mesh.polygons, m.colors):
        for i in poly.loop_indices:
            layer.data[i].color = color
    mesh.validate()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def option(name):
    """Giá trị đứng sau `--name` trong dòng lệnh, hoặc None."""
    flag = f"--{name}"
    return sys.argv[sys.argv.index(flag) + 1] if flag in sys.argv else None


def export_models(models, out, blend, spots):
    """Dựng từng mẫu, xuất GLB, xếp ra theo `spots` rồi lưu file .blend. `--out <thư mục>` thì chỉ xuất GLB vào đó."""
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    trial = option("out")
    out = trial or out
    os.makedirs(out, exist_ok=True)
    mats = make_materials()
    objects = []
    for name, build in models.items():
        m = Model()
        build(m)
        obj = to_object(name, m, mats)
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        path = os.path.join(out, name + ".glb")
        bpy.ops.export_scene.gltf(
            filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
            export_vertex_color="MATERIAL", export_animations=False, export_texcoords=False,
        )
        tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        print(f"MODEL {name}: {tris} tam giac, {obj.dimensions.x:.2f} x {obj.dimensions.y:.2f} x {obj.dimensions.z:.2f}, {os.path.getsize(path)} byte")
        objects.append(obj)
    for obj, spot in zip(objects, spots):
        obj.location = spot
    if not trial:
        bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
        if os.path.exists(blend + "1"):
            os.remove(blend + "1")
    folder = option("render")
    if folder:
        render(objects, folder)


def render(objects, folder):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "VERTEX"
    scene.display.shading.show_cavity = True
    scene.render.film_transparent = False
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = "ORTHO"
    # đèn hiện bằng màu đỉnh trong ảnh xem thử
    for obj in objects:
        data = obj.data.color_attributes["Color"].data
        for poly in obj.data.polygons:
            if poly.material_index:
                for i in poly.loop_indices:
                    data[i].color = linear("#10F5FF" if poly.material_index == 1 else "#FF177F")
    for name, direction in (("truoc", (0.55, -1, 0.75)), ("sau", (-0.55, 1, 0.75))):
        d = Vector(direction).normalized()
        cam.location = Vector((0, 1.7, 1.5)) + d * 40
        cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = 15.5
        scene.render.resolution_x, scene.render.resolution_y = 1600, 900
        scene.render.filepath = os.path.join(folder, f"mau-{name}.png")
        bpy.ops.render.render(write_still=True)
