import type { GameSnapshot, LogEntry, LogReason, PlayerSnapshot, SkySnapshot } from '@benden/protocol'
import { LANTERN_ROUND, NEW_YEAR_ROUND, SKY_TILES, tetDay, type Isle } from '@benden/rules'
import { EMERGE, POSED } from './lake'
import { SHOW_MS, STAY_MS, type Omen } from './omens'
import type { Sound } from './motion'
import { SUNK } from './sinking'
import { BITE_AT, BURST_AT, COINS_AT, FEED_SECONDS, FLIGHT_SECONDS, PERCH_SECONDS, REAR_MS, SPLIT_AT } from './skyShow'

/**
 * Chuyện bất ngờ diễn lần lượt (CN-38): một lần sang vòng có thể có mấy chuyện, mỗi chuyện một cảnh và một thẻ báo.
 * Chuyện xảy ra khi quân tới nơi thì `block`: thẻ mua, nút Tung chờ diễn xong.
 */
export type Act = { line: LogEntry; ms: number; sound?: Sound; omen?: Omen; block?: true; /** Chỉ diễn trên bàn, không có thẻ báo */ quiet?: true; /** Bao lâu sau khi cảnh bắt đầu thì chuyện xảy ra: tiền, nhà đổi lúc này; không có là ngay (CN-19/AC-21) */ hit?: number; /** Thẻ báo hiện ngay đầu cảnh, không chờ `hit` */ open?: true; /** Bao lâu sau khi cảnh bắt đầu thì sóng dội qua khe, đẩy người đứng ở đó (CN-39) */ push?: number; /** Bao lâu sau khi cảnh bắt đầu thì bàn sang ngày mới (CN-42) */ dawn?: number }

/** Bộ hình không có rồng thì cảnh rồng chỉ còn thẻ báo, giữ chừng này. */
export const CARD_ONLY_MS = 2600
/** Trộm chạy, vali bay lên bờ, bão quật xuống: mili giây từ lúc cảnh bắt đầu. */
export const RUN_MS = 1400
export const TOSS_MS = [2100, 3000] as const
export const STRIKE_MS = 1700
export const STORM_MS = 5200
/** Ma lao tới ô có người, phóng to hết cỡ lúc này, rồi tan (CN-40). */
export const BOO_MS = 700
/** Tiền góp bay khỏi túi sau khi rồng gầm chừng này; phun nước thì chờ mưa rơi xuống đảo. */
const GRAB_MS = 450
/** Gió Lành thổi, Sao Băng kéo, sét đánh (CN-41): quân bay đi, nhà đổ lúc này. */
const GUST_MS = 700
const RAIN_MS = POSED * 1000 + 600

export const ACT_REASONS: ReadonlySet<LogReason> = new Set(['thief', 'rob', 'catch', 'spray', 'storm', 'storm-warn', 'drift-in', 'drift', 'kin', 'tribute', 'snatch', 'anger', 'sink', 'quake', 'wave', 'flood', 'ebb', 'scare', 'lift', 'crack', 'hatch', 'feed', 'perch', 'wind', 'bell', 'thunder', 'comet', 'eclipse', 'tet', 'lanterns', 'new-year', 'lion', 'lucky'])

