import { useEffect, type RefObject } from 'react'
import { useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import type { Isle } from '@benden/rules'
import { tilesOf } from './Labels'
import { placeNow } from './layout'
import { useSettled } from './rest'

const point = new Vector3()

/**
 * Đặt nhãn theo góc nhìn; nằm trong Canvas. Nhãn trong suốt, chỉ cho trình đọc màn hình và tìm chữ: chờ camera dừng rồi mới đặt,
 * để trình duyệt không tính lại 24 phần tử ở mỗi khung (CN-17/AC-17).
 */
export function LabelTracker({ layer, isle }: { layer: RefObject<HTMLDivElement | null>; isle: Isle }) {
  const invalidate = useThree((s) => s.invalidate)
  const get = useThree((s) => s.get)
  useEffect(() => invalidate(), [invalidate])
  useSettled(() => {
    const { camera, size } = get()
    tilesOf(isle).forEach((tile, i) => {
      const el = layer.current?.children[i] as HTMLElement | undefined
      if (!el) return
      const p = placeNow(tile.id)
      point.set(p.x, (p.y ?? 0) + 0.02, p.z).project(camera)
      el.style.transform = `translate(${((point.x + 1) / 2) * size.width}px, ${((1 - point.y) / 2) * size.height}px) translate(-50%, -50%)`
    })
  })
  return null
}
