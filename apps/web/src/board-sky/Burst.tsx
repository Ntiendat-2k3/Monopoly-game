import { memo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  NormalBlending,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from 'three'
import { shared } from '../board-v2/shared'
import { K, pillarAt, pillarPlace } from './flight'
import { boom } from './kid'
import { N, show } from './show'

/* Lửa của chín rồng trụ, và ánh sáng lúc trứng nở hay rồng con biến hóa. */
const PER = 84,
  quad = () => {
    const g = new InstancedBufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    return g
  }
function flames() {
  const g = quad(),
    a = new Float32Array(N * PER * 4)
  g.instanceCount = N * PER
  // Con nào, hạt thứ mấy, hai số ngẫu nhiên; con ở xa vẽ trước.
  const far = pillarAt
    .map((p, i) => [p.z, i] as const)
    .sort((x, y) => x[0] - y[0])
    .map((x) => x[1])
  for (let k = 0; k < N * PER; k++) {
    const r = (n: number) => {
      const v = Math.sin(k * n) * 43758.5453
      return v - Math.floor(v)
    }
    a.set([far[Math.floor(k / PER)]!, r(12.9898), r(78.233), r(37.719)], k * 4)
  }
  g.setAttribute('aSeed', new InstancedBufferAttribute(a, 4))
  const u = {
    ...shared,
    uFire: { value: 0 },
    uFrom: { value: Array.from({ length: N }, () => new Vector3()) },
    uAim: { value: Array.from({ length: N }, () => new Vector3()) },
  }
  const make = (smoke: boolean) =>
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: smoke ? NormalBlending : AdditiveBlending,
      uniforms: u,
      defines: smoke ? { KHOI: 1 } : {},
      vertexShader: `attribute vec4 aSeed; uniform float uTime, uFire; uniform vec3 uFrom[${N}], uAim[${N}]; varying vec2 v; varying float vK, vR, vNear;
      void main() { int i = int(aSeed.x + 0.5); float k = fract(aSeed.y + uTime * (0.95 + 0.35 * aSeed.w)); v = position.xy; vK = k; vR = aSeed.z;
        vec3 aim = uAim[i], side = normalize(cross(aim, vec3(0.0, 1.0, 0.0))), up = cross(side, aim); float a = aSeed.z * 6.2832 + k * 2.0, wide = (0.12 + 2.3 * pow(k, 1.25)) * sqrt(aSeed.w);
        float reach = 13.0 * (1.0 - pow(1.0 - k, 1.7)) * (0.35 + 0.65 * uFire);
        vec3 p = uFrom[i] + aim * reach + (side * cos(a) + up * sin(a)) * wide + vec3(0.0, 2.2 * k * k, 0.0);
        #ifdef KHOI
        p += aim * 1.5 + vec3(0.0, 1.6 * k, 0.0); float size = (0.5 + 2.6 * k) * step(0.55, k);
        #else
        float size = 0.3 + 1.75 * pow(k, 0.7) * (1.0 - 0.45 * k);
        #endif
        float turn = aSeed.w * 6.28 + uTime * (aSeed.z - 0.5) * 3.0; vec2 q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xy;
        vec4 c = viewMatrix * vec4(p, 1.0); vNear = smoothstep(9.0, 20.0, -c.z); c.xy += q * size * step(aSeed.w, uFire * 1.05); gl_Position = projectionMatrix * c; }`,
      fragmentShader: `varying vec2 v; varying float vK, vR, vNear; uniform sampler2D tFoam; uniform float uTime, uFire;
      void main() { float r = length(v); if (r > 1.0) discard; float n = texture2D(tFoam, v * 0.23 + vR * 7.0 + vec2(0.0, uTime * 0.12)).r, soft = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.9);
        #ifdef KHOI
        gl_FragColor = vec4(vec3(0.10, 0.07, 0.12), soft * 0.3 * smoothstep(0.55, 0.7, vK) * smoothstep(1.0, 0.8, vK) * uFire * vNear);
        #else
        vec3 c = mix(vec3(1.0, 0.7, 0.26), vec3(1.0, 0.38, 0.05), smoothstep(0.0, 0.2, vK)); c = mix(c, vec3(0.95, 0.17, 0.02), smoothstep(0.28, 0.8, vK)); gl_FragColor = vec4(c * soft * (1.0 - smoothstep(0.55, 1.0, vK)) * mix(0.17, 0.26, smoothstep(0.0, 0.5, vK)) * smoothstep(0.0, 0.2, uFire) * vNear, 1.0);
        #endif
        #include <colorspace_fragment>
      }`,
    })
  const fire = new Mesh(g, make(false)),
    smoke = new Mesh(g, make(true))
  fire.renderOrder = 12
  smoke.renderOrder = 11
  return { u, list: [smoke, fire] }
}
/** Cột sáng, vòng sáng loang ra và bụi sao tung lên. */
function lights() {
  const u = { ...shared, uAge: { value: 99 }, uSize: { value: 1 } }
  const basic = (vertexShader: string, fragmentShader: string) =>
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: u,
      vertexShader,
      fragmentShader,
    })
  const ring = new Mesh(
    new PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    basic(
      'varying vec2 v; uniform float uAge, uSize; void main() { v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * uSize * 3.4 * (1.0 - exp(-uAge * 2.6)), 1.0); }',
      'varying vec2 v; uniform float uAge; void main() { float r = length(v); gl_FragColor = vec4(mix(vec3(1.0, 0.75, 0.3), vec3(0.7, 0.4, 1.0), r) * (smoothstep(0.75, 0.96, r) * smoothstep(1.0, 0.96, r) * 1.5 + 0.16 * smoothstep(1.0, 0.0, r)) * exp(-uAge * 1.9), 1.0); }',
    ),
  )
  const beam = new Mesh(
    new CylinderGeometry(1, 0.72, 1, 40, 1, true).translate(0, 0.5, 0),
    basic(
      'varying vec2 v; varying float f; uniform float uAge, uSize; void main() { v = uv; vec4 c = modelViewMatrix * vec4(position * vec3(uSize * 0.36, uSize * 6.0 * smoothstep(0.0, 0.35, uAge), uSize * 0.36), 1.0); f = abs(dot(normalize(normalMatrix * normal), normalize(-c.xyz))); gl_Position = projectionMatrix * c; }',
      'varying vec2 v; varying float f; uniform float uAge, uTime; void main() { float run = 0.75 + 0.25 * sin(v.x * 50.0 + uTime * 3.0); gl_FragColor = vec4(mix(vec3(1.0, 0.82, 0.45), vec3(0.6, 0.45, 1.0), v.y) * f * f * run * pow(1.0 - v.y, 1.3) * exp(-uAge * 1.25) * 1.25, 1.0); }',
    ),
  )
  const g = quad(),
    n = 150,
    a = new Float32Array(n * 4)
  g.instanceCount = n
  for (let i = 0; i < n * 4; i++) {
    const v = Math.sin(i * 91.17 + 3) * 43758.5453
    a[i] = v - Math.floor(v)
  }
  g.setAttribute('aSeed', new InstancedBufferAttribute(a, 4))
  const stars = new Mesh(
    g,
    basic(
      `attribute vec4 aSeed; varying vec2 v; varying float vA; varying vec3 vC; uniform float uAge, uSize; void main() { v = position.xy; float a = aSeed.x * 6.2832, up = 0.2 + aSeed.y, t = uAge * (0.6 + 0.6 * aSeed.z), far = uSize * (0.35 + 0.9 * aSeed.w) * (1.0 - exp(-t * 2.4)); vec3 p = vec3(cos(a) * far, up * uSize * 1.15 * (1.0 - exp(-t * 2.0)) - 0.55 * t * t, sin(a) * far); vA = smoothstep(2.4, 0.6, t); vC = mix(vec3(1.0, 0.76, 0.3), vec3(0.75, 0.5, 1.0), step(0.6, aSeed.z)); vec4 c = modelViewMatrix * vec4(p, 1.0); c.xy += position.xy * uSize * 0.05 * (0.5 + aSeed.w); gl_Position = projectionMatrix * c; }`,
      'varying vec2 v; varying float vA; varying vec3 vC; void main() { float r = length(v), s = smoothstep(1.0, 0.0, r) * 0.5 + 1.2 * smoothstep(0.16, 0.0, abs(v.x * v.y) * 5.0 + r * 0.14); if (r > 1.0) discard; gl_FragColor = vec4(vC * s * vA, 1.0); }',
    ),
  )
  return { u, list: [ring, beam, stars] }
}
const head = new Vector3(),
  neck = new Vector3()
