import { BufferGeometry, Float32BufferAttribute } from 'three'
import { rayTo } from './shore'

const RAYS = 264
const TAU = Math.PI * 2
/** Bán kính của một vòng ở mỗi góc. */
export type Ring = (angle: number) => number

export const circle = (r: number): Ring => () => r
export const square = (half: number): Ring => (a) => half / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
/** Vòng ôm theo bờ, cách bờ `d`. Nhiều lưới dùng chung một vòng nên nhớ lại. */
const known = new Map<number, Map<number, number>>()
export const along = (d: number): Ring => {
  const row = known.get(d) ?? new Map<number, number>()
  known.set(d, row)
  return (a) => {
    let r = row.get(a)
    if (r === undefined) row.set(a, (r = rayTo(a, d)))
    return r
  }
}

/** Lưới nối các vòng từ trong ra ngoài. */
export function ringMesh(rings: readonly Ring[], height: (x: number, z: number, ring: number) => number): BufferGeometry {
  const position: number[] = []
  const index: number[] = []
  rings.forEach((ring, j) => {
    for (let i = 0; i <= RAYS; i++) {
      const a = (i / RAYS) * TAU
      const r = ring(a)
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      position.push(x, height(x, z, j), z)
      if (j === 0 || i === RAYS) continue
      const inner = (j - 1) * (RAYS + 1) + i
      const outer = inner + RAYS + 1
      index.push(inner, inner + 1, outer, inner + 1, outer + 1, outer)
    }
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}
