import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { placeBuildings, placeTileModels } from '../src/board/placement'
import { checkModel } from './glb'

const DIR = fileURLToPath(new URL('../src/assets/models/scenery/', import.meta.url))
const TILE_MODELS = ['dieu-chuyen', 'mat-tin-hieu', 'nhan-luong', 'pha', 'phi-ha-tang', 'phong-bi']
const LOTS = [1, 2, 4, 5, 7, 8, 10, 11, 13, 14, 16, 17, 19, 21, 23]

test('CN-18/AC-01: bảy mẫu đúng ngân sách tam giác, đế và vật liệu', () => {
  expect(readdirSync(DIR).sort()).toEqual(['ben-cang', ...TILE_MODELS].map((n) => `${n}.glb`))
  for (const name of TILE_MODELS) {
    const { width, depth } = checkModel(`${DIR}${name}.glb`, 5000)
    expect(Math.abs(width - 2.4), name).toBeLessThanOrEqual(0.1)
    expect(Math.abs(depth - 2.04), name).toBeLessThanOrEqual(0.1)
  }
  const harbor = checkModel(`${DIR}ben-cang.glb`, 5000)
  expect(harbor.width).toBeLessThanOrEqual(5)
  expect(harbor.depth).toBeLessThanOrEqual(5)
})

test('CN-18/AC-02: chín ô có đúng mẫu, chỉ phà ở ô 18 lật gương', () => {
  const placed = placeTileModels()
  expect(placed.map((p) => [p.tile, p.model])).toEqual([
    [0, 'nhan-luong'],
    [3, 'phong-bi'],
    [6, 'pha'],
    [9, 'mat-tin-hieu'],
    [12, 'phong-bi'],
    [15, 'phi-ha-tang'],
    [18, 'pha'],
    [20, 'phong-bi'],
    [22, 'dieu-chuyen'],
  ])
  expect(placed.filter((p) => p.mirrored).map((p) => p.tile)).toEqual([18])
})

test('CN-18/AC-03: mô hình ô không chồng lên khách sạn của ô bên cạnh', () => {
  const hotels = placeBuildings(Object.fromEntries(LOTS.map((id) => [id, 5])))
  expect(hotels).toHaveLength(15)
  /** Nửa cạnh chân đế theo X và Z của bàn; quay 90° thì đổi chỗ. */
  const half = (b: { yaw: number; scale: number }) => {
    const turned = Math.abs(Math.sin(b.yaw)) > 0.5
    return { x: ((turned ? 2.04 : 2.4) / 2) * b.scale, z: ((turned ? 2.4 : 2.04) / 2) * b.scale }
  }
  for (const a of placeTileModels())
    for (const b of hotels) {
      const gapX = Math.abs(a.x - b.x) - half(a).x - half(b).x
      const gapZ = Math.abs(a.z - b.z) - half(a).z - half(b).z
      expect(Math.max(gapX, gapZ), `ô ${a.tile} và khách sạn ô ${b.tile}`).toBeGreaterThanOrEqual(0)
    }
})