export const Burst = memo(function Burst() {
  const [f] = useState(flames),
    [l] = useState(lights)
  useState(() => {
    for (const m of [...f.list, ...l.list]) {
      m.frustumCulled = false
      m.raycast = () => {}
    }
    l.list.forEach((m) => {
      m.renderOrder = 13
    })
  })
  useFrame(() => {
    const on = show.fire > 0.001
    f.list.forEach((m) => {
      m.visible = on
    })
    if (on) {
      f.u.uFire.value = show.fire
      for (let i = 0; i < N; i++) {
        pillarPlace(i, 0.1, shared.uTime.value, head)
        pillarPlace(i, 1, shared.uTime.value, neck)
        const aim = f.u.uAim.value[i]!.subVectors(head, neck).setY(0).normalize().setY(-0.42).normalize()
        f.u.uFrom.value[i]!.copy(head).addScaledVector(aim, 0.75 * K)
      }
    }
    const alive = boom.age < 3.6
    l.u.uAge.value = boom.age
    l.u.uSize.value = boom.size
    l.list.forEach((m, i) => {
      m.visible = alive && (i !== 1 || boom.size > 3)
      m.position.copy(boom.at)
      if (i === 0) m.position.y -= boom.size > 3 ? 0.6 : 0
    })
  })
  return (
    <>
      {[...f.list, ...l.list].map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  )
})
