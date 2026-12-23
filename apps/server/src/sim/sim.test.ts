import { describe, expect, it } from 'vitest'
import { rentOf, startCredits } from '@benden/rules'
import { parseTweak, withTweaks } from './board'
import { built, simulate, type SimOptions } from './game'

/** Lượt đầu tiên mà ván thử khác ván thường (hạt 7, bốn người): vòng của lượt đó, CR từng người và ngân hàng lệch bao nhiêu. */
function firstChange(change: Partial<SimOptions>) {
  const run = (o: Partial<SimOptions>) => {
    const seen: number[][] = []
    simulate({ seed: 7, players: 4, ...o, onTurn: ({ credits, bankNet }) => seen.push([...credits, bankNet]) })
    return seen
  }
  const [base, test] = [run({}), run(change)]
  const i = base.findIndex((x, k) => x.some((c, j) => c !== test[k]![j]))
  return { round: Math.floor(i / 4) + 1, diff: base[i]!.map((c, j) => test[i]![j]! - c) }
}

describe('CN-22 mô phỏng', () => {
  it('CN-22/AC-01: cùng hạt giống thì cùng kết quả, hạt khác thì khác', () => {
    const run = (seed: number) => simulate({ seed, players: 4 })
    expect(run(7)).toEqual(run(7))
    expect(run(8)).not.toEqual(run(7))
  })

  it.each([2, 3, 4])('CN-22/AC-02: sổ tiền và kho nhà khớp sau mỗi lượt, ván %i người', (players) => {
    const wrong: unknown[] = []
    const start = Array.from({ length: players }, (_, i) => startCredits(i)).reduce((a, b) => a + b, 0)
    for (let seed = 1; seed <= 100; seed++) {
      simulate({
        seed,
        players,
        onTurn: ({ credits, bankNet, holdings }) => {
          const total = credits.reduce((a, b) => a + b, 0)
          const b = built(holdings)
          const ok =
            total === start + bankNet &&
            credits.every((c) => Number.isInteger(c) && c >= 0) &&
            b.houses + holdings.bank.houses === 32 &&
            b.hotels + holdings.bank.hotels === 12
          if (!ok) wrong.push({ seed, credits, bankNet, b, bank: holdings.bank })
        },
      })
    }
    expect(wrong.slice(0, 3)).toEqual([])
  })

  it('CN-22/AC-03: có người thắng khi còn một người; hết số vòng thì ghi chưa kết thúc', () => {
    const done = Array.from({ length: 50 }, (_, i) => simulate({ seed: i, players: 2 })).filter((r) => r.winner >= 0)
    expect(done.length).toBeGreaterThan(0)
    expect(done.every((r) => r.firstOutTurn > 0 && r.rounds <= 300)).toBe(true)
    const cut = simulate({ seed: 7, players: 4, maxRounds: 2 })
    expect([cut.winner, cut.rounds, cut.turns]).toEqual([-1, 2, 8])
  })

  it('CN-22/AC-04: thử tiền thuê chỉ đổi đúng khu, xong thì bảng giá về như cũ', () => {
    const rents = () => [rentOf(23, { 23: 'a' }, { 23: 1 })?.rent, rentOf(8, { 8: 'a' }, { 8: 1 })?.rent]
    expect(withTweaks([parseTweak('thuong-tang.thue=2')], rents)).toEqual([220, 40])
    expect(rents()).toEqual([110, 40])
    expect(() => withTweaks([parseTweak('thuong-tang.thue=2')], () => { throw new Error('x') })).toThrow('x')
    expect(rents()).toEqual([110, 40])
  })

  it('CN-22/AC-08: tiền đầu ván theo thứ tự đi; để mức như luật thì ván không đổi', () => {
    const run = (startCredits?: number[]) => simulate({ seed: 7, players: 4, startCredits })
    expect(run([1500, 1520, 1540, 1560]).money[0]).toBe(6120)
    expect(run([1500, 1560, 1620, 1680])).toEqual(run())
  })

  it('CN-22/AC-09: lương lần đầu của người đi đầu là 100 thì chỉ người đó nhận ít hơn 100 CR', () => {
    const run = (firstSalary?: number[]) => {
      const seen: { credits: number[]; bankNet: number }[] = []
      const result = simulate({ seed: 7, players: 4, firstSalary, onTurn: ({ credits, bankNet }) => seen.push({ credits, bankNet }) })
      return { result, seen }
    }
    const base = run()
    const less = run([100, 200, 200, 200])
    // Lượt đầu tiên hai ván khác nhau là lượt người đi đầu nhận lương.
    const i = base.seen.findIndex((x, k) => x.bankNet !== less.seen[k]!.bankNet)
    expect(i).toBeGreaterThan(0)
    expect(base.seen[i]!.credits.map((c, k) => c - less.seen[i]!.credits[k]!)).toEqual([100, 0, 0, 0])
    expect(run([200, 200, 200, 200]).result).toEqual(base.result)
  })

  it('CN-24/AC-05: mô phỏng theo luật thuê gấp đôi từ vòng 30', () => {
    const run = (o: Partial<SimOptions>) => simulate({ seed: 5, players: 4, ...o })
    expect(run({}).rounds).toBeGreaterThan(30)
    expect(run({ rentFrom: [{ round: 30, value: 2 }] })).toEqual(run({}))
    expect(run({ rentFrom: [{ round: 1, value: 1 }] })).not.toEqual(run({}))
  })

  it('CN-22/AC-11: lương đổi từ vòng 4 thì trước đó ván không đổi, lần lương đầu tiên từ vòng 4 ít hơn 100 CR', () => {
    const { round, diff } = firstChange({ salaryFrom: [{ round: 4, value: 100 }] })
    expect(round).toBeGreaterThanOrEqual(4)
    expect(diff.slice(0, 4).sort((a, b) => a - b)).toEqual([-100, 0, 0, 0])
    expect(diff[4]).toBe(-100)
  })

  it('CN-22/AC-12: thuê gấp đôi từ vòng 4 thì trước đó ván không đổi, từ vòng 4 phần thêm chuyển từ người đứng sang chủ', () => {
    const { round, diff } = firstChange({ rentFrom: [{ round: 4, value: 2 }] })
    expect(round).toBeGreaterThanOrEqual(4)
    const [least, , , most] = diff.slice(0, 4).sort((a, b) => a - b)
    expect(most).toBeGreaterThan(0)
    expect(least).toBe(-most!)
    expect(diff[4]).toBe(0)
  })
})
