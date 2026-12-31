import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, type ComponentType, type ReactNode } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { BoxGeometry, Matrix4, Object3D, Path, Shape, type Group, type InstancedMesh, type MeshBasicMaterial, type Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { BOARD, HOTEL_LEVEL, RIFTS, SKY_TILES, type Isle } from '@benden/rules'
import { Buildings, type BuildingsProps } from './Buildings'
import { TILE_DEPTH, isCorner, placeNow, shapeKey, shiftOf, tilePlacement, widthAt, type BoardShape, type TilePlacement } from './layout'
import { pin } from './pinned'
import { placeBuildings, type Levels } from './placement'
import { sagAt } from './sinking'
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
export function Outline({ color, width, depth = TILE_DEPTH, inner = width, outer = width, pulse }: { color: string; width: number; depth?: number; /** Ô hình thang: bề rộng ở mép trong, mép ngoài */ inner?: number; outer?: number; pulse: boolean }) {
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
    const [a, b] = [outer / 2 + RIM, inner / 2 + RIM]
    const d = depth / 2 + RIM
    // Nằm xuống thì trục đứng của hình thành hướng vào trong bàn.
    const frame = new Shape().moveTo(-a, -d).lineTo(a, -d).lineTo(b, d).lineTo(-b, d)
    frame.holes.push(new Path().moveTo(LINE - a, LINE - d).lineTo(LINE - b, d - LINE).lineTo(b - LINE, d - LINE).lineTo(a - LINE, LINE - d))
    return frame
  }, [inner, outer, depth])
  return (
    <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <shapeGeometry ref={pin} args={[shape]} />
      <meshBasicMaterial ref={material} color={color} toneMapped={false} transparent opacity={pulse ? 0.15 : 1} />
    </mesh>
  )
}

/** Viền chọn ô theo mảnh đất đang lún (nước dâng, CN-39). */
function Sagging({ x, z, children }: { x: number; z: number; children: ReactNode }) {
  const group = useRef<Group>(null)
  useFrame(() => void group.current!.position.setY(-sagAt(x, z)))
  return <group ref={group}>{children}</group>
}

/** Đế của một ô; ô ở khúc cong thì bóp hộp chữ nhật thành hình thang. */
function slabShape(p: TilePlacement) {
  const shape = new RoundedBoxGeometry(p.width - 0.045, 0.1, TILE_DEPTH - 0.045, 3, 0.035)
  if (p.inner === undefined) return shape
  const at = shape.getAttribute('position')
  for (let i = 0; i < at.count; i++) at.setX(i, (at.getX(i) * widthAt(p, at.getZ(i))) / p.width)
  return shape
}
/** Đế kem của ô: ô cạnh và ô góc khác cỡ nên là hai lệnh vẽ (CN-17/AC-06), bàn chữ U thêm hai cỡ ở khúc cong. */
function makeBases(shape: BoardShape) {
  const kinds = new Map<string, number[]>()
  for (const { id } of BOARD) {
    const kind = `${isCorner(id)}:${tilePlacement(id, shape).inner !== undefined}`
    kinds.set(kind, [...(kinds.get(kind) ?? []), id])
  }
  return [...kinds.values()].map((tiles) => ({
    tiles,
    shape: slabShape(tilePlacement(tiles[0]!, shape)),
    matrices: tiles.map((id) => {
      const p = tilePlacement(id, shape)
      return new Matrix4().makeRotationY(p.rotation).setPosition(p.x, -0.01, p.z)
    }),
  }))
}
type Base = ReturnType<typeof makeBases>[number]
const bases: Partial<Record<BoardShape, Base[]>> = {}
const basesOf = (shape: BoardShape) => (bases[shape] ??= makeBases(shape))

type Pick = (e: ThreeEvent<MouseEvent>, tile: number) => void

const CREAM: Finish = { color: '#FFF6E6', roughness: 0.7 }

