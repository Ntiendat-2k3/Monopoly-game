import { useMemo } from 'react'
import { LatheGeometry, Vector2 } from 'three'

/** Bán kính lòng đĩa và chiều cao cốc: đủ chỗ cho hai viên xúc xắc. */
export const CUP_HEIGHT = 1.5
const RIM = 1.06

const lathe = (points: [number, number][]) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 40)

/** Đĩa sứ viền vàng, mặt đĩa ở cao độ 0. */
export function Plate() {
  const [dish, rim] = useMemo(
    () => [
      lathe([[0, -0.06], [0.8, -0.06], [1.36, 0.06], [1.4, 0.1], [1.33, 0.1], [1.1, 0.01], [0, 0]]),
      lathe([[1.33, 0.1], [1.4, 0.1], [1.42, 0.12], [1.38, 0.14], [1.32, 0.12], [1.33, 0.1]]),
    ],
    [],
  )
  return (
    <>
      <mesh geometry={dish} castShadow receiveShadow>
        <meshStandardMaterial color="#FFF6E6" roughness={0.35} />
      </mesh>
      <mesh geometry={rim}>
        <meshStandardMaterial color="#FFB829" roughness={0.3} />
      </mesh>
    </>
  )
}

/** Cốc úp, miệng ở cao độ 0. */
export function Cup() {
  const [body, bands] = useMemo(
    () => [
      lathe([[RIM - 0.07, 0], [RIM, 0], [RIM - 0.04, 0.3], [0.84, 1.1], [0.74, CUP_HEIGHT - 0.1], [0.62, CUP_HEIGHT], [0, CUP_HEIGHT]]),
      [
        lathe([[RIM + 0.005, 0], [RIM + 0.05, 0.03], [RIM + 0.05, 0.12], [RIM - 0.01, 0.15]]),
        lathe([[0.98, 0.52], [1.0, 0.54], [0.97, 0.66], [0.94, 0.66]]),
        // đế cốc: vành rỗng giữa
        lathe([[0.46, CUP_HEIGHT - 0.02], [0.43, CUP_HEIGHT + 0.12], [0.35, CUP_HEIGHT + 0.12], [0.34, CUP_HEIGHT]]),
      ],
    ],
    [],
  )
  return (
    <>
      <mesh geometry={body} castShadow>
        <meshStandardMaterial color="#E8356D" roughness={0.32} />
      </mesh>
      {bands.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#FFB829" roughness={0.3} />
        </mesh>
      ))}
    </>
  )
}
