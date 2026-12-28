import { CARDS, HOTEL_LEVEL, MAX_SIGNAL_TRIES, RENT_STEPS, TRANSFER_TILE, levelOf, mawAt, pieceTiles, skyOf, tileAt, tradeNet, treasureAt, type CardEffect, type RentCut, type RiftPower, type SkyPower, type TradeOffer } from '@benden/rules'
import type { GameSnapshot, TradeSnapshot } from '@benden/protocol'

// Câu chữ ghi thẳng việc đã xảy ra và lý do (BR-08), dùng chung cho các bảng. Lời đùa nằm ở `voice.ts`.

/** Số tiền trên màn hình: "1.540 CR", không xuống dòng giữa số và đơn vị. */
export const cr = (n: number) => `${n.toLocaleString('vi-VN')}\u00a0CR`

/** Tên lá giữ được để ra khỏi Đảo Mất Sóng. */
export const PASS_NAME = CARDS['hen-xui-6']!.name

/** Chữ cạnh tên khi đang chọn người đi trước. */
export function orderNote(p: GameSnapshot['players'][string]) {
  if (p.mustReroll && p.orderRoll === 0) return ' · tung lại'
  return p.orderRoll > 0 ? ` · tung ${p.orderRoll}` : ' · chưa tung'
}

/** Ô người tới lượt đang đứng (ô đang được chào mua). */
export function myPosition(snapshot: GameSnapshot) {
  return snapshot.players[snapshot.turn]?.position ?? 0
}

export function tileName(id: number) {
  return tileAt(id)?.name ?? `ô ${id}`
}

/** Ô khe làm gì, theo số của vòng `round` (CN-39). */
export function riftText(power: RiftPower, round: number): string {
  return {
    scale: 'Nhặt một chiếc vảy: lần trả thuê kế tiếp được miễn.',
    whirl: 'Bị cuốn tới một ô bất kỳ trên đảo, tới đâu thì làm theo ô đó.',
    treasure: `Mở rương chìm, nhận ${cr(treasureAt(round))}.`,
    maw: `Nộp cống một mình cho rồng: ${cr(mawAt(round))}.`,
    breath: 'Chọn một người, rồng thổi họ lùi 3 ô. Họ đứng yên ở đó, không ai trả thuê.',
    swap: 'Chọn một người để đổi chỗ. Cả hai đứng yên ở chỗ mới, không ai trả thuê.',
    pearl: 'Được tung thêm một lượt nữa.',
    ride: 'Bay tới ô bất kỳ bạn chọn. Qua Lãnh Lương vẫn nhận lương.',
  }[power]
}

/** Ô mây, ô sen làm gì (CN-41). */
export function skyText(power: SkyPower): string {
  return {
    peach: 'Ô đất rẻ nhất của bạn thêm một cấp, khỏi trả tiền.',
    lock: 'Chọn một ô của người khác để khóa: ô đó không thu được thuê tới hết hai vòng sau.',
    bell: 'Ai đang đứng trên đất của bạn thì đưa tiền mừng, nhiều nhất bằng một lần rồng thưởng.',
    wind: 'Cả bàn bay tới 3 ô rồi đứng yên. Qua Lãnh Lương vẫn nhận lương.',
    rainbow: 'Lượt sau tự chọn đi 2 đến 12 ô, khỏi tung.',
    thunder: 'Nhà cao nhất cả bàn mất một cấp, của ai cũng vậy.',
    mirror: 'Tới ô người đi trước vừa dừng, rồi làm theo ô đó.',
    pardon: 'Lần rồng đòi cống kế tiếp, bạn khỏi góp.',
    star: 'Nhận thẻ Nửa Thuê: lần trả thuê kế tiếp còn một nửa.',
    comet: 'Chọn một người, kéo họ về một ô đất của bạn. Họ đưa tiền mừng, nhiều nhất bằng một lần rồng thưởng.',
    eclipse: 'Cả bàn trả nửa tiền thuê tới hết vòng này.',
    ladder: 'Xuống bến xe nào tuỳ bạn chọn.',
  }[power]
}

/** Dòng `rent` ghi ở ô Chuông Trời hay Sao Băng là tiền mừng, không phải tiền thuê (BR-CN41-06). */
export const isTreat = (tile: number) => skyOf(tile) !== undefined

