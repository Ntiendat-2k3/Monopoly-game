import { memo, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  BackSide,
  CanvasTexture,
  Color,
  type Fog,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Float32BufferAttribute,
  Mesh,
  SRGBColorSpace,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type PerspectiveCamera,
} from 'three'
import { SKY_GLSL, shared } from '../board-v2/shared'
import { AHEAD, FRONT, pillarAt } from './flight'
import { TOWARD } from '../board-v2/holy'
import { look, mood } from './look'
import { CORNERS } from './isle'
import { sea, show, smooth } from './show'

const { sin, cos } = Math
const quiet = (o: { raycast: unknown }) => {
  o.raycast = () => {}
}
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

/* ---------- Vòm trời: có chân trời, có quầng sáng hắt ra từ phía cổng ---------- */
const sky = {
  uHoly: { value: 0 },
  uGlow: { value: 0 },
  uMist: { value: 0 },
  uAhead: { value: AHEAD },
  uTop: look.top,
  uMid: look.mid,
  uRay: look.ray,
  uStar: mood.star,
  uAnger: { value: 0 },
}
function dome() {
  const m = new Mesh(
    new SphereGeometry(1, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { ...shared, ...sky },
      vertexShader:
        'varying vec3 at; void main() { at = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position * 50.0, 1.0); p.z = p.w * 0.99999; gl_Position = p; }',
      fragmentShader: `varying vec3 at; uniform float uTime, uHoly, uGlow, uMist; uniform vec3 uAhead, uAir, uTop, uMid, uRay; uniform float uStar, uAnger; ${SKY_GLSL}
      void main() { vec3 d = normalize(at); float h = max(d.y, 0.0), to = max(dot(normalize(vec3(d.x, d.y * 0.8, d.z)), uAhead), 0.0);
        gl_FragColor = vec4(sky(vec3(d.x, abs(d.y), d.z), 1.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 c = mix(gl_FragColor.rgb, mix(vec3(0.62, 0.83, 0.97), vec3(0.16, 0.46, 0.84), smoothstep(0.02, 0.5, h)), 0.35);
        c = mix(c, mix(uMid, uTop, smoothstep(0.0, 0.55, h)), uHoly);
        // Sao đêm: mỗi ô vuông nhỏ trên vòm trời có thể có một chấm.
        vec2 g = vec2(atan(d.z, d.x) * 38.0, d.y * 46.0), cell = floor(g); float seed = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
        c += uStar * uHoly * step(0.8, seed) * smoothstep(0.16 + 0.1 * fract(seed * 91.0), 0.0, length(fract(g) - 0.5 + 0.3 * (vec2(fract(seed * 37.0), fract(seed * 59.0)) - 0.5))) * (0.55 + 0.45 * sin(uTime * 1.7 + seed * 90.0)) * smoothstep(0.03, 0.25, h) * vec3(0.95, 0.95, 1.0);
        c = mix(c, uAir, exp(-h * 9.0));
        vec3 ray = mix(vec3(1.0, 0.78, 0.42), uRay * 0.6, uHoly); c += ray * uGlow * (0.42 * pow(to, 60.0) + 0.22 * pow(to, 9.0)) * smoothstep(-0.01, 0.16, d.y);
        // Tia sáng xòe ra từ phía cổng.
        vec3 side = normalize(cross(uAhead, vec3(0.0, 1.0, 0.0))); float a = atan(d.y - 0.03, dot(d, side));
        c += ray * uGlow * 0.12 * pow(0.5 + 0.5 * sin(a * 23.0 + sin(a * 7.0) * 2.0 + uTime * 0.12), 3.0) * pow(to, 5.0) * smoothstep(-0.02, 0.1, d.y);
        gl_FragColor = vec4(mix(c, uAir, uMist * 0.9) * mix(vec3(1.0), vec3(0.62, 0.42, 0.46), uAnger), 1.0); }`,
    }),
  )
  m.frustumCulled = false
  // Vẽ sau mọi vật đục, ở độ sâu xa nhất: chỗ bị che thì khỏi tô. Đáy biển vẽ kế sau nên vẫn đè lên trời.
  m.renderOrder = 9.5
  quiet(m)
  return m
}

