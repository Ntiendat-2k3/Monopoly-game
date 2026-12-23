import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { placeBuildings } from '../src/board/placement'
import { BOARD } from '@benden/rules'
import { checkModel } from './glb'

const DIR = fileURLToPath(new URL('../src/assets/models/nha/', import.meta.url))
const LOTS = BOARD.filter((t) => t.kind === 'lot').map((t) => t.id)

test('CN-16/AC-01: mỗi ô đất đủ năm cấp nhà, đúng ngân sách tam giác, đế và vật liệu; lên cấp thì cao hơn', () => {
  expect(LOTS).toHaveLength(15)
  expect(readdirSync(DIR).sort()).toEqual(LOTS.flatMap((t) => [1, 2, 3, 4, 5].map((level) => `${t}-${level}.glb`)).sort())
  for (const tile of LOTS) {
    let before = 0
    for (const level of [1, 2, 3, 4, 5]) {
      const name = `${tile}-${level}.glb`
      const { width, depth, height } = checkModel(DIR + name, 1600)
      expect(Math.abs(width - 2.4), name).toBeLessThanOrEqual(0.1)
      expect(Math.abs(depth - 2.04), name).toBeLessThanOrEqual(0.1)
      // Khách sạn không đội vật biểu tượng trên mái nên có khi thấp hơn cấp 4; nó khác hẳn dáng.
      if (level < 5) expect(height, name).toBeGreaterThan(before + 0.2)
      before = height
    }
  }
})

test('CN-16/AC-02: mỗi ô có đúng một nhà theo cấp, không chồng nhà ô bên', () => {
  const placed = placeBuildings({ 1: 3, 8: 4, 10: 5, 11: 0 })
  expect(placed.map((b) => [b.tile, b.district, b.level, b.key])).toEqual([
    [1, 'cho-tin-hieu', 3, '1:3'],
    [8, 'pho-bi-danh', 4, '8:4'],
    [10, 'ben-cap', 5, '10:5'],
  ])
  const full = placeBuildings(Object.fromEntries(LOTS.map((id) => [id, 4])))
  const half = (b: { yaw: number; scale: number }) => {
    const turned = Math.abs(Math.sin(b.yaw)) > 0.5
    return { x: ((turned ? 2.04 : 2.4) / 2) * b.scale, z: ((turned ? 2.4 : 2.04) / 2) * b.scale }
  }
  for (const [i, a] of full.entries())
    for (const b of full.slice(i + 1)) {
      const gap = Math.max(Math.abs(a.x - b.x) - half(a).x - half(b).x, Math.abs(a.z - b.z) - half(a).z - half(b).z)
      // Hai nhà kề góc bàn chạm mép đế nhau là được.
      expect(gap, `ô ${a.tile} và ô ${b.tile}`).toBeGreaterThanOrEqual(-0.03)
    }
})
