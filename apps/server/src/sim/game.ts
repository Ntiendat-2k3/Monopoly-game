import {
  BANK_HOTELS,
  BANK_HOUSES,
  BOARD,
  DISTRICTS,
  EVENT_TILES,
  HOTEL_LEVEL,
  INFRA_FEE,
  INFRA_TILE,
  MIN_BID,
  SALARY,
  SIGNAL_FEE,
  applyTrade,
  auctionPriority,
  bankrupt,
  botMove,
  cardEffect,
  cardKind,
  checkBuild,
  checkMortgage,
  checkSell,
  checkTrade,
  checkUnmortgage,
  draw,
  liquidationValue,
  lotsIn,
  newDeck,
  payToLeave,
  priceOf,
  purchase,
  rentOf,
  resolveAuction,
  returnCard,
  rollWhileLost,
  settleCharge,
  startCredits,
  suggestTrades,
  takeRoll,
  usePass,
  type Deck,
  type Dice,
  type DistrictId,
  type Holdings,
} from '@benden/rules'

/** CR mỗi kiểu chơi giữ lại khi mua, xây, giao dịch (BR-CN22-02). */
export const STYLES = { 'can-than': 400, 'vua-phai': 200, lieu: 50 } as const
export type Style = keyof typeof STYLES
/** Quá chừng này vòng thì coi là không kết thúc (AC-03). */
export const MAX_ROUNDS = 300

/** Từ vòng `round` trở đi thì dùng `value`; nhiều mốc thì mốc sau cùng đã tới được áp dụng. */
export type FromRound = { round: number; value: number }

export type SimOptions = {
  seed: number
  players: number
  /** Có giao dịch giữa người chơi */
  trade?: boolean
  maxRounds?: number
  /** CR đầu ván theo thứ tự đi; bỏ trống thì theo luật (`startCredits`) */
  startCredits?: readonly number[]
  /** Lương lần đầu tới hoặc qua ô 00, theo thứ tự đi; bỏ trống thì như SALARY */
  firstSalary?: readonly number[]
  /** Lương đổi từ một vòng, CR */
  salaryFrom?: readonly FromRound[]
  /** Tiền thuê (lô và phà) nhân hệ số từ một vòng, thay cho luật thuê theo vòng; bỏ trống thì theo luật */
  rentFrom?: readonly FromRound[]
  /** Gọi sau mỗi lượt, để test kiểm sổ tiền */
  onTurn?: (g: SimView) => void
}
export type SimView = { credits: number[]; bankNet: number; holdings: Holdings }

export type DistrictStats = {
  /** Số lần có người đứng vào lô của khu */
  visits: number
  /** Thuê phải trả ở khu, tính cả phần không trả nổi */
  rent: number
  /** CR đã bỏ ra để mua (kể cả đấu giá) và xây ở khu */
  spent: number
  /** Ghế đầu tiên gom đủ khu; -1 là chưa ai */
  firstOwner: number
}
export type SimResult = {
  /** Ghế theo thứ tự đi (0 là đi trước); -1 là chưa kết thúc */
  winner: number
  styles: Style[]
  rounds: number
  turns: number
  /** Lượt có người đầu tiên bị loại; 0 là chưa */
  firstOutTurn: number
  /** Vòng đầu tiên có người đủ một khu; 0 là chưa */
  firstDistrictRound: number
  /** Vòng của mỗi lần có ô đổi chủ */
  ownerChanges: number[]
  /** Tổng CR lưu hành đầu mỗi vòng */
  money: number[]
  trades: number
  districts: Record<DistrictId, DistrictStats>
}

/** Bộ sinh số có hạt giống (mulberry32): cùng hạt thì cùng ván. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Seat = {
  id: string
  style: Style
  position: number
  credits: number
  doubles: number
  signalLost: boolean
  tries: number
  /** Lương riêng cho lần đầu qua ô 00; đã nhận hay không thử thì bỏ trống */
  firstSalary: number | undefined
  cards: string[]
  out: boolean
}

/**
 * Một ván do máy chơi tới khi còn một người. Mọi con số lấy từ hàm luật (BR-CN22-01);
 * ở đây chỉ có thứ tự các bước của một lượt, theo `GameRoom`, và cách người chơi máy quyết định.
 */
class Sim {
  readonly random: () => number
  readonly seats: Seat[]
  h: Holdings = { owners: {}, levels: {}, mortgaged: {}, bank: { houses: BANK_HOUSES, hotels: BANK_HOTELS } }
  deck: Deck
  /** Ngân hàng chi trừ thu, để kiểm sổ tiền (AC-02) */
  bankNet = 0
  round = 1
  turns = 0
  firstOutTurn = 0
  firstDistrictRound = 0
  ownerChanges: number[] = []
  money: number[] = []
  trades = 0
  readonly districts: Record<DistrictId, DistrictStats>
  readonly canTrade: boolean
  readonly salaryFrom: readonly FromRound[]
  readonly rentFrom: readonly FromRound[]

