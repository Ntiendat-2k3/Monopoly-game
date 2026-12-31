import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Vector3, type OrthographicCamera } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Isle } from '@benden/rules'
import { CORNER_DRIFT, DICE_SPOT, GAP, LAKE_SPOT, LIFT_SPOT, NEST_SPOT, LIGHTHOUSE_SPOT, SINK_SPOT, diceSpot, isTurned, placeNow, split } from './layout'
import { lake } from './lake'
import { EYE } from './look'

const FLY_MS = 650

type Eye = readonly [number, number, number]
type Shot = { x: number; z: number; zoom: number; shiftX: number; shiftY: number }

/** Màn dọc nhìn thẳng khi thấy cả bàn: cạnh bàn song song bề ngang nên bàn to hơn hẳn hình thoi (CN-25/AC-11). */
const FRONT: Eye = [0, 34, 14]
/** Rồng trồi lên giữa hồ: máy hạ thấp cho thấy hết chiều cao. */
const LOW: Eye = [8, 17, 24]
/** Đứng xa và hạ thấp: thấy cả đảo lẫn con rồng trên trời (CN-39). */
const FAR: Eye = [13, 17, 24]
/** Bàn chữ U (CN-42): đứng phía đáy nhìn về đình, thấp hơn bàn vuông cho thấy mái; màn ngang thì chếch sang bên cho bàn trải ra. */
const TET_FRONT: Eye = [0, 23, 23]
const TET_SIDE: Eye = [10, 23, 23]
/** Nhìn gần một ô của bàn chữ U: xoay một nửa theo hướng của ô, về phía đọc được chữ. */
const tetEye = (tile: number): Eye => {
  const yaw = isTurned(tile) ? Math.PI / 4 : placeNow(tile).rotation / 2
  return [26 * Math.sin(yaw), 22, 26 * Math.cos(yaw)]
}
const eyeOnTet = (width: number, height: number, tile: number | null): Eye => (width >= height ? TET_SIDE : tile === null ? TET_FRONT : tile >= 0 ? tetEye(tile) : EYE)
export const eyeFor = (width: number, height: number, tile: number | null): Eye => (split.tet ? eyeOnTet(width, height, tile) : tile === LAKE_SPOT ? LOW : tile === SINK_SPOT || tile === LIFT_SPOT || tile === NEST_SPOT ? FAR : width < height && tile === null ? FRONT : EYE)

