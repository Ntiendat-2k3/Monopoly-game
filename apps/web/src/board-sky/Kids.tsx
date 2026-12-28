import { memo, useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  CapsuleGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import { paint } from '../board/look'
import { tilePlacement } from '../board/layout'
import { shared } from '../board-v2/shared'
import { HATCHLING_FOOD } from '@benden/rules'
import { BURST_AT } from '../board/skyShow'
import { age, kid, roofOf, stop, wish } from './kid'
import { show, smooth } from './show'
import { join, tint } from './Garden'

/* Rồng con: đầu to, thân mập, bốn chân ngắn, đuôi vểnh, hai cánh nhỏ. Mặt quay về +Z. */
const { sin, cos, max, min, PI, atan2, exp } = Math
type Look = { body: string; belly: string; horn: string; wing: string }
/** Trời đêm nên mỗi màu tự sáng lên một phần, không thì con rồng thành một khối tối. */
const mat = () => {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: DoubleSide })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * 0.42;')
  }
  return m
}
function body({ body: b, belly, horn }: Look) {
  const parts: BufferGeometry[] = [],
    ball = (c: string, r: number, s: [number, number, number], p: [number, number, number], tilt = 0) => {
      parts.push(
        tint(
          new SphereGeometry(r, 22, 16)
            .scale(...s)
            .rotateX(tilt)
            .translate(...p),
          c,
        ),
      )
    }
  ball(b, 0.33, [1, 0.98, 1.3], [0, 0.4, -0.04])
  ball(belly, 0.29, [0.86, 0.92, 1.2], [0, 0.34, 0.06])
  ball(b, 0.2, [1, 1.3, 1], [0, 0.68, 0.26], 0.5)
  // Đầu, má, mõm, mũi, mắt có đốm sáng.
  ball(b, 0.34, [1.04, 0.94, 0.98], [0, 0.98, 0.4])
  ball(b, 0.215, [1.08, 0.74, 1], [0, 0.88, 0.69])
  ball(belly, 0.19, [1, 0.5, 0.95], [0, 0.79, 0.68])
  for (const e of [-1, 1]) {
    ball('#1c1030', 0.105, [0.8, 1.15, 0.6], [e * 0.2, 1.04, 0.665])
    ball('#ffffff', 0.036, [1, 1, 0.6], [e * 0.185, 1.09, 0.735])
    ball('#ffffff', 0.018, [1, 1, 0.6], [e * 0.225, 1.0, 0.728])
    ball('#ff8fb0', 0.055, [1.1, 0.6, 0.5], [e * 0.275, 0.89, 0.62])
    ball('#1c1030', 0.02, [1, 0.8, 0.6], [e * 0.075, 0.95, 0.885])
    parts.push(
      tint(
        new ConeGeometry(0.06, 0.32, 10)
          .rotateX(-0.75)
          .rotateZ(-e * 0.28)
          .translate(e * 0.17, 1.33, 0.22),
        horn,
      ),
      tint(
        new ConeGeometry(0.075, 0.24, 4)
          .scale(1, 1, 0.35)
          .rotateZ(-e * 1.25)
          .translate(e * 0.4, 1.02, 0.28),
        b,
      ),
    )
    // Bốn chân, mỗi chân ba móng.
    for (const [z, y] of [
      [0.3, 0.2],
      [-0.26, 0.18],
    ] as const) {
      parts.push(tint(new CapsuleGeometry(0.1, 0.13, 6, 12).translate(e * 0.23, y, z), b))
      ball(b, 0.125, [1, 0.62, 1.25], [e * 0.24, 0.07, z + 0.05])
      for (const k of [-1, 0, 1]) parts.push(tint(new ConeGeometry(0.03, 0.09, 6).rotateX(PI / 2).translate(e * 0.24 + k * 0.065, 0.045, z + 0.215), horn))
    }
  }
  for (const [y, z, h, t] of [
    [1.3, 0.12, 0.15, -0.9],
    [1.05, -0.0, 0.17, -1.2],
    [0.86, -0.1, 0.18, -0.6],
    [0.76, -0.28, 0.17, -0.7],
  ] as const)
    parts.push(tint(new ConeGeometry(0.07, h, 4).scale(0.45, 1, 1).rotateX(t).translate(0, y, z), horn))
  return join(parts)
}
function tail({ body: b, horn }: Look) {
  const c = new CatmullRomCurve3(
      [
        [0, 0, 0.05],
        [0, -0.07, -0.25],
        [0, 0.02, -0.52],
        [0, 0.26, -0.68],
        [0, 0.46, -0.62],
      ].map((p) => new Vector3(...(p as [number, number, number]))),
    ),
    g = new TubeGeometry(c, 20, 0.19, 12),
    at = g.attributes.position!,
    mid = new Vector3()
  for (let i = 0; i < at.count; i++) {
    const t = Math.floor(i / 13) / 20
    c.getPoint(t, mid)
    const k = 1 - 0.78 * t
    at.setXYZ(i, mid.x + (at.getX(i) - mid.x) * k, mid.y + (at.getY(i) - mid.y) * k, mid.z + (at.getZ(i) - mid.z) * k)
  }
  g.computeVertexNormals()
  return join([
    tint(g, b),
    tint(new SphereGeometry(0.12, 12, 10).scale(0.5, 1.5, 1).translate(0, 0.57, -0.6), horn),
    tint(new ConeGeometry(0.055, 0.13, 4).scale(0.45, 1, 1).rotateX(-0.9).translate(0, 0.12, -0.32), horn),
  ])
}
function wing(e: 1 | -1, { wing: w, horn }: Look) {
  const s = new Shape()
    .moveTo(0, 0)
    .quadraticCurveTo(0.2, 0.42, 0.66, 0.5)
    .quadraticCurveTo(0.68, 0.26, 0.6, 0.12)
    .quadraticCurveTo(0.5, 0.2, 0.42, 0.02)
    .quadraticCurveTo(0.3, 0.12, 0.2, -0.08)
    .quadraticCurveTo(0.1, 0.02, 0, 0)
  const bone = new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(0.22, 0.32, 0), new Vector3(0.68, 0.52, 0)]), 10, 0.028, 6)
  return join([tint(new ShapeGeometry(s, 8), w), tint(bone, horn)]).scale(e, 1, 1)
}
function build(look: Look, hat: 'vo' | 'mu') {
  const g = new Group(),
    m = mat(),
    all = new Group()
  const torso = new Mesh(body(look), m),
    back = new Mesh(tail(look), m),
    wings = ([1, -1] as const).map((e) => {
      const x = new Mesh(wing(e, look), m)
      x.position.set(e * 0.2, 0.62, -0.1)
      return x
    })
  back.position.set(0, 0.36, -0.36)
  const cap =
    hat === 'vo'
      ? new Mesh(
          join([
            tint(new SphereGeometry(0.3, 18, 8, 0, PI * 2, 0, 1.15).scale(1, 0.95, 1), '#7a4ae6'),
            ...Array.from({ length: 9 }, (_, i) =>
              tint(new ConeGeometry(0.1, 0.13, 3).rotateX(PI).translate(cos((i / 9) * 2 * PI) * 0.265, 0.09, sin((i / 9) * 2 * PI) * 0.265), '#e6a93a'),
            ),
          ]).translate(0.03, 1.1, 0.33),
          m,
        )
      : new Mesh(
          join([
            tint(new CylinderGeometry(0.29, 0.24, 0.13, 22), '#1d3a78'),
            tint(new CylinderGeometry(0.245, 0.245, 0.07, 22).translate(0, -0.09, 0), '#0f2148'),
            tint(new CylinderGeometry(0.24, 0.24, 0.025, 22, 1, false, -1.1, 2.2).scale(1, 1, 1.35).translate(0, -0.12, 0.07), '#0f2148'),
            tint(new SphereGeometry(0.055, 10, 8).scale(1, 1, 0.5).translate(0, 0, 0.265), '#ffc83c'),
          ])
            .rotateX(-0.12)
            .translate(0, 1.38, 0.38),
          m,
        )
  all.add(torso, back, ...wings, cap)
  all.traverse((o) => {
    o.castShadow = true
    o.raycast = () => {}
    o.frustumCulled = false
  })
  g.add(all)
  g.visible = false
  g.rotation.order = 'YXZ'
  /** Vỗ cánh, vẫy đuôi; đậu thì khép cánh, thở. */
  const move = (t: number, fly: number) => {
    const flap = sin(t * 13) * fly
    wings.forEach((w, i) => {
      const e = i ? -1 : 1
      w.rotation.set(0, e * (0.55 - 0.4 * fly), e * (0.35 * fly + 0.75 * flap - 0.25 * (1 - fly)))
    })
    back.rotation.set(0.12 * sin(t * 2.2), 0.45 * sin(t * (2 + 3 * fly)), 0)
    torso.scale.y = 1 + 0.018 * sin(t * 2.6) * (1 - fly)
    all.position.y = 0.05 * flap
    cap.rotation.z = 0.04 * sin(t * 3)
  }
  return { g, cap, move }
}
const label = (text: string, fill: string, ink: string) => {
  const map = paint(512, 160, (g) => {
      g.clearRect(0, 0, 512, 160)
      g.fillStyle = fill
      g.beginPath()
      g.roundRect(10, 10, 492, 140, 66)
      g.fill()
      g.lineWidth = 8
      g.strokeStyle = ink
      g.stroke()
      g.fillStyle = ink
      g.font = '700 92px Fredoka'
      g.textAlign = 'center'
      g.fillText(text, 256, 112, 440)
    }),
    s = new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }))
  s.renderOrder = 30
  s.raycast = () => {}
  s.visible = false
  return s
}

