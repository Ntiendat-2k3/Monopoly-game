import { describe, expect, it } from 'vitest'
import { rentOf, startCredits } from '@benden/rules'
import { parseTweak, withTweaks } from './board'
import { badLevels, simulate, type SimOptions } from './game'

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

  it.each([2, 3, 4])('CN-22/AC-02: sổ tiền và cấp nhà khớp sau mỗi lượt, ván %i người', (players) => {
    const wrong: unknown[] = []
    const start = Array.from({ length: players }, (_, i) => startCredits(i)).reduce((a, b) => a + b, 0)
    for (let seed = 1; seed <= 100; seed++) {
      simulate({
        seed,
        players,
        onTurn: ({ credits, bankNet, holdings }) => {
          const total = credits.reduce((a, b) => a + b, 0)
          const ok =
            total === start + bankNet &&
            credits.every((c) => Number.isInteger(c) && c >= 0) &&
            badLevels(holdings).length === 0
          if (!ok) wrong.push({ seed, credits, bankNet, levels: holdings.levels })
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
    const at = (tile: number) => rentOf({ tile, owners: { [tile]: 'a' }, levels: { [tile]: 1 } })?.rent
    const rents = () => [at(39), at(9)]
    expect(withTweaks([parseTweak('dinh-xa-hoi.thue=2')], rents)).toEqual([400, 40])
    expect(rents()).toEqual([200, 40])
    expect(() => withTweaks([parseTweak('dinh-xa-hoi.thue=2')], () => { throw new Error('x') })).toThrow('x')
    expect(rents()).toEqual([200, 40])
  })

  it('CN-22/AC-14: ván theo luật mới có mua lại, hội chợ, rút cả hai bộ thẻ; chỉ xây ở ô đang đứng', () => {
    const r = simulate({ seed: 7, players: 4 })
    expect(Math.min(r.takeOvers, r.festivals, r.draws['hen-xui'], r.draws['troi-oi'])).toBeGreaterThan(0)
    expect(r.builds.length).toBeGreaterThan(0)
    expect(r.builds.filter((b) => b.tile !== b.position)).toEqual([])
  })

  it('CN-22/AC-08: tiền đầu ván theo thứ tự đi; để mức như luật thì ván không đổi', () => {
    const run = (startCredits?: number[]) => simulate({ seed: 7, players: 4, startCredits })
    expect(run([2000, 2020, 2040, 2060]).money[0]).toBe(8120)
    expect(run([2000, 2060, 2120, 2180])).toEqual(run())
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

  it('CN-24/AC-05: mô phỏng theo luật thuê tăng ở vòng 20, 30, 40', () => {
    const run = (o: Partial<SimOptions>) => simulate({ seed: 3, players: 4, ...o })
    expect(run({}).rounds).toBeGreaterThan(40)
    expect(run({ rentFrom: [{ round: 20, value: 1.5 }, { round: 30, value: 2 }, { round: 40, value: 3 }] })).toEqual(run({}))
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
