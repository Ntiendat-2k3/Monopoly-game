import { memo, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending,
  CylinderGeometry,
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three'
import { nextFlight } from '@benden/rules'
import { paint } from '../board/look'
import { shared } from '../board-v2/shared'
import { SIDES, heroPlace } from './flight'
import { kid, stop } from './kid'
import { look, mood } from './look'
import { show } from './show'

const { sin, cos, min, max, PI } = Math
const o = new Object3D()
const quiet = (m: Object3D) => {
  m.raycast = () => {}
}
/* ---------- Đồng vàng rơi xuống từng nhà, hay bay ngược lên miệng rồng ---------- */
const COINS = 66
/** Rồng bay tới quãng nào thì bắt đầu rải hay hút tiền. */
const FROM = 0.22,
  UNTIL = 0.52
export const Coins = memo(function Coins() {
  const [m] = useState(() => {
      const x = new InstancedMesh(
        new CylinderGeometry(0.2, 0.2, 0.06, 18),
        new MeshStandardMaterial({ color: '#ffb52e', metalness: 0.9, roughness: 0.25, emissive: '#8a4a00', emissiveIntensity: 0.7 }),
        COINS,
      )
      x.frustumCulled = false
      quiet(x)
      return x
    }),
    mouth = useMemo(() => new Vector3(), []),
    starts = useRef(new Float32Array(COINS * 3))
  useFrame(() => {
    m.visible = show.flight !== '' && show.fly > FROM && show.fly < 0.75 && show.tiles.length > 0
    if (!m.visible) return
    const homes = show.tiles.map(stop)
    heroPlace(0.4, shared.uTime.value, mouth)
    for (let i = 0; i < COINS; i++) {
      const home = homes[i % homes.length]!,
        begin = FROM + ((UNTIL - FROM) * i) / COINS,
        k = min(1, max(0, (show.fly - begin) / 0.17)),
        b = starts.current,
        seed = i * 2.4
      if (k <= 0) mouth.toArray(b, i * 3)
      const gx = home.x + 0.5 * cos(seed),
        gz = home.z + 0.5 * sin(seed),
        e = show.flight === 'thuong' ? k * k : 1 - k
      if (show.flight === 'thuong') o.position.set(b[i * 3]! + (gx - b[i * 3]!) * k, b[i * 3 + 1]! * (1 - e) + 0.15, b[i * 3 + 2]! + (gz - b[i * 3 + 2]!) * k)
      else o.position.set(gx + (mouth.x - gx) * k * k, 0.15 + (mouth.y - 0.15) * k + 1.4 * sin(k * PI), gz + (mouth.z - gz) * k * k)
      o.rotation.set(seed + show.fly * 60, seed * 2, 0, 'XYZ')
      o.scale.setScalar(k <= 0 || k >= 1 ? 1e-3 : 1)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return <primitive object={m} />
})

const SIGN_W = 640,
  SIGN_H = 112,
  /** Cao chừng này điểm ảnh trên màn hình, gần hay xa cũng vậy. */
  SIGN_PX = 26
/** Biển nổi cạnh dải sáng: Chúc Phúc ở cạnh này còn mấy vòng, tính cả vòng đang chơi. */
function sign() {
  let ink: CanvasRenderingContext2D
  const map = paint(SIGN_W, SIGN_H, (g) => (ink = g)),
    s = new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }))
  s.renderOrder = 29
  quiet(s)
  const write = (round: number) => {
    const left = nextFlight(round) - round
    ink.clearRect(0, 0, SIGN_W, SIGN_H)
    ink.fillStyle = 'rgba(24, 20, 48, 0.86)'
    ink.strokeStyle = '#ffd26b'
    ink.lineWidth = 5
    ink.beginPath()
    ink.roundRect(5, 5, SIGN_W - 10, SIGN_H - 10, 50)
    ink.fill()
    ink.stroke()
    ink.fillStyle = '#ffe9b0'
    ink.font = '700 56px Fredoka'
    ink.textAlign = 'center'
    ink.fillText(left > 1 ? `Chúc phúc: còn ${left} vòng` : 'Chúc phúc: hết vòng này', SIGN_W / 2, 76, SIGN_W - 60)
    map.needsUpdate = true
  }
  return { s, write }
}

/** Dải sáng chạy dọc cạnh bàn mà đầu rồng đang nhìn về. */
export const Gaze = memo(function Gaze() {
  const u = useMemo(() => ({ uTime: shared.uTime, uOn: { value: 0 } }), [])
  const [m] = useState(() => {
    const x = new Mesh(
      new PlaneGeometry(12.9, 1.62).rotateX(-PI / 2),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: u,
        vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 v; uniform float uTime, uOn; void main() { float e = min(min(v.x * 8.0, (1.0 - v.x) * 8.0), min(v.y, 1.0 - v.y)) * 2.0; float rim = smoothstep(0.22, 0.02, e); float run = pow(0.5 + 0.5 * sin(v.x * 20.0 - uTime * 2.4), 6.0); gl_FragColor = vec4(vec3(1.0, 0.50, 0.06) * (rim * 0.75 + 0.07 + 0.14 * run) * uOn, 1.0); }`,
      }),
    )
    x.renderOrder = 6
    quiet(x)
    return x
  })
  const [board] = useState(sign)
  const written = useRef(0)
  useFrame(({ camera, size }, dt) => {
    const want = show.phase === 'troi' && show.bless && !show.flight && kid.born && !kid.no ? 1 : 0
    u.uOn.value += (want - u.uOn.value) * (1 - Math.exp(-dt * 5))
    m.visible = u.uOn.value > 0.01
    const l = SIDES[show.side]!
    m.scale.x = 1 - 0.29 * show.vo
    m.position.set(l.x * 5.7, 0.075, l.z * 5.7)
    m.rotation.y = Math.atan2(l.x, l.z)
    board.s.visible = m.visible
    if (!m.visible) return
    if (written.current !== kid.round) board.write((written.current = kid.round))
    board.s.material.opacity = u.uOn.value
    // Màn dọc nhìn thẳng hàng với bàn, hai cạnh bên chỉ còn dải hẹp tới mép: chữ chạy dọc theo cạnh như số ô. Nhìn chéo thì nằm ngang, lùi ra cho khỏi đè ô.
    const straight = camera.matrixWorld.elements[0]! > 0.97,
      out = straight || l.x === 0 ? 7.3 : 8.6
    board.s.material.rotation = straight ? (-l.x * PI) / 2 : 0
    board.s.position.set(l.x * out, 0.5, l.z * out)
    const tall = (SIGN_PX * 2 * camera.position.distanceTo(board.s.position)) / (camera.projectionMatrix.elements[5]! * size.height)
    board.s.scale.set((tall * SIGN_W) / SIGN_H, tall, 1)
  })
  return (
    <>
      <primitive object={m} />
      <primitive object={board.s} />
    </>
  )
})

/** Nắng và ánh sáng tản đổi theo phong cách. */
export const Mood = memo(function Mood({ lit }: { lit: boolean }) {
  const scene = useThree((s) => s.scene),
    sun = useRef<DirectionalLight | null>(null),
    sky = useRef<HemisphereLight | null>(null),
    day = useMemo(() => new Vector3(1, 0.87, 0.67), [])
  useFrame(() => {
    if (!sun.current)
      scene.traverse((x) => {
        if (x instanceof DirectionalLight) sun.current = x
        if (x instanceof HemisphereLight) sky.current = x
      })
    if (!sun.current) return
    const h = show.holy,
      c = look.sun.value,
      storm = 1 - 0.5 * show.anger
    sun.current.color.setRGB(day.x + (c.x - day.x) * h, day.y + (c.y - day.y) * h, day.z + (c.z - day.z) * h)
    sun.current.intensity = (3.3 + (mood.power.value - 3.3) * h) * storm
    // Mức thấp không có ảnh phản chiếu, chỉ có ánh sáng đều bù vào: đêm thì cũng dịu đi.
    if (sky.current) sky.current.intensity = (lit ? 0.3 : 2.2 - 1.1 * h) * storm
    scene.environmentIntensity = (0.78 + (mood.ambient.value - 0.78) * h) * storm
  })
  return null
})
