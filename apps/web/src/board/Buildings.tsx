import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Box3, InstancedBufferAttribute, Matrix4, Quaternion, Ray, Vector3, type InstancedMesh, type Material, type Mesh, type MeshStandardMaterial } from 'three'
import { BOARD, type DistrictId } from '@benden/rules'
import { DISTRICT_COLOR, labelAnchor } from './layout'
import { placeBuildings, type Levels, type PlacedBuilding } from './placement'

// Vite trả đường dẫn có mã băm nội dung (CN-21); khoá là đường dẫn nguồn.
const URLS = import.meta.glob<string>('../assets/models/buildings/*.glb', { query: '?url', import: 'default', eager: true })
// Tải trước để nhà đầu tiên hiện ngay đúng mẫu; bàn không chờ (BR-12).
for (const url of Object.values(URLS)) useGLTF.preload(url)

type Kind = PlacedBuilding['kind']
const urlOf = (district: DistrictId, kind: Kind) => URLS[`../assets/models/buildings/${district}-${kind}.glb`]!

const GROW_MS = 300
/** Ba lô mỗi khu: tối đa 12 nhà và 3 khách sạn. */
const CAPACITY = { node: 12, hotel: 3 } as const
/** Phần trên sảnh khách sạn, theo đơn vị của mẫu; chỉ phần này mờ đi khi che (AC-07). */
const FADE_FROM = 1.05
const HOTEL_TOP = 4.6

type Shown = { item: PlacedBuilding; mode: 'still' | 'in' | 'out'; start: number }

/** Tỷ lệ cao lúc `now`: nhà mới trồi lên, nhà bỏ đi thu lại. */
function growth(s: Shown, now: number) {
  if (s.mode === 'still') return 1
  const t = Math.min(1, Math.max(0, (now - s.start) / GROW_MS))
  const eased = 1 - (1 - t) ** 3
  return s.mode === 'in' ? eased : 1 - eased
}

/**
 * Công trình đang hiện, gồm cả căn đang thu lại. Chỉ có hiệu ứng khi ván đang chạy từ trước (`live`):
 * vào lại ván thì công trình có sẵn hiện ngay.
 */
function useShown(placed: PlacedBuilding[], live: boolean, reduced: boolean): Shown[] {
  const [shown, setShown] = useState<Shown[]>(() => placed.map((item) => ({ item, mode: 'still', start: 0 })))
  const last = useRef({ placed, live })
  useEffect(() => {
    const before = last.current
    last.current = { placed, live }
    if (before.placed === placed) return
    if (!live || !before.live || reduced) {
      setShown(placed.map((item) => ({ item, mode: 'still', start: 0 })))
      return
    }
    const now = performance.now()
    const keep = new Set(placed.map((b) => b.key))
    const had = new Set(before.placed.map((b) => b.key))
    const gone = before.placed.filter((b) => !keep.has(b.key))
    const changing = new Set(gone.map((b) => b.tile))
    setShown((current) => [
      ...placed.map((item): Shown => {
        if (had.has(item.key)) return current.find((s) => s.item.key === item.key && s.mode !== 'out') ?? { item, mode: 'still', start: 0 }
        // Đổi nhà sang khách sạn (hay ngược lại): chờ cái cũ thu xong.
        return { item, mode: 'in', start: now + (changing.has(item.tile) ? GROW_MS : 0) }
      }),
      ...gone.map((item): Shown => ({ item, mode: 'out', start: now })),
    ])
  }, [placed, live, reduced])
  return shown
}

/** Vật liệu có thêm phần đục lưới điểm: `aFade` = 1 thì trên sảnh chỉ còn một nửa điểm ảnh, xen kẽ như bàn cờ. */
function fadingMaterial(source: Material): Material {
  const material = source.clone()
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFade;\nvarying float vFade;\nvarying float vLevel;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;\nvLevel = position.y;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFade;\nvarying float vLevel;')
      .replace(
        'void main() {',
        `void main() {\nif (vFade > 0.5 && vLevel > ${FADE_FROM.toFixed(2)} && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) > 0.5) discard;`,
      )
  }
  material.customProgramCacheKey = () => 'benden-fade'
  return material
}

const matrix = new Matrix4()
const position = new Vector3()
const rotation = new Quaternion()
const size = new Vector3()
const UP = new Vector3(0, 1, 0)
const ray = new Ray()
const box = new Box3()
const right = new Vector3()

/** Tầng trên của khách sạn có nằm giữa camera và một trong các điểm không. */
function hides(b: PlacedBuilding, points: readonly Vector3[]) {
  const wide = 1.1 * b.scale
  const deep = 0.85 * b.scale
  const turned = Math.abs(Math.sin(b.yaw)) > 0.5
  const hx = turned ? deep : wide
  const hz = turned ? wide : deep
  box.min.set(b.x - hx, FADE_FROM * b.scale, b.z - hz)
  box.max.set(b.x + hx, HOTEL_TOP * b.scale, b.z + hz)
  return points.some((p) => {
    ray.origin.copy(p)
    return ray.intersectsBox(box)
  })
}

type SetProps = {
  district: DistrictId
  kind: Kind
  shown: Shown[]
  /** Vị trí các quân, để khách sạn không che */
  tokens: readonly Vector3[]
  onPick: (e: ThreeEvent<MouseEvent>, tile: number) => void
}

