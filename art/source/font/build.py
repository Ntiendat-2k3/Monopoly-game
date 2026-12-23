"""Bổ sung chữ tiếng Việt cho Fredoka (OFL, không có Reserved Font Name).

Fredoka.ttf là bản gốc của Google Fonts, thiếu ă đ ơ ư, dấu hỏi, dấu nặng và mọi chữ hai dấu.
Script ghép chữ thiếu từ nét có sẵn, tự vẽ râu, dấu hỏi, gạch đ, mũi tên; giữ trục độ đậm 300-700.

Chạy: uv run --with fonttools --with brotli python art/source/font/build.py
"""
import unicodedata
from pathlib import Path

from fontTools import subset
from fontTools.misc.roundTools import otRound
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphCoordinates, flagOverlapSimple
from fontTools.ttLib.tables.ttProgram import Program
from fontTools.ttLib.tables.TupleVariation import TupleVariation
from fontTools.varLib.instancer import instantiateVariableFont

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2] / 'apps/web/src/assets/fonts/fredoka-vi.woff2'
GRAVE, ACUTE, CIRC, TILDE, BREVE, HOOK, HORN, DOT = '\u0300\u0301\u0302\u0303\u0306\u0309\u031b\u0323'
MARK_GLYPH = {GRAVE: 'gravecomb', ACUTE: 'acutecomb', CIRC: 'uni0302', TILDE: 'tildecomb', BREVE: 'uni0306'}


# --- Hình: một hình là danh sách nét, một nét là danh sách (x, y, on_curve) ---
def move(shape, dx=0, dy=0, sx=1, sy=None):
    sy = sx if sy is None else sy
    return [[(x * sx + dx, y * sy + dy, on) for x, y, on in c] for c in shape]


def box(shape):
    xs = [p[0] for c in shape for p in c]
    ys = [p[1] for c in shape for p in c]
    return min(xs), min(ys), max(xs), max(ys)


def centre(shape, cx, bottom):
    x0, y0, x1, _ = box(shape)
    return move(shape, cx - (x0 + x1) / 2, bottom - y0)


def bezier(*p, n=10):
    a, b, c, d = p
    return [tuple(a[k] * (1 - t) ** 3 + 3 * b[k] * t * (1 - t) ** 2 + 3 * c[k] * t * t * (1 - t) + d[k] * t ** 3
                  for k in (0, 1)) for t in (i / n for i in range(n + 1))]


def stroke(line, r):
    """Nét đầu tròn dày 2r chạy theo đường `line`, chiều kim đồng hồ như nét ngoài của Fredoka."""
    normals = []
    for i in range(len(line)):
        (ax, ay), (bx, by) = line[max(i - 1, 0)], line[min(i + 1, len(line) - 1)]
        size = ((bx - ax) ** 2 + (by - ay) ** 2) ** .5
        normals.append((-(by - ay) / size, (bx - ax) / size))
    left = [(x + nx * r, y + ny * r, 1) for (x, y), (nx, ny) in zip(line, normals)]
    right = [(x - nx * r, y - ny * r, 1) for (x, y), (nx, ny) in zip(line, normals)]

    def cap(at, normal, side):
        (x, y), (nx, ny) = at, normal
        tx, ty = ny * side, -nx * side
        k = .4142
        pts = [(nx * side + tx * k, ny * side + ty * k, 0), (nx * side * k + tx, ny * side * k + ty, 0), (tx, ty, 1),
               (-nx * side * k + tx, -ny * side * k + ty, 0), (-nx * side + tx * k, -ny * side + ty * k, 0)]
        return [(x + px * r, y + py * r, on) for px, py, on in pts]

    return [left + cap(line[-1], normals[-1], 1) + right[::-1] + cap(line[0], normals[0], -1)]


