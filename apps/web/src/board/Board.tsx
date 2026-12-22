import { useEffect, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Clone, useGLTF } from '@react-three/drei'
import type { MeshBasicMaterial } from 'three'
import { BOARD, HOTEL_LEVEL } from '@benden/rules'
// `?url`: Vite gắn mã băm nội dung vào tên file khi build, trình duyệt lưu lâu mà vẫn nhận bản mới (CN-21).
import HOTEL_URL from '../assets/models/cypherpunk/KhachSan.glb?url'
import NODE_URL from '../assets/models/cypherpunk/NhaPho.glb?url'
import { DISTRICT_COLOR, HOUSE_SLOT_WIDTH, STRIP_OFFSET, tilePlacement } from './layout'

useGLTF.preload(NODE_URL)
useGLTF.preload(HOTEL_URL)

/** Đế GLB rộng 2,40. */
const NODE_SCALE = HOUSE_SLOT_WIDTH / 2.4
const HOTEL_SCALE = 0.34

/** Cấp công trình mỗi lô: 0 trống, 1–4 nhà, 5 khách sạn. */
export type Levels = Record<number, number>

/** Một nhịp sáng khi chọn ô (YC-32), giây. */
const PULSE_SECONDS = 0.4
const SELECTED_COLOR = '#FFFFFF'
const BUILDABLE_COLOR = '#7CFF6B'
/** Kéo quá chừng này (điểm ảnh) là xoay bàn, không phải chọn ô (AC-14). */
const DRAG_PIXELS = 6

/** Viền vuông nằm sát mặt ô; `half` là nửa cạnh ngoài. */
function Outline({ color, half, pulse }: { color: string; half: number; pulse: boolean }) {
  const material = useRef<MeshBasicMaterial>(null)
  const elapsed = useRef(0)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [invalidate])
  // Vẽ theo yêu cầu: chỉ xin vẽ tiếp khi nhịp sáng chưa xong.
  useFrame((_, delta) => {
    if (!pulse || !material.current || elapsed.current >= PULSE_SECONDS) return
    elapsed.current += Math.min(delta, 0.05)
    material.current.opacity = Math.min(1, 0.15 + (0.85 * elapsed.current) / PULSE_SECONDS)
    invalidate()
  })
  const outer = half * Math.SQRT2
  return (
    <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
      <ringGeometry args={[outer - 0.07, outer, 4]} />
      <meshBasicMaterial ref={material} color={color} transparent opacity={pulse ? 0.15 : 1} toneMapped={false} />
    </mesh>
  )
}

export function Board({
  levels,
  selected = null,
  buildable = [],
  reduced = false,
  onSelect,
}: {
  levels: Levels
  selected?: number | null
  /** Các ô xây được ngay (YC-30) */
  buildable?: readonly number[]
  reduced?: boolean
  onSelect?: (tile: number) => void
}) {
  const node = useGLTF(NODE_URL)
  const hotel = useGLTF(HOTEL_URL)

  return (
    <group>
      {BOARD.map((tile) => {
        const p = tilePlacement(tile.id)
        const color = tile.kind === 'lot' ? DISTRICT_COLOR[tile.district] : '#2D3652'
        const level = levels[tile.id] ?? 0
        // trục dọc theo cạnh, vuông góc với hướng vào tâm
        const alongX = p.inZ !== 0 ? 1 : 0
        const alongZ = p.inX !== 0 ? 1 : 0
        const yaw = Math.atan2(-p.inX, -p.inZ) // mặt tiền (+Z) quay ra ngoài bàn
        const sx = p.x + p.inX * STRIP_OFFSET
        const sz = p.z + p.inZ * STRIP_OFFSET
        return (
          <group
            key={tile.id}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (e.delta > DRAG_PIXELS) return
              e.stopPropagation()
              onSelect?.(tile.id)
            }}
          >
            {(selected === tile.id || buildable.includes(tile.id)) && (
              <group position={[p.x, 0, p.z]}>
                {selected === tile.id && <Outline color={SELECTED_COLOR} half={0.49} pulse={!reduced} />}
                {buildable.includes(tile.id) && <Outline color={BUILDABLE_COLOR} half={0.43} pulse={false} />}
              </group>
            )}
            <mesh position={[p.x, -0.05, p.z]} receiveShadow>
              <boxGeometry args={[0.96, 0.1, 0.96]} />
              <meshStandardMaterial color="#101326" metalness={0.4} roughness={0.6} />
            </mesh>
            <mesh position={[sx, 0.005, sz]}>
              <boxGeometry args={[alongX ? 0.96 : 0.3, 0.01, alongZ ? 0.96 : 0.3]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
            </mesh>
            {level >= 1 && level < HOTEL_LEVEL &&
              Array.from({ length: level }, (_, i) => {
                const offset = (i - 1.5) * HOUSE_SLOT_WIDTH
                return (
                  <Clone
                    key={i}
                    object={node.scene}
                    position={[sx + alongX * offset, 0.01, sz + alongZ * offset]}
                    rotation={[0, yaw, 0]}
                    scale={NODE_SCALE}
                  />
                )
              })}
            {level === HOTEL_LEVEL && (
              <Clone object={hotel.scene} position={[sx, 0.01, sz]} rotation={[0, yaw, 0]} scale={HOTEL_SCALE} />
            )}
          </group>
        )
      })}
    </group>
  )
}
