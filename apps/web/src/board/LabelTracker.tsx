import { useEffect, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { BOARD } from '@benden/rules'
import { labelAnchor } from './layout'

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
      const p = labelAnchor(tile.id)
      point.set(p.x, 0.02, p.z).project(camera)
      el.style.transform = `translate(${((point.x + 1) / 2) * size.width}px, ${((1 - point.y) / 2) * size.height}px) translate(-50%, -50%)`
    })
  })
  return null
}
