import { BOARD, CLOUD_BASE, HOTEL_LEVEL, LOTUS_BASE, SIGNAL_LOST_TILE, type Isle } from './board'
import { levelOf } from './build'
import type { Holdings } from './debt'
import { SPRAY_GIFT } from './dragon'
import { rentFactor, rentOf } from './rent'
import { MAX_DOUBLES, type Dice } from './turn'

/*
 * Đảo bay thánh quang (CN-41): kiểu đảo thứ hai của vòng 21. Rồng kéo đảo lên trời, bốn góc vỡ thêm tám ô mây, giữa đảo là ổ rồng có mười hai ô sen
 * bao quanh. Trên trời không có bão và trộm; thay vào đó là trứng rồng, rồng con và cạnh được chúc phúc.
 */

/** Chủ phòng có chừng này để chọn kiểu đảo; hết giờ thì máy chọn ngẫu nhiên (BR-CN41-01). */
export const ISLE_MS = 20_000

/** Ba kiểu bàn của vòng 21. */
export type IslePick = Exclude<Isle, ''>
/** Máy chọn thay: ba kiểu như nhau. */
export function randomIsle(random: () => number): IslePick {
  const x = random()
  return x < 1 / 3 ? 'broken' : x < 2 / 3 ? 'sky' : 'tet'
}

export type SkyPower =
  | 'peach' | 'lock' | 'bell' | 'wind' | 'rainbow' | 'thunder' | 'mirror' | 'pardon'
  | 'star' | 'comet' | 'eclipse' | 'ladder'
export type SkyTile = { id: number; kind: 'cloud' | 'lotus'; name: string; joke: string; power: SkyPower }

const cloud = (at: number, power: SkyPower, name: string, joke: string): SkyTile => ({ id: CLOUD_BASE + at, kind: 'cloud', name, joke, power })
const LOTUS: readonly [SkyPower, string, string][] = [
  ['star', 'Sao Vàng', 'Phiếu giảm giá từ trên trời'],
  ['comet', 'Sao Băng', 'Ước gì có người sang chơi'],
  ['star', 'Sao Vàng', 'Phiếu giảm giá từ trên trời'],
  ['eclipse', 'Nguyệt Thực', 'Trời tối thì chủ nhà cũng nể'],
  ['star', 'Sao Vàng', 'Phiếu giảm giá từ trên trời'],
  ['ladder', 'Thang Xuống', 'Xuống thì dễ, xuống đâu mới khó'],
]
/** Tám ô mây theo chiều đi, từ sau ô 00; rồi mười hai ô sen. */
export const SKY_TILES: readonly SkyTile[] = [
  cloud(0, 'peach', 'Đào Tiên', 'Ăn một quả, nhà cao một tầng'),
  cloud(1, 'lock', 'Khóa Xích', 'Khóa cửa nhà người ta'),
  cloud(2, 'bell', 'Chuông Trời', 'Chuông reo là thu tiền'),
  cloud(3, 'wind', 'Gió Lành', 'Cả bàn cùng bay'),
  cloud(4, 'rainbow', 'Cầu Vồng', 'Lần sau khỏi nhờ xúc xắc'),
  cloud(5, 'thunder', 'Sét Trời', 'Cây cao thì đón sét'),
  cloud(6, 'mirror', 'Gương Thần', 'Người trước sao, mình vậy'),
  cloud(7, 'pardon', 'Tòa Sen', 'Ngồi yên, rồng nể'),
  ...[...LOTUS, ...LOTUS].map(([power, name, joke], i): SkyTile => ({ id: LOTUS_BASE + i, kind: 'lotus', name, joke, power })),
]
export const LOTUS_COUNT = 12
export const skyOf = (tile: number): SkyTile | undefined => SKY_TILES[tile - CLOUD_BASE]
export const onLotus = (tile: number): boolean => tile >= LOTUS_BASE && tile < LOTUS_BASE + LOTUS_COUNT

/** Ai được chọn kiểu đảo: chủ phòng, hay người vào phòng kế tiếp nếu chủ phòng đã rời ván hay đang vắng; rỗng là không ai, chờ hết giờ. */
export const isleChooser = (seats: readonly { id: string; connected: boolean; outBy: string }[]): string =>
  seats.find((s) => s.connected && s.outBy !== 'surrender' && s.outBy !== 'removed')?.id ?? ''

