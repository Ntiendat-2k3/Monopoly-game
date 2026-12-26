import { describe, expect, it } from 'vitest'
import dragonPack from '../assets/v2/rong.bin?inline'
import { CLIMB, COLLECT_SECONDS, DISH, DIVE, EMERGE, LAKE_SECONDS, PLUNGE, POSED, REIGN, SPLASH, leaveAt } from '../board/lake'
import { LENGTH, LIGHTHOUSE, SIZE, createSwim, girth } from './dragonSwim'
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
  it('CN-32/AC-01: thân ôm trọn vòng đảo, đầu gác trên mỏm cát, thân không chạm bờ, đảo nhỏ hay thuyền, đầu không đụng đuôi', () => {
    const swim = createSwim(half)
    run(swim, 6)
    const spots: { x: number; y: number; z: number; s: number }[] = []
    let turned = 0
    for (let s = -1; s < LENGTH; s += 0.1) {
      swim.place(s, at)
      const was = spots.at(-1)
      if (was) turned += Math.atan2(was.x * at.z - was.z * at.x, was.x * at.x + was.z * at.z)
      spots.push({ ...at, s })
      // Đầu và cổ nằm trên cát, không lún.
      if (s < 1.5) {
        expect(shore(at.x, at.z)).toBeLessThan(-0.4)
        expect(at.y).toBeGreaterThan(0.2)
      }
      if (s < 5) continue
      const wide = girth(s) * SIZE
      expect(shore(at.x, at.z), `${at.x.toFixed(1)}; ${at.z.toFixed(1)}`).toBeGreaterThan(wide + 0.1)
      for (const b of BOATS) expect(Math.hypot(at.x - b.x, at.z - b.z), `${b.model} ${at.x.toFixed(1)}; ${at.z.toFixed(1)}`).toBeGreaterThan(wide + 0.6)
    }
    // Quay hết một vòng quanh tâm đảo, chót đuôi còn vòng qua sau gáy.
    expect(Math.abs(turned)).toBeGreaterThan(Math.PI * 2)
    for (const head of spots.filter((p) => p.s < 3)) for (const tail of spots.filter((p) => p.s > LENGTH - 8)) expect(Math.hypot(head.x - tail.x, head.z - tail.z)).toBeGreaterThan((girth(tail.s) + 0.8) * SIZE)
  })

  it('CN-32/AC-14: nằm yên thì nhắm mắt ngủ; có chuyện thì mở mắt trước rồi mới ngẩng đầu, xong đặt đầu xuống mới nhắm lại', () => {
    const swim = createSwim(half)
    run(swim, 6)
    expect(swim.state).toMatchObject({ lid: 1, wake: 0, adrift: 0 })
    expect(swim.state.jaw).toBeLessThan(0.05)
    swim.roar()
    run(swim, 0.35)
    expect(swim.state.lid).toBe(0)
    expect(swim.state.wake).toBeLessThan(0.2)
    run(swim, 2)
    expect(swim.state.wake).toBe(1)
    run(swim, 3.6)
    expect([swim.state.lid, swim.state.wake < 0.3]).toEqual([0, true])
    run(swim, 2)
    expect(swim.state).toMatchObject({ lid: 1, wake: 0 })
  })

  it('CN-32/AC-15: lặn thì trườn khỏi mỏm cát ra khơi rồi mới chìm, trồi lên thì bò lại lên cát; không lúc nào lún xuống cát, không giật', () => {
    for (const act of ['fountain', 'dive', 'dive-while-roaring'] as const) {
      const swim = createSwim(half)
      run(swim, 8)
      if (act === 'dive-while-roaring') {
        swim.roar()
        run(swim, 2)
      }
      if (act === 'fountain') swim.fountain('spray')
      else swim.dive()
      const was = new Map<number, typeof at>()
      run(swim, 25, () => {
        if (swim.state.mode !== 'rest' || !swim.state.visible) return void was.clear()
        for (const s of [-0.5, 0.5, 2, 3.5, 5, 9]) {
          swim.place(s, at)
          if (shore(at.x, at.z) < 0) expect(at.y, `${act}: quãng ${s}`).toBeGreaterThan(0.1)
          const before = was.get(s)
          if (before) expect(Math.hypot(at.x - before.x, at.y - before.y, at.z - before.z), `${act}: quãng ${s}`).toBeLessThan(0.75)
          was.set(s, { ...at })
        }
      })
      expect(swim.state).toMatchObject({ mode: 'rest', lid: 1, adrift: 0, visible: true })
    }
  })

  it('CN-32/AC-02: không có chuyện gì thì nằm yên một chỗ suốt mười phút, lưng nổi trên mặt nước', () => {
    const swim = createSwim(half)
    run(swim, 6)
    const spots = Array.from({ length: 40 }, (_, i) => {
      swim.place(i - 1, at)
      return { ...at }
    })
    const [drift, breath, back] = [[0], [0], [9]]
    let gone = 0
    run(swim, 600, () => {
      if (!swim.state.visible) gone++
      spots.forEach((was, i) => {
        swim.place(i - 1, at)
        drift[0] = Math.max(drift[0]!, Math.hypot(at.x - was.x, at.z - was.z))
        breath[0] = Math.max(breath[0]!, Math.abs(at.y - was.y))
        if (i < 30) back[0] = Math.min(back[0]!, at.y + girth(i - 1) * SIZE - WATER_Y)
      })
    })
    expect(gone).toBe(0)
    // Chỉ phập phồng thở.
    expect(drift[0]).toBeLessThan(0.01)
    expect(breath[0]).toBeLessThan(0.25)
    expect(back[0]).toBeGreaterThan(0.1)
    expect(swim.state.stir).toBeLessThan(0.01)
  })

  it('CN-32/AC-04: có khách sạn thì ngóc đầu lên gầm trong 2 giây ngay chỗ đang nằm, xong lại nằm xuống', () => {
    const swim = createSwim(half)
    run(swim, 10)
    const was = head(swim)
    swim.roar()
    run(swim, 2)
    const h = head(swim)
    expect(h.y - was.y).toBeGreaterThan(1.2)
    // Đầu vẫn ở trên mỏm cát.
    expect(shore(h.x, h.z)).toBeLessThan(0)
    expect(swim.state.jaw).toBeGreaterThan(0.4)
    run(swim, 6)
    expect(Math.abs(head(swim).y - was.y)).toBeLessThan(0.25)
  })

  it('CN-32/AC-04: có người cháy túi thì lặn mất, một lúc sau lên nằm lại', () => {
    const swim = createSwim(half)
    run(swim, 10)
    swim.dive()
    run(swim, DIVE + 0.1)
    expect(swim.state.visible).toBe(false)
    run(swim, 5)
    expect(swim.state.visible).toBe(false)
    run(swim, 10)
    expect(swim.state.visible).toBe(true)
    expect(swim.state.stir).toBeLessThan(0.05)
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
    // Ván mới: buông ra, về nằm quanh đảo.
    swim.calm()
    run(swim, 0.7)
    expect(swim.state.visible).toBe(false)
    run(swim, 5)
    expect(swim.state.mode).toBe('rest')
    expect(swim.state.visible).toBe(true)
  })

  it('CN-32/AC-05: gói có đủ đầu, hàm, tay; cả con trong trần tam giác', async () => {
    const models = await packModels(dragonPack)
    expect(Object.keys(models).sort()).toEqual(['dau', 'ham', 'tay'])
    const shapes = await dragonShapes(models)
    const triangles = Object.values(shapes).reduce((sum, g) => sum + g.index!.count / 3, 0)
    expect(triangles).toBeLessThan(60_000)
    expect(bytes(dragonPack).byteLength).toBeLessThan(900 * 1024)
    for (const g of Object.values(shapes)) for (const name of ['position', 'normal']) expect(Array.from(g.attributes[name]!.array).every(Number.isFinite), name).toBe(true)
  })
})