/** Các ô của mảnh đang ngập, như in trên bàn: "36 đến 05". */
export const floodedTiles = (piece: number) => {
  const tiles = pieceTiles(piece)
  return [tiles[0]!, tiles[tiles.length - 1]!].map((t) => String(t).padStart(2, '0')).join(' đến ')
}

/** Vì sao tiền thuê được giảm; rỗng là trả đủ. */
export const CUT_TEXT: Record<RentCut, string> = {
  '': '',
  flood: 'ô đang ngập nước, khỏi trả',
  perch: 'rồng con đang đậu, khỏi trả',
  lock: 'ô đang bị khóa, khỏi trả',
  eclipse: 'Nguyệt Thực, trả nửa',
  bless: 'cạnh được chúc phúc, trả nửa',
  card: 'dùng thẻ Nửa Thuê',
}

/** Cấp công trình theo chữ: "2 nhà", "khách sạn"; cấp 0 là chuỗi rỗng. */
export function levelText(level: number) {
  if (level <= 0) return ''
  return level >= HOTEL_LEVEL ? 'khách sạn' : `${level} nhà`
}

/** Như trên nhưng đứng riêng: "Đất trống", "2 nhà", "Khách sạn". */
export const levelName = (level: number) => (level <= 0 ? 'Đất trống' : level >= HOTEL_LEVEL ? 'Khách sạn' : `${level} nhà`)

/** " (2 nhà)" sau tên lô trong danh sách sở hữu (CN-05). */
export function levelNote(snapshot: GameSnapshot, tile: number) {
  const text = levelText(levelOf(snapshot.levels, tile))
  return text ? ` (${text})` : ''
}

/** Tên các ô người này đang sở hữu, theo thứ tự ô. */
export function ownedBy(snapshot: GameSnapshot, id: string) {
  return Object.entries(snapshot.owners)
    .filter(([, owner]) => owner === id)
    .map(([tile]) => Number(tile))
    .sort((x, y) => x - y)
    .map((tile) => tileName(tile) + levelNote(snapshot, tile))
}

export function playerName(snapshot: GameSnapshot, id: string) {
  return snapshot.players[id]?.name ?? '?'
}

/** Dòng thu thuê gần nhất (CN-04): "Kính trả Mực 4 CR thuê Hẻm Ăng-ten" kèm ghi chú vì sao cao. */
export function rentText(snapshot: GameSnapshot) {
  const r = snapshot.lastRent
  const notes = [
    r.doubled ? 'đủ khu, gấp đôi' : '',
    r.stations > 1 ? `chủ có ${r.stations} bến xe` : '',
    r.utilities > 1 ? 'chủ có cả hai công ty' : '',
    r.festival ? 'có hội chợ, gấp đôi' : '',
    r.late ? `thuê tăng từ vòng ${RENT_STEPS[RENT_STEPS.length - 1]!.round}` : '',
    levelText(r.level),
    CUT_TEXT[r.cut],
  ].filter(Boolean)
  // Chưa trả (đang nợ hay đã phá sản, CN-08) thì ghi là nợ.
  const base =
    r.paid < r.rent
      ? `${playerName(snapshot, r.payer)} nợ ${playerName(snapshot, r.owner)} ${cr(r.rent)} thuê ${tileName(r.tile)}`
      : `${playerName(snapshot, r.payer)} trả ${playerName(snapshot, r.owner)} ${cr(r.paid)} thuê ${tileName(r.tile)}`
  return [base, ...notes].join(' · ')
}

/** Dòng vào hay ra Mất tín hiệu gần nhất (CN-06), ghi lý do quân đổi vị trí (BR-08). */
export function signalText(snapshot: GameSnapshot) {
  const s = snapshot.lastSignal
  const who = playerName(snapshot, s.player)
  switch (s.reason) {
    case 'transfer':
      return `${who} ra Đảo Mất Sóng: đứng ô ${tileName(TRANSFER_TILE)}`
    case 'triple-double':
      return `${who} ra Đảo Mất Sóng: đôi lần thứ ba`
    case 'lost-card':
      return `${who} ra Đảo Mất Sóng: rút thẻ`
    case 'paid':
      return `${who} trả ${cr(s.paid)}, rời Đảo Mất Sóng`
    case 'double':
      return `${who} tung đôi, rời Đảo Mất Sóng`
    case 'failed':
      return `${who} chưa ra được (đã thử ${s.tries}/${MAX_SIGNAL_TRIES})`
    case 'card':
      return `${who} dùng ${PASS_NAME}, rời Đảo Mất Sóng`
    case 'forced': {
      return s.paid < s.fee ? `${who} trượt lần thứ ba, nợ ${cr(s.fee)} và đi tiếp` : `${who} trượt lần thứ ba, trả ${cr(s.paid)} và đi tiếp`
    }
  }
}

