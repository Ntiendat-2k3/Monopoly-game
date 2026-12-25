import { describe, expect, it } from 'vitest'
import { BOARD, MAX_HOUSES_PER_LOT } from '@benden/rules'
import { TILE_DEPTH, tilePlacement } from '../board/layout'
import { houseShift } from '../board/placement'
import { HOUSE_MODELS, HOUSE_SIZE, LOTS, MOST_HOUSES, houseModel } from './homes'
import { MATERIALS } from './materials'
import { footprint, packModels, triangles } from './readPack.testing'
import { tileModels } from './tileLayout'

const models = await packModels()

describe('CN-31: nhà và mô hình ở ô', () => {
  it('CN-31/AC-01: đủ mẫu, vật liệu, và số tam giác trong trần', () => {
    for (const name of new Set([...HOUSE_MODELS, 'khachsan', 'bantai', ...tileModels().map((p) => p.model)])) {
      expect(models[name], name).toBeDefined()
      for (const part of models[name]!) expect(MATERIALS, name).toContain(part.material)
    }
    for (const name of HOUSE_MODELS) expect(triangles(models[name]!), name).toBeLessThanOrEqual(500)
    expect(triangles(models.khachsan!)).toBeLessThanOrEqual(2600)
  })

  it('CN-31/AC-02: mỗi ô không phải đất có mô hình, nằm gọn trong ô, chừa tên và giá', () => {
    const put = tileModels()
    for (const tile of BOARD.filter((t) => t.kind !== 'lot')) {
      const p = tilePlacement(tile.id)
      const corner = tile.id % 10 === 0
      const own = put.filter((m) => Math.abs(m.x - p.x) < TILE_DEPTH / 2 && Math.abs(m.z - p.z) < TILE_DEPTH / 2 && Math.hypot(m.x - p.x, m.z - p.z) < 0.7)
      expect(own.length, tile.name).toBeGreaterThan(0)
      for (const m of own) {
        // Về hệ của ô: x dọc theo ô, z hướng ra ngoài bàn.
        const [x0, x1, z0, z1] = footprint(models[m.model]!, m.turn - p.rotation, m.size)
        const [dx, dz] = [m.x - p.x, m.z - p.z]
        const along = dx * Math.cos(p.rotation) - dz * Math.sin(p.rotation)
        const out = dx * Math.sin(p.rotation) + dz * Math.cos(p.rotation)
        const half = p.width / 2
        expect(along + x0, `${tile.name} ${m.model}`).toBeGreaterThanOrEqual(-half)
        expect(along + x1, `${tile.name} ${m.model}`).toBeLessThanOrEqual(half)
        expect(out + z0, `${tile.name} ${m.model}`).toBeGreaterThanOrEqual(-TILE_DEPTH / 2)
        expect(out + z1, `${tile.name} ${m.model}`).toBeLessThanOrEqual(corner ? TILE_DEPTH / 2 : 0)
      }
    }
  })

  it('CN-31/AC-03: bàn đầy nhà vẫn đủ chỗ vẽ, nhà cạnh nhau khác mẫu, bốn nhà vừa bề ngang ô', () => {
    const used = HOUSE_MODELS.map(() => 0)
    for (const tile of LOTS)
      for (let i = 0; i < MAX_HOUSES_PER_LOT; i++) {
        const k = houseModel(tile, i)
        used[k]!++
        if (i > 0) expect(k).not.toBe(houseModel(tile, i - 1))
      }
    expect(used.reduce((a, b) => a + b)).toBe(88)
    expect(MOST_HOUSES).toBe(Math.max(...used))
    for (const name of HOUSE_MODELS) {
      const [x0, x1] = footprint(models[name]!, 0, HOUSE_SIZE)
      expect(Math.max(-x0, x1) + houseShift(MAX_HOUSES_PER_LOT - 1, MAX_HOUSES_PER_LOT), name).toBeLessThanOrEqual(0.5)
    }
  })
})
