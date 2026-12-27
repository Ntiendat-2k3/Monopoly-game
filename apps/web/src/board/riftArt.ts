import { RIFT_COLOR } from './layout'

/** Hình của tám ô khe (CN-39), theo thứ tự mã 40 tới 47; vẽ quanh gốc toạ độ, trong vòng chừng 110. */
type G = CanvasRenderingContext2D

export const RIFT_INK = '#2B2350'
const PAPER = '#FFFBF2'
/** Đường dày có viền: vẽ nét đậm rồi nét màu đè lên. */
function cord(g: G, color: string, wide: number, thin: number, path: () => void) {
  g.lineWidth = wide
  g.strokeStyle = RIFT_INK
  path()
  g.lineWidth = thin
  g.strokeStyle = color
  path()
  g.strokeStyle = RIFT_INK
}
const zigzag = (g: G, points: readonly (readonly [number, number])[]) => points.forEach(([x, y]) => g.lineTo(x, y))

const DRAW: readonly ((g: G, color: string) => void)[] = [
  // Vảy Rồng: ba chiếc vảy lợp lên nhau.
  (g) => {
    for (const [x, y] of [[-46, -46], [46, -46], [0, 18]] as const) {
      g.beginPath()
      g.moveTo(x - 48, y - 38)
      g.quadraticCurveTo(x, y - 66, x + 48, y - 38)
      g.quadraticCurveTo(x + 46, y + 34, x, y + 66)
      g.quadraticCurveTo(x - 46, y + 34, x - 48, y - 38)
      g.fill()
      g.stroke()
    }
  },
  // Xoáy Nước.
  (g, color) =>
    cord(g, color, 34, 15, () => {
      g.beginPath()
      for (let i = 0; i <= 90; i++) {
        const [a, r] = [i * 0.155, 8 + i * 0.95]
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.86)
      }
      g.stroke()
    }),
  // Kho Báu: cái rương.
  (g) => {
    g.beginPath()
    g.moveTo(-88, -8)
    g.quadraticCurveTo(-88, -72, -40, -72)
    g.lineTo(40, -72)
    g.quadraticCurveTo(88, -72, 88, -8)
    g.closePath()
    g.fill()
    g.stroke()
    g.beginPath()
    g.roundRect(-88, -8, 176, 84, 10)
    g.fill()
    g.stroke()
    g.fillStyle = PAPER
    g.beginPath()
    g.roundRect(-20, -24, 40, 46, 8)
    g.fill()
    g.stroke()
  },
  // Miệng Rồng: hai hàm răng.
  (g) => {
    g.beginPath()
    g.moveTo(-92, -58)
    g.quadraticCurveTo(0, -112, 92, -58)
    g.lineTo(80, -14)
    zigzag(g, [[56, 22], [34, -14], [12, 22], [-12, -14], [-34, 22], [-56, -14], [-80, 6]])
    g.closePath()
    g.fill()
    g.stroke()
    g.beginPath()
    g.moveTo(-80, 40)
    zigzag(g, [[-54, 66], [-34, 36], [-12, 66], [12, 36], [34, 66], [54, 36], [80, 44]])
    g.quadraticCurveTo(0, 124, -80, 40)
    g.closePath()
    g.fill()
    g.stroke()
    g.fillStyle = RIFT_INK
    for (const x of [-38, 38]) {
      g.beginPath()
      g.arc(x, -56, 10, 0, 7)
      g.fill()
    }
  },
  // Hơi Rồng: ba luồng gió.
  (g, color) =>
    cord(g, color, 38, 17, () => {
      for (const [y, x, r] of [[-44, 40, 26], [6, 72, 30], [56, 20, 22]] as const) {
        g.beginPath()
        g.moveTo(-92, y)
        g.lineTo(x, y)
        g.arc(x, y - r, r, Math.PI / 2, -Math.PI * 0.75, true)
        g.stroke()
      }
    }),
  // Đổi Thuyền: chiếc thuyền hai cánh buồm.
  (g) => {
    g.beginPath()
    g.moveTo(-90, 26)
    g.lineTo(90, 26)
    g.quadraticCurveTo(66, 84, 34, 84)
    g.lineTo(-34, 84)
    g.quadraticCurveTo(-66, 84, -90, 26)
    g.fill()
    g.stroke()
    g.fillStyle = PAPER
    for (const [x, top, tip] of [[10, -96, 78], [-14, -66, -66]] as const) {
      g.beginPath()
      g.moveTo(x, top)
      g.lineTo(x, 6)
      g.lineTo(tip, 6)
      g.closePath()
      g.fill()
      g.stroke()
    }
  },
  // Ngọc Rồng: viên ngọc có ba ngọn lửa.
  (g) => {
    g.beginPath()
    g.arc(0, 6, 66, 0, 7)
    g.fill()
    g.stroke()
    g.fillStyle = PAPER
    g.beginPath()
    g.ellipse(-24, -20, 17, 11, -0.7, 0, 7)
    g.fill()
    g.fillStyle = '#FFC93C'
    for (const [x, y, turn] of [[-78, 34, -0.5], [78, 34, 0.5], [0, -84, 0]] as const) {
      g.save()
      g.translate(x, y)
      g.rotate(turn)
      g.beginPath()
      g.moveTo(0, -34)
      g.quadraticCurveTo(26, 4, 0, 24)
      g.quadraticCurveTo(-26, 4, 0, -34)
      g.fill()
      g.stroke()
      g.restore()
    }
  },
  // Cưỡi Rồng: thân uốn, đầu có sừng.
  (g, color) => {
    cord(g, color, 40, 20, () => {
      g.beginPath()
      g.moveTo(-92, 56)
      g.bezierCurveTo(-60, -40, -10, 110, 26, 20)
      g.bezierCurveTo(44, -30, 10, -56, 60, -62)
      g.stroke()
    })
    g.lineWidth = 12
    g.beginPath()
    g.moveTo(44, -88)
    g.lineTo(104, -58)
    g.lineTo(52, -34)
    g.closePath()
    g.fill()
    g.stroke()
    g.beginPath()
    g.moveTo(48, -86)
    g.lineTo(26, -112)
    g.moveTo(66, -80)
    g.lineTo(54, -110)
    g.stroke()
  },
]

/** Vẽ hình của ô khe thứ `k` ở gốc toạ độ hiện tại. */
export function drawRift(g: G, k: number) {
  g.save()
  g.lineJoin = g.lineCap = 'round'
  g.lineWidth = 15
  g.strokeStyle = RIFT_INK
  g.fillStyle = RIFT_COLOR[k]!
  DRAW[k]!(g, RIFT_COLOR[k]!)
  g.restore()
}
