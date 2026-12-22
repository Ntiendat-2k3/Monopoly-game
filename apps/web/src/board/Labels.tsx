import { useEffect, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { BOARD } from '@benden/rules'
import { Badge } from '../characters'
import { tilePlacement } from './layout'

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

const point = new Vector3()

/** Đặt nhãn theo góc nhìn trước mỗi khung vẽ; nằm trong Canvas. */
export function LabelTracker({ layer }: { layer: RefObject<HTMLDivElement | null> }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [invalidate])
  useFrame(({ camera, size }) => {
    if (!layer.current) return
    camera.updateMatrixWorld()
    BOARD.forEach((tile, i) => {
      const el = layer.current?.children[i] as HTMLElement | undefined
      if (!el) return
      const p = tilePlacement(tile.id)
      point.set(p.x - p.inX * 0.2, 0.02, p.z - p.inZ * 0.2).project(camera)
      el.style.transform = `translate(${((point.x + 1) / 2) * size.width}px, ${((1 - point.y) / 2) * size.height}px) translate(-50%, -50%)`
    })
  })
  return null
}
