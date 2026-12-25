import { Suspense, useEffect, useRef, type RefObject, type ComponentType } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { MathUtils, SRGBColorSpace, type Group, type Mesh, type Vector3 } from 'three'
import type { GameSnapshot } from '@benden/protocol'
import { characterStyle } from '../characters'
import type { Playing } from './Dice'
import { Fallback } from './Fallback'
import { tokenPlacement } from './layout'
import { DICE_MS } from './motion'
import { PoliceCar } from './PoliceCar'
import { placeMoving, placeRiding } from './pose'
import { moved } from './rest'
import { carAt, rideMs } from './ride'
import { useCompiled } from './warm'

const ART = import.meta.glob<string>('../assets/nhan-vat/quan/*.webp', { query: '?url', import: 'default', eager: true })

/** Khổ tấm hình; đứng chung ô thì nhỏ lại cho khỏi đè nhau. */
const CARD = [0.62, 0.775] as const
const CROWDED = 0.72
/** Nhìn cả bàn thì quân to lên cho dễ thấy: độ phóng 30 gấp rưỡi, từ 80 trở đi đúng cỡ (số của bản mẫu). */
const sizeAt = (zoom: number) => MathUtils.clamp(1.8 - zoom * 0.01, 1, 1.5)
/** Quân ngồi trên xe thì nhỏ lại cho vừa thùng; nhìn từ trên xuống thì xe to thêm, quân nhỏ thêm, không thì quân che mất xe. */
const SEATED = [0.8, 0.6] as const
const CAR = [1, 1.35] as const
/** Nhìn gần thẳng từ trên xuống thì tấm hình ngả ra và nhấc lên, không thì chỉ thấy mép giấy. */
const HOVER = 0.9

/** Tấm đứng in hình nhân vật; mất kết nối thì mờ đi. */
function Card({ url, dim }: { url: string; dim: boolean }) {
  const map = useTexture(url, (t) => {
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 8
  })
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [map, invalidate])
  const card = useRef<Mesh>(null)
  useCompiled(card)
  return (
    <mesh ref={card} castShadow>
      <planeGeometry args={[...CARD]} />
      <meshStandardMaterial map={map} emissiveMap={map} emissive="#FFFFFF" emissiveIntensity={dim ? 0.05 : 0.35} color={dim ? '#7C86B8' : '#FFFFFF'} alphaTest={0.5} roughness={0.6} side={2} />
    </mesh>
  )
}

export function Tokens({
  snapshot,
  me,
  playing,
  points,
  Police = PoliceCar,
}: {
  snapshot: GameSnapshot
  me: string | null
  playing: RefObject<Playing | null>
  /** Chỗ quân đang đứng, theo thứ tự ghế; cập nhật tại đây mỗi khung vẽ để công trình biết mà mờ đi */
  points: readonly Vector3[]
  /** Xe cảnh sát của bộ hình */
  Police?: ComponentType
}) {
  const ids = Object.keys(snapshot.players)
  const groups = useRef<(Group | null)[]>([])
  /** Chỗ quân đứng ngay trước lúc đi */
  const origins = useRef<{ x: number; z: number }[]>([])
  const car = useRef<Group>(null)
  // Ưu tiên -1: chạy trước phần làm mờ trong cùng khung vẽ.
  useFrame(({ invalidate, camera }) => {
    const move = playing.current?.move
    const elapsed = playing.current ? performance.now() - playing.current.start : 0
    const eye = camera.matrixWorld.elements
    const facing = Math.atan2(eye[8]!, eye[10]!)
    const steep = Math.asin(MathUtils.clamp(eye[9]!, -1, 1))
    const lean = MathUtils.smoothstep(steep, 0.8, 1.1)
    const size = sizeAt(camera.zoom)
    const t = elapsed - DICE_MS
    const carSize = size * MathUtils.lerp(...CAR, lean)
    const riding = !!move?.ride && t < rideMs(move.from)
    if (car.current) {
      car.current.visible = riding
      if (riding) {
        const at = carAt(move.from, t)
        car.current.position.set(at.x, 0.015 + 0.04 * Math.max(0, at.drive - 0.9) * 10, at.z)
        car.current.rotation.y = at.heading
        car.current.scale.setScalar(carSize)
      }
    }
    ids.forEach((id, i) => {
      const group = groups.current[i]
      if (!group) return
      const tile = snapshot.players[id]!.position
      const here = ids.filter((other) => snapshot.players[other]!.position === tile)
      const end = tokenPlacement(tile, here.indexOf(id), here.length)
      let walking = false
      if (move?.player === id) {
        const from = origins.current[i] ?? tokenPlacement(move.from)
        walking = move.ride ? placeRiding(group.position, move.from, from, end, t, carSize) : placeMoving(group.position, move, from, tokenPlacement, end, elapsed)
        if (walking) {
          moved()
          invalidate()
        }
      } else group.position.set(end.x, 0, end.z)
      if (!walking) origins.current[i] = end
      const k = size * (walking && move?.ride ? MathUtils.lerp(...SEATED, lean) : !walking && here.length > 1 ? CROWDED : 1)
      group.position.y += MathUtils.lerp(0.04 + (CARD[1] / 2) * k, HOVER, lean)
      group.scale.setScalar(k)
      group.rotation.set(-steep * lean, facing, 0, 'YXZ')
      points[i]?.copy(group.position)
    })
  }, -1)
  return (
    <group>
      <group ref={car} visible={false}>
        <Police />
      </group>
      {ids.map((id, i) => {
        const player = snapshot.players[id]!
        const { id: character } = characterStyle(player.character)
        return (
          <group
            key={id}
            ref={(g) => {
              groups.current[i] = g
            }}
          >
            <Fallback fallback={null}>
              <Suspense fallback={null}>
                {id === me && (
                  <mesh position={[0, 0, -0.02]}>
                    <circleGeometry args={[0.43, 40]} />
                    <meshBasicMaterial color="#FFB829" toneMapped={false} />
                  </mesh>
                )}
                <Card url={ART[`../assets/nhan-vat/quan/${character}.webp`]!} dim={!player.connected} />
              </Suspense>
            </Fallback>
          </group>
        )
      })}
    </group>
  )
}
