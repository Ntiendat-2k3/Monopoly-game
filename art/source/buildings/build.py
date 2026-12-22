"""Dựng 10 công trình của Bến Đèn (CN-16): mỗi khu một NODE và một HOTEL.

Chạy (không đụng Blender đang mở):
  blender -b --factory-startup -P art/source/buildings/build.py [-- --render <thư mục ảnh>]

Kết quả: art/export/buildings/<khu>-node.glb, <khu>-hotel.glb và art/source/buildings/buildings.blend.
Quy ước: gốc giữa đáy, đế rộng 2,40 (X) sâu 2,04 (Y), mặt tiền -Y (thành +Z trong GLB), ba vật liệu chung.
"""
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "export", "buildings"))
W, D = 2.40, 2.04

PALETTE, SIGNAL, PULSE = 0, 1, 2
INK, STEEL, IRON, PALE = "#232B4A", "#4C5A8A", "#36416B", "#A9B8DC"
GLASS, ORANGE, GREEN, WARM = "#16304F", "#FF9A3D", "#3DBE8B", "#FFE3A0"
ACCENT = {
    "cho-tin-hieu": "#FFCA34",
    "pho-bi-danh": "#FF177F",
    "ben-cap": "#19C6D8",
    "khu-chuyen-tiep": "#8C7CFF",
    "thuong-tang": "#E3EFF9",
}


def linear(hex_color):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    return tuple(ch(int(hex_color[i : i + 2], 16)) for i in (1, 3, 5)) + (1.0,)


class Model:
    """Gom mặt của mọi bộ phận vào một lưới; mỗi mặt mang vật liệu và màu riêng."""

    def __init__(self):
        self.verts, self.faces, self.mats, self.colors = [], [], [], []

    def add(self, verts, faces, color=INK, mat=PALETTE, at=(0, 0, 0), rot=(0, 0, 0)):
        m = Matrix.Translation(at) @ (
            Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
        )
        n = len(self.verts)
        self.verts += [tuple(m @ Vector(v)) for v in verts]
        for f in faces:
            self.faces.append([n + i for i in f])
            self.mats.append(mat)
            self.colors.append(linear(color))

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


# ---------- Chợ tín hiệu ----------

def cho_node(m, a):
    m.base(a)
    m.box(0, 0.3, 0.26, 1.9, 1.1, 1.05, STEEL)
    m.box(0, -0.27, 0.42, 1.6, 0.06, 0.6, GLASS)
    m.box(0, -0.3, 0.98, 1.6, 0.04, 0.07, PALE, SIGNAL)
    m.box(0, -0.48, 0.26, 1.7, 0.36, 0.34, ORANGE)
    for i, c in enumerate((PALE, GREEN, WARM)):
        m.box(-0.5 + i * 0.5, -0.48, 0.6, 0.32, 0.24, 0.16, c)
    m.awning(0, 0.0, 1.5, 2.2, 0.95, 0.34, a, INK)
    m.box(0, 0.42, 1.31, 2.1, 0.95, 0.12, a, bottom=True)
    m.box(-0.5, 0.45, 1.43, 0.5, 0.45, 0.28, IRON)
    m.antenna(0.6, 0.45, 1.43, 0.95)
    m.key(-0.75, -0.96, 1.36, 0.26)


