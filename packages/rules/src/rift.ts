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

/** Nước dâng: từ vòng này, mỗi lần rồng thưởng hay đòi cống thì một trong bốn mảnh ngập, tới lần rồng tới sau. */
export const FLOOD_ROUND = 40
/** Từ vòng này nước rút hẳn, cùng mốc với hết chúc phúc trên trời: để lâu hơn thì ván kéo dài quá. */
export const EBB_ROUND = 60
/** Mảnh chở ô này, theo chiều đi: 0 là ô 36–05, 1 là 06–15, 2 là 16–25, 3 là 26–35; ô khe thì không thuộc mảnh nào (-1). */
export const pieceAt = (tile: number): number => (tile < 0 || tile >= BOARD.length ? -1 : Math.floor(((tile + 4) % BOARD.length) / 10))
/** Rồng vừa tới thì mảnh nào ngập: bốc một trong ba mảnh đang khô. Ngoài các vòng nước dâng thì -1. */
export const floodAt = (round: number, was: number, random: () => number): number => {
  if (round < FLOOD_ROUND || round >= EBB_ROUND) return -1
  const dry = [0, 1, 2, 3].filter((p) => p !== was)
  return dry[Math.floor(random() * dry.length)]!
}
/** Các ô của một mảnh, theo chiều đi. */
export const pieceTiles = (piece: number): readonly number[] => Array.from({ length: 10 }, (_, i) => (piece * 10 + BOARD.length - 4 + i) % BOARD.length)
/** Ô đang ngập: ai dừng ở đó cũng khỏi trả thuê, không hỏi mua lại. */
export const isFlooded = (tile: number, flood: number): boolean => flood >= 0 && pieceAt(tile) === flood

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
