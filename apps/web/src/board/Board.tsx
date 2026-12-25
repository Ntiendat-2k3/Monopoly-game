import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, type ComponentType } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Matrix4, Path, Shape, type InstancedMesh, type MeshBasicMaterial, type Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { BOARD } from '@benden/rules'
import { Buildings, type BuildingsProps } from './Buildings'
import { TILE_DEPTH, isCorner, tilePlacement } from './layout'
import type { Levels } from './placement'
import type { Finish } from './TileFaces'

/** Một nhịp sáng khi chọn ô (YC-32), giây. */
const PULSE_SECONDS = 0.4
const SELECTED_COLOR = '#FFE27A'
const CHOICE_COLOR = '#4BE38A'
/** Kéo quá chừng này (điểm ảnh) là xoay bàn, không phải chọn ô (AC-14). */
const DRAG_PIXELS = 6
/** Viền chọn ô: lấn ra ngoài ô một chút, bề dày. */
const RIM = 0.03
const LINE = 0.06

/** Viền nằm sát mặt ô. */
export function Outline({ color, width, pulse }: { color: string; width: number; pulse: boolean }) {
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
  const shape = useMemo(() => {
    const w = width / 2 + RIM
    const d = TILE_DEPTH / 2 + RIM
    const frame = new Shape().moveTo(-w, -d).lineTo(w, -d).lineTo(w, d).lineTo(-w, d)
    frame.holes.push(new Path().moveTo(LINE - w, LINE - d).lineTo(LINE - w, d - LINE).lineTo(w - LINE, d - LINE).lineTo(w - LINE, LINE - d))
    return frame
  }, [width])
  return (
    <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <shapeGeometry args={[shape]} />
      <meshBasicMaterial ref={material} color={color} toneMapped={false} transparent opacity={pulse ? 0.15 : 1} />
    </mesh>
  )
}

/** Đế kem của ô: ô cạnh và ô góc khác cỡ nên là hai lệnh vẽ (CN-17/AC-06). */
const BASES = [false, true].map((corner) => {
  const tiles = BOARD.filter((t) => isCorner(t.id) === corner).map((t) => t.id)
  return {
    tiles,
    shape: new RoundedBoxGeometry((corner ? TILE_DEPTH : 1) - 0.045, 0.1, TILE_DEPTH - 0.045, 3, 0.035),
    matrices: tiles.map((id) => {
      const p = tilePlacement(id)
      return new Matrix4().makeRotationY(p.rotation).setPosition(p.x, -0.01, p.z)
    }),
  }
})

type Pick = (e: ThreeEvent<MouseEvent>, tile: number) => void

const CREAM: Finish = { color: '#FFF6E6', roughness: 0.7 }

const Slabs = memo(function Slabs({ base, finish, onPick }: { base: (typeof BASES)[number]; finish: Finish; onPick: Pick }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    base.matrices.forEach((m, i) => mesh.current!.setMatrixAt(i, m))
    mesh.current!.instanceMatrix.needsUpdate = true
    mesh.current!.computeBoundingSphere()
  }, [base])
  return (
    <instancedMesh
      ref={mesh}
      args={[base.shape, undefined, base.tiles.length]}
      frustumCulled={false}
      receiveShadow
      dispose={null}
      onClick={(e) => {
        const tile = e.instanceId === undefined ? undefined : base.tiles[e.instanceId]
        if (tile !== undefined) onPick(e, tile)
      }}
    >
      <meshStandardMaterial {...finish} />
    </instancedMesh>
  )
})

const NO_TOKENS: readonly Vector3[] = []

/** Chỉ dựng lại khi thứ nó vẽ đổi: đổi tiền, đổi lượt không đụng tới bàn (CN-17/AC-17). */
export const Board = memo(function Board({
  levels,
  selected = null,
  choices = [],
  reduced = false,
  live = false,
  tokens = NO_TOKENS,
  slab = CREAM,
  Homes = Buildings,
  onSelect,
}: {
  levels: Levels
  selected?: number | null
  /** Các ô đang chờ người chơi chạm chọn, như chỗ mở hội chợ */
  choices?: readonly number[]
  reduced?: boolean
  /** Đang trong ván: công trình mới có hiệu ứng mọc lên */
  live?: boolean
  /** Chỗ đứng của các quân, để khách sạn che thì mờ đi */
  tokens?: readonly Vector3[]
  slab?: Finish
  /** Nhà và khách sạn của bộ hình */
  Homes?: ComponentType<BuildingsProps>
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
      <Homes levels={levels} next={selected} live={live} reduced={reduced} tokens={tokens} onPick={pick} />
      {BASES.map((base) => (
        <Slabs key={base.tiles[0]} base={base} finish={slab} onPick={pick} />
      ))}
      {BOARD.filter((t) => selected === t.id || choices.includes(t.id)).map((t) => {
        const p = tilePlacement(t.id)
        const chosen = selected === t.id
        return (
          <group key={`${t.id}:${chosen}`} position={[p.x, 0, p.z]} rotation={[0, p.rotation, 0]}>
            <Outline color={chosen ? SELECTED_COLOR : CHOICE_COLOR} width={p.width} pulse={chosen && !reduced} />
          </group>
        )
      })}
    </group>
  )
})
