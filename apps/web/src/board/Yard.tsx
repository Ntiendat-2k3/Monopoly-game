import { useMemo } from 'react'
import { BEND, BEND_Z, ROAD_Z, TILE_DEPTH, TIP_Z } from './layout'
import { Shape } from 'three'

const EDGE = 0.35
const LYING = [-Math.PI / 2, 0, 0] as const

/** Hình chữ U đặc: từ đầu hai cánh xuống hết khúc cong, lấn ra ngoài bàn `out`. */
function horseshoe(out: number) {
  const r = BEND + out
  // Nằm xuống thì trục đứng của hình là -Z.
  return new Shape().moveTo(r, -TIP_Z).lineTo(r, -BEND_Z).absarc(0, -BEND_Z, r, 0, -Math.PI, true).lineTo(-r, -TIP_Z).lineTo(r, -TIP_Z)
}

/**
 * Nền trơn của map Tết (CN-42): đất, viền bàn, sân gạch trong lòng chữ U và đường trước đình. Dùng khi gói cảnh chưa tới, tải lỗi, hay ở bộ
 * hình cũ: bàn vẫn chơi được.
 */
export function PlainYard() {
  const [rim, court] = useMemo(() => [horseshoe(TILE_DEPTH + EDGE), horseshoe(0)], [])
  const plate = (key: string, y: number, color: string, shape: Shape) => (
    <mesh key={key} position={[0, y, 0]} rotation={[...LYING]} receiveShadow>
      <shapeGeometry args={[shape, 48]} />
      <meshStandardMaterial color={color} roughness={0.95} />
    </mesh>
  )
  return (
    <>
      <mesh position={[0, -0.1, 0]} rotation={[...LYING]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#8E9C5A" roughness={1} />
      </mesh>
      <mesh position={[0, -0.085, (ROAD_Z[0] + ROAD_Z[1]) / 2]} rotation={[...LYING]} receiveShadow>
        <planeGeometry args={[120, ROAD_Z[1] - ROAD_Z[0]]} />
        <meshStandardMaterial color="#B9825C" roughness={1} />
      </mesh>
      {plate('rim', -0.07, '#8A3B22', rim)}
      {plate('court', -0.055, '#C9704A', court)}
    </>
  )
}
