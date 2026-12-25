import { memo, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, InstancedMesh, MeshStandardMaterial, Object3D, ShaderMaterial, type BufferGeometry, type Group } from 'three'
import type { Playing } from './Dice'
import { COAST_GLSL, WATER_Y, buildBasket, buildCar, buildCloud, buildFisher, buildGull, buildIsland, buildSail, buildWhale } from './islandShape'
import { SEA } from './look'
import { idle } from './rest'
import { onLoop } from './ride'
import { WHEEL, buildWheel } from './townShape'

/**
 * Cảnh nền vẽ đều 30 khung mỗi giây ở mọi màn hình. Hẹn giờ thẳng 33 ms thì trễ vài mili giây là lỡ một nhịp màn hình, chỉ còn 20 khung:
 * ngủ một quãng rồi canh theo nhịp màn hình (CN-17/AC-21).
 */
const NAP_MS = 8
const AMBIENT_MS = 29

/** Mặt nước: nông thì xanh ngọc, xa thì xanh đậm; bọt sóng vỗ vào bờ. */
function makeSea() {
  return new ShaderMaterial({
    uniforms: { time: { value: 8 }, deep: { value: new Color(SEA) }, mid: { value: new Color('#2FA9D2') }, shallow: { value: new Color('#86E6DB') } },
    vertexShader: /* glsl */ `
      varying vec2 at;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        at = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform float time;
      uniform vec3 deep, mid, shallow;
      varying vec2 at;
      ${COAST_GLSL}
      void main() {
        float wobble = sin(at.x * 2.1 + time * 0.7) * 0.5 + sin(at.y * 2.7 - time * 0.6) * 0.5;
        float d = coast(at) + wobble * 0.05;
        vec3 c = mix(shallow, mid, smoothstep(0.0, 1.5, d));
        c = mix(c, deep, smoothstep(1.2, 6.5, d));
        // Vân nước.
        float ripple = sin(at.x * 2.4 + sin(at.y * 3.1 + time * 0.5) * 1.2) * sin(at.y * 4.3 + sin(at.x * 1.9 - time * 0.4) * 1.5);
        c += smoothstep(0.88, 0.98, ripple) * 0.1 * smoothstep(0.5, 1.6, d);
        // Bọt ở mép và hai đợt sóng đang vào bờ, tan dần khi ra xa.
        float foam = 1.0 - smoothstep(0.07, 0.12, d + 0.05 * sin(time * 0.9));
        for (int i = 0; i < 2; i++) {
          float t = fract(time * 0.09 + float(i) * 0.5);
          float line = abs(d - mix(1.25, 0.1, t));
          float broken = smoothstep(-0.35, 0.25, sin(atan(at.y, at.x) * 17.0 + float(i) * 2.0) + wobble * 0.5);
          foam = max(foam, (1.0 - smoothstep(0.02, 0.055, line)) * broken * sin(t * 3.1416) * 0.8);
        }
        gl_FragColor = vec4(mix(c, vec3(1.0), foam * 0.92), 1.0);
        #include <colorspace_fragment>
      }`,
  })
}

type Afloat = { x: number; z: number; turn: number; size: number; sway: number }
/** Thuyền neo quanh đảo: chỗ đứng, hướng, cỡ, nhịp lắc. */
const BOATS: (Afloat & { shape: () => BufferGeometry })[] = [
  { x: -2.3, z: 9.35, turn: 2.6, size: 1.05, sway: 0, shape: buildFisher },
  { x: 3.4, z: 9.7, turn: 0.4, size: 1.1, sway: 1.7, shape: buildBasket },
  { x: 10.1, z: 2.6, turn: 1.2, size: 1.25, sway: 3.1, shape: () => buildSail('#FF6B8B', '#B5653C') },
  { x: -10.6, z: 2.3, turn: -0.6, size: 1.3, sway: 4.4, shape: () => buildSail('#FFC93C', '#3E8EE0') },
  { x: 1.6, z: -10.4, turn: 0.2, size: 1.2, sway: 2.2, shape: () => buildSail('#7BD389', '#8A4B34') },
]
const CLOUDS = [[-12, 2.4, -9, 1.1], [-3, 2.8, -12.5, 0.85], [12.5, 2.2, -5, 1], [-13.5, 1.8, 6.5, 0.9], [7, 2.6, -13, 1.15]] as const
const CARS = [['#F0495A', 3], ['#FFC93C', 14], ['#4FC3E8', 25]] as const
const CABINS = ['#FFC93C', '#4FC3E8', '#7BD389', '#FF8A5C']