/** Góc máy cho khung cỡ này: cả bàn, đĩa xúc xắc, hoặc một ô (màn ngang chỉ phóng nhẹ). Số lấy từ bản mẫu 390 × 844 và 1440 × 900. */
export function shotFor(width: number, height: number, tile: number | null): Shot {
  if (tile === DICE_SPOT) return { ...diceSpot(), zoom: Math.min(width / 6.1, height / 13), shiftX: 0, shiftY: -height * 0.083 }
  if (tile === LAKE_SPOT)
    return width < height
      ? { x: 0, z: 0, zoom: Math.min(width / 7.9, height / 14), shiftX: 0, shiftY: height * 0.1 }
      : { x: 0, z: 0, zoom: Math.min(width / 13, height / 9.8), shiftX: -width * 0.1, shiftY: height * 0.25 }
  if (tile === NEST_SPOT) return { x: 0, z: 0, zoom: Math.min(width / 13, height / 12), shiftX: 0, shiftY: 0 }
  if (tile === SINK_SPOT || tile === LIFT_SPOT) return { x: 0, z: 0, zoom: Math.min(width / (width < height ? 25 : 33), height / 26), shiftX: 0, shiftY: height * 0.06 }
  // Đảo vỡ thì hải đăng dạt theo mảnh của nó.
  const drift = split.rafts ? 0 : split.on ? GAP : split.sky ? CORNER_DRIFT : 0
  if (tile === LIGHTHOUSE_SPOT) return { x: -7.1 - drift, z: -7.4 - drift, zoom: Math.min(width / 7.4, height / 9.5), shiftX: 0, shiftY: height * 0.02 }
  if (tile !== null) {
    const p = placeNow(tile)
    if (width >= height) {
      const board = shotFor(width, height, null)
      return { ...board, x: p.x * 0.8, z: p.z * 0.8, zoom: board.zoom * 1.8 }
    }
    // Ngắm lệch vào tâm bàn một chút cho thấy cả phần giữa.
    return { x: p.x * 0.9, z: p.z * 0.9, zoom: Math.min(width / 4.43, height / 8), shiftX: 0, shiftY: -height * 0.047 }
  }
  // Bàn chữ U dài theo chiều dọc: giữa bàn ở gần mâm xúc xắc.
  if (split.tet) return width < height ? { x: 0, z: 0.6, zoom: Math.min(width / 12.7, height / 26), shiftX: 0, shiftY: height * 0.03 } : { x: 0, z: 0.4, zoom: Math.min(width / 27, height / 18.6), shiftX: -width * 0.1, shiftY: height * 0.01 }
  // Bốn mảnh dạt ra (hay tám bè đậu ngoài mép) thì bàn rộng hơn.
  if (width < height) return { x: 0, z: 0, zoom: Math.min(width / (split.sky ? 16.6 : !split.on ? 13 : split.rafts ? 16.6 : 15), height / (split.on || split.sky ? 20 : 18)), shiftX: 0, shiftY: -height * 0.0355 }
  // Ô mây ở bốn góc nằm ngoài đảo: lùi thêm và nhích sang phải cho ô 10 khỏi chạm mép trái.
  return { x: 0, z: 0, zoom: Math.min(width / (split.sky ? 25 : 24), height / (split.sky ? 17.2 : split.on ? 16.6 : 15)), shiftX: -width * (split.sky ? 0.07 : 0.132), shiftY: height * 0.011 }
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const from = new Vector3()

/**
 * Góc nhìn: bay tới ô `focus` hay về toàn bàn (YC-55). Người chơi đã tự xoay thì giữ nguyên tới khi có việc kế tiếp
 * hoặc bấm nút (`fitKey`).
 */
export function View({ fitKey, focus, isle, reduced, onZoom }: { /** Đảo vỡ hay đảo bay thì bàn rộng hơn */ isle: Isle; fitKey: number; focus: number | null; reduced: boolean; onZoom: (zoom: number) => void }) {
  const camera = useThree((s) => s.camera) as OrthographicCamera
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const invalidate = useThree((s) => s.invalidate)
  const touched = useRef(false)
  const last = useRef<{ fitKey: number; focus: number | null; isle: Isle; width: number; height: number } | null>(null)
  const now = useRef<Shot | null>(null)
  const fly = useRef<{ from: Shot; eye: Vector3; to: Shot; toEye: Eye; start: number } | null>(null)

  const apply = (shot: Shot, eye: Vector3) => {
    now.current = shot
    camera.zoom = shot.zoom
    camera.setViewOffset(width, height, -shot.shiftX, -shot.shiftY, width, height)
    controls!.target.set(shot.x, 0, shot.z)
    camera.position.copy(controls!.target).add(eye)
    camera.updateProjectionMatrix()
    // Tắt quán tính khi đặt máy, không thì phần xoay còn dư kéo bàn trôi tiếp.
    const damping = controls!.enableDamping
    controls!.enableDamping = false
    controls!.update()
    controls!.enableDamping = damping
    onZoom(shot.zoom)
  }

  useEffect(() => {
    if (!controls || !width || !height) return
    const before = last.current
    const asked = !before || before.fitKey !== fitKey || before.focus !== focus || before.isle !== isle
    const resized = !before || before.width !== width || before.height !== height
    last.current = { fitKey, focus, isle, width, height }
    if (asked) touched.current = false
    if (touched.current) {
      // Đổi cỡ khung mà người chơi đang tự ngắm: giữ hướng, chỉ sửa phần lệch theo khung mới.
      const shift = shotFor(width, height, focus)
      camera.setViewOffset(width, height, -shift.shiftX, -shift.shiftY, width, height)
      invalidate()
      return
    }
    const to = shotFor(width, height, focus)
    const toEye = eyeFor(width, height, focus)
    if (!now.current || reduced || resized) {
      fly.current = null
      apply(to, from.set(...toEye))
    } else {
      fly.current = {
        from: { ...now.current, x: controls.target.x, z: controls.target.z, zoom: camera.zoom },
        eye: camera.position.clone().sub(controls.target),
        to,
        toEye,
        start: performance.now(),
      }
    }
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, focus, isle, width, height, camera, controls, invalidate, reduced])

  // Rồng phá nước, gầm: rung màn hình. Chỉ lệch khung nhìn, không đụng hướng máy người chơi đang ngắm.
  const shaken = useRef(false)
  useFrame(() => {
    const shot = now.current
    if (!shot || (lake.quake < 0.01 && !shaken.current)) return
    shaken.current = lake.quake >= 0.01
    const [t, reach] = [performance.now() / 1000, lake.quake * Math.min(width, height) * 0.022]
    const [dx, dy] = shaken.current ? [Math.sin(t * 71) * reach, Math.sin(t * 57 + 1) * reach] : [0, 0]
    camera.setViewOffset(width, height, -shot.shiftX + dx, -shot.shiftY + dy, width, height)
  }, -1)

  // Ưu tiên -2: máy đứng yên chỗ trước khi quân quay mặt theo và nhãn tính chỗ.
  useFrame(() => {
    const f = fly.current
    if (!f || !controls) return
    const t = Math.min(1, (performance.now() - f.start) / FLY_MS)
    const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
    const eye = from.copy(f.eye).lerp(new Vector3(...f.toEye), e)
    apply(
      {
        x: lerp(f.from.x, f.to.x, e),
        z: lerp(f.from.z, f.to.z, e),
        zoom: lerp(f.from.zoom, f.to.zoom, e),
        shiftX: lerp(f.from.shiftX, f.to.shiftX, e),
        shiftY: lerp(f.from.shiftY, f.to.shiftY, e),
      },
      eye,
    )
    if (t >= 1) fly.current = null
    else invalidate()
  }, -2)

  return (
    <OrbitControls
      makeDefault
      maxPolarAngle={Math.PI / 2.4}
      minZoom={12}
      maxZoom={320}
      enableDamping={!reduced}
      onStart={() => {
        touched.current = true
        fly.current = null
      }}
      onChange={() => onZoom(camera.zoom)}
    />
  )
}