describe('CN-37: rồng giữa hồ', () => {
  it('CN-37/AC-15: đang nằm thì đầu lặn trước, đuôi lặn sau, khuất hẳn rồi mới chui lên giữa hồ', () => {
    const swim = createSwim(half)
    run(swim, 10)
    const depth = (s: number) => {
      swim.place(s, at)
      return WATER_Y - at.y
    }
    swim.fountain('spray')
    run(swim, DIVE / 2)
    expect(depth(0)).toBeGreaterThan(2.5)
    expect(depth(30)).toBeLessThan(1)
    run(swim, DIVE / 2 + 0.1)
    expect(swim.state.visible).toBe(false)
    run(swim, EMERGE - DIVE + 0.1)
    expect(swim.state.mode).toBe('lake')
    // Xong màn thì về nằm lại quanh đảo.
    run(swim, LAKE_SECONDS.spray + 3)
    expect(swim.state.mode).toBe('rest')
    expect(swim.state.visible).toBe(true)
    expect(swim.state.clear).toBe(0)
  })

  it('CN-37/AC-08: phóng lên cao giữa hồ, gầm, phun nước rồi lao xuống lặn hẳn, đường đi liền mạch; chỉ lúc tặng mới có mưa tiền', () => {
    for (const wait of [0.3, 2, 40])
      for (const kind of ['spray', 'snatch'] as const) {
        const swim = createSwim(half)
        run(swim, wait)
        swim.fountain(kind)
        let rained = 0
        let top = 0
        let wet = 0
        let before: typeof at | null = null
        run(swim, LAKE_SECONDS[kind], (t) => {
          wet = Math.max(wet, swim.state.spray)
          rained = Math.max(rained, swim.state.rain)
          if (swim.state.mode !== 'lake') return void (before = null)
          const now = head(swim)
          if (t < EMERGE + CLIMB) top = Math.max(top, now.y)
          if (before) expect(Math.hypot(now.x - before.x, now.y - before.y, now.z - before.z), `giây ${t.toFixed(2)}`).toBeLessThan(1.3)
          before = now
          // Chỗ nào sát mặt nước thì nằm gọn trong lòng hồ, bán kính 2,3.
          for (let s = 0; s < LENGTH; s += 0.5) {
            swim.place(s, at)
            if (Math.abs(at.y) < 0.4) expect(Math.hypot(at.x, at.z) + girth(s)).toBeLessThan(2.3)
          }
        })
        expect(top, `${wait} ${kind}`).toBeGreaterThan(4)
        expect(wet).toBeGreaterThan(0.9)
        expect(rained > 0.9).toBe(kind === 'spray')
        expect(swim.state.mode).not.toBe('lake')
      }
  })

  it('CN-37/AC-08: gọi lần nữa khi lần trước chưa xong thì diễn lại từ đầu', () => {
    for (const again of [0.3, 1.8, 4.5, 8.2]) {
      const swim = createSwim(half)
      run(swim, 1)
      swim.fountain('spray')
      run(swim, again)
      swim.fountain('snatch')
      let top = 0
      run(swim, 4.4, () => (top = swim.state.mode === 'lake' ? Math.max(top, head(swim).y) : 0))
      expect(top, `sau ${again} giây`).toBeGreaterThan(4)
    }
  })

  it('CN-38/AC-27: đòi cống thì đứng giữa hồ chờ tới khi góp xong, không phun nước; thu tiền thì gầm, phun nước rồi mới lao xuống', () => {
    for (const wait of [0.5, 12, 40]) {
      const swim = createSwim(half)
      run(swim, 8)
      expect(swim.fountain('demand')).toBe(POSED)
      run(swim, POSED)
      expect(swim.state.jaw).toBeGreaterThan(0.6)
      run(swim, wait, () => {
        expect(swim.state.mode).toBe('lake')
        expect(swim.state.clear).toBe(1)
        expect(head(swim).y).toBeGreaterThan(4)
        expect(swim.state.spray).toBe(0)
      })
      expect(swim.fountain('snatch')).toBe(0)
      let wet = 0
      run(swim, REIGN.snatch, () => {
        wet = Math.max(wet, swim.state.spray)
        expect(swim.state.rain).toBe(0)
      })
      expect(wet).toBeGreaterThan(0.9)
      expect(head(swim).y).toBeGreaterThan(4)
      run(swim, COLLECT_SECONDS - REIGN.snatch + 0.1)
      expect(swim.state.mode).toBe('rest')
      expect(swim.state.clear).toBe(0)
    }
  })

  it('CN-38/AC-27: cả bàn góp xong khi rồng còn đang lên thì chờ nó lên tới nơi; đủ người bỏ cuộc thì thôi đòi, lao xuống', () => {
    const swim = createSwim(half)
    run(swim, 8)
    swim.fountain('demand')
    run(swim, 2)
    expect(swim.fountain('snatch')).toBeCloseTo(POSED - 2, 5)
    run(swim, POSED - 2 + REIGN.snatch - 0.1)
    expect(head(swim).y).toBeGreaterThan(4)
    run(swim, PLUNGE + DISH + 0.3)
    expect(swim.state.mode).toBe('rest')

    run(swim, 5)
    swim.fountain('demand')
    run(swim, 10)
    swim.dive()
    run(swim, 1)
    expect(swim.state.mode).toBe('lake')
    swim.calm()
    run(swim, PLUNGE + DISH + 0.1)
    expect(swim.state.clear).toBe(0)
  })

  it('CN-38/AC-28: vòng vừa tặng vừa đòi thì phun nước xong đứng lại đòi luôn, không lặn', () => {
    const swim = createSwim(half)
    run(swim, 8)
    swim.fountain('spray', true)
    run(swim, POSED + REIGN.spray)
    expect(swim.fountain('demand')).toBe(0)
    run(swim, 10, () => expect(swim.state.mode).toBe('lake'))
    expect(swim.state.rain).toBe(0)
  })

  it('CN-37/AC-17: lao xuống thì vọt lên cao hơn lúc gầm, bổ đầu xuống nước trong lòng hồ, vòng thân đổ thấp dần, đuôi khuất sau cùng', () => {
    const swim = createSwim(half)
    run(swim, 8)
    swim.fountain('spray')
    run(swim, POSED + REIGN.spray)
    const posed = head(swim).y
    let top = 0
    run(swim, SPLASH + 0.15, () => (top = Math.max(top, head(swim).y)))
    expect(top).toBeGreaterThan(posed + 0.5)
    const h = head(swim)
    expect(h.y).toBeLessThan(0)
    const crest = () => Math.max(...Array.from({ length: 160 }, (_, i) => (swim.place(i / 4, at), at.y)))
    const heights = [crest()]
    for (let i = 0; i < 3; i++) {
      run(swim, 0.4)
      heights.push(crest())
    }
    expect(heights).toEqual([...heights].sort((a, b) => b - a))
    expect(heights[3]).toBeLessThan(heights[0]! * 0.6)
    run(swim, PLUNGE - SPLASH - 1.35 - 0.04)
    expect(crest()).toBeLessThan(0.3)
  })

  it('CN-32/AC-13: nằm yên thì cảnh nền được nghỉ, có chuyện thì chạy tới khi nằm lại mới nghỉ', () => {
    const swim = createSwim(half)
    expect(swim.awake()).toBe(true)
    run(swim, 6)
    expect(swim.awake()).toBe(false)
    expect(swim.state.visible).toBe(true)
    for (const act of [() => swim.fountain('spray'), () => swim.roar(), () => swim.dive()]) {
      act()
      run(swim, 2, () => expect(swim.awake()).toBe(true))
      run(swim, 25)
      expect(swim.awake()).toBe(false)
      expect(swim.state.visible).toBe(true)
    }
    swim.fountain('demand')
    run(swim, 40, () => expect(swim.awake()).toBe(true))
  })

  it('CN-37/AC-11: đĩa khuất trước khi rồng lên, rồng lặn hết mới nổi lại đủ chỗ', () => {
    for (const kind of ['spray', 'snatch'] as const) {
      const swim = createSwim(half)
      run(swim, 20)
      expect(swim.state.clear).toBe(0)
      swim.fountain(kind)
      run(swim, LAKE_SECONDS[kind] + 0.1, () => {
        if (swim.state.mode === 'lake') expect(swim.state.clear).toBe(1)
      })
      expect(swim.state.clear).toBe(0)
    }
  })

  it('CN-37/AC-12: có người xóc giữa chừng thì rồng lặn ngay, đĩa về chỗ trong nửa giây', () => {
    for (const after of [0.3, 1.8, 4, 6.5]) {
      const swim = createSwim(half)
      run(swim, 1)
      swim.fountain('spray')
      run(swim, after)
      swim.yield()
      run(swim, 0.6)
      expect(swim.state.clear, `sau ${after} giây`).toBe(0)
      run(swim, 0.1)
      // Sau đó về nằm quanh đảo, không quay lại hồ.
      run(swim, 8, () => expect(swim.state.mode).toBe('rest'))
      expect(swim.state.visible).toBe(true)
    }
  })
})