class Master:
    """Một đầu của trục độ đậm; mọi hình dựng ra có cùng số điểm ở hai đầu."""

    def __init__(self, path, wght, bold):
        self.font = instantiateVariableFont(TTFont(path), {'wdth': 100, 'wght': wght})
        self.bold = bold
        self.glyf, self.hmtx, self.cmap = self.font['glyf'], self.font['hmtx'], self.font.getBestCmap()
        parts = {c.glyphName: c for c in self.glyf['Acircumflex'].components}
        low = {c.glyphName: c for c in self.glyf['acircumflex'].components}
        self.cap_rise = parts['uni0302'].y - low['uni0302'].y

    def pick(self, light, bold):
        return bold if self.bold else light

    def shape(self, name):
        coords, ends, flags = self.glyf[name].getCoordinates(self.glyf)
        out, start = [], 0
        for end in ends:
            out.append([(x, y, f & 1) for (x, y), f in zip(coords[start:end + 1], flags[start:end + 1])])
            start = end + 1
        return out

    def advance(self, name):
        return self.hmtx[name][0]

    def hook(self):
        s, r = self.pick(1, 1.3), self.pick(23, 42)
        line = bezier((-36, 88), (-30, 128), (40, 128), (38, 82)) + bezier((38, 82), (36, 50), (0, 52), (0, 18))[1:]
        return stroke([(x * s, y * s) for x, y in line], r)

    def horn(self, base):
        x0, _, x1, y1 = box(self.shape(base))
        r = self.pick(24, 50)
        round_ = base in 'oO'
        sx = x1 - (self.pick(75, 130) if round_ else self.pick(28, 90))
        sy = y1 - self.pick(48 if base == 'o' else 95 if base == 'O' else 40, 85 if base == 'o' else 120 if base == 'O' else 75)
        ex, ey = x1 + self.pick(42, 45), y1 + self.pick(52, 55)
        return stroke(bezier((sx, sy), (sx + (ex - sx) * .55, sy), (ex + 4, sy + 12), (ex, ey), n=14), r)

    def mark(self, m):
        return self.hook() if m == HOOK else self.shape(MARK_GLYPH[m])

    def letter(self, char):
        base, *marks = unicodedata.normalize('NFD', char)
        upper = base.isupper()
        name = 'dotlessi' if base == 'i' else base
        shape = self.shape(name)
        x0, y0, x1, y1 = box(shape)
        cx, advance = (x0 + x1) / 2, self.advance(name)
        rise = self.cap_rise if upper else 0
        out = list(shape)
        if HORN in marks:
            horn = self.horn(base)
            out += horn
            advance = max(advance, otRound(box(horn)[2] + self.pick(12, 4)))
        if DOT in marks:
            dot = move(self.shape('period'), sx=self.pick(1, .8))
            top = self.pick(-62, -42)
            dx = self.pick(110, 150) if base == 'y' else 0
            _, a, _, b = box(dot)
            out += centre(dot, cx + dx, top - (b - a))
        hat = next((m for m in marks if m in (CIRC, BREVE)), None)
        tone = next((m for m in marks if m in (GRAVE, ACUTE, HOOK, TILDE)), None)
        floor = self.pick(544, 530) + rise
        if not upper:
            floor = max(floor, y1 + self.pick(64, 26))
        if hat:
            h = self.mark(hat)
            if tone:
                h = move(h, sx=self.pick(1, .85), sy=self.pick(.9, .75))
            h = centre(h, cx, floor)
            out += h
            _, hy0, hx1, hy1 = box(h)
            if tone:
                t = move(self.mark(tone), sx=self.pick(.85, .6))
                w = box(t)[2] - box(t)[0]
                if tone == TILDE:
                    out += centre(t, cx, hy1 + self.pick(14, 10))
                elif hat == CIRC:
                    # Dấu sắc, hỏi nằm bên phải mũ, dấu huyền bên trái, để chữ không quá cao.
                    side = -1 if tone == GRAVE else 1
                    out += centre(t, cx + side * (self.pick(70, 105) + w / 2), hy1 - self.pick(22, 12))
                else:
                    out += centre(t, cx, hy1 - self.pick(26, 22))
        elif tone:
            narrow = .75 if base == 'i' and tone == TILDE else 1
            out += centre(move(self.mark(tone), sx=narrow, sy=1), cx, floor)
        return out, advance

    def bar(self, x0, x1, y, r):
        return stroke([(x0 + r, y), ((x0 + x1) / 2, y), (x1 - r, y)], r)

    def symbol(self, char):
        r = self.pick(28, 52)
        if char in 'đ₫':
            shape = self.shape('d')
            _, _, x1, y1 = box(shape)
            out = shape + self.bar(x1 - self.pick(230, 330), x1 + self.pick(52, 45), y1 - self.pick(108, 110), self.pick(26, 42))
            if char == '₫':
                out += self.bar(box(shape)[0] + 20, x1 - 10, self.pick(-90, -100), self.pick(26, 42))
            return out, self.advance('d') + self.pick(14, 40)
        if char in '←→':
            line = lambda *p: stroke([p[0], tuple((a + b) / 2 for a, b in zip(*p)), p[1]], r)
            out = line((80, 250), (540, 250)) + line((370, 420), (540, 250)) + line((370, 80), (540, 250))
            if char == '←':
                out = [[(620 - x, y, on) for x, y, on in c][::-1] for c in out]
            return out, 620
        line = lambda a, b: stroke([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), b], r)
        return line((90, 260), (240, 90)) + line((240, 90), (530, 520)), 620


