import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { placeBuildings } from '../src/board/placement'
import { checkModel } from './glb'

const DIR = fileURLToPath(new URL('../src/assets/models/buildings/', import.meta.url))
const DISTRICTS = ['ben-cap', 'cho-tin-hieu', 'khu-chuyen-tiep', 'pho-bi-danh', 'thuong-tang']

test('CN-16/AC-01: mỗi khu một NODE và một HOTEL, đúng ngân sách tam giác, đế và vật liệu', () => {
  expect(readdirSync(DIR).sort()).toEqual(DISTRICTS.flatMap((d) => [`${d}-hotel.glb`, `${d}-node.glb`]))
  for (const file of readdirSync(DIR)) {
    const { width, depth } = checkModel(DIR + file, file.endsWith('node.glb') ? 1200 : 5000)
    expect(Math.abs(width - 2.4), file).toBeLessThanOrEqual(0.1)
    expect(Math.abs(depth - 2.04), file).toBeLessThanOrEqual(0.1)
  }
})

test('CN-16/AC-02: nhà đúng khu, đúng số, không chồng nhau; cấp 5 chỉ còn một khách sạn', () => {
  const placed = placeBuildings({ 1: 3, 8: 4, 10: 5 })
  const at = (tile: number) => placed.filter((b) => b.tile === tile)
  expect(at(1).map((b) => [b.district, b.kind, b.key])).toEqual([
    ['cho-tin-hieu', 'node', '1:0'],
    ['cho-tin-hieu', 'node', '1:1'],
    ['cho-tin-hieu', 'node', '1:2'],
  ])
  const four = at(8)
  expect(four.map((b) => [b.district, b.kind])).toEqual(Array(4).fill(['pho-bi-danh', 'node']))
  for (const [i, a] of four.entries())
    for (const b of four.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2.4 * a.scale)
  expect(at(10).map((b) => [b.district, b.kind])).toEqual([['ben-cap', 'hotel']])
})
