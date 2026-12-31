import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type RefObject } from 'react'
import { Canvas, events as pointerEvents, useFrame, useThree } from '@react-three/fiber'
import { OrthographicCamera } from '@react-three/drei'
import { Vector3, WebGLRenderer, type Material } from 'three'
import type { GameSnapshot } from '@benden/protocol'
import type { Measuring } from '../MeterPanel'
import { Board } from './Board'
import type { BuildingsProps } from './Buildings'
import { Dice, type Playing } from './Dice'
import { LabelTracker } from './LabelTracker'
import { Watchdog } from './Watchdog'
import type { Extras, SkyNow } from './acts'
import { ANGRY_ROUND, type Isle } from '@benden/rules'
import { Festival } from './Festival'
import { Ghosts } from './Ghosts'
import { Happenings } from './Happenings'
import { EYE, type Quality } from './look'
import { shapeKey, split } from './layout'
import { Meter } from './Meter'
import { Owners } from './Owners'
import { PoliceChopper } from './PoliceChopper'
import { RiftTiles } from './RiftTiles'
import { SkyTiles } from './SkyTiles'
import { Spares } from './Spares'
import type { Levels } from './placement'
import { TileFaces, type Finish } from './TileFaces'
import { Puddles } from './Puddles'
import { Tokens } from './Tokens'
import { View } from './View'
import { sharpness } from './pace'
import { ShadowCache } from './rest'
import { compileAhead, level } from './warm'

export type SceneProps = {
  levels: Levels
  selected: number | null
  /** Các ô đang chờ người chơi chạm chọn */
  choices: readonly number[]
  live: boolean
  reduced: boolean
  onSelect: (tile: number) => void
  snapshot: GameSnapshot | null
  /** Ván đang cho người chơi thấy: chủ ô, hội chợ đi sau `snapshot` tới khi quân tới nơi (CN-19/AC-12) */
  shown: GameSnapshot | null
  me: string | null
  /** Trộm, vali, bão đang thấy trên bàn (CN-38); null là chưa vào ván */
  extras: Extras | null
  playing: RefObject<Playing | null>
  /** Đã bấm tung, chờ máy chủ */
  tossing: boolean
  labels: RefObject<HTMLDivElement | null>
  fitKey: number
  /** Ô đang phóng vào; null là toàn bàn (YC-55) */
  focus: number | null
  /** Bàn nhỏ: ô chỉ in số */
  compact: boolean
  onZoom: (zoom: number) => void
  measuring: Measuring | null
  /** Mức đồ họa người chơi chọn (YC-156) */
  graphics: Quality
  /** Máy vẽ không kịp ở mức đang chọn */
  onSlow: () => void
}

export type Events = {
  /** Đã vẽ khung đầu */
  onReady: () => void
  onLost: () => void
  onRestored: () => void
  /** Máy không tạo được WebGL */
  onFail: () => void
}

export type BackdropProps = {
  quality: Quality
  /** Cảnh nền có chuyển động không */
  alive: boolean
  /** Có dựng rồng không: giảm chuyển động hay vẽ bằng CPU thì thôi */
  beast: boolean
  playing: RefObject<Playing | null>
  /** Sắp tới lúc đảo chìm hay đã vỡ (CN-39): dựng sẵn cảnh cho kịp */
  late: boolean
  /** Hình của đảo đang thấy */
  isle: Isle
  /** Kiểu đảo cả bàn đã chọn, có trước lúc `isle` đổi (CN-41) */
  chosen: Isle
  /** Trứng, rồng con, cạnh rồng mẹ nhìn; nhà và vòng để biết rồng con đậu đâu, lớn cỡ nào */
  sky: SkyNow | null
  levels: Levels
  round: number
  /** Vòng của ngày Tết đang thấy, 0 là không ở map Tết (CN-42) */
  day: number
  /** Dựng được cảnh trên trời không; `still`: giảm chuyển động, không diễn */
  grand: boolean
  still: boolean
  /** Máy quay phối cảnh của đảo bay đang thay máy của bàn; `view` là việc máy phải làm */
  air: boolean
  onAir: (air: boolean) => void
  view: { fitKey: number; focus: number | null; onZoom: (zoom: number) => void }
  /** Số lần đã dựng lại sau khi mất ngữ cảnh: thứ chỉ nằm trên GPU phải làm lại */
  restores: number
  /** Ánh sáng đã xong, biên dịch ngầm được rồi */
  onLit: () => void
}