def kerning_like(font, new, base, first):
    """Chữ mới giãn cách như chữ gốc. Chữ có râu (first=False) không kéo chữ sau lại gần."""
    for lookup in font['GPOS'].table.LookupList.Lookup:
        if lookup.LookupType != 2:
            continue
        for sub in lookup.SubTable:
            if sub.Format == 2:
                if first and base in sub.Coverage.glyphs:
                    sub.Coverage.glyphs.append(new)
                    if base in sub.ClassDef1.classDefs:
                        sub.ClassDef1.classDefs[new] = sub.ClassDef1.classDefs[base]
                if base in sub.ClassDef2.classDefs:
                    sub.ClassDef2.classDefs[new] = sub.ClassDef2.classDefs[base]


def main():
    source = HERE / 'Fredoka.ttf'
    light, heavy = Master(source, 300, False), Master(source, 700, True)
    font = instantiateVariableFont(TTFont(source), {'wdth': 100})
    have = font.getBestCmap()
    vowels = [unicodedata.normalize('NFC', b + t) for b in 'aăâeêioôơuưy' for t in ['', GRAVE, ACUTE, TILDE, HOOK, DOT]]
    wanted = [c for v in vowels for c in (v, v.upper())] + list('đ₫←→✓')
    added = []
    for char in dict.fromkeys(wanted):
        if ord(char) in have:
            continue
        build = 'symbol' if char in 'đ₫←→✓' else 'letter'
        (a, wa), (b, wb) = getattr(light, build)(char), getattr(heavy, build)(char)
        assert [len(c) for c in a] == [len(c) for c in b], char
        # Ghi toạ độ mảnh làm gốc, phần chênh tới nét đậm vào gvar.
        pa = [(otRound(x), otRound(y)) for c in a for x, y, _ in c]
        pb = [(otRound(x), otRound(y)) for c in b for x, y, _ in c]
        glyph = Glyph()
        glyph.numberOfContours = len(a)
        glyph.coordinates = GlyphCoordinates(pa)
        glyph.flags = bytearray(on for c in a for _, _, on in c)
        glyph.flags[0] |= flagOverlapSimple
        glyph.endPtsOfContours = [sum(len(c) for c in a[:i + 1]) - 1 for i in range(len(a))]
        glyph.program = Program()
        glyph.program.fromBytecode(b'')
        name = 'uni%04X' % ord(char)
        font.setGlyphOrder(font.getGlyphOrder() + [name])
        font['glyf'].glyphs[name] = glyph
        font['glyf'].glyphOrder = font.getGlyphOrder()
        glyph.recalcBounds(font['glyf'])
        font['hmtx'][name] = (wa, glyph.xMin)
        deltas = [(q[0] - p[0], q[1] - p[1]) for p, q in zip(pa, pb)] + [(0, 0), (wb - wa, 0), (0, 0), (0, 0)]
        font['gvar'].variations[name] = [TupleVariation({'wght': (0, 1, 1)}, deltas)]
        for table in font['cmap'].tables:
            if table.isUnicode():
                table.cmap[ord(char)] = name
        base = {'đ': 'd', 'Đ': 'D'}.get(char) or unicodedata.normalize('NFD', char)[0]
        if base.isascii() and base != 'i':
            kerning_like(font, name, base, HORN not in unicodedata.normalize('NFD', char))
        added.append(char)
    # Đ trùng hình với Ð có sẵn.
    for table in font['cmap'].tables:
        if table.isUnicode():
            table.cmap[ord('Đ')] = have[ord('Ð')]
    if 'HVAR' in font:
        del font['HVAR']  # Bề rộng đã có trong gvar.
    font['maxp'].recalc(font)

    for name in font.getGlyphOrder():
        font['gvar'].variations.setdefault(name, [])
    options = subset.Options(flavor='woff2', layout_features=['*'], name_IDs=['*'], notdef_outline=True)
    keep = [c for c in font.getBestCmap() if not 0x590 <= c <= 0x5FF and not 0xFB1D <= c <= 0xFB4F]
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=keep)
    cutter.subset(font)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    subset.save_font(font, OUT, options)
    print(f'{len(added) + 1} chữ thêm, {OUT.stat().st_size / 1024:.1f} KB')


if __name__ == '__main__':
    main()
