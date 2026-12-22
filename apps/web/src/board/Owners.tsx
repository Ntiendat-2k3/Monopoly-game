import type { GameSnapshot } from '@benden/protocol'
import { ownerStripPlacement } from './layout'
import { characterStyle } from '../characters'

/**
 * Vạch mảnh màu quân của chủ ở mép ngoài mỗi ô có chủ (CN-03, AC-20).
 * CN-14 sẽ thay bằng huy hiệu chủ đất trên mép ô (YC-44).
 */
export function Owners({ snapshot }: { snapshot: GameSnapshot }) {
  return (
    <group>
      {Object.entries(snapshot.owners).map(([tile, owner]) => {
        const player = snapshot.players[owner]
        if (!player) return null
        // Màu theo nhân vật, khớp quân trên bàn và huy hiệu trong bảng người chơi (CN-20).
        const { color } = characterStyle(player.character)
        const s = ownerStripPlacement(Number(tile))
        return (
          <mesh key={tile} position={[s.x, 0.012, s.z]} rotation={[0, s.rotationY, 0]}>
            <boxGeometry args={[0.9, 0.02, 0.06]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
          </mesh>
        )
      })}
    </group>
  )
}
