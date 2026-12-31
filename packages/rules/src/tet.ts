import { BOARD } from './board'
import { levelOf } from './build'
import type { Holdings } from './debt'

/*
 * Map Tết (CN-42): kiểu bàn thứ ba của vòng 21. Đường đi vẫn là 40 ô, chỉ hình bàn đổi thành chữ U trước đình. Không rồng, không trộm, không bão;
 * mỗi vòng là một ngày, cảnh và luật của ngày nào chỉ có từ ngày đó.
 */

/** 28 tháng Chạp: cả làng bắc lồng đèn, mỗi nhà góp chừng này. */
export const LANTERN_ROUND = 22
export const LANTERN_GIFT = 50
/** Giao thừa: mỗi nhà được chừng này. */
export const NEW_YEAR_ROUND = 23
export const NEW_YEAR_GIFT = 500
/** Từ mùng Một: mỗi vòng lân tới một nhà, một người được lì xì. */
export const LION_FROM = 24
export const LION_GIFT = 20
export const LUCKY_GIFT = 50
/** Đi hết chữ U, nhận lương xong thì dâng lễ ở đình. */
export const OFFERING = 50

export type TetKey = 'chap25' | 'chap28' | 'giao-thua' | 'mung1' | 'mung2' | 'mung3' | 'mung7' | 'hoi-xuan' | 'ram'
export type TetDay = {
  key: TetKey
  name: string
  night: boolean
  /** Lân, sư tử đã ra sân */
  lions: boolean
  /** Cây nêu còn dựng */
  pole: boolean
}

const day = (key: TetKey, name: string, on: Partial<TetDay> = {}): TetDay => ({ key, name, night: false, lions: false, pole: false, ...on })
const SPRING = day('hoi-xuan', 'hội xuân', { lions: true })
/** Từ vòng 21. */
const DAYS: readonly TetDay[] = [
  day('chap25', '25 tháng Chạp', { pole: true }),
  day('chap28', '28 tháng Chạp', { pole: true }),
  day('giao-thua', '30 Tết', { pole: true, night: true }),
  day('mung1', 'mùng Một', { pole: true, lions: true }),
  day('mung2', 'mùng Hai', { pole: true, lions: true }),
  day('mung3', 'mùng Ba', { pole: true, lions: true }),
  day('mung7', 'mùng Bảy', { lions: true }),
  SPRING,
  SPRING,
  day('ram', 'rằm tháng Giêng', { lions: true, night: true }),
]
export const tetDay = (round: number): TetDay => DAYS[Math.max(0, round - 21)] ?? SPRING

/** Góp hay mừng `amount`: thiếu thì có bao nhiêu đưa bấy nhiêu, không ai mang nợ (BR-CN42-02). */
export const gives = (amount: number, credits: number): number => Math.max(0, Math.min(amount, credits))

/** Lân tới nhà nào: mọi ô có nhà của người còn chơi đều như nhau; -1 là chưa ai có nhà, lân múa ở sân (BR-CN42-04). */
export function lionLot({ owners, levels }: Holdings, playing: readonly string[], random: () => number): number {
  const homes = BOARD.map((t) => t.id).filter((id) => levelOf(levels, id) > 0 && playing.includes(owners[id] ?? ''))
  return homes.length > 0 ? homes[Math.floor(random() * homes.length)]! : -1
}

/** Ai được lì xì vòng này; rỗng là không còn ai chơi. */
export const luckyOne = (playing: readonly string[], random: () => number): string => (playing.length > 0 ? playing[Math.floor(random() * playing.length)]! : '')