/** Các chuyện vừa xảy ra giữa hai trạng thái liền nhau, theo đúng thứ tự máy chủ làm. */
export function actsOf(prev: GameSnapshot, next: GameSnapshot, me: string | null): Act[] {
  if (next.stateVersion !== prev.stateVersion + 1) return []
  const seen = prev.log[prev.log.length - 1]?.seq ?? 0
  const fresh = next.log.filter((e) => e.seq > seen)
  const acts: Act[] = []
  const sky = next.isle === 'sky'
  /** Rồng mẹ bay một vòng trên trời: thưởng cho cả bàn, hay thu cống ở những ô `tiles`. */
  const fly = (gift: boolean, tiles: readonly number[]) => ({ ms: FLIGHT_SECONDS * 1000, hit: COINS_AT * 1000, omen: { kind: 'fly' as const, gift, side: next.sky.side, tiles } })
  /** Tiền cống bay ra từ ô của từng nhà phải trả. */
  const payers = (reason: LogReason) => fresh.flatMap((e) => (e.reason === reason ? [next.players[e.from]?.position ?? 0] : []))
  // Map Tết sang ngày khác: cảnh của ngày mới chạy trước. Ngày bắc đèn và giao thừa có cảnh riêng.
  if (next.isle === 'tet' && prev.isle === 'tet' && next.round > prev.round && next.round !== LANTERN_ROUND && next.round !== NEW_YEAR_ROUND && tetDay(next.round).key !== tetDay(prev.round).key) {
    acts.push({ line: { seq: next.stateVersion, from: '', to: '', amount: 0, reason: 'tet', tile: -1 }, ms: SHOW_MS.day, sound: 'cheer', omen: { kind: 'day', round: next.round } })
  }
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
        acts.push(sky ? { line, ...fly(true, Object.values(next.players).flatMap((p) => (p.bankrupt ? [] : [p.position]))) } : { line, ms: SHOW_MS.spray, hit: RAIN_MS, omen: { kind: 'spray' } })
        break
      case 'storm':
        acts.push({ line, ms: STORM_MS, hit: STRIKE_MS, sound: 'thunder', omen: { kind: 'storm' } })
        break
      case 'anger':
        acts.push({ line, ms: 5000, open: true, sound: 'thunder', omen: { kind: 'roar', angry: true } })
        break
      case 'sink':
        acts.push({ line, ms: SHOW_MS.sink, hit: SUNK * 1000, omen: { kind: 'sink' }, block: true })
        break
      case 'storm-warn':
        acts.push({ line, ms: 2900, sound: 'thunder' })
        break
      case 'drift-in':
        acts.push({ line, ms: TOSS_MS[1] + 2400, hit: TOSS_MS[1], sound: next.isle === 'tet' ? 'pearl' : 'wave' })
        break
      case 'kin':
        acts.push({ line, ms: 3000, sound: 'rent' })
        break
      case 'drift':
      case 'catch':
        acts.push({ line, ms: 2600, sound: line.from ? 'sneak' : 'cheer', block: true })
        break
      case 'scare':
        acts.push({ line, ms: 3000, hit: BOO_MS, open: true, sound: 'haunt', block: true })
        break
      case 'tribute':
        // Góp thiếu: phần của các nhà bay chung một cảnh với phần bị quắp.
        if (fresh.some((e) => e.reason === 'snatch')) break
        acts.push(sky ? { line, ...fly(false, payers('tribute')), open: true, sound: 'cheer' } : { line, ms: SHOW_MS.snatch, hit: GRAB_MS, open: true, sound: 'cheer', omen: { kind: 'snatch', from: payers('tribute') }, block: true })
        break
      case 'snatch':
        acts.push(sky ? { line, ...fly(false, [...payers('tribute'), ...payers('snatch')]), open: true } : { line, ms: SHOW_MS.snatch, hit: GRAB_MS, open: true, omen: { kind: 'snatch', from: [...payers('tribute'), ...payers('snatch')] }, block: true })
        break
      case 'lift':
        acts.push({ line, ms: SHOW_MS.lift, hit: SPLIT_AT * 1000, omen: { kind: 'lift' }, block: true })
        break
      case 'tet':
        acts.push({ line, ms: SHOW_MS.feast, hit: 1900, sound: 'cheer', omen: { kind: 'feast' }, block: true })
        break
      case 'lanterns': {
        const mine = fresh.find((e) => e.reason === 'lanterns' && e.from === me)
        acts.push({ line: mine ?? line, ms: SHOW_MS.lanterns, hit: 1200, dawn: 2600, sound: 'cheer', omen: { kind: 'lanterns', tiles: standing(next) } })
        break
      }
      case 'new-year':
        acts.push({ line, ms: SHOW_MS['new-year'], hit: 4500, omen: { kind: 'new-year', tiles: standing(next) } })
        break
      case 'lion':
        acts.push({ line, ms: SHOW_MS.lion, hit: 2500, sound: 'cheer', omen: { kind: 'lion', tile: line.tile } })
        break
      case 'lucky':
        acts.push({ line, ms: SHOW_MS.lucky, sound: 'rent', omen: { kind: 'lucky', tile: next.players[line.to]?.position ?? 0 } })
        break
      case 'crack':
        acts.push({ line, ms: 2400 })
        break
      case 'hatch':
        acts.push({ line, ms: SHOW_MS.hatch, hit: BURST_AT * 1000, omen: { kind: 'hatch' }, block: true })
        break
      case 'feed': {
        const mine = fresh.find((e) => e.reason === 'feed' && e.from === me)
        acts.push({ line: mine ?? line, ms: FEED_SECONDS * 1000, hit: BITE_AT * 1000, open: true, omen: { kind: 'feed', tiles: payers('feed') } })
        break
      }
      case 'perch': {
        const first = prev.sky.home < 0
        const ms = (first ? PERCH_SECONDS.first : PERCH_SECONDS.next) * 1000
        acts.push({ line, ms, hit: ms - 1200, omen: { kind: 'perch', tile: line.tile, first } })
        break
      }
      case 'wind':
        acts.push({ line: { ...line, from: prev.turn }, ms: 2600, hit: GUST_MS, open: true, sound: 'wave', block: true })
        break
      case 'comet':
        acts.push({ line, ms: 2600, hit: GUST_MS, open: true, sound: 'cheer', block: true })
        break
      case 'thunder':
        acts.push({ line, ms: 2800, hit: GUST_MS, sound: 'thunder', block: true })
        break
      case 'bell':
      case 'eclipse':
        acts.push({ line, ms: 2400, sound: line.reason === 'bell' ? 'cheer' : 'sneak', block: true })
        break
    }
  }
  // Tới lúc góp cống: rồng chui lên đứng giữa hồ rồi cả bàn mới góp. Vừa phun nước xong thì đứng lại luôn, khỏi lặn.
  if (next.turnStep === 'tribute' && prev.turnStep !== 'tribute') {
    const before = acts[acts.length - 1]
    if (before?.omen?.kind === 'spray') acts[acts.length - 1] = { ...before, ms: STAY_MS, omen: { kind: 'spray', stay: true } }
    acts.push({ line: { seq: next.stateVersion, from: '', to: '', amount: 0, reason: 'tribute', tile: -1 }, ms: sky ? REAR_MS : SHOW_MS.demand, quiet: true, omen: { kind: sky ? 'rear' : 'demand' } })
  }
  // Rồng vừa phá nước lên thì sóng dội qua khe; thẻ báo ai bị đẩy đi sau cảnh của rồng.
  const wave = fresh.find((e) => e.reason === 'wave' && e.from === me) ?? fresh.find((e) => e.reason === 'wave')
  if (wave) {
    const at = acts.findIndex((a) => a.omen?.kind === 'spray' || a.omen?.kind === 'demand')
    if (at >= 0) acts[at] = { ...acts[at]!, push: EMERGE * 1000 }
    acts.push({ line: wave, ms: 2400, sound: 'wave' })
  }
  // Nước dâng sau cùng: rồng đã lên, sóng đã dội xong.
  const tide = fresh.find((e) => e.reason === 'flood' || e.reason === 'ebb')
  if (tide) acts.push({ line: tide, ms: 3400, sound: 'wave' })
  return acts
}

