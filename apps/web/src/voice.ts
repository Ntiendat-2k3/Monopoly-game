import { BOARD, HOTEL_LEVEL, levelOf, rentFactor, type Title, type TitleId } from '@benden/rules'
import type { GameSnapshot, LogEntry, LogReason, TurnStep } from '@benden/protocol'
import { characterStyle } from './characters'

/**
 * Lời hài hước của nhân vật mình (YC-53). Chỉ là lời nói: nút, số tiền, lý do luôn ghi thẳng ở chỗ khác (BR-CN25-01).
 * `{ai}` là người kia, `{tien}` là số CR (hay điểm tung), `{o}` là tên ô, `{lan}` là hệ số thuê.
 */
const LINES = {
  order: ['Tung đi, ai to hơn người đó đi trước.', 'Đi trước hay đi sau thì cũng cháy túi thôi.'],
  roll: ['Tới mình rồi, xúc xắc ơi thương chị!', 'Tung nhẹ thôi, đừng vào nhà {ai}.', 'Lượt này mà vào Phạt Nguội là mình khóc.'],
  toss: ['Tung nhẹ thôi, đừng vào nhà {ai}!'],
  open: ['{tien} điểm! Tới {o} luôn.'],
  end: ['Xong phần mình, ai xui thì tới lượt.', 'Thôi nghỉ, tiêu nữa là cháy túi thật.'],
  wait: ['{ai} cứ từ từ, tiền nhà mình không chạy đi đâu.', 'Mời {ai}, nhà mình mở cửa 24/7.', 'Ngồi im chờ {ai} mang tiền tới.'],
  gotLot: ['{o} là của mình rồi, ai vào thì thu!', 'Có {o}, từ nay gọi mình là chủ nhà.'],
  took: ['{o} đổi chủ rồi nha, {ai} đừng buồn.', 'Mất {tien} CR mà có {o}, vẫn lời.'],
  taken: ['{ai} giật mất {o} rồi, được {tien} CR mà vẫn đau.', 'Có {tien} CR đây, mà {o} của mình đâu?'],
  hotel: ['{o} lên khách sạn rồi, hết ai giật được!'],
  late: ['Thuê nhân {lan} rồi, đi đứng cẩn thận nha.', 'Từ vòng này thuê nhân {lan}, ví ơi ráng lên.'],
  festival: ['Hội chợ ở {o}, ai ghé thì trả gấp đôi!'],
  rentIn: ['Cảm ơn {ai}, {tien} CR này mình tiêu hộ.', '{ai} ghé chơi mà còn mang quà {tien} CR.'],
  rentInBig: ['{tien} CR! {ai} ơi, mình thương {ai} nhất!', '{ai} vừa nuôi mình cả tháng: {tien} CR!'],
  rentOut: ['{tien} CR, coi như mời {ai} ăn sáng.', 'Có {tien} CR thôi mà, đau có chút xíu.'],
  rentOutBig: ['{tien} CR một đêm? {ai} xây khách sạn mấy sao vậy?', '{tien} CR! {ai} ơi, tình bạn mình tới đây thôi.', 'Mất {tien} CR cho {ai}. Mình cần ngồi xuống một chút.'],
  spare: [
    '{ai} ra đôi hả? Thôi cho ngủ nhờ một đêm, miễn phí.',
    'Ơ kìa {ai}, ngắm nhà xong rồi đi luôn hả?',
    'Hên đó {ai}, máy quẹt thẻ nhà mình đang hư.',
    'Đi lẹ đi {ai}, đứng thêm chút là mình tính tiền ghế.',
    '{ai} thoát lần này thôi, {o} nhớ mặt rồi đó.',
  ],
  salary: ['Lương về, giàu được đúng một lượt.', 'Có {tien} CR, trả nợ xong còn cái nịt.'],
  cardGood: ['Rút lá được {tien} CR, đúng là người tốt số!'],
  cardBad: ['Rút lá mất {tien} CR, biết vậy khỏi rút.'],
  fee: ['{o} lấy mất {tien} CR, đúng là của đi thay người.'],
  build: ['Xây xong rồi, mời cả nhà ghé thăm.', 'Nhà mới ở {o}, chỉ chờ khách quý.'],
  refuse: ['Ơ, nói có một câu mà bay {tien} CR!', 'Mất {tien} CR nữa rồi, cãi mà cũng tính phí hả?', 'Lại {tien} CR! Cai ngục gì như trạm thu phí.', 'Miệng làm ví chịu, đi tong {tien} CR.'],
  refuseBroke: ['Hết sạch tiền rồi, phạt nữa cũng chỉ còn cái nịt.'],
  jail: ['Mất sóng rồi, coi như nghỉ mát.', 'Ở đây khỏi trả tiền nhà, cũng hay.'],
  tradeIn: ['{ai} rủ đổi kìa, đọc kỹ rồi hãy gật.'],
  tradeOut: ['Gửi rồi, mong {ai} đang vui.'],
  debt: ['Bán gì bây giờ, trừ lòng tự trọng ra?', 'Bình tĩnh, còn nhà là còn bán được.'],
  out: ['Mình cháy túi rồi, ngồi xem mấy bạn cháy tiếp.'],
  win: ['Giàu nhất bàn! Bạn bè tính sau.'],
  lose: ['{ai} thắng. Ván sau mình đòi lại hết.'],
  paused: ['Tạm nghỉ, đừng ai lén đếm tiền của mình.'],
} satisfies Record<string, string[]>

