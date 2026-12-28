import { describe, expect, it } from 'vitest'
import { advance, pathOf, stepsTo } from './board'
import { cardMove } from './cards'
import { sprayAt } from './dragon'
import { hauntOdds } from './ghost'
import { passes } from './happenings'
import { tileAt } from './rift'
import { BLESS_END, SKY_TILES, STATIONS, blessed, canMirror, cometLot, eatsAt, isleChooser, lockChoices, lotusAt, nextSide, onLotus, peachLot, perchAt, ringRoll, sideOf, skyOf, skyRent, thunderLot, treatOf, type SkyLaw } from './sky'
import { takeRoll } from './turn'

const law = (x: Partial<SkyLaw> = {}): SkyLaw => ({ hatched: 0, side: 0, home: -1, eclipse: 0, locks: {}, ...x })

describe('Đảo bay thánh quang', () => {
  it('CN-41/AC-01: bàn bay có 48 ô, mỗi ô góc có một ô mây trước và một ô mây sau; vòng sen không nằm trên đường', () => {
    const path = pathOf('sky')
    expect([path.length, new Set(path).size]).toEqual([48, 48])
    expect(path.filter((id) => id < 40)).toEqual(pathOf())
    expect([0, 10, 20, 30].map((c) => { const i = path.indexOf(c); return [path.at(i - 1), path[i + 1]] })).toEqual([[55, 48], [49, 50], [51, 52], [53, 54]])
    expect(SKY_TILES.map((t) => t.power)).toEqual(['peach', 'lock', 'bell', 'wind', 'rainbow', 'thunder', 'mirror', 'pardon', ...Array(2).fill(['star', 'comet', 'star', 'eclipse', 'star', 'ladder']).flat()])
    expect([skyOf(47), skyOf(48)?.name, tileAt(67)?.name, tileAt(68), tileAt(47)?.name]).toEqual([undefined, 'Đào Tiên', 'Thang Xuống', undefined, 'Cưỡi Rồng'])
    expect(SKY_TILES.map((t) => t.id)).toEqual(Array.from({ length: 20 }, (_, i) => 48 + i))
  })

  it('CN-41/AC-02: tung, lá đưa đi trên bàn bay đi qua ô mây, qua ô 00 vẫn có lương; người ở vòng sen không nhặt vali, không gặp ma', () => {
    expect(takeRoll({ position: 8, credits: 1000, doubles: 0 }, [1, 2], 'sky').position).toBe(10)
    expect(takeRoll({ position: 39, credits: 1000, doubles: 0 }, [1, 2], 'sky')).toMatchObject({ position: 48, passedSalary: true, credits: 1250 })
    expect([advance(51, 3, 'sky').position, stepsTo(9, 11, 'sky')]).toEqual([21, 4])
    expect(cardMove('hen-xui-8', 51, 'sky')?.position).toBe(25)
    expect([passes(60, 5, 7, 'sky'), hauntOdds(7, 60, 'sky')]).toEqual([false, 0])
  })

  it('CN-41/AC-03: chủ phòng là người chọn; chủ phòng rời ván hay mất mạng thì tới người kế; cháy túi rồi vẫn chọn được', () => {
    const at = (id: string, connected = true, outBy = '') => ({ id, connected, outBy })
    expect(isleChooser([at('a'), at('b')])).toBe('a')
    expect(isleChooser([at('a', true, 'bankrupt'), at('b')])).toBe('a')
    expect(isleChooser([at('a', true, 'surrender'), at('b', false), at('c')])).toBe('c')
    expect(isleChooser([at('a', false)])).toBe('')
  })

  it('CN-41/AC-08: rồng con ăn từ vòng sau khi nở tới vòng 39; từ vòng 40 đậu lên một nhà, vòng sau sang nhà khác', () => {
    expect([30, 31, 39, 40].map((r) => eatsAt(r, 30))).toEqual([false, true, true, false])
    expect(eatsAt(35, 0)).toBe(false)
    const h = { owners: { 1: 'a', 3: 'b', 6: 'b' }, levels: { 1: 2, 6: 5 } }
    expect([perchAt(39, 30, -1, h, () => 0), perchAt(40, 0, -1, h, () => 0), perchAt(40, 30, -1, h, () => 0), perchAt(41, 30, 1, h, () => 0)]).toEqual([-1, -1, 1, 6])
    expect(perchAt(40, 30, 1, { owners: { 1: 'a' }, levels: { 1: 1 } }, () => 0)).toBe(1)
    expect(perchAt(40, 30, -1, { owners: { 1: 'a' }, levels: {} }, () => 0)).toBe(-1)
  })

  it('CN-41/AC-09: cạnh chúc phúc chỉ có sau khi trứng nở, không tính ô góc; rồng về thì nhìn cạnh khác', () => {
    expect([sideOf(0), sideOf(1), sideOf(19), sideOf(20), sideOf(35), sideOf(48), sideOf(-1)]).toEqual([-1, 0, 1, -1, 3, -1, -1])
    expect([blessed(5, law()), blessed(5, law({ hatched: 30 })), blessed(15, law({ hatched: 30 }))]).toEqual([false, true, false])
    expect([0, 1, 2, 3].flatMap((s) => [0, 0.5, 0.99].map((x) => nextSide(s, 59, () => x) !== s))).not.toContain(false)
  })

  it('CN-41/AC-24: từ vòng 60 rồng mẹ thôi nhìn: không cạnh nào được chúc phúc, ô góc và ô mây cũng không; vòng đó chắc chắn có thưởng', () => {
    expect([nextSide(2, 59, () => 0), nextSide(2, 60, () => 0), nextSide(-1, 65, () => 0.9)]).toEqual([0, -1, -1])
    expect([5, 15, 25, 35, 10, 50, 60].filter((t) => blessed(t, law({ hatched: 30, side: -1 })))).toEqual([])
    expect(skyRent(105, 5, 60, law({ hatched: 30, side: -1 }), false)).toEqual({ rent: 105, cut: '' })
    expect(sprayAt(BLESS_END)).toBeGreaterThan(0)
  })

  it('CN-41/AC-10: rồng đậu hay bị khóa thì miễn thuê; Nguyệt Thực, Chúc Phúc, thẻ không giảm chồng, có sẵn nửa giá thì giữ thẻ', () => {
    const cut = (tile: number, x: Partial<SkyLaw>, half = false) => skyRent(105, tile, 35, law(x), half)
    expect(cut(5, {})).toEqual({ rent: 105, cut: '' })
    expect(cut(5, { home: 5, hatched: 30 }, true)).toEqual({ rent: 0, cut: 'perch' })
    expect([cut(5, { locks: { 5: 35 } }, true), cut(5, { locks: { 5: 34 } })]).toEqual([{ rent: 0, cut: 'lock' }, { rent: 105, cut: '' }])
    expect(cut(5, { eclipse: 35, hatched: 30 }, true)).toEqual({ rent: 53, cut: 'eclipse' })
    expect(cut(5, { hatched: 30 }, true)).toEqual({ rent: 53, cut: 'bless' })
    expect(cut(5, { eclipse: 34 }, true)).toEqual({ rent: 53, cut: 'card' })
    expect(skyRent(0, 12, 35, law({ home: 12 }), true)).toEqual({ rent: 0, cut: '' })
  })

  it('CN-41/AC-11: Đào Tiên cho ô rẻ nhất, Sét Trời đánh nhà cao nhất, Khóa Xích chỉ khóa ô của người khác, Sao Băng kéo về ô đất', () => {
    const h = { owners: { 1: 'a', 3: 'a', 5: 'a', 6: 'b', 39: 'b' }, levels: { 1: 5, 3: 1, 6: 5, 39: 2 } }
    expect([peachLot('a', h), peachLot('b', h), peachLot('c', h)]).toEqual([3, 39, null])
    expect([thunderLot(h), thunderLot({ owners: h.owners, levels: {} })]).toEqual([1, null])
    expect([lockChoices('a', h), lockChoices('b', h)]).toEqual([[39, 6], [1, 5, 3]])
    expect([cometLot('a', h, () => 0.99), cometLot('c', h, () => 0)]).toEqual([3, null])
    expect([canMirror(-1), canMirror(10), canMirror(54), canMirror(60), canMirror(39), canMirror(51)]).toEqual([false, false, false, false, true, true])
  })

  it('CN-41/AC-22: tiền mừng không quá một lần rồng thưởng, không quá tiền thuê; ô bị khóa hay rồng con đậu thì khỏi', () => {
    expect([21, 30, 35, 40].map((round) => treatOf(9000, 39, round, law()))).toEqual([100, 200, 300, 500])
    expect([treatOf(60, 39, 40, law()), treatOf(60, 39, 40, law({ eclipse: 40 })), treatOf(9000, 39, 40, law({ eclipse: 40 }))]).toEqual([60, 30, 500])
    expect([treatOf(9000, 39, 40, law({ home: 39 })), treatOf(9000, 39, 40, law({ locks: { 39: 41 } }))]).toEqual([0, 0])
  })

  it('CN-41/AC-13: lên từ bến thì đứng ở ô sen trước mặt; hết vòng hay ra đôi thì xuống lại bến đó, đôi lần ba thì bị bắt', () => {
    expect(STATIONS.map(lotusAt)).toEqual([59, 62, 65, 56])
    const at = (dice: [number, number], x = {}) => ringRoll({ position: 65, from: 25, left: 12, doubles: 0, ...x }, dice)
    expect(at([1, 4])).toEqual({ position: 58, left: 7, doubles: 0, down: false, caught: false })
    expect(at([3, 4], { position: 58, left: 7 })).toMatchObject({ position: 25, down: true })
    expect(at([1, 1])).toMatchObject({ position: 25, down: true, doubles: 1 })
    expect(at([2, 2], { doubles: 2 })).toMatchObject({ caught: true, down: false })
    expect([onLotus(55), onLotus(56), onLotus(67), onLotus(68)]).toEqual([false, true, true, false])
  })
})