def cho_hotel(m, a):
    m.base(a)
    m.box(0, 0.12, 0.26, 2.0, 1.4, 0.8, STEEL)
    m.door(0, -0.6, 0.26)
    m.windows(-0.6, 0.45, (-0.7, 0.7), 0.4, 0.32, (WARM,))
    m.awning(0, -0.5, 1.2, 2.2, 0.45, 0.16, a, INK, 8)
    widths = (1.8, 1.55, 1.3)
    z = 1.06
    for i, w in enumerate(widths):
        d = 1.35 - i * 0.14
        m.box(0, 0.16, z, w, d, 0.72, IRON if i % 2 else STEEL)
        front = 0.16 - d / 2
        m.windows(front - 0.01, z + 0.14, [(-0.33 + 0.33 * k) * w / 1.3 for k in range(3)], 0.24, 0.28, (WARM, SIGNAL, ORANGE) if i % 2 else (PULSE, WARM, WARM))
        m.windows(0.16 + d / 2 + 0.01, z + 0.18, (-0.36, 0.0, 0.36), 0.24, 0.26, (WARM, WARM, SIGNAL) if i % 2 else (WARM, PULSE, WARM))
        for s in (-1, 1):
            m.box(s * w / 2, 0.16, z + 0.16, 0.05, d * 0.5, 0.26, WARM)
        m.awning(0, front + 0.08, z + 0.76, w + 0.3, 0.36, 0.12, a, INK, 6)
        m.box(0, 0.16, z + 0.72, w + 0.12, d + 0.1, 0.06, a, bottom=True)
        z += 0.78
    m.sign(-0.98, -0.62, 1.35, 0.32, 1.5)
    m.box(0.35, 0.25, z, 0.55, 0.5, 0.3, IRON)
    m.prism(0.35, 0.25, z + 0.3, 0.2, 0.2, 0.06, 8, a)
    m.antenna(-0.3, 0.35, z, 0.8)
    m.key(0.35, -0.42, z + 0.14, 0.3, SIGNAL)
    for i in range(5):
        m.prism(-0.8 + i * 0.4, -0.93, 0.86, 0.06, 0.06, 0.1, 5, PALE, PULSE if i % 2 else SIGNAL, bottom=True)


# ---------- Phố bí danh ----------

def mask(m, x, y, z, s):
    """Mặt nạ: tấm sáu cạnh sáng với hai khe mắt."""
    back = (math.pi / 2, 0, 0)
    m.prism(x, y, z, s, s, 0.08, 6, PALE, PULSE, back, sx=1.25, turn=0)
    m.prism(x, y - 0.03, z, s * 0.86, s * 0.86, 0.08, 6, INK, PALETTE, back, sx=1.25, turn=0)
    for k in (-1, 1):
        m.box(x + k * s * 0.45, y - 0.1, z, s * 0.5, 0.06, s * 0.22, PALE, SIGNAL, rot=(0, k * -0.3, 0))


def pho_node(m, a):
    m.base(a, PULSE)
    m.box(0, 0.08, 0.26, 1.45, 1.45, 1.55, STEEL)
    for s in (-1, 1):
        m.box(s * 0.7, -0.62, 0.26, 0.14, 0.14, 1.6, IRON)
    m.door(0, -0.65, 0.26, 0.46, 0.62)
    m.box(0, -0.72, 0.98, 1.1, 0.24, 0.07, a, bottom=True)
    mask(m, 0, -0.64, 1.38, 0.29)
    m.gable(0, 0.08, 1.81, 1.45, 1.45, 0.8, a, 0.16)
    m.box(0.45, 0.45, 1.95, 0.22, 0.22, 0.55, IRON)
    m.box(0.45, 0.45, 2.5, 0.26, 0.26, 0.06, PALE, SIGNAL)
    for s in (-1, 1):
        m.box(s * 0.74, 0.2, 0.75, 0.05, 0.5, 0.4, GLASS)