type Kind = keyof typeof LINES
export type Say = { kind: Kind; /** Cùng một việc thì cùng khoá, lời không đổi */ key: string; who?: string; amount?: number; tile?: number; /** Ghế đang nói, khi không phải mình */ by?: string }

const BIG_RENT = 300
const DECIDING: ReadonlySet<TurnStep> = new Set(['buy', 'build', 'takeover', 'festival', 'card'])

const FROM_ME: Partial<Record<LogReason, Kind>> = { buy: 'gotLot', takeover: 'took', festival: 'festival', rent: 'rentOut', fee: 'fee', card: 'cardBad', refuse: 'refuse', build: 'build', transfer: 'jail', 'triple-double': 'jail', 'lost-card': 'jail' }
const TO_ME: Partial<Record<LogReason, Kind>> = { rent: 'rentIn', takeover: 'taken', salary: 'salary', card: 'cardGood' }

/** Việc vừa xảy ra với mình; việc của người khác thì null. */
function aboutNews(s: GameSnapshot, e: LogEntry, me: string): Say | null {
  // Khách ra đôi nên khỏi trả thuê: chủ nhà nói, cả bàn cùng nghe.
  if (e.reason === 'spared') return { kind: 'spare', key: `log${e.seq}`, who: e.from, tile: e.tile, by: e.to }
  const kind = e.from === me ? FROM_ME[e.reason] : e.to === me ? TO_ME[e.reason] : undefined
  // Lá không dính tới tiền thì không có gì để than.
  if (!kind || (e.reason === 'card' && e.amount === 0)) return null
  if (e.reason === 'refuse' && e.amount === 0) return { kind: 'refuseBroke', key: `log${e.seq}` }
  if (e.reason === 'build' && levelOf(s.levels, e.tile) >= HOTEL_LEVEL) return { kind: 'hotel', key: `log${e.seq}`, tile: e.tile }
  const big = e.amount >= BIG_RENT && (kind === 'rentIn' || kind === 'rentOut')
  return { kind: big ? `${kind}Big` : kind, key: `log${e.seq}`, who: e.from === me ? e.to : e.from, amount: e.amount, tile: e.tile }
}

/** Mình đang tung: cốc còn úp, hay đã mở và sắp đi tới ô nào. */
export type Toss = { open: false } | { open: true; points: number; tile: number } | null

