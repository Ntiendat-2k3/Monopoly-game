import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { Color, Matrix4, Quaternion, Vector3, type Group, type InstancedMesh } from 'three'
import { Cup, Plate } from './Cup'
import { moved } from './rest'
import { COVER_MS, DICE_MS, OPEN_MS, SHAKE_END_MS, type Roll } from './motion'
import { FACES, restingFace } from './pose'

/** Lần tung đang diễn; `start` theo `performance.now()`. */
export type Playing = Roll & { start: number }

const SIZE = 0.62
/** Đĩa nổi giữa hồ (YC-83): cao độ và cỡ so với mẫu cốc, đĩa. */
const FLOOR = 0.02
const TRAY = 0.93
/** Chỗ nằm và độ lệch của từng viên trong đĩa: cố định, kết quả không phụ thuộc vào đây (BR-13). */
const DICE = [
  { x: -0.42, z: 0.26, yaw: 0.25 },
  { x: 0.42, z: -0.2, yaw: -0.35 },
] as const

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

const clamp = (t: number) => Math.min(1, Math.max(0, t))

/**
 * Đĩa, cốc và hai xúc xắc giữa hồ (YC-58, YC-83): cốc úp xuống, xóc, mở ra đúng mặt máy chủ gửi, nằm lại tới lần tung sau.
 * `tossing`: đã bấm tung, chờ máy chủ; cốc úp và xóc ngay, có kết quả thì xóc tiếp liền mạch.
 */
export function Dice({ values, playing, tossing }: { values: readonly number[]; playing: RefObject<Playing | null>; tossing: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  /** Lúc cốc bắt đầu úp xuống của lần tung đang diễn */
  const coverAt = useRef<number | null>(null)
  /** Mặt đang nằm trong đĩa: chỉ đổi khi cốc đã úp kín */
  const lying = useRef<readonly number[]>(values)
  const table = useRef<Group>(null)
  const cup = useRef<Group>(null)
  const dice = useRef<(Group | null)[]>([])
  useEffect(() => {
    if (tossing) coverAt.current = performance.now()
    invalidate()
  }, [tossing, values, invalidate])
  useFrame(({ invalidate }) => {
    const now = performance.now()
    const roll = playing.current?.dice && now - playing.current.start < DICE_MS ? playing.current : null
    const busy = tossing || roll !== null
    if (!busy) coverAt.current = null
    else coverAt.current ??= roll ? roll.start + (roll.skip ?? 0) : now
    const down = coverAt.current === null ? 0 : clamp((now - coverAt.current) / COVER_MS)
    const lift = roll ? clamp((now - roll.start - SHAKE_END_MS) / OPEN_MS) : 0
    if (!busy || down === 1) lying.current = values
    if (busy) {
      moved()
      invalidate()
    }

    // Chưa tung lần nào thì cốc nằm úp sẵn trên đĩa.
    const closed = values.length < 2
    const t = now / 1000
    const power = busy && down === 1 && lift === 0 ? 1 : 0
    table.current!.position.set(Math.sin(t * 47) * 0.13 * power, FLOOR + Math.abs(Math.sin(t * 23)) * 0.2 * power, Math.sin(t * 39 + 1) * 0.1 * power)
    table.current!.rotation.set(Math.sin(t * 41) * 0.09 * power, Math.sin(t * 17) * 0.12 * power, Math.sin(t * 36 + 2) * 0.09 * power)

    const c = cup.current!
    c.visible = busy ? lift < 1 : closed
    const above = closed ? 0 : (1 - down) ** 2 * 2.2 * (busy ? 1 : 0)
    c.position.set(-lift * lift * 1.3, above + (1 - (1 - lift) ** 2) * 2.3, -lift * lift * 1.3)
    c.rotation.set(-lift * 0.7, 0, lift * 0.7)
    c.scale.setScalar(1 - 0.75 * lift ** 3)
    DICE.forEach((die, i) => {
      const group = dice.current[i]
      if (!group) return
      const value = lying.current[i]
      // Cốc úp kín thì không vẽ xúc xắc: không lộ mặt nào trước khi mở.
      group.visible = value !== undefined && (!c.visible || power === 0) && !(closed && !busy)
      restingFace(group.quaternion, value ?? 1, die.yaw)
      group.position.set(die.x, SIZE / 2 + 0.01 + Math.sin(Math.PI * clamp(lift * 1.6)) * 0.1, die.z)
    })
  })
  return (
    <group ref={table} position={[0, FLOOR, 0]} scale={TRAY}>
      <Plate />
      <group ref={cup}>
        <Cup />
      </group>
      {DICE.map((_, i) => (
        <group
          key={i}
          ref={(g) => {
            dice.current[i] = g
          }}
        >
          <Die />
        </group>
      ))}
    </group>
  )
}
