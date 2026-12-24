"""Dựng nhà con của từng khu (CN-16, DY-15): mỗi khu một kiểu mái, một ô xếp 1–4 nhà cạnh nhau.

Chạy (không đụng Blender đang mở):
  blender -b --factory-startup -P art/source/buildings/nha_con.py [-- --render <thư mục ảnh>]

Kết quả: art/export/nha/con-<khu>.glb và art/source/buildings/nha-con.blend.
Nhà con không có đế: đứng thẳng trên dải màu của ô. Khách sạn (cấp 5) vẫn dựng bằng nha.py.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.dirname(HERE)]
sys.dont_write_bytecode = True
from modelkit import *  # noqa: E402,F403

OUT = os.path.normpath(os.path.join(HERE, "..", "..", "export", "nha"))
WALL, WOOD, LAMP, RED = "#FFF6E6", "#5A3326", "#FFD061", "#E8412F"
WIDE, DEEP = 1.8, 2.0
#            màu mái    cao tường
ROOF = {
    "cho-tin-hieu": ("#D9780F", 1.4),
    "pho-bi-danh": ("#E01B72", 1.9),
    "ben-cap": ("#0E93B0", 1.4),
    "khu-chuyen-tiep": ("#6A58D6", 1.8),
    "thuong-tang": ("#3F78E0", 1.5),
}


def barrel(m, z, r, d, color, n=8):
    """Mái vòm nửa ống, sống mái chạy theo Y."""
    b = d / 2
    arc = [(-r * math.cos(math.pi * i / n), 0.8 * r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    v = [(x, -b, h) for x, h in arc] + [(x, b, h) for x, h in arc]
    k = n + 1
    f = [(i, k + i, k + i + 1, i + 1) for i in range(n)] + [tuple(range(k)), tuple(reversed(range(k, 2 * k)))]
    m.add(v, f, color, PALETTE, (0, 0, z))


def house(district):
    color, tall = ROOF[district]

    def make(m):
        front = -DEEP / 2
        m.box(0, 0, 0, WIDE, DEEP, tall, WALL, bottom=True)
        m.box(0.42, front, 0, 0.5, 0.1, 0.95, WOOD)
        m.box(0.42, front - 0.03, 1.0, 0.34, 0.1, 0.1, PALE, PULSE)
        m.box(-0.38, front, tall * 0.42, 0.62, 0.1, 0.62, LAMP)
        for s in (-1, 1):
            m.box(s * WIDE / 2, 0, tall * 0.42, 0.1, 0.8, 0.6, LAMP)
        m.box(-0.3, DEEP / 2, tall * 0.42, 0.6, 0.1, 0.6, PALE, SIGNAL)
        if district == "cho-tin-hieu":
            m.gable(0, 0, tall, WIDE, DEEP, 1.1, color, 0.12)
            m.box(0, front - 0.06, tall - 0.2, WIDE + 0.1, 0.3, 0.18, RED, bottom=True)
        elif district == "pho-bi-danh":
            m.gable(0, 0, tall, WIDE, DEEP, 1.6, color, 0.12)
        elif district == "ben-cap":
            barrel(m, tall, WIDE / 2 + 0.12, DEEP + 0.24, color)
        elif district == "khu-chuyen-tiep":
            m.box(0, 0, tall, WIDE + 0.24, DEEP + 0.24, 0.3, color, bottom=True)
            m.box(-0.4, 0.4, tall + 0.3, 0.5, 0.5, 0.65, "#FFB829")
        else:
            m.prism(0, 0, tall, (WIDE / 2 + 0.12) * math.sqrt(2), 0, 1.4, 4, color, sy=(DEEP + 0.24) / (WIDE + 0.24), bottom=True)

    return make


if __name__ == "__main__":
    export_models(
        {f"con-{district}": house(district) for district in ROOF},
        OUT,
        os.path.join(HERE, "nha-con.blend"),
        [((i - 2) * 2.9, 0, 0) for i in range(5)],
    )
