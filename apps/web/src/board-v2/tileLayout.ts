import { BOARD } from '@benden/rules'
import { onTile, tilePlacement, type BoardShape } from '../board/layout'
import type { Put } from './townLayout'

/** Mặt trên của ô. */
export const TILE_Y = 0.04
/** Mỗi bến một màu xe, theo màu bến của v1. */
const BUSES: Record<number, string> = { 5: '#D8572A', 15: '#2F7FA8', 25: '#E8B13A', 35: '#4C9A5E' }

/** Mô hình của các ô không phải đất (CN-31): đứng nửa trong của ô, chừa tên và giá ở nửa ngoài. */
export function tileModels(shape: BoardShape = 'vuong'): Put[] {
  return BOARD.flatMap((tile): Put[] => {
    const at = (model: string, size: number, out: number, along = 0, turn = 0, paint?: string): Put => {
      const p = onTile(tile.id, along, out, shape)
      return { model, x: p.x, y: TILE_Y, z: p.z, turn: tilePlacement(tile.id, shape).rotation + turn, size, paint }
    }
    switch (tile.kind) {
      case 'salary':
        return [at('luong', 0.088, -0.2)]
      case 'signalLost':
        return [at('tu', 0.095, -0.17)]
      case 'festival':
        return [at('ngua', 0.088, -0.2)]
      case 'transfer':
        return [at('xecs', 0.22, -0.25, 0, 0.35)]
      case 'station':
        return [at('buyt', 0.092, -0.36, -0.05, 0, BUSES[tile.id]), at('benxe', 0.092, -0.6, 0.1)]
      case 'utility':
        return [at(tile.id === 12 ? 'tramdien' : 'thapnuoc', 0.088, -0.46)]
      case 'fee':
        return [at(tile.id === 4 ? 'phatnguoi' : 'damcuoi', 0.088, -0.46)]
      case 'event':
        return [at(tile.deck === 'hen-xui' ? 'hopqua' : 'dongbao', 0.088, -0.48)]
      default:
        return []
    }
  })
}
