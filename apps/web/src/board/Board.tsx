import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Matrix4, type InstancedMesh, type MeshBasicMaterial, type Vector3 } from 'three'
import { BOARD } from '@benden/rules'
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

/** Mặt ô và dải màu của mỗi ô, dưới dạng khối đơn vị đã co và dời. */
const TILE_BASES = BOARD.map((tile) => {
  const p = tilePlacement(tile.id)
  return { tile: tile.id, matrix: new Matrix4().makeScale(0.96, 0.1, 0.96).setPosition(p.x, -0.05, p.z) }
})
const TILE_STRIPS = BOARD.map((tile) => {
  const p = tilePlacement(tile.id)
  // Dải dài theo cạnh bàn, vuông góc với hướng vào tâm.
  const matrix = new Matrix4()
    .makeScale(p.inZ !== 0 ? 0.96 : 0.3, 0.01, p.inX !== 0 ? 0.96 : 0.3)
    .setPosition(p.x + p.inX * STRIP_OFFSET, 0.005, p.z + p.inZ * STRIP_OFFSET)
  return { tile: tile.id, matrix, color: tile.kind === 'lot' ? DISTRICT_COLOR[tile.district] : '#2D3652' }
})
const STRIP_COLORS = [...new Set(TILE_STRIPS.map((s) => s.color))]

type Pick = (e: ThreeEvent<MouseEvent>, tile: number) => void

/** Nhiều khối cùng vật liệu vẽ trong một lệnh (CN-17/AC-06). */
function Slabs({ items, color, strip, onPick }: { items: { tile: number; matrix: Matrix4 }[]; color: string; strip: boolean; onPick: Pick }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    items.forEach((s, i) => mesh.current!.setMatrixAt(i, s.matrix))
    mesh.current!.instanceMatrix.needsUpdate = true
    mesh.current!.computeBoundingSphere()
  }, [items])
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, items.length]}
      frustumCulled={false}
      onClick={(e) => {
        const hit = e.instanceId === undefined ? undefined : items[e.instanceId]
        if (hit) onPick(e, hit.tile)
      }}
    >
      <boxGeometry />
      {strip ? (
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
      ) : (
        <meshStandardMaterial color={color} metalness={0.4} roughness={0.6} />
      )}
    </instancedMesh>
  )
}
const STRIP_GROUPS = STRIP_COLORS.map((color) => ({ color, items: TILE_STRIPS.filter((s) => s.color === color) }))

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
      <Slabs items={TILE_BASES} color="#101326" strip={false} onPick={pick} />
      {STRIP_GROUPS.map((g) => (
        <Slabs key={g.color} items={g.items} color={g.color} strip onPick={pick} />
      ))}
      {BOARD.filter((t) => selected === t.id || buildable.includes(t.id)).map((t) => {
        const p = tilePlacement(t.id)
        return (
          <group key={t.id} position={[p.x, 0, p.z]}>
            {selected === t.id && <Outline color={SELECTED_COLOR} half={0.49} pulse={!reduced} />}
            {buildable.includes(t.id) && <Outline color={BUILDABLE_COLOR} half={0.43} pulse={false} />}
          </group>
        )
      })}
    </group>
  )
}