/** Phần nhìn của một bộ hình. Luật chơi, camera, quân, cốc xóc nằm ở `Frame`, mọi bộ dùng chung (CN-29). */
export type Look = {
  name: 'v1' | 'v2'
  /** Nén sáng kiểu phim (ACES) cho ánh sáng thật; bỏ thì màu ra đúng như đã chọn */
  film: boolean
  sea: string
  faces?: Finish
  slab?: Finish
  /** Nhà, khách sạn và xe cảnh sát; bỏ trống thì dùng của v1 */
  Homes?: ComponentType<BuildingsProps>
  Police?: ComponentType
  /** Trực thăng cảnh sát, thay xe khi đảo đã vỡ */
  Chopper?: ComponentType
  /** Tách được đảo làm bốn mảnh; không thì đảo giữ nguyên, tám ô mới là bè đậu ngoài mép (CN-39) */
  splits?: boolean
  /** Đá ngập nước, cho chân các ô khe */
  stone?: () => Material
  Backdrop: ComponentType<BackdropProps>
}

/** frameloop="demand": vẽ lại khi trạng thái ván đổi. */
function Invalidate({ deps }: { deps: unknown }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [deps, invalidate])
  return null
}

/** Máy không có GPU thì trình duyệt vẽ bằng CPU. Thử trên một khung nháp, trước khi dựng thứ gì nặng. */
function drawsOnCpu() {
  const context = document.createElement('canvas').getContext('webgl2')
  if (!context) return false
  const info = context.getExtension('WEBGL_debug_renderer_info')
  const name = String(context.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER))
  context.getExtension('WEBGL_lose_context')?.loseContext()
  return /swiftshader|llvmpipe|software|basic render/i.test(name)
}

const ON_CPU = drawsOnCpu()

/** Bàn chỉ nghe chạm và bấm. Mặc định R3F còn dò từng tam giác ở mỗi lần ngón tay hay chuột nhích. */
const tapsOnly: typeof pointerEvents = (store) => {
  const manager = pointerEvents(store)
  const { onPointerMove: _, ...handlers } = manager.handlers!
  return { ...manager, handlers: handlers as NonNullable<typeof manager.handlers> }
}

/** Biên dịch vật liệu ở luồng của GPU trước khi vẽ khung đầu: trang không đứng hình trong lúc chờ. */
function Warm({ ready, onWarm }: { ready: boolean; onWarm: () => void }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    if (!ready) return
    let alive = true
    void compileAhead(gl, scene, camera, scene).then(() => {
      if (alive) onWarm()
    })
    return () => {
      alive = false
    }
  }, [ready, gl, scene, camera, onWarm])
  // Có ưu tiên thì R3F thôi tự vẽ: khung đã xếp hàng từ trước không được vẽ bằng vật liệu chưa biên dịch.
  useFrame(() => {}, 1)
  return null
}

/** Báo khung đầu, mất và có lại ngữ cảnh WebGL (YC-42). Three tự nạp lại hình khi có lại, ở đây chỉ xin vẽ. */
function ContextWatch({ onReady, onLost, onRestored }: Omit<Events, 'onFail'>) {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const drawn = useRef(false)
  useFrame(() => {
    if (drawn.current) return
    drawn.current = true
    onReady()
  })
  useEffect(() => {
    const canvas = gl.domElement
    const restored = () => {
      onRestored()
      invalidate()
    }
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', restored)
    // Gỡ khung vẽ thì R3F cũng bỏ ngữ cảnh: khi đó đã thôi nghe, không tính là lần mất mới.
    return () => {
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', restored)
    }
  }, [gl, invalidate, onLost, onRestored])
  return null
}

