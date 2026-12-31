import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BOARD, RIFTS, SKY_TILES, pathOf } from '@benden/rules'
import { LOTUS_Y, OWNER_BADGE_RADIUS, ownerBadgePlacement, placeNow, split, tilePlacement, tokenPlacement, widthAt } from './layout'
import { placeBuildings } from './placement'

const box = (id: number) => {
  const p = placeNow(id)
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

describe('CN-39/AC-18: đảo vỡ bốn, thêm tám ô ở khe', () => {
  afterEach(() => Object.assign(split, { on: false, rafts: false }))
  const all = [...BOARD, ...RIFTS].map((t) => t.id)

  it.each([['mảnh dạt ra', false], ['bè ngoài mép, cho bộ hình cũ', true]])('CN-39/AC-18: 48 ô không chồng nhau (%s)', (_, rafts) => {
    Object.assign(split, { on: true, rafts })
    const boxes = all.map((id) => ({ id, ...box(id) }))
    boxes.forEach((a, i) =>
      boxes.slice(i + 1).forEach((b) => {
        const overlap = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1e-6 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 1e-6
        expect(overlap, `ô ${a.id} và ${b.id}`).toBe(false)
      }),
    )
  })

  it('CN-39/AC-18: ô khe nằm giữa hai ô hai bên theo chiều đi, quân đứng trên đúng ô', () => {
    split.on = true
    const path = pathOf('broken')
    for (const { id } of RIFTS) {
      const i = path.indexOf(id)
      const near = [path[i - 1]!, path[(i + 1) % path.length]!].map((n) => placeNow(n))
      const p = placeNow(id)
      for (const n of near) expect(Math.hypot(n.x - p.x, n.z - p.z), `ô ${id}`).toBeCloseTo(1)
    }
    for (const id of all)
      for (const slot of [0, 1, 2, 3]) {
        const at = tokenPlacement(id, slot, 4)
        const b = box(id)
        expect(at.x > b.x0 && at.x < b.x1 && at.z > b.z0 && at.z < b.z1, `quân ở ô ${id}`).toBe(true)
      }
  })
})

describe('CN-41/AC-18: đảo bay, tám ô mây và mười hai ô sen', () => {
  afterEach(() => Object.assign(split, { on: false, rafts: false, sky: false, part: 1 }))
  /** Bốn góc của ô, thu vào một chút để chạm mép không tính là đè. */
  const corners = (id: number) => {
    const p = placeNow(id)
    const [c, s] = [Math.cos(p.rotation), Math.sin(p.rotation)]
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
      const [a, o] = [i! * (p.width / 2 - 1e-3), j! * (p.depth / 2 - 1e-3)]
      return [p.x + a * c + o * s, p.z - a * s + o * c] as const
    })
  }
  /** Hai hình chữ nhật xoay tuỳ ý có đè nhau không: tìm một trục tách được chúng. */
  const overlaps = (a: number, b: number) => {
    const [pa, pb] = [corners(a), corners(b)]
    return [placeNow(a).rotation, placeNow(b).rotation]
      .flatMap((r) => [[Math.cos(r), -Math.sin(r)], [Math.sin(r), Math.cos(r)]])
      .every(([x, z]) => {
        const [sa, sb] = [pa, pb].map((ps) => ps.map((p) => p[0] * x! + p[1] * z!))
        return Math.max(...sa!) > Math.min(...sb!) && Math.max(...sb!) > Math.min(...sa!)
      })
  }

  it.each([['góc rời ra', false], ['bộ hình cũ, góc đứng yên', true]])('CN-41/AC-18: không ô nào đè nhau (%s)', (_, rafts) => {
    Object.assign(split, { sky: true, rafts })
    const all = [...BOARD, ...SKY_TILES].map((t) => t.id)
    all.forEach((a, i) =>
      all.slice(i + 1).forEach((b) => {
        // Vòng sen nằm trên cao, không cùng mặt với các ô khác.
        if ((placeNow(a).y ?? 0) !== (placeNow(b).y ?? 0)) return
        expect(overlaps(a, b), `ô ${a} và ${b}`).toBe(false)
      }),
    )
  })

  it('CN-41/AC-18: đi theo đường thì ô kế tiếp ở gần; góc đang rời ra dở thì ô chỉ dời một phần', () => {
    split.sky = true
    const path = pathOf('sky')
    path.forEach((id, i) => {
      const [a, b] = [placeNow(id), placeNow(path[(i + 1) % path.length]!)]
      expect(Math.hypot(a.x - b.x, a.z - b.z), `ô ${id}`).toBeLessThan(3)
    })
    const far = placeNow(0).x
    split.part = 0.5
    expect(placeNow(0).x).toBeCloseTo((far + tilePlacement(0).x) / 2)
  })

  it('CN-41/AC-18: quân đứng đúng trên ô, đúng độ cao của ô', () => {
    split.sky = true
    for (const { id, kind } of SKY_TILES)
      for (const [slot, count] of [[0, 1], [0, 4], [1, 4], [2, 4], [3, 4]] as const) {
        const [at, p] = [tokenPlacement(id, slot, count), placeNow(id)]
        const [dx, dz] = [at.x - p.x, at.z - p.z]
        const [along, out] = [dx * Math.cos(p.rotation) - dz * Math.sin(p.rotation), dx * Math.sin(p.rotation) + dz * Math.cos(p.rotation)]
        expect(Math.abs(along) < p.width / 2 && Math.abs(out) < p.depth / 2, `quân ở ô ${id}`).toBe(true)
        expect(at.y ?? 0).toBe(kind === 'lotus' ? LOTUS_Y : 0)
      }
  })
})

