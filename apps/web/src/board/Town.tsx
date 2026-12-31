import { memo, useEffect, useMemo, useState } from 'react'
import { useThree } from '@react-three/fiber'
import type { BufferGeometry } from 'three'
import type { BoardShape } from './layout'
import { paint } from './look'
import { buildProps } from './propsShape'
import { LAKE, buildTown, plainGround } from './townShape'

/** Mặt hồ sáng dần ra bờ, vài gợn sóng. */
function drawLake(g: CanvasRenderingContext2D) {
  const shade = g.createRadialGradient(256, 256, 40, 256, 256, 256)
  shade.addColorStop(0, '#2F9FD6')
  shade.addColorStop(0.7, '#48B9E4')
  shade.addColorStop(1, '#9BE4F0')
  g.fillStyle = shade
  g.fillRect(0, 0, 512, 512)
  g.strokeStyle = 'rgba(255,255,255,.5)'
  g.lineCap = 'round'
  g.lineWidth = 3
  // Dãy số cố định: sóng nằm đúng một chỗ ở mọi máy.
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 26; i++) {
    const a = random() * 6.28
    const r = 165 + random() * 75
    g.beginPath()
    g.arc(256, 256, r, a, a + 0.05 + random() * 0.08)
    g.stroke()
  }
}

/** Dựng gần mười hai nghìn tam giác mất vài chục mili giây: làm lúc trình duyệt rảnh để không khựng (YC-56). */
function whenIdle(run: () => void) {
  if ('requestIdleCallback' in window) {
    const id = requestIdleCallback(run, { timeout: 3000 })
    return () => cancelIdleCallback(id)
  }
  const id = setTimeout(run, 300)
  return () => clearTimeout(id)
}

/** Thị trấn quanh hồ (YC-83). Chưa dựng xong hoặc lỗi thì còn nền cỏ và mặt hồ phẳng. Không đổi theo ván. */
export const Town = memo(function Town() {
  const invalidate = useThree((s) => s.invalidate)
  const ground = useMemo(plainGround, [])
  const lake = useMemo(() => paint(512, 512, drawLake), [])
  const [town, setTown] = useState<BufferGeometry | null>(null)
  useEffect(
    () =>
      whenIdle(() => {
        try {
          setTown(buildTown())
        } catch (err) {
          console.warn('Không dựng được thị trấn', err)
        }
      }),
    [],
  )
  useEffect(() => invalidate(), [town, invalidate])
  return (
    <>
      {/* Một vật liệu từ đầu tới cuối: thị trấn tới sau không phải biên dịch lại. */}
      <mesh geometry={town ?? ground} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.85} side={2} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.045, 0]} receiveShadow>
        <circleGeometry args={[LAKE + 0.05, 64]} />
        <meshStandardMaterial map={lake} roughness={0.35} />
      </mesh>
    </>
  )
})

/** Mô hình đứng trên các ô không phải đất, theo hình của bàn. */
export const TileProps = memo(function TileProps({ shape }: { shape: BoardShape }) {
  const invalidate = useThree((s) => s.invalidate)
  const [props, setProps] = useState<{ shape: BoardShape; geometry: BufferGeometry } | null>(null)
  useEffect(
    () =>
      whenIdle(() => {
        try {
          setProps({ shape, geometry: buildProps(shape) })
        } catch (err) {
          console.warn('Không dựng được mô hình trên ô', err)
        }
      }),
    [shape],
  )
  useEffect(() => {
    invalidate()
    return () => props?.geometry.dispose()
  }, [props, invalidate])
  return (
    props?.shape === shape && (
      <mesh geometry={props.geometry} position={[0, 0.042, 0]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.85} side={2} />
      </mesh>
    )
  )
})