def pho_hotel(m, a):
    m.base(a, PULSE)
    m.box(0, 0.1, 0.26, 2.0, 1.45, 0.75, STEEL)
    m.door(0, -0.65, 0.26, 0.5, 0.58)
    m.box(0, -0.72, 0.92, 2.1, 0.3, 0.09, a, bottom=True)
    m.box(0, 0.14, 1.01, 1.7, 1.25, 2.1, IRON)
    front = 0.14 - 1.25 / 2
    for r in range(4):
        for k in range(3):
            x, z = -0.53 + k * 0.53, 1.13 + r * 0.49
            lit = (r + k) % 3 == 0
            m.box(x, front - 0.01, z, 0.42, 0.06, 0.32, WARM if lit else PALE)
            # nắp phong bì hình tam giác
            m.add([(-0.21, 0, 0.32), (0.21, 0, 0.32), (0, 0, 0.12)], [(0, 2, 1)], a, PALETTE, (x, front - 0.05, z))
    for r in range(4):
        m.windows(0.775, 1.17 + r * 0.49, (-0.5, 0.0, 0.5), 0.34, 0.26, (WARM, PALE, SIGNAL) if r % 2 else (PALE, WARM, PALE))
    for s in (-1, 1):
        m.box(s * 0.87, 0.14, 1.01, 0.12, 1.35, 2.16, a)
        for r in range(3):
            m.box(s * 0.94, 0.14, 1.25 + r * 0.6, 0.04, 0.7, 0.24, WARM)
    m.box(0, 0.14, 3.11, 1.95, 1.45, 0.1, INK, bottom=True)
    m.gable(0, 0.14, 3.21, 1.75, 1.3, 0.7, a, 0.08)
    mask(m, 0, -0.62, 3.42, 0.3)
    m.sign(-1.06, -0.5, 1.2, 0.26, 1.6, SIGNAL)
    m.antenna(0.0, 0.5, 3.8, 0.5, PULSE)
    m.key(0.72, -0.75, 1.24, 0.24)


# ---------- Bến cáp ----------

def container(m, x, y, z, w, d, h, color, ribs=5):
    m.box(x, y, z, w, d, h, color, bottom=True)
    for i in range(ribs):
        m.box(x - w / 2 + w * (i + 0.5) / ribs, y - d / 2 - 0.01, z + 0.06, w / ribs * 0.4, 0.06, h - 0.12, IRON)
    for s in (-1, 1):
        m.box(x + s * (w / 2 - 0.03), y - d / 2 - 0.02, z, 0.08, 0.08, h, PALE)


def reel(m, x, y, z, r, w, color):
    """Cuộn dây nằm ngang theo trục X."""
    side = (0, math.pi / 2, 0)
    for k in (-1, 1):
        m.prism(x + k * w / 2 - 0.04, y, z, r, r, 0.08, 10, PALE, PALETTE, side, bottom=True)
    m.prism(x - w / 2, y, z, r * 0.68, r * 0.68, w, 10, color, PALETTE, side)


def cap_node(m, a):
    m.base(a)
    container(m, -0.1, 0.35, 0.26, 1.95, 0.85, 0.72, a)
    container(m, 0.15, 0.35, 0.98, 1.5, 0.85, 0.66, ORANGE, 4)
    m.box(0.15, 0.35, 1.64, 1.58, 0.93, 0.07, a)
    reel(m, 0.6, -0.5, 0.62, 0.36, 0.5, ORANGE)
    m.door(-0.45, -0.1, 0.26, 0.36, 0.52, SIGNAL)
    m.box(-0.72, 0.4, 0.98, 0.09, 0.09, 1.35, PALE)
    m.box(-0.35, 0.4, 2.27, 0.95, 0.1, 0.1, PALE, bottom=True)
    m.box(0.02, 0.4, 1.95, 0.05, 0.05, 0.32, PALE, PULSE, bottom=True)
    m.key(-0.72, -0.62, 0.58, 0.26)


