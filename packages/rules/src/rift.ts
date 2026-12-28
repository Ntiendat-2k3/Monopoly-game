import { BOARD, TRANSFER_TILE, SIGNAL_LOST_TILE, advance, type Isle, type Tile } from './board'
import { cardLot } from './cards'
import type { Holdings } from './debt'
import { SPRAY_GIFT, tributeShare } from './dragon'
import { rentFactor } from './rent'
import { skyOf, type SkyTile } from './sky'

/*
 * Đảo vỡ bốn (CN-39): vòng 20 rồng nổi giận, vòng 21 nó dìm đảo; đảo nổi lên thành bốn mảnh, bốn khe thêm tám ô.
 * Rồng thưởng hay đòi thì sóng dội qua khe: ai đứng ở đó bị đẩy lùi, tiền nong vẫn như mọi người.
 */

export const ANGRY_ROUND = 20
export const SINK_ROUND = 21
/** Sóng đẩy, Hơi Rồng thổi: lùi chừng này ô, đứng yên ở chỗ mới, không ai trả thuê. */
export const PUSH_BACK = 3

export type RiftPower = 'scale' | 'whirl' | 'treasure' | 'maw' | 'breath' | 'swap' | 'pearl' | 'ride'
export type RiftTile = { id: number; kind: 'rift'; name: string; joke: string; power: RiftPower }

const rift = (at: number, power: RiftPower, name: string, joke: string): RiftTile => ({ id: BOARD.length + at, kind: 'rift', name, joke, power })
/** Tám ô ở khe, theo chiều đi; mỗi khe hai ô. */
export const RIFTS: readonly RiftTile[] = [
  rift(0, 'scale', 'Vảy Rồng', 'Rồng rụng vảy, mình có áo giáp'),
  rift(1, 'whirl', 'Xoáy Nước', 'Đi đâu thì hỏi nước'),
  rift(2, 'treasure', 'Kho Báu', 'Chìm cả đảo mới thấy cái rương'),
  rift(3, 'maw', 'Miệng Rồng', 'Tưởng cái hang, ai ngờ có răng'),
  rift(4, 'breath', 'Hơi Rồng', 'Rồng hắt xì, có người bay'),
  rift(5, 'swap', 'Đổi Thuyền', 'Thuyền bạn trông êm hơn'),
  rift(6, 'pearl', 'Ngọc Rồng', 'Cầm ngọc thì chân không mỏi'),
  rift(7, 'ride', 'Cưỡi Rồng', 'Vé một chiều, ngồi cho chắc'),
]

export const riftOf = (tile: number): RiftTile | undefined => RIFTS[tile - BOARD.length]
/** Ô theo mã, kể cả ô ở khe, ô mây và ô sen. */
export const tileAt = (tile: number): Tile | RiftTile | SkyTile | undefined => BOARD[tile] ?? riftOf(tile) ?? skyOf(tile)

/** Kho Báu cho bao nhiêu: bằng một lần rồng tặng, nhân như tiền thuê. */
export const treasureAt = (round: number): number => SPRAY_GIFT * rentFactor(round)
/** Miệng Rồng đòi bao nhiêu: bằng một phần cống. */
export const mawAt = (round: number): number => tributeShare(round)

/** Tới lúc đảo đổi hình chưa: chủ phòng chọn vỡ bốn hay bay lên trời (CN-41). Ván cũ đã quá vòng 21 thì ở lượt kế tiếp. */
export const sinksAt = (round: number, isle: Isle): boolean => !isle && round >= SINK_ROUND

/** Đảo chìm: nhà cao nhất của mỗi người mất một cấp, bằng nhau thì mã ô nhỏ trước. */
export function sinkHits(seats: readonly string[], h: Holdings): { seat: string; tile: number }[] {
  return seats.flatMap((seat) => {
    const tile = cardLot('collapse', seat, h)
    return tile === null ? [] : [{ seat, tile }]
  })
}

/** Lùi ba ô trên bàn đã vỡ. */
export const pushedBack = (position: number): number => advance(position, -PUSH_BACK, 'broken').position

/** Xoáy Nước cuốn tới một ô của đảo, không ra Đảo Mất Sóng hay ô Bị Tóm. */
export function whirlTo(random: () => number): number {
  const open = BOARD.map((t) => t.id).filter((id) => id !== SIGNAL_LOST_TILE && id !== TRANSFER_TILE)
  return open[Math.floor(random() * open.length)]!
}

/** Cưỡi Rồng tới ô nào cũng được, trừ chỗ đang đứng và ô Bị Tóm. */
export const canRide = (from: number, tile: number): boolean => (tile < BOARD.length ? BOARD[tile] !== undefined : riftOf(tile) !== undefined) && tile !== from && tile !== TRANSFER_TILE

/** Ai thổi được, đổi chỗ được: người khác còn trong ván và không ở Đảo Mất Sóng. */
export const riftTargets = (seat: string, players: readonly { id: string; signalLost: boolean }[]): string[] =>
  players.filter((p) => p.id !== seat && !p.signalLost).map((p) => p.id)