const PURPLE: Look = { body: '#9b6bff', belly: '#ffe0a0', horn: '#ffb93a', wing: '#d2a8ff' },
  GREEN: Look = { body: '#35b987', belly: '#fff0bd', horn: '#ff9a3c', wing: '#ffc27a' }
const FOODS = 28,
  MOST = 4,
  o = new Object3D(),
  want = new Vector3(),
  dir = new Vector3(),
  mouth = new Vector3()
export const Kids = memo(function Kids() {
  const [own1] = useState(() => build(PURPLE, 'vo'))
  const [free] = useState(() => label('Miễn thuê', '#fffaf0', '#6b34c9')),
    [bills] = useState(() => Array.from({ length: MOST }, () => label(`−${HATCHLING_FOOD} CR`, '#fffaf0', '#b3344f')))
  const [coins] = useState(() => {
    const x = new InstancedMesh(
      new CylinderGeometry(0.17, 0.17, 0.05, 16),
      new MeshStandardMaterial({ color: '#ffb52e', metalness: 0.9, roughness: 0.25, emissive: '#8a4a00', emissiveIntensity: 0.7 }),
      FOODS,
    )
    x.frustumCulled = false
    x.raycast = () => {}
    return x
  })
  const [glow] = useState(() => {
    const x = new Mesh(
      new PlaneGeometry(1, 1.5).rotateX(-PI / 2),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uTime: shared.uTime },
        vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader:
          'varying vec2 v; uniform float uTime; void main() { float e = min(min(v.x, 1.0 - v.x), min(v.y, 1.0 - v.y) * 1.5); gl_FragColor = vec4(vec3(0.62, 0.32, 1.0) * (smoothstep(0.13, 0.0, e) * 1.1 + 0.16 + 0.1 * sin(uTime * 3.0)), 1.0); }',
      }),
    )
    x.renderOrder = 6
    x.raycast = () => {}
    x.visible = false
    return x
  })
  const now = useMemo(() => ({ at: new Vector3(0, 1.5, 0), was: false, fly: 1, yaw: 0, size: 1 }), []),
    old = useMemo(() => new Vector3(), [])
  useFrame(({ camera }, step) => {
    const dt = min(0.05, step),
      t = shared.uTime.value,
      on = kid.born && show.phase === 'troi',
      g = own1.g
    if (on && !now.was) now.at.set(0, 1.55, 0)
    now.was = on
    const speed = on ? wish(want, t) : 0
    g.visible = on && kid.adult < 0.5
    if (on) {
      old.copy(now.at)
      now.at.lerp(want, 1 - exp(-dt * speed))
      dir.subVectors(now.at, old).divideScalar(max(dt, 1e-3))
      const roof = roofOf(kid.home),
        near = roof ? 1 - smooth(0.1, 0.7, now.at.distanceTo(roof.at)) : 0
      now.fly += ((roof ? 1 - near : 1) - now.fly) * (1 - exp(-dt * 6))
      const first = kid.no > 0 && kid.no < BURST_AT + 1.6,
        yaw = first ? 0.2 : roof && near > 0.3 ? roof.yaw : dir.lengthSq() > 0.05 ? atan2(dir.x, dir.z) : now.yaw,
        off = ((((yaw - now.yaw + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI
      now.yaw += off * (1 - exp(-dt * 7))
      // Đậu hay sắp đậu thì hóa lại thành bé tí.
      const grown = kid.no > 0 ? 0.55 + 0.45 * smooth(BURST_AT, BURST_AT + 1, kid.no) : 0.95 + 0.75 * age(),
        size = kid.home >= 0 ? 0.9 : kid.perch > 0 && !kid.first ? 0.9 + (grown - 0.9) * smooth(0, 1.4, kid.perch) : grown
      now.size += (size - now.size) * (1 - exp(-dt * 5))
      g.position.copy(now.at)
      g.rotation.set(0.16 * now.fly, now.yaw, 0.18 * now.fly * sin(t * 1.3))
      g.scale.setScalar(now.size * (1 - smooth(0, 0.5, kid.adult) * 0.9))
      own1.move(t, now.fly)
      own1.cap.visible = age() < 0.45
      free.visible = glow.visible = !!roof && near > 0.6
      if (roof) {
        const p = tilePlacement(kid.home),
          k = camera.userData.far as number,
          z = (2 * k * Math.tan(((camera as unknown as { fov: number }).fov * PI) / 360)) / innerHeight
        free.position.copy(roof.at).addScaledVector(want.set(0, 1, 0).applyQuaternion(camera.quaternion), 1.0 + 20 * z)
        free.scale.set(96 * z, 30 * z, 1)
        glow.position.set(p.x, 0.078, p.z)
        glow.rotation.y = p.rotation
      }
    } else free.visible = glow.visible = false
    // Tiền bay từ ba nhà vào miệng rồng con.
    const f = kid.feed
    const homes = kid.tiles.map(stop)
    coins.visible = f > 0.3 && f < 4.1 && homes.length > 0
    if (coins.visible) {
      mouth
        .set(sin(now.yaw) * 0.8, 0.85, cos(now.yaw) * 0.8)
        .multiplyScalar(now.size)
        .add(now.at)
      for (let i = 0; i < FOODS; i++) {
        const h = homes[i % homes.length]!,
          k = min(1, max(0, (f - 0.4 - (i / FOODS) * 2.3) / 0.9))
        o.position.set(h.x + 0.3 * sin(i * 2.4) + (mouth.x - h.x) * k * k, 0.3 + (mouth.y - 0.3) * k + 1.2 * sin(k * PI), h.z + (mouth.z - h.z) * k * k)
        o.rotation.set(i + f * 6, i * 2, 0)
        o.scale.setScalar(k <= 0 || k >= 1 ? 1e-3 : 1)
        o.updateMatrix()
        coins.setMatrixAt(i, o.matrix)
      }
      coins.instanceMatrix.needsUpdate = true
    }
    bills.forEach((b, i) => {
      b.visible = f > 0.5 && f < 3.4 && i < homes.length
      if (!b.visible) return
      const k = camera.userData.far as number,
        z = (2 * k * Math.tan(((camera as unknown as { fov: number }).fov * PI) / 360)) / innerHeight
      b.position.copy(homes[i]!).setY(1.25 + 0.4 * smooth(0.5, 1.3, f) + 14 * z)
      b.scale.set(92 * z, 29 * z, 1)
      ;(b.material as SpriteMaterial).opacity = smooth(0.5, 0.8, f) * (1 - smooth(2.9, 3.4, f))
    })
  })
  return (
    <>
      <primitive object={own1.g} />
      <primitive object={free} />
      <primitive object={glow} />
      <primitive object={coins} />
      {bills.map((b, i) => (
        <primitive key={i} object={b} />
      ))}
    </>
  )
})

/** Rồng cai ngục đội mũ, bay chở quân vào tù và ra tù thay trực thăng cảnh sát. `Tokens` đặt chỗ, xoay hướng. */
export const Guard = memo(function Guard() {
  const [guard] = useState(() => {
    const made = build(GREEN, 'mu')
    made.g.visible = true
    return made
  })
  useFrame(() => guard.move(performance.now() / 1000, 1))
  return <primitive object={guard.g} />
})
