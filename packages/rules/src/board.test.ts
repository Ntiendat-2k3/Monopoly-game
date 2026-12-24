import { describe, expect, it } from 'vitest'
import { BOARD, BUILD_COST, DISTRICTS, advance, lotsIn, purchase } from './board'

/** Chép từ bảng "Bàn 40 ô" của docs/wiki.md: phí xây | ô (giá) | thuê từng mức giá trong khu. */
const WIKI = [
  ['50', '01 Xóm Mì Gói (60); 03 Hẻm Hết Tiền (60)', '4/20/60/180/320/450'],
  ['50', '06 Ngõ Trà Đá (100); 08 Chợ Trả Giá (100); 09 Quán Bún Quát (120)', '6/30/90/270/400/550; 8/40/100/300/450/600'],
  ['100', '11 Dốc Deadline (140); 13 Tháp Họp Hoài (140); 14 Phố Tan Ca (160)', '10/50/150/450/625/750; 12/60/180/500/700/900'],
  ['100', '16 Hồ Sống Ảo (180); 18 Đồi Check-in (180); 19 Cầu Nghìn Like (200)', '14/70/200/550/750/950; 16/80/220/600/800/1000'],
  ['150', '21 Bến Ế (220); 23 Vịnh Thả Thính (220); 24 Đèo Người Yêu Cũ (240)', '18/90/250/700/875/1050; 20/100/300/750/925/1100'],
  ['150', '26 Làng Drama (260); 27 Phố Bóc Phốt (260); 29 Chung Cư Hóng Biến (280)', '22/110/330/800/975/1150; 24/120/360/850/1025/1200'],
  ['200', '31 Đại Lộ Phông Bạt (300); 32 Biệt Thự Trả Góp (300); 34 Đảo Tổng Tài (320)', '26/130/390/900/1100/1275; 28/150/450/1000/1200/1400'],
  ['200', '37 Dinh Nóc Nhà (350); 39 Lâu Đài Tỷ Phú Hụt (400)', '35/175/500/1100/1300/1500; 50/200/600/1400/1700/2000'],
] as const

describe('bàn 40 ô', () => {
  it('CN-26/AC-01: 40 ô liên tục, đúng loại, tên, giá, thuê, phí xây; mỗi ô đất một câu đùa', () => {
    expect(BOARD.map((t) => t.id)).toEqual(Array.from({ length: 40 }, (_, i) => i))
    const ids = (kind: string) => BOARD.filter((t) => t.kind === kind).map((t) => t.id)
    expect(ids('lot')).toHaveLength(22)
    expect(ids('station')).toEqual([5, 15, 25, 35])
    expect(ids('utility')).toEqual([12, 28])
    expect(BOARD.filter((t) => t.kind === 'event' && t.deck === 'hen-xui').map((t) => t.id)).toEqual([2, 17, 33])
    expect(BOARD.filter((t) => t.kind === 'event' && t.deck === 'troi-oi').map((t) => t.id)).toEqual([7, 22, 36])
    expect(ids('fee')).toEqual([4, 38])
    expect([0, 10, 20, 30].map((i) => BOARD[i]!.name)).toEqual(['Lãnh Lương', 'Đảo Mất Sóng', 'Hội Chợ Quẩy', 'Bị Tóm'])

    WIKI.forEach(([cost, tiles, rents], i) => {
      const district = DISTRICTS[i]!
      expect(BUILD_COST[district]).toBe(Number(cost))
      const lots = lotsIn(district)
      expect(lots.map((t) => `${String(t.id).padStart(2, '0')} ${t.name} (${t.price})`).join('; ')).toBe(tiles)
      expect([...new Set(lots.map((t) => [t.rent, ...t.houseRent].join('/')))].join('; ')).toBe(rents)
      for (const t of lots) expect(t.joke.length).toBeGreaterThan(5)
    })
    const jokes = DISTRICTS.flatMap((d) => lotsIn(d).map((t) => t.joke))
    expect(new Set(jokes).size).toBe(22)
  })

  it('CN-26/AC-02: từ ô 38 đi 5 bước tới ô 03, có qua ô 00', () => {
    expect(advance(38, 5)).toEqual({ position: 3, passedSalary: true })
    expect(advance(2, 5)).toEqual({ position: 7, passedSalary: false })
  })
})

describe('mua ô', () => {
  it('CN-03/AC-01: mua ô 01 giá 60 thì 2.000 còn 1.940', () => {
    expect(purchase(2000, 1)).toEqual({ ok: true, credits: 1940, price: 60, buildCost: 0 })
  })

  it('CN-03/AC-21: mua ô 16 kèm 1 nhà thì 2.000 còn 1.720', () => {
    expect(purchase(2000, 16, 1)).toEqual({ ok: true, credits: 1720, price: 180, buildCost: 100 })
  })
})
