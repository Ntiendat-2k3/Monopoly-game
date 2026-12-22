import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { placeBuildings } from '../src/board/placement'

const DIR = fileURLToPath(new URL('../src/assets/models/buildings/', import.meta.url))
const DISTRICTS = ['ben-cap', 'cho-tin-hieu', 'khu-chuyen-tiep', 'pho-bi-danh', 'thuong-tang']

type Gltf = {
  meshes: { primitives: { indices: number; material: number; attributes: { POSITION: number } }[] }[]
  materials: { name: string }[]
  accessors: { count: number; min?: number[]; max?: number[] }[]
}

/** Khối JSON của GLB nằm ngay sau phần đầu 12 byte và 8 byte đầu khối. */
function readGlb(file: string): Gltf {
  const bytes = readFileSync(DIR + file)
  return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'))
}

test('CN-16/AC-01: mỗi khu một NODE và một HOTEL, đúng ngân sách tam giác, đế và vật liệu', () => {
  expect(readdirSync(DIR).sort()).toEqual(DISTRICTS.flatMap((d) => [`${d}-hotel.glb`, `${d}-node.glb`]))
  for (const file of readdirSync(DIR)) {
    const gltf = readGlb(file)
    expect(gltf.meshes, file).toHaveLength(1)
    const parts = gltf.meshes[0]!.primitives
    expect(parts.map((p) => gltf.materials[p.material]!.name).sort(), file).toEqual(['Palette', 'Pulse', 'Signal'])
    const triangles = parts.reduce((sum, p) => sum + gltf.accessors[p.indices]!.count / 3, 0)
    expect(triangles, file).toBeLessThanOrEqual(file.endsWith('node.glb') ? 1200 : 5000)
    const boxes = parts.map((p) => gltf.accessors[p.attributes.POSITION]!)
    const min = [0, 1, 2].map((i) => Math.min(...boxes.map((b) => b.min![i]!)))
    const max = [0, 1, 2].map((i) => Math.max(...boxes.map((b) => b.max![i]!)))
    expect(min[1], file).toBeCloseTo(0, 3)
    expect(Math.abs(max[0]! - min[0]! - 2.4), file).toBeLessThanOrEqual(0.1)
    expect(Math.abs(max[2]! - min[2]! - 2.04), file).toBeLessThanOrEqual(0.1)
    expect(Math.abs(max[0]! + min[0]!) / 2, file).toBeLessThanOrEqual(0.05)
    expect(Math.abs(max[2]! + min[2]!) / 2, file).toBeLessThanOrEqual(0.05)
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