const Slabs = memo(function Slabs({ base, finish, onPick }: { base: Base; finish: Finish; onPick: Pick }) {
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

/** Các ô có trên bàn theo hình của đảo. */
const SHOWN: Record<Isle, readonly number[]> = { '': BOARD.map((t) => t.id), tet: BOARD.map((t) => t.id), broken: [...BOARD, ...RIFTS].map((t) => t.id), sky: [...BOARD, ...SKY_TILES].map((t) => t.id) }
const HIT_BOX = new BoxGeometry(1, 1, 1)
const NOTHING: Pick = () => {}

/**
 * Đảo vỡ thì hình dạt đi trong shader còn lưới đứng nguyên chỗ cũ, chạm vào lưới là nhầm ô: nghe chạm ở các hộp không vẽ, đặt
 * đúng chỗ từng ô và từng nhà (CN-39).
 */
const Taps = memo(function Taps({ isle, levels, onPick }: { isle: Isle; levels: Levels; onPick: Pick }) {
  const mesh = useRef<InstancedMesh>(null)
  const boxes = useMemo(() => {
    const at = new Object3D()
    const box = (tile: number, x: number, z: number, yaw: number, wide: number, high: number, deep: number, y = 0) => {
      at.position.set(x, y + high / 2 - 0.03, z)
      at.rotation.set(0, yaw, 0)
      at.scale.set(wide, high, deep)
      at.updateMatrix()
      return { tile, matrix: at.matrix.clone() }
    }
    return [
      ...SHOWN[isle].map((id) => {
        const p = placeNow(id)
        return box(id, p.x, p.z, p.rotation, p.width, 0.08, p.depth, p.y)
      }),
      ...placeBuildings(levels).map(({ tile, x, z, yaw, level }) => {
        const [dx, dz] = shiftOf(tile)
        return box(tile, x + dx, z + dz, yaw, 0.92, level === HOTEL_LEVEL ? 1.3 : 0.45, 0.5)
      }),
    ]
  }, [isle, levels])
  useLayoutEffect(() => {
    boxes.forEach(({ matrix }, i) => mesh.current!.setMatrixAt(i, matrix))
    mesh.current!.computeBoundingSphere()
  }, [boxes])
  return (
    <instancedMesh
      key={boxes.length}
      ref={mesh}
      args={[HIT_BOX, undefined, boxes.length]}
      visible={false}
      dispose={null}
      onClick={(e) => {
        const hit = e.instanceId === undefined ? undefined : boxes[e.instanceId]
        if (hit) onPick(e, hit.tile)
      }}
    />
  )
})

const NO_TOKENS: readonly Vector3[] = []

/** Chỉ dựng lại khi thứ nó vẽ đổi: đổi tiền, đổi lượt không đụng tới bàn (CN-17/AC-17). */
export const Board = memo(function Board({
  levels,
  isle = '',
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
  /** Đảo đã vỡ bốn hay đang bay: có thêm ô, chỗ chạm theo vị trí mới */
  isle?: Isle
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
  const shape = shapeKey(isle)
  /** Bàn chữ U thì lưới nằm đúng chỗ của ô: chạm thẳng vào ô, vào nhà */
  const tapsApart = isle !== '' && isle !== 'tet'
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
      <Homes key={shape} levels={levels} next={selected} live={live} reduced={reduced} tokens={tokens} onPick={tapsApart ? NOTHING : pick} />
      {tapsApart && <Taps isle={isle} levels={levels} onPick={pick} />}
      {basesOf(shape).map((base) => (
        <Slabs key={`${shape}:${base.tiles[0]}`} base={base} finish={slab} onPick={tapsApart ? NOTHING : pick} />
      ))}
      {SHOWN[isle].filter((id) => selected === id || choices.includes(id)).map((id) => {
        const p = placeNow(id)
        const chosen = selected === id
        return (
          <group key={`${shape}:${id}:${chosen}`} position={[p.x, p.y ?? 0, p.z]} rotation={[0, p.rotation, 0]}>
            <Sagging x={p.x} z={p.z}>
              <Outline color={chosen ? SELECTED_COLOR : CHOICE_COLOR} width={p.width} depth={p.depth} inner={p.inner} outer={p.outer} pulse={chosen && !reduced} />
            </Sagging>
          </group>
        )
      })}
    </group>
  )
})