// ---------- Vòng sen ----------

export const STATIONS: readonly number[] = BOARD.filter((t) => t.kind === 'station').map((t) => t.id)
/** Lên từ bến nào thì đứng ở ô sen trước mặt bến đó. */
export const lotusAt = (station: number): number => LOTUS_BASE + ((3 + 3 * STATIONS.indexOf(station)) % LOTUS_COUNT)

/** Người ở vòng sen: lên từ bến nào, còn mấy ô thì hết vòng. */
export type Ring = { position: number; from: number; left: number; doubles: number }
export type RingRoll = { position: number; left: number; doubles: number; down: boolean; caught: boolean }
/** Tung khi đang ở vòng sen: ra đôi hay đi hết một vòng thì xuống lại bến vừa lên; đôi lần thứ ba thì bị bắt như thường (BR-CN41-05). */
export function ringRoll(p: Ring, dice: Dice): RingRoll {
  const steps = dice[0] + dice[1]
  const isDouble = dice[0] === dice[1]
  const doubles = isDouble ? p.doubles + 1 : p.doubles
  if (isDouble && doubles >= MAX_DOUBLES) return { position: p.position, left: p.left, doubles, down: false, caught: true }
  return ringWalk({ ...p, doubles }, isDouble ? LOTUS_COUNT : steps)
}

/** Đi `steps` ô trên vòng sen, không tung (Cầu Vồng). */
export function ringWalk({ position, from, left, doubles }: Ring, steps: number): RingRoll {
  if (steps >= left) return { position: from, left: 0, doubles, down: true, caught: false }
  return { position: LOTUS_BASE + ((position - LOTUS_BASE + steps) % LOTUS_COUNT), left: left - steps, doubles, down: false, caught: false }
}

// ---------- Trứng rồng và rồng con ----------

/** Rồng mẹ bay thưởng hay đòi cống chừng này lần thì trứng nở. */
export const EGG_CRACKS = 3
export const HATCHLING_FOOD = 50
/** Từ vòng này rồng con trưởng thành: thôi ăn, mỗi vòng đậu lên một nhà. */
export const GROWN_ROUND = 40

/** Rồng con ăn ở vòng này không: từ vòng sau khi nở tới hết vòng 39. */
export const eatsAt = (round: number, hatched: number): boolean => hatched > 0 && round > hatched && round < GROWN_ROUND

/** Nhà rồng đậu ở vòng này: một ô có nhà, khác ô vòng trước nếu được; -1 là chưa có nhà nào hay rồng chưa lớn. */
export function perchAt(round: number, hatched: number, last: number, h: Holdings, random: () => number): number {
  if (hatched === 0 || round <= hatched || round < GROWN_ROUND) return -1
  const roofs = BOARD.map((t) => t.id).filter((id) => levelOf(h.levels, id) > 0 && h.owners[id])
  const fresh = roofs.filter((id) => id !== last)
  const from = fresh.length > 0 ? fresh : roofs
  return from[Math.floor(random() * from.length)] ?? -1
}

// ---------- Chúc Phúc, và tiền thuê trên đảo bay ----------

/** Dừng ở nhà mình trên cạnh được chúc phúc. */
export const BLESS_GIFT = 200

/** Cạnh của một ô: 0 là ô 1–9, 1 là 11–19, 2 là 21–29, 3 là 31–39; -1 là ô góc hay ô ngoài 40 ô. */
export const sideOf = (tile: number): number => (tile > 0 && tile < BOARD.length && tile % 10 !== 0 ? Math.floor(tile / 10) : -1)

/** Từ vòng này rồng mẹ bay về thì thôi chúc phúc: thuê về đủ giá cho ván sớm ngã ngũ (BR-CN41-10). Cả bàn được thưởng ở vòng này nên chắc chắn có bay. */
export const BLESS_END = 60
/** Rồng mẹ bay về thì nhìn sang một cạnh khác; -1 là thôi nhìn. */
export function nextSide(side: number, round: number, random: () => number): number {
  if (round >= BLESS_END) return -1
  const others = [0, 1, 2, 3].filter((s) => s !== side)
  return others[Math.floor(random() * others.length)]!
}

