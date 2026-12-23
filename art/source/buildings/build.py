"""Dựng 10 công trình của Bến Đèn (CN-16): mỗi khu một NODE và một HOTEL.

Chạy (không đụng Blender đang mở):
  blender -b --factory-startup -P art/source/buildings/build.py [-- --render <thư mục ảnh>]

Kết quả: art/export/buildings/<khu>-node.glb, <khu>-hotel.glb và art/source/buildings/buildings.blend.
Quy ước: gốc giữa đáy, đế rộng 2,40 (X) sâu 2,04 (Y), mặt tiền -Y (thành +Z trong GLB), ba vật liệu chung.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.dont_write_bytecode = True
from modelkit import *  # noqa: E402,F403

OUT = os.path.normpath(os.path.join(HERE, "..", "..", "export", "buildings"))
ACCENT = {
    "cho-tin-hieu": "#FFCA34",
    "pho-bi-danh": "#FF177F",
    "ben-cap": "#19C6D8",
    "khu-chuyen-tiep": "#8C7CFF",
    "thuong-tang": "#E3EFF9",
}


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


if __name__ == "__main__":
    export_models(
        {
            f"{district}-{kind}": lambda m, build=build, accent=ACCENT[district]: build(m, accent)
            for district, builders in MODELS.items()
            for kind, build in zip(("node", "hotel"), builders)
        },
        OUT,
        os.path.join(HERE, "buildings.blend"),
        [((i // 2 - 2) * 3.0, 0 if i % 2 == 0 else 3.4, 0) for i in range(10)],
    )