  constructor(o: SimOptions) {
    this.random = seeded(o.seed)
    this.canTrade = o.trade ?? true
    this.salaryFrom = o.salaryFrom ?? []
    this.rentFrom = o.rentFrom ?? []
    const names = Object.keys(STYLES) as Style[]
    this.seats = Array.from({ length: o.players }, (_, i) => ({
      id: String(i),
      style: names[Math.floor(this.random() * names.length)]!,
      position: 0,
      credits: o.startCredits?.[i] ?? startCredits(i),
      doubles: 0,
      signalLost: false,
      tries: 0,
      firstSalary: o.firstSalary?.[i],
      cards: [],
      out: false,
    }))
    this.deck = newDeck(this.random)
    this.districts = Object.fromEntries(
      DISTRICTS.map((d) => [d, { visits: 0, rent: 0, spent: 0, firstOwner: -1 }]),
    ) as unknown as Record<DistrictId, DistrictStats>
  }

  active() {
    return this.seats.filter((s) => !s.out)
  }

  private bank(s: Seat, amount: number) {
    s.credits += amount
    this.bankNet += amount
  }

  private salary(s: Seat) {
    this.bank(s, s.firstSalary ?? this.now(this.salaryFrom, SALARY))
    s.firstSalary = undefined
  }

  /** Mức đang áp dụng ở vòng này. */
  private now(steps: readonly FromRound[], normal: number): number {
    const reached = steps.filter((x) => this.round >= x.round).sort((a, b) => b.round - a.round)
    return reached[0]?.value ?? normal
  }

  private districtOf(tile: number): DistrictId | null {
    const t = BOARD[tile]
    return t?.kind === 'lot' ? t.district : null
  }

  private spend(tile: number, amount: number) {
    const d = this.districtOf(tile)
    if (d) this.districts[d].spent += amount
  }

  /** Ghi lần ô đổi chủ và lần đầu có người đủ khu. */
  private ownersChanged() {
    this.ownerChanges.push(this.round)
    for (const d of DISTRICTS) {
      const stats = this.districts[d]
      if (stats.firstOwner >= 0) continue
      const owners = new Set(lotsIn(d).map((t) => this.h.owners[t.id]))
      const [only] = owners
      if (owners.size !== 1 || only === undefined) continue
      stats.firstOwner = Number(only)
      this.firstDistrictRound ||= this.round
    }
  }

  // ---------- Một lượt ----------

  turn(s: Seat) {
    s.doubles = 0
    this.manage(s)
    let again = true
    // Còn một người thì ván xong ngay, dù vừa ra đôi.
    while (again && !s.out && this.active().length > 1) {
      const dice: Dice = [1 + Math.floor(this.random() * 6), 1 + Math.floor(this.random() * 6)]
      again = s.signalLost ? this.lostRoll(s, dice) : this.normalRoll(s, dice)
    }
    if (!s.out) this.manage(s)
  }

  private normalRoll(s: Seat, dice: Dice): boolean {
    const r = takeRoll(s, dice)
    s.position = r.position
    s.doubles = r.doubles
    // `takeRoll` chỉ đổi CR khi có lương; trả qua `salary` để thử được mức lương lần đầu.
    if (r.passedSalary) this.salary(s)
    if (r.signalLost) {
      s.signalLost = true
      s.tries = 0
      return false
    }
    this.land(s)
    return r.rollAgain
  }

  private lostRoll(s: Seat, dice: Dice): boolean {
    const r = rollWhileLost({ position: s.position, credits: s.credits, tries: s.tries }, dice)
    s.tries = r.tries
    if (!r.released) return false
    s.signalLost = false
    s.position = r.position
    if (r.passedSalary) this.salary(s)
    // Trượt lần thứ ba: nợ đủ 50 rồi mới xử lý ô (BR-CN08-05).
    if (r.reason === 'forced' && !this.charge(s, null, SIGNAL_FEE)) return false
    this.land(s)
    return false
  }

  private land(s: Seat) {
    const tile = s.position
    const owner = this.h.owners[tile]
    const d = this.districtOf(tile)
    if (d) this.districts[d].visits++
    if (priceOf(tile) !== null && owner === undefined) return this.offer(s, tile)
    if (owner !== undefined && owner !== s.id) {
      const law = this.rentFrom.length === 0
      const due = rentOf(tile, this.h.owners, this.h.levels, this.h.mortgaged, law ? this.round : 1)
      if (!due) return
      const rent = Math.round(due.rent * this.now(this.rentFrom, 1))
      if (d) this.districts[d].rent += rent
      this.charge(s, this.seats[Number(owner)]!, rent)
    } else if (EVENT_TILES.includes(tile)) this.card(s)
    else if (tile === INFRA_TILE) this.charge(s, null, INFRA_FEE)
  }

