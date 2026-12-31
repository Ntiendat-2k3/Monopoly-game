import { BoxGeometry, BufferAttribute, BufferGeometry, Mesh, PlaneGeometry, RepeatWrapping } from 'three'
import { BEND, BEND_Z, ROAD_Z, TILE_DEPTH, TIP_Z } from '../board/layout'
import { STILL, drawing, matter, quiet } from './matter'
import { GROUND, flat, rect, solid, tinted, type Kit } from './kit'

const { PI, sin, cos } = Math
export const ROAD = (ROAD_Z[0] + ROAD_Z[1]) / 2
const ARM = BEND + TILE_DEPTH / 2
/** Bục đỏ ở đầu cánh trái, chỗ lân đứng chờ rước quân: cánh này ngắn hơn một ô góc. */
export const STAND = { x: -ARM, z: TIP_Z + 0.72 }

/** Khay sơn mài ôm lấy 40 ô: một dải chữ U dày, từ mép trong ra mép ngoài. `to`: đầu cánh trái dừng ở đâu. */
function tray(inner: number, outer: number, low: number, high: number, to: number): BufferGeometry {
  const line: [x: number, z: number, nx: number, nz: number][] = [[1, TIP_Z, 1, 0]]
  for (let i = 0; i <= 64; i++) line.push([cos((i / 64) * PI), BEND_Z, cos((i / 64) * PI), sin((i / 64) * PI)])
  line.push([-1, to, -1, 0])
  const position: number[] = []
  const normal: number[] = []
  const index: number[] = []
  const strip = (from: readonly [number, number], into: readonly [number, number], face: (nx: number, nz: number) => readonly number[]) => {
    const base = position.length / 3
    for (const [, z, nx, nz] of line) {
      for (const [r, y] of [from, into]) position.push(nx * r, y, z + nz * r)
      const n = face(nx, nz)
      normal.push(...n, ...n)
    }
    for (let i = 0; i + 1 < line.length; i++) {
      const a = base + i * 2
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  strip([inner, high], [outer, high], () => [0, 1, 0])
  strip([outer, high], [outer, low], (x, z) => [x, 0, z])
  strip([inner, low], [inner, high], (x, z) => [-x, 0, -z])
  // Hai đầu cánh.
  for (const [side, z] of [[1, TIP_Z], [-1, to]] as const) {
    const base = position.length / 3
    for (const [r, y] of [[inner, low], [outer, low], [outer, high], [inner, high]] as const) {
      position.push(side * r, y, z)
      normal.push(0, 0, -1)
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  shape.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
  shape.setIndex(index)
  return shape
}

/** Thảm đỏ viền hồi văn trên đường múa lân. */
const carpet = () =>
  drawing(1024, 512, (g, w, h) => {
    g.fillStyle = '#a81a14'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${i % 2 ? '60,0,0' : '255,120,80'},.05)`
      g.fillRect((i * 397.3) % w, (i * 211.7) % h, 5, 3)
    }
    for (const side of [1, -1]) {
      g.save()
      g.translate(0, side > 0 ? 0 : h)
      g.scale(1, side)
      g.fillStyle = '#e8b04a'
      for (const [y, tall] of [[10, 9], [92, 9], [112, 3]] as const) g.fillRect(0, y, w, tall)
      g.strokeStyle = '#f3c765'
      g.lineWidth = 8
      for (let x = 0; x < w; x += 64) {
        g.beginPath()
        for (const [dx, y] of [[4, 80], [4, 34], [50, 34], [50, 68], [22, 68], [22, 52]] as const) g.lineTo(x + dx, y)
        g.stroke()
      }
      g.restore()
    }
    g.strokeStyle = '#e8b04a'
    g.lineWidth = 7
    g.lineCap = 'round'
    for (let x = 0; x < w; x += 256)
      for (const [dx, y, side] of [[70, 210, 1], [198, 300, -1]] as const) {
        g.save()
        g.translate(x + dx, y)
        g.scale(side, 1)
        for (const [cx, r] of [[-32, 17], [0, 26], [34, 16]] as const) {
          g.beginPath()
          g.arc(cx, 0, r, PI, 2.75 * PI)
          g.stroke()
        }
        g.beginPath()
        g.moveTo(-62, 26)
        g.quadraticCurveTo(0, 40, 66, 24)
        g.stroke()
        g.restore()
      }
  })

/** Đồng cỏ, sân gạch, hai phố đá, đường trước đình, khay đỡ bàn. */
export function ground(kit: Kit) {
  const all = kit.layer('always')
  const grass = quiet(new Mesh(tinted(new PlaneGeometry(320, 320).rotateX(-PI / 2).translate(0, -0.2, -20), '#5d7d34', { rough: 1, kind: 8 }), GROUND))
  grass.receiveShadow = true
  all.add(grass, flat(rect(-9.2, 9.2, -16, 14.6, 1), -0.128, '#a4573a', { rough: 0.75, kind: 6 }))
  for (const side of [-1, 1]) all.add(flat(rect(Math.min(side * 7, side * 24), Math.max(side * 7, side * 24), -14.6, 15.2), -0.124, '#8f8a80', { kind: 7 }))
  all.add(flat(rect(-9, 9, 12, 15.2), -0.122, '#8f8a80', { kind: 7 }), flat(rect(-23, 23, ...ROAD_Z), -0.108, '#9c8f7c', { rough: 0.85, kind: 7 }))
  for (const z of [ROAD_Z[0] - 0.06, ROAD_Z[1] + 0.06]) all.add(solid(new BoxGeometry(46, 0.07, 0.12).translate(0, -0.1, z), '#d9cdb4'))

  const map = carpet()
  map.wrapS = RepeatWrapping
  map.repeat.set(9, 1)
  const lane = quiet(new Mesh(new PlaneGeometry(46, ROAD_Z[1] - ROAD_Z[0]).rotateX(-PI / 2).translate(0, -0.1, ROAD), matter({ map, roughness: 0.85 }, { packed: false, ground: true })))
  lane.receiveShadow = true
  kit.layer('carpet').add(lane, flat(rect(-0.8, 0.8, ROAD_Z[0] - 1.2, ROAD_Z[0]), -0.1, '#a81a14', { rough: 0.9 }))

  const [red, gold] = [tray(BEND - 0.12, BEND + 1.62, -0.125, -0.06, TIP_Z + 1.5), tray(BEND - 0.06, BEND + 1.56, -0.06, -0.02, TIP_Z + 1.5)]
  for (const [shape, color, look] of [[red, '#a3130f', { rough: 0.35 }], [gold, '#e8b04a', { rough: 0.32, metal: 0.75 }]] as const) {
    const mesh = quiet(new Mesh(tinted(shape, color, look), STILL))
    mesh.receiveShadow = true
    all.add(mesh)
  }
  const { x, z } = STAND
  all.add(
    solid(new BoxGeometry(1.74, 0.15, 1.36).translate(x, -0.055, z), '#a3130f', { rough: 0.4 }),
    solid(new BoxGeometry(1.5, 0.17, 1.14).translate(x, -0.05, z), '#e8b04a', { rough: 0.35, metal: 0.7 }),
    solid(new BoxGeometry(1.38, 0.18, 1.02).translate(x, -0.048, z), '#c8281e'),
  )
}