export type SkyLaw = {
  /** Vòng trứng nở, 0 là chưa; cạnh rồng mẹ nhìn, -1 là thôi nhìn; ô rồng con đậu, -1 là không */
  hatched: number
  side: number
  home: number
  /** Vòng đang có Nguyệt Thực, 0 là không */
  eclipse: number
  /** Mã ô → hết vòng nào thì mở khóa */
  locks: Readonly<Record<string, number>>
}
export const blessed = (tile: number, sky: Pick<SkyLaw, 'hatched' | 'side'>): boolean => sky.hatched > 0 && sky.side >= 0 && sideOf(tile) === sky.side

export type RentCut = '' | 'flood' | 'perch' | 'lock' | 'eclipse' | 'bless' | 'card'
/** Tiền thuê sau khi giảm, và vì sao. Không bao giờ giảm chồng: đang có nửa giá sẵn thì thẻ Nửa Thuê được giữ lại (BR-CN41-04). */
export function skyRent(rent: number, tile: number, round: number, sky: SkyLaw, half: boolean): { rent: number; cut: RentCut } {
  if (rent === 0) return { rent, cut: '' }
  if (sky.home === tile) return { rent: 0, cut: 'perch' }
  if ((sky.locks[tile] ?? 0) >= round) return { rent: 0, cut: 'lock' }
  const cut: RentCut = sky.eclipse === round ? 'eclipse' : blessed(tile, sky) ? 'bless' : half ? 'card' : ''
  return { rent: cut ? Math.ceil(rent / 2) : rent, cut }
}

/**
 * Chuông Trời đòi, Sao Băng kéo tới: khách trả tiền mừng thay cho tiền thuê, nhiều nhất bằng một lần rồng thưởng (BR-CN41-06).
 * Không dùng tới Vảy Rồng hay thẻ Nửa Thuê: hai món đó để dành cho lần trả thuê thật.
 */
export const treatOf = (rent: number, tile: number, round: number, sky: SkyLaw): number => Math.min(skyRent(rent, tile, round, sky, false).rent, SPRAY_GIFT * rentFactor(round))

// ---------- Tám ô mây ----------

/** Khóa tới hết vòng thứ hai sau vòng này. */
export const LOCK_ROUNDS = 2
export const WIND_STEPS = 3
export const STEER_MIN = 2
export const STEER_MAX = 12

/** Đào Tiên: ô đất rẻ nhất của mình còn xây được; bằng giá thì mã ô nhỏ trước. */
export function peachLot(seat: string, h: Holdings): number | null {
  const lots = BOARD.filter((t) => t.kind === 'lot' && h.owners[t.id] === seat && levelOf(h.levels, t.id) < HOTEL_LEVEL)
  return lots.sort((a, b) => ('price' in a && 'price' in b ? a.price - b.price : 0) || a.id - b.id)[0]?.id ?? null
}

/** Sét Trời: nhà cao nhất cả bàn, bằng nhau thì mã ô nhỏ trước. */
export function thunderLot(h: Holdings): number | null {
  const lots = BOARD.filter((t) => levelOf(h.levels, t.id) > 0).sort((a, b) => levelOf(h.levels, b.id) - levelOf(h.levels, a.id) || a.id - b.id)
  return lots[0]?.id ?? null
}

/** Khóa Xích khóa được ô nào: ô của người khác, ô thu thuê cao đứng đầu. */
export function lockChoices(seat: string, h: Holdings): number[] {
  const rent = (tile: number) => rentOf({ tile, ...h, diceTotal: 7 })?.rent ?? 0
  return BOARD.map((t) => t.id).filter((id) => h.owners[id] && h.owners[id] !== seat).sort((a, b) => rent(b) - rent(a) || a - b)
}

/** Sao Băng kéo người ta về ô nào của mình: một ô đất bất kỳ. */
export function cometLot(seat: string, h: Holdings, random: () => number): number | null {
  const lots = BOARD.filter((t) => t.kind === 'lot' && h.owners[t.id] === seat)
  return lots[Math.floor(random() * lots.length)]?.id ?? null
}

/** Gương Thần soi được ô người trước vừa dừng không: không theo ra Đảo Mất Sóng, lên vòng sen, hay soi chính nó. */
export const canMirror = (tile: number): boolean => tile >= 0 && tile !== SIGNAL_LOST_TILE && !onLotus(tile) && skyOf(tile)?.power !== 'mirror'