  private card(s: Seat) {
    const { card, deck } = draw(this.deck, this.random)
    const levels = Object.keys(this.h.owners)
      .filter((t) => this.h.owners[t] === s.id)
      .map((t) => this.h.levels[t] ?? 0)
    const e = cardEffect(card, s.credits, levels)
    if (e.keep) {
      s.cards.push(card)
      this.deck = deck
      return
    }
    this.deck = returnCard(deck, card)
    if (cardKind(card) === 'maintenance') this.charge(s, null, e.amount)
    else this.bank(s, e.credits - s.credits)
  }

  /** Trả một khoản bắt buộc; thiếu thì trả nợ như bot của CN-13, không nổi thì phá sản. False là đã bị loại. */
  private charge(s: Seat, to: Seat | null, amount: number): boolean {
    const value = liquidationValue(s.id, s.credits, this.h.owners, this.h.levels, this.h.mortgaged)
    if (settleCharge(s.credits, amount, value) === 'bankrupt') {
      this.goBankrupt(s, to)
      return false
    }
    while (s.credits < amount) this.raise(s, amount - s.credits)
    s.credits -= amount
    if (to) to.credits += amount
    else this.bankNet -= amount
    return true
  }

  private raise(s: Seat, shortfall: number) {
    const move = botMove({ seat: s.id, turn: s.id, step: 'debt', bidding: false, shortfall, holdings: this.h })
    if (move?.type === 'mortgage') {
      const r = checkMortgage(move.tile, s.id, this.h.owners, this.h.levels, this.h.mortgaged)
      if (!r.ok) throw new Error(r.reason)
      this.h.mortgaged[move.tile] = true
      this.bank(s, r.value)
    } else if (move?.type === 'sellBuilding') {
      const r = checkSell(move.tile, s.id, this.h.owners, this.h.levels, this.h.bank)
      if (!r.ok) throw new Error(r.reason)
      this.h.levels[move.tile] = r.level
      this.h.bank = r.bank
      this.bank(s, r.refund)
    } else throw new Error('hết cách trả nợ khi giá trị thanh lý còn đủ')
  }

  private goBankrupt(s: Seat, to: Seat | null) {
    const r = bankrupt(s.id, to?.id ?? '', s.credits, this.h)
    this.h = r.holdings
    if (to) {
      to.credits += r.toCreditor
      this.bankNet += r.toCreditor - s.credits
    } else this.bankNet -= s.credits
    s.credits = 0
    s.out = true
    for (const c of s.cards) this.deck = returnCard(this.deck, c)
    s.cards = []
    this.firstOutTurn ||= this.turns + 1
    this.ownersChanged()
  }

  // ---------- Người chơi máy quyết định ----------

  /** Mua được ô này thì đủ khu. */
  private completes(id: string, tile: number): boolean {
    const d = this.districtOf(tile)
    return !!d && lotsIn(d).every((t) => t.id === tile || this.h.owners[t.id] === id)
  }

  private offer(s: Seat, tile: number) {
    const p = purchase(s.credits, tile)
    const keep = this.completes(s.id, tile) ? 0 : STYLES[s.style]
    if (p.ok && p.credits >= keep) {
      this.bank(s, -p.price)
      this.spend(tile, p.price)
      this.h.owners[tile] = s.id
      this.ownersChanged()
      return
    }
    this.auction(s, tile)
  }

  /** Giá sẵn sàng trả: gần giá niêm yết, cao hơn khi đủ khu hay chặn người khác đủ khu. */
  private bidOf(s: Seat, tile: number): number {
    const others = this.active().some((o) => o !== s && this.completes(o.id, tile))
    const want = this.completes(s.id, tile) ? 1.6 : others ? 1.2 : 0.8
    const keep = want > 1 ? 0 : STYLES[s.style]
    const bid = Math.floor(Math.min(priceOf(tile)! * want * (0.9 + this.random() * 0.2), s.credits - keep))
    return bid >= MIN_BID ? bid : 0
  }

  private auction(from: Seat, tile: number) {
    const order = this.active().map((s) => s.id)
    const priority = auctionPriority(order, from.id)
    let bidders = order
    for (const round of [1, 2] as const) {
      const bids = Object.fromEntries(bidders.map((id) => [id, this.bidOf(this.seats[Number(id)]!, tile)]))
      const r = resolveAuction(bids, round, priority)
      if ('rebid' in r) {
        bidders = r.rebid
        continue
      }
      if ('winner' in r) {
        this.bank(this.seats[Number(r.winner)]!, -r.price)
        this.spend(tile, r.price)
        this.h.owners[tile] = r.winner
        this.ownersChanged()
      }
      return
    }
  }

