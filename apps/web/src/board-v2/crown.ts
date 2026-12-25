import { Vector3 } from 'three'
import type { Part } from './models'
import { dice } from './townLayout'

/** Các khối lá của tán cây: x, y, z, bán kính. */
const CLUMPS = [[0, 0.74, 0, 0.27], [0.2, 0.62, 0.06, 0.2], [-0.19, 0.64, 0.1, 0.21], [0.03, 0.6, -0.2, 0.2], [0.05, 0.6, 0.21, 0.19], [-0.14, 0.58, -0.13, 0.17], [0.05, 0.9, 0.02, 0.17]] as const
const LEAVES = 58

/** Tán cây dựng từng chiếc lá gập đôi; pháp tuyến hướng ra ngoài để cả tán bắt nắng như một khối. */
export function crown(): Part {
  const next = dice(17)
  const position: number[] = []
  const normal: number[] = []
  const color: number[] = []
  const index: number[] = []
  const [out, along, side, at, q] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()]
  for (const [x, y, z, r] of CLUMPS)
    for (let k = 0; k < LEAVES; k++) {
      out.set(next() * 2 - 1, next() * 2 - 0.75, next() * 2 - 1).normalize()
      const far = 0.72 + 0.3 * next()
      at.set(x, y, z).addScaledVector(out, r * far)
      along.set(next() - 0.5, next() - 0.8, next() - 0.5).addScaledVector(out, 0.5).normalize()
      side.crossVectors(along, out).normalize()
      const long = 0.05 + 0.035 * next()
      const wide = long * 0.55
      const light = (0.35 + 0.65 * ((out.y + 1) / 2)) * (0.6 + (0.4 * (far - 0.72)) / 0.3) * (0.8 + 0.4 * next())
      const first = position.length / 3
      for (const [e, g, lift] of [[-1, 0, 0], [0, 1, 0.3], [1, 0, 0], [0, -1, 0.3]] as const) {
        q.copy(at).addScaledVector(along, e * long).addScaledVector(side, g * wide).addScaledVector(out, lift * wide).toArray(position, position.length)
        q.copy(out).addScaledVector(side, g * 0.35)
        q.y += 0.25
        q.normalize().toArray(normal, normal.length)
        color.push(0.085 * light, 0.215 * light, 0.03 * light)
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3)
    }
  return {
    material: 'tan',
    position: new Float32Array(position),
    normal: new Float32Array(normal),
    uv: new Float32Array((position.length / 3) * 2),
    color: new Float32Array(color),
    index: new Uint16Array(index),
  }
}
