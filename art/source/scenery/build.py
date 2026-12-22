"""Dựng mô hình ô đặc biệt và bến cảng của Bến Đèn (CN-18).

Chạy (không đụng Blender đang mở):
  blender -b --factory-startup -P art/source/scenery/build.py [-- --render <thư mục ảnh>]

Kết quả: art/export/scenery/<tên>.glb và art/source/scenery/scenery.blend.
Sáu mẫu ô dùng đế chung 2,40 x 2,04; bến cảng có đế riêng, một đơn vị bằng một ô trên bàn.
Biểu tượng của mỗi ô đọc được từ cả hai phía (BR-CN18-01).
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.dont_write_bytecode = True
from modelkit import *  # noqa: E402,F403

OUT = os.path.normpath(os.path.join(HERE, "..", "..", "export", "scenery"))
YELLOW, PINK, CYAN, VIOLET, RED = "#FFCA34", "#FF177F", "#19C6D8", "#8C7CFF", "#D8432F"
WATER, WAVE = "#123A66", "#2A6C9F"


def plate(m, points, x, y, z, thick, color=PALE, mat=PALETTE):
    """Hình phẳng trong mặt XZ, dày `thick` theo Y, thấy được từ cả hai phía. `points` ngược chiều kim đồng hồ nhìn từ trước."""
    n, t = len(points), thick / 2
    v = [(a, -t, b) for a, b in points] + [(a, t, b) for a, b in points]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
    m.add(v, f, color, mat, (x, y, z))


def arrow(m, x, y, z, size, thick, color=PALE, mat=PALETTE):
    """Mũi tên chỉ sang +X (size âm thì sang -X), tâm ở (x, z)."""
    p = [(-0.5, -0.17), (0.05, -0.17), (0.05, -0.42), (0.55, 0.0), (0.05, 0.42), (0.05, 0.17), (-0.5, 0.17)]
    p = [(a * size, b * abs(size)) for a, b in p]
    plate(m, p if size > 0 else p[::-1], x, y, z, thick, color, mat)


def boat(m, trim, cabin=PALE):
    """Tàu dài 2 theo X, mũi về +X, đáy ở z = 0."""
    ring = [(-1.0, -0.3), (0.55, -0.3), (1.0, 0.0), (0.55, 0.3), (-1.0, 0.3)]
    v = [(a * 0.9, b * 0.8, 0) for a, b in ring] + [(a, b, 0.3) for a, b in ring]
    m.add(v, [(i, (i + 1) % 5, 5 + (i + 1) % 5, 5 + i) for i in range(5)] + [(5, 6, 7, 8, 9)], trim)
    m.box(-0.2, 0, 0.3, 1.25, 0.44, 0.26, cabin)
    for y in (-0.23, 0.23):
        for k in range(4):
            m.box(-0.62 + k * 0.28, y, 0.38, 0.17, 0.03, 0.11, WARM)
    m.box(0.12, 0, 0.56, 0.5, 0.36, 0.2, STEEL)
    m.box(0.36, 0, 0.62, 0.05, 0.3, 0.1, PALE, SIGNAL)
    m.prism(-0.45, 0, 0.56, 0.12, 0.1, 0.4, 8, trim)
    m.prism(-0.45, 0, 0.86, 0.125, 0.12, 0.08, 8, INK)


# ---------- Mẫu ô ----------

def pha(m):
    m.base(CYAN)
    m.box(0, 0.36, 0.26, 2.0, 1.0, 0.05, WATER)
    for x, y in ((-0.75, 0.0), (0.2, -0.05), (0.75, 0.78), (-0.5, 0.8)):
        m.box(x, y, 0.31, 0.34, 0.05, 0.02, WAVE)
    with m.placed(0.05, 0.4, 0.28, 1.12):
        boat(m, ORANGE)
    # cầu tàu, ống nổi và cầu dẫn gập
    m.box(-0.1, -0.56, 0.3, 1.9, 0.46, 0.12, STEEL, bottom=True)
    for y in (-0.78, -0.34):
        m.prism(-1.05, y, 0.36, 0.09, 0.09, 1.9, 6, YELLOW, PALETTE, (0, math.pi / 2, 0), bottom=True)
    m.box(-0.62, -0.18, 0.4, 0.36, 0.56, 0.06, YELLOW, rot=(0.3, 0, 0), bottom=True)
    # biển hai mũi tên
    for x in (0.05, 0.75):
        m.box(x, -0.58, 0.42, 0.08, 0.08, 1.3, PALE)
    m.box(0.4, -0.58, 1.5, 1.2, 0.12, 0.62, INK, bottom=True)
    arrow(m, 0.66, -0.58, 1.81, 0.46, 0.2, PALE, SIGNAL)
    arrow(m, 0.14, -0.58, 1.81, -0.46, 0.2, YELLOW)
    for x in (0.05, 0.75):
        m.prism(x, -0.58, 2.12, 0.07, 0.07, 0.1, 6, PALE, PULSE)


def phong_bi(m):
    m.base(PINK, PULSE)
    m.box(0, 0.1, 0.26, 1.3, 0.8, 0.42, STEEL)
    m.box(0, 0.1, 0.68, 1.42, 0.92, 0.08, PINK, bottom=True)
    m.box(0, -0.31, 0.44, 0.7, 0.04, 0.09, PALE, PULSE)
    m.box(0, 0.51, 0.44, 0.7, 0.04, 0.09, PALE, PULSE)
    # phong bì đứng: hai mặt giống nhau
    w, h, z = 1.9, 1.24, 0.8
    m.box(0, 0.1, z, w, 0.2, h, "#F2F5FF", bottom=True)
    for side in (-1, 1):
        y = 0.1 + side * 0.13
        flap = [(-w / 2, h), (0, h * 0.4), (w / 2, h), (w / 2, h - 0.13), (0, h * 0.4 - 0.15), (-w / 2, h - 0.13)]
        plate(m, flap[::-1], 0, y, z, 0.06, PINK)
        m.prism(0, 0.1 + side * 0.2, z + h * 0.4, 0.21, 0.21, 0.08, 8, PALE, PULSE, (math.pi / 2, 0, 0), bottom=True)
        m.prism(0, 0.1 + side * 0.2, z + h * 0.4, 0.21, 0.21, 0.08, 8, PALE, PULSE, (-math.pi / 2, 0, 0), bottom=True)
    for x in (-0.95, 0.95):
        m.box(x, -0.55, 0.26, 0.09, 0.09, 0.4, PALE)
        m.prism(x, -0.55, 0.66, 0.09, 0.09, 0.12, 6, PALE, PULSE)
        m.box(x * 0.62, 0.1, 0.4, 0.06, 0.5, 0.16, PALE, SIGNAL)


def coins(m, x, y, z, count, r=0.27):
    for i in range(count):
        m.prism(x + (0.03 if i % 2 else 0), y, z + i * 0.1, r, r, 0.08, 10, YELLOW if i % 2 else ORANGE, bottom=True)


def nhan_luong(m):
    m.base(YELLOW)
    m.box(0, 0.15, 0.26, 1.5, 0.7, 0.24, STEEL)
    back = (math.pi / 2, 0, 0)
    z = 1.3
    # đồng CR đứng: vành vàng, lòng tối, dấu CR là chữ C có hai vạch
    m.prism(0, 0.3, z, 0.86, 0.86, 0.3, 16, YELLOW, PALETTE, back, bottom=True)
    for side in (-1, 1):
        y = 0.15 + side * 0.16
        turned = (math.pi / 2, 0, 0) if side < 0 else (-math.pi / 2, 0, 0)
        m.prism(0, y, z, 0.68, 0.68, 0.03, 16, INK, PALETTE, turned)
        # chữ C, lật theo mặt để phía nào cũng đọc xuôi
        turns = [math.radians(48 + k * 33) for k in range(9)]
        mark = [(-side * r * math.cos(a), r * math.sin(a)) for r, arc in ((0.47, turns), (0.27, turns[::-1])) for a in arc]
        plate(m, mark if side < 0 else mark[::-1], 0, y + side * 0.03, z, 0.06, PALE, SIGNAL)
        for k in (-1, 1):
            m.box(0, y + side * 0.03, z + k * 0.53 - 0.07, 0.11, 0.06, 0.14, YELLOW, bottom=True)
    coins(m, -0.78, -0.45, 0.26, 5)
    coins(m, -0.22, -0.62, 0.26, 2)
    coins(m, 0.75, -0.48, 0.26, 7)
    coins(m, 0.85, 0.62, 0.26, 4)
    coins(m, -0.85, 0.6, 0.26, 6)
    for x in (-0.6, 0.6):
        m.prism(x, 0.12, 0.5, 0.08, 0.08, 0.12, 6, PALE, PULSE)


def mat_tin_hieu(m):
    m.base(RED, PULSE)
    m.box(0, 0.1, 0.26, 1.95, 0.7, 0.16, IRON)
    # vạch sóng: chỉ vạch đầu còn sáng
    for i in range(4):
        h = 0.4 + i * 0.36
        m.box(-0.72 + i * 0.48, 0.1, 0.42, 0.32, 0.34, h, STEEL if i else PALE, PALETTE if i else SIGNAL)
        m.box(-0.72 + i * 0.48, 0.1, 0.42 + h, 0.36, 0.38, 0.05, PALE, bottom=True)
    # dấu gạch chéo xuyên qua, thấy từ hai phía
    for side in (-1, 1):
        y = 0.1 + side * 0.26
        m.box(0, y, 1.13, 2.15, 0.1, 0.2, PALE, PULSE, rot=(0, 0.72, 0), bottom=True)
    for s in (-1, 1):
        m.box(s * 0.82, 0.1, 1.13 - s * 0.72 + 0.02, 0.16, 0.6, 0.16, RED, bottom=True)
    # rào chắn trước
    for x in (-0.9, -0.3, 0.3, 0.9):
        m.box(x, -0.72, 0.26, 0.08, 0.08, 0.32, PALE)
    for i in range(6):
        m.box(-0.83 + i * 0.332, -0.72, 0.42, 0.32, 0.05, 0.12, RED if i % 2 else PALE, bottom=True)


def phi_ha_tang(m):
    m.base(ORANGE)
    # trạm thu
    m.box(-0.62, 0.2, 0.26, 0.82, 0.95, 0.9, STEEL)
    m.box(-0.62, -0.29, 0.62, 0.56, 0.04, 0.34, PALE, SIGNAL)
    m.box(-0.62, 0.69, 0.62, 0.56, 0.04, 0.34, WARM)
    m.box(-0.62, 0.2, 1.16, 1.02, 1.15, 0.12, ORANGE, bottom=True)
    # biển tia điện
    bolt = [(0.1, 0.42), (-0.24, -0.06), (-0.03, -0.06), (-0.12, -0.42), (0.24, 0.08), (0.03, 0.08)]
    m.box(-0.62, 0.2, 1.28, 0.1, 0.1, 0.12, PALE)
    m.prism(-0.62, 0.27, 1.82, 0.5, 0.5, 0.14, 6, INK, PALETTE, (math.pi / 2, 0, 0), turn=0, bottom=True)
    plate(m, bolt, -0.62, 0.2, 1.82, 0.26, YELLOW)
    # thanh chắn sọc đang nâng
    m.box(0.02, -0.5, 0.26, 0.26, 0.3, 0.52, IRON)
    m.prism(0.02, -0.5, 0.78, 0.09, 0.09, 0.1, 6, PALE, PULSE)
    lift = 0.5
    for i in range(6):
        r = 0.08 + i * 0.21
        m.box(0.02 + (r + 0.1) * math.cos(lift), -0.68, 0.62 + (r + 0.1) * math.sin(lift), 0.21, 0.08, 0.13, RED if i % 2 else PALE, rot=(0, -lift, 0), bottom=True)
    # tủ máy phía sau
    for k, x in enumerate((0.3, 0.8)):
        m.box(x, 0.5, 0.26, 0.42, 0.5, 0.78, IRON)
        for r in range(3):
            for y in (0.24, 0.76):
                m.box(x, y, 0.38 + r * 0.21, 0.28, 0.04, 0.08, PALE if (r + k) % 2 else GREEN, SIGNAL if (r + k) % 2 else PALETTE)


def dieu_chuyen(m):
    m.base(VIOLET, PULSE)
    m.slab(0, 0.05, 0.26, 1.7, 1.2, 0.12, 0.2, STEEL)
    # cổng vòng
    n, r, z = 12, 0.78, 1.22
    for i in range(n):
        a = 2 * math.pi * (i + 0.5) / n
        lit = i % 3 == 0
        # khối dài theo phương tiếp tuyến
        half = 0.09
        x, h = r * math.cos(a), r * math.sin(a)
        m.box(x + half * math.cos(a) * -1, 0.05, z + h - half * math.sin(a), 0.43, 0.3, 0.18, PALE if lit else VIOLET, PULSE if lit else PALETTE, rot=(0, math.pi / 2 - a, 0), bottom=True)
    # mũi tên đi ngang qua cổng
    arrow(m, 0.0, 0.05, z, 1.05, 0.42, "#F2F5FF")
    for i, x in enumerate((-0.95, 0.95)):
        m.box(x, 0.05, 0.26, 0.16, 0.4, 0.5, IRON)
        m.box(x, 0.05, 0.76, 0.2, 0.44, 0.06, PALE, SIGNAL, bottom=True)
    for i in range(3):
        plate(m, [(-0.16, -0.14), (0.04, -0.14), (0.18, 0.0), (0.04, 0.14), (-0.16, 0.14), (-0.02, 0.0)], -0.4 + i * 0.4, -0.72, 0.42, 0.12, PALE, PULSE)


# ---------- Bến cảng ----------

def ben_cang(m):
    s = 4.92
    e = s / 2
    m.box(0, 0, 0, s, s, 0.05, WATER)
    # kè quanh bến, đèn dọc mép nước
    for k in range(4):
        with m.placed(0, 0, 0, 1.0, k * math.pi / 2):
            m.box(0, -e + 0.09, 0.05, s, 0.18, 0.06, IRON)
            m.box(0, -e + 0.185, 0.05, s - 0.36, 0.02, 0.045, YELLOW)
            for i in range(7):
                m.prism(-1.95 + i * 0.65, -e + 0.1, 0.11, 0.025, 0.02, 0.06, 5, PALE, SIGNAL if i % 2 else PULSE)
    # sóng: vạch ngắn, chừa vùng nước giữa bến
    for i in range(34):
        a = i * 2.399963
        r = 0.95 + 1.15 * math.sqrt((i + 0.5) / 34)
        m.box(r * math.cos(a), r * math.sin(a), 0.05, 0.16 + 0.05 * (i % 3), 0.018, 0.006, WAVE)
    # vòng nước giữa bến
    n = 24
    for i in range(0, n, 2):
        a = 2 * math.pi * i / n
        m.box(0.85 * math.cos(a), 0.85 * math.sin(a), 0.05, 0.12, 0.022, 0.008, PALE, SIGNAL, rot=(0, 0, a + math.pi / 2))
    # hải đăng ở một góc
    with m.placed(-1.62, 1.62, 0.05):
        m.prism(0, 0, 0, 0.42, 0.34, 0.1, 8, STEEL)
        for i, c in enumerate((PALE, RED, PALE, RED)):
            r0, r1 = 0.17 - i * 0.017, 0.17 - (i + 1) * 0.017
            m.prism(0, 0, 0.1 + i * 0.15, r0, r1, 0.15, 10, c)
        m.prism(0, 0, 0.7, 0.15, 0.15, 0.03, 10, INK, bottom=True)
        m.prism(0, 0, 0.73, 0.075, 0.075, 0.12, 8, PALE, SIGNAL)
        m.prism(0, 0, 0.85, 0.13, 0.0, 0.1, 10, RED, bottom=True)
        m.box(0.24, -0.12, 0.1, 0.16, 0.16, 0.1, WARM)
    # bãi container và cần trục ở góc đối diện
    with m.placed(1.72, -1.72, 0.05):
        m.slab(0, 0, 0, 1.15, 1.15, 0.07, 0.1, STEEL)
        for x, y, z, c in ((-0.3, 0.3, 0, CYAN), (0.12, 0.3, 0, ORANGE), (-0.1, 0.3, 1, YELLOW), (0.3, 0.02, 0, PINK), (0.3, -0.18, 0, VIOLET), (0.3, -0.1, 1, CYAN)):
            m.box(x, y, 0.07 + z * 0.13, 0.38, 0.16, 0.125, c, bottom=z > 0)
        for x in (-0.42, -0.14):
            for y in (-0.42, -0.1):
                m.box(x, y, 0.07, 0.035, 0.035, 0.5, YELLOW)
        m.box(-0.28, -0.26, 0.57, 0.36, 0.4, 0.05, YELLOW, bottom=True)
        m.box(-0.62, -0.26, 0.62, 1.0, 0.06, 0.05, YELLOW, bottom=True)
        m.box(-0.28, -0.26, 0.62, 0.06, 0.06, 0.18, YELLOW)
        m.box(-0.95, -0.26, 0.4, 0.015, 0.015, 0.22, PALE)
        m.box(-0.95, -0.26, 0.34, 0.1, 0.06, 0.06, PALE, PULSE, bottom=True)
    # hai cầu tàu và tàu neo
    with m.placed(-1.75, -1.35, 0.05):
        m.box(0, 0, 0, 1.0, 0.16, 0.06, STEEL)
        for k in range(4):
            m.box(-0.38 + k * 0.25, 0, 0.06, 0.03, 0.16, 0.012, PALE)
    with m.placed(-1.5, -1.68, 0.05, 0.36):
        boat(m, RED)
    with m.placed(1.35, 1.75, 0.05):
        m.box(0, 0, 0, 0.16, 1.0, 0.06, STEEL)
        for k in range(4):
            m.box(0, -0.38 + k * 0.25, 0.06, 0.16, 0.03, 0.012, PALE)
    with m.placed(1.7, 1.55, 0.05, 0.34, math.pi / 2):
        boat(m, CYAN)
    # phao
    for x, y, light in ((-1.2, 0.35, PULSE), (1.25, -0.45, PULSE), (0.35, 1.3, SIGNAL), (-0.4, -1.35, SIGNAL)):
        m.prism(x, y, 0.05, 0.07, 0.035, 0.1, 6, ORANGE)
        m.prism(x, y, 0.15, 0.025, 0.025, 0.05, 5, PALE, light)


export_models(
    {
        "pha": pha,
        "phong-bi": phong_bi,
        "nhan-luong": nhan_luong,
        "mat-tin-hieu": mat_tin_hieu,
        "phi-ha-tang": phi_ha_tang,
        "dieu-chuyen": dieu_chuyen,
        "ben-cang": ben_cang,
    },
    OUT,
    os.path.join(HERE, "scenery.blend"),
    [(-5.6 + i % 3 * 2.8, i // 3 * 3.4, 0) for i in range(6)] + [(4.4, 1.7, 0)],
)
