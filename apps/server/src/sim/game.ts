import {
  BANK_RATE,
  BANK_TERM,
  BOARD,
  CARDS,
  DISTRICTS,
  FESTIVAL_TILE,
  HOTEL_LEVEL,
  LOAN_STEP,
  MAX_BUILD_PER_VISIT,
  OWED_RENT_TERM,
  SALARY,
  SIGNAL_FEE,
  SIGNAL_LOST_TILE,
  advance,
  applyTrade,
  mawAt,
  pushedBack,
  riftOf,
  riftTargets,
  sinkHits,
  sinksAt,
  stepsTo,
  treasureAt,
  whirlTo,
  BLESS_GIFT,
  EGG_CRACKS,
  HATCHLING_FOOD,
  LOCK_ROUNDS,
  LOTUS_COUNT,
  STATIONS,
  WIND_STEPS,
  blessed,
  canMirror,
  cometLot,
  eatsAt,
  lockChoices,
  lotusAt,
  nextSide,
  LANTERN_GIFT,
  LANTERN_ROUND,
  LION_FROM,
  LION_GIFT,
  LUCKY_GIFT,
  NEW_YEAR_GIFT,
  NEW_YEAR_ROUND,
  OFFERING,
  gives,
  lionLot,
  luckyOne,
  randomIsle,
  type IslePick,
  onLotus,
  peachLot,
  floodAt,
  isFlooded,
  perchAt,
  ringRoll,
  ringWalk,
  skyOf,
  skyRent,
  thunderLot,
  treatOf,
  type Isle,
  type RingRoll,
  bankLimit,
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
  dueLoan,
  catchThief,
  canHaunt,
  ghostAt,
  hauntOdds,
  scare,
  DRIFTS,
  driftAmount,
  takePass,
  driftAt,
  kindCard,
  NO_THIEF,
  openDrift,
  passes,
  poorestAt,
  settleTribute,
  sprayAt,
  stormHits,
  stormWarning,
  thiefMove,
  tributeSeats,
  tributeShare,
  festivalAfter,
  freeHoldings,
  houseSaleValue,
  landSaleValue,
  levelOf,
  liquidationValue,
  loanTotal,
  loansAfterExit,
  lotsIn,
  newDecks,
  payToLeave,
  pickCard,
  pointCard,
  priceOf,
  purchase,
  rentOf,
  returnCard,
  rollWhileLost,
  settleCharge,
  startCredits,
  suggestTrades,
  takeRoll,
  TRANSFER_TILE,
  usePass,
  type DeckId,
  type Decks,
  type Dice,
  type DistrictId,
  type Holdings,
  type Loan,
  type Thief,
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
  /** Cho vay (CN-35): ngân hàng, bạn bè, năn nỉ tiền thuê; bỏ trống thì có cả ba */
  loans?: { bank: boolean; friends: boolean; beg: boolean }
  /** Kiểu đảo từ vòng 21 (CN-41); bỏ trống thì mỗi ván một kiểu ngẫu nhiên */
  isle?: IslePick
  /** Tắt bớt chuyện lúc sang vòng (CN-37, CN-38) để đo riêng từng thứ */
  without?: readonly Happening[]
  /** Gọi sau mỗi lượt, để test kiểm sổ tiền */
  onTurn?: (g: SimView) => void
}
export const HAPPENINGS = ['rong', 'cong', 'trom', 'cua-troi', 'bao', 'ba-con', 'vo-dao', 'ma', 'rong-con', 'chuc-phuc', 'may', 'nuoc-dang', 'gop-den', 'giao-thua', 'dang-le', 'lan', 'li-xi'] as const
/** Rồng phun nước, rồng đòi cống, tên trộm, của trôi dạt, bão, bà con thương, đảo đổi hình ở vòng 21 (CN-39, CN-41), ma cháy túi (CN-40); trên đảo bay: rồng con ăn, về nhà mình được chúc phúc, ô mây và ô sen (CN-41); trên map Tết: góp lồng đèn, giao thừa, dâng lễ, mừng lân, lì xì (CN-42). */
export type Happening = (typeof HAPPENINGS)[number]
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
  /** Số lần vay ngân hàng, vay bạn, ghi nợ và giảm nửa tiền thuê, ô làm tin về chủ nợ (CN-35) */
  loaned: { bank: number; friends: number; owed: number; halved: number; seized: number }
  /** Chuyện lúc sang vòng (CN-38): số lần và số CR đổi tay của từng thứ */
  events: Record<Happening, { times: number; moved: number }>
  /** Ô khe (CN-39): số lần vào từng ô theo thứ tự 40–47, số lần bị sóng đẩy, số CR vảy đỡ cho */
  rifts: { visits: number[]; pushed: number; shielded: number }
  /** Kiểu đảo của ván này từ vòng 21 */
  isle: IslePick
  /** Đảo bay (CN-41): số lần vào ô mây, ô sen; số lần lên vòng sen; số CR thuê được giảm; số lần và CR thuê trả ngoài lượt */
  sky: { visits: number; climbs: number; cut: number; visited: number; visitPaid: number }
  /** Số lần bắt được trộm, số CR lấy lại */
  caught: { times: number; loot: number }
  /** Số lần đòi cống mà góp thiếu */
  shortTributes: number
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
  scale: boolean
  half: boolean
  pardon: boolean
  rainbow: boolean
  ringFrom: number
  ringLeft: number
  out: boolean
  /** Làm ma thì đang ám ô nào, -1 là chưa */
  haunt: number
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
  readonly lending: { bank: boolean; friends: boolean; beg: boolean }
  loans: Loan[] = []
  loaned = { bank: 0, friends: 0, owed: 0, halved: 0, seized: 0 }
  readonly salaryFrom: readonly FromRound[]
  readonly rentFrom: readonly FromRound[]
  readonly without: ReadonlySet<Happening>
  thief: Thief = NO_THIEF
  drift = -1
  storm = -1
  flood = -1
  shortTributes = 0
  /** Vòng đảo vỡ bốn. */
  sunk = 0
  isle: Isle = ''
  readonly shape: IslePick
  sky = { cracks: 0, hatched: 0, side: 0, home: -1, eclipse: 0, last: -1, locks: {} as Record<string, number> }
  skyStats = { visits: 0, climbs: 0, cut: 0, visited: 0, visitPaid: 0 }
  rifts = { visits: Array<number>(8).fill(0), pushed: 0, shielded: 0 }
  readonly events = Object.fromEntries(HAPPENINGS.map((h) => [h, { times: 0, moved: 0 }])) as Record<Happening, { times: number; moved: number }>

  constructor(o: SimOptions) {
    this.random = seeded(o.seed)
    this.canTrade = o.trade ?? true
    this.lending = o.loans ?? { bank: true, friends: true, beg: true }
    this.salaryFrom = o.salaryFrom ?? []
    this.rentFrom = o.rentFrom ?? []
    this.without = new Set(o.without)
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
      scale: false,
      half: false,
      pardon: false,
      rainbow: false,
      ringFrom: -1,
      ringLeft: 0,
      out: false,
      haunt: -1,
    }))
    this.decks = newDecks(this.random)
    this.shape = o.isle ?? randomIsle(this.random)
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

  private mark(h: Happening, moved: number) {
    this.events[h].times++
    this.events[h].moved += moved
  }

  private purses() {
    return Object.fromEntries(this.active().map((s) => [s.id, s.credits]))
  }

  /** Chuyện lúc sang vòng, theo đúng thứ tự của `GameRoom` (CN-37, CN-38). */
  newRound() {
    const on = (h: Happening) => !this.without.has(h)
    const { round, random } = this
    if (on('trom') && this.isle !== 'sky' && this.isle !== 'tet') {
      const r = thiefMove(this.thief, round, this.active().filter((s) => !s.signalLost), random, this.isle)
      for (const x of r.robbed) this.bank(this.seats[Number(x.id)]!, -x.amount)
      if (r.from >= 0) this.mark('trom', r.robbed.reduce((n, x) => n + x.amount, 0))
      this.thief = r.thief
    }
    if (on('vo-dao') && sinksAt(round, this.isle)) {
      this.isle = this.shape
      this.sunk = round
      if (this.isle !== 'broken') {
        this.thief = NO_THIEF
        this.storm = -1
        this.mark('vo-dao', 0)
      }
      if (this.isle === 'sky') this.sky.side = nextSide(-1, this.round, random)
    }
    if (on('vo-dao') && this.isle === 'broken' && round === this.sunk) {
      const hits = sinkHits(this.active().map((s) => s.id), this.h)
      for (const { tile } of hits) {
        const level = levelOf(this.h.levels, tile) - 1
        if (level > 0) this.h.levels[tile] = level
        else delete this.h.levels[tile]
      }
      this.mark('vo-dao', hits.reduce((n, { tile }) => n + buildCostOf(tile), 0))
    }
    const tet = this.isle === 'tet'
    if (tet) this.tetRound()
    const gift = on('rong') && !tet ? sprayAt(round) : 0
    if (gift) {
      for (const s of this.active()) this.bank(s, gift)
      this.mark('rong', gift * this.active().length)
    }
    const flies = gift > 0 || (on('cong') && tributeSeats(round, this.purses()).length > 0)
    if (this.isle === 'sky') this.skyRound(flies)
    if (this.isle === 'broken' && flies)
      for (const s of this.active()) {
        if (!riftOf(s.position)) continue
        s.position = pushedBack(s.position)
        this.rifts.pushed++
      }
    if (this.isle === 'broken' && flies && on('nuoc-dang')) this.flood = floodAt(round, this.flood, random)
    if (this.storm >= 0) {
      const hit = stormHits(this.storm, this.h)
      for (const tile of hit) {
        const level = levelOf(this.h.levels, tile) - 1
        if (level > 0) this.h.levels[tile] = level
        else delete this.h.levels[tile]
      }
      this.mark('bao', hit.reduce((n, tile) => n + buildCostOf(tile), 0))
    }
    this.storm = on('bao') && this.isle !== 'sky' && !tet ? stormWarning(round, this.h, random) : -1
    if (on('cua-troi')) this.drift = Math.max(this.drift, driftAt(round, this.drift, this.active().map((s) => s.position), random))
    const poor = on('ba-con') ? poorestAt(round, this.purses(), this.h) : ''
    if (poor) {
      const { card, decks } = kindCard(this.decks)
      this.decks = decks
      this.bank(this.seats[Number(poor)]!, cardAmount(card, []))
      this.mark('ba-con', cardAmount(card, []))
    }
    this.hauntAll()
    const asked = on('cong') && !tet ? tributeSeats(round, this.purses()) : []
    const payers = asked.filter((id) => !this.seats[Number(id)]!.pardon)
    for (const id of asked) if (!payers.includes(id)) this.seats[Number(id)]!.pardon = false
    if (payers.length < 2) return
    const r = settleTribute(Object.fromEntries(payers.map((id) => [id, this.offering(this.seats[Number(id)]!)])), this.purses(), tributeShare(round), random)
    for (const id of payers) this.bank(this.seats[Number(id)]!, -r.paid[id]!)
    this.mark('cong', Object.values(r.paid).reduce((a, b) => a + b, 0))
    if (r.victim) this.shortTributes++
  }

  /** Như `GameRoom.tetRound`. */
  private tetRound() {
    const { round, random } = this
    const on = (h: Happening) => !this.without.has(h)
    const playing = this.active()
    const ids = playing.map((s) => s.id)
    if (round === LANTERN_ROUND && on('gop-den')) for (const s of playing) this.give(s, LANTERN_GIFT, 'gop-den')
    if (round === NEW_YEAR_ROUND && on('giao-thua')) {
      for (const s of playing) this.bank(s, NEW_YEAR_GIFT)
      this.mark('giao-thua', NEW_YEAR_GIFT * playing.length)
    }
    if (round < LION_FROM) return
    const lot = on('lan') ? lionLot(this.h, ids, random) : -1
    if (lot >= 0) this.give(this.seats[Number(this.h.owners[lot])]!, LION_GIFT, 'lan')
    const lucky = on('li-xi') ? luckyOne(ids, random) : ''
    if (!lucky) return
    this.bank(this.seats[Number(lucky)]!, LUCKY_GIFT)
    this.mark('li-xi', LUCKY_GIFT)
  }

  private give(s: Seat, amount: number, h: Happening) {
    const paid = gives(amount, s.credits)
    this.bank(s, -paid)
    this.mark(h, paid)
  }

  /** Người chơi máy góp cống: cẩn thận luôn góp phần đều, hai kiểu kia thỉnh thoảng ăn ké. */
  private offering(s: Seat): number {
    const x = this.random()
    const cheat = { 'can-than': 0, 'vua-phai': 0.2, lieu: 0.45 }[s.style]
    if (x < cheat) return 0
    const share = tributeShare(this.round)
    return x > 0.92 && s.credits >= 8 * share ? 2 * share : share
  }

  /** Vừa đi `steps` ô tới chỗ đang đứng: nhặt vali trên đường, bắt trộm ở đúng ô đó. */
  private arrive(s: Seat, steps: number) {
    if (passes(s.position, steps, this.drift, this.isle)) {
      this.drift = -1
      const pass = takePass(this.decks)
      const lot = cardLot('raise', s.id, this.h)
      const item = openDrift(this.random, { pass: !!pass, brick: lot !== null, scale: !s.scale })
      const amount = driftAmount(item, this.round, s.credits)
      this.bank(s, amount)
      this.mark('cua-troi', amount)
      if (DRIFTS[item]!.gift === 'pass' && pass) {
        this.decks = pass.decks
        s.cards.push(pass.card)
      }
      if (DRIFTS[item]!.gift === 'scale') s.scale = true
      if (DRIFTS[item]!.gift === 'brick' && lot !== null) this.h.levels[lot] = levelOf(this.h.levels, lot) + 1
    }
    const caught = catchThief(this.thief, s.position, this.round)
    if (caught) {
      this.thief = caught.thief
      this.caught++
      this.loot += caught.bag
      this.bank(s, caught.bag)
    }
    if (!ghostAt(s.position, this.ghosts(), this.isle)) return
    const { to, amount } = scare(s.id, this.purses(), this.active().map((x) => x.id), this.h, this.round)
    s.credits -= amount
    if (to) this.seats[Number(to)]!.credits += amount
    this.mark('ma', amount)
  }

  private ghosts() {
    return this.seats.filter((s) => s.out).map((s) => ({ id: s.id, tile: s.haunt }))
  }

  /** Người chơi máy làm ma: đầu vòng dời tới chỗ dễ trúng nhất. */
  private hauntAll() {
    if (this.without.has('ma')) return
    const odds = (tile: number) => this.active().reduce((n, s) => n + (s.signalLost ? 0 : hauntOdds(tile, s.position, this.isle)), 0)
    for (const g of this.seats.filter((s) => s.out)) {
      const free = BOARD.map((t) => t.id).filter((t) => t === g.haunt || canHaunt(t, this.ghosts()))
      g.haunt = free.reduce((a, b) => (odds(b) > odds(a) ? b : a))
    }
  }
  caught = 0
  loot = 0

  private salary(s: Seat) {
    this.bank(s, s.firstSalary ?? this.now(this.salaryFrom, SALARY))
    s.firstSalary = undefined
    if (this.isle === 'tet' && !this.without.has('dang-le')) this.give(s, OFFERING, 'dang-le')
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

  // ---------- Đảo bay thánh quang (CN-41) ----------

  /** Như `GameRoom.skyRound`. */
  private skyRound(flies: boolean) {
    const { sky, round, random } = this
    const on = (h: Happening) => !this.without.has(h)
    if (flies) {
      sky.side = nextSide(sky.side, round, random)
      if (sky.hatched === 0 && ++sky.cracks >= EGG_CRACKS) sky.hatched = round
      if (!on('chuc-phuc')) sky.side = -1
    }
    if (on('rong-con') && eatsAt(round, sky.hatched)) {
      const bites = this.active().map((s) => [s, Math.min(HATCHLING_FOOD, s.credits)] as const)
      for (const [s, bite] of bites) this.bank(s, -bite)
      this.mark('rong-con', bites.reduce((n, [, bite]) => n + bite, 0))
    }
    sky.home = on('rong-con') ? perchAt(round, sky.hatched, sky.home, this.h, random) : -1
  }

  private ringTurn(s: Seat, dice: Dice): boolean {
    const r = ringRoll({ position: s.position, from: s.ringFrom, left: s.ringLeft, doubles: s.doubles }, dice)
    if (r.caught) {
      this.toJail(s)
      return false
    }
    this.walkRing(s, r, dice[0] === dice[1])
    return dice[0] === dice[1] && !s.signalLost && !s.out
  }

  private walkRing(s: Seat, r: RingRoll, again: boolean) {
    s.doubles = r.doubles
    s.position = r.position
    s.ringLeft = r.left
    if (r.down) {
      s.ringFrom = -1
      this.arrive(s, 1)
      this.landTile(s, again)
    } else this.landSky(s, again)
  }

  private toJail(s: Seat) {
    s.position = SIGNAL_LOST_TILE
    s.signalLost = true
    s.tries = 0
    s.ringFrom = -1
  }

  /** Đứng ở bến: người chơi máy lên vòng sen nửa số lần. */
  private climb(s: Seat) {
    if (s.signalLost || !STATIONS.includes(s.position) || this.without.has('may') || this.random() < 0.5) return
    s.ringFrom = s.position
    s.ringLeft = LOTUS_COUNT
    s.position = lotusAt(s.position)
    this.skyStats.climbs++
  }

  /** Cầu Vồng: chọn số bước tới ô của mình hay ô vô chủ gần 7 nhất. Trả về còn được tung nữa không. */
  private steer(s: Seat): boolean {
    s.rainbow = false
    const choices = [7, 6, 8, 5, 9, 4, 10, 3, 11, 2, 12]
    if (s.ringFrom >= 0) {
      this.walkRing(s, ringWalk({ position: s.position, from: s.ringFrom, left: s.ringLeft, doubles: s.doubles }, 7), false)
      return false
    }
    const safe = (steps: number) => {
      const to = advance(s.position, steps, 'sky').position
      const owner = this.h.owners[to]
      return to !== TRANSFER_TILE && (owner === undefined || owner === s.id)
    }
    const steps = choices.find(safe) ?? 7
    const move = advance(s.position, steps, 'sky')
    s.position = move.position
    this.arrive(s, steps)
    if (move.passedSalary) this.salary(s)
    if (s.position === TRANSFER_TILE) this.toJail(s)
    else this.land(s)
    return false
  }

  /** Trả thuê ngoài lượt: có bao nhiêu trả bấy nhiêu (BR-CN41-06). */
  private payVisit(guest: Seat, tile: number) {
    const due = rentOf({ tile, ...this.h, round: this.round, diceTotal: this.lastDice, festival: this.festival })
    if (!due || due.rent === 0) return
    const paid = Math.min(treatOf(due.rent, tile, this.round, this.sky), guest.credits)
    if (paid === 0) return
    guest.credits -= paid
    this.seats[Number(due.owner)]!.credits += paid
    this.skyStats.visited++
    this.skyStats.visitPaid += paid
  }

  private landSky(s: Seat, again: boolean): boolean {
    const { power } = skyOf(s.position)!
    if (this.without.has('may')) return false
    this.skyStats.visits++
    this.mark('may', 0)
    const rich = () => this.active().filter((x) => x !== s && !x.signalLost).sort((a, b) => b.credits - a.credits)[0]
    const raise = (lot: number | null, by: number) => {
      if (lot === null) return
      const level = levelOf(this.h.levels, lot) + by
      if (level > 0) this.h.levels[lot] = level
      else delete this.h.levels[lot]
    }
    if (power === 'peach') raise(peachLot(s.id, this.h), 1)
    else if (power === 'thunder') raise(thunderLot(this.h), -1)
    else if (power === 'rainbow' || power === 'pardon') s[power] = true
    else if (power === 'star') s.half = true
    else if (power === 'eclipse') this.sky.eclipse = this.round
    else if (power === 'lock') {
      const [lot] = lockChoices(s.id, this.h)
      if (lot !== undefined) this.sky.locks[lot] = this.round + LOCK_ROUNDS
    } else if (power === 'bell') {
      for (const x of this.active()) if (x !== s && this.h.owners[x.position] === s.id) this.payVisit(x, x.position)
    } else if (power === 'wind') {
      for (const x of this.active()) {
        if (x.signalLost || onLotus(x.position)) continue
        const move = advance(x.position, WIND_STEPS, 'sky')
        x.position = move.position
        if (move.passedSalary) this.salary(x)
      }
    } else if (power === 'comet') {
      const guest = rich()
      const lot = cometLot(s.id, this.h, this.random)
      if (guest && lot !== null) {
        guest.ringFrom = -1
        guest.position = lot
        this.payVisit(guest, lot)
      }
    } else if (power === 'ladder') {
      const down = STATIONS.find((t) => this.h.owners[t] === undefined || this.h.owners[t] === s.id) ?? STATIONS[0]!
      s.ringFrom = -1
      s.position = down
      this.arrive(s, 1)
      this.landTile(s, again)
    } else if (power === 'mirror' && canMirror(this.sky.last)) {
      s.position = this.sky.last
      this.arrive(s, 1)
      return this.land(s, again)
    }
    return false
  }

  // ---------- Một lượt ----------

  turn(s: Seat) {
    s.doubles = 0
    if (!this.settleLoans(s)) return
    this.manage(s)
    let again = true
    if (s.rainbow && !s.signalLost) {
      again = this.steer(s)
      if (s.out) return
    }
    // Còn một người thì ván xong ngay, dù vừa ra đôi.
    while (again && !s.out && this.active().length > 1) {
      const dice: Dice = [1 + Math.floor(this.random() * 6), 1 + Math.floor(this.random() * 6)]
      this.lastDice = dice[0] + dice[1]
      again = s.signalLost ? this.lostRoll(s, dice) : s.ringFrom >= 0 ? this.ringTurn(s, dice) : this.normalRoll(s, dice)
    }
    if (!s.out) this.manage(s)
    this.sky.last = s.position
  }

  private normalRoll(s: Seat, dice: Dice): boolean {
    const r = takeRoll(s, dice, this.isle)
    s.position = r.position
    s.doubles = r.doubles
    if (!r.signalLost) this.arrive(s, dice[0] + dice[1])
    // `takeRoll` chỉ đổi CR khi có lương; trả qua `salary` để thử được mức lương lần đầu.
    if (r.passedSalary) this.salary(s)
    if (r.signalLost) {
      s.signalLost = true
      s.tries = 0
      return false
    }
    const more = this.land(s, r.rollAgain)
    // Thẻ Quên đóng cước: hết lượt dù vừa ra đôi.
    return (r.rollAgain || more) && !s.signalLost
  }

  private lostRoll(s: Seat, dice: Dice): boolean {
    const r = rollWhileLost({ position: s.position, credits: s.credits, tries: s.tries }, dice, this.isle)
    s.tries = r.tries
    if (!r.released) return false
    s.signalLost = false
    s.position = r.position
    this.arrive(s, dice[0] + dice[1])
    if (r.passedSalary) this.salary(s)
    // Trượt lần thứ ba: nợ đủ 50 rồi mới xử lý ô (BR-CN08-05).
    if (r.reason === 'forced' && !this.charge(s, null, SIGNAL_FEE)) return false
    return this.land(s)
  }

  /** `again`: vừa ra đôi, còn được tung tiếp nên khỏi trả thuê (BR-CN04-L5). Trả về có được tung thêm nhờ Ngọc Rồng không. */
  private land(s: Seat, again = false): boolean {
    const rift = riftOf(s.position)
    if (rift) return this.landRift(s, again)
    if (skyOf(s.position)) return this.landSky(s, again)
    this.landTile(s, again)
    if (this.isle === 'sky' && !s.out) this.climb(s)
    return false
  }

  /** Người chơi máy ở ô khe (CN-39): thổi người giàu nhất, cưỡi rồng về ô 00 lấy lương, đổi chỗ với người đứng ở đất liền. */
  private landRift(s: Seat, again: boolean): boolean {
    const { power, id } = riftOf(s.position)!
    this.rifts.visits[id - BOARD.length]!++
    const rivals = riftTargets(s.id, this.active()).map((x) => this.seats[Number(x)]!).sort((a, b) => b.credits - a.credits)
    if (power === 'scale') s.scale = true
    else if (power === 'treasure') this.bank(s, treasureAt(this.round))
    else if (power === 'maw') this.charge(s, null, mawAt(this.round))
    else if (power === 'pearl') return true
    else if (power === 'breath' && rivals[0]) rivals[0].position = pushedBack(rivals[0].position)
    else if (power === 'swap' && rivals[0]) [s.position, rivals[0].position] = [rivals[0].position, s.position]
    else if (power === 'whirl' || power === 'ride') {
      const to = power === 'whirl' ? whirlTo(this.random) : 0
      const move = advance(s.position, stepsTo(s.position, to, 'broken'), 'broken')
      s.position = to
      if (power === 'ride' && move.passedSalary) this.salary(s)
      this.arrive(s, 1)
      return this.land(s, again)
    }
    return false
  }

  private landTile(s: Seat, again: boolean) {
    const tile = s.position
    const t = BOARD[tile]!
    const owner = this.h.owners[tile]
    const d = this.districtOf(tile)
    if (d) this.districts[d].visits++
    if (priceOf(tile) !== null) {
      if (owner === undefined) this.offer(s, tile)
      else if (owner === s.id) {
        if (this.isle === 'sky' && blessed(tile, this.sky)) {
          this.bank(s, BLESS_GIFT)
          this.mark('chuc-phuc', BLESS_GIFT)
        }
        this.build(s, tile, MAX_BUILD_PER_VISIT)
      }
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
    const full = Math.ceil(due.rent * this.now(this.rentFrom, 1))
    const { rent, cut } = this.isle === 'sky' ? skyRent(full, tile, this.round, this.sky, s.half) : { rent: full, cut: '' }
    if (this.isle === 'broken' && isFlooded(tile, this.flood)) {
      this.mark('nuoc-dang', full)
      return false
    }
    this.skyStats.cut += full - rent
    if (cut && rent === 0) return false
    const d = this.districtOf(tile)
    if (s.scale && rent > 0) {
      s.scale = false
      this.rifts.shielded += rent
      return false
    }
    if (cut === 'card') s.half = false
    if (d) this.districts[d].rent += rent
    return this.charge(s, owner, this.beg(s, owner, rent))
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
    const move = cardMove(card, s.position, this.isle)
    if (move) {
      const steps = kind === 'back' ? 1 : stepsTo(s.position, move.position, this.isle)
      s.position = move.position
      this.arrive(s, steps)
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
    } else if (kind === 'pick') {
      // Chỉ người nhiều tiền nhất, như bot.
      const [target] = this.active().filter((o) => o !== s).sort((a, b) => b.credits - a.credits)
      if (!target) return
      const byId = new Map([s, target].map((x) => [x.id, x]))
      for (const m of pointCard(card, s.id, target.id, { [s.id]: s.credits, [target.id]: target.credits })) {
        if (!m.to) this.bank(byId.get(m.from)!, -m.amount)
        else {
          byId.get(m.from)!.credits -= m.amount
          byId.get(m.to)!.credits += m.amount
        }
      }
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
    if (s.credits < amount) this.borrow(s, amount - s.credits)
    const value = this.worth(s)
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
    const move = botMove({ seat: s.id, turn: s.id, step: 'debt', shortfall, holdings: freeHoldings(this.h, this.loans), round: this.round })
    if (move?.type !== 'payDebt') throw new Error('bot không trả nợ')
    const r = checkSales(move.sales, s.id, this.h, this.round)
    if (!r.ok || r.raised < shortfall) throw new Error('hết cách trả nợ khi giá trị thanh lý còn đủ')
    this.h = r.holdings
    this.bank(s, r.raised)
    if (move.sales.some((x) => x.land)) this.ownersChanged()
  }

  /** Bán hết phần không làm tin thì có bao nhiêu CR. */
  private worth(s: Seat) {
    return liquidationValue(s.id, s.credits, freeHoldings(this.h, this.loans).owners, this.h.levels, this.round)
  }

  // ---------- Vay (CN-35) ----------

  private lend(lender: Seat | null, s: Seat, amount: number, rate: number, term: number, tile = -1) {
    if (lender) {
      lender.credits -= amount
      s.credits += amount
    } else this.bank(s, amount)
    this.loans.push({ id: String(this.loans.length), lender: lender?.id ?? '', borrower: s.id, amount: loanTotal(amount, rate), due: this.round + term, tile, extended: false })
    this.loaned[lender ? 'friends' : 'bank']++
  }

  /** Thiếu `need`: hỏi ngân hàng trước, rồi người giàu nhất còn gấp ba số đó, có ô nào thì đưa ra làm tin. */
  private borrow(s: Seat, need: number): boolean {
    const amount = Math.ceil(need / LOAN_STEP) * LOAN_STEP
    if (this.lending.bank && amount <= bankLimit(s.id, this.h, this.loans, this.round)) {
      this.lend(null, s, amount, BANK_RATE, BANK_TERM)
      return true
    }
    const [rich] = this.active().filter((x) => x !== s).sort((a, b) => b.credits - a.credits)
    if (!this.lending.friends || !rich || rich.credits < amount * 3) return false
    const free = freeHoldings(this.h, this.loans).owners
    const tile = Object.keys(free).find((t) => free[t] === s.id)
    if (tile === undefined) return false
    this.lend(rich, s, amount, 20, 5, Number(tile))
    return true
  }

  /** Không trả nổi tiền thuê thì năn nỉ: chủ nhà lấy đủ, giảm nửa hay cho ghi nợ, mỗi cách một phần ba. Trả về số còn phải trả. */
  private beg(s: Seat, owner: Seat, rent: number): number {
    if (!this.lending.beg || s.credits >= rent || this.worth(s) >= rent) return rent
    const answer = Math.floor(this.random() * 3)
    if (answer === 0) return rent
    if (answer === 1) {
      this.loaned.halved++
      return Math.ceil(rent / 2)
    }
    this.loaned.owed++
    this.loans.push({ id: String(this.loans.length), lender: owner.id, borrower: s.id, amount: rent, due: this.round + OWED_RENT_TERM, tile: -1, extended: false })
    return 0
  }

  /** Đầu lượt: trả các khoản tới hạn; không nổi thì ô làm tin về chủ nợ, không có thì phá sản. False là đã bị loại. */
  private settleLoans(s: Seat): boolean {
    for (let l = dueLoan(s.id, this.round, this.loans); l; l = dueLoan(s.id, this.round, this.loans)) {
      this.loans = this.loans.filter((x) => x !== l)
      const lender = l.lender === '' ? null : this.seats[Number(l.lender)]!
      if (l.tile >= 0 && this.worth(s) - landSaleValue(l.tile, this.round) - levelOf(this.h.levels, l.tile) * houseSaleValue(l.tile, this.round) < l.amount) {
        this.seize(l)
        this.loaned.seized++
        this.ownersChanged()
      } else if (!this.charge(s, lender, l.amount)) return false
    }
    return true
  }

  /** Ô làm tin về người cho vay; người đó đã ra khỏi ván thì ô thành vô chủ. */
  private seize(l: Loan) {
    if (l.lender) this.h.owners[l.tile] = l.lender
    else {
      delete this.h.owners[l.tile]
      delete this.h.levels[l.tile]
    }
  }

  private goBankrupt(s: Seat, to: Seat | null) {
    for (const l of this.loans) if (l.borrower === s.id && l.tile >= 0) this.seize(l)
    this.loans = loansAfterExit(s.id, to?.id ?? '', this.loans)
    const r = bankrupt(s.id, to?.id ?? '', s.credits, this.h, this.round)
    this.h = r.holdings
    if (to) {
      to.credits += r.toCreditor
      this.bankNet += r.toCreditor - s.credits
    } else this.bankNet -= s.credits
    s.credits = 0
    s.ringFrom = -1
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

  private offer(s: Seat, tile: number): void {
    const p = purchase(s.credits, tile)
    const keep = this.completes(s.id, tile) ? 0 : STYLES[s.style]
    // Mua xong là đủ khu mà thiếu tiền thì đi vay.
    if (!p.ok && this.completes(s.id, tile) && this.borrow(s, priceOf(tile)! - s.credits)) return this.offer(s, tile)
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
    // Ô đang làm tin: tiền bán trả khoản đó trước.
    const l = this.loans.find((x) => x.tile === tile)
    if (l) {
      const paid = Math.min(price, l.amount)
      owner.credits -= paid
      if (l.lender === '') this.bankNet -= paid
      else this.seats[Number(l.lender)]!.credits += paid
      this.loans = this.loans.flatMap((x) => (x !== l ? [x] : paid < l.amount ? [{ ...l, amount: l.amount - paid, tile: -1 }] : []))
    }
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
    for (const { offer } of suggestTrades(s.id, freeHoldings(this.h, this.loans).owners, partners, this.h.levels)) {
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
  g.newRound()
  while (g.active().length > 1 && g.round <= maxRounds) {
    for (const s of g.seats) {
      if (s.out || g.active().length < 2) continue
      g.turn(s)
      g.turns++
      o.onTurn?.({ credits: g.seats.map((x) => x.credits), bankNet: g.bankNet, holdings: g.h })
    }
    if (g.active().length > 1) {
      g.round++
      g.newRound()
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
    loaned: g.loaned,
    events: g.events,
    shortTributes: g.shortTributes,
    rifts: g.rifts,
    sky: g.skyStats,
    isle: g.shape,
    caught: { times: g.caught, loot: g.loot },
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
