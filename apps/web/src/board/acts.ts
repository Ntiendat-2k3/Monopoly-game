import type { GameSnapshot, LogEntry, LogReason } from '@benden/protocol'
import { CLIMB, EMERGE } from './lake'
import { SHOW_MS, type Omen } from './omens'
import type { Sound } from './motion'

/**
 * Chuyện bất ngờ diễn lần lượt (CN-38): một lần sang vòng có thể có mấy chuyện, mỗi chuyện một cảnh và một thẻ báo.
 * Chuyện xảy ra khi quân tới nơi thì `block`: thẻ mua, nút Tung chờ diễn xong.
 */
export type Act = { line: LogEntry; ms: number; sound?: Sound; omen?: Omen; block?: true; /** Chỉ diễn trên bàn, không có thẻ báo */ quiet?: true; /** Bao lâu sau khi cảnh bắt đầu thì chuyện xảy ra: tiền, nhà đổi lúc này; không có là ngay (CN-19/AC-21) */ hit?: number; /** Thẻ báo hiện ngay đầu cảnh, không chờ `hit` */ open?: true }

/** Bộ hình không có rồng thì cảnh rồng chỉ còn thẻ báo, giữ chừng này. */
export const CARD_ONLY_MS = 2600
/** Trộm chạy, vali bay lên bờ, bão quật xuống: mili giây từ lúc cảnh bắt đầu. */
export const RUN_MS = 1400
export const TOSS_MS = [2100, 3000] as const
export const STRIKE_MS = 1700
export const STORM_MS = 5200
/** Rồng vươn hết cổ thì quắp; phun nước thì chờ mưa rơi xuống đảo. */
const GRAB_MS = (EMERGE + CLIMB) * 1000
const RAIN_MS = GRAB_MS + 600

export const ACT_REASONS: ReadonlySet<LogReason> = new Set(['thief', 'rob', 'catch', 'spray', 'storm', 'storm-warn', 'drift-in', 'drift', 'kin', 'tribute', 'snatch'])

/** Các chuyện vừa xảy ra giữa hai trạng thái liền nhau, theo đúng thứ tự máy chủ làm. */
export function actsOf(prev: GameSnapshot, next: GameSnapshot, me: string | null): Act[] {
  if (next.stateVersion !== prev.stateVersion + 1) return []
  const seen = prev.log[prev.log.length - 1]?.seq ?? 0
  const fresh = next.log.filter((e) => e.seq > seen)
  const acts: Act[] = []
  const done = new Set<LogReason>()
  for (const line of fresh) {
    // Bão quật nhiều ô, cống thu nhiều nhà: một cảnh cho cả lượt.
    if (done.has(line.reason)) continue
    done.add(line.reason)
    switch (line.reason) {
      case 'thief': {
        const robbed = fresh.filter((e) => e.reason === 'rob')
        const mine = robbed.find((e) => e.from === me)
        const told = prev.thief.tile < 0 || robbed.length > 0
        acts.push({ line: mine ? { ...line, from: mine.from, amount: mine.amount } : line, ms: RUN_MS + (told ? 2600 : 200), hit: RUN_MS, sound: 'sneak', ...(!told && { quiet: true as const }) })
        break
      }
      case 'spray':
        acts.push({ line, ms: SHOW_MS.spray, hit: RAIN_MS, omen: { kind: 'spray' } })
        break
      case 'storm':
        acts.push({ line, ms: STORM_MS, hit: STRIKE_MS, sound: 'thunder', omen: { kind: 'storm' } })
        break
      case 'storm-warn':
        acts.push({ line, ms: 2900, sound: 'thunder' })
        break
      case 'drift-in':
        acts.push({ line, ms: TOSS_MS[1] + 2400, hit: TOSS_MS[1], sound: 'wave' })
        break
      case 'kin':
        acts.push({ line, ms: 3000, sound: 'rent' })
        break
      case 'drift':
      case 'catch':
        acts.push({ line, ms: 2600, sound: 'cheer', block: true })
        break
      case 'tribute':
        acts.push({ line, ms: SHOW_MS.snatch, hit: GRAB_MS, open: true, sound: 'cheer', omen: { kind: 'snatch' }, block: true })
        break
      case 'snatch':
        acts.push({ line, ms: SHOW_MS.snatch, hit: GRAB_MS, open: true, omen: { kind: 'snatch' }, block: true })
        break
    }
  }
  return acts
}

/** Những thứ của CN-38 đang thấy trên bàn; đi sau trạng thái của máy chủ cho tới khi cảnh của nó diễn. */
export type Extras = {
  thief: { tile: number; bag: number }
  drift: number
  storm: number
  /** Cảnh đang diễn, bắt đầu lúc nào (`performance.now()`), và nó cần gì: trộm chạy từ ô nào, bão quật những ô nào */
  act: LogReason | ''
  start: number
  from: number
  hits: readonly number[]
}

export const extrasOf = (s: GameSnapshot): Extras => ({ thief: { tile: s.thief.tile, bag: s.thief.bag }, drift: s.drift, storm: s.storm, act: '', start: 0, from: -1, hits: [] })

/** Bàn lúc cảnh `act` bắt đầu diễn; `was` là bàn ngay trước đó. */
export function actExtras(was: Extras, act: Act, prev: GameSnapshot, next: GameSnapshot, now: number): Extras {
  const seen = prev.log[prev.log.length - 1]?.seq ?? 0
  const base = { ...was, act: act.line.reason, start: now, from: -1, hits: [] }
  switch (act.line.reason) {
    case 'thief':
      return { ...base, thief: { tile: next.thief.tile, bag: next.thief.bag }, from: prev.thief.tile }
    case 'catch':
      return { ...base, thief: { tile: -1, bag: 0 }, from: act.line.tile }
    case 'drift-in':
      return { ...base, drift: next.drift }
    case 'drift':
      return { ...base, drift: -1, from: act.line.tile }
    case 'storm-warn':
      return { ...base, storm: next.storm }
    case 'storm':
      return { ...base, storm: prev.storm, hits: next.log.filter((e) => e.seq > seen && e.reason === 'storm').map((e) => e.tile) }
    default:
      return base
  }
}
