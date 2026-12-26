import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type RefObject } from 'react'
import { Canvas, events as pointerEvents, useFrame, useThree } from '@react-three/fiber'
import { OrthographicCamera } from '@react-three/drei'
import { Vector3, WebGLRenderer } from 'three'
import type { GameSnapshot } from '@benden/protocol'
import type { Measuring } from '../MeterPanel'
import { Board } from './Board'
import type { BuildingsProps } from './Buildings'
import { Dice, type Playing } from './Dice'
import { LabelTracker } from './LabelTracker'
import { Watchdog } from './Watchdog'
import type { Extras } from './acts'
import { Festival } from './Festival'
import { Happenings } from './Happenings'
import { EYE, type Quality } from './look'
import { Meter } from './Meter'
import { Owners } from './Owners'
import { Spares } from './Spares'
import type { Levels } from './placement'
import { TileFaces, type Finish } from './TileFaces'
import { Tokens } from './Tokens'
import { View } from './View'
import { firstLevel, lowerQuality, rememberLower, sharpness, type Lowered } from './pace'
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

/** Tên mới từ DY-19: bàn sáng vẽ nhẹ hơn cảnh đêm có quầng sáng, mức đã nhớ trước đó không còn đúng. */
const QUALITY_KEY = { v1: 'chaytui.hinh', v2: 'chaytui.hinh.v2' }
const savedQuality = (look: Look['name']) => JSON.parse(localStorage.getItem(QUALITY_KEY[look]) ?? 'null') as Lowered | null

/** Mức hình bắt đầu: mức đã phải hạ lần trước trên máy này, nhớ riêng từng bộ hình. */
function firstQuality(look: Look['name']): Quality {
  if (ON_CPU) return 0
  try {
    return firstLevel(savedQuality(look), Date.now())
  } catch {
    // Trình duyệt chặn lưu: coi như chưa nhớ gì.
    return 2
  }
}

function rememberQuality(look: Look['name'], level: Quality) {
  try {
    localStorage.setItem(QUALITY_KEY[look], JSON.stringify(rememberLower(savedQuality(look), level, Date.now())))
  } catch {
    // Không lưu được thì chỉ giữ trong lần mở trang này.
  }
}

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
  onReady,
  onLost,
  onRestored,
  onFail,
  ...board
}: SceneProps & Events & { look: Look }) {
  // Chỗ quân đang đứng do `Tokens` ghi mỗi khung vẽ, cả lúc đang đi.
  const seatCount = Object.keys(snapshot?.players ?? {}).length
  const tokens = useMemo(() => Array.from({ length: seatCount }, () => new Vector3()), [seatCount])
  const [quality, setQuality] = useState<Quality>(() => (level.now = firstQuality(look.name)))
  const [warm, setWarm] = useState(false)
  const warmed = useCallback(() => setWarm(true), [])
  const [lit, setLit] = useState(false)
  const onLit = useCallback(() => setLit(true), [])
  // Đổi chương trình vẽ của mọi vật thì dừng vẽ một nhịp cho `Warm` biên dịch ngầm, nút vẫn bấm được.
  const lower = useCallback(() => {
    const next = lowerQuality(level.now)
    if (next === level.now) return
    level.now = next
    rememberQuality(look.name, level.now)
    setQuality(level.now)
    // Chỉ mức thấp nhất mới đổi ánh sáng, tức đổi chương trình vẽ.
    if (level.now === 0) setWarm(false)
  }, [look])
  // Ảnh phản chiếu nằm trên GPU: mất ngữ cảnh thì phải dựng lại.
  const [restores, setRestores] = useState(0)
  const restored = useCallback(() => {
    setRestores((n) => n + 1)
    onRestored()
  }, [onRestored])
  const { Backdrop } = look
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
      <Backdrop quality={quality} alive={quality > 0 && !board.reduced} beast={!board.reduced && !ON_CPU} playing={playing} restores={restores} onLit={onLit} />
      <Board {...board} tokens={tokens} slab={look.slab} Homes={look.Homes} />
      <TileFaces numbers={compact} finish={look.faces} />
      {shown && <Owners snapshot={shown} />}
      {shown && shown.festival >= 0 && <Festival tile={shown.festival} />}
      {snapshot && <Tokens snapshot={snapshot} me={me} playing={playing} points={tokens} Police={look.Police} />}
      {extras && <Happenings extras={extras} still={board.reduced} />}
      {snapshot && <Dice values={snapshot.lastRoll} playing={playing} tossing={tossing} />}
      <Spares />
      <Invalidate deps={snapshot} />
      <Invalidate deps={shown} />
      <Invalidate deps={warm} />
      <LabelTracker layer={labels} />
      <View fitKey={fitKey} focus={focus} reduced={board.reduced} onZoom={onZoom} />
      <ContextWatch onReady={onReady} onLost={onLost} onRestored={restored} />
      <ShadowCache />
      <Watchdog key={String(warm)} onSlow={lower} />
      {!warm && <Warm ready={lit || quality === 0} onWarm={warmed} />}
      {measuring && <Meter key={measuring.id} measuring={measuring} />}
    </Canvas>
  )
}