/** Tác dụng in trên lá, một câu ngắn (CN-07). */
export function effectText(e: CardEffect): string {
  switch (e.kind) {
    case 'gain':
      return `Nhận ${cr(e.amount)}`
    case 'pay':
      return `Trả ${cr(e.amount)}`
    case 'collect':
      return `Mỗi người đưa bạn ${cr(e.amount)}`
    case 'share':
      return `Đưa mỗi người ${cr(e.amount)}`
    case 'pick':
      return {
        take: `Chọn một người, họ đưa bạn ${cr(e.amount)}`,
        fine: `Chọn một người, họ nộp phạt ${cr(e.amount)}`,
        give: `Chọn một người, đưa họ ${cr(e.amount)}`,
        split: `Chọn một người, chia đôi hoá đơn ${cr(e.amount)}`,
      }[e.act]
    case 'percent':
      return `Trả ${e.amount}% số tiền đang có`
    case 'repair':
      return `Trả ${cr(e.perLot)} mỗi ô có nhà, ${cr(e.perHotel)} mỗi khách sạn`
    case 'move':
      return `Tới ${tileName(e.tile)}`
    case 'station':
      return 'Tới bến xe kế tiếp'
    case 'back':
      return `Lùi ${e.steps} ô`
    case 'raise':
      return 'Thêm một cấp nhà, khỏi trả tiền'
    case 'collapse':
      return 'Mất một cấp nhà'
    case 'lost':
      return 'Đi tù'
    case 'keep':
      return 'Giữ lại, dùng để rời Đảo Mất Sóng'
  }
}

/** Lá vừa rút làm gì thật, kể cả khi không mất gì (CN-07/AC-30). */
export function cardOutcome(snapshot: GameSnapshot, me: string | null = null) {
  const c = snapshot.lastCard
  const card = CARDS[c.card]
  if (!card) return ''
  switch (card.effect.kind) {
    case 'gain':
      return `nhận ${cr(c.amount)}`
    case 'collect':
      return `mọi người đưa ${cr(c.paid)}`
    case 'share':
      return `đưa mọi người ${cr(c.paid)}`
    case 'pick': {
      if (!c.target) return 'đang chọn người để chỉ mặt'
      const who = c.target === me ? 'bạn' : playerName(snapshot, c.target)
      if (c.paid === 0) return `chỉ ${who} mà chẳng ai còn đồng nào`
      return { take: `${who} đưa ${cr(c.paid)}`, fine: `${who} nộp phạt ${cr(c.paid)}`, give: `đưa ${who} ${cr(c.paid)}`, split: `cùng ${who} trả ${cr(c.paid)}` }[card.effect.act]
    }
    case 'move':
    case 'station':
    case 'back':
      return `tới ${tileName(c.tile)}`
    case 'raise':
      return c.tile < 0 ? 'chưa có ô nào để xây' : `thêm nhà ở ${tileName(c.tile)}`
    case 'collapse':
      return c.tile < 0 ? 'không có nhà để mất' : `mất nhà ở ${tileName(c.tile)}`
    case 'lost':
      return 'ra Đảo Mất Sóng'
    case 'keep':
      return 'giữ để rời Đảo Mất Sóng'
    default:
      if (card.effect.kind === 'repair' && c.amount === 0) return 'chưa có nhà nên khỏi trả'
      return c.paid < c.amount ? `nợ ${cr(c.amount)}` : `trả ${cr(c.paid)}`
  }
}

/** Dòng lá vừa rút (CN-07): "Kính rút Sếp thưởng nóng: nhận 150 CR". */
export function cardText(snapshot: GameSnapshot) {
  const card = CARDS[snapshot.lastCard.card]
  return card ? `${playerName(snapshot, snapshot.lastCard.player)} rút ${card.name}: ${cardOutcome(snapshot)}` : ''
}