  /** Việc làm trong lượt mình: ra khỏi Mất tín hiệu, giao dịch, chuộc, xây. */
  private manage(s: Seat) {
    const keep = STYLES[s.style]
    if (s.signalLost && s.position === 9 && this.wantsOut(s)) this.leaveSignal(s)
    if (this.canTrade) this.tradeForDistrict(s)
    for (const key of Object.keys(this.h.mortgaged)) {
      const r = checkUnmortgage(Number(key), s.id, s.credits - keep, this.h.owners, this.h.mortgaged)
      if (!r.ok) continue
      this.bank(s, -r.cost)
      delete this.h.mortgaged[key]
    }
    for (;;) {
      const best = BOARD.flatMap((t) => {
        const r = checkBuild(t.id, s.id, s.credits - keep, this.h.owners, this.h.levels, this.h.bank, this.h.mortgaged)
        if (!r.ok || t.kind !== 'lot') return []
        const gain = t.houseRent[r.level - 1]! - (r.level > 1 ? t.houseRent[r.level - 2]! : t.rent * 2)
        return [{ tile: t.id, r, score: gain / r.cost }]
      }).sort((a, b) => b.score - a.score)[0]
      if (!best) return
      this.bank(s, -best.r.cost)
      this.spend(best.tile, best.r.cost)
      this.h.levels[best.tile] = best.r.level
      this.h.bank = best.r.bank
    }
  }

  /** Còn nhiều lô trống thì muốn ra ngay; về cuối ván ở lại tránh tiền thuê. */
  private wantsOut(s: Seat): boolean {
    const free = BOARD.filter((t) => priceOf(t.id) !== null && this.h.owners[t.id] === undefined).length
    return free >= 4 && (s.cards.length > 0 || s.credits >= SIGNAL_FEE + STYLES[s.style])
  }

  private leaveSignal(s: Seat) {
    const card = s.cards[0]
    if (card) {
      const r = usePass(s.cards, card, this.deck)
      if (!r.ok) return
      s.cards = r.held
      this.deck = r.deck
    } else {
      const r = payToLeave(s.credits)
      if (!r.ok) return
      this.bank(s, r.credits - s.credits)
    }
    s.signalLost = false
    s.tries = 0
  }

  /** Tìm một giao dịch để đủ khu, theo đúng gợi ý mà người chơi thấy trong game (CN-23). */
  private tradeForDistrict(s: Seat) {
    const partners = this.active().map((x) => x.id)
    for (const { offer } of suggestTrades(s.id, this.h.owners, partners)) {
      const other = this.seats[Number(offer.to)]!
      if (s.credits - offer.give.credits < (offer.give.tiles.length ? 0 : STYLES[s.style])) continue
      const assets = {
        owners: this.h.owners,
        levels: this.h.levels,
        credits: Object.fromEntries(this.seats.map((x) => [x.id, x.credits])),
        cards: Object.fromEntries(this.seats.map((x) => [x.id, x.cards])),
        active: partners,
      }
      if (!checkTrade(offer, assets).ok) continue
      const r = applyTrade(offer, assets)
      this.h.owners = r.owners
      s.credits = r.credits[s.id]!
      other.credits = r.credits[other.id]!
      this.trades++
      this.ownersChanged()
      return
    }
  }
}

export function simulate(o: SimOptions): SimResult {
  const g = new Sim(o)
  const maxRounds = o.maxRounds ?? MAX_ROUNDS
  const total = () => g.seats.reduce((n, s) => n + s.credits, 0)
  g.money.push(total())
  while (g.active().length > 1 && g.round <= maxRounds) {
    for (const s of g.seats) {
      if (s.out || g.active().length < 2) continue
      g.turn(s)
      g.turns++
      o.onTurn?.({ credits: g.seats.map((x) => x.credits), bankNet: g.bankNet, holdings: g.h })
    }
    if (g.active().length > 1) {
      g.round++
      g.money.push(total())
    }
  }
  const left = g.active()
  return {
    winner: left.length === 1 ? Number(left[0]!.id) : -1,
    styles: g.seats.map((s) => s.style),
    rounds: Math.min(g.round, maxRounds),
    turns: g.turns,
    firstOutTurn: g.firstOutTurn,
    firstDistrictRound: g.firstDistrictRound,
    ownerChanges: g.ownerChanges,
    money: g.money,
    trades: g.trades,
    districts: g.districts,
  }
}

/** Nhà và khách sạn đang trên bàn, để kiểm kho. */
export function built(h: Holdings): { houses: number; hotels: number } {
  const levels = Object.values(h.levels)
  return {
    houses: levels.reduce((n, l) => n + (l === HOTEL_LEVEL ? 0 : l), 0),
    hotels: levels.filter((l) => l === HOTEL_LEVEL).length,
  }
}
