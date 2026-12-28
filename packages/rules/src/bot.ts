import { BOARD } from './board'
import { levelOf } from './build'
import { houseSaleValue, landSaleValue, type Holdings, type Sale } from './debt'
import { festivalChoices } from './festival'
import { rentOf } from './rent'

/** Việc bot làm thay người vắng (BR-CN13-L2): không mua, không xây, không mua lại, không giao dịch. */
export type BotMove =
  | { type: 'roll' | 'decline' | 'skipBuild' | 'declineTakeOver' | 'goJail' | 'endTurn' }
  | { type: 'pickCard'; index: number }
  | { type: 'pickFestival'; tile: number }
  | { type: 'pointAt'; to: string }
  | { type: 'rideTo' | 'pickTile'; tile: number }
  | { type: 'steer'; steps: number }
  | { type: 'climb'; up: boolean }
  | { type: 'offerTribute'; amount: number }
  | { type: 'payDebt'; sales: Sale[] }

/** Chỉ bật bot cho người đã vắng quá hạn, còn trong ván và chưa có bot (BR-CN13-01). */
export function canUseBot(seat: { absent: boolean; bankrupt: boolean; bot: boolean }):
  | { ok: true }
  | { ok: false; reason: 'bankrupt' | 'not-absent' | 'already-bot' } {
  if (seat.bankrupt) return { ok: false, reason: 'bankrupt' }
  if (!seat.absent) return { ok: false, reason: 'not-absent' }
  return seat.bot ? { ok: false, reason: 'already-bot' } : { ok: true }
}

/** Món rẻ nhất một mình đủ bù phần thiếu; không món nào đủ thì món nhiều tiền nhất. */
function leastEnough<T extends { value: number }>(items: readonly T[], shortfall: number): T | undefined {
  const sorted = [...items].sort((a, b) => a.value - b.value)
  return sorted.find((i) => i.value >= shortfall) ?? sorted.at(-1)
}

/** Danh sách bán vừa đủ bù `shortfall`: bán nhà trước vì còn giữ được đất (BR-CN13-L1). */
export function planSales(seat: string, shortfall: number, h: Holdings, round: number): Sale[] {
  const own = BOARD.filter((t) => h.owners[String(t.id)] === seat).map((t) => ({ tile: t.id, left: levelOf(h.levels, t.id) }))
  const plan = new Map<number, Sale>()
  let need = shortfall
  const sell = (tile: number, value: number, change: (s: Sale) => Sale) => {
    plan.set(tile, change(plan.get(tile) ?? { tile, levels: 0, land: false }))
    need -= value
  }
  while (need > 0) {
    const house = leastEnough(own.filter((o) => o.left > 0).map((o) => ({ o, value: houseSaleValue(o.tile, round) })), need)
    if (house) {
      house.o.left--
      sell(house.o.tile, house.value, (s) => ({ ...s, levels: s.levels + 1 }))
      continue
    }
    const land = leastEnough(own.filter((o) => !plan.get(o.tile)?.land).map((o) => ({ o, value: landSaleValue(o.tile, round) })), need)
    if (!land) break
    sell(land.o.tile, land.value, (s) => ({ ...s, land: true }))
  }
  return [...plan.values()]
}

/** Ô đất của mình đang có thuê cao nhất; bằng nhau thì mã ô nhỏ hơn (CN-26/AC-18). */
export function bestFestival(seat: string, h: Holdings): number | null {
  const rent = (tile: number) => rentOf({ tile, owners: h.owners, levels: h.levels })?.rent ?? 0
  const [best] = festivalChoices(seat, h.owners).sort((a, b) => rent(b) - rent(a) || a - b)
  return best ?? null
}

/** Việc kế tiếp của bot ở ghế `seat`; null là chưa phải làm gì. */
export function botMove(input: {
  seat: string
  turn: string
  step: 'roll' | 'buy' | 'build' | 'takeover' | 'festival' | 'card' | 'point' | 'blow' | 'swap' | 'ride' | 'arrest' | 'end' | 'debt' | 'tribute' | 'isle' | 'steer' | 'lock' | 'comet' | 'ladder' | 'climb'
  /** Nợ còn thiếu bao nhiêu CR */
  shortfall: number
  holdings: Holdings
  /** Vòng đang chơi, cho giá bán lại */
  round: number
  /** Những người còn lại trong ván, cho lá chỉ mặt (CN-36), Hơi Rồng và Đổi Thuyền (CN-39) */
  rivals?: readonly { id: string; credits: number }[]
  /** Các ô chọn được ở Khóa Xích, Thang Xuống, ô nên chọn đứng đầu (CN-41) */
  options?: readonly number[]
}): BotMove | null {
  const { seat, holdings } = input
  if (input.turn !== seat) return null
  switch (input.step) {
    case 'roll':
      return { type: 'roll' }
    case 'buy':
      return { type: 'decline' }
    case 'build':
      return { type: 'skipBuild' }
    case 'takeover':
      return { type: 'declineTakeOver' }
    case 'festival': {
      const tile = bestFestival(seat, holdings)
      return tile === null ? null : { type: 'pickFestival', tile }
    }
    case 'card':
      return { type: 'pickCard', index: 0 }
    case 'ride':
      return { type: 'rideTo', tile: 0 }
    case 'steer':
      return { type: 'steer', steps: 7 }
    case 'climb':
      return { type: 'climb', up: false }
    case 'lock':
    case 'ladder':
      return { type: 'pickTile', tile: input.options?.[0] ?? 0 }
    case 'comet':
    case 'blow':
    case 'swap':
    case 'point': {
      // Người nhiều tiền nhất chịu được nhất.
      const [rich] = [...(input.rivals ?? [])].sort((a, b) => b.credits - a.credits)
      return rich ? { type: 'pointAt', to: rich.id } : null
    }
    case 'arrest':
      return { type: 'goJail' }
    case 'end':
      return { type: 'endTurn' }
    case 'isle':
    case 'tribute':
      // Không theo lượt: cống thì máy chủ hỏi riêng từng ghế, kiểu đảo thì chờ chủ phòng.
      return null
    case 'debt':
      return { type: 'payDebt', sales: planSales(seat, input.shortfall, holdings, input.round) }
  }
}