/* ---------- Mây cụm: từng cụm bồng đứng ở chỗ riêng, gần trôi nhanh, xa trôi chậm ---------- */
/** Bốn kiểu cụm mây, sáng ở trên, ngả lam ở dưới. */
function puffArt() {
  const S = 256,
    c = document.createElement('canvas')
  c.width = c.height = S * 2
  const g = c.getContext('2d')!
  for (let k = 0; k < 4; k++) {
    const t = document.createElement('canvas')
    t.width = t.height = S
    const p = t.getContext('2d')!,
      r = dice(77 + k * 991),
      balls: [number, number, number][] = []
    for (let j = 0; j < 46; j++) {
      const u = r() * 2 - 1,
        top = (1 - u * u) * (0.62 + 0.3 * sin(u * 5 + k * 2))
      balls.push([S / 2 + u * S * 0.36, S * 0.7 - r() * top * S * 0.46, S * (0.05 + 0.1 * r() * (1.1 - Math.abs(u)))])
    }
    balls.sort((a, b) => a[1] - b[1])
    for (const [x, y, q] of balls) {
      const e = p.createRadialGradient(x - q * 0.25, y - q * 0.45, 0, x, y, q * 1.25),
        high = 1 - Math.min(1, Math.max(0, (y - S * 0.25) / (S * 0.5))),
        v = Math.round(212 + 43 * high),
        w = Math.round(224 + 31 * high)
      e.addColorStop(0, `rgba(${Math.min(255, v + 10)},${Math.min(255, w + 6)},253,.8)`)
      e.addColorStop(0.55, `rgba(${v},${w},250,.6)`)
      e.addColorStop(1, `rgba(${v - 18},${w - 10},246,0)`)
      p.fillStyle = e
      p.beginPath()
      p.arc(x, y, q * 1.25, 0, 7)
      p.fill()
    }
    // Chân mây tan dần.
    p.globalCompositeOperation = 'destination-out'
    const f = p.createLinearGradient(0, S * 0.6, 0, S * 0.88)
    f.addColorStop(0, 'rgba(0,0,0,0)')
    f.addColorStop(1, 'rgba(0,0,0,1)')
    p.fillStyle = f
    p.fillRect(0, S * 0.6, S, S * 0.4)
    g.drawImage(t, (k % 2) * S, (k >> 1) * S)
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}
const NEAR = 95,
  DEEP = 330
/** `foot`: cụm mây ôm chân trụ số mấy. */
type Puff = {
  foot?: number
  spot?: [number, number, number]
  deep?: boolean
  l: number
  d: number
  y: number
  size: number
  kind: number
  gate: boolean
  high: number
}
function puffs() {
  const r = dice(4242),
    list: Puff[] = []
  for (let j = 0; j < 62; j++) {
    const l = (r() * 2 - 1) * 150,
      size = 15 + 20 * r()
    list.push({ l, d: r() * DEEP, y: -size * 0.12 - 1.5 - (Math.abs(l) < 26 ? 4.5 : 0), size, kind: j % 4, gate: false, high: 0 })
  }
  for (let j = 0; j < 26; j++) {
    const e = j % 2 ? 1 : -1
    list.push({ l: e * (46 + 95 * r()), d: r() * DEEP, y: 6 + 34 * r(), size: 20 + 26 * r(), kind: j % 4, gate: false, high: 1 })
  }
  for (let j = 0; j < 24; j++) {
    const u = (j / 23) * 2 - 1
    list.push({ l: u * 62 + (r() - 0.5) * 8, d: (r() - 0.4) * 30, y: -2 + 2.5 * r(), size: 17 + 13 * r(), kind: j % 4, gate: true, high: 0 })
  }
  pillarAt.forEach((_, i) => {
    for (let j = 0; j < 3; j++)
      list.push({
        foot: i,
        l: (j - 1) * 3.4 + r() - 0.5,
        d: j === 1 ? 2.6 : 1.2,
        y: 0.4 + 0.5 * r(),
        size: 4.6 + 1.6 * r(),
        kind: (i + j) % 4,
        gate: false,
        high: 0,
      })
  })
  // Mây đỡ các ô ở bốn góc vỡ, và hơi nước chỗ thác đâm qua tầng mây.
  for (const [sx, sz] of CORNERS) {
    for (const [x, z, size, y] of [
      [8.3, 7.0, 1.4, -0.62],
      [7.0, 8.3, 1.4, -0.62],
      [7.7, 7.7, 1.6, -0.95],
      [8.2, 8.2, 1.25, -0.6],
      [5.2, 7.5, 1.3, -0.66],
      [7.5, 5.2, 1.3, -0.66],
      [6.0, 7.9, 1.1, -0.62],
      [7.9, 6.0, 1.1, -0.62],
    ] as const)
      list.push({ spot: [sx * x, y, sz * z], l: 0, d: 0, y: 0, size, kind: Math.floor(r() * 4), gate: false, high: 2 })
    for (const e of [-1, 1])
      list.push({
        spot: [sx * 5.6 + e * 2.1, 0.2, sz * 5.6 + 0.6],
        deep: true,
        l: 0,
        d: 0,
        y: 0,
        size: 2.6 + r(),
        kind: Math.floor(r() * 4),
        gate: false,
        high: 0,
      })
  }
  const n = list.length,
    g = new InstancedBufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.instanceCount = n
  const at = new InstancedBufferAttribute(new Float32Array(n * 4), 4),
    kind = new InstancedBufferAttribute(new Float32Array(n * 2), 2)
  g.setAttribute('aAt', at)
  g.setAttribute('aKind', kind)
  const own = {
    tPuff: { value: puffArt() },
    uPuff: { value: 0 },
    uHoly: sky.uHoly,
    uMist: sky.uMist,
    uPuffLow: look.puffLow,
    uPuffHigh: look.puffHigh,
    uAnger: sky.uAnger,
  }
  const m = new Mesh(
    g,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...shared, ...own },
      vertexShader: `attribute vec4 aAt; attribute vec2 aKind; uniform float uNear, uReachAir; varying vec2 vUv; varying float vA, vFar, vNear;
      void main() { vec4 c = viewMatrix * vec4(aAt.xyz, 1.0); float k = mod(aKind.x, 4.0), flip = aKind.x > 3.5 ? -1.0 : 1.0;
        vUv = (vec2(mod(k, 2.0), 1.0 - floor(k / 2.0)) + vec2(position.x * flip, position.y) * 0.485 + 0.5) * 0.5;
        vNear = step(1.5, aKind.y);
        // Sát mắt thì tan ra, khỏi đập vào mặt.
        vA = aAt.w < 0.01 ? 0.0 : aKind.y > 1.5 ? 1.0 : aKind.y > 0.5 ? smoothstep(34.0, 66.0, -c.z) : smoothstep(9.0, 30.0, -c.z) * smoothstep(0.6, 3.6, aAt.w);
        float far = clamp((-c.z - uNear) / uReachAir, 0.0, 1.0); vFar = 1.0 - (1.0 - far) * (1.0 - far);
        gl_Position = projectionMatrix * (c + vec4(position.x * aAt.w, position.y * aAt.w * 0.8, 0.0, 0.0)); }`,
      fragmentShader: `varying vec2 vUv; varying float vA, vFar, vNear; uniform sampler2D tPuff; uniform float uPuff, uHoly, uAnger; uniform vec3 uAir, uPuffLow, uPuffHigh;
      void main() { vec4 t = texture2D(tPuff, vUv); if (t.a < 0.01) discard; gl_FragColor = vec4(t.rgb, 1.0);
        #include <colorspace_fragment>
        float lum = gl_FragColor.b; vec3 c = mix(gl_FragColor.rgb, mix(uPuffLow, uPuffHigh, smoothstep(0.84, 0.99, gl_FragColor.r)) * (1.0 + 0.45 * vNear), uHoly) * mix(vec3(1.0), vec3(0.62, 0.42, 0.46), uAnger);
        gl_FragColor = vec4(mix(c, uAir, vFar * 0.85), t.a * vA * uPuff * 0.96); }`,
    }),
  )
  m.frustumCulled = false
  m.renderOrder = 9
  quiet(m)
  const order = list.map((p, i) => ({ p, i, x: 0, y: 0, z: 0, far: 0 })),
    eye = new Vector3(),
    side = new Vector3(-TOWARD.z, 0, TOWARD.x)
  const place = (camera: PerspectiveCamera, time: number) => {
    camera.getWorldDirection(eye)
    for (const o of order) {
      const { p } = o,
        d = p.gate ? show.gate + p.d : NEAR - ((((NEAR - p.d - show.way - time * 0.5) % DEEP) + DEEP) % DEEP)
      o.x = TOWARD.x * d + side.x * p.l
      o.z = TOWARD.z * d + side.z * p.l
      o.y = show.cloud + p.y
      o.far = (o.x - camera.position.x) * eye.x + (o.y - camera.position.y) * eye.y + (o.z - camera.position.z) * eye.z
    }
    for (const o of order)
      if (o.p.foot !== undefined) {
        const c = pillarAt[o.p.foot]!
        o.x = c.x + sin(FRONT) * o.p.l + cos(FRONT) * o.p.d
        o.z = c.z - cos(FRONT) * o.p.l + sin(FRONT) * o.p.d
        o.far = (o.x - camera.position.x) * eye.x + (o.y - camera.position.y) * eye.y + (o.z - camera.position.z) * eye.z
      }
    for (const o of order)
      if (o.p.spot) {
        const [x, y, z] = o.p.spot,
          k = o.p.deep ? 1 : show.vo
        o.x = x * k
        o.y = o.p.deep ? show.cloud + y : y + 0.05 * sin(time * 1.1)
        o.z = z * k
        o.far = (o.x - camera.position.x) * eye.x + (o.y - camera.position.y) * eye.y + (o.z - camera.position.z) * eye.z
      }
    order.sort((a, b) => b.far - a.far)
    order.forEach((o, k) => {
      at.setXYZW(
        k,
        o.x,
        o.y,
        o.z,
        o.p.spot ? o.p.size * smooth(0.25, 0.9, show.vo) : o.p.foot === undefined ? o.p.size : o.p.size * smooth(0.05, 0.5, show.pillars),
      )
      kind.setXY(k, o.p.kind + (o.i % 3 ? 4 : 0), o.p.high)
    })
    at.needsUpdate = kind.needsUpdate = true
  }
  return { m, own, place }
}

