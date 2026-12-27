import { tileAt, HOTEL_LEVEL, levelOf, rentFactor, type Title, type TitleId } from '@benden/rules'
import type { GameSnapshot, LogEntry, LogReason, TurnStep } from '@benden/protocol'
import { isGhost } from './board/acts'
import { characterStyle } from './characters'
import type { VoiceMode } from './settings'
import { LINES, QUOTES, shown, type Kind, type Line } from './lines'

// Lời hài hước của nhân vật mình (YC-53). Chỉ là lời nói: nút, số tiền, lý do luôn ghi thẳng ở chỗ khác (BR-CN25-01).

export type Say = { kind: Kind; /** Cùng một việc thì cùng khoá, lời không đổi */ key: string; who?: string; amount?: number; tile?: number; /** Ghế đang nói, khi không phải mình */ by?: string }

const BIG_RENT = 300
const DECIDING: ReadonlySet<TurnStep> = new Set(['buy', 'build', 'takeover', 'festival', 'card', 'point'])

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
  // Thành ma thì còn chơi tiếp: nút Đi ám và mẹo đã nói đủ (CN-40).
  if (isGhost(mine)) return null
  if (mine.bankrupt) return { kind: 'out', key: 'out' }
  if (s.pause.reason) return { kind: 'paused', key: 'paused' }
  const next = s.order[(s.order.indexOf(me) + 1) % s.order.length]
  if (toss) return toss.open ? { kind: 'open', key: 'open', amount: toss.points, tile: toss.tile } : { kind: 'toss', key: 'toss', who: next }
  if (s.debt.debtor === me) return { kind: 'debt', key: `debt${s.round}`, who: s.debt.creditor }
  // Lời hỏi vay, xin khất, năn nỉ: thẻ đề nghị đã nói đủ (CN-35).
  if (s.trade.id && s.trade.kind) return null
  if (s.trade.id && s.trade.to === me) return { kind: 'tradeIn', key: s.trade.id, who: s.trade.from }
  if (s.trade.id && s.trade.from === me) return { kind: 'tradeOut', key: s.trade.id, who: s.trade.to }
  // Cả xóm đang góp cống: bảng góp đã nói đủ (CN-38).
  if (s.turnStep === 'tribute') return null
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

function pick(count: number, key: string) {
  let hash = 7
  for (const c of key) hash = (hash * 31 + c.charCodeAt(0)) % 9973
  return hash % count
}

/** Câu nhân vật mình, hay chủ nhà vừa tha tiền thuê, đang nói: `text` hiện trên màn hình, `who` cùng `id` để tìm tệp tiếng, `key` khác nhau theo từng việc. */
export type Utterance = { text: string; who: string; id: string; kind: Kind; key: string; /** Ghế đang nói */ by: string }

/** Câu nói đã điền tên và số; thu và trả thuê thỉnh thoảng dùng câu cửa miệng của nhân vật. */
export function utterance(s: GameSnapshot, me: string, news: LogEntry | null, toss: Toss = null): Utterance | null {
  const say = situation(s, me, news, toss)
  if (!say) return null
  const { id: who } = characterStyle(s.players[say.by ?? me]?.character ?? '')
  const list: readonly Line[] = LINES[say.kind]
  const own = (say.kind === 'rentIn' && who === 'kinh') || (say.kind === 'rentOut' && who === 'song')
  const at = pick(list.length + (own ? 1 : 0), say.key)
  const text = shown(list[at] ?? QUOTES[who])
    .replaceAll('{ai}', (say.who && s.players[say.who]?.name) || 'mọi người')
    .replaceAll('{tien}', (say.amount ?? 0).toLocaleString('vi-VN'))
    .replaceAll('{lan}', rentFactor(s.round).toLocaleString('vi-VN'))
    .replaceAll('{o}', tileAt(say.tile ?? -1)?.name ?? 'ô này')
  return { text, who, id: at < list.length ? `${say.kind}-${at}` : 'quote', kind: say.kind, key: say.key, by: say.by ?? me }
}

export const speech = (s: GameSnapshot, me: string, news: LogEntry | null, toss: Toss = null) => utterance(s, me, news, toss)?.text ?? ''

/** Câu nhỏ mỗi lượt, hay câu mà máy nào cũng có cùng lúc: ngồi cạnh nhau thì chỉ hiện chữ. */
const HUSHED: ReadonlySet<Kind> = new Set(['toss', 'open', 'end'])

/** Máy này có phát tiếng câu đang hiện không. Ngồi cạnh nhau thì mỗi lúc chỉ một máy nói (BR-CN25-L6). */
export function voiced(mode: VoiceMode, s: GameSnapshot, me: string, line: Utterance): boolean {
  if (mode !== 'near') return mode === 'far'
  if (line.by !== me) return false
  // Chủ nhà nói với khách đang tới lượt, và khách thì im.
  if (line.kind === 'spare') return true
  return s.phase === 'playing' && !s.pause.reason && s.turn === me && !HUSHED.has(line.kind)
}

/** Danh hiệu ở màn kết thúc ván (CN-28). */
const TITLES: Record<TitleId, (n: string) => { title: string; why: string }> = {
  lender: (n) => ({ title: 'Chủ nợ quốc dân', why: `cho vay ${n}` }),
  borrower: (n) => ({ title: 'Chúa chổm', why: `đi vay ${n}` }),
  saint: (n) => ({ title: 'Người tốt của năm', why: `cho không ${n}` }),
  haggler: (n) => ({ title: 'Trùm ép giá', why: `trả giá ${n} lần` }),
  landlord: (n) => ({ title: 'Trùm đòi nợ', why: `thu ${n} tiền thuê` }),
  payer: (n) => ({ title: 'Cây ATM của cả bàn', why: `trả ${n} tiền thuê` }),
  prisoner: (n) => ({ title: 'Khách quen ra đảo', why: `đi tù ${n} lần` }),
  builder: (n) => ({ title: 'Thầu xây dựng', why: `cất ${n} căn nhà` }),
  grabber: (n) => ({ title: 'Trùm hớt tay trên', why: `mua lại đất ${n} lần` }),
  hunter: (n) => ({ title: 'Thợ săn trộm', why: `tóm trộm ${n} lần` }),
  bearer: (n) => ({ title: 'Người gánh cả xóm', why: `góp cống ${n}` }),
  last: () => ({ title: 'Trùm cuối', why: 'còn tiền tới phút chót' }),
  ghost: (n) => ({ title: 'Ma ám dai nhất', why: `hù trúng ${n} lần` }),
  early: () => ({ title: 'Về sớm nghỉ khoẻ', why: 'ra khỏi ván sớm nhất' }),
  tourist: () => ({ title: 'Khách du lịch', why: 'đi dạo quanh đảo là chính' }),
}
export const titleText = (t: Title) => TITLES[t.id](t.value.toLocaleString('vi-VN'))