/** Những thứ của CN-38 đang thấy trên bàn; đi sau trạng thái của máy chủ cho tới khi cảnh của nó diễn. */
export type Extras = {
  thief: { tile: number; bag: number }
  drift: number
  storm: number
  /** Mảnh đảo đang ngập, -1 là không (CN-39) */
  flood: number
  /** Cảnh đang diễn, bắt đầu lúc nào (`performance.now()`), và nó cần gì: trộm chạy từ ô nào, bão quật những ô nào */
  act: LogReason | ''
  start: number
  from: number
  hits: readonly number[]
  /** Người đã cháy túi đang làm ma (CN-40): đứng ở ô nào, đang ám hay mới hóa ma */
  ghosts: readonly { id: string; character: string; tile: number; haunting: boolean }[]
  /** Ma đang hù, khi cảnh là `scare` */
  scarer: string
  /** Hình của đảo đang thấy, và trứng, rồng con, cạnh rồng mẹ nhìn khi đảo bay (CN-41) */
  isle: Isle
  sky: SkyNow
  /** Vòng của ngày Tết đang thấy (CN-42); 0 khi không phải map Tết */
  day: number
  /** Người sắp bị sóng đẩy, bị thổi, bị kéo còn đứng ở ô cũ */
  away: Readonly<Record<string, number>>
}

