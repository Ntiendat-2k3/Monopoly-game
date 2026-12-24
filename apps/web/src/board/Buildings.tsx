import { memo, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Object3D, type InstancedMesh, type Mesh, type Vector3 } from 'three'
import { BOARD, HOTEL_LEVEL, MAX_HOUSES_PER_LOT } from '@benden/rules'
import { hides } from './fade'
import { Fallback } from './Fallback'
import { DISTRICT_COLOR } from './layout'
import { FADED, SOLID, useModel } from './parts'
import { moved } from './rest'
import { HOUSE_GAP, houseShift, placeBuildings, type Levels, type PlacedBuilding } from './placement'

// Vite trả đường dẫn có mã băm nội dung (CN-21); khoá là đường dẫn nguồn.
const URLS = import.meta.glob<string>('../assets/models/nha/*.glb', { query: '?url', import: 'default', eager: true })
/** Nhà con theo khu; khách sạn mỗi ô một mẫu. */
function urlOf(tile: number, level: number) {
  const lot = BOARD[tile]!
  const name = level < HOTEL_LEVEL && lot.kind === 'lot' ? `con-${lot.district}` : `${tile}-${HOTEL_LEVEL}`
  return URLS[`../assets/models/nha/${name}.glb`]!
}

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
        // Dãy nhà thêm hay bớt nhà thì vẫn là dãy đó: nhận số nhà mới, `Row` tự diễn.
        if (had.has(item.key)) return { ...(current.find((s) => s.item.key === item.key && s.mode !== 'out') ?? { mode: 'still', start: 0 }), item }
        return { item, mode: 'in', start: now + (changing.has(item.tile) ? SHRINK_MS : 0) }
      }),
      ...gone.map((item): Shown => ({ item, mode: 'out', start: now })),
    ])
  }, [placed, live, reduced])
  return shown
}

type HouseProps = Shown & {
  reduced: boolean
  /** Vị trí các quân, để nhà không che */
  tokens: readonly Vector3[]
  onPick: (e: ThreeEvent<MouseEvent>, tile: number) => void
}

/** Khách sạn của một ô. Che quân thì phần trên tầng trệt đổi sang vật liệu đục lưới điểm. */
const Hotel = memo(function Hotel({ item, mode, start: planned, tokens, onPick }: HouseProps) {
  const geometry = useModel(urlOf(item.tile, item.level))
  // Mẫu tải xong muộn thì hiệu ứng mọc tính từ lúc có mẫu.
  const [mounted] = useState(() => performance.now())
  const start = mode === 'in' ? Math.max(planned, mounted) : planned
  const volume = useMemo(() => ({ wide: 1.05, deep: 0.85, from: FADE_FROM, top: geometry.boundingBox!.max.y }), [geometry])
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [mode, start, invalidate])
  const mesh = useRef<Mesh>(null)
  useFrame(({ camera }) => {
    const now = performance.now()
    const [wide, high] = growth(mode, start, now)
    const m = mesh.current!
    // Mẫu cao 0 làm hỏng pháp tuyến: hết cao thì ẩn hẳn.
    m.visible = high > 0.01
    m.scale.set(item.scale * wide, item.scale * Math.max(high, 0.01), item.scale * wide)
    if (mode !== 'still' && now < start + GROW_MS) {
      moved()
      invalidate()
    }
    m.material = hides(camera, item, volume, tokens) ? FADED : SOLID
  })
  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={SOLID}
      position={[item.x, 0.04, item.z]}
      rotation={[0, item.yaw, 0]}
      castShadow
      receiveShadow
      dispose={null}
      onClick={(e) => onPick(e, item.tile)}
    />
  )
})

/** Một nhà trong dãy: cỡ (0 là chưa có) và chỗ dọc theo dải màu. */
type Slot = { size: number; x: number }
const target = (count: number, now: Slot[]): Slot[] =>
  now.map((slot, i) => (i < count ? { size: 1, x: houseShift(i, count) } : { size: 0, x: slot.x }))
const EMPTY: Slot[] = Array.from({ length: MAX_HOUSES_PER_LOT }, () => ({ size: 0, x: 0 }))
const at = new Object3D()

