import { BOARD, CARD_NAMES, HOTEL_LEVEL, LATE_ROUND, MAX_SIGNAL_TRIES, TRANSFER_TILE, cardKind, levelOf } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'

// Câu chữ ghi thẳng việc đã xảy ra và lý do (BR-08), dùng chung cho các bảng. Lời đùa nằm ở `voice.ts`.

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
  return BOARD[id]?.name ?? `ô ${id}`
}

/** Cấp công trình theo chữ: "2 nhà", "khách sạn"; cấp 0 là chuỗi rỗng. */
export function levelText(level: number) {
  if (level <= 0) return ''
  return level >= HOTEL_LEVEL ? 'khách sạn' : `${level} nhà`
}

/** " (2 nhà)" sau tên lô trong danh sách sở hữu (CN-05). */
export function levelNote(snapshot: GameSnapshot, tile: number) {
  const text = levelText(levelOf(snapshot.levels, tile))
  return text ? ` (${text})` : ''
}

/** Tên các lô, phà người này đang sở hữu, theo thứ tự ô. */
export function ownedBy(snapshot: GameSnapshot, id: string) {
  return Object.entries(snapshot.owners)
    .filter(([, owner]) => owner === id)
    .map(([tile]) => Number(tile))
    .sort((x, y) => x - y)
    .map((tile) => tileName(tile) + levelNote(snapshot, tile) + (snapshot.mortgaged[String(tile)] ? ' (thế chấp)' : ''))
}

export function playerName(snapshot: GameSnapshot, id: string) {
  return snapshot.players[id]?.name ?? '?'
}

/** Dòng kết quả đấu giá gần nhất; giá của mọi người chỉ công bố sau khi chốt (BR-07). */
export function auctionResultText(snapshot: GameSnapshot) {
  const r = snapshot.lastAuction
  const tile = tileName(r.tile)
  if (!r.winner) return `Không ai trả giá, ${tile} vẫn vô chủ`
  const bids = Object.entries(r.bids)
    .map(([id, amount]) => `${playerName(snapshot, id)} ${amount > 0 ? amount : 'bỏ qua'}`)
    .join(', ')
  return `${playerName(snapshot, r.winner)} trúng ${tile} với ${r.price} CR · ${bids}`
}

/** Dòng thu thuê gần nhất (CN-04): "Kính trả Mực 4 CR thuê Hẻm Ăng-ten" kèm ghi chú gấp đôi, 2 phà, thiếu. */
export function rentText(snapshot: GameSnapshot) {
  const r = snapshot.lastRent
  const notes = [
    r.doubled ? 'đủ khu, gấp đôi' : '',
    r.ferries === 2 ? 'chủ có 2 phà' : '',
    r.late ? `từ vòng ${LATE_ROUND}, gấp đôi` : '',
    levelText(r.level),
  ].filter(Boolean)
  // Chưa trả (đang nợ hay đã phá sản, CN-08) thì ghi là nợ.
  const base =
    r.paid < r.rent
      ? `${playerName(snapshot, r.payer)} nợ ${playerName(snapshot, r.owner)} ${r.rent} CR thuê ${tileName(r.tile)}`
      : `${playerName(snapshot, r.payer)} trả ${playerName(snapshot, r.owner)} ${r.paid} CR thuê ${tileName(r.tile)}`
  return [base, ...notes].join(' · ')
}

