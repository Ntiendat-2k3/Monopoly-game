import { Suspense, useEffect, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { SRGBColorSpace, type Group, type Mesh, type Vector3 } from 'three'
import type { GameSnapshot } from '@benden/protocol'
import { characterStyle } from '../characters'
import type { Playing } from './Dice'
import { Fallback } from './Fallback'
import { tokenPlacement } from './layout'
import { placeMoving } from './pose'
import { moved } from './rest'
import { useCompiled } from './warm'

const ART = import.meta.glob<string>('../assets/nhan-vat/quan/*.webp', { query: '?url', import: 'default', eager: true })

/** Khoảng giữa hình nhân vật, tính từ mặt ô; phần làm mờ xét điểm này. */
export const TOKEN_HEIGHT = 0.3
/** Đứng chung ô thì nhỏ lại cho khỏi đè nhau. */
const CROWDED = 0.72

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
    <mesh ref={card} position={[0, 0.36, 0]} castShadow>
      <planeGeometry args={[0.46, 0.575]} />
      <meshStandardMaterial map={map} emissiveMap={map} emissive="#FFFFFF" emissiveIntensity={dim ? 0.05 : 0.3} color={dim ? '#7C86B8' : '#FFFFFF'} alphaTest={0.5} roughness={0.6} side={2} />
    </mesh>
  )
}

export function Tokens({
  snapshot,
  playing,
  points,
}: {
  snapshot: GameSnapshot
  playing: RefObject<Playing | null>
  /** Chỗ quân đang đứng, theo thứ tự ghế; cập nhật tại đây mỗi khung vẽ để công trình biết mà mờ đi */
  points: readonly Vector3[]
}) {
  const ids = Object.keys(snapshot.players)
  const groups = useRef<(Group | null)[]>([])
  // Ưu tiên -1: chạy trước phần làm mờ trong cùng khung vẽ.
  useFrame(({ invalidate, camera }) => {
    const move = playing.current?.move
    const elapsed = playing.current ? performance.now() - playing.current.start : 0
    const facing = Math.atan2(camera.matrixWorld.elements[8]!, camera.matrixWorld.elements[10]!)
    ids.forEach((id, i) => {
      const group = groups.current[i]
      if (!group) return
      const tile = snapshot.players[id]!.position
      let walking = false
      if (move?.player === id) {
        walking = placeMoving(group.position, move, i, elapsed)
        if (walking) {
          moved()
          invalidate()
        }
      } else {
        const p = tokenPlacement(tile, i)
        group.position.set(p.x, 0, p.z)
      }
      const shared = !walking && ids.some((other) => other !== id && snapshot.players[other]!.position === tile)
      group.scale.setScalar(shared ? CROWDED : 1)
      group.rotation.y = facing
      points[i]?.set(group.position.x, group.position.y + TOKEN_HEIGHT, group.position.z)
    })
  }, -1)
  return (
    <group>
      {ids.map((id, i) => {
        const player = snapshot.players[id]!
        const { id: character, color } = characterStyle(player.character)
        return (
          <group
            key={id}
            ref={(g) => {
              groups.current[i] = g
            }}
          >
            <mesh position={[0, 0.06, 0]} castShadow>
              <cylinderGeometry args={[0.19, 0.215, 0.09, 32]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={player.connected ? 0.25 : 0} roughness={0.35} />
            </mesh>
            <Fallback fallback={null}>
              <Suspense fallback={null}>
                <Card url={ART[`../assets/nhan-vat/quan/${character}.webp`]!} dim={!player.connected} />
              </Suspense>
            </Fallback>
          </group>
        )
      })}
    </group>
  )
}
