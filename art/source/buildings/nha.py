"""Dựng nhà riêng cho từng ô đất (CN-16, DY-11): 15 ô, mỗi ô năm cấp, cấp 5 là khách sạn.

Chạy (không đụng Blender đang mở):
  blender -b --factory-startup -P art/source/buildings/nha.py [-- --render <thư mục ảnh>]

Kết quả: art/export/nha/<số ô>-<cấp>.glb và art/source/buildings/nha.blend.
Thân nhà theo khu, cao và rộng thêm theo cấp; trên mái là vật biểu tượng của riêng ô đó.
Bốn đèn trên đế cho biết cấp. Quy ước chung ở modelkit.py.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.dirname(HERE)]
sys.dont_write_bytecode = True
import build as hotels  # noqa: E402
from modelkit import *  # noqa: E402,F403

OUT = os.path.normpath(os.path.join(HERE, "..", "..", "export", "nha"))
CREAM, RED, WOOD, LEAF = "#FFF3DC", "#F2495C", "#A8643C", "#4CCB7E"
#            màu khu    tường     tường đậm
LOOK = {
    "cho-tin-hieu": ("#FFCA34", "#FFE7C2", "#F3C68B"),
    "pho-bi-danh": ("#FF3D8F", "#FFD9E8", "#E9A9C6"),
    "ben-cap": ("#19C6D8", "#D3F4F4", "#8FCFD6"),
    "khu-chuyen-tiep": ("#8C7CFF", "#E2DCFF", "#B4A9EE"),
    "thuong-tang": ("#5FA8F5", "#F6FAFF", "#C3D8F0"),
}
FLAT = (math.pi / 2, 0, 0)


# ---------- phần chung ----------

def ground(m, a, level):
    m.slab(0, 0, 0, W, D, 0.16, 0.22, INK)
    m.slab(0, 0, 0.16, W - 0.14, D - 0.14, 0.06, 0.18, a)
    m.slab(0, 0, 0.22, W - 0.3, D - 0.3, 0.04, 0.14, "#5B6AA0")
    for i in range(4):
        for side in (-1, 1):
            x = side * (-0.6 + 0.4 * i)
            lit = i < level
            m.box(x, side * (D / 2 + 0.005), 0.04, 0.26, 0.03, 0.09, PALE if lit else "#3A4676", SIGNAL if lit else PALETTE)
    # một chấm hồng để mẫu nào cũng đủ ba vật liệu
    m.box(0, -D / 2 + 0.12, 0.26, 0.5, 0.08, 0.02, PALE, PULSE)


def storey(m, z, w, d, h, wall, trim, y=0.1, x=0.0, cols=3, lit=1):
    """Một tầng: tường, gờ mái và cửa sổ cả bốn mặt."""
    m.box(x, y, z, w, d, h, wall)
    m.box(x, y, z + h - 0.06, w + 0.12, d + 0.12, 0.08, trim, bottom=True)
    ww, wh = w / cols * 0.52, h * 0.44
    for k in range(cols):
        wx = x + (k - (cols - 1) / 2) * w / cols
        for side in (-1, 1):
            on = (k + lit) % 2 == 0
            m.box(wx, y + side * d / 2, z + h * 0.26, ww + 0.07, 0.03, wh + 0.07, CREAM)
            m.box(wx, y + side * (d / 2 + 0.01), z + h * 0.26 + 0.035, ww, 0.03, wh, WARM if on else GLASS)
    for k in (-1, 1):
        for side in (-1, 1):
            m.box(x + side * w / 2, y + k * d * 0.24, z + h * 0.26, 0.04, d * 0.26, wh, WARM if (k + side + lit) % 4 else GLASS)


def door(m, y, z=0.26, w=0.4, h=0.52, x=0.0, color=WOOD):
    m.box(x, y, z, w + 0.12, 0.06, h + 0.06, CREAM)
    m.box(x, y - 0.03, z, w, 0.06, h, color)
    m.box(x + w * 0.3, y - 0.07, z + h * 0.42, 0.05, 0.03, 0.05, WARM)


# ---------- thân nhà theo khu: trả về chỗ đặt vật biểu tượng ----------

def cho(m, a, wall, deep, level):
    """Chợ: sạp bạt, rồi tiệm, rồi dãy phố hàng nhiều tầng mái bạt."""
    if level == 1:
        for x in (-0.85, 0.85):
            for y in (-0.55, 0.6):
                m.box(x, y, 0.26, 0.1, 0.1, 0.68, WOOD)
        m.box(0, -0.25, 0.26, 1.6, 0.5, 0.42, ORANGE)
        for i, c in enumerate((RED, LEAF, WARM, RED)):
            m.prism(-0.54 + i * 0.36, -0.25, 0.68, 0.14, 0.09, 0.14, 6, c)
        m.box(0, 0.5, 0.26, 1.6, 0.1, 0.55, wall)
        m.awning(0, 0.2, 1.14, 2.1, 0.95, 0.3, a, CREAM)
        m.box(0, 0.42, 0.92, 2.0, 0.75, 0.2, a, bottom=True)
        return 0, 0.4, 1.12, 0.95
    z = 0.26
    for i in range(level - 1):
        w, d = 1.8 - i * 0.16, 1.2 - i * 0.08
        h = 1.1 if i == 0 else 0.8  # tầng trệt cao để tiệm cấp 2 cao hơn sạp
        storey(m, z, w, d, h, wall if i % 2 == 0 else deep, a, 0.18, cols=3, lit=i)
        m.awning(0, 0.18 - d / 2 + 0.02, z + h, w + 0.26, 0.36, 0.14, a, CREAM, 8)
        z += h + 0.02
    door(m, 0.18 - 0.6)
    if level >= 3:
        m.sign(-1.0, -0.45, 0.8, 0.26, 0.62 * (level - 1), PULSE, 3)
    if level == 4:
        for s in (-1, 1):
            m.prism(s * 0.95, 0.6, 0.26, 0.2, 0.14, 0.3, 6, LEAF)
    return 0, 0.2, z, 0.95


def pho(m, a, wall, deep, level):
    """Phố: nhà mái dốc, thêm tầng rồi thêm cánh."""
    n = (1, 2, 2, 3)[level - 1]
    w = (1.35, 1.35, 1.2, 1.2)[level - 1]
    x = 0.0 if level < 3 else -0.35
    h = 0.88 if level == 3 else 0.72  # nhà chính cấp 3 cao hơn cấp 2, ngoài cánh mới
    z = 0.26
    for i in range(n):
        storey(m, z, w, 1.3, h, wall if i % 2 == 0 else deep, a, 0.1, x, 2, i)
        z += h
    m.gable(x, 0.1, z, w, 1.3, 0.62, a, 0.14)
    door(m, 0.1 - 0.65, x=x)
    m.box(x + w * 0.3, 0.45, z + 0.1, 0.2, 0.2, 0.6, deep)
    m.box(x + w * 0.3, 0.45, z + 0.7, 0.26, 0.26, 0.06, INK, bottom=True)
    if level >= 3:
        h = 0.72 * (level - 2)
        for i in range(level - 2):
            storey(m, 0.26 + i * 0.72, 0.72, 1.05, 0.72, deep if i % 2 == 0 else wall, a, 0.15, 0.66, 1, i)
        m.gable(0.66, 0.15, 0.26 + h, 0.72, 1.05, 0.42, a, 0.08)
    if level == 2:
        for s in (-1, 1):
            m.prism(s * 0.92, -0.5, 0.26, 0.18, 0.1, 0.34, 6, LEAF)
    m.box(x, 0.0, z + 0.5, 0.34, 0.34, 0.16, INK)
    return x, 0.0, z + 0.66, 0.85


def cap(m, a, wall, deep, level):
    """Bến: container chồng dần, có cần cẩu rồi khung cổng trục."""
    colors = (a, ORANGE, CREAM, RED)
    z = 0.26
    for i in range(level):
        w = 1.9 - i * 0.1
        c = colors[i % 4]
        m.box(0.05 * (-1) ** i, 0.15, z, w, 1.05, 0.62, c, bottom=True)
        for side in (-1, 1):
            for k in range(6):
                m.box(0.05 * (-1) ** i - w / 2 + w * (k + 0.5) / 6, 0.15 + side * 0.53, z + 0.06, 0.09, 0.05, 0.5, deep)
        m.box(0.35 - 0.3 * (i % 2), 0.15 - 0.55, z + 0.18, 0.5, 0.05, 0.28, WARM)
        for s in (-1, 1):
            m.box(0.05 * (-1) ** i + s * w / 2, 0.15, z + 0.18, 0.05, 0.5, 0.28, WARM if i % 2 else GLASS)
        z += 0.66
    door(m, 0.15 - 0.55, x=-0.55, color=INK)
    if level == 3:
        m.box(-1.02, 0.5, 0.26, 0.12, 0.12, z + 0.3, a)
        m.box(-0.45, 0.5, z + 0.44, 1.3, 0.12, 0.12, a, bottom=True)
        m.box(0.12, 0.5, z + 0.18, 0.05, 0.05, 0.28, PALE, PULSE, bottom=True)
    if level == 4:
        for x in (-1.05, 1.05):
            for y in (-0.45, 0.72):
                m.box(x, y, 0.26, 0.1, 0.1, z - 0.2, INK)
        m.box(0, 0.135, z + 0.02, 2.24, 1.3, 0.1, a, bottom=True)
        for y in (-0.5, 0.78):
            m.box(0, y, z + 0.04, 2.0, 0.04, 0.06, PALE, SIGNAL)
        z += 0.12
    return 0.1, 0.1, z, 0.95


def tiep(m, a, wall, deep, level):
    """Khu chuyển tiếp: tháp tám cạnh, mỗi cấp một tầng và một vòng sáng."""
    z, r = 0.26, 0.92
    for i in range(level):
        h = 0.72
        m.prism(0, 0.08, z, r, r * 0.93, h, 8, wall if i % 2 == 0 else deep, sy=0.88)
        for k in range(8):
            ang = -math.pi / 2 + k * math.pi / 4
            q = r * 0.895
            if i == 0 and k == 0:
                continue
            m.box(q * math.cos(ang), 0.08 + q * 0.88 * math.sin(ang), z + 0.18, 0.3 * r, 0.05, 0.34, WARM if (i + k) % 2 else GLASS, rot=(0, 0, ang + math.pi / 2))
        m.prism(0, 0.08, z + h - 0.02, r + 0.05, r + 0.02, 0.1, 8, a, sy=0.88, bottom=True)
        m.prism(0, 0.08, z + 0.04, r * 1.01, r * 1.01, 0.06, 8, PALE, SIGNAL if i % 2 == 0 else PULSE, sy=0.88)
        z += h + 0.08
        r *= 0.85
    door(m, 0.08 - 0.76)
    if level >= 3:
        for s in (-1, 1):
            m.prism(s * 0.95, 0.55, 0.26, 0.22, 0.22, 0.5, 8, deep)
            m.prism(s * 0.95, 0.55, 0.76, 0.24, 0.0, 0.26, 8, a, bottom=True)
    return 0, 0.08, z, 0.9


def thuong(m, a, wall, deep, level):
    """Thượng tầng: lầu mái cong chồng tầng, vườn cây quanh chân."""
    z, w, d = 0.26, 1.55, 1.15
    for i in range(level):
        h = 0.62 if i == 0 else 0.5
        storey(m, z, w, d, h, wall, WARM, 0.12, 0, 3 if i == 0 else 2, i)
        hotels.hip(m, 0, 0.12, z + h, w, d, 0.24, a, 0.2)
        if i > 0:
            for s in (-1, 1):
                hotels.lantern(m, s * (w / 2 + 0.12), 0.12 - d / 2, z + h - 0.13, PULSE)
        z += h + 0.27
        w, d = w * 0.8, d * 0.8
    door(m, 0.12 - 0.58, color=RED)
    for s in (-1, 1):
        for y in (-0.7, 0.72)[: 1 + (level > 1)]:
            m.prism(s * 0.96, y, 0.26, 0.05, 0.04, 0.16, 5, WOOD)
            m.prism(s * 0.96, y, 0.4, 0.17, 0.0, 0.4, 6, LEAF)
    return 0, 0.12, z + 0.02, 0.8


# ---------- vật biểu tượng của từng ô, cao chừng 1 đơn vị ----------

def chip(m):
    m.box(0, 0, 0, 0.24, 0.24, 0.12, INK)
    m.box(0, 0, 0.12, 0.8, 0.14, 0.8, "#2C8F63", bottom=True)
    for side in (-1, 1):
        m.box(0, side * 0.08, 0.32, 0.4, 0.06, 0.4, INK, bottom=True)
        m.box(0, side * 0.1, 0.44, 0.16, 0.06, 0.16, PALE, SIGNAL, bottom=True)
    for i in range(4):
        t = -0.27 + i * 0.18
        for s in (-1, 1):
            m.box(s * 0.44, 0, 0.47 + t, 0.12, 0.08, 0.07, WARM, bottom=True)
        m.box(t, 0, 0.92, 0.07, 0.08, 0.1, WARM)


def antennas(m):
    for x, h in ((-0.38, 0.75), (0, 1.15), (0.38, 0.9)):
        m.prism(x, 0, 0, 0.1, 0.08, 0.08, 6, INK)
        m.prism(x, 0, 0.08, 0.04, 0.03, h, 5, CREAM)
        for i in range(3):
            m.box(x, 0, 0.08 + h * (0.45 + i * 0.18), 0.34 - i * 0.08, 0.05, 0.05, ORANGE, bottom=True)
        m.prism(x, 0, h + 0.06, 0.09, 0.09, 0.13, 6, PALE, PULSE, bottom=True)


def night_lamp(m):
    m.box(0, 0, 0, 0.1, 0.1, 0.14, INK)
    m.prism(0, 0, 0.12, 0.2, 0.2, 0.08, 8, WARM, bottom=True)
    m.prism(0, 0, 0.2, 0.24, 0.46, 0.22, 8, RED)
    m.prism(0, 0, 0.42, 0.46, 0.46, 0.16, 8, PALE, PULSE)
    m.prism(0, 0, 0.58, 0.46, 0.24, 0.22, 8, RED)
    m.prism(0, 0, 0.8, 0.2, 0.2, 0.08, 8, WARM)
    m.prism(0, 0, 0.88, 0.03, 0.03, 0.18, 4, INK)


def big_mask(m):
    m.box(0, 0, 0, 0.14, 0.12, 0.3, INK)
    m.prism(0, 0.07, 0.58, 0.46, 0.46, 0.14, 8, CREAM, PALETTE, FLAT, sx=1.2, bottom=True)
    for side in (-1, 1):
        for k in (-1, 1):
            m.box(k * 0.22, side * 0.08, 0.6, 0.26, 0.05, 0.11, PALE, PULSE, rot=(0, k * -0.35, 0), bottom=True)
        m.box(0, side * 0.08, 0.36, 0.3, 0.05, 0.07, RED, bottom=True)
    for k in (-1, 1):
        m.prism(k * 0.4, 0, 0.86, 0.13, 0.0, 0.3, 4, "#FF3D8F", rot=(0, k * 0.4, 0))


def ink_bottle(m):
    m.prism(0, 0, 0, 0.42, 0.46, 0.42, 8, "#6B3FD4")
    m.prism(0, 0, 0.42, 0.46, 0.18, 0.2, 8, "#8C5CF0")
    m.prism(0, 0, 0.62, 0.18, 0.18, 0.12, 8, INK)
    for side in (-1, 1):
        m.box(0, side * 0.42, 0.1, 0.4, 0.06, 0.24, CREAM)
    m.box(0.1, 0, 0.66, 0.05, 0.05, 0.3, PALE, PALETTE, (0, 0.35, 0))
    m.add([(0.18, 0, 0.9), (0.42, 0, 1.0), (0.66, 0, 1.45), (0.3, 0, 1.3)], [(0, 1, 2, 3), (3, 2, 1, 0)], CREAM)


def envelope(m):
    m.box(0, 0, 0, 0.16, 0.14, 0.14, INK)
    m.box(0, 0, 0.14, 1.1, 0.16, 0.72, CREAM, bottom=True)
    for side in (-1, 1):
        y = side * 0.095
        tri = [(-0.55, y, 0.86), (0.55, y, 0.86), (0, y, 0.42)]
        m.add(tri, [(0, 2, 1) if side < 0 else (0, 1, 2)], "#FF8DB8")
        m.prism(0, y + 0.03, 0.48, 0.13, 0.13, 0.06, 8, PALE, PULSE, FLAT, bottom=True)


def cable_reel(m):
    for s in (-1, 1):
        m.box(s * 0.3, 0, 0, 0.12, 0.5, 0.14, INK)
    hotels.reel(m, 0, 0, 0.56, 0.48, 0.66, ORANGE)
    m.prism(-0.42, 0, 0.56, 0.14, 0.14, 0.84, 8, PALE, SIGNAL, (0, math.pi / 2, 0), bottom=True)


def light_bridge(m):
    n = 8
    for i in range(n):
        t0, t1 = math.pi * i / n, math.pi * (i + 1) / n
        x0, z0, x1, z1 = 0.62 * math.cos(t0), 0.8 * math.sin(t0), 0.62 * math.cos(t1), 0.8 * math.sin(t1)
        m.box((x0 + x1) / 2, 0, (z0 + z1) / 2, math.hypot(x1 - x0, z1 - z0) + 0.06, 0.16, 0.13, PALE, SIGNAL if i % 2 else PULSE,
              rot=(0, -math.atan2(z1 - z0, x1 - x0) + math.pi, 0), bottom=True)
    m.box(0, 0, 0.2, 1.3, 0.3, 0.09, CREAM, bottom=True)
    for i in range(3):
        m.box(-0.35 + i * 0.35, 0, 0.28, 0.04, 0.04, (0.35, 0.5, 0.35)[i], CREAM)


def gear(m):
    m.box(0, 0, 0, 0.5, 0.3, 0.12, INK)
    m.prism(0, 0.09, 0.58, 0.38, 0.38, 0.18, 10, ORANGE, PALETTE, FLAT, bottom=True)
    for i in range(8):
        t = math.pi * i / 4
        m.box(0.42 * math.cos(t), 0, 0.58 + 0.42 * math.sin(t) - 0.08, 0.16, 0.18, 0.16, ORANGE, rot=(0, -t, 0), bottom=True)
    m.prism(0, 0.13, 0.58, 0.15, 0.15, 0.26, 8, PALE, SIGNAL, FLAT, bottom=True)


def wave_dish(m):
    m.prism(0, 0, 0, 0.18, 0.1, 0.3, 6, INK)
    m.dish(0, 0, 0.34, 0.62, "#8C7CFF", 0.6)


def relay(m):
    r0, r1, top = 0.3, 0.09, 1.15
    lean = math.atan2(r0 - r1, top)
    for sx in (-1, 1):
        for sy in (-1, 1):
            m.box(sx * r0, sy * r0, 0, 0.07, 0.07, top, RED if sx * sy > 0 else CREAM, rot=(sy * lean, -sx * lean, 0))
    for i in range(3):
        r = r0 + (r1 - r0) * (i + 0.8) / 3.4
        m.box(0, 0, top * (i + 0.8) / 3.4, 2 * r + 0.08, 2 * r + 0.08, 0.06, CREAM if i % 2 else RED, bottom=True)
    m.prism(0, 0, top, 0.14, 0.14, 0.18, 8, PALE, PULSE, bottom=True)


def glass_roof(m):
    m.box(0, 0, 0, 1.0, 0.8, 0.08, "#8C7CFF")
    m.prism(0, 0, 0.08, 0.66, 0.0, 0.8, 4, "#7FE3F2", sy=0.8)
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * 0.467, sy * 0.373
            m.add([(x * 1.04, y * 1.04, 0.08), (x * 0.86, y * 1.04, 0.08), (0, 0, 0.92), (x * 1.04, y * 0.86, 0.08)],
                  [(0, 1, 2), (2, 1, 0), (0, 2, 3), (3, 2, 0)], CREAM)
    m.prism(0, 0, 0.84, 0.09, 0.09, 0.14, 6, PALE, SIGNAL, bottom=True)


def cloud_garden(m):
    for x, y, r in ((-0.36, 0, 0.3), (0.34, 0.04, 0.32), (0, -0.14, 0.36), (0.02, 0.2, 0.32)):
        m.prism(x, y, 0.02, r * 0.75, r, r * 0.45, 8, CREAM, bottom=True)
        m.prism(x, y, 0.02 + r * 0.45, r, r * 0.55, r * 0.45, 8, CREAM)
    for x, y, h in ((-0.3, 0.02, 0.5), (0.3, 0.06, 0.6), (0, -0.04, 0.8)):
        m.prism(x, y, 0.26, 0.05, 0.04, 0.2, 5, WOOD)
        m.prism(x, y, 0.42, 0.24, 0.0, h, 7, LEAF, bottom=True)
    m.prism(0, -0.04, 1.2, 0.07, 0.07, 0.1, 6, PALE, PULSE, bottom=True)


def telescope(m):
    for k in range(3):
        t = 2 * math.pi * k / 3 + math.pi / 6
        m.box(0.24 * math.cos(t), 0.24 * math.sin(t), 0, 0.07, 0.07, 0.5, WOOD, rot=(math.sin(t) * 0.45, -math.cos(t) * 0.45, 0))
    tilt = (0, math.pi / 2 - 0.55, -0.5)
    m.prism(-0.4, 0.2, 0.36, 0.13, 0.17, 0.62, 8, WARM, PALETTE, tilt, bottom=True)
    m.prism(0.04, -0.04, 0.68, 0.2, 0.22, 0.4, 8, RED, PALETTE, tilt, bottom=True)
    m.prism(0.33, -0.2, 0.89, 0.19, 0.19, 0.03, 8, PALE, SIGNAL, tilt)


def sunrise(m):
    m.box(0, 0, 0, 1.2, 0.3, 0.1, "#19C6D8")
    n = 8
    for y in (-0.08, 0.08):
        ring = [(0.36 * math.cos(math.pi * i / n), y, 0.1 + 0.36 * math.sin(math.pi * i / n)) for i in range(n + 1)]
        face = tuple(range(n + 1))
        m.add(ring, [face if y > 0 else tuple(reversed(face))][::1], ORANGE)
        m.add(ring, [face, tuple(reversed(face))], ORANGE)
    for i in range(n):
        t = math.pi * (i + 0.5) / n
        m.box(0.36 * math.cos(t), 0, 0.1 + 0.36 * math.sin(t) - 0.02, 0.16, 0.16, 0.04, ORANGE, rot=(0, math.pi / 2 - t, 0))
    for i in range(5):
        t = math.pi * (i + 0.5) / 5
        m.box(0.62 * math.cos(t), 0, 0.1 + 0.62 * math.sin(t) - 0.04, 0.26, 0.1, 0.08, PALE, PULSE if i % 2 else SIGNAL, rot=(0, -t, 0), bottom=True)


LOTS = {
    1: ("cho-tin-hieu", chip), 2: ("cho-tin-hieu", antennas), 4: ("cho-tin-hieu", night_lamp),
    5: ("pho-bi-danh", big_mask), 7: ("pho-bi-danh", ink_bottle), 8: ("pho-bi-danh", envelope),
    10: ("ben-cap", cable_reel), 11: ("ben-cap", light_bridge), 13: ("ben-cap", gear),
    14: ("khu-chuyen-tiep", wave_dish), 16: ("khu-chuyen-tiep", relay), 17: ("khu-chuyen-tiep", glass_roof),
    19: ("thuong-tang", cloud_garden), 21: ("thuong-tang", telescope), 23: ("thuong-tang", sunrise),
}
BODY = {"cho-tin-hieu": cho, "pho-bi-danh": pho, "ben-cap": cap, "khu-chuyen-tiep": tiep, "thuong-tang": thuong}


def lot(district, topper, level):
    a, wall, deep = LOOK[district]

    def make(m):
        if level < 5:
            ground(m, a, level)
            x, y, z, scale = BODY[district](m, a, wall, deep, level)
        else:
            # khách sạn của khu, sơn lại theo tông sáng; vật biểu tượng đứng trên bệ trước cửa
            hotels.STEEL, hotels.IRON = wall, deep
            hotels.MODELS[district][1](m, a)
            x, y, z, scale = 0.78, -0.68, 0.3, 0.62
            m.prism(x, y, 0.2, 0.28, 0.24, 0.12, 8, INK)
        with m.placed(x, y, z, scale):
            topper(m)

    return make


if __name__ == "__main__":
    export_models(
        {f"{tile}-{level}": lot(district, topper, level) for tile, (district, topper) in LOTS.items() for level in range(1, 6)},
        OUT,
        os.path.join(HERE, "nha.blend"),
        [((i // 5 - 7) * 2.9, 0, (4 - i % 5) * 5.2) for i in range(75)],
    )
