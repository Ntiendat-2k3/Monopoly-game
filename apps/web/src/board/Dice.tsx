import { useEffect, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CircleGeometry, Matrix4, Quaternion, Vector3, type BufferGeometry, type Group } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Cup, Plate } from './Cup'
import { lake } from './lake'
import { diceSpot } from './layout'
import { GLAZE, painted } from './parts'
import { pinned } from './pinned'
import { moved } from './rest'
import { COVER_MS, DICE_MS, OPEN_MS, SHAKE_END_MS, lingerMs, type Roll } from './motion'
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

/** Chấm của mặt 1 đứng đầu danh sách: to và đỏ. */
const DIE = pinned(painted([
  [new RoundedBoxGeometry(SIZE, SIZE, SIZE, 4, 0.11), '#FFFBF2'],
  ...pipMatrices().map((at, i): [BufferGeometry, string] => [new CircleGeometry(SIZE * 0.094, 20).applyMatrix4(at), i === 0 ? '#E8356D' : '#2B2350']),
]))

/** Một viên xúc xắc, mặt 1 hướng +Z. */
export const Die = () => <mesh geometry={DIE} material={GLAZE} castShadow dispose={null} />

const clamp = (t: number) => Math.min(1, Math.max(0, t))

/**
 * Đĩa, cốc và hai xúc xắc giữa hồ (YC-58, YC-83): cốc úp xuống, xóc, mở ra đúng mặt máy chủ gửi, nằm lại tới lần tung sau.
 * Rồng trồi lên giữa hồ thì cả bộ chìm xuống nhường chỗ, rồng lặn xong mới nổi lại (`lake.ts`).
 * `tossing`: đã bấm tung, chờ máy chủ; cốc úp và xóc ngay, có kết quả thì xóc tiếp liền mạch.
 */
export function Dice({ values, playing, tossing }: { values: readonly number[]; playing: RefObject<Playing | null>; tossing: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  /** Lúc cốc bắt đầu úp xuống của lần tung đang diễn */
  const coverAt = useRef<number | null>(null)
  /** Mặt đang nằm trong đĩa: chỉ đổi khi cốc đã úp kín */
  const lying = useRef<readonly number[]>(values)
  const table = useRef<Group>(null)
  const seen = useRef({ high: 0, k: 1, at: 0 })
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
      lake.wanted = true
      moved()
      invalidate()
    }

    // Chưa tung lần nào thì cốc nằm úp sẵn trên đĩa.
    const closed = values.length < 2
    const t = now / 1000
    const power = busy && down === 1 && lift === 0 ? 1 : 0
    // Chìm xuống: xoáy theo nước, lún dần rồi khuất dưới đáy hồ.
    const sunk = lake.clear * lake.clear * (3 - 2 * lake.clear)
    // Trên trời thì đĩa chỉ hiện lúc tung, lơ lửng phía trên ổ rồng, quân đi xong mới ẩn (CN-41).
    const last = playing.current
    const resting = lake.aloft > 0 && !busy && Boolean(last?.dice) && now - last!.start < lingerMs(last!)
    // Nằm yên thì không ai xin vẽ: tự xin để tới giờ còn ẩn.
    if (resting) invalidate()
    const goal = lake.aloft && !busy && !resting ? 0 : 1
    if (seen.current.high !== lake.aloft) seen.current = { high: lake.aloft, k: goal, at: now }
    const s = seen.current
    if (s.k !== goal) {
      s.k = clamp(s.k + (Math.sign(goal - s.k) * Math.min(50, now - s.at)) / 260)
      moved()
      invalidate()
    }
    s.at = now
    table.current!.visible = lake.clear < 1 && s.k > 0
    table.current!.scale.setScalar(TRAY * Math.max(0.01, s.k * s.k * (3 - 2 * s.k)))
    const spot = diceSpot()
    table.current!.position.set(spot.x + Math.sin(t * 47) * 0.13 * power, lake.aloft + FLOOR + Math.abs(Math.sin(t * 23)) * 0.2 * power - 2 * sunk, spot.z + Math.sin(t * 39 + 1) * 0.1 * power)
    table.current!.rotation.set(Math.sin(t * 41) * 0.09 * power, Math.sin(t * 17) * 0.12 * power + 5 * sunk, Math.sin(t * 36 + 2) * 0.09 * power)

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
