import { describe, expect, it } from 'vitest'
import { awardTitles, netWorth, ranking, type Tally } from './ending'

const none: Tally = { rentIn: 0, rentOut: 0, jailed: 0, built: 0, taken: 0, lent: 0, borrowed: 0, kind: 0, haggled: 0, given: 0, busted: 0, scares: 0, place: 0 }

describe('Màn kết thúc ván', () => {
  it('CN-28/AC-19: tổng tài sản gồm tiền mặt, giá đất và tiền xây; xếp hạng theo lúc ra khỏi ván', () => {
    // Ô 27: đất 260, mỗi cấp 150.
    expect(netWorth('a', 100, { 27: 'a', 26: 'b' }, { 27: 2 })).toBe(100 + 260 + 300)
    expect(ranking({ a: { place: 3, bankrupt: true }, b: { place: 0, bankrupt: false }, c: { place: 2, bankrupt: true }, d: { place: 4, bankrupt: true } })).toEqual(['b', 'c', 'a', 'd'])
  })
  it('CN-28/AC-20: mỗi người một danh hiệu theo việc mình đứng đầu, không có gì nổi bật thì có danh hiệu an ủi', () => {
    const t = { a: { ...none, rentIn: 900, built: 9 }, b: { ...none, rentOut: 700, jailed: 1 }, c: { ...none, jailed: 5 }, d: { ...none, built: 9 } }
    expect(awardTitles(['a', 'b', 'c', 'd'], t)).toEqual({ a: { id: 'landlord', value: 900 }, b: { id: 'payer', value: 700 }, c: { id: 'prisoner', value: 5 }, d: { id: 'builder', value: 9 } })
    const quiet = awardTitles(['a', 'b', 'c'], { a: none, b: none, c: none })
    expect([quiet.a!.id, quiet.b!.id, quiet.c!.id]).toEqual(['last', 'tourist', 'early'])
  })

  it('CN-36/AC-02: cách đối xử với nhau được gọi tên trước; dưới mức tối thiểu thì thôi', () => {
    const t = { a: { ...none, rentIn: 900, lent: 300 }, b: { ...none, borrowed: 500 }, c: { ...none, kind: 150 }, d: { ...none, haggled: 3 } }
    expect(awardTitles(['a', 'b', 'c', 'd'], t)).toEqual({ a: { id: 'lender', value: 300 }, b: { id: 'borrower', value: 500 }, c: { id: 'saint', value: 150 }, d: { id: 'haggler', value: 3 } })
    const little = awardTitles(['a', 'b'], { a: { ...none, lent: 90, rentIn: 10 }, b: { ...none, borrowed: 90, kind: 40, haggled: 1 } })
    expect([little.a!.id, little.b!.id]).toEqual(['landlord', 'early'])
  })

  it('CN-38/AC-26: tóm trộm nhiều nhất là Thợ săn trộm, góp cống nhiều nhất là Người gánh cả xóm', () => {
    const t = { a: { ...none, busted: 3 }, b: { ...none, given: 400, busted: 1 }, c: { ...none, given: 50 } }
    expect(awardTitles(['a', 'b', 'c'], t)).toMatchObject({ a: { id: 'hunter', value: 3 }, b: { id: 'bearer', value: 400 }, c: { id: 'early' } })
  })

  it('CN-40/AC-08: hù được nhiều nhất là Ma ám dai nhất, không phải Về sớm nghỉ khoẻ', () => {
    const t = { a: { ...none, rentIn: 900 }, b: { ...none, rentOut: 900, scares: 1 }, c: { ...none, scares: 4 } }
    expect(awardTitles(['a', 'b', 'c'], t)).toEqual({ a: { id: 'landlord', value: 900 }, b: { id: 'payer', value: 900 }, c: { id: 'ghost', value: 4 } })
  })
})
