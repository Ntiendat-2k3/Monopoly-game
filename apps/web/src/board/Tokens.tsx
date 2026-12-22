import type { GameSnapshot } from '@benden/protocol'
import { characterStyle, type BadgeShape } from '../characters'
import { tilePlacement } from './layout'

/** Hình của quân theo huy hiệu nhân vật (CN-20). */
function BadgeGeometry({ shape }: { shape: BadgeShape }) {
  if (shape === 'square') return <boxGeometry args={[0.12, 0.12, 0.12]} />
  if (shape === 'circle') return <sphereGeometry args={[0.075, 16, 12]} />
  if (shape === 'triangle') return <coneGeometry args={[0.09, 0.15, 3]} />
  return <octahedronGeometry args={[0.08]} />
}

export function Tokens({ snapshot }: { snapshot: GameSnapshot }) {
  const ids = Object.keys(snapshot.players)
  return (
    <group>
      {ids.map((id, i) => {
        const player = snapshot.players[id]!
        const p = tilePlacement(player.position)
        // xếp các quân chung một ô theo góc ô, phía ngoài dải nhà
        const dx = (i % 2 === 0 ? -1 : 1) * 0.18
        const dz = (i < 2 ? -1 : 1) * 0.18
        const out = 0.15
        const { color, shape } = characterStyle(player.character)
        return (
          <group key={id} position={[p.x + dx - p.inX * out, 0, p.z + dz - p.inZ * out]}>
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
