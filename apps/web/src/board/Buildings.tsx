import { memo, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { InstancedBufferAttribute, MeshStandardMaterial, Object3D, type InstancedMesh, type Mesh, type Vector3 } from 'three'
import { BOARD, HOTEL_LEVEL, MAX_HOUSES_PER_LOT, type DistrictId } from '@benden/rules'
import { hides } from './fade'
import { GROW_MS, growth, stepRow, syncRows, useShown, type RowState, type Shown } from './growing'
import { Fallback } from './Fallback'
import { DISTRICT_COLOR } from './layout'
import { FADED, FADED_ROW, ROW_SHADOW, SOLID, SOLID_ROW, useModel } from './parts'
import { moved } from './rest'
import { HOUSE_GAP, placeBuildings, type Levels } from './placement'

// Vite trả đường dẫn có mã băm nội dung (CN-21); khoá là đường dẫn nguồn.
const URLS = import.meta.glob<string>('../assets/models/nha/*.glb', { query: '?url', import: 'default', eager: true })
/** Nhà con theo khu; khách sạn mỗi ô một mẫu. */
function urlOf(tile: number, level: number) {
  const lot = BOARD[tile]!
  const name = level < HOTEL_LEVEL && lot.kind === 'lot' ? `con-${lot.district}` : `${tile}-${HOTEL_LEVEL}`
  return URLS[`../assets/models/nha/${name}.glb`]!
}

/** Phần trên tầng trệt, theo đơn vị của mẫu; chỉ phần này mờ đi khi che quân (AC-07). */
const FADE_FROM = 1.05

type HouseProps = Shown & {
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

const at = new Object3D()

/** Các ô đất của một khu: chỗ của mỗi ô trong lệnh vẽ gộp. */
const lotsOf = (district: DistrictId) => BOARD.filter((t) => t.kind === 'lot' && t.district === district).map((t) => t.id)
/** Mọi nhà con của một khu, mỗi ô một dãy 1–4 nhà trên dải màu (YC-63), vẽ trong một lệnh. Thêm nhà thì nhà cũ dịch sang, nhà mới bật lên. */
const Rows = memo(function Rows({ district, rows, reduced, tokens, onPick }: Pick<HouseProps, 'tokens' | 'onPick'> & { reduced: boolean; district: DistrictId; rows: Shown[] }) {
  const lots = useMemo(() => lotsOf(district), [district])
  const geometry = useModel(urlOf(lots[0]!, 1))
  const invalidate = useThree((s) => s.invalidate)
  const mesh = useRef<InstancedMesh>(null)
  const states = useRef(new Map<number, RowState>())
  const fades = useMemo(() => new InstancedBufferAttribute(new Float32Array(lots.length * MAX_HOUSES_PER_LOT), 1), [lots])
  useLayoutEffect(() => {
    geometry.setAttribute('aFade', fades)
  }, [geometry, fades])
  useLayoutEffect(() => {
    syncRows(states.current, rows, reduced)
    invalidate()
  }, [rows, reduced, geometry, invalidate])
  useFrame(({ camera }) => {
    const m = mesh.current!
    let changed = false
    let faded = false
    let shown = false
    for (const [tile, r] of states.current) {
      const { item } = r.seen
      const base = lots.indexOf(tile) * MAX_HOUSES_PER_LOT
      if (!r.done) {
        const moving = stepRow(r)
        r.slots.forEach((slot, i) => {
          at.position.set(item.x + slot.x * Math.cos(item.yaw), 0.04, item.z - slot.x * Math.sin(item.yaw))
          at.rotation.set(0, item.yaw, 0)
          // Cỡ 0 làm hỏng pháp tuyến.
          at.scale.setScalar(item.scale * Math.max(slot.size, 0.001))
          at.updateMatrix()
          m.setMatrixAt(base + i, at.matrix)
        })
        changed = true
        if (moving) {
          moved()
          invalidate()
        }
      }
      shown ||= r.slots.some((slot) => slot.size > 0.01)
      const wide = ((item.level - 1) * HOUSE_GAP) / 2 / item.scale + 0.9
      const hidden = r.count > 0 && hides(camera, item, { wide, deep: 1, from: FADE_FROM, top: geometry.boundingBox!.max.y }, tokens)
      faded ||= hidden
      if (fades.getX(base) !== Number(hidden)) {
        for (let i = 0; i < MAX_HOUSES_PER_LOT; i++) fades.setX(base + i, Number(hidden))
        fades.needsUpdate = true
      }
    }
    if (changed) {
      m.instanceMatrix.needsUpdate = true
      // Three giữ hình bao cũ sau khi đổi ma trận: chạm sẽ trượt.
      m.computeBoundingSphere()
    }
    m.visible = shown
    m.material = faded ? FADED_ROW : SOLID_ROW
  })
  return (
    <instancedMesh
      ref={(m) => {
        mesh.current = m
        // Chỗ chưa có nhà thì thu về một điểm; mặc định của three là cỡ đầy đủ giữa bàn.
        if (m && !m.userData.cleared) {
          m.userData.cleared = true
          m.instanceMatrix.array.fill(0)
        }
      }}
      args={[geometry, SOLID_ROW, lots.length * MAX_HOUSES_PER_LOT]}
      customDepthMaterial={ROW_SHADOW}
      frustumCulled={false}
      castShadow
      receiveShadow
      dispose={null}
      onClick={(e) => {
        const tile = e.instanceId === undefined ? undefined : lots[Math.floor(e.instanceId / MAX_HOUSES_PER_LOT)]
        if (tile !== undefined) onPick(e, tile)
      }}
    />
  )
})

/** Mẫu thường tới trong chớp mắt: chờ lâu hơn mức này mới hiện khối, để khối không nháy lên rồi mất. */
const BLOCK_AFTER_MS = 700

/** Dùng chung và không huỷ: huỷ một vật liệu đang biên dịch ngầm thì three chờ nó mãi, bàn hiện chậm. */
const PLAIN = new Map<string, MeshStandardMaterial>()
function plain(color: string) {
  let material = PLAIN.get(color)
  if (!material) PLAIN.set(color, (material = new MeshStandardMaterial({ color })))
  return material
}

/** Khối thay thế khi mẫu tải lâu hoặc tải lỗi (BR-12). */
export function Block({ item, onPick }: Pick<HouseProps, 'item' | 'onPick'>) {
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
    <mesh material={plain(DISTRICT_COLOR[item.district])} position={[item.x, height / 2, item.z]} rotation={[0, item.yaw, 0]} onClick={(e) => onPick(e, item.tile)}>
      <boxGeometry args={[wide, height, 0.2]} />
    </mesh>
  )
}

export type BuildingsProps = {
  levels: Levels
  /** Ô đang được chào mua hay xây: tải trước mẫu để bấm là có hình */
  next: number | null
  live: boolean
  reduced: boolean
  tokens: readonly Vector3[]
  onPick: HouseProps['onPick']
}

/** Nhà trên cả bàn (CN-16). Ô nào có nhà mới tải mẫu của ô đó; bàn không chờ mẫu. */
export function Buildings({ levels, next, live, reduced, tokens, onPick }: BuildingsProps) {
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
  const block = (s: Shown) => (s.mode === 'out' ? null : <Block key={s.item.key} item={s.item} onPick={onPick} />)
  // Mỗi khu một danh sách, giữ nguyên khi `shown` không đổi để khu đó khỏi dựng lại.
  const rows = useMemo(() => {
    const by = new Map<DistrictId, Shown[]>()
    for (const s of shown) if (s.item.level < HOTEL_LEVEL) by.set(s.item.district, [...(by.get(s.item.district) ?? []), s])
    return [...by]
  }, [shown])
  return (
    <>
      {rows.map(([district, list]) => (
        <Fallback key={district} fallback={list.map(block)}>
          <Suspense fallback={list.map(block)}>
            <Rows district={district} rows={list} reduced={reduced} tokens={tokens} onPick={onPick} />
          </Suspense>
        </Fallback>
      ))}
      {shown.filter((s) => s.item.level === HOTEL_LEVEL).map((s) => (
        <Fallback key={s.item.key} fallback={block(s)}>
          <Suspense fallback={block(s)}>
            <Hotel {...s} tokens={tokens} onPick={onPick} />
          </Suspense>
        </Fallback>
      ))}
    </>
  )
}
