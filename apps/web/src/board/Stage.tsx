import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { PerspectiveCamera, PMREMGenerator, type WebGLRenderTarget } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Quality } from './look'
import { compileAhead } from './warm'

/**
 * Ánh sáng phản chiếu nhẹ trên mọi vật; dựng lại khi ngữ cảnh WebGL được trả lại. Việc này nặng nên làm ở một nhịp
 * riêng, xong thì gọi `onReady` để phần biên dịch ngầm biết mà bắt đầu.
 */
function Reflections({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    let target: WebGLRenderTarget | null = null
    let alive = true
    const room = new RoomEnvironment()
    const timer = setTimeout(async () => {
      // Biên dịch ngầm vật liệu của căn phòng mẫu trước, để lúc chụp trang không đứng chờ GPU.
      await compileAhead(gl, room, new PerspectiveCamera(90, 1), room)
      if (!alive) return
      const maker = new PMREMGenerator(gl)
      target = maker.fromScene(room)
      maker.dispose()
      scene.environment = target.texture
      scene.environmentIntensity = 0.3
      invalidate()
      onReady()
    })
    return () => {
      alive = false
      clearTimeout(timer)
      room.dispose()
      scene.environment = null
      target?.dispose()
    }
  }, [gl, scene, invalidate, onReady])
  return null
}

/** Cảnh nền của bàn: nắng chiều, số lấy từ bản mẫu (CN-25). Không đổi theo ván. */
export function Stage({ quality, onLit }: { quality: Quality; onLit: () => void }) {
  return (
    <>
      {/* Mức nhẹ nhất bỏ phản chiếu, bù bằng ánh sáng đều. */}
      {quality > 0 ? <Reflections onReady={onLit} /> : <ambientLight color="#FFFFFF" intensity={0.5} />}
      <hemisphereLight args={['#D9E4FF', '#4A4F86', 0.95]} />
      <directionalLight
        position={[-4, 12, 7]}
        color="#FFE3BD"
        intensity={1.75}
        castShadow={quality > 0}
        shadow-mapSize={[2048, 2048]}
        shadow-radius={2}
        shadow-bias={-0.0006}
      >
        <orthographicCamera attach="shadow-camera" args={[-9.5, 9.5, 9.5, -9.5, 0.5, 32]} />
      </directionalLight>
    </>
  )
}