/** Màu không khí ở chân trời: ngoài biển, rồi trên trời thánh quang. */
const DAY = [0.71, 0.85, 0.94]
const air = new Color()
export const Air = memo(function Air() {
  const [d] = useState(dome),
    [p] = useState(puffs),
    scene = useThree((s) => s.scene)
  useFrame(({ camera }) => {
    const dist = (camera.userData.far as number) ?? 200,
      // Sương do `Stage` gắn sẵn.
      fog = scene.fog as Fog | null,
      m = show.mist
    if (!fog) return
    sky.uHoly.value = show.holy
    sky.uGlow.value = 0.8 * smooth(4.5, 8, show.phase === 'yen' ? 0 : show.t) * (1 - 0.45 * smooth(16, 21, show.t))
    sky.uMist.value = m
    const { x: hx, y: hy, z: hz } = look.air.value
    sky.uAnger.value = show.anger
    air.setRGB(...(DAY.map((x, i) => (x + ([hx, hy, hz][i]! - x) * show.holy) * (1 - show.anger * [0.38, 0.58, 0.54][i]!)) as [number, number, number]))
    sea.uAir.value.copy(air)
    fog.color.setRGB(air.r, air.g, air.b, SRGBColorSpace)
    sea.uNear.value = fog.near = dist + 25 - 20 * m
    sea.uReachAir.value = 950 - 800 * m
    fog.far = fog.near + 950 - 800 * m
    p.own.uPuff.value = show.phase === 'yen' ? 0 : smooth(4, 6.5, show.t)
    p.m.visible = p.own.uPuff.value > 0
    if (p.m.visible) p.place(camera as PerspectiveCamera, shared.uTime.value)
  }, -1)
  return (
    <>
      <primitive object={d} />
      <primitive object={p.m} />
    </>
  )
})
