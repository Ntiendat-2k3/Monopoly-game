import { Clone, Html, useGLTF } from '@react-three/drei'
import { BOARD, HOTEL_LEVEL } from '@benden/rules'
// `?url`: Vite gắn mã băm nội dung vào tên file khi build, trình duyệt lưu lâu mà vẫn nhận bản mới (CN-21).
import HOTEL_URL from '../assets/models/cypherpunk/KhachSan.glb?url'
import NODE_URL from '../assets/models/cypherpunk/NhaPho.glb?url'
import { DISTRICT_COLOR, HOUSE_SLOT_WIDTH, STRIP_OFFSET, tilePlacement } from './layout'

useGLTF.preload(NODE_URL)
useGLTF.preload(HOTEL_URL)

/** Đế GLB rộng 2,40. */
const NODE_SCALE = HOUSE_SLOT_WIDTH / 2.4
const HOTEL_SCALE = 0.34

/** Cấp công trình mỗi lô: 0 trống, 1–4 nhà, 5 khách sạn. */
export type Levels = Record<number, number>

export function Board({ levels }: { levels: Levels }) {
  const node = useGLTF(NODE_URL)
  const hotel = useGLTF(HOTEL_URL)

  return (
    <group>
      {BOARD.map((tile) => {
        const p = tilePlacement(tile.id)
        const color = tile.kind === 'lot' ? DISTRICT_COLOR[tile.district] : '#2D3652'
        const level = levels[tile.id] ?? 0
        // trục dọc theo cạnh, vuông góc với hướng vào tâm
        const alongX = p.inZ !== 0 ? 1 : 0
        const alongZ = p.inX !== 0 ? 1 : 0
        const yaw = Math.atan2(-p.inX, -p.inZ) // mặt tiền (+Z) quay ra ngoài bàn
        const sx = p.x + p.inX * STRIP_OFFSET
        const sz = p.z + p.inZ * STRIP_OFFSET
        return (
          <group key={tile.id}>
            <mesh position={[p.x, -0.05, p.z]} receiveShadow>
              <boxGeometry args={[0.96, 0.1, 0.96]} />
              <meshStandardMaterial color="#101326" metalness={0.4} roughness={0.6} />
            </mesh>
            <mesh position={[sx, 0.005, sz]}>
              <boxGeometry args={[alongX ? 0.96 : 0.3, 0.01, alongZ ? 0.96 : 0.3]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
            </mesh>
            {level >= 1 && level < HOTEL_LEVEL &&
              Array.from({ length: level }, (_, i) => {
                const offset = (i - 1.5) * HOUSE_SLOT_WIDTH
                return (
                  <Clone
                    key={i}
                    object={node.scene}
                    position={[sx + alongX * offset, 0.01, sz + alongZ * offset]}
                    rotation={[0, yaw, 0]}
                    scale={NODE_SCALE}
                  />
                )
              })}
            {level === HOTEL_LEVEL && (
              <Clone object={hotel.scene} position={[sx, 0.01, sz]} rotation={[0, yaw, 0]} scale={HOTEL_SCALE} />
            )}
            <Html position={[p.x - p.inX * 0.2, 0.02, p.z - p.inZ * 0.2]} center className="tile-label">
              {tile.name}
            </Html>
          </group>
        )
      })}
    </group>
  )
}
