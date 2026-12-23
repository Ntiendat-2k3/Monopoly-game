import { memo, useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Matrix4, type InstancedMesh, type MeshBasicMaterial, type Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { BOARD } from '@benden/rules'
import { Buildings } from './Buildings'
import { Scenery } from './Scenery'
import { DISTRICT_COLOR, STRIP_OFFSET, tilePlacement } from './layout'
import type { Levels } from './placement'

/** Một nhịp sáng khi chọn ô (YC-32), giây. */
const PULSE_SECONDS = 0.4
const SELECTED_COLOR = '#FFE9A8'
const BUILDABLE_COLOR = '#4BE38A'
/** Kéo quá chừng này (điểm ảnh) là xoay bàn, không phải chọn ô (AC-14). */
const DRAG_PIXELS = 6

/** Viền vuông nằm sát mặt ô; `half` là nửa cạnh ngoài. */
export function Outline({ color, half, pulse }: { color: string; half: number; pulse: boolean }) {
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
    <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
      <ringGeometry args={[outer - 0.06, outer, 4]} />
      <meshBasicMaterial ref={material} color={color} transparent opacity={pulse ? 0.15 : 1} />
    </mesh>
  )
}

type Slab = { tile: number; matrix: Matrix4 }
const TURN = new Matrix4().makeRotationY(Math.PI / 2)

/** Đế ô: lô và phà màu kem, ô đặc biệt màu xanh nhạt. */
const BASES = BOARD.map((tile) => {
  const p = tilePlacement(tile.id)
  return { tile: tile.id, matrix: new Matrix4().makeTranslation(p.x, -0.05, p.z), color: tile.kind === 'lot' || tile.kind === 'ferry' ? '#FFF4DF' : '#D9DDF7' }
})
/** Dải màu khu, dài theo cạnh bàn; cạnh dọc thì xoay 90°. */
const STRIPS = BOARD.flatMap((tile) => {
  if (tile.kind !== 'lot') return []
  const p = tilePlacement(tile.id)
  const matrix = new Matrix4().makeTranslation(p.x + p.inX * STRIP_OFFSET, 0.018, p.z + p.inZ * STRIP_OFFSET)
  if (p.inX !== 0) matrix.multiply(TURN)
  return [{ tile: tile.id, matrix, color: DISTRICT_COLOR[tile.district] }]
})
const byColor = <T extends { color: string }>(items: T[]) =>
  [...new Set(items.map((s) => s.color))].map((color) => ({ color, items: items.filter((s) => s.color === color) }))
const BASE_GROUPS = byColor(BASES)
const STRIP_GROUPS = byColor(STRIPS)
const BASE_SHAPE = new RoundedBoxGeometry(0.965, 0.12, 0.965, 3, 0.05)
const STRIP_SHAPE = new RoundedBoxGeometry(0.93, 0.03, 0.32, 2, 0.014)

type Pick = (e: ThreeEvent<MouseEvent>, tile: number) => void

/** Nhiều khối cùng vật liệu vẽ trong một lệnh (CN-17/AC-06). */
const Slabs = memo(function Slabs({ items, color, strip, onPick }: { items: Slab[]; color: string; strip: boolean; onPick: Pick }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    items.forEach((s, i) => mesh.current!.setMatrixAt(i, s.matrix))
    mesh.current!.instanceMatrix.needsUpdate = true
    mesh.current!.computeBoundingSphere()
  }, [items])
  return (
    <instancedMesh
      ref={mesh}
      args={[strip ? STRIP_SHAPE : BASE_SHAPE, undefined, items.length]}
      frustumCulled={false}
      castShadow={!strip}
      receiveShadow
      dispose={null}
      onClick={(e) => {
        const hit = e.instanceId === undefined ? undefined : items[e.instanceId]
        if (hit) onPick(e, hit.tile)
      }}
    >
      {strip ? (
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.18} roughness={0.75} />
      ) : (
        <meshStandardMaterial color={color} roughness={0.6} />
      )}
    </instancedMesh>
  )
})

const NO_TOKENS: readonly Vector3[] = []

/** Chỉ dựng lại khi thứ nó vẽ đổi: đổi tiền, đổi lượt không đụng tới bàn (CN-17/AC-17). */
export const Board = memo(function Board({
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
  const pick = useCallback(
    (e: ThreeEvent<MouseEvent>, tile: number) => {
      if (e.delta > DRAG_PIXELS) return
      e.stopPropagation()
      onSelect?.(tile)
    },
    [onSelect],
  )
  return (
    <group>
      <Buildings levels={levels} buildable={buildable} live={live} reduced={reduced} tokens={tokens} onPick={pick} />
      <Scenery tokens={tokens} onPick={pick} />
      {BASE_GROUPS.map((g) => (
        <Slabs key={g.color} items={g.items} color={g.color} strip={false} onPick={pick} />
      ))}
      {STRIP_GROUPS.map((g) => (
        <Slabs key={g.color} items={g.items} color={g.color} strip onPick={pick} />
      ))}
      {BOARD.filter((t) => selected === t.id || buildable.includes(t.id)).map((t) => {
        const p = tilePlacement(t.id)
        return (
          <group key={t.id} position={[p.x, 0, p.z]}>
            {selected === t.id && <Outline color={SELECTED_COLOR} half={0.51} pulse={!reduced} />}
            {buildable.includes(t.id) && <Outline color={BUILDABLE_COLOR} half={0.43} pulse={false} />}
          </group>
        )
      })}
    </group>
  )
})
