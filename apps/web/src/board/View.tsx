import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrthographicCamera } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js'

/** Kích thước bàn nhìn từ góc ban đầu, tính bằng đơn vị cảnh, kèm lề cho nhà và quân. */
const VIEW_WIDTH = 10.4
const VIEW_HEIGHT = 7

/** Góc nhìn: vừa khung lúc mở và khi đổi `fitKey` (nút Toàn bàn); người chơi đã xoay thì đổi cỡ khung không giật lại. */
export function View({ fitKey, reduced, onZoom }: { fitKey: number; reduced: boolean; onZoom: (zoom: number) => void }) {
  const camera = useThree((s) => s.camera) as OrthographicCamera
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const invalidate = useThree((s) => s.invalidate)
  const touched = useRef(false)
  const lastKey = useRef(fitKey)

  useEffect(() => {
    if (lastKey.current !== fitKey) touched.current = false
    lastKey.current = fitKey
    if (touched.current || !controls) return
    // Tắt quán tính rồi cập nhật để xoá phần xoay còn dư, không thì bàn trôi tiếp sau khi đặt lại.
    const damping = controls.enableDamping
    controls.enableDamping = false
    controls.update()
    camera.position.set(8, 8, 8)
    camera.zoom = Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT)
    camera.updateProjectionMatrix()
    controls.target.set(0, 0, 0)
    controls.update()
    controls.enableDamping = damping
    onZoom(camera.zoom)
    invalidate()
  }, [fitKey, width, height, camera, controls, invalidate, onZoom])

  return (
    <OrbitControls
      makeDefault
      maxPolarAngle={Math.PI / 2.4}
      enableDamping={!reduced}
      onStart={() => (touched.current = true)}
      onChange={() => onZoom(camera.zoom)}
    />
  )
}
