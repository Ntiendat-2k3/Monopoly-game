import {
  BOARD,
  CARDS,
  DISTRICTS,
  FESTIVAL_TILE,
  HOTEL_LEVEL,
  MAX_BUILD_PER_VISIT,
  SALARY,
  SIGNAL_FEE,
  SIGNAL_LOST_TILE,
  applyTrade,
  bankrupt,
  bestFestival,
  botMove,
  buildCostOf,
  canTakeOver,
  cardAmount,
  cardLot,
  cardMove,
  checkBuild,
  checkSales,
  checkTrade,
  festivalAfter,
  levelOf,
  liquidationValue,
  lotsIn,
  newDecks,
  payToLeave,
  pickCard,
  priceOf,
  purchase,
  rentOf,
  returnCard,
  rollWhileLost,
  settleCharge,
  startCredits,
  suggestTrades,
  takeRoll,
  usePass,
  type DeckId,
  type Decks,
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
  /** Tiền thuê nhân hệ số từ một vòng, thay cho luật thuê theo vòng; bỏ trống thì theo luật */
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
  /** CR đã bỏ ra để mua, mua lại và xây ở khu */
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
  /** Số lần mua lại đất (CN-27), chọn chỗ mở hội chợ (CN-26) */
  takeOvers: number
  festivals: number
  /** Số lần rút mỗi bộ thẻ */
  draws: Record<DeckId, number>
  /** Mỗi lần xây: ô được xây và ô đang đứng */
  builds: { tile: number; position: number }[]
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
  h: Holdings = { owners: {}, levels: {} }
  decks: Decks
  festival = -1
  lastDice = 0
  /** Ngân hàng chi trừ thu, để kiểm sổ tiền (AC-02) */
  bankNet = 0
  round = 1
  turns = 0
  firstOutTurn = 0
  firstDistrictRound = 0
  ownerChanges: number[] = []
  money: number[] = []
  trades = 0
  takeOvers = 0
  festivals = 0
  readonly draws: Record<DeckId, number> = { 'hen-xui': 0, 'troi-oi': 0 }
  readonly builds: { tile: number; position: number }[] = []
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
    this.decks = newDecks(this.random)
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
    this.festival = festivalAfter(this.festival, this.h.owners)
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
      this.lastDice = dice[0] + dice[1]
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
    this.land(s, r.rollAgain)
    // Thẻ Quên đóng cước: hết lượt dù vừa ra đôi.
    return r.rollAgain && !s.signalLost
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

  /** `again`: vừa ra đôi, còn được tung tiếp nên khỏi trả thuê (BR-CN04-L5). */
  private land(s: Seat, again = false) {
    const tile = s.position
    const t = BOARD[tile]!
    const owner = this.h.owners[tile]
    const d = this.districtOf(tile)
    if (d) this.districts[d].visits++
    if (priceOf(tile) !== null) {
      if (owner === undefined) this.offer(s, tile)
      else if (owner === s.id) this.build(s, tile, MAX_BUILD_PER_VISIT)
      else if (!again && this.payRent(s, this.seats[Number(owner)]!, tile)) this.takeOver(s, this.seats[Number(owner)]!, tile)
    } else if (t.kind === 'event') this.card(s, t.deck)
    else if (t.kind === 'fee') this.charge(s, null, t.amount)
    else if (tile === FESTIVAL_TILE) {
      const pick = bestFestival(s.id, this.h)
      if (pick === null) return
      this.festival = pick
      this.festivals++
    }
  }

  private payRent(s: Seat, owner: Seat, tile: number): boolean {
    const law = this.rentFrom.length === 0
    const due = rentOf({ tile, ...this.h, round: law ? this.round : 1, diceTotal: this.lastDice, festival: this.festival })!
    const rent = Math.ceil(due.rent * this.now(this.rentFrom, 1))
    const d = this.districtOf(tile)
    if (d) this.districts[d].rent += rent
    return this.charge(s, owner, rent)
  }

  private card(s: Seat, deck: DeckId) {
    this.draws[deck]++
    const { card, decks } = pickCard(this.decks, deck, 0, this.random)
    const { kind } = CARDS[card]!.effect
    if (kind === 'keep') {
      s.cards.push(card)
      this.decks = decks
      return
    }
    this.decks = returnCard(decks, card)
    const move = cardMove(card, s.position)
    if (move) {
      s.position = move.position
      if (move.passedSalary) this.salary(s)
      this.land(s)
    } else if (kind === 'lost') {
      // Người chơi máy đi theo cai ngục ngay.
      s.position = SIGNAL_LOST_TILE
      s.signalLost = true
      s.tries = 0
    } else if (kind === 'raise' || kind === 'collapse') {
      const tile = cardLot(kind, s.id, this.h)
      if (tile === null) return
      const level = levelOf(this.h.levels, tile) + (kind === 'raise' ? 1 : -1)
      if (level > 0) this.h.levels[tile] = level
      else delete this.h.levels[tile]
    } else {
      const levels = Object.keys(this.h.owners)
        .filter((t) => this.h.owners[t] === s.id)
        .map((t) => this.h.levels[t] ?? 0)
      const amount = cardAmount(card, levels, s.credits)
      if (kind === 'gain') this.bank(s, amount)
      else if (kind === 'collect' || kind === 'share') {
        for (const other of this.active()) {
          if (other === s) continue
          const [from, to] = kind === 'collect' ? [other, s] : [s, other]
          const paid = Math.min(from.credits, amount)
          from.credits -= paid
          to.credits += paid
        }
      } else if (amount > 0) this.charge(s, null, amount)
    }
  }

  /** Trả một khoản bắt buộc; thiếu thì trả nợ như bot của CN-13, không nổi thì phá sản. False là đã bị loại. */
  private charge(s: Seat, to: Seat | null, amount: number): boolean {
    const value = liquidationValue(s.id, s.credits, this.h.owners, this.h.levels)
    if (settleCharge(s.credits, amount, value) === 'bankrupt') {
      this.goBankrupt(s, to)
      return false
    }
    if (s.credits < amount) this.raise(s, amount - s.credits)
    s.credits -= amount
    if (to) to.credits += amount
    else this.bankNet -= amount
    return true
  }

  private raise(s: Seat, shortfall: number) {
    const move = botMove({ seat: s.id, turn: s.id, step: 'debt', shortfall, holdings: this.h })
    if (move?.type !== 'payDebt') throw new Error('bot không trả nợ')
    const r = checkSales(move.sales, s.id, this.h)
    if (!r.ok || r.raised < shortfall) throw new Error('hết cách trả nợ khi giá trị thanh lý còn đủ')
    this.h = r.holdings
    this.bank(s, r.raised)
    if (move.sales.some((x) => x.land)) this.ownersChanged()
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
    for (const c of s.cards) this.decks = returnCard(this.decks, c)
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
    if (!p.ok || p.credits < keep) return
    this.bank(s, -p.price)
    this.spend(tile, p.price)
    this.h.owners[tile] = s.id
    this.ownersChanged()
    // Mua kèm nhà: tối đa 1 cấp (YC-69).
    this.build(s, tile, 1)
  }

  /** Xây tới `max` cấp ở ô đang đứng, miễn còn giữ lại đủ CR theo kiểu chơi. */
  private build(s: Seat, tile: number, max: number) {
    if (buildCostOf(tile) === 0) return
    for (let add = max; add > 0; add--) {
      const r = checkBuild({ tile, add, position: s.position, player: s.id, credits: s.credits - STYLES[s.style], ...this.h })
      if (!r.ok) continue
      this.bank(s, -r.cost)
      this.spend(tile, r.cost)
      this.h.levels[tile] = r.level
      this.builds.push({ tile, position: s.position })
      return
    }
  }

  /** Mua lại khi nhờ đó đủ khu, hoặc khi giá không quá một phần ba số CR đang có. */
  private takeOver(s: Seat, owner: Seat, tile: number) {
    const price = canTakeOver({ tile, player: s.id, credits: s.credits - STYLES[s.style], ...this.h })
    if (price === null || !(this.completes(s.id, tile) || price * 3 <= s.credits)) return
    s.credits -= price
    owner.credits += price
    this.spend(tile, price)
    this.h.owners[tile] = s.id
    this.takeOvers++
    this.ownersChanged()
  }

  /** Việc làm trong lượt mình ngoài lúc đứng ô: ra khỏi Mất tín hiệu, giao dịch. */
  private manage(s: Seat) {
    if (s.signalLost && this.wantsOut(s)) this.leaveSignal(s)
    if (this.canTrade) this.tradeForDistrict(s)
  }

  /** Còn nhiều lô trống thì muốn ra ngay; về cuối ván ở lại tránh tiền thuê. */
  private wantsOut(s: Seat): boolean {
    const free = BOARD.filter((t) => priceOf(t.id) !== null && this.h.owners[t.id] === undefined).length
    return free >= 4 && (s.cards.length > 0 || s.credits >= SIGNAL_FEE + STYLES[s.style])
  }

  private leaveSignal(s: Seat) {
    const card = s.cards[0]
    if (card) {
      const r = usePass(s.cards, card, this.decks)
      if (!r.ok) return
      s.cards = r.held
      this.decks = r.decks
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
    for (const { offer } of suggestTrades(s.id, this.h.owners, partners, this.h.levels)) {
      const other = this.seats[Number(offer.to)]!
      if (s.credits - offer.give.credits < (offer.give.tiles.length ? 0 : STYLES[s.style])) continue
      const assets = {
        owners: this.h.owners,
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
    takeOvers: g.takeOvers,
    festivals: g.festivals,
    draws: g.draws,
    builds: g.builds,
    districts: g.districts,
  }
}

/** Cấp nhà sai: ngoài 0–5, hay còn nhà ở ô vô chủ (AC-02). */
export function badLevels(h: Holdings): string[] {
  return Object.keys(h.levels).filter((t) => {
    const level = levelOf(h.levels, Number(t))
    return level < 0 || level > HOTEL_LEVEL || !h.owners[t]
  })
}