const spot = new Object3D()
const GULLS = 3

/** Mọi thứ cử động quanh bàn. `alive` tắt thì đứng yên nhưng vẫn có mặt. */
function Life({ alive, playing }: { alive: boolean; playing: RefObject<Playing | null> }) {
  const invalidate = useThree((s) => s.invalidate)
  const [things] = useState(() => ({
    sea: makeSea(),
    /** Hải âu vẽ gộp nên có vật liệu riêng (xem `SOLID_ROW`). */
    feather: new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: 2 }),
    paint: new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: 2 }),
    cloud: new MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#FFFFFF', emissiveIntensity: 0.06 }),
    boats: BOATS.map((b) => b.shape()),
    whale: buildWhale(),
    clouds: buildCloud(),
    gull: buildGull(),
    cars: CARS.map(([c]) => buildCar(c)),
    wheel: buildWheel(),
  }))
  const boats = useRef<(Group | null)[]>([])
  const clouds = useRef<InstancedMesh>(null)
  const gulls = useRef<InstancedMesh>(null)
  const cars = useRef<(Group | null)[]>([])
  const whale = useRef<Group>(null)
  const wheel = useRef<Group>(null)
  const cabins = useRef<InstancedMesh>(null)
  const clock = useRef({ t: 8, last: 0, timer: 0, beat: 0, step: 0 })

  useEffect(() => {
    invalidate()
    const c = clock.current
    return () => {
      clearTimeout(c.timer)
      cancelAnimationFrame(c.beat)
    }
  }, [alive, invalidate])

  useFrame(() => {
    const c = clock.current
    const now = performance.now()
    if (alive) c.t += Math.min(0.1, (now - c.last) / 1000)
    c.last = now
    const t = c.t
    things.sea.uniforms.time!.value = t
    BOATS.forEach((b, i) => {
      const g = boats.current[i]
      g?.position.set(b.x, WATER_Y + 0.03 + Math.sin(t * 1.3 + b.sway) * 0.03, b.z)
      g?.rotation.set(Math.sin(t * 1.1 + b.sway) * 0.07, b.turn + Math.sin(t * 0.3 + b.sway) * 0.12, Math.sin(t * 1.4 + b.sway) * 0.05)
    })
    const place = (mesh: InstancedMesh | null, i: number, size: number) => {
      spot.scale.setScalar(size)
      spot.updateMatrix()
      mesh?.setMatrixAt(i, spot.matrix)
      if (mesh) mesh.instanceMatrix.needsUpdate = true
    }
    spot.rotation.set(0, 0, 0)
    CLOUDS.forEach(([x, y, z, size], i) => {
      spot.position.set(x + Math.sin(t * 0.05 + i * 2) * 1.6, y, z)
      place(clouds.current, i, size)
    })
    for (let i = 0; i < GULLS; i++) {
      const a = t * 0.22 + i * 2.1
      const r = 10.4 + i * 0.8
      spot.position.set(Math.cos(a) * r, 1.9 + i * 0.25 + Math.sin(t * 1.5 + i) * 0.12, Math.sin(a) * r)
      spot.rotation.set(-0.35, -a - Math.PI / 2, 0)
      place(gulls.current, i, 1.5)
    }
    spot.rotation.set(0, 0, 0)
    spot.scale.setScalar(1)
    // Cá voi lượn ngoài khơi phía sau, lúc nổi lúc chìm.
    const w = Math.sin(t * 0.35)
    whale.current?.position.set(9.6 + Math.sin(t * 0.12) * 0.8, WATER_Y - 0.05 + w * 0.32, 7.6)
    whale.current?.rotation.set(0, 2.4, Math.cos(t * 0.35) * 0.16)
    // Có xe cảnh sát thì nhường đường.
    const ride = Boolean(playing.current?.move?.ride)
    CARS.forEach(([, start], i) => {
      const g = cars.current[i]
      if (!g) return
      g.visible = !ride
      const d = start + t * 0.55
      const a = onLoop(d - 0.12)
      const b = onLoop(d + 0.12)
      g.position.set((a.x + b.x) / 2, 0.015, (a.z + b.z) / 2)
      g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z)
    })
    const spin = t * 0.25
    if (wheel.current) wheel.current.rotation.z = spin
    if (cabins.current) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + 0.2 + spin
        spot.position.set(Math.cos(a) * WHEEL.r, WHEEL.hub + Math.sin(a) * WHEEL.r - 0.07, 0)
        spot.updateMatrix()
        cabins.current.setMatrixAt(i, spot.matrix)
      }
      cabins.current.instanceMatrix.needsUpdate = true
    }
    if (!alive) return
    clearTimeout(c.timer)
    cancelAnimationFrame(c.beat)
    // `invalidate` vẽ ở nhịp kế tiếp, nên xin sớm một nhịp; `step` là độ dài một nhịp của màn hình này.
    let before = 0
    const wait = (beat: number) => {
      if (before) c.step = c.step ? Math.min(c.step, beat - before) : beat - before
      before = beat
      if (c.step === 0 || beat + c.step - now < AMBIENT_MS) c.beat = requestAnimationFrame(wait)
      else {
        idle.tick = true
        invalidate()
      }
    }
    c.timer = window.setTimeout(() => {
      c.beat = requestAnimationFrame(wait)
    }, NAP_MS)
  }, -1)

  return (
    <>
      {/* Đất rồi biển vẽ sau cùng: chỗ bị nhà, phố che thì khỏi tô (three xếp theo vật liệu, không theo gần xa). */}
      <mesh renderOrder={3} material={things.sea} rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_Y, 0]} raycast={() => null}>
        <planeGeometry args={[140, 140]} />
      </mesh>
      {things.boats.map((shape, i) => (
        <group key={i} ref={(g) => void (boats.current[i] = g)} scale={BOATS[i]!.size}>
          <mesh geometry={shape} material={things.paint} />
        </group>
      ))}
      <group ref={whale}>
        <mesh geometry={things.whale} material={things.paint} />
      </group>
      <instancedMesh ref={clouds} args={[things.clouds, things.cloud, CLOUDS.length]} frustumCulled={false} raycast={() => null} />
      <instancedMesh ref={gulls} args={[things.gull, things.feather, GULLS]} frustumCulled={false} raycast={() => null} />
      {things.cars.map((shape, i) => (
        <group key={i} ref={(g) => void (cars.current[i] = g)} scale={1.15}>
          <mesh geometry={shape} material={things.paint} />
        </group>
      ))}
      <group position={[WHEEL.x, 0, WHEEL.z]} rotation={[0, WHEEL.turn, 0]}>
        <group ref={wheel} position={[0, WHEEL.hub, 0]}>
          <mesh geometry={things.wheel} material={things.paint} castShadow />
        </group>
        <instancedMesh
          ref={(m) => {
            cabins.current = m
            if (m) for (let i = 0; i < 8; i++) m.setColorAt(i, new Color(CABINS[i % 4]!))
          }}
          args={[undefined, undefined, 8]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.14, 0.13, 0.14]} />
          <meshStandardMaterial roughness={0.8} />
        </instancedMesh>
      </group>
    </>
  )
}

/** Hòn đảo và biển quanh bàn. Không đổi theo ván. */
export const Island = memo(function Island({ alive, playing }: { alive: boolean; playing: RefObject<Playing | null> }) {
  const land = useMemo(buildIsland, [])
  return (
    <>
      <mesh renderOrder={2} geometry={land} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.88} side={2} />
      </mesh>
      <Life alive={alive} playing={playing} />
    </>
  )
})

