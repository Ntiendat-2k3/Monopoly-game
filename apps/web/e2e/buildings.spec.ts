import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { STRIP_DEPTH, TILE_DEPTH, tilePlacement } from '../src/board/layout'
import { houseShift, placeBuildings } from '../src/board/placement'
import { BOARD, DISTRICTS } from '@benden/rules'
import { checkModel } from './glb'

const DIR = fileURLToPath(new URL('../src/assets/models/nha/', import.meta.url))
const LOTS = BOARD.filter((t) => t.kind === 'lot').map((t) => t.id)

/** Nhà con rộng nhất kể cả mái, theo đơn vị của mẫu. */
const HOUSE = { width: 2.04, depth: 2.33 }

test('CN-16/AC-01: tám mẫu nhà con theo khu, 22 khách sạn theo ô, đúng ngân sách tam giác, đế và vật liệu', () => {
  expect(LOTS).toHaveLength(22)
  expect(readdirSync(DIR).sort()).toEqual([...DISTRICTS.map((d) => `con-${d}.glb`), ...LOTS.map((t) => `${t}-5.glb`)].sort())
  for (const district of DISTRICTS) {
    const { width, depth } = checkModel(`${DIR}con-${district}.glb`, 200)
    expect(width, district).toBeLessThanOrEqual(HOUSE.width + 0.001)
    expect(depth, district).toBeLessThanOrEqual(HOUSE.depth + 0.001)
  }
  for (const tile of LOTS) {
    const { width, depth } = checkModel(`${DIR}${tile}-5.glb`, 1600)
    expect(Math.abs(width - 2.4), `ô ${tile}`).toBeLessThanOrEqual(0.1)
    expect(Math.abs(depth - 2.04), `ô ${tile}`).toBeLessThanOrEqual(0.1)
  }
})

test('CN-16/AC-02: ô có 1–4 nhà con cạnh nhau trên dải màu, cấp 5 là một khách sạn; không chồng ô bên', () => {
  const placed = placeBuildings({ 1: 3, 9: 4, 14: 5, 11: 0 })
  expect(placed.map((b) => [b.tile, b.district, b.level, b.key])).toEqual([
    [1, 'xom-cuoi-thang', 3, '1:houses'],
    [9, 'pho-an-vat', 4, '9:houses'],
    [14, 'khu-cong-so', 5, '14:hotel'],
  ])
  const four = placeBuildings(Object.fromEntries(LOTS.map((id) => [id, 4])))
  const house = HOUSE.width * four[0]!.scale
  for (const count of [1, 2, 3, 4]) {
    const spots = Array.from({ length: count }, (_, i) => houseShift(i, count))
    // Cân giữa ô, nằm trọn trong ô, giữa hai nhà có khe.
    expect(spots.reduce((a, b) => a + b, 0)).toBeCloseTo(0)
    expect(spots.at(-1)! + house / 2).toBeLessThanOrEqual(0.47)
    for (let i = 1; i < count; i++) expect(spots[i]! - spots[i - 1]!).toBeGreaterThan(house + 0.02)
  }
  // Đứng trong dải màu, mái chìa ra không quá 0,05: tên và giá còn nguyên.
  const middle = Math.abs(four[0]!.z - tilePlacement(four[0]!.tile).z)
  expect(middle - (HOUSE.depth / 2) * four[0]!.scale).toBeGreaterThan(TILE_DEPTH / 2 - STRIP_DEPTH - 0.05)

  const wide = { house: houseShift(3, 4) * 2 + house, hotel: 2.4 * 0.24 }
  for (const level of [4, 5]) {
    const full = placeBuildings(Object.fromEntries(LOTS.map((id) => [id, level])))
    const half = (b: { yaw: number; scale: number }) => {
      const turned = Math.abs(Math.sin(b.yaw)) > 0.5
      const w = (level === 5 ? wide.hotel : wide.house) / 2
      const d = ((level === 5 ? 2.04 : HOUSE.depth) / 2) * b.scale
      return { x: turned ? d : w, z: turned ? w : d }
    }
    for (const [i, a] of full.entries())
      for (const b of full.slice(i + 1)) {
        const gap = Math.max(Math.abs(a.x - b.x) - half(a).x - half(b).x, Math.abs(a.z - b.z) - half(a).z - half(b).z)
        expect(gap, `ô ${a.tile} và ô ${b.tile}`).toBeGreaterThan(0)
      }
  }
})
