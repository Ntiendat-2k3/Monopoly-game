import { readFileSync } from 'node:fs'
import { expect } from '@playwright/test'

type Gltf = {
  meshes: { primitives: { indices: number; material: number; attributes: { POSITION: number } }[] }[]
  materials: { name: string }[]
  accessors: { count: number; min?: number[]; max?: number[] }[]
}

/** Khối JSON của GLB nằm ngay sau phần đầu 12 byte và 8 byte đầu khối. */
function readGlb(path: string): Gltf {
  const bytes = readFileSync(path)
  return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'))
}

/** Quy ước chung của mọi mẫu: một mesh, ba vật liệu, đáy ở 0, gốc giữa đế, không quá `maxTriangles`. Trả về bề rộng và sâu. */
export function checkModel(path: string, maxTriangles: number): { width: number; depth: number; height: number } {
  const gltf = readGlb(path)
  expect(gltf.meshes, path).toHaveLength(1)
  const parts = gltf.meshes[0]!.primitives
  expect(parts.map((p) => gltf.materials[p.material]!.name).sort(), path).toEqual(['Palette', 'Pulse', 'Signal'])
  const triangles = parts.reduce((sum, p) => sum + gltf.accessors[p.indices]!.count / 3, 0)
  expect(triangles, path).toBeLessThanOrEqual(maxTriangles)
  const boxes = parts.map((p) => gltf.accessors[p.attributes.POSITION]!)
  const min = [0, 1, 2].map((i) => Math.min(...boxes.map((b) => b.min![i]!)))
  const max = [0, 1, 2].map((i) => Math.max(...boxes.map((b) => b.max![i]!)))
  expect(min[1], path).toBeCloseTo(0, 3)
  expect(Math.abs(max[0]! + min[0]!) / 2, path).toBeLessThanOrEqual(0.05)
  expect(Math.abs(max[2]! + min[2]!) / 2, path).toBeLessThanOrEqual(0.05)
  return { width: max[0]! - min[0]!, depth: max[2]! - min[2]!, height: max[1]! }
}
