import { BOARD, MAX_HOUSES_PER_LOT } from '@benden/rules'

/*
 * Nhà nào dùng mẫu nào (CN-31). Ba mẫu nhà xen nhau trong một dãy cho ra dáng phố; khách sạn chung một mẫu, mỗi ô một màu tường.
 */

export const LOTS = BOARD.filter((t) => t.kind === 'lot').map((t) => t.id)
export const HOUSE_MODELS = ['con0', 'con1', 'con2'] as const
export const HOUSE_SIZE = 0.078
export const HOTEL_SIZE = 0.062

/** Màu tường khách sạn, tuyến tính. */
const WALLS = [[1, 0.8, 0.62], [0.72, 0.9, 1], [1, 0.72, 0.7], [0.78, 0.95, 0.78], [1, 0.9, 0.6]] as const
export const hotelWall = (tile: number) => WALLS[tile % WALLS.length]!

/** Mẫu của nhà thứ `i` trên một ô. */
export const houseModel = (tile: number, i: number) => (tile + i) % HOUSE_MODELS.length

/** Nhiều nhất bao nhiêu nhà cùng một mẫu khi mọi ô đều có đủ nhà. */
export const MOST_HOUSES = Math.max(...HOUSE_MODELS.map((_, k) => LOTS.reduce((n, tile) => n + Array.from({ length: MAX_HOUSES_PER_LOT }).filter((_, i) => houseModel(tile, i) === k).length, 0)))