def cap_hotel(m, a):
    m.base(a)
    side = (0, math.pi / 2, 0)
    for y in (-0.5, 0.55):
        m.prism(-1.1, y, 0.5, 0.26, 0.26, 2.2, 8, ORANGE, PALETTE, side, bottom=True)
        for x in (-0.55, 0.55):
            m.prism(x - 0.05, y, 0.5, 0.285, 0.285, 0.1, 8, INK, PALETTE, side, bottom=True)
    m.box(0, 0.05, 0.74, 2.2, 1.6, 0.1, PALE, bottom=True)
    m.box(0, 0.15, 0.84, 1.9, 1.2, 0.72, STEEL)
    m.door(0, -0.47, 0.84, 0.46, 0.55, SIGNAL)
    m.windows(-0.46, 1.06, (-0.65, 0.65), 0.42, 0.3, (WARM,))
    container(m, -0.3, 0.15, 1.56, 1.35, 1.1, 0.62, a, 5)
    container(m, 0.1, 0.15, 2.18, 1.2, 1.0, 0.6, ORANGE, 4)
    for k in (-1, 1):
        m.windows(-0.41 if k < 0 else 0.7, 1.72, (-0.6, 0.0), 0.2, 0.24, (WARM, PULSE))
    # cổng trục và cầu quang bắc ngang
    for x in (-0.98, 0.98):
        for y in (-0.55, 0.65):
            m.box(x, y, 0.84, 0.1, 0.1, 2.36, PALE)
        for z in (1.5, 2.3):
            m.box(x, 0.05, z, 0.06, 1.2, 0.07, a, bottom=True)
    m.box(0, 0.05, 3.2, 2.2, 1.36, 0.14, a, bottom=True)
    m.box(0, -0.64, 3.23, 2.0, 0.04, 0.07, PALE, SIGNAL)
    for i in range(6):
        t0, t1 = math.pi * i / 6, math.pi * (i + 1) / 6
        x0, z0, x1, z1 = 0.95 * math.cos(t0), 0.5 * math.sin(t0), 0.95 * math.cos(t1), 0.5 * math.sin(t1)
        length = math.hypot(x1 - x0, z1 - z0)
        m.box((x0 + x1) / 2, 0.05, 3.34 + (z0 + z1) / 2 - 0.05, length + 0.05, 0.14, 0.1, PALE, PULSE if i % 2 else SIGNAL, rot=(0, -math.atan2(z1 - z0, x1 - x0) + math.pi, 0), bottom=True)
    m.box(0.55, 0.05, 2.95, 0.3, 0.3, 0.25, INK, bottom=True)
    m.key(-0.55, -0.72, 3.0, 0.32)
    m.sign(1.02, -0.78, 1.0, 0.28, 1.5)


# ---------- Khu chuyển tiếp ----------

def tiep_node(m, a):
    m.base(a, PULSE)
    m.prism(0, 0.1, 0.26, 0.98, 0.86, 0.95, 8, STEEL, sy=0.86)
    m.prism(0, 0.1, 1.21, 0.98, 0.92, 0.12, 8, a, sy=0.86, bottom=True)
    m.prism(0, 0.1, 0.72, 0.945, 0.935, 0.14, 8, PALE, SIGNAL, sy=0.86)
    m.door(0, -0.68, 0.26, 0.44, 0.6)
    m.prism(0.1, 0.2, 1.33, 0.2, 0.12, 0.42, 6, IRON)
    m.dish(0.1, 0.12, 1.78, 0.72, a, 0.62)
    m.antenna(-0.62, 0.35, 1.33, 0.75, PULSE)
    m.key(0.62, -0.8, 0.62, 0.24, SIGNAL)