export type SkyNow = Pick<SkySnapshot, 'cracks' | 'hatched' | 'side' | 'home'>
const NO_SKY: SkyNow = { cracks: 0, hatched: 0, side: 0, home: -1 }
const WIND_TILE = SKY_TILES.find((t) => t.power === 'wind')!.id

/** Ai vừa bị sóng đẩy, bị Gió Lành thổi, bị Sao Băng kéo, và ô họ đứng trước đó. Người vừa đi vào ô gió thì đang đứng ở ô gió. */
export function pushedOff(prev: GameSnapshot, next: GameSnapshot): Record<string, number> {
  const seen = prev.log[prev.log.length - 1]?.seq ?? 0
  const away: Record<string, number> = {}
  for (const e of next.log) {
    if (e.seq <= seen) continue
    const id = e.reason === 'wave' || e.reason === 'wind' ? e.from : e.reason === 'comet' ? e.to : ''
    if (id) away[id] = e.reason === 'wind' && id === prev.turn ? WIND_TILE : (prev.players[id]?.position ?? e.tile)
  }
  return away
}

/** Phá sản mới thành ma; bỏ cuộc hay được cho rời ván thì không (BR-CN40-01). */
export const isGhost = (p: PlayerSnapshot) => p.bankrupt && p.outBy === 'bankrupt'

const ghostsOf = (s: GameSnapshot): Extras['ghosts'] =>
  Object.entries(s.players ?? {}).flatMap(([id, p]) => (isGhost(p) ? [{ id, character: p.character, tile: p.haunt >= 0 ? p.haunt : p.position, haunting: p.haunt >= 0 }] : []))

/** Những ô đang có người chưa cháy túi đứng. */
const standing = (s: GameSnapshot) => Object.values(s.players).filter((p) => !p.bankrupt).map((p) => p.position)
export const extrasOf = (s: GameSnapshot): Extras => ({ ghosts: ghostsOf(s), scarer: '', isle: s.isle, sky: s.sky ?? NO_SKY, day: s.isle === 'tet' ? s.round : 0, away: {}, thief: { tile: s.thief.tile, bag: s.thief.bag }, drift: s.drift, storm: s.storm, flood: s.flood ?? -1, act: '', start: 0, from: -1, hits: [] })

/** Bàn lúc cảnh `act` bắt đầu diễn; `was` là bàn ngay trước đó. */
export function actExtras(was: Extras, act: Act, prev: GameSnapshot, next: GameSnapshot, now: number): Extras {
  const seen = prev.log[prev.log.length - 1]?.seq ?? 0
  const base = { ...was, act: act.line.reason, start: now, from: -1, hits: [] }
  switch (act.line.reason) {
    case 'thief':
      return { ...base, thief: { tile: next.thief.tile, bag: next.thief.bag }, from: prev.thief.tile }
    case 'catch':
      return { ...base, thief: { tile: -1, bag: 0 }, from: act.line.tile }
    case 'scare':
      return { ...base, from: act.line.tile, scarer: next.lastScare.ghost }
    case 'drift-in':
      return { ...base, drift: next.drift }
    case 'drift':
      return { ...base, drift: -1, from: act.line.tile }
    case 'storm-warn':
      return { ...base, storm: next.storm }
    case 'flood':
    case 'ebb':
      return { ...base, flood: next.flood }
    case 'tet':
    case 'new-year':
      return next.isle === 'tet' && prev.isle === 'tet' ? { ...base, day: next.round } : base
    case 'crack':
      return { ...base, sky: { ...was.sky, cracks: next.sky.cracks } }
    case 'hatch':
      return { ...base, sky: { ...was.sky, cracks: next.sky.cracks, hatched: next.sky.hatched } }
    case 'perch':
      return { ...base, sky: { ...was.sky, home: next.sky.home } }
    case 'spray':
    case 'tribute':
    case 'snatch':
      return next.isle === 'sky' ? { ...base, sky: { ...was.sky, side: next.sky.side } } : base
    case 'thunder':
      return { ...base, hits: act.line.tile >= 0 ? [act.line.tile] : [] }
    case 'storm':
      return { ...base, storm: prev.storm, hits: next.log.filter((e) => e.seq > seen && e.reason === 'storm').map((e) => e.tile) }
    default:
      return base
  }
}
