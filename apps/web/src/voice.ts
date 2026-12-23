import { BOARD, lotsIn, priceOf } from '@benden/rules'
import type { GameSnapshot, LogEntry, LogReason } from '@benden/protocol'
import { characterStyle } from './characters'

/**
 * Lời hài hước của nhân vật mình (YC-53). Chỉ là lời nói: nút, số tiền, lý do luôn ghi thẳng ở chỗ khác (BR-CN25-01).
 * `{ai}` là người kia, `{tien}` là số CR, `{o}` là tên ô.
 */
const LINES = {
  order: ['Tung đi, ai to hơn người đó đi trước.', 'Đi trước hay đi sau thì cũng cháy túi thôi.'],
  roll: ['Tới mình rồi, xúc xắc ơi thương chị!', 'Tung nhẹ thôi, đừng vào nhà {ai}.', 'Lượt này mà vào Phí hạ tầng là mình khóc.'],
  end: ['Xong phần mình, ai xui thì tới lượt.', 'Thôi nghỉ, tiêu nữa là cháy túi thật.'],
  wait: ['{ai} cứ từ từ, tiền nhà mình không chạy đi đâu.', 'Mời {ai}, nhà mình mở cửa 24/7.', 'Ngồi im chờ {ai} mang tiền tới.'],
  buy: ['{o} hả? Mua chứ, tiền để không nó buồn.', 'Chốt {o} đi, giá này là giá người quen.'],
  buyBlock: ['Mua lẹ, kẻo {ai} gom đủ khu!', 'Bỏ {o} là {ai} cười tới sáng mai.'],
  buySet: ['{o} nữa là đủ khu. Mua ngay và luôn!'],
  buyPoor: ['Ví rỗng rồi, đứng ngắm {o} cho vui.', 'Mua bằng niềm tin được không ta?'],
  auction: ['Đấu kín nha, đừng ai nhìn ví của ai.', 'Trả ít thì sợ hụt, trả nhiều thì sợ hớ.'],
  gotLot: ['{o} là của mình rồi, ai vào thì thu!', 'Có {o}, từ nay gọi mình là chủ nhà.'],
  rentIn: ['Cảm ơn {ai}, {tien} CR này mình tiêu hộ.', '{ai} ghé chơi mà còn mang quà {tien} CR.'],
  rentInBig: ['{tien} CR! {ai} ơi, mình thương {ai} nhất!', '{ai} vừa nuôi mình cả tháng: {tien} CR!'],
  rentOut: ['{tien} CR, coi như mời {ai} ăn sáng.', 'Có {tien} CR thôi mà, đau có chút xíu.'],
  rentOutBig: ['{tien} CR một đêm? {ai} xây khách sạn mấy sao vậy?', '{tien} CR! {ai} ơi, tình bạn mình tới đây thôi.', 'Mất {tien} CR cho {ai}. Mình cần ngồi xuống một chút.'],
  salary: ['Lương về, giàu được đúng một lượt.', 'Có {tien} CR, trả nợ xong còn cái nịt.'],
  cardGood: ['Phong bì có {tien} CR, đúng là người tốt!'],
  cardBad: ['Mở phong bì mất {tien} CR, biết vậy đừng mở.'],
  fee: ['{tien} CR phí hạ tầng, đường vẫn ổ gà.'],
  build: ['Xây xong rồi, mời cả nhà ghé thăm.', 'Nhà mới ở {o}, chỉ chờ khách quý.'],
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
export type Say = { kind: Kind; /** Cùng một việc thì cùng khoá, lời không đổi */ key: string; who?: string; amount?: number; tile?: number }

const BIG_RENT = 300

const FROM_ME: Partial<Record<LogReason, Kind>> = { buy: 'gotLot', auction: 'gotLot', rent: 'rentOut', fee: 'fee', card: 'cardBad', build: 'build', transfer: 'jail', 'triple-double': 'jail' }
const TO_ME: Partial<Record<LogReason, Kind>> = { rent: 'rentIn', salary: 'salary', card: 'cardGood' }

/** Việc vừa xảy ra với mình; việc của người khác thì null. */
function aboutNews(e: LogEntry, me: string): Say | null {
  const kind = e.from === me ? FROM_ME[e.reason] : e.to === me ? TO_ME[e.reason] : undefined
  if (!kind) return null
  const big = e.amount >= BIG_RENT && (kind === 'rentIn' || kind === 'rentOut')
  return { kind: big ? `${kind}Big` : kind, key: `log${e.seq}`, who: e.from === me ? e.to : e.from, amount: e.amount, tile: e.tile }
}

/** Đang chào mua: có ai giữ hai lô kia, hay mình chỉ thiếu lô này không. */
function aboutOffer(s: GameSnapshot, me: string): Say {
  const tile = s.players[me]!.position
  const base = { key: `buy${s.round}-${tile}`, tile }
  if (s.players[me]!.credits < (priceOf(tile) ?? 0)) return { ...base, kind: 'buyPoor' }
  const lot = BOARD[tile]
  if (lot?.kind !== 'lot') return { ...base, kind: 'buy' }
  const owners = new Set(lotsIn(lot.district).filter((t) => t.id !== tile).map((t) => s.owners[String(t.id)] ?? ''))
  const [only] = owners
  if (owners.size !== 1 || !only) return { ...base, kind: 'buy' }
  return only === me ? { ...base, kind: 'buySet' } : { ...base, kind: 'buyBlock', who: only }
}

/** Nhân vật mình đang có gì để nói; `news` là việc vừa diễn xong trên bàn. */
export function situation(s: GameSnapshot, me: string, news: LogEntry | null): Say | null {
  const mine = s.players[me]
  if (!mine || s.phase === 'lobby') return null
  if (s.phase === 'order') return { kind: 'order', key: 'order' }
  if (s.phase === 'ended') return s.winner === me ? { kind: 'win', key: 'win' } : { kind: 'lose', key: 'lose', who: s.winner }
  if (mine.bankrupt) return { kind: 'out', key: 'out' }
  if (s.pause.reason) return { kind: 'paused', key: 'paused' }
  if (s.debt.debtor === me) return { kind: 'debt', key: `debt${s.round}`, who: s.debt.creditor }
  if (s.trade.id && s.trade.to === me) return { kind: 'tradeIn', key: s.trade.id, who: s.trade.from }
  if (s.trade.id && s.trade.from === me) return { kind: 'tradeOut', key: s.trade.id, who: s.trade.to }
  if (s.auction.id) return { kind: 'auction', key: s.auction.id, tile: s.auction.tile }
  if (s.turn === me && s.turnStep === 'buy') return aboutOffer(s, me)
  const fresh = news && aboutNews(news, me)
  if (fresh) return fresh
  if (s.turn !== me) return { kind: 'wait', key: `wait${s.round}-${s.turn}`, who: s.turn }
  if (mine.signalLost) return { kind: 'jail', key: `jail${s.round}` }
  const next = s.order[(s.order.indexOf(me) + 1) % s.order.length]
  return s.turnStep === 'roll' ? { kind: 'roll', key: `roll${s.round}`, who: next } : { kind: 'end', key: `end${s.round}` }
}

function pick(list: readonly string[], key: string) {
  let hash = 7
  for (const c of key) hash = (hash * 31 + c.charCodeAt(0)) % 9973
  return list[hash % list.length]!
}

/** Câu nói đã điền tên và số; thu và trả thuê thỉnh thoảng dùng câu cửa miệng của nhân vật. */
export function speech(s: GameSnapshot, me: string, news: LogEntry | null): string {
  const say = situation(s, me, news)
  if (!say) return ''
  const { id, quote } = characterStyle(s.players[me]?.character ?? '')
  const own = (say.kind === 'rentIn' && id === 'kinh') || (say.kind === 'rentOut' && id === 'song') ? [quote] : []
  return pick([...LINES[say.kind], ...own], say.key)
    .replaceAll('{ai}', (say.who && s.players[say.who]?.name) || 'mọi người')
    .replaceAll('{tien}', String(say.amount ?? 0))
    .replaceAll('{o}', BOARD[say.tile ?? -1]?.name ?? 'ô này')
}

/** Câu dẫn của thẻ thu thuê, cho cả bàn đọc. */
export function rentHeadline(s: GameSnapshot, e: LogEntry): string {
  const payer = s.players[e.from]?.name ?? '?'
  const owner = s.players[e.to]?.name ?? '?'
  return pick([`${payer} vừa góp tiền nuôi ${owner}`, `${payer} ghé nhà ${owner}, ví nhẹ hẳn`, `${owner} cảm ơn ${payer} đã ủng hộ`], `log${e.seq}`)
}
