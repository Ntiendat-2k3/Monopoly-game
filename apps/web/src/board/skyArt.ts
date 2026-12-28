import type { SkyPower } from '@benden/rules'

/** Hình của ô mây và ô sen (CN-41), vẽ quanh gốc toạ độ trong vòng chừng 110. Nét và màu nền do người gọi đặt. */
type G = CanvasRenderingContext2D
export const SKY_INK = '#2B2350'
const { PI, cos, sin } = Math

function path(g: G, points: readonly (readonly [number, number])[]) {
  g.beginPath()
  for (const [x, y] of points) g.lineTo(x, y)
}
function both(g: G) {
  g.fill()
  g.stroke()
}
function star(g: G, x: number, y: number, r: number) {
  path(
    g,
    Array.from({ length: 10 }, (_, k) => {
      const [a, q] = [(k * PI) / 5 - PI / 2, k % 2 ? r * 0.46 : r]
      return [x + cos(a) * q, y + sin(a) * q] as const
    }),
  )
  g.closePath()
  both(g)
}

export const SKY_ART: Record<SkyPower, (g: G) => void> = {
  peach(g) {
    g.beginPath()
    g.moveTo(0, -52)
    g.bezierCurveTo(90, -92, 118, 40, 0, 88)
    g.bezierCurveTo(-118, 40, -90, -92, 0, -52)
    both(g)
    g.beginPath()
    g.moveTo(0, -52)
    g.quadraticCurveTo(-26, 10, 0, 60)
    g.stroke()
    g.fillStyle = '#3FA66B'
    g.beginPath()
    g.moveTo(0, -54)
    g.quadraticCurveTo(20, -112, 84, -96)
    g.quadraticCurveTo(66, -44, 0, -54)
    both(g)
  },
  bell(g) {
    g.beginPath()
    g.moveTo(-76, 52)
    g.quadraticCurveTo(-50, 20, -50, -24)
    g.arc(0, -24, 50, PI, 0)
    g.quadraticCurveTo(50, 20, 76, 52)
    g.closePath()
    both(g)
    g.beginPath()
    g.arc(0, 72, 16, 0, 7)
    both(g)
    g.beginPath()
    g.arc(0, -88, 12, 0, 7)
    g.stroke()
  },
  lock(g) {
    g.beginPath()
    g.moveTo(-42, -8)
    g.lineTo(-42, -44)
    g.arc(0, -44, 42, PI, 0)
    g.lineTo(42, -8)
    g.stroke()
    g.beginPath()
    g.roundRect(-70, -12, 140, 100, 18)
    both(g)
    g.beginPath()
    g.arc(0, 30, 10, 0, 7)
    g.moveTo(0, 38)
    g.lineTo(0, 58)
    g.stroke()
  },
  rainbow(g) {
    for (const [color, r] of [['#E5484D', 92], ['#F2B93B', 66], ['#3FA66B', 40]] as const) {
      g.lineWidth = 34
      g.strokeStyle = SKY_INK
      g.beginPath()
      g.arc(0, 48, r, PI, 0)
      g.stroke()
      g.lineWidth = 20
      g.strokeStyle = color
      g.stroke()
    }
  },
  mirror(g) {
    g.beginPath()
    g.ellipse(0, -26, 58, 70, 0, 0, 7)
    both(g)
    path(g, [[0, 44], [0, 98]])
    g.stroke()
    path(g, [[-24, -20], [14, -62]])
    g.stroke()
  },
  thunder(g) {
    path(g, [[18, -92], [-54, 14], [-8, 14], [-26, 92], [56, -20], [8, -20], [44, -92]])
    g.closePath()
    both(g)
  },
  wind(g) {
    const fill = g.fillStyle
    for (const [y, w] of [[-44, 60], [0, 92], [44, 40]] as const) {
      g.lineWidth = 30
      for (const color of [SKY_INK, fill]) {
        g.strokeStyle = color
        g.beginPath()
        g.moveTo(-90, y)
        g.lineTo(w - 24, y)
        g.arc(w - 24, y - 20, 20, PI / 2, -PI, true)
        g.stroke()
        g.lineWidth = 14
      }
    }
  },
  pardon(g) {
    for (const a of [-1.1, 1.1, -0.55, 0.55, 0]) {
      g.save()
      g.translate(0, 62)
      g.rotate(a)
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(-46, -70, 0, -136)
      g.quadraticCurveTo(46, -70, 0, 0)
      both(g)
      g.restore()
    }
  },
  star(g) {
    star(g, 0, 4, 100)
    g.fillStyle = SKY_INK
    g.font = '700 58px Fredoka, sans-serif'
    g.textAlign = 'center'
    g.fillText('1/2', 0, 30)
  },
  comet(g) {
    for (const from of [[-96, -40], [-92, -82], [-50, -94]] as const) {
      path(g, [from, [6, 14]])
      g.stroke()
    }
    star(g, 30, 30, 62)
  },
  eclipse(g) {
    g.beginPath()
    g.arc(0, 0, 80, 0, 7)
    both(g)
    g.fillStyle = SKY_INK
    g.beginPath()
    g.arc(24, -10, 66, 0, 7)
    g.fill()
  },
  ladder(g) {
    for (const x of [-40, 40]) {
      path(g, [[x, -90], [x, 90]])
      g.stroke()
    }
    for (const y of [-56, -14, 28, 70]) {
      path(g, [[-40, y], [40, y]])
      g.stroke()
    }
  },
}
