import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Vector3, type OrthographicCamera } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js'
import { DICE_SPOT, LIGHTHOUSE_SPOT, tilePlacement } from './layout'
import { EYE } from './look'

const FLY_MS = 650

type Eye = readonly [number, number, number]
type Shot = { x: number; z: number; zoom: number; shiftX: number; shiftY: number }

/** Màn dọc nhìn thẳng khi thấy cả bàn: cạnh bàn song song bề ngang nên bàn to hơn hẳn hình thoi (CN-25/AC-11). */
const FRONT: Eye = [0, 34, 14]
const eyeFor = (width: number, height: number, tile: number | null): Eye => (width < height && tile === null ? FRONT : EYE)

/** Góc máy cho khung cỡ này: cả bàn, đĩa xúc xắc, hoặc một ô (điện thoại dọc). Số lấy từ bản mẫu 390 × 844 và 1440 × 900. */
function shotFor(width: number, height: number, tile: number | null): Shot {
  if (tile === DICE_SPOT) return { x: 0, z: 0, zoom: Math.min(width / 6.1, height / 13), shiftX: 0, shiftY: -height * 0.083 }
  if (tile === LIGHTHOUSE_SPOT) return { x: -7.1, z: -7.4, zoom: Math.min(width / 7.4, height / 9.5), shiftX: 0, shiftY: height * 0.02 }
  if (tile !== null) {
    const p = tilePlacement(tile)
    // Ngắm lệch vào tâm bàn một chút cho thấy cả phần giữa.
    return { x: p.x * 0.9, z: p.z * 0.9, zoom: Math.min(width / 4.43, height / 8), shiftX: 0, shiftY: -height * 0.047 }
  }
  if (width < height) return { x: 0, z: 0, zoom: Math.min(width / 13, height / 18), shiftX: 0, shiftY: -height * 0.0355 }
  return { x: 0, z: 0, zoom: Math.min(width / 24, height / 15), shiftX: -width * 0.132, shiftY: height * 0.011 }
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const from = new Vector3()

/**
 * Góc nhìn: bay tới ô `focus` hay về toàn bàn (YC-55). Người chơi đã tự xoay thì giữ nguyên tới khi có việc kế tiếp
 * hoặc bấm nút (`fitKey`).
 */
export function View({ fitKey, focus, reduced, onZoom }: { fitKey: number; focus: number | null; reduced: boolean; onZoom: (zoom: number) => void }) {
  const camera = useThree((s) => s.camera) as OrthographicCamera
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const invalidate = useThree((s) => s.invalidate)
  const touched = useRef(false)
  const last = useRef<{ fitKey: number; focus: number | null; width: number; height: number } | null>(null)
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
    const asked = !before || before.fitKey !== fitKey || before.focus !== focus
    const resized = !before || before.width !== width || before.height !== height
    last.current = { fitKey, focus, width, height }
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
  }, [fitKey, focus, width, height, camera, controls, invalidate, reduced])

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
      minZoom={16}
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