/** Dãy 1–4 nhà con trên dải màu của một ô (YC-63), vẽ trong một lệnh. Thêm nhà thì các nhà cũ dịch sang, nhà mới bật lên. */
const Row = memo(function Row({ item, mode, start: planned, reduced, tokens, onPick }: HouseProps) {
  const geometry = useModel(urlOf(item.tile, item.level))
  const invalidate = useThree((s) => s.invalidate)
  const mesh = useRef<InstancedMesh>(null)
  const count = mode === 'out' ? 0 : item.level
  const slots = useRef<Slot[] | null>(null)
  const run = useRef({ from: EMPTY, to: EMPTY, start: 0, done: true })
  useLayoutEffect(() => {
    // Vào lại ván hay bật giảm chuyển động: hiện ngay.
    const snap = reduced || (slots.current === null && mode !== 'in')
    const from = slots.current ?? EMPTY.map((_, i) => ({ size: 0, x: houseShift(i, count) }))
    const to = target(count, from)
    run.current = { from: snap ? to : from, to, start: snap ? -Infinity : Math.max(planned, performance.now()), done: false }
    slots.current = run.current.from
    invalidate()
  }, [count, mode, planned, reduced, geometry, invalidate])
  const volume = useMemo(
    () => ({ wide: ((item.level - 1) * HOUSE_GAP) / 2 / item.scale + 0.9, deep: 1, from: FADE_FROM, top: geometry.boundingBox!.max.y }),
    [geometry, item],
  )
  useFrame(({ camera }) => {
    const m = mesh.current!
    const r = run.current
    if (!r.done) {
      const past = performance.now() - r.start
      const grow = Math.min(1, Math.max(0, past / GROW_MS))
      const slide = 1 - (1 - grow) ** 3
      slots.current = r.from.map((a, i) => {
        const b = r.to[i]!
        const rate = b.size > a.size ? 1 + 2.4 * (grow - 1) ** 3 + 1.4 * (grow - 1) ** 2 : Math.min(1, Math.max(0, past / SHRINK_MS))
        return { size: a.size + (b.size - a.size) * rate, x: a.size === 0 ? b.x : a.x + (b.x - a.x) * slide }
      })
      slots.current.forEach((slot, i) => {
        at.position.set(slot.x, 0, 0)
        // Cỡ 0 làm hỏng pháp tuyến.
        at.scale.setScalar(item.scale * Math.max(slot.size, 0.001))
        at.updateMatrix()
        m.setMatrixAt(i, at.matrix)
      })
      m.instanceMatrix.needsUpdate = true
      m.visible = slots.current.some((slot) => slot.size > 0.01)
      // Three giữ hình bao cũ sau khi đổi ma trận: chạm sẽ trượt.
      m.computeBoundingSphere()
      if (grow < 1) {
        moved()
        invalidate()
      } else r.done = true
    }
    m.material = hides(camera, item, volume, tokens) ? FADED : SOLID
  })
  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, SOLID, MAX_HOUSES_PER_LOT]}
      position={[item.x, 0.04, item.z]}
      rotation={[0, item.yaw, 0]}
      frustumCulled={false}
      castShadow
      receiveShadow
      dispose={null}
      onClick={(e) => onPick(e, item.tile)}
    />
  )
})

/** Mẫu thường tới trong chớp mắt: chờ lâu hơn mức này mới hiện khối, để khối không nháy lên rồi mất. */
const BLOCK_AFTER_MS = 700

/** Khối thay thế khi mẫu tải lâu hoặc tải lỗi (BR-12). */
function Block({ item, onPick }: Pick<HouseProps, 'item' | 'onPick'>) {
  const [late, setLate] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), BLOCK_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])
  const hotel = item.level === HOTEL_LEVEL
  const height = hotel ? 0.7 : 0.2
  const wide = hotel ? 0.36 : 0.17 + (item.level - 1) * HOUSE_GAP
  if (!late) return null
  return (
    <mesh position={[item.x, height / 2, item.z]} rotation={[0, item.yaw, 0]} onClick={(e) => onPick(e, item.tile)}>
      <boxGeometry args={[wide, height, 0.2]} />
      <meshStandardMaterial color={DISTRICT_COLOR[item.district]} />
    </mesh>
  )
}

/** Nhà trên cả bàn (CN-16). Ô nào có nhà mới tải mẫu của ô đó; bàn không chờ mẫu. */
export function Buildings({
  levels,
  next,
  live,
  reduced,
  tokens,
  onPick,
}: {
  levels: Levels
  /** Ô đang được chào mua hay xây: tải trước mẫu để bấm là có hình */
  next: number | null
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
    // Một lần ghé xây được tới hai cấp: có thể lên thẳng khách sạn.
    if (next !== null && BOARD[next]?.kind === 'lot') for (const step of [1, 2]) useGLTF.preload(urlOf(next, Math.min(HOTEL_LEVEL, (levels[next] ?? 0) + step)))
    // Nhà đang có, của ai cũng vậy: người kia nâng cấp thì máy này cũng có sẵn hình.
    for (const b of placed) if (b.level < HOTEL_LEVEL) useGLTF.preload(urlOf(b.tile, b.level + 1))
  }, [next, levels, placed])
  return shown.map((s) => {
    const block = s.mode === 'out' ? null : <Block item={s.item} onPick={onPick} />
    const Building = s.item.level === HOTEL_LEVEL ? Hotel : Row
    return (
      <Fallback key={s.item.key} fallback={block}>
        <Suspense fallback={block}>
          <Building {...s} reduced={reduced} tokens={tokens} onPick={onPick} />
        </Suspense>
      </Fallback>
    )
  })
}
