import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrthographicCamera } from '@react-three/drei'
import { Vector3, WebGLRenderer } from 'three'
import type { GameSnapshot } from '@benden/protocol'
import type { Measuring } from '../MeterPanel'
import { Board } from './Board'
import { Dice, type Playing } from './Dice'
import { LabelTracker } from './LabelTracker'
import { Meter } from './Meter'
import { Owners } from './Owners'
import type { Levels } from './placement'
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
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      gl={(defaults) => {
        try {
          return new WebGLRenderer(defaults as ConstructorParameters<typeof WebGLRenderer>[0])
        } catch (err) {
          onFail()
          throw err
        }
      }}
    >
      <color attach="background" args={['#101326']} />
      <OrthographicCamera makeDefault position={[8, 8, 8]} zoom={60} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 10, 4]} intensity={1.6} />
      <Board {...board} tokens={tokens} />
      {snapshot && <Owners snapshot={snapshot} />}
      {snapshot && <Tokens snapshot={snapshot} playing={playing} points={tokens} />}
      {snapshot && <Dice values={snapshot.lastRoll} playing={playing} />}
      <Invalidate deps={snapshot} />
      <LabelTracker layer={labels} />
      <View fitKey={fitKey} reduced={board.reduced} onZoom={onZoom} />
      <ContextWatch onReady={onReady} onLost={onLost} onRestored={onRestored} />
      {measuring && <Meter key={measuring.id} measuring={measuring} />}
    </Canvas>
  )
}
