import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { MathUtils, Vector3, type Camera, type OrthographicCamera, type PerspectiveCamera as Lens } from 'three'
import type { Isle } from '@benden/rules'
import type { BackdropProps } from '../board/Frame'
import { DICE_SPOT, NEST_SPOT } from '../board/layout'
import { lake } from '../board/lake'
import { eyeFor, shotFor } from '../board/View'
import { AHEAD, FRONT, VIEWER } from './flight'
import { glide } from './glide'
import { kid } from './kid'
import { show, smooth } from './show'

/*
 * Lúc chơi thì ống kính hẹp, gần như không phối cảnh, khung hình giống hệt máy của bàn (`View`). Lúc diễn thì mở ống kính rộng và hạ thấp
 * xuống: vật gần to, vật xa nhỏ, thấy chân trời.
 */

/** Nhìn từ hướng nào, vào đâu, thấy trọn khoảng cao bao nhiêu, ống kính mở bao nhiêu độ, lệch khung bao nhiêu điểm ảnh. */
type Shot = { eye: Vector3; at: Vector3; size: number; fov: number; x: number; y: number }
type Orbit = ComponentRef<typeof OrbitControls>
const D = Math.PI / 180
const NARROW = 12
const V = (x: number, y: number, z: number) => new Vector3(x, y, z)
const from = (azimuth: number, up: number) => V(Math.cos(azimuth) * Math.cos(up), Math.sin(up), Math.sin(azimuth) * Math.cos(up))
const make = (eye: Vector3, at: Vector3, wide: number, high: number, fov: number, w: number, h: number): Shot => ({ eye, at, size: Math.max(high, (wide * h) / w), fov, x: 0, y: 0 })
const mix = MathUtils.lerp
const blend = (a: Shot, b: Shot, k: number): Shot => ({ eye: a.eye.clone().lerp(b.eye, k).normalize(), at: a.at.clone().lerp(b.at, k), size: mix(a.size, b.size, k), fov: mix(a.fov, b.fov, k), x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) })
const away = (s: Shot) => s.size / (2 * Math.tan((s.fov * D) / 2))

/** Khung hình của bàn cho `focus`, đổi sang ống kính hẹp. */
function play(focus: number | null, w: number, h: number): Shot {
  const spot = focus === NEST_SPOT ? null : focus
  const s = shotFor(w, h, spot)
  return { eye: V(...eyeFor(w, h, spot)).normalize(), at: V(s.x, spot === DICE_SPOT ? lake.aloft : 0, s.z), size: h / s.zoom, fov: NARROW, x: s.shiftX, y: s.shiftY }
}
/** Các mốc máy quay lúc bay lên: giờ, lệch phương vị, ngẩng (độ), nhìn tới trước đảo bao xa, cao bao nhiêu, rộng, cao. */
const FILM = [[0, 14, 34, 0, 1, 31, 30], [4.2, 20, 18, 2, 6, 34, 32], [6.2, 11, 12, 5, 8.5, 35, 34], [8, 5, 11, 7, 9.5, 36, 36], [11.6, -7, 15, 9, 8, 38, 36], [14, -4, 14, 8, 7, 38, 36], [17, 3, 8, 6, 7, 38, 36], [19.8, 26, 23, 0, 4, 42, 38]] as const
function film(t: number, w: number, h: number): Shot {
  const k = (j: 1 | 2 | 3 | 4 | 5 | 6) => glide(FILM.map((r) => [r[0], r[j]] as const), t)
  return make(from(VIEWER + k(1) * D, k(2) * D), AHEAD.clone().multiplyScalar(k(3)).setY(k(4)), k(5), k(6) * (w < h ? 1 : 1.22), w < h ? 56 : 42, w, h)
}
/** Cả đảo, chín trụ và rồng đang bay; quanh ổ trứng; nghiêng xuống mặt bàn xem rồng con. */
const wide = (w: number, h: number) => (w < h ? make(from(FRONT, 24 * D), V(0.2, 1.8, -1), 40, 34, 54, w, h) : make(from(FRONT, 23 * D), V(0, -0.6, 0), 50, 38, 40, w, h))
const close = (w: number, h: number) => make(from(FRONT - 4 * D, 20 * D), V(0, 2, 0), 9.5, 9.5, 40, w, h)
const lean = (w: number, h: number) => make(from(FRONT, 33 * D), V(0, 1.1, 0.4), w < h ? 19 : 25, 15.5, 40, w, h)
const HATCH = [[0, 0], [1.3, 1], [1.9, 1], [2.7, 0], [4, 0], [4.8, 0.92], [6.9, 0.92], [8.9, 0]] as const
/** Bay từ góc này sang góc kia, giây. */
const FLY = 0.8
const EASE = 1.1

/** Máy của bàn lúc sắp nhường chỗ: máy phối cảnh bắt đầu từ đúng khung đó. */
function taken(camera: Camera, target: Vector3 | undefined, h: number): Shot | null {
  const ortho = camera as OrthographicCamera
  if (!ortho.isOrthographicCamera || !target || show.phase === 'troi') return null
  const { view } = ortho
  return { eye: ortho.position.clone().sub(target).normalize(), at: target.clone(), size: h / ortho.zoom, fov: NARROW, x: -(view?.offsetX ?? 0), y: -(view?.offsetY ?? 0) }
}

