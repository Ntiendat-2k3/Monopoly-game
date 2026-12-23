import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, events as pointerEvents, useFrame, useThree } from '@react-three/fiber'
import { OrthographicCamera } from '@react-three/drei'
import { Vector3, WebGLRenderer } from 'three'
import type { GameSnapshot } from '@benden/protocol'
import type { Measuring } from '../MeterPanel'
import { Board } from './Board'
import { Dice, type Playing } from './Dice'
import { LabelTracker } from './LabelTracker'
import { Bloom, Watchdog } from './Effects'
import { EYE, LOWER, NIGHT, type Quality } from './look'
import { Meter } from './Meter'
import { Owners } from './Owners'
import { Spares } from './Spares'
import type { Levels } from './placement'
import { Stage } from './Stage'
import { TileText } from './TileText'
import { Tokens } from './Tokens'
import { View } from './View'
import type { Pace } from './pace'
import { ShadowCache } from './rest'
import { compileAhead, level } from './warm'

export type SceneProps = {
  levels: Levels
  selected: number | null
  buildable: readonly number[]
  live: boolean
  reduced: boolean
  onSelect: (tile: number) => void
  snapshot: GameSnapshot | null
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

type Events = {
  /** Đã vẽ khung đầu */
  onReady: () => void
  onLost: () => void
  onRestored: () => void
  /** Máy không tạo được WebGL */
  onFail: () => void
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

const QUALITY_KEY = 'benden.quality'
/** Nhớ mức đã hạ chừng này rồi thử lại mức cao: có khi lần trước máy chỉ đang bận. */
const REMEMBER_MS = 7 * 24 * 3600_000

/** Mức hình bắt đầu: mức đã phải hạ lần trước trên máy này; máy ít bộ nhớ thì bỏ sẵn quầng sáng toàn màn. */
function firstQuality(): Quality {
  if (ON_CPU) return 0
  try {
    const saved = JSON.parse(localStorage.getItem(QUALITY_KEY) ?? 'null') as { level: number; at: number } | null
    if (saved && (saved.level === 0 || saved.level === 1 || saved.level === 1.5) && Date.now() - saved.at < REMEMBER_MS) return saved.level
  } catch {
    // Trình duyệt chặn lưu: coi như chưa nhớ gì.
  }
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  return memory !== undefined && memory <= 4 ? 1 : 2
}

function rememberQuality(level: Quality) {
  try {
    localStorage.setItem(QUALITY_KEY, JSON.stringify({ level, at: Date.now() }))
  } catch {
    // Không lưu được thì chỉ giữ trong lần mở trang này.
  }
}

level.now = firstQuality()
/** Bắt đầu có quầng sáng thì cả phiên vẽ qua ảnh trung gian: bỏ quầng về sau không phải biên dịch lại mọi vật. */
level.composed = level.now > 1

/** Số điểm ảnh vẽ trên mỗi điểm màn hình ở một mức hình. */
function maxDpr(quality: Quality) {
  const sharp = window.innerWidth < window.innerHeight ? 2 : 1.5
  return { 2: sharp, 1.5: sharp * 0.75, 1: 1.25, 0: 1 }[quality]
}

/** Mức kế tiếp khi máy vẽ không kịp. */
function lowerQuality(now: Quality, pace: Exclude<Pace, 'ok'>): Quality {
  // Kẹt ở 30 khung mỗi giây thì bỏ quầng sáng; bóng đổ chỉ bỏ khi còn chậm hơn thế.
  if (pace === 'heavy' && now <= 1) return now
  // Chậm hẳn thì bỏ quầng sáng luôn, khỏi thử mức đệm.
  if (now === 2 && pace === 'crawl') return 1
  return LOWER[now]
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

/** Toàn bộ phần 3D, nằm trong gói tải riêng (YC-41); `BoardFrame` nạp và dựng lại. */
export default function Scene({
  snapshot,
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
}: SceneProps & Events) {
  // Chỗ quân đang đứng do `Tokens` ghi mỗi khung vẽ, cả lúc đang đi.
  const seatCount = Object.keys(snapshot?.players ?? {}).length
  const tokens = useMemo(() => Array.from({ length: seatCount }, () => new Vector3()), [seatCount])
  const [quality, setQuality] = useState<Quality>(level.now)
  const [warm, setWarm] = useState(false)
  const warmed = useCallback(() => setWarm(true), [])
  const [lit, setLit] = useState(false)
  const onLit = useCallback(() => setLit(true), [])
  // Đổi chương trình vẽ của mọi vật thì dừng vẽ một nhịp cho `Warm` biên dịch ngầm, nút vẫn bấm được.
  const lower = useCallback((pace: Exclude<Pace, 'ok'>) => {
    const next = lowerQuality(level.now, pace)
    if (next === level.now) return
    level.now = next
    rememberQuality(level.now)
    setQuality(level.now)
    // Chỉ mức thấp nhất mới đổi ánh sáng, tức đổi chương trình vẽ.
    if (level.now === 0) setWarm(false)
  }, [])
  // Ảnh phản chiếu nằm trên GPU: mất ngữ cảnh thì phải dựng lại.
  const [restores, setRestores] = useState(0)
  const restored = useCallback(() => {
    setRestores((n) => n + 1)
    onRestored()
  }, [onRestored])
  return (
    <Canvas
      events={tapsOnly}
      frameloop={warm ? 'demand' : 'never'}
      shadows="percentage"
      dpr={ON_CPU ? 0.6 : [1, maxDpr(quality)]}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.05
        // Đọc nhật ký biên dịch buộc trang đứng chờ GPU: chỉ cần khi phát triển.
        gl.debug.checkShaderErrors = import.meta.env.DEV
      }}
      gl={(defaults) => {
        try {
          return new WebGLRenderer({ ...(defaults as ConstructorParameters<typeof WebGLRenderer>[0]), antialias: !ON_CPU && !level.composed, alpha: false })
        } catch (err) {
          onFail()
          throw err
        }
      }}
    >
      <color attach="background" args={[NIGHT]} />
      <OrthographicCamera makeDefault position={[...EYE]} zoom={60} near={0.1} far={100} />
      <Stage key={restores} quality={quality} onLit={onLit} />
      <Board {...board} tokens={tokens} />
      <TileText numbers={compact} />
      {snapshot && <Owners snapshot={snapshot} />}
      {snapshot && <Tokens snapshot={snapshot} playing={playing} points={tokens} />}
      {snapshot && <Dice values={snapshot.lastRoll} playing={playing} tossing={tossing} />}
      <Spares />
      <Invalidate deps={snapshot} />
      <Invalidate deps={warm} />
      <LabelTracker layer={labels} />
      <View fitKey={fitKey} focus={focus} reduced={board.reduced} onZoom={onZoom} />
      <ContextWatch onReady={onReady} onLost={onLost} onRestored={restored} />
      <ShadowCache />
      {level.composed && warm && <Bloom bloom={quality > 1} fine={quality === 2} />}
      <Watchdog onSlow={lower} />
      {!warm && <Warm ready={lit || quality === 0} onWarm={warmed} />}
      {measuring && <Meter key={measuring.id} measuring={measuring} />}
    </Canvas>
  )
}
