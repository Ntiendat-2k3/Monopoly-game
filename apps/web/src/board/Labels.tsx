import type { RefObject } from 'react'
import { BOARD } from '@benden/rules'

/**
 * Tên ô bằng HTML đặt đúng chỗ từng ô, thứ tự con trùng mã ô. Chữ nhìn thấy đã in trên bàn 3D (`TileText`);
 * lớp này trong suốt, để trình đọc màn hình và công cụ tìm chữ của trình duyệt vẫn đọc được bàn.
 */
export function LabelLayer({ layer }: { layer: RefObject<HTMLDivElement | null> }) {
  return (
    <div className="labels" ref={layer}>
      {BOARD.map((tile) => (
        <span key={tile.id} className="tile-label">
          {tile.name}
        </span>
      ))}
    </div>
  )
}
