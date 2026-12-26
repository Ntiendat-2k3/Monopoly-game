import { describe, expect, it } from 'vitest'
import { blend } from './blend'
import { finishOf } from './materials'
import type { Part } from './models'
import { packModels } from './readPack.testing'

const models = await packModels()
const triangles = (parts: readonly Part[]) => parts.reduce((sum, p) => sum + p.index.length / 3, 0)
const area = (parts: readonly Part[]) => {
  let sum = 0
  for (const { position: p, index } of parts)
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i]! * 3, index[i + 1]! * 3, index[i + 2]! * 3] as const
      const u = [0, 1, 2].map((e) => p[b + e]! - p[a + e]!) as [number, number, number]
      const v = [0, 1, 2].map((e) => p[c + e]! - p[a + e]!) as [number, number, number]
      sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2
    }
  return sum
}

describe('CN-17: gộp mảnh sơn trơn', () => {
  it('CN-17/AC-25: mẫu nào cũng giữ đủ tam giác, chỉ còn nhiều nhất một mảnh sơn trơn', () => {
    for (const [name, parts] of Object.entries(models)) {
      const blended = blend(parts)
      expect(triangles(blended), name).toBe(triangles(parts))
      expect(area(blended), name).toBeCloseTo(area(parts), 3)
      expect(blended.filter((p) => p.material === 'gop' || finishOf(p.material)).length, name).toBeLessThanOrEqual(1)
    }
  })
  it('CN-17/AC-25: xe cảnh sát từ 7 lệnh vẽ còn 1, đèn đỏ đèn xanh vẫn tự sáng, kim loại vẫn bóng', () => {
    const [truck, ...rest] = blend(models.bantai!)
    expect(models.bantai).toHaveLength(7)
    expect(rest).toHaveLength(0)
    let at = 0
    for (const part of models.bantai!) {
      const finish = finishOf(part.material)!
      expect(truck!.gloss![at * 2]).toBeCloseTo(finish.roughness)
      expect(truck!.gloss![at * 2 + 1]).toBeCloseTo(finish.metalness)
      for (let e = 0; e < 3; e++) expect(truck!.glow![at * 3 + e]).toBeCloseTo(finish.glow[e]!)
      at += part.position.length / 3
    }
  })
})
