import { useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import { PerspectiveCamera as Eye, type PerspectiveCamera as Lens, type Vector3 } from 'three'
import type { BackdropProps } from '../board/Frame'
import { BEND, BEND_Z, ROAD_Z, TIP_Z, TILE_DEPTH } from '../board/layout'
import { D, NARROW, V, away, blend, from, play, taken, type Shot } from '../board/lens'
import { lake } from '../board/lake'
import { smooth } from './matter'
import { HALL_Z } from './homes'
import { LONG, scene, since } from './show'

const { PI, cos, sin, tan, max, min, abs } = Math
const FRONT = PI / 2
const RIM = BEND + TILE_DEPTH + 0.25

const trial = new Eye()
/** Tìm chỗ đứng để mọi điểm cần thấy nằm vừa khung hình. `fill`: chiếm bao nhiêu phần bề ngang, bề cao. */
function fit(eye: Vector3, points: readonly Vector3[], fov: number, w: number, h: number, fill: readonly [number, number] = [0.98, 0.97]): Shot {
  const at = V(0, 0, 0)
  for (const p of points) at.addScaledVector(p, 1 / points.length)
  let far = 40
  Object.assign(trial, { fov, aspect: w / h, near: 0.1, far: 900 })
  trial.updateProjectionMatrix()
  const [p, right, up] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)]
  const half = tan((fov * D) / 2)
  for (let i = 0; i < 26; i++) {
    trial.position.copy(at).addScaledVector(eye, far)
    trial.lookAt(at)
    trial.updateMatrixWorld()
    const box = [9, -9, 9, -9] as [number, number, number, number]
    for (const q of points) {
      p.copy(q).project(trial)
      box[0] = min(box[0], p.x)
      box[1] = max(box[1], p.x)
      box[2] = min(box[2], p.y)
      box[3] = max(box[3], p.y)
    }
    right.setFromMatrixColumn(trial.matrixWorld, 0)
    up.setFromMatrixColumn(trial.matrixWorld, 1)
    at.addScaledVector(right, (box[0] + box[1]) * 0.4 * half * far * (w / h)).addScaledVector(up, (box[2] + box[3]) * 0.4 * half * far)
    far *= 1 + (max((box[1] - box[0]) / 2 / fill[0], (box[3] - box[2]) / 2 / fill[1]) - 1) * 0.8
  }
  return { eye: eye.clone(), at, size: 2 * far * half, fov, x: 0, y: 0 }
}
const box = (x: number, y0: number, y1: number, z0: number, z1: number) => [-x, x].flatMap((a) => [y0, y1].flatMap((b) => [z0, z1].map((c) => V(a, b, c))))
const BOTTOM = Array.from({ length: 9 }, (_, i) => V(RIM * cos((i / 8) * PI), 0, BEND_Z + RIM * sin((i / 8) * PI)))
/** Cả bàn, đình và khoảng trời trên nóc đình; giao thừa thì ngẩng lên xem pháo hoa. */
const whole = (w: number, h: number, sky: number) =>
  w < h
    ? fit(from(FRONT, 24 * D), [...BOTTOM, ...box(6.3, 0, 0, TIP_Z, TIP_Z + 0.1), ...box(3, 13.4, 13.6 + sky, HALL_Z, HALL_Z)], 54, w, h)
    : fit(from(FRONT, 19 * D), [...BOTTOM, ...box(9, 0, 0, TIP_Z, TIP_Z + 0.1), ...box(8, 10.6, 11 + sky * 0.8, HALL_Z, HALL_Z)], 42, w, h)
/** Bàn vuông vừa đặt xuống sân, sắp mở ra. */
const square = (w: number, h: number) => fit(from(FRONT - 0.12, (w < h ? 52 : 40) * D), [...box(6.4, 0, 2, -6.4, 6.4), V(0, 0, ROAD_Z[0])], 32, w, h, [0.94, 0.9])

/** Máy quay của ba cảnh lớn. Hết cảnh thì khung hình về trùng với máy của bàn rồi mới trả lại. */
export function Film({ view: { onZoom } }: { view: BackdropProps['view'] }) {
  const get = useThree((s) => s.get)
  const { width: w, height: h } = useThree((s) => s.size)
  const [start] = useState(() => {
    const s = get()
    return taken(s.camera, (s.controls as { target?: Vector3 } | null)?.target, h)
  })
  const cam = useRef<Lens>(null)
  const shots = useRef<{ w: number; h: number; whole: Shot; high: Shot; square: Shot } | null>(null)

  useFrame(() => {
    const c = cam.current
    if (!c || scene.kind === '') return
    if (shots.current?.w !== w || shots.current.h !== h) shots.current = { w, h, whole: whole(w, h, 0), high: whole(w, h, 8), square: square(w, h) }
    const { whole: wide, high, square: near } = shots.current
    const t = since(scene.start)
    const home = () => play(null, w, h)
    let shot: Shot
    if (scene.kind === 'feast') shot = blend(blend(near, wide, smooth(3.6, 6.6, t)), home(), smooth(7.5, 8.9, t))
    else {
      const [turn, back] = scene.kind === 'lanterns' ? [1.8, 4.7] : [2, 7]
      shot = blend(blend(start ?? home(), scene.kind === 'lanterns' ? wide : high, smooth(0.1, turn, t)), home(), smooth(back, LONG[scene.kind] - 0.1, t))
    }
    const far = away(shot)
    c.position.copy(shot.at).addScaledVector(shot.eye, far)
    c.lookAt(shot.at)
    c.fov = shot.fov
    c.near = max(1, far * 0.05)
    c.far = 900
    c.userData.far = far
    const s = performance.now() / 1000
    const shake = lake.quake * min(w, h) * 0.012
    c.zoom = 1
    c.setViewOffset(w, h, sin(s * 71) * shake - shot.x, sin(s * 57) * shake - shot.y, w, h)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    // Nhãn và quân đọc `zoom` là số điểm ảnh trên một đơn vị; ma trận đã tính xong nên ghi vào đây không đổi hình.
    const zoom = h / shot.size
    if (abs(zoom - (c.userData.zoom ?? 0)) > 0.01) onZoom((c.userData.zoom = zoom))
    c.zoom = zoom
  }, -2)

  return <PerspectiveCamera ref={cam} makeDefault fov={NARROW} near={5} far={900} position={[0, 60, 60]} />
}
