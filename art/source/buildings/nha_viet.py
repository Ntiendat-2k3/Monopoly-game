"""Dựng nhà cho bàn 40 ô (CN-16, DY-17, DY-19): 8 kiểu nhà con theo khu, 22 khách sạn theo ô.

Chạy (không đụng Blender đang mở):
  blender -b --factory-startup -P art/source/buildings/nha_viet.py [-- --render <thư mục ảnh>]

Kết quả: art/export/nha-viet/con-<khu>.glb, <số ô>-5.glb và art/source/buildings/nha-viet.blend.
Năm kiểu nhà con và năm thân khách sạn lấy lại từ nha_con.py, nha.py; ở đây thêm ba kiểu mái và vật biểu tượng của từng ô.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.dirname(HERE)]
sys.dont_write_bytecode = True
import build as hotels  # noqa: E402
import nha  # noqa: E402
import nha_con  # noqa: E402
from modelkit import *  # noqa: E402,F403

OUT = os.path.normpath(os.path.join(HERE, "..", "..", "export", "nha-viet"))
CREAM, RED, WOOD, LEAF, GOLD = nha.CREAM, nha.RED, nha.WOOD, nha.LEAF, "#FFB829"
FLAT = nha.FLAT
SIDE = (0, math.pi / 2, 0)

# ---------- nhà con: năm kiểu cũ, ba kiểu mới ----------

SAME = {
    "xom-cuoi-thang": "cho-tin-hieu",
    "pho-an-vat": "pho-bi-danh",
    "khu-cong-so": "ben-cap",
    "khu-song-ao": "khu-chuyen-tiep",
    "mien-tinh-truong": "thuong-tang",
}
WIDE, DEEP = nha_con.WIDE, nha_con.DEEP


def small(m, tall):
    """Thân nhà con, như trong nha_con.py."""
    front = -DEEP / 2
    m.box(0, 0, 0, WIDE, DEEP, tall, nha_con.WALL, bottom=True)
    m.box(0.42, front, 0, 0.5, 0.1, 0.95, nha_con.WOOD)
    m.box(0.42, front - 0.03, 1.0, 0.34, 0.1, 0.1, PALE, PULSE)
    m.box(-0.38, front, tall * 0.42, 0.62, 0.1, 0.62, nha_con.LAMP)
    for s in (-1, 1):
        m.box(s * WIDE / 2, 0, tall * 0.42, 0.1, 0.8, 0.6, nha_con.LAMP)
    m.box(-0.3, DEEP / 2, tall * 0.42, 0.6, 0.1, 0.6, PALE, SIGNAL)


def shed(m):
    """Làng Thị Phi: mái lệch một bên, có ống khói."""
    small(m, 1.4)
    a, b = WIDE / 2 + 0.12, DEEP / 2 + 0.12
    v = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a, -b, 1.15), (-a, b, 1.15), (a, -b, 0.15), (a, b, 0.15)]
    m.add(v, [(0, 1, 6, 4), (1, 2, 7, 6), (2, 3, 5, 7), (3, 0, 4, 5), (4, 6, 7, 5), (3, 2, 1, 0)], "#D8432F", PALETTE, (0, 0, 1.4))
    m.box(0.45, 0.5, 1.6, 0.36, 0.36, 0.85, nha_con.WOOD)


def mansard(m):
    """Khu Đại Gia: mái hai tầng dốc, viền vàng."""
    small(m, 1.9)
    r = math.sqrt(2) * (WIDE / 2 + 0.12)
    sy = (DEEP + 0.24) / (WIDE + 0.24)
    m.prism(0, 0, 1.9, r, r * 0.68, 0.85, 4, "#2F3F78", sy=sy, bottom=True)
    m.box(0, 0, 2.75, 1.5, 1.66, 0.14, GOLD, bottom=True)
    m.prism(0, 0, 2.89, r * 0.6, r * 0.3, 0.3, 4, "#2F3F78", sy=sy)


def turret(m):
    """Dinh Xã Hội: mái chóp cao có hai tháp trước."""
    small(m, 1.6)
    r = math.sqrt(2) * (WIDE / 2 + 0.1)
    m.prism(0, 0.1, 1.6, r, 0, 1.3, 4, GOLD, sy=DEEP / WIDE * 0.98, bottom=True)
    for s in (-1, 1):
        m.prism(s * 0.68, -0.8, 0, 0.3, 0.3, 2.1, 6, CREAM)
        m.prism(s * 0.68, -0.8, 2.1, 0.33, 0, 0.75, 6, "#E8412F", bottom=True)


# ---------- vật biểu tượng của từng ô, cao chừng 1 đơn vị ----------

def bowl(m):
    """Tô mì gói, đũa cắm sẵn."""
    m.prism(0, 0, 0, 0.26, 0.3, 0.1, 10, CREAM)
    m.prism(0, 0, 0.1, 0.3, 0.6, 0.42, 10, RED)
    m.prism(0, 0, 0.52, 0.56, 0.5, 0.08, 10, GOLD)
    for x in (-0.22, 0.0, 0.22):
        m.prism(x, -0.05, 0.6, 0.15, 0.08, 0.1, 6, "#FFE08A")
    for x in (0.18, 0.32):
        m.box(x, 0.12, 0.5, 0.06, 0.06, 0.85, WOOD, rot=(-0.35, 0.3, 0))


def wallet(m):
    """Ví há miệng, bên trong không có gì."""
    for s in (-1, 1):
        m.box(0, s * 0.16, 0.02, 1.1, 0.1, 0.78, "#8A4B2A", rot=(s * -0.28, 0, 0), bottom=True)
    m.box(0, 0, 0, 1.1, 0.3, 0.1, "#6B361C")
    m.box(0.3, -0.28, 0.42, 0.34, 0.08, 0.2, GOLD)
    m.prism(0, 0, 1.02, 0.08, 0.08, 0.12, 6, PALE, PULSE, bottom=True)


def tea(m):
    """Cốc trà đá đầy đá."""
    m.prism(0, 0, 0, 0.32, 0.44, 0.86, 10, "#C98A3C")
    m.prism(0, 0, 0.86, 0.47, 0.47, 0.08, 10, "#D8F1F7", bottom=True)
    for x, y, t in ((-0.16, -0.06, 0.3), (0.14, 0.1, 0.7), (0.1, -0.2, 1.1)):
        m.box(x, y, 0.88, 0.22, 0.22, 0.2, "#EFFBFF", rot=(0.2, 0.15, t))
    m.box(0.22, 0.1, 0.8, 0.07, 0.07, 0.7, RED, rot=(0, 0.3, 0))


def price_tag(m):
    """Thẻ giá có dấu trừ."""
    m.box(0, 0, 0, 0.14, 0.12, 0.2, INK)
    ring = [(-0.5, 0.15), (0.5, 0.15), (0.5, 0.75), (0, 1.15), (-0.5, 0.75)]
    v = [(x, y, z) for y in (-0.08, 0.08) for x, z in ring]
    f = [tuple(range(5)), tuple(reversed(range(5, 10)))] + [(i, i + 5, (i + 1) % 5 + 5, (i + 1) % 5) for i in range(5)]
    m.add(v, f, GOLD)
    for s in (-1, 1):
        m.prism(0, s * 0.09 + 0.03, 0.9, 0.09, 0.09, 0.06, 8, INK, PALETTE, FLAT, bottom=True)
        m.box(0, s * 0.1, 0.4, 0.56, 0.06, 0.16, RED, bottom=True)


def megaphone(m):
    """Loa quát."""
    m.box(0.1, 0, 0, 0.14, 0.14, 0.45, INK)
    m.prism(-0.25, 0, 0.62, 0.16, 0.5, 0.75, 10, RED, PALETTE, SIDE, bottom=True)
    m.prism(0.46, 0, 0.62, 0.52, 0.52, 0.08, 10, CREAM, PALETTE, SIDE, bottom=True)
    m.prism(-0.5, 0, 0.62, 0.2, 0.2, 0.28, 8, CREAM, PALETTE, SIDE, bottom=True)


def clock(m):
    """Đồng hồ báo thức sắp reo."""
    for s in (-1, 1):
        m.box(s * 0.28, 0, 0, 0.1, 0.16, 0.26, INK, rot=(0, s * -0.35, 0))
        m.prism(s * 0.3, 0, 1.02, 0.17, 0.05, 0.14, 8, GOLD, rot=(0, s * 0.5, 0), bottom=True)
    m.prism(0, 0.12, 0.62, 0.48, 0.48, 0.24, 12, RED, PALETTE, FLAT, bottom=True)
    m.prism(0, 0.14, 0.62, 0.39, 0.39, 0.28, 12, CREAM, PALETTE, FLAT, bottom=True)
    m.box(0, -0.16, 0.62, 0.06, 0.04, 0.3, INK, bottom=True)
    m.box(0.1, -0.16, 0.6, 0.24, 0.04, 0.06, INK, bottom=True)


def camera(m):
    """Máy ảnh."""
    m.box(0, 0, 0, 0.3, 0.3, 0.16, INK)
    m.box(0, 0, 0.16, 1.1, 0.42, 0.72, CREAM, bottom=True)
    m.box(0, 0, 0.88, 0.42, 0.34, 0.16, "#B58CFF")
    m.box(0, 0, 0.26, 1.13, 0.45, 0.16, "#B58CFF", bottom=True)
    m.prism(0, -0.2, 0.52, 0.3, 0.3, 0.18, 10, INK, PALETTE, FLAT)
    m.prism(0, -0.38, 0.52, 0.2, 0.2, 0.03, 10, "#7FE3F2", PALETTE, FLAT)
    m.box(0.4, -0.22, 0.66, 0.16, 0.05, 0.12, PALE, PULSE)


def pin(m):
    """Ghim bản đồ."""
    m.prism(0, 0, 0, 0.3, 0.3, 0.05, 10, CREAM)
    m.prism(0, 0, 0.05, 0.03, 0.4, 0.62, 10, RED)
    m.prism(0, 0, 0.67, 0.4, 0.4, 0.14, 10, RED)
    m.prism(0, 0, 0.81, 0.4, 0.16, 0.24, 10, RED)
    for s in (-1, 1):
        m.prism(0, s * 0.4 + 0.03, 0.74, 0.17, 0.17, 0.06, 8, CREAM, PALETTE, FLAT, bottom=True)


def heart_half(m, s, color, gap=0.0, lean=0.0):
    """Nửa trái tim, s là bên trái hay phải."""
    ring = [(0, 0.05), (0.34, 0.38), (0.5, 0.66), (0.44, 0.92), (0.24, 1.02), (0.06, 0.92), (0, 0.8)]
    n = len(ring)
    c, k = math.cos(lean), math.sin(lean)
    turn = lambda x, z: (s * (gap + x * c + z * k), z * c - x * k)
    pts = [turn(x, z) for x, z in ring]
    v = [(x, y, z) for y in (-0.13, 0.13) for x, z in pts]
    face, back = tuple(range(n)), tuple(reversed(range(n, 2 * n)))
    f = [face, back] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    m.add(v, f if s > 0 else [tuple(reversed(q)) for q in f], color)


def broken_heart(m):
    m.box(0, 0, 0, 0.3, 0.24, 0.1, INK)
    for s in (-1, 1):
        heart_half(m, s, RED, 0.05, 0.16)


def boat(m):
    """Thuyền con một buồm."""
    v = [(-0.62, 0, 0.42), (-0.4, -0.26, 0.34), (0.4, -0.26, 0.34), (0.62, 0, 0.42), (0.4, 0.26, 0.34), (-0.4, 0.26, 0.34), (-0.3, 0, 0.02), (0.3, 0, 0.02)]
    m.add(v, [(0, 6, 1), (1, 6, 7, 2), (2, 7, 3), (3, 7, 4), (4, 7, 6, 5), (5, 6, 0), (0, 1, 2, 3, 4, 5)], WOOD)
    m.box(0, 0, 0.3, 0.06, 0.06, 0.95, INK)
    sail = [(0.05, 0, 0.45), (0.5, 0, 0.5), (0.05, 0, 1.2)]
    m.add(sail, [(0, 1, 2), (2, 1, 0)], CREAM)
    m.add([(-0.05, 0, 0.5), (-0.4, 0, 0.55), (-0.05, 0, 1.1)], [(0, 1, 2), (2, 1, 0)], RED)


def fish(m):
    """Con cá đang ngó miếng thính."""
    m.box(0, 0, 0, 0.08, 0.08, 0.4, INK)
    m.prism(-0.05, 0, 0.6, 0.34, 0.06, 0.45, 8, ORANGE, PALETTE, SIDE, sy=0.6)
    m.prism(-0.05, 0, 0.6, 0.34, 0.1, 0.42, 8, ORANGE, PALETTE, (0, -math.pi / 2, 0), sy=0.6)
    m.add([(0.34, 0, 0.6), (0.7, 0, 0.9), (0.6, 0, 0.6), (0.7, 0, 0.3)], [(0, 1, 2, 3), (3, 2, 1, 0)], RED)
    m.add([(-0.1, 0, 0.9), (0.2, 0, 1.12), (0.22, 0, 0.8)], [(0, 1, 2), (2, 1, 0)], RED)
    for s in (-1, 1):
        m.prism(-0.26, s * 0.17 + 0.03, 0.68, 0.07, 0.07, 0.06, 6, INK, PALETTE, FLAT, bottom=True)
    m.prism(-0.62, 0, 0.55, 0.07, 0.07, 0.12, 6, PALE, PULSE, bottom=True)


def phone(m):
    """Điện thoại chụp màn hình."""
    m.box(0, 0, 0, 0.3, 0.3, 0.08, INK)
    m.box(0, 0, 0.08, 0.7, 0.14, 1.15, INK, rot=(0.12, 0, 0), bottom=True)
    m.box(0, -0.05, 0.18, 0.58, 0.12, 0.92, CREAM, rot=(0.12, 0, 0))
    for i, (x, w, c) in enumerate(((-0.08, 0.34, RED), (0.08, 0.34, "#7FE3F2"), (-0.08, 0.34, RED))):
        m.box(x, -0.14 + i * 0.03, 0.8 - i * 0.24, w, 0.08, 0.14, c)


def car(m):
    """Xe sang đi thuê."""
    m.box(0, 0, 0.14, 1.25, 0.6, 0.24, RED, bottom=True)
    m.prism(0.02, 0, 0.38, 0.5, 0.34, 0.24, 4, "#7FE3F2", sy=0.72)
    m.box(0.02, 0, 0.62, 0.46, 0.34, 0.05, RED)
    for x in (-0.4, 0.4):
        for s in (-1, 1):
            m.prism(x, s * 0.29 + 0.05, 0.15, 0.15, 0.15, 0.1, 8, INK, PALETTE, FLAT, bottom=True)
    for s in (-1, 1):
        m.box(-0.63, s * 0.2, 0.22, 0.04, 0.14, 0.08, WARM)


def house_key(m):
    """Chìa khoá nhà, còn đeo thẻ nợ."""
    m.box(0, 0, 0, 0.3, 0.2, 0.08, INK)
    m.box(0, 0, 0.06, 0.13, 0.12, 0.6, GOLD, bottom=True)
    for z in (0.12, 0.3):
        m.box(0.16, 0, z, 0.22, 0.12, 0.1, GOLD, bottom=True)
    m.prism(0, 0.07, 0.88, 0.3, 0.3, 0.14, 10, GOLD, PALETTE, FLAT, bottom=True)
    m.prism(0, 0.09, 0.92, 0.13, 0.13, 0.18, 8, INK, PALETTE, FLAT, bottom=True)
    m.box(-0.34, 0, 0.45, 0.3, 0.05, 0.36, CREAM, rot=(0, 0.3, 0), bottom=True)


def diamond(m):
    """Viên kim cương to đùng."""
    m.prism(0, 0, 0, 0.24, 0.2, 0.12, 8, INK)
    m.prism(0, 0, 0.12, 0.02, 0.56, 0.6, 8, "#7FE3F2")
    m.prism(0, 0, 0.72, 0.56, 0.34, 0.24, 8, "#C9F5FB")


def crown(m):
    """Vương miện của nóc nhà."""
    m.prism(0, 0, 0, 0.5, 0.52, 0.2, 10, RED)
    m.prism(0, 0, 0.2, 0.56, 0.56, 0.18, 10, GOLD, bottom=True)
    for i in range(5):
        t = -math.pi / 2 + 2 * math.pi * i / 5
        x, y = 0.46 * math.cos(t), 0.46 * math.sin(t)
        m.prism(x, y, 0.38, 0.19, 0.0, 0.5, 4, GOLD)
        m.prism(x, y, 0.84, 0.08, 0.08, 0.12, 6, PALE, PULSE if i % 2 == 0 else SIGNAL, bottom=True)


def coins(m):
    """Ba chồng xu, thiếu một chút là đầy."""
    for x, y, n in ((-0.3, 0.1, 5), (0.28, 0.14, 3), (0.0, -0.28, 1)):
        for i in range(n):
            m.prism(x + 0.02 * (i % 2), y, 0.17 * i, 0.26, 0.26, 0.15, 8, GOLD if i % 2 == 0 else "#E08E12")


#            thân khách sạn       màu nhấn   tường      tường đậm
DISTRICT = {
    "xom-cuoi-thang": ("pho-bi-danh", "#FF3D8F", "#FFD9E8", "#E9A9C6"),
    "pho-an-vat": ("ben-cap", "#19C6D8", "#D3F4F4", "#8FCFD6"),
    "khu-cong-so": ("khu-chuyen-tiep", "#8C7CFF", "#E2DCFF", "#B4A9EE"),
    "khu-song-ao": ("pho-bi-danh", "#A66BFF", "#F0E2FF", "#C9A9EE"),
    "mien-tinh-truong": ("thuong-tang", "#5FA8F5", "#F6FAFF", "#C3D8F0"),
    "lang-thi-phi": ("cho-tin-hieu", "#FFCA34", "#FFE7C2", "#F3C68B"),
    "khu-dai-gia": ("khu-chuyen-tiep", "#2FAE73", "#E3F7EA", "#9AD6B4"),
    "dinh-xa-hoi": ("thuong-tang", "#FFB829", "#FFF6E0", "#F0D59A"),
}
LOTS = {
    1: ("xom-cuoi-thang", bowl), 3: ("xom-cuoi-thang", wallet),
    6: ("pho-an-vat", tea), 8: ("pho-an-vat", price_tag), 9: ("pho-an-vat", megaphone),
    11: ("khu-cong-so", clock), 13: ("khu-cong-so", nha.gear), 14: ("khu-cong-so", nha.sunrise),
    16: ("khu-song-ao", camera), 18: ("khu-song-ao", pin), 19: ("khu-song-ao", nha.light_bridge),
    21: ("mien-tinh-truong", boat), 23: ("mien-tinh-truong", fish), 24: ("mien-tinh-truong", broken_heart),
    26: ("lang-thi-phi", nha.big_mask), 27: ("lang-thi-phi", phone), 29: ("lang-thi-phi", nha.wave_dish),
    31: ("khu-dai-gia", car), 32: ("khu-dai-gia", house_key), 34: ("khu-dai-gia", diamond),
    37: ("dinh-xa-hoi", crown), 39: ("dinh-xa-hoi", coins),
}


def hotel(district, topper):
    body, accent, wall, deep = DISTRICT[district]

    def make(m):
        hotels.STEEL, hotels.IRON = wall, deep
        hotels.MODELS[body][1](m, accent)
        m.prism(0.78, -0.68, 0.2, 0.28, 0.24, 0.12, 8, INK)
        with m.placed(0.78, -0.68, 0.3, 0.62):
            topper(m)

    return make


if __name__ == "__main__":
    models = {f"con-{new}": nha_con.house(old) for new, old in SAME.items()}
    models |= {"con-lang-thi-phi": shed, "con-khu-dai-gia": mansard, "con-dinh-xa-hoi": turret}
    models |= {f"{tile}-5": hotel(*spec) for tile, spec in LOTS.items()}
    export_models(
        models,
        OUT,
        os.path.join(HERE, "nha-viet.blend"),
        [((i % 8 - 3.5) * 3, 0, 0) for i in range(8)] + [((i % 8 - 3.5) * 3, 3.5 + (i // 8) * 3.5, 0) for i in range(22)],
    )