/** Mọi công trình cùng mẫu: mỗi vật liệu một `InstancedMesh`. */
function BuildingSet({ district, kind, shown, tokens, onPick }: SetProps) {
  const { scene } = useGLTF(urlOf(district, kind))
  const meshes = useRef<(InstancedMesh | null)[]>([])
  const invalidate = useThree((s) => s.invalidate)
  const capacity = CAPACITY[kind]
  const parts = useMemo(() => {
    const fade = new InstancedBufferAttribute(new Float32Array(capacity), 1)
    const list: { geometry: Mesh['geometry']; material: Material }[] = []
    scene.traverse((o) => {
      const mesh = o as Mesh
      if (!mesh.isMesh) return
      const geometry = mesh.geometry.clone()
      geometry.setAttribute('aFade', fade)
      list.push({ geometry, material: fadingMaterial(mesh.material as MeshStandardMaterial) })
    })
    return { fade, list }
  }, [scene, capacity])
  useEffect(
    () => () =>
      parts.list.forEach((p) => {
        p.geometry.dispose()
        p.material.dispose()
      }),
    [parts],
  )
  useEffect(() => invalidate(), [shown, tokens, parts, invalidate])

  const instances = shown.slice(0, capacity)
  useFrame(({ camera }) => {
    const now = performance.now()
    let moving = false
    let points: Vector3[] = []
    if (kind === 'hotel') {
      // Camera trực giao: mọi tia nhìn song song, đi ngược hướng nhìn.
      camera.getWorldDirection(ray.direction).negate()
      right.setFromMatrixColumn(camera.matrixWorld, 0)
      const labels = BOARD.flatMap((t) => {
        const a = labelAnchor(t.id)
        return [-0.25, 0, 0.25].map((k) => new Vector3(a.x, 0.02, a.z).addScaledVector(right, k))
      })
      points = [...tokens, ...labels]
    }
    instances.forEach((s, i) => {
      const g = growth(s, now)
      // Mẫu cao 0 làm hỏng pháp tuyến: giữ tối thiểu, và thu về một điểm khi đã biến mất.
      const flat = g < 0.01 ? 0 : 1
      if (s.mode !== 'still' && now < s.start + GROW_MS) moving = true
      const { x, z, yaw, scale } = s.item
      matrix.compose(position.set(x, 0.01, z), rotation.setFromAxisAngle(UP, yaw), size.set(scale * flat, scale * Math.max(g, 0.01) * flat, scale * flat))
      meshes.current.forEach((m) => m?.setMatrixAt(i, matrix))
      parts.fade.setX(i, kind === 'hotel' && hides(s.item, points) ? 1 : 0)
    })
    parts.fade.needsUpdate = true
    meshes.current.forEach((m) => {
      if (!m) return
      m.count = instances.length
      m.instanceMatrix.needsUpdate = true
      // Hình bao cũ làm chạm trượt; để three tính lại lúc cần.
      m.boundingSphere = null
      m.boundingBox = null
    })
    if (moving) invalidate()
  })

  return parts.list.map((p, i) => (
    <instancedMesh
      key={i}
      ref={(m) => {
        meshes.current[i] = m
      }}
      args={[p.geometry, p.material, capacity]}
      frustumCulled={false}
      onClick={(e) => {
        const hit = e.instanceId === undefined ? undefined : instances[e.instanceId]
        if (hit) onPick(e, hit.item.tile)
      }}
    />
  ))
}

/** Khối thay thế khi mẫu chưa tải xong hoặc tải lỗi (BR-12). */
function Blocks({ kind, shown, onPick }: Pick<SetProps, 'kind' | 'shown' | 'onPick'>) {
  const height = kind === 'node' ? 1.6 : 3.4
  return shown
    .filter((s) => s.mode !== 'out')
    .map(({ item }) => (
      <mesh
        key={item.key}
        position={[item.x, (height * item.scale) / 2, item.z]}
        rotation={[0, item.yaw, 0]}
        onClick={(e) => onPick(e, item.tile)}
      >
        <boxGeometry args={[1.8 * item.scale, height * item.scale, 1.4 * item.scale]} />
        <meshStandardMaterial color={DISTRICT_COLOR[item.district]} />
      </mesh>
    ))
}

class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.warn('Không tải được mô hình công trình, dùng khối thay thế', error)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

const SETS = [...new Set(BOARD.flatMap((t) => (t.kind === 'lot' ? [t.district] : [])))].flatMap((district) =>
  (['node', 'hotel'] as const).map((kind) => ({ district, kind })),
)

/** Nhà và khách sạn của cả bàn (CN-16). Mẫu nào có trên bàn mới tải; bàn không chờ mẫu. */
export function Buildings({
  levels,
  live,
  reduced,
  tokens,
  onPick,
}: {
  levels: Levels
  live: boolean
  reduced: boolean
  tokens: readonly Vector3[]
  onPick: SetProps['onPick']
}) {
  // `levels` là đối tượng mới ở mỗi lần nhận state: chỉ xếp lại khi cấp thật sự đổi.
  const key = JSON.stringify(levels)
  const placed = useMemo(() => placeBuildings(JSON.parse(key) as Levels), [key])
  const shown = useShown(placed, live, reduced)
  return SETS.map(({ district, kind }) => {
    const mine = shown.filter((s) => s.item.district === district && s.item.kind === kind)
    if (mine.length === 0) return null
    const blocks = <Blocks kind={kind} shown={mine} onPick={onPick} />
    return (
      <Fallback key={`${district}-${kind}`} fallback={blocks}>
        <Suspense fallback={blocks}>
          <BuildingSet district={district} kind={kind} shown={mine} tokens={tokens} onPick={onPick} />
        </Suspense>
      </Fallback>
    )
  })
}