/** Nhân vật mình đang có gì để nói; `news` là việc vừa diễn xong trên bàn. */
export function situation(s: GameSnapshot, me: string, news: LogEntry | null, toss: Toss = null): Say | null {
  const mine = s.players[me]
  if (!mine || s.phase === 'lobby') return null
  if (s.phase === 'order') return { kind: 'order', key: 'order' }
  if (s.phase === 'ended') return s.winner === me ? { kind: 'win', key: 'win' } : { kind: 'lose', key: 'lose', who: s.winner }
  if (mine.bankrupt) return { kind: 'out', key: 'out' }
  if (s.pause.reason) return { kind: 'paused', key: 'paused' }
  const next = s.order[(s.order.indexOf(me) + 1) % s.order.length]
  if (toss) return toss.open ? { kind: 'open', key: 'open', amount: toss.points, tile: toss.tile } : { kind: 'toss', key: 'toss', who: next }
  if (s.debt.debtor === me) return { kind: 'debt', key: `debt${s.round}`, who: s.debt.creditor }
  if (s.trade.id && s.trade.to === me) return { kind: 'tradeIn', key: s.trade.id, who: s.trade.from }
  if (s.trade.id && s.trade.from === me) return { kind: 'tradeOut', key: s.trade.id, who: s.trade.to }
  // Đang chọn mua, xây: thẻ đã nói đủ, nhân vật im cho dễ nghĩ.
  if (s.turn === me && DECIDING.has(s.turnStep)) return null
  const fresh = news && aboutNews(s, news, me)
  if (fresh) return fresh
  // Cai ngục đang nói, chờ mình trả lời.
  if (s.turn === me && s.turnStep === 'arrest') return null
  if (rentFactor(s.round) > rentFactor(s.round - 1)) return { kind: 'late', key: `late${s.round}` }
  if (s.turn !== me) return { kind: 'wait', key: `wait${s.round}-${s.turn}`, who: s.turn }
  if (mine.signalLost) return { kind: 'jail', key: `jail${s.round}` }
  return s.turnStep === 'roll' ? { kind: 'roll', key: `roll${s.round}`, who: next } : { kind: 'end', key: `end${s.round}` }
}

function pick(list: readonly string[], key: string) {
  let hash = 7
  for (const c of key) hash = (hash * 31 + c.charCodeAt(0)) % 9973
  return list[hash % list.length]!
}

/** Câu nói đã điền tên và số; thu và trả thuê thỉnh thoảng dùng câu cửa miệng của nhân vật. */
export function speech(s: GameSnapshot, me: string, news: LogEntry | null, toss: Toss = null): string {
  const say = situation(s, me, news, toss)
  if (!say) return ''
  const { id, quote } = characterStyle(s.players[say.by ?? me]?.character ?? '')
  const own = (say.kind === 'rentIn' && id === 'kinh') || (say.kind === 'rentOut' && id === 'song') ? [quote] : []
  return pick([...LINES[say.kind], ...own], say.key)
    .replaceAll('{ai}', (say.who && s.players[say.who]?.name) || 'mọi người')
    .replaceAll('{tien}', (say.amount ?? 0).toLocaleString('vi-VN'))
    .replaceAll('{lan}', rentFactor(s.round).toLocaleString('vi-VN'))
    .replaceAll('{o}', BOARD[say.tile ?? -1]?.name ?? 'ô này')
}

/** Danh hiệu ở màn kết thúc ván (CN-28). */
const TITLES: Record<TitleId, (n: string) => { title: string; why: string }> = {
  landlord: (n) => ({ title: 'Trùm đòi nợ', why: `thu ${n} tiền thuê` }),
  payer: (n) => ({ title: 'Cây ATM của cả bàn', why: `trả ${n} tiền thuê` }),
  prisoner: (n) => ({ title: 'Khách quen ra đảo', why: `đi tù ${n} lần` }),
  builder: (n) => ({ title: 'Thầu xây dựng', why: `cất ${n} căn nhà` }),
  grabber: (n) => ({ title: 'Trùm hớt tay trên', why: `mua lại đất ${n} lần` }),
  last: () => ({ title: 'Trùm cuối', why: 'còn tiền tới phút chót' }),
  early: () => ({ title: 'Về sớm nghỉ khoẻ', why: 'ra khỏi ván sớm nhất' }),
  tourist: () => ({ title: 'Khách du lịch', why: 'đi dạo quanh đảo là chính' }),
}
export const titleText = (t: Title) => TITLES[t.id](t.value.toLocaleString('vi-VN'))