export function SkyView({ view: { fitKey, focus, onZoom }, isle, still }: { view: BackdropProps['view']; isle: Isle; still: boolean }) {
  const get = useThree((s) => s.get)
  const invalidate = useThree((s) => s.invalidate)
  const { width: w, height: h } = useThree((s) => s.size)
  const [start] = useState(() => {
    const s = get()
    return taken(s.camera, (s.controls as Orbit | null)?.target, h)
  })
  const cam = useRef<Lens>(null)
  const orbit = useRef<Orbit>(null)
  const now = useRef<Shot | null>(start)
  const fly = useRef<{ t: number; from: Shot } | null>(null)
  /** Người chơi đã tự xoay: giữ nguyên tới khi có việc kế tiếp hay bấm nút. */
  const hands = useRef(false)
  /** Đang lùi ra xem cả đảo, nghiêng xuống xem rồng con tới đâu */
  const step = useRef({ wide: 0, lean: 0 })

  useEffect(() => {
    const c = cam.current
    const o = orbit.current
    if (hands.current && c && o && now.current) {
      const eye = c.position.clone().sub(o.target)
      now.current = { ...now.current, at: o.target.clone(), size: 2 * eye.length() * Math.tan((c.fov * D) / 2), eye: eye.normalize() }
    }
    if (now.current && show.phase === 'troi') fly.current = { t: still ? 1 : 0, from: now.current }
    hands.current = false
    invalidate()
  }, [fitKey, focus, isle, w, h, still, invalidate])

  useFrame((_, tick) => {
    const [c, o] = [cam.current, orbit.current]
    if (!c || !o) return
    const dt = Math.min(tick, 0.05)
    const len = show.phase === 'len'
    const goal = { wide: Number(show.flight !== ''), lean: Number(kid.feed > 0 || kid.perch > 0) }
    let moving = len || kid.no > 0 || fly.current !== null
    for (const k of ['wide', 'lean'] as const) {
      const gap = goal[k] - step.current[k]
      if (gap) step.current[k] = Math.abs(gap) < 0.04 ? goal[k] : step.current[k] + (Math.sign(gap) * dt) / EASE
      moving ||= gap !== 0
    }
    if (!hands.current) {
      const t = show.t
      let to = play(focus, w, h)
      if (len) to = t < 5 && start ? blend(start, film(t, w, h), smooth(0.4, 4.6, t)) : blend(film(t, w, h), play(null, w, h), smooth(18.6, 24, t))
      else if (kid.no > 0) to = blend(blend(to, wide(w, h), smooth(0, 1.2, kid.no) * (1 - smooth(7.2, 8.9, kid.no))), close(w, h), glide(HATCH, kid.no))
      else {
        if (step.current.lean > 0) to = blend(to, lean(w, h), smooth(0, 1, step.current.lean))
        if (step.current.wide > 0) to = blend(to, wide(w, h), smooth(0, 1, step.current.wide))
      }
      const f = fly.current
      if (f) {
        f.t = Math.min(1, f.t + dt / FLY)
        to = blend(f.from, to, smooth(0, 1, f.t))
        if (f.t >= 1) fly.current = null
      }
      now.current = to
      c.fov = to.fov
      o.maxPolarAngle = Math.PI / 1.9
      o.target.copy(to.at)
      c.position.copy(to.at).addScaledVector(to.eye, away(to))
      const damping = o.enableDamping
      o.enableDamping = false
      o.update()
      o.enableDamping = damping
    }
    const far = c.position.distanceTo(o.target)
    c.userData.far = far
    c.near = Math.max(1, far * 0.05)
    c.far = 3200
    const s = performance.now() / 1000
    const shake = still ? 0 : show.quake * Math.min(w, h) * 0.012
    c.zoom = 1
    c.setViewOffset(w, h, Math.sin(s * 71) * shake - (now.current?.x ?? 0), Math.sin(s * 57) * shake - (now.current?.y ?? 0), w, h)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    // Nhãn và quân đọc `zoom` là số điểm ảnh trên một đơn vị; ma trận đã tính xong nên ghi vào đây không đổi hình.
    const zoom = h / (2 * far * Math.tan((c.fov * D) / 2))
    if (Math.abs(zoom - (c.userData.zoom ?? 0)) > 0.01) onZoom((c.userData.zoom = zoom))
    c.zoom = zoom
    if (moving) invalidate()
  }, -2)

  return (
    <>
      <PerspectiveCamera ref={cam} makeDefault fov={NARROW} near={5} far={3200} position={[0, 200, 82]} />
      <OrbitControls
        ref={orbit}
        makeDefault
        maxPolarAngle={Math.PI / 2.1}
        minDistance={9}
        maxDistance={330}
        enableDamping={!still}
        onStart={() => {
          hands.current = true
          fly.current = null
          if (orbit.current) orbit.current.maxPolarAngle = Math.PI / 2.1
        }}
      />
    </>
  )
}