/** Dòng Phạt Nguội, Mùa Cưới vừa trả (CN-07): "Mực trả 100 CR". */
export function feeText(snapshot: GameSnapshot) {
  const f = snapshot.lastFee
  const who = playerName(snapshot, f.player)
  return f.paid < f.fee ? `${who} nợ ${cr(f.fee)}` : `${who} trả ${cr(f.paid)}`
}

/** Dòng nợ đang chờ (CN-08): "Kính đang trả nợ Mực 44 CR"; người nợ thấy thêm số CR đang có. */
export function debtText(snapshot: GameSnapshot, me: string | null) {
  const d = snapshot.debt
  const to = d.creditor ? playerName(snapshot, d.creditor) : 'ngân hàng'
  const base = `${playerName(snapshot, d.debtor)} đang trả nợ ${to} ${cr(d.amount)}`
  return d.debtor === me ? `${base} · đang có ${cr(snapshot.players[d.debtor]?.credits ?? 0)}` : base
}

/** Dòng phá sản gần nhất (CN-08). */
export function bankruptText(snapshot: GameSnapshot) {
  const b = snapshot.lastBankrupt
  const what = b.reason === 'surrender' ? 'bỏ cuộc' : b.reason === 'removed' ? 'rời ván' : 'phá sản'
  return `${playerName(snapshot, b.player)} ${what}, tài sản về ${b.creditor ? playerName(snapshot, b.creditor) : 'ngân hàng'}`
}

/** Đề nghị đang chờ, dạng của hàm luật (CN-34). */
export const offerOf = (t: TradeSnapshot): TradeOffer => ({
  from: t.from,
  to: t.to,
  give: { tiles: t.giveTiles, credits: t.giveCredits, cards: t.giveCards, prices: t.givePrices },
  get: { tiles: t.getTiles, credits: t.getCredits, cards: t.getCards, prices: t.getPrices },
})

/** Chốt lại ai trả ai bao nhiêu sau khi bù trừ: "Bạn trả Muc 150 CR" (CN-34). */
export function netText(snapshot: GameSnapshot, me: string | null, offer: TradeOffer) {
  const net = tradeNet(offer)
  if (net === 0) return 'Không ai phải bù tiền'
  const [payer, payee] = net > 0 ? [offer.from, offer.to] : [offer.to, offer.from]
  return `${payer === me ? 'Bạn' : playerName(snapshot, payer)} trả ${payee === me ? 'bạn' : playerName(snapshot, payee)} ${cr(Math.abs(net))}`
}

/** So giá đang đặt với nguyên giá: "nguyên giá", "rẻ hơn 20%", "Tặng" (CN-34). */
export function priceNote(price: number, full: number) {
  if (price === 0) return 'Tặng'
  if (price === full) return 'nguyên giá'
  const off = Math.max(1, Math.round((Math.abs(price - full) / full) * 100))
  return price < full ? `rẻ hơn ${off}%` : `đắt hơn ${off.toLocaleString('vi-VN')}%`
}

/** Liệt kê một bên đề nghị: "Ngõ Trà Đá (60 CR), 50 CR, Thẻ thông hành"; rỗng là "không gì". */
export function sideText(tiles: number[], credits: number, cards: string[], prices: number[] = []) {
  const priced = (tile: number, i: number) => (prices[i] === undefined ? tileName(tile) : `${tileName(tile)} (${prices[i] ? cr(prices[i]) : 'tặng'})`)
  const parts = [...tiles.map(priced), ...(credits > 0 ? [`${cr(credits)}`] : []), ...cards.map(() => PASS_NAME)]
  return parts.length ? parts.join(', ') : 'không gì'
}

/** Dòng đề nghị gần nhất đã đóng (CN-09). */
export function lastTradeText(snapshot: GameSnapshot) {
  const l = snapshot.lastTrade
  const what = { '': 'giao dịch', loan: 'chuyện vay', extend: 'cho khất', rent: 'bớt tiền thuê' }[l.kind ?? '']
  const from = playerName(snapshot, l.from)
  const to = playerName(snapshot, l.to)
  switch (l.result) {
    case 'accepted':
      return `${to} đồng ý ${what} với ${from}`
    case 'declined':
      return `${to} từ chối ${what} với ${from}`
    case 'cancelled':
      return `${from} huỷ đề nghị`
    case 'expired':
      return `Đề nghị của ${from} hết giờ`
    default:
      return `Đề nghị của ${from} không còn hợp lệ`
  }
}
