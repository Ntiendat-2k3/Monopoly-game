import { useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Vector3 } from 'three'
import type { GameSnapshot } from '@benden/protocol'
import { characterStyle, type BadgeShape } from '../characters'
import type { Playing } from './Dice'
import { tokenPlacement } from './layout'
import { placeMoving } from './motion'

/** Hình của quân theo huy hiệu nhân vật (CN-20). */
function BadgeGeometry({ shape }: { shape: BadgeShape }) {
  if (shape === 'square') return <boxGeometry args={[0.12, 0.12, 0.12]} />
  if (shape === 'circle') return <sphereGeometry args={[0.075, 16, 12]} />
  if (shape === 'triangle') return <coneGeometry args={[0.09, 0.15, 3]} />
  return <octahedronGeometry args={[0.08]} />
}

/** Giữa hình huy hiệu, tính từ mặt ô; phần làm mờ xét điểm này. */
export const TOKEN_HEIGHT = 0.15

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
  useFrame(({ invalidate }) => {
    const move = playing.current?.move
    const elapsed = playing.current ? performance.now() - playing.current.start : 0
    ids.forEach((id, i) => {
      const group = groups.current[i]
      if (!group) return
      if (move?.player === id) {
        if (placeMoving(group.position, move, i, elapsed)) invalidate()
      } else {
        const p = tokenPlacement(snapshot.players[id]!.position, i)
        group.position.set(p.x, 0, p.z)
      }
      points[i]?.set(group.position.x, group.position.y + TOKEN_HEIGHT, group.position.z)
    })
  }, -1)
  return (
    <group>
      {ids.map((id, i) => {
        const player = snapshot.players[id]!
        const { color, shape } = characterStyle(player.character)
        return (
          <group
            key={id}
            ref={(g) => {
              groups.current[i] = g
            }}
          >
            <mesh position={[0, 0.03, 0]}>
              <cylinderGeometry args={[0.1, 0.12, 0.06, 6]} />
              <meshStandardMaterial color="#2D3652" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.17, 0]}>
              <BadgeGeometry shape={shape} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={player.connected ? 0.8 : 0.1}
                transparent
                opacity={player.connected ? 1 : 0.4}
              />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}
