import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrthographicCamera } from '@react-three/drei'
import { HalfFloatType, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { GameSnapshot } from '@benden/protocol'
import type { Measuring } from '../MeterPanel'
import { Board } from './Board'
import { Dice, type Playing } from './Dice'
import { LabelTracker } from './LabelTracker'
import { Bloom, Watchdog } from './Effects'
import { EYE, NIGHT, type Quality } from './look'
import { Meter } from './Meter'
import { Owners } from './Owners'
import type { Levels } from './placement'
import { Stage } from './Stage'
import { TileText } from './TileText'
import { Tokens } from './Tokens'
import { View } from './View'

export type SceneProps = {
  levels: Levels
  selected: number | null
  buildable: readonly number[]
  live: boolean
  reduced: boolean
  onSelect: (tile: number) => void
  snapshot: GameSnapshot | null
  playing: RefObject<Playing | null>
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
/** Mức hình đã hạ thì giữ cho tới khi tải lại trang. */
let remembered: Quality = ON_CPU ? 0 : 2

/** Biên dịch vật liệu ở luồng của GPU trước khi vẽ khung đầu: trang không đứng hình trong lúc chờ. */
function Warm({ quality, onWarm }: { quality: Quality; onWarm: () => void }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    let alive = true
    // Có quầng sáng thì cảnh vẽ vào ảnh trung gian, vật liệu biên dịch kiểu khác: đặt đúng chỗ vẽ trước.
    const target = quality === 2 ? new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }) : null
    gl.setRenderTarget(target)
    const compiled = gl.compileAsync(scene, camera)
    gl.setRenderTarget(null)
    void compiled.catch(() => {}).then(() => {
      target?.dispose()
      if (alive) onWarm()
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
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
  const [quality, setQuality] = useState<Quality>(remembered)
  const lower = useCallback(() => {
    setQuality((q) => (remembered = q > 0 ? ((q - 1) as Quality) : 0))
  }, [])
  // Ảnh phản chiếu nằm trên GPU: mất ngữ cảnh thì phải dựng lại.
  const [restores, setRestores] = useState(0)
  const restored = useCallback(() => {
    setRestores((n) => n + 1)
    onRestored()
  }, [onRestored])
  const [warm, setWarm] = useState(false)
  const warmed = useCallback(() => setWarm(true), [])
  const sharp = window.innerWidth < window.innerHeight ? 2 : 1.5
  return (
    <Canvas
      frameloop={warm ? 'demand' : 'never'}
      shadows="percentage"
      dpr={ON_CPU ? 0.6 : [1, quality === 2 ? sharp : quality === 1 ? 1.25 : 1]}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.05
      }}
      gl={(defaults) => {
        try {
          return new WebGLRenderer({ ...(defaults as ConstructorParameters<typeof WebGLRenderer>[0]), antialias: !ON_CPU })
        } catch (err) {
          onFail()
          throw err
        }
      }}
    >
      <color attach="background" args={[NIGHT]} />
      <OrthographicCamera makeDefault position={[...EYE]} zoom={60} near={0.1} far={100} />
      <Stage key={restores} quality={quality} />
      <Board {...board} tokens={tokens} />
      <TileText numbers={compact} />
      {snapshot && <Owners snapshot={snapshot} />}
      {snapshot && <Tokens snapshot={snapshot} playing={playing} points={tokens} />}
      {snapshot && <Dice values={snapshot.lastRoll} playing={playing} />}
      <Invalidate deps={snapshot} />
      <Invalidate deps={warm} />
      <LabelTracker layer={labels} />
      <View fitKey={fitKey} focus={focus} reduced={board.reduced} onZoom={onZoom} />
      <ContextWatch onReady={onReady} onLost={onLost} onRestored={restored} />
      {quality === 2 && <Bloom />}
      <Watchdog quality={quality} onSlow={lower} />
      {!warm && <Warm quality={quality} onWarm={warmed} />}
      {measuring && <Meter key={measuring.id} measuring={measuring} />}
    </Canvas>
  )
}