/** Dòng vào hay ra Mất tín hiệu gần nhất (CN-06), ghi lý do quân đổi vị trí (BR-08). */
export function signalText(snapshot: GameSnapshot) {
  const s = snapshot.lastSignal
  const who = playerName(snapshot, s.player)
  switch (s.reason) {
    case 'transfer':
      return `${who} vào Mất tín hiệu: đứng ô ${tileName(TRANSFER_TILE)}`
    case 'triple-double':
      return `${who} vào Mất tín hiệu: đôi lần thứ ba`
    case 'paid':
      return `${who} trả ${s.paid} CR, ra khỏi Mất tín hiệu`
    case 'double':
      return `${who} tung đôi, ra khỏi Mất tín hiệu`
    case 'failed':
      return `${who} chưa ra được (đã thử ${s.tries}/${MAX_SIGNAL_TRIES})`
    case 'card':
      return `${who} dùng ${CARD_NAMES.pass}, ra khỏi Mất tín hiệu`
    case 'forced': {
      return s.paid < s.fee ? `${who} trượt lần thứ ba, nợ ${s.fee} CR và đi tiếp` : `${who} trượt lần thứ ba, trả ${s.paid} CR và đi tiếp`
    }
  }
}

/** Dòng lá sự kiện vừa rút (CN-07): "Kính rút Thư chuyển phát nhanh: nhận 80 CR". */
export function cardText(snapshot: GameSnapshot) {
  const c = snapshot.lastCard
  const kind = cardKind(c.card)
  const head = `${playerName(snapshot, c.player)} rút ${CARD_NAMES[kind]}: `
  if (kind === 'courier') return `${head}nhận ${c.amount} CR`
  if (kind === 'pass') return `${head}giữ để ra khỏi Mất tín hiệu`
  return c.paid < c.amount ? `${head}nợ ${c.amount} CR` : `${head}trả ${c.paid} CR`
}

/** Dòng Phí hạ tầng vừa trả (CN-07): "Mực trả 100 CR Phí hạ tầng". */
export function feeText(snapshot: GameSnapshot) {
  const f = snapshot.lastFee
  const who = playerName(snapshot, f.player)
  return f.paid < f.fee ? `${who} nợ ${f.fee} CR Phí hạ tầng` : `${who} trả ${f.paid} CR Phí hạ tầng`
}

/** Dòng nợ đang chờ (CN-08): "Kính đang trả nợ Mực 44 CR"; người nợ thấy thêm số CR đang có. */
export function debtText(snapshot: GameSnapshot, me: string | null) {
  const d = snapshot.debt
  const to = d.creditor ? playerName(snapshot, d.creditor) : 'ngân hàng'
  const base = `${playerName(snapshot, d.debtor)} đang trả nợ ${to} ${d.amount} CR`
  return d.debtor === me ? `${base} · đang có ${snapshot.players[d.debtor]?.credits ?? 0} CR` : base
}

/** Dòng phá sản gần nhất (CN-08). */
export function bankruptText(snapshot: GameSnapshot) {
  const b = snapshot.lastBankrupt
  const what = b.reason === 'surrender' ? 'bỏ cuộc' : b.reason === 'removed' ? 'rời ván' : 'phá sản'
  return `${playerName(snapshot, b.player)} ${what}, tài sản về ${b.creditor ? playerName(snapshot, b.creditor) : 'ngân hàng'}`
}

/** Liệt kê một bên đề nghị: "Phòng Thư, 50 CR, Thẻ thông hành"; rỗng là "không gì". */
export function sideText(tiles: number[], credits: number, cards: string[]) {
  const parts = [...tiles.map(tileName), ...(credits > 0 ? [`${credits} CR`] : []), ...cards.map(() => CARD_NAMES.pass)]
  return parts.length ? parts.join(', ') : 'không gì'
}

/** Dòng đề nghị gần nhất đã đóng (CN-09). */
export function lastTradeText(snapshot: GameSnapshot) {
  const l = snapshot.lastTrade
  const from = playerName(snapshot, l.from)
  const to = playerName(snapshot, l.to)
  switch (l.result) {
    case 'accepted':
      return `${to} đồng ý giao dịch với ${from}`
    case 'declined':
      return `${to} từ chối giao dịch với ${from}`
    case 'cancelled':
      return `${from} huỷ đề nghị`
    case 'expired':
      return `Đề nghị của ${from} hết giờ`
    default:
      return `Giao dịch của ${from} không còn hợp lệ`
  }
}
