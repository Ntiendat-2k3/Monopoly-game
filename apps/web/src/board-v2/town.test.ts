import { describe, expect, it } from 'vitest'
import { TILE_DEPTH } from '../board/layout'
import { ROAD, ROAD_WIDTH } from '../board/ride'
import { MATERIALS } from './materials'
import { packModels } from './readPack.testing'
import { landHeight, shore } from './shore'
import { BOATS, CARS, town } from './townLayout'

const models = await packModels()

const layout = town()
const plants = [...layout.palms, ...layout.trees, ...layout.grass, ...layout.flowers, ...layout.bushes]

describe('CN-30: thị trấn', () => {
  it('CN-30/AC-01: gói có đủ mẫu và vật liệu mà cảnh dùng', () => {
    const used = [...layout.still.map((p) => p.model), ...BOATS.map((b) => b.model), ...CARS.map(([m]) => m), 'duquay', 'cabin', 'dua_nhe', 'cay0_than', 'co', 'hoa', 'bui']
    for (const name of new Set(used)) {
      expect(models[name], name).toBeDefined()
      for (const part of models[name]!) {
        expect(MATERIALS, `${name}: ${part.material}`).toContain(part.material)
        expect(Math.max(...part.index), name).toBeLessThan(part.position.length / 3)
      }
    }
  })

  it('CN-30/AC-02: không có gì đứng trên hàng ô hay giữa đường nhựa', () => {
    // Hàng ô: từ mép trong tới mép ngoài.
    const outer = 5.25 + TILE_DEPTH / 2
    for (const p of [...layout.still, ...plants]) {
      const edge = Math.max(Math.abs(p.x), Math.abs(p.z))
      const name = 'model' in p ? p.model : 'cây'
      expect(edge > ROAD - ROAD_WIDTH / 2 && edge < outer - 0.02, `${name} ở ${p.x.toFixed(2)}; ${p.z.toFixed(2)}`).toBe(false)
    }
  })

  it('CN-30/AC-02: cây đứng trên cạn, thuyền ở dưới nước, đá nằm sát mặt đất', () => {
    for (const p of plants) expect(shore(p.x, p.z)).toBeLessThan(-0.3)
    for (const b of BOATS) expect(shore(b.x, b.z)).toBeGreaterThan(0.2)
    for (const p of layout.still.filter((s) => s.model.startsWith('da'))) if (p.size < 0.25) expect(p.y).toBeLessThanOrEqual(landHeight(shore(p.x, p.z)) + 0.01)
  })
})

it('lá sen và bụi cây ngửa mặt lên trời để bắt nắng', () => {
  for (const name of ['sen', 'bui']) {
    const { normal } = models[name]!.find((p) => p.material === 'cay')!
    const up = Array.from({ length: normal.length / 3 }, (_, i) => normal[i * 3 + 1]!)
    expect(up.filter((y) => y > 0).length, name).toBeGreaterThan(up.length * 0.8)
  }
})
