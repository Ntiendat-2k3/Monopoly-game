import type { TetOmen } from '../board/omens'

type Kind = TetOmen['kind']
/** Cảnh lớn đang diễn, giờ của nó tính bằng giây theo đồng hồ thật: khớp với hẹn giờ của `Game`. `arrived`: bàn đã thành chữ U lúc nào. */
export const scene: { kind: Extract<Kind, 'feast' | 'lanterns' | 'new-year'> | ''; start: number; arrived: number; tiles: readonly number[] } = { kind: '', start: 0, arrived: 0, tiles: [] }
export const since = (at: number) => (performance.now() - at) / 1000

/** Bao lâu, giây; bằng `SHOW_MS`. */
export const LONG = { feast: 9, lanterns: 6, 'new-year': 8 } as const
/** Bàn vuông biến thành chữ U sau chừng này (`hit` của `feast`), hoa đào che kín màn lúc đó. */
export const SWAP = 1.9
/** Máy quay bắt đầu lên hình: khi hoa đã che kín. */
export const VEILED = 1.6
export const COUNT = [1.5, 2.5, 3.5] as const
/** Pháo hoa nổ, tiền rơi. */
export const MIDNIGHT = 4.5

export const begin = (kind: typeof scene.kind, tiles: readonly number[] = []) => void Object.assign(scene, { kind, start: performance.now(), arrived: 0, tiles })
