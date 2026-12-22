import { useLayoutEffect, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { Matrix4, Quaternion, Vector3, type Group, type InstancedMesh } from 'three'
import { DICE_MS, type Roll } from './motion'
import { FACES, restingFace } from './pose'

/** Lần tung đang diễn; `start` theo `performance.now()`. */
export type Playing = Roll & { start: number }

const SIZE = 0.5
/** Mặt nước giữa bến (CN-18). */
const FLOOR = -0.06
/** Chỗ dừng, độ lệch và trục lăn của từng viên: cố định, kết quả không phụ thuộc vào đây (BR-13). */
const DICE = [
  { x: -0.36, z: 0.16, yaw: 0.35, spin: new Vector3(1, 0.4, 0.8).normalize(), turns: 3 },
  { x: 0.34, z: -0.18, yaw: -0.5, spin: new Vector3(0.7, -0.5, 1).normalize(), turns: 2.5 },
] as const
/** Điểm ném, tính từ chỗ dừng. */
const THROW = { x: -1.3, z: 1.3 }

/** Vị trí chấm trên một mặt, theo nửa cạnh. */
const S = 0.5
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
  return Object.entries(PIPS).flatMap(([value, spots]) => {
    const normal = new Vector3(...FACES[Number(value)]!)
    const face = new Quaternion().setFromUnitVectors(FORWARD, normal)
    return spots.map(([u, v]) => {
      const at = new Vector3((u * SIZE) / 2, (v * SIZE) / 2, SIZE / 2 + 0.002).applyQuaternion(face)
      return new Matrix4().compose(at, face, new Vector3(1, 1, 1))
    })
  })
}
const PIP_MATRICES = pipMatrices()

function Pips() {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    PIP_MATRICES.forEach((m, i) => mesh.current?.setMatrixAt(i, m))
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, PIP_COUNT]} frustumCulled={false}>
      <circleGeometry args={[SIZE * 0.1, 12]} />
      <meshBasicMaterial color="#101326" />
    </instancedMesh>
  )
}

const spin = new Quaternion()

/** Hai xúc xắc giữa bến cảng: lăn rồi dừng đúng mặt máy chủ gửi, nằm lại tới lần tung sau (YC-37). */
export function Dice({ values, playing }: { values: readonly number[]; playing: RefObject<Playing | null> }) {
  const groups = useRef<(Group | null)[]>([])
  useFrame(({ invalidate }) => {
    const roll = playing.current
    const p = roll ? Math.min(1, (performance.now() - roll.start) / DICE_MS) : 1
    if (p < 1) invalidate()
    const left = 1 - p
    DICE.forEach((die, i) => {
      const group = groups.current[i]
      if (!group) return
      restingFace(group.quaternion, values[i] ?? 1, die.yaw)
      group.quaternion.premultiply(spin.setFromAxisAngle(die.spin, left * left * die.turns * 2 * Math.PI))
      // Khối đang nghiêng thì góc thấp hơn mặt: nâng thêm lúc còn lăn để không chìm xuống nước.
      const bounce = Math.abs(Math.cos(p * 3.5 * Math.PI)) * left * 0.9 + Math.min(1, left * 4) * SIZE * 0.3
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
      <RoundedBox args={[SIZE, SIZE, SIZE]} radius={0.06} smoothness={2}>
        <meshStandardMaterial color="#E3EFF9" roughness={0.5} />
      </RoundedBox>
      <Pips />
    </group>
  ))
}
