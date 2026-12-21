import type { GameSnapshot } from '@benden/protocol'
import { tilePlacement } from './layout'

/** Màu huy hiệu theo thứ tự vào phòng (thoi, vuông, tròn, tam giác sẽ thay sau). */
export const TOKEN_COLORS = ['#10F5FF', '#FF177F', '#FFCA34', '#E3EFF9']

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
        const color = TOKEN_COLORS[i % TOKEN_COLORS.length]
        return (
          <group key={id} position={[p.x + dx - p.inX * out, 0, p.z + dz - p.inZ * out]}>
            <mesh position={[0, 0.03, 0]}>
              <cylinderGeometry args={[0.1, 0.12, 0.06, 6]} />
              <meshStandardMaterial color="#2D3652" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.17, 0]}>
              <octahedronGeometry args={[0.08]} />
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
