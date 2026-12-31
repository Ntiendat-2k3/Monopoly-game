const { PI, cos, sin } = Math

/** Nét vẽ dùng lại ở sân, mâm, tranh chữ. */
type Pen = CanvasRenderingContext2D
export const GOLD = '#e9b44c'
export const RED = '#a3170f'

/** Hoa mai năm cánh. */
export function blossom(g: Pen, x: number, y: number, r: number, color: string, heart = '#c8281e', turn = 0) {
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  g.fillStyle = color
  for (let i = 0; i < 5; i++) {
    g.rotate((2 * PI) / 5)
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(-r * 0.62, -r * 0.35, -r * 0.5, -r * 1.05, 0, -r * 0.94)
    g.bezierCurveTo(r * 0.5, -r * 1.05, r * 0.62, -r * 0.35, 0, 0)
    g.fill()
  }
  g.fillStyle = heart
  g.beginPath()
  g.arc(0, 0, r * 0.2, 0, 2 * PI)
  g.fill()
  g.restore()
}

/** Mây cuộn kiểu đình chùa. */
export function cloud(g: Pen, x: number, y: number, size: number, turn: number, color: string, width = 5) {
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  g.scale(size, size)
  g.strokeStyle = color
  g.lineWidth = width / size
  g.lineCap = 'round'
  for (const [cx, r] of [[-34, 17], [0, 27], [36, 17]] as const) {
    g.beginPath()
    g.arc(cx, 0, r, PI, 2.75 * PI)
    g.stroke()
  }
  g.beginPath()
  g.moveTo(-66, 24)
  g.quadraticCurveTo(0, 42, 70, 22)
  g.stroke()
  g.restore()
}

/** Một ô hồi văn. */
export function fret(g: Pen, x: number, y: number, turn: number, size: number, color: string) {
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  g.scale(size, size)
  g.strokeStyle = color
  g.lineWidth = 0.13
  g.beginPath()
  g.moveTo(-0.5, 0.42)
  for (const [px, py] of [[-0.36, 0.42], [-0.36, -0.42], [0.36, -0.42], [0.36, 0.22], [-0.08, 0.22], [-0.08, -0.12]] as const) g.lineTo(px, py)
  g.moveTo(0.36, 0.42)
  g.lineTo(0.5, 0.42)
  g.stroke()
  g.restore()
}

export function disc(g: Pen, x: number, y: number, r: number, color: string | CanvasGradient) {
  g.fillStyle = color
  g.beginPath()
  g.arc(x, y, r, 0, 2 * PI)
  g.fill()
}
export function hoop(g: Pen, x: number, y: number, r: number, width: number, color = GOLD) {
  g.strokeStyle = color
  g.lineWidth = width
  g.beginPath()
  g.arc(x, y, r, 0, 2 * PI)
  g.stroke()
}
/** Cánh sen xếp vòng quanh tâm; `reach`: từ gốc cánh tới ngọn cánh, `wide`: nửa bề ngang. */
export function petals(g: Pen, x: number, y: number, count: number, [root, tip]: readonly [number, number], wide: number, colors: readonly [string, string], rim = '') {
  for (let i = 0; i < count; i++) {
    g.save()
    g.translate(x, y)
    g.rotate((i / count) * 2 * PI)
    g.fillStyle = colors[i % 2]!
    const [a, b] = [root + (tip - root) * 0.3, root + (tip - root) * 0.76]
    g.beginPath()
    g.moveTo(0, -root)
    g.bezierCurveTo(wide, -a, wide * 0.75, -b, 0, -tip)
    g.bezierCurveTo(-wide * 0.75, -b, -wide, -a, 0, -root)
    g.fill()
    if (rim) {
      g.strokeStyle = rim
      g.lineWidth = 2
      g.stroke()
    }
    g.restore()
  }
}
/** Chữ co lại cho vừa bề ngang. */
export function fitText(g: Pen, text: string, x: number, y: number, width: number, size: number, style = '700') {
  g.font = `${style} ${size}px Fredoka`
  const long = g.measureText(text).width
  if (long > width) g.font = `${style} ${(size * width) / long}px Fredoka`
  g.fillText(text, x, y)
}

export const ring = (r: number, a: number) => [r * cos(a), r * sin(a)] as const