describe('CN-42/AC-14: bàn chữ U', () => {
  beforeEach(() => Object.assign(split, { tet: true }))
  afterEach(() => Object.assign(split, { tet: false }))
  type Point = readonly [number, number]
  /** Bốn góc thật của ô: ô ở đáy cong là hình thang. */
  const corners = (id: number): Point[] => {
    const p = placeNow(id)
    const [c, s, o] = [Math.cos(p.rotation), Math.sin(p.rotation), p.depth / 2]
    return ([[-1, -o], [1, -o], [1, o], [-1, o]] as const).map(([side, out]) => {
      const along = (side * widthAt(p, out)) / 2
      return [p.x + along * c + out * s, p.z - along * s + out * c]
    })
  }
  const edges = (shape: Point[]) => shape.map((a, i) => [a, shape[(i + 1) % shape.length]!] as const)
  /** Hai đa giác lồi không đè nhau khi có một cạnh của hình này để hình kia nằm hẳn bên ngoài. */
  const apart = (a: Point[], b: Point[]) =>
    edges(a).some(([p, q]) => {
      const side = (x: Point) => (q[0] - p[0]) * (x[1] - p[1]) - (q[1] - p[1]) * (x[0] - p[0])
      const inside = Math.sign(a.reduce((sum, x) => sum + side(x), 0))
      return b.every((x) => side(x) * inside < 1e-6)
    })
  const holds = (id: number, x: number, z: number, margin = 0) => {
    const p = placeNow(id)
    const [dx, dz] = [x - p.x, z - p.z]
    const along = dx * Math.cos(p.rotation) - dz * Math.sin(p.rotation)
    const out = dx * Math.sin(p.rotation) + dz * Math.cos(p.rotation)
    return Math.abs(out) + margin < p.depth / 2 && Math.abs(along) + margin < widthAt(p, out) / 2
  }

  it('CN-42/AC-14: 40 ô không đè nhau, hai đầu ở phía đình, giữa hai đầu trống', () => {
    const shapes = BOARD.map((t) => corners(t.id))
    shapes.forEach((a, i) => shapes.slice(i + 1).forEach((b, j) => expect(apart(a, b) || apart(b, a), `ô ${i} và ${i + 1 + j}`).toBe(true)))
    const at = BOARD.map((t) => placeNow(t.id))
    at.forEach((p, id) => {
      if (id <= 13) expect(p.x, `ô ${id}`).toBeGreaterThan(4)
      else if (id >= 27) expect(p.x, `ô ${id}`).toBeLessThan(-4)
      else expect(p.z, `ô ${id}`).toBeGreaterThan(5.2)
      expect(Math.abs(p.x) < 4 && p.z < -2.8, `ô ${id} nằm trên lối vào sân`).toBe(false)
    })
    expect(Math.min(...at.slice(0, 14).map((p) => p.z))).toBe(at[0]!.z)
    expect(Math.min(...at.slice(27).map((p) => p.z))).toBe(at[39]!.z)
    // Đi theo đường thì ô kế tiếp ở sát bên, chỉ trừ chặng qua đường trước đình.
    at.slice(1).forEach((p, i) => expect(Math.hypot(p.x - at[i]!.x, p.z - at[i]!.z), `ô ${i} sang ${i + 1}`).toBeLessThan(1.6))
  })

  it('CN-42/AC-14: quân, nhà, huy hiệu nằm trong đúng ô', () => {
    for (const { id, kind } of BOARD) {
      for (const [slot, count] of [[0, 1], [0, 4], [1, 4], [2, 4], [3, 4]] as const) {
        const { x, z } = tokenPlacement(id, slot, count)
        expect(holds(id, x, z), `quân ${slot} ở ô ${id}`).toBe(true)
      }
      const badge = ownerBadgePlacement(id)
      expect(holds(id, badge.x, badge.z, OWNER_BADGE_RADIUS), `huy hiệu ô ${id}`).toBe(true)
      if (kind !== 'lot') continue
      for (const level of [4, 5]) for (const b of placeBuildings({ [id]: level })) expect(holds(id, b.x, b.z, 0.2), `nhà cấp ${level} ở ô ${id}`).toBe(true)
    }
  })

  it('CN-42/AC-14: tắt Tết thì bàn vuông như cũ', () => {
    split.tet = false
    expect(tilePlacement(0)).toMatchObject({ x: 5.25, z: 5.25, width: 1.5 })
  })
})
