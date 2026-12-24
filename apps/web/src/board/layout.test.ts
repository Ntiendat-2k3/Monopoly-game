import { describe, expect, it } from 'vitest'
import { BOARD } from '@benden/rules'
import { tilePlacement } from './layout'

const box = (id: number) => {
  const p = tilePlacement(id)
  const turned = Math.abs(Math.sin(p.rotation)) > 0.5
  const w = (turned ? p.depth : p.width) / 2
  const d = (turned ? p.width : p.depth) / 2
  return { x0: p.x - w, x1: p.x + w, z0: p.z - d, z1: p.z + d }
}

describe('CN-26/AC-07: xếp 40 ô thành bàn 12 × 12', () => {
  it('CN-26/AC-07: góc 1,5 × 1,5, ô cạnh 1 × 1,5, vừa khít bàn 12 × 12', () => {
    for (const { id } of BOARD) {
      const { width, depth } = tilePlacement(id)
      expect([id, width, depth]).toEqual([id, id % 10 === 0 ? 1.5 : 1, 1.5])
    }
    const boxes = BOARD.map((t) => box(t.id))
    expect(Math.min(...boxes.map((b) => b.x0))).toBeCloseTo(-6)
    expect(Math.max(...boxes.map((b) => b.x1))).toBeCloseTo(6)
    expect(Math.min(...boxes.map((b) => b.z0))).toBeCloseTo(-6)
    expect(Math.max(...boxes.map((b) => b.z1))).toBeCloseTo(6)
  })

  it('CN-26/AC-07: không ô nào chồng nhau', () => {
    const boxes = BOARD.map((t) => box(t.id))
    boxes.forEach((a, i) =>
      boxes.slice(i + 1).forEach((b, j) => {
        const overlap = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1e-6 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 1e-6
        expect(overlap, `ô ${i} và ${i + 1 + j}`).toBe(false)
      }),
    )
  })

  it('CN-26/AC-07: ô 00 ở góc dưới phải, đi theo chiều kim đồng hồ', () => {
    // Nhìn từ trên: +X là phải, +Z là dưới.
    expect([0, 10, 20, 30].map((id) => [Math.sign(tilePlacement(id).x), Math.sign(tilePlacement(id).z)])).toEqual([[1, 1], [-1, 1], [-1, -1], [1, -1]])
    BOARD.forEach(({ id }) => {
      const a = tilePlacement(id)
      const b = tilePlacement((id + 1) % BOARD.length)
      // Tích có hướng dương: quay theo chiều kim đồng hồ khi +Z hướng xuống.
      expect(a.x * b.z - a.z * b.x, `ô ${id}`).toBeGreaterThan(0)
    })
  })
})
