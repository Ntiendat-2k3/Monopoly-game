import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { Color, Matrix4, Quaternion, Vector3, type Group, type InstancedMesh } from 'three'
import { DICE_MS, type Roll } from './motion'
import { FACES, restingFace } from './pose'

/** Lần tung đang diễn; `start` theo `performance.now()`. */
export type Playing = Roll & { start: number }

const SIZE = 0.62
/** Mặt nước giữa bến (CN-18). */
const FLOOR = -0.04
/** Chỗ dừng, độ lệch và trục lăn của từng viên: cố định, kết quả không phụ thuộc vào đây (BR-13). */
const DICE = [
  { x: -0.5, z: 0.45, yaw: 0.25, spin: new Vector3(1, 0.4, 0.8).normalize(), turns: 3 },
  { x: 0.55, z: 0, yaw: -0.35, spin: new Vector3(0.7, -0.5, 1).normalize(), turns: 2.5 },
] as const
/** Điểm ném, tính từ chỗ dừng. */
const THROW = { x: -1.3, z: 1.3 }

/** Vị trí chấm trên một mặt, theo nửa cạnh. */
const S = 0.53
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-S, -S], [S, S]],
  3: [[-S, -S], [0, 0], [S, S]],
  4: [[-S, -S], [S, -S], [-S, S], [S, S]],
  5: [[-S, -S], [S, -S], [0, 0], [-S, S], [S, S]],
  6: [[-S, -S], [S, -S], [-S, 0], [S, 0], [-S, S], [S, S]],
}
const PIP_COUNT = 21
const FORWARD = new Vector3(0, 0, 1)

function pipMatrices(): Matrix4[] {
  return Object.entries(PIPS).sort(([a], [b]) => Number(a) - Number(b)).flatMap(([value, spots]) => {
    const normal = new Vector3(...FACES[Number(value)]!)
    const face = new Quaternion().setFromUnitVectors(FORWARD, normal)
    return spots.map(([u, v]) => {
      const at = new Vector3((u * SIZE) / 2, (v * SIZE) / 2, SIZE / 2 + 0.002).applyQuaternion(face)
      return new Matrix4().compose(at, face, new Vector3().setScalar(value === '1' ? 1.5 : 1))
    })
  })
}
const PIP_MATRICES = pipMatrices()
const ONE_PIP = new Color('#E8356D')
const PIP = new Color('#2B2350')

function Pips() {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    PIP_MATRICES.forEach((m, i) => mesh.current?.setMatrixAt(i, m))
    if (!mesh.current) return
    // Chấm của mặt 1 đứng đầu danh sách: to và đỏ.
    PIP_MATRICES.forEach((_, i) => mesh.current!.setColorAt(i, i === 0 ? ONE_PIP : PIP))
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.instanceColor!.needsUpdate = true
  }, [])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, PIP_COUNT]} frustumCulled={false}>
      <circleGeometry args={[SIZE * 0.094, 20]} />
      <meshStandardMaterial roughness={0.5} />
    </instancedMesh>
  )
}

const spin = new Quaternion()

/** Từ lúc bấm tung tới khi hai viên bay tới điểm ném, mili giây. */
const LIFT_MS = 180

/** Một viên xúc xắc, mặt 1 hướng +Z. */
export function Die() {
  return (
    <>
      <RoundedBox args={[SIZE, SIZE, SIZE]} radius={0.11} smoothness={4} castShadow>
        <meshStandardMaterial color="#FFFBF2" roughness={0.28} />
      </RoundedBox>
      <Pips />
    </>
  )
}

/**
 * Hai xúc xắc giữa bến cảng: lăn rồi dừng đúng mặt máy chủ gửi, nằm lại tới lần tung sau (YC-37).
 * `tossing`: đã bấm tung, chờ máy chủ. Hai viên nhấc lên điểm ném rồi lắc tại đó, nên lúc có kết quả thì lăn tiếp liền mạch.
 */
export function Dice({ values, playing, tossing }: { values: readonly number[]; playing: RefObject<Playing | null>; tossing: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  const since = useRef<number | null>(null)
  useEffect(() => {
    since.current = tossing ? performance.now() : null
    invalidate()
  }, [tossing, invalidate])
  const groups = useRef<(Group | null)[]>([])
  useFrame(({ invalidate }) => {
    const roll = playing.current
    const p = roll ? Math.min(1, (performance.now() - roll.start) / DICE_MS) : 1
    const shaking = p === 1 && since.current !== null ? performance.now() - since.current : 0
    const lift = Math.min(1, shaking / LIFT_MS)
    if (p < 1 || since.current !== null) invalidate()
    // Đang lắc: đứng ở đúng chỗ đầu của đường lăn.
    const left = shaking > 0 ? Math.sqrt(1 - (1 - lift) ** 2) : 1 - p
    DICE.forEach((die, i) => {
      const group = groups.current[i]
      if (!group) return
      restingFace(group.quaternion, values[i] ?? 1, die.yaw)
      group.quaternion.premultiply(spin.setFromAxisAngle(die.spin, left * left * die.turns * 2 * Math.PI + shaking * 0.022))
      // Khối đang nghiêng thì góc thấp hơn mặt: nâng thêm lúc còn lăn để không chìm xuống nước.
      const bounce = (shaking > 0 ? 1 - 0.25 * lift * Math.abs(Math.sin(shaking * 0.018)) : Math.abs(Math.cos(p * 3.5 * Math.PI))) * left * 0.9 + Math.min(1, left * 4) * SIZE * 0.3
      group.position.set(die.x + THROW.x * left * left, FLOOR + SIZE / 2 + bounce, die.z + THROW.z * left * left)
    })
  })
  if (values.length < 2) return null
  return DICE.map((_, i) => (
    <group
      key={i}
      ref={(g) => {
        groups.current[i] = g
      }}
    >
      <Die />
    </group>
  ))
}
