import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import type { Group, Material, Mesh, Vector3 } from 'three'
import { HOTEL_LEVEL } from '@benden/rules'
import { brighten } from './look'
import { fadingMaterial, hides } from './fade'
import { Fallback } from './Fallback'
import { DISTRICT_COLOR } from './layout'
import { useCompiled } from './warm'
import { placeBuildings, type Levels, type PlacedBuilding } from './placement'

// Vite trả đường dẫn có mã băm nội dung (CN-21); khoá là đường dẫn nguồn.
const URLS = import.meta.glob<string>('../assets/models/nha/*.glb', { query: '?url', import: 'default', eager: true })
const urlOf = (tile: number, level: number) => URLS[`../assets/models/nha/${tile}-${level}.glb`]!

/** Nhà cũ thu lại, rồi nhà mới bật lên. */
const SHRINK_MS = 160
const GROW_MS = 420
/** Phần trên tầng trệt, theo đơn vị của mẫu; chỉ phần này mờ đi khi che quân (AC-07). */
const FADE_FROM = 1.05

type Mode = 'still' | 'in' | 'out'
type Shown = { item: PlacedBuilding; mode: Mode; start: number }

/** Cỡ lúc `now`: [ngang, cao]. Nhà mới bật quá một chút rồi lún về đúng cỡ. */
function growth(mode: Mode, start: number, now: number): [number, number] {
  if (mode === 'still') return [1, 1]
  const t = Math.min(1, Math.max(0, (now - start) / (mode === 'in' ? GROW_MS : SHRINK_MS)))
  if (mode === 'out') return [1 - t * 0.3, 1 - t]
  const back = 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2
  return [0.7 + 0.3 * Math.min(1, t * 2), back]
}

/**
 * Nhà đang hiện, gồm cả nhà đang thu lại. Chỉ có hiệu ứng khi ván đang chạy từ trước (`live`):
 * vào lại ván thì nhà có sẵn hiện ngay.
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
        return { item, mode: 'in', start: now + (changing.has(item.tile) ? SHRINK_MS : 0) }
      }),
      ...gone.map((item): Shown => ({ item, mode: 'out', start: now })),
    ])
  }, [placed, live, reduced])
  return shown
}

type HouseProps = Shown & {
  /** Vị trí các quân, để nhà không che */
  tokens: readonly Vector3[]
  onPick: (e: ThreeEvent<MouseEvent>, tile: number) => void
}