def tiep_hotel(m, a):
    m.base(a, PULSE)
    m.box(0, 0.1, 0.26, 2.0, 1.45, 0.72, STEEL)
    m.door(0, -0.65, 0.26, 0.5, 0.56)
    m.windows(-0.64, 0.45, (-0.68, 0.68), 0.45, 0.3, (WARM,))
    m.box(0, 0.1, 0.98, 2.1, 1.55, 0.1, a, bottom=True)
    # nhà kính: khung sáng và mái kính vát
    m.box(0, 0.1, 1.08, 1.75, 1.25, 0.9, GLASS)
    for k in range(5):
        for y in (-0.54, 0.74):
            m.box(-0.84 + k * 0.42, y, 1.08, 0.05, 0.05, 0.9, a)
    for s in (-1, 1):
        for y in (-0.3, 0.1, 0.5):
            m.box(s * 0.89, y, 1.08, 0.05, 0.05, 0.9, a)
    for y in (-0.55, 0.75):
        m.box(0, y, 1.5, 1.7, 0.04, 0.05, PALE, SIGNAL)
    m.windows(0.83, 0.45, (-0.5, 0.5), 0.5, 0.3, (WARM,))
    m.prism(0, 0.1, 1.98, 1.28, 0.62, 0.48, 4, "#2A6C8F", sx=0.98, sy=0.72)
    m.box(0, 0.1, 2.46, 0.92, 0.7, 0.08, a, bottom=True)
    # tháp rơ-le dạng giàn
    r0, r1, z0, top = 0.34, 0.13, 2.54, 4.25
    for sx in (-1, 1):
        for sy in (-1, 1):
            lean = math.atan2(r0 - r1, top - z0)
            m.box(sx * r0, 0.1 + sy * r0, z0, 0.08, 0.08, top - z0, PALE, rot=(sy * lean, -sx * lean, 0))
    for i in range(4):
        t = (i + 0.6) / 4.4
        r = r0 + (r1 - r0) * t
        m.box(0, 0.1, z0 + (top - z0) * t, 2 * r + 0.1, 2 * r + 0.1, 0.06, a if i % 2 else PALE, bottom=True)
    m.box(0, 0.1, top, 0.42, 0.42, 0.1, a, bottom=True)
    m.prism(0, 0.1, top + 0.1, 0.05, 0.03, 0.35, 5, PALE)
    m.prism(0, 0.1, top + 0.45, 0.09, 0.09, 0.13, 6, PALE, PULSE)
    m.dish(0.32, -0.12, 3.1, 0.42, a, 1.15, 0.5)
    m.dish(-0.3, -0.1, 3.62, 0.34, a, 1.15, -0.6)
    m.key(0, -0.52, 2.2, 0.32)
    m.sign(-1.02, -0.62, 1.12, 0.28, 1.35, SIGNAL)


# ---------- Thượng tầng ----------

def bush(m, x, y, z, r):
    m.prism(x, y, z, r, r * 0.55, r * 1.1, 6, GREEN)


def lantern(m, x, y, z, light=PULSE):
    m.prism(x, y, z, 0.05, 0.1, 0.07, 6, PALE, light, bottom=True)
    m.prism(x, y, z + 0.07, 0.1, 0.05, 0.08, 6, PALE, light)


def hip(m, x, y, z, w, d, h, color, over=0.2):
    """Mái bốn dốc vươn rộng, viền dưới dày."""
    m.box(x, y, z, w + 2 * over, d + 2 * over, 0.07, color, bottom=True)
    a, b, t = w / 2 + over, d / 2 + over, 0.35
    v = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a * t, -b * t, h), (a * t, -b * t, h), (a * t, b * t, h), (-a * t, b * t, h)]
    m.add(v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], color, PALETTE, (x, y, z + 0.07))


def thuong_node(m, a):
    m.base(a)
    m.box(0, 0.12, 0.26, 1.6, 1.15, 0.75, STEEL)
    m.door(0, -0.48, 0.26, 0.44, 0.56, SIGNAL)
    m.windows(-0.47, 0.5, (-0.58, 0.58), 0.28, 0.28, (WARM,))
    hip(m, 0, 0.12, 1.01, 1.6, 1.15, 0.26, a, 0.24)
    m.box(0, 0.12, 1.3, 0.8, 0.62, 0.42, STEEL)
    m.windows(-0.2, 1.4, (-0.18, 0.18), 0.2, 0.22, (WARM,))
    hip(m, 0, 0.12, 1.72, 0.8, 0.62, 0.34, a, 0.2)
    m.prism(0, 0.12, 2.1, 0.07, 0.07, 0.14, 6, PALE, SIGNAL)
    for x in (-0.92, 0.92):
        lantern(m, x, -0.55, 0.82)
        m.box(x, -0.55, 0.26, 0.05, 0.05, 0.56, PALE)
        bush(m, x, 0.1, 0.26, 0.17)
        bush(m, x * 0.98, 0.55, 0.26, 0.2)
    m.key(0.72, -0.86, 0.5, 0.22)