/** Khung vẽ của bàn: mức hình, biên dịch ngầm, mất ngữ cảnh, camera và mọi thứ đổi theo ván. */
export function Frame({
  look,
  snapshot,
  shown,
  me,
  extras,
  playing,
  tossing,
  labels,
  fitKey,
  focus,
  compact,
  onZoom,
  measuring,
  graphics,
  onSlow,
  onReady,
  onLost,
  onRestored,
  onFail,
  ...board
}: SceneProps & Events & { look: Look }) {
  // Chỗ quân đang đứng do `Tokens` ghi mỗi khung vẽ, cả lúc đang đi.
  const seatCount = Object.keys(snapshot?.players ?? {}).length
  const tokens = useMemo(() => Array.from({ length: seatCount }, () => new Vector3()), [seatCount])
  const wanted: Quality = ON_CPU ? 0 : graphics
  const [quality, setQuality] = useState(wanted)
  const [warm, setWarm] = useState(false)
  const warmed = useCallback(() => setWarm(true), [])
  const [lit, setLit] = useState(false)
  const onLit = useCallback(() => setLit(true), [])
  // Có hay không có bóng, phản chiếu là đổi chương trình vẽ của mọi vật: dừng vẽ cho `Warm` biên dịch ngầm, nút vẫn bấm được.
  if (quality !== wanted) {
    setQuality(wanted)
    if (quality === 0 || wanted === 0) {
      setWarm(false)
      setLit(false)
    }
  }
  useEffect(() => {
    level.now = quality
  }, [quality])
  // Ảnh phản chiếu nằm trên GPU: mất ngữ cảnh thì phải dựng lại.
  const [restores, setRestores] = useState(0)
  const restored = useCallback(() => {
    setRestores((n) => n + 1)
    onRestored()
  }, [onRestored])
  const { Backdrop } = look
  const [air, setAir] = useState(false)
  const view = useMemo(() => ({ fitKey, focus, onZoom }), [fitKey, focus, onZoom])
  const isle = extras?.isle ?? shown?.isle ?? ''
  // Nhiều chỗ đọc vị trí ô ngoài React (khung vẽ, camera): ghi trước khi dựng con.
  Object.assign(split, { on: isle === 'broken', sky: isle === 'sky', tet: isle === 'tet', rafts: !look.splits, flood: isle === 'broken' ? (extras?.flood ?? -1) : -1 })
  const shape = shapeKey(isle)
  const late = isle !== '' || (snapshot?.phase === 'playing' && snapshot.round >= ANGRY_ROUND - 1)
  /** Đã chọn kiểu kia rồi thì khỏi dựng cảnh của kiểu này */
  const chosen = snapshot?.isle || isle
  // Đổi độ nét là xoá trắng khung vẽ. Đang dừng vẽ để biên dịch thì giữ khung cũ trên màn hình, biên dịch xong mới đổi.
  const [drawn, setDrawn] = useState<Quality>(quality)
  if (warm && drawn !== quality) setDrawn(quality)
  return (
    <Canvas
      data-look={look.name}
      events={tapsOnly}
      flat={!look.film}
      frameloop={warm ? 'demand' : 'never'}
      shadows="percentage"
      dpr={ON_CPU ? 0.6 : sharpness(drawn, window.innerWidth < window.innerHeight, window.devicePixelRatio)}
      onCreated={({ gl }) => {
        // Đọc nhật ký biên dịch buộc trang đứng chờ GPU: chỉ cần khi phát triển.
        gl.debug.checkShaderErrors = import.meta.env.DEV
        if (look.film) gl.toneMappingExposure = 0.92
      }}
      gl={(defaults) => {
        try {
          return new WebGLRenderer({ ...(defaults as ConstructorParameters<typeof WebGLRenderer>[0]), antialias: !ON_CPU, alpha: false })
        } catch (err) {
          onFail()
          throw err
        }
      }}
    >
      <color attach="background" args={[look.sea]} />
      <OrthographicCamera makeDefault position={[...EYE]} zoom={60} near={0.1} far={100} />
      <Backdrop quality={quality} alive={quality > 0 && !board.reduced} beast={!board.reduced && !ON_CPU} playing={playing} late={late} isle={isle} chosen={chosen} sky={extras?.sky ?? null} levels={board.levels} round={snapshot?.round ?? 0} day={extras?.day ?? 0} grand={!ON_CPU} still={board.reduced} air={air} onAir={setAir} view={view} restores={restores} onLit={onLit} />
      <Board {...board} isle={isle} tokens={tokens} slab={look.slab} Homes={look.Homes} />
      <TileFaces key={shape} shape={shape} numbers={compact} finish={look.faces} />
      {late && (chosen === '' || chosen === 'sky') && <SkyTiles on={isle === 'sky'} compact={compact} shiny={look.film && quality > 0} />}
      {late && (chosen === '' || chosen === 'broken') && <RiftTiles broken={isle === 'broken'} compact={compact} shiny={look.film && quality > 0} stone={look.stone} />}
      {shown && <Owners shape={shape} snapshot={shown} />}
      {shown && shown.festival >= 0 && <Festival key={shape} tile={shown.festival} />}
      {snapshot && <Tokens snapshot={snapshot} me={me} playing={playing} points={tokens} away={extras?.away} ghosts={extras?.ghosts} still={board.reduced} Police={look.Police} Chopper={late ? (look.Chopper ?? PoliceChopper) : undefined} />}
      {extras && extras.ghosts.length > 0 && <Ghosts extras={extras} still={board.reduced} />}
      {!look.splits && isle === 'broken' && extras && extras.flood >= 0 && <Puddles piece={extras.flood} />}
      {extras && <Happenings extras={extras} still={board.reduced} />}
      {snapshot && <Dice values={snapshot.lastRoll} playing={playing} tossing={tossing} />}
      <Spares />
      <Invalidate deps={snapshot} />
      <Invalidate deps={shown} />
      <Invalidate deps={extras} />
      <Invalidate deps={warm} />
      <LabelTracker key={`o-${isle}`} layer={labels} isle={isle} />
      {!air && <View fitKey={fitKey} focus={focus} isle={isle} reduced={board.reduced} onZoom={onZoom} />}
      <ContextWatch onReady={onReady} onLost={onLost} onRestored={restored} />
      <ShadowCache />
      <Watchdog key={String(warm)} onSlow={onSlow} />
      {!warm && <Warm ready={lit || quality === 0} onWarm={warmed} />}
      {measuring && <Meter key={measuring.id} measuring={measuring} />}
    </Canvas>
  )
}
