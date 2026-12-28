import type { RefObject } from 'react'
import { BOARD, RIFTS, SKY_TILES, type Isle } from '@benden/rules'

/** Mọi ô đang có trên bàn, theo thứ tự nhãn và danh sách chọn ô. */
export const tilesOf = (isle: Isle) => [...BOARD, ...(isle === 'broken' ? RIFTS : isle === 'sky' ? SKY_TILES : [])]

/**
 * Tên ô bằng HTML đặt đúng chỗ từng ô, thứ tự con trùng mã ô. Chữ nhìn thấy đã in trên bàn 3D (`TileText`);
 * lớp này trong suốt, để trình đọc màn hình và công cụ tìm chữ của trình duyệt vẫn đọc được bàn.
 */
export function LabelLayer({ layer, isle }: { layer: RefObject<HTMLDivElement | null>; isle: Isle }) {
  return (
    <div className="labels" ref={layer}>
      {tilesOf(isle).map((tile) => (
        <span key={tile.id} className="tile-label">
          {tile.name}
        </span>
      ))}
    </div>
  )
}