def thuong_hotel(m, a):
    m.base(a)
    m.box(0, 0.12, 0.26, 1.95, 1.4, 0.72, STEEL)
    m.door(0, -0.6, 0.26, 0.5, 0.56, SIGNAL)
    m.windows(-0.59, 0.46, (-0.66, 0.66), 0.4, 0.3, (WARM,))
    m.windows(0.83, 0.46, (-0.5, 0.5), 0.44, 0.3, (WARM,))
    hip(m, 0, 0.12, 0.98, 1.85, 1.35, 0.16, a, 0.14)
    z, r = 1.16, 0.84
    for i in range(3):
        h = 0.72
        m.prism(0, 0.12, z, r, r * 0.95, h, 8, STEEL if i % 2 else IRON, sy=0.82)
        for k in range(8):
            ang = -math.pi / 2 + k * math.pi / 4
            x, y = r * 0.93 * math.cos(ang), r * 0.93 * 0.82 * math.sin(ang)
            lit = (i + k) % 3
            m.box(x, 0.12 + y, z + 0.2, 0.2, 0.06, 0.3, PALE if lit == 0 else WARM, SIGNAL if lit == 0 else PALETTE, rot=(0, 0, ang + math.pi / 2))
        m.prism(0, 0.12, z + h, r + 0.2, r * 0.8, 0.2, 8, a, sy=0.82, bottom=True)
        if i < 2:
            for s in (-1, 1):
                lantern(m, s * (r + 0.1), 0.12, z + h - 0.13, PULSE if i % 2 else SIGNAL)
        z += h + 0.16
        r *= 0.8
    m.prism(0, 0.12, z, 0.42, 0.5, 0.22, 8, PALE, SIGNAL, bottom=True)
    m.prism(0, 0.12, z + 0.22, 0.62, 0.0, 0.5, 8, a, bottom=True)
    m.prism(0, 0.12, z + 0.68, 0.04, 0.03, 0.4, 5, PALE)
    m.prism(0, 0.12, z + 1.08, 0.08, 0.08, 0.13, 6, PALE, PULSE)
    for x in (-0.95, 0.95):
        bush(m, x, -0.68, 0.26, 0.17)
        bush(m, x, 0.7, 0.26, 0.17)
    m.key(0, -0.86, 1.52, 0.32)
    m.sign(-1.0, -0.42, 1.2, 0.24, 1.3)


MODELS = {
    "cho-tin-hieu": (cho_node, cho_hotel),
    "pho-bi-danh": (pho_node, pho_hotel),
    "ben-cap": (cap_node, cap_hotel),
    "khu-chuyen-tiep": (tiep_node, tiep_hotel),
    "thuong-tang": (thuong_node, thuong_hotel),
}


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


def main():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    os.makedirs(OUT, exist_ok=True)
    mats = make_materials()
    objects = []
    for district, builders in MODELS.items():
        for kind, build in zip(("node", "hotel"), builders):
            m = Model()
            build(m, ACCENT[district])
            obj = to_object(f"{district}-{kind}", m, mats)
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            path = os.path.join(OUT, obj.name + ".glb")
            bpy.ops.export_scene.gltf(
                filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
                export_vertex_color="MATERIAL", export_animations=False, export_texcoords=False,
            )
            tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
            print(f"MODEL {obj.name}: {tris} tam giac, {obj.dimensions.x:.2f} x {obj.dimensions.y:.2f} x {obj.dimensions.z:.2f}, {os.path.getsize(path)} byte")
            objects.append(obj)
    for i, obj in enumerate(objects):
        obj.location = ((i // 2 - 2) * 3.0, 0 if i % 2 == 0 else 3.4, 0)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "buildings.blend"), compress=True)
    backup = os.path.join(HERE, "buildings.blend1")
    if os.path.exists(backup):
        os.remove(backup)
    if "--render" in sys.argv:
        render(objects, sys.argv[sys.argv.index("--render") + 1])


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


main()