/** Nhà của một ô ở một cấp (YC-57). Che quân thì phần trên tầng trệt đổi sang vật liệu đục lưới điểm. */
function House({ item, mode, start: planned, tokens, onPick }: HouseProps) {
  const { scene } = useGLTF(urlOf(item.tile, item.level))
  // Mẫu tải xong muộn thì hiệu ứng mọc tính từ lúc có mẫu.
  const [mounted] = useState(() => performance.now())
  const start = mode === 'in' ? Math.max(planned, mounted) : planned
  const parts = useMemo(() => {
    const list: { geometry: Mesh['geometry']; solid: Material; faded: Material }[] = []
    let top = 0
    brighten(scene)
    scene.traverse((o) => {
      const mesh = o as Mesh
      if (!mesh.isMesh) return
      mesh.geometry.computeBoundingBox()
      top = Math.max(top, mesh.geometry.boundingBox!.max.y)
      const solid = mesh.material as Material
      list.push({ geometry: mesh.geometry, solid, faded: fadingMaterial(solid, FADE_FROM, false) })
    })
    return { list, volume: { wide: 1.05, deep: 0.85, from: FADE_FROM, top } }
  }, [scene])
  useEffect(() => () => parts.list.forEach((p) => p.faded.dispose()), [parts])
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [mode, start, parts, invalidate])

  const group = useRef<Group>(null)
  const body = useRef<Group>(null)
  const meshes = useRef<(Mesh | null)[]>([])
  useCompiled(group)
  useFrame(({ camera }) => {
    const now = performance.now()
    const [wide, high] = growth(mode, start, now)
    // Mẫu cao 0 làm hỏng pháp tuyến: hết cao thì ẩn hẳn.
    body.current!.visible = high > 0.01
    body.current!.scale.set(item.scale * wide, item.scale * Math.max(high, 0.01), item.scale * wide)
    if (mode !== 'still' && now < start + GROW_MS) invalidate()
    const hiding = hides(camera, item, parts.volume, tokens)
    meshes.current.forEach((m, i) => {
      const p = parts.list[i]
      if (m && p) m.material = hiding ? p.faded : p.solid
    })
  })
  return (
    <group ref={group} position={[item.x, 0.01, item.z]} rotation={[0, item.yaw, 0]}>
      <group ref={body} onClick={(e) => onPick(e, item.tile)}>
        {parts.list.map((p, i) => (
          <mesh
            key={i}
            ref={(m) => {
              meshes.current[i] = m
            }}
            geometry={p.geometry}
            material={p.solid}
            castShadow
            receiveShadow
            dispose={null}
          >
            {/* Bản ẩn dùng vật liệu mờ: biên dịch cùng lúc, tới khi che quân thì đổi không khựng. */}
            <mesh visible={false} geometry={p.geometry} material={p.faded} receiveShadow dispose={null} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Mẫu thường tới trong chớp mắt: chờ lâu hơn mức này mới hiện khối, để khối không nháy lên rồi mất. */
const BLOCK_AFTER_MS = 700

/** Khối thay thế khi mẫu tải lâu hoặc tải lỗi (BR-12). */
function Block({ item, onPick }: Pick<HouseProps, 'item' | 'onPick'>) {
  const [late, setLate] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), BLOCK_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])
  const height = (0.8 + item.level * 0.6) * item.scale
  if (!late) return null
  return (
    <mesh position={[item.x, height / 2, item.z]} rotation={[0, item.yaw, 0]} onClick={(e) => onPick(e, item.tile)}>
      <boxGeometry args={[1.8 * item.scale, height, 1.4 * item.scale]} />
      <meshStandardMaterial color={DISTRICT_COLOR[item.district]} />
    </mesh>
  )
}

/** Nhà trên cả bàn (CN-16). Ô nào có nhà mới tải mẫu của ô đó; bàn không chờ mẫu. */
export function Buildings({
  levels,
  buildable,
  live,
  reduced,
  tokens,
  onPick,
}: {
  levels: Levels
  /** Các ô xây được ngay: tải trước mẫu cấp kế tiếp để bấm Xây là có hình */
  buildable: readonly number[]
  live: boolean
  reduced: boolean
  tokens: readonly Vector3[]
  onPick: HouseProps['onPick']
}) {
  // `levels` là đối tượng mới ở mỗi lần nhận state: chỉ xếp lại khi cấp thật sự đổi.
  const key = JSON.stringify(levels)
  const placed = useMemo(() => placeBuildings(JSON.parse(key) as Levels), [key])
  const shown = useShown(placed, live, reduced)
  useEffect(() => {
    for (const tile of buildable) useGLTF.preload(urlOf(tile, Math.min(HOTEL_LEVEL, (levels[tile] ?? 0) + 1)))
    // Nhà đang có, của ai cũng vậy: người kia nâng cấp thì máy này cũng có sẵn hình.
    for (const b of placed) if (b.level < HOTEL_LEVEL) useGLTF.preload(urlOf(b.tile, b.level + 1))
  }, [buildable, levels, placed])
  return shown.map((s) => {
    const block = s.mode === 'out' ? null : <Block item={s.item} onPick={onPick} />
    return (
      <Fallback key={s.item.key} fallback={block}>
        <Suspense fallback={block}>
          <House {...s} tokens={tokens} onPick={onPick} />
        </Suspense>
      </Fallback>
    )
  })
}
