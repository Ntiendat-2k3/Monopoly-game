import { describe, expect, it } from 'vitest'
import dragonPack from '../assets/v2/rong.bin?inline'
import { LAP_LENGTH, LENGTH, LIGHTHOUSE, createSwim, girth, lapAt } from './dragonSwim'
import { dragonShapes } from './dragonShape'
import { bytes, packModels } from './readPack.testing'
import { WATER_Y, shore } from './shore'
import { BOATS } from './townLayout'

const half = () => 0.5
const at = { x: 0, y: 0, z: 0 }
const run = (swim: ReturnType<typeof createSwim>, seconds: number, each?: (t: number) => void) => {
  for (let i = 1; i <= seconds * 30; i++) {
    swim.step(1 / 30)
    each?.(i / 30)
  }
}
const head = (swim: ReturnType<typeof createSwim>) => {
  swim.place(-0.6, at)
  return { ...at }
}

describe('CN-32: rồng', () => {
  it('CN-32/AC-01: đường bơi cách bờ, đảo nhỏ và thuyền, nối liền hai đầu', () => {
    for (let p = 0; p < LAP_LENGTH; p += 0.2) {
      lapAt(p, at)
      // Thân to nhất 0,5, lắc ngang thêm 0,5.
      expect(shore(at.x, at.z), `${at.x.toFixed(1)}; ${at.z.toFixed(1)}`).toBeGreaterThan(1.1)
      for (const b of BOATS) expect(Math.hypot(at.x - b.x, at.z - b.z), b.model).toBeGreaterThan(1.1)
    }
    const end = { x: 0, y: 0, z: 0 }
    lapAt(0, at)
    lapAt(LAP_LENGTH - 0.001, end)
    expect(Math.hypot(at.x - end.x, at.z - end.z)).toBeLessThan(0.01)
    expect(girth(LENGTH)).toBeLessThan(0.06)
  })

  it('CN-32/AC-02: lúc vắng lúc lượn, thân vừa nổi vừa chìm, không giật cục', () => {
    const swim = createSwim(half)
    let shown = 0
    let mixed = 0
    let before: typeof at | null = null
    run(swim, 600, () => {
      if (!swim.state.visible) return void (before = null)
      shown++
      const heights = Array.from({ length: 30 }, (_, i) => {
        swim.place(i, at)
        return at.y - WATER_Y
      })
      if (heights.some((h) => h > 0.15) && heights.some((h) => h < -0.5)) mixed++
      const now = head(swim)
      if (before) expect(Math.hypot(now.x - before.x, now.y - before.y, now.z - before.z)).toBeLessThan(0.25)
      before = now
    })
    expect(shown / 18_000).toBeGreaterThan(0.35)
    expect(shown / 18_000).toBeLessThan(0.8)
    expect(mixed / shown).toBeGreaterThan(0.7)
  })

  it('CN-32/AC-04: có khách sạn thì trồi lên trong 2 giây ở chỗ nhìn thấy, dù đang vắng hay đang lượn', () => {
    for (const wait of [1, 20, 40]) {
      for (const portrait of [true, false]) {
        const swim = createSwim(half)
        run(swim, wait)
        swim.roar(portrait)
        run(swim, 2)
        const h = head(swim)
        expect(h.y - WATER_Y, `chờ ${wait}`).toBeGreaterThan(1)
        expect(h.z).toBeLessThan(-7)
        expect(swim.state.jaw).toBeGreaterThan(0.4)
      }
    }
  })

  it('CN-32/AC-04: có người cháy túi thì lặn mất', () => {
    const swim = createSwim(half)
    run(swim, 25)
    expect(swim.state.visible).toBe(true)
    swim.dive()
    run(swim, 2)
    expect(swim.state.visible).toBe(false)
    run(swim, 10)
    expect(swim.state.visible).toBe(false)
  })

  it('CN-32/AC-04: hết ván thì quấn hải đăng, đầu cao hơn ngọn đèn, ván mới thì buông ra', () => {
    const swim = createSwim(half)
    run(swim, 25)
    swim.coil()
    run(swim, 5.5)
    const h = head(swim)
    expect(h.y).toBeGreaterThan(LIGHTHOUSE.top)
    expect(Math.hypot(h.x - LIGHTHOUSE.x, h.z - LIGHTHOUSE.z)).toBeLessThan(2.6)
    // Thân không xuyên qua tháp.
    for (let s = 1; s < 14; s += 0.25) {
      swim.place(s, at)
      expect(Math.hypot(at.x - LIGHTHOUSE.x, at.z - LIGHTHOUSE.z)).toBeGreaterThan(girth(s) + 0.3)
    }
    swim.calm()
    run(swim, 2)
    expect(swim.state.visible).toBe(false)
  })

  it('CN-32/AC-05: gói có đủ đầu, hàm, chân; cả con trong trần tam giác', async () => {
    const models = await packModels(dragonPack)
    expect(Object.keys(models).sort()).toEqual(['chan', 'dau', 'ham'])
    const shapes = await dragonShapes(models)
    const triangles = Object.values(shapes).reduce((sum, g) => sum + g.index!.count / 3, 0)
    expect(triangles).toBeLessThan(60_000)
    expect(bytes(dragonPack).byteLength).toBeLessThan(900 * 1024)
    for (const g of Object.values(shapes)) for (const name of ['position', 'normal']) expect(Array.from(g.attributes[name]!.array).every(Number.isFinite), name).toBe(true)
  })
})

describe('CN-37: rồng giữa hồ', () => {
  it('CN-37/AC-08: trồi lên giữa hồ trong 2,5 giây, đầu cao hơn cốc, phun nước rồi lặn hẳn; quắp tiền thì không có nước', () => {
    for (const wait of [1, 20, 40])
      for (const kind of ['spray', 'snatch'] as const) {
        const swim = createSwim(half)
        run(swim, wait)
        swim.fountain(kind)
        let top = 0
        let wet = 0
        let before: typeof at | null = null
        run(swim, 9, (t) => {
          if (swim.state.mode !== 'lake') return void (before = null)
          const now = head(swim)
          if (t < 2.7) top = Math.max(top, now.y)
          wet = Math.max(wet, swim.state.spray)
          // Không ra khỏi hồ, không giật cục.
          expect(Math.hypot(now.x, now.z)).toBeLessThan(3.4)
          if (before && swim.state.visible) expect(Math.hypot(now.x - before.x, now.y - before.y, now.z - before.z)).toBeLessThan(0.4)
          before = now
        })
        expect(top, `${wait} ${kind}`).toBeGreaterThan(2)
        expect(wet > 0.9).toBe(kind === 'spray')
        expect(swim.state.mode).not.toBe('lake')
      }
  })
})
