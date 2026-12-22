import { useEffect, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import type { MeshBasicMaterial } from 'three'
import { BOARD } from '@benden/rules'
import type { Vector3 } from 'three'
import { Buildings } from './Buildings'
import { Scenery } from './Scenery'
import { DISTRICT_COLOR, STRIP_OFFSET, tilePlacement } from './layout'
import type { Levels } from './placement'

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

const NO_TOKENS: readonly Vector3[] = []

export function Board({
  levels,
  selected = null,
  buildable = [],
  reduced = false,
  live = false,
  tokens = NO_TOKENS,
  onSelect,
}: {
  levels: Levels
  selected?: number | null
  /** Các ô xây được ngay (YC-30) */
  buildable?: readonly number[]
  reduced?: boolean
  /** Đang trong ván: công trình mới có hiệu ứng mọc lên */
  live?: boolean
  /** Chỗ đứng của các quân, để khách sạn che thì mờ đi */
  tokens?: readonly Vector3[]
  onSelect?: (tile: number) => void
}) {
  const pick = (e: ThreeEvent<MouseEvent>, tile: number) => {
    if (e.delta > DRAG_PIXELS) return
    e.stopPropagation()
    onSelect?.(tile)
  }
  return (
    <group>
      <Buildings levels={levels} live={live} reduced={reduced} tokens={tokens} onPick={pick} />
      <Scenery tokens={tokens} onPick={pick} />
      {BOARD.map((tile) => {
        const p = tilePlacement(tile.id)
        const color = tile.kind === 'lot' ? DISTRICT_COLOR[tile.district] : '#2D3652'
        // trục dọc theo cạnh, vuông góc với hướng vào tâm
        const alongX = p.inZ !== 0 ? 1 : 0
        const alongZ = p.inX !== 0 ? 1 : 0
        const sx = p.x + p.inX * STRIP_OFFSET
        const sz = p.z + p.inZ * STRIP_OFFSET
        return (
          <group
            key={tile.id}
            onClick={(e: ThreeEvent<MouseEvent>) => pick(e, tile.id)}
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
          </group>
        )
      })}
    </group>
  )
}