describe('CN-32: rồng quay mặt về người xem', () => {
  it('CN-32/AC-17: giữa hồ, xoay bàn hướng nào rồng cũng quay mặt về hướng đó; đang lao xuống thì thôi quay', () => {
    const at = { x: 0, y: 0, z: 0 }
    const chest = { x: 0, y: 0, z: 0 }
    /** Đứng đòi cống thì đầu nhìn thẳng ra trước; phun nước thì ngửa lên trời, rồi lao xuống. */
    const stand = (kind: 'spray' | 'demand', angle: number, late = angle) => {
      const swim = createSwim(() => 0.5)
      for (let t = 0; t < 8; t += 0.05) swim.step(0.05)
      swim.fountain(kind)
      for (let t = 0; t < leaveAt('spray') - 0.2; t += 0.05) {
        swim.face(angle, 0.05)
        swim.step(0.05)
      }
      const look = () => {
        swim.place(-1, at)
        swim.place(1.5, chest)
        const off = Math.atan2(at.x - chest.x, at.z - chest.z) - angle
        return Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))
      }
      const facing = look()
      for (let t = 0; t < 0.4; t += 0.05) swim.step(0.05)
      const before = swim.entry()
      swim.face(late, 1)
      return { facing, moved: Math.hypot(swim.entry().x - before.x, swim.entry().z - before.z) }
    }
    for (const angle of [0, 1.5, 3.1, -2]) expect(stand('demand', angle).facing, String(angle)).toBeLessThan(0.6)
    expect(stand('spray', 0, 2).moved).toBe(0)
  })
})
