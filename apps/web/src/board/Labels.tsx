import type { RefObject } from 'react'
import { BOARD } from '@benden/rules'
import { Badge } from '../characters'

/**
 * Nhãn ô nằm ở một lớp HTML phủ trên Canvas (BR-10), thứ tự con trùng mã ô.
 * Không dùng `Html` của drei: mỗi nhãn một gốc React, nhãn đầu hay mất lần vẽ đầu.
 */
export function LabelLayer({
  layer,
  ownerBadge,
  compact,
}: {
  layer: RefObject<HTMLDivElement | null>
  /** Mã ô → nhân vật của chủ, hiện huy hiệu cạnh tên ô */
  ownerBadge: Record<number, string>
  /** Bàn nhỏ trên màn hình: nhãn chỉ còn số ô (AC-15) */
  compact: boolean
}) {
  return (
    <div className="labels" ref={layer}>
      {BOARD.map((tile) => (
        <span key={tile.id} className="tile-label">
          {ownerBadge[tile.id] && <Badge character={ownerBadge[tile.id]!} size={9} />}
          {compact ? String(tile.id).padStart(2, '0') : tile.name}
        </span>
      ))}
    </div>
  )
}
