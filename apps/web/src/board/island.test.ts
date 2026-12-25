import { describe, expect, it } from 'vitest'
import { BOARD } from '@benden/rules'
import { buildIsland, coast } from './islandShape'
import { TILE_DEPTH, onTile, tilePlacement } from './layout'

describe('CN-26/AC-25: hòn đảo mang cả bàn', () => {
  it('CN-26/AC-25: cả 40 ô nằm trên đất liền, cách mép nước ít nhất 1 đơn vị', () => {
    for (const { id } of BOARD) {
      const half = tilePlacement(id).width / 2
      for (const along of [-half, half]) {
        const p = onTile(id, along, TILE_DEPTH / 2)
        expect(coast(p.x, p.z), `ô ${id}`).toBeLessThan(-1)
      }
    }
  })
  it('CN-26/AC-25: cây cối, đồ trên bãi không lấn lên ô; đảo tối đa 16.000 tam giác', () => {
    const at = buildIsland().attributes.position!
    let over = 0
    for (let i = 0; i < at.count; i++) if (at.getY(i) > 0.05 && Math.max(Math.abs(at.getX(i)), Math.abs(at.getZ(i))) < 6) over++
    expect(over).toBe(0)
    expect(at.count / 3).toBeLessThanOrEqual(16_000)
  })
})
