import { memo, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, Group, IcosahedronGeometry, LineSegments, MathUtils, Mesh, SRGBColorSpace, SpriteMaterial, type Sprite } from 'three'
import { pathOf, stepsTo } from '@benden/rules'
import trom from '../assets/nhan-vat/quan/trom.webp?url'
import { RUN_MS, STORM_MS, STRIKE_MS, TOSS_MS, type Extras } from './acts'
import { Fallback } from './Fallback'
import { GAP, isCorner, onTileNow, placeNow, split, tilePlacement } from './layout'
import { paint } from './look'
import { pin, pinned } from './pinned'
import { moved } from './rest'
import { afloat } from './sinking'
import { CARD, eyeOf, stand } from './stand'
import { Kit } from './townShape'
import { useCompiled } from './warm'

const { clamp, lerp, smoothstep } = MathUtils

/** Nhãn nhỏ nổi trên đầu: tiền trong bao, dấu hỏi trên vali. */
function Tag({ text, y }: { text: string; y: number }) {
  const map = useMemo(
    () =>
      paint(256, 96, (g) => {
        g.font = '700 54px Fredoka, sans-serif'
        const w = Math.min(244, g.measureText(text).width + 56)
        g.fillStyle = '#2B2350'
        g.beginPath()
        g.roundRect(128 - w / 2, 8, w, 80, 40)
        g.fill()
        g.fillStyle = '#FFB829'
        g.beginPath()
        g.roundRect(128 - w / 2 + 7, 15, w - 14, 66, 33)
        g.fill()
        g.fillStyle = '#2B2350'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(text, 128, 50)
      }),
    [text],
  )
  useEffect(() => () => map.dispose(), [map])
  return (
    <sprite position={[0, y, 0.02]} scale={[0.8, 0.3, 1]} renderOrder={9}>
      <spriteMaterial map={map} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  )
}

// ---------- Tên trộm ----------

const THIEF_SIZE = 1.08
const lurk = (tile: number) => onTileNow(tile, isCorner(tile) ? -0.36 : -0.24, -0.02)

/** Tấm hình tên trộm: chạy từng ô theo chiều đi, bị bắt thì xoay tít rồi biến mất. */
function Thief({ extras, still }: { extras: Extras; still: boolean }) {
  const map = useTexture(trom, (t) => {
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 8
  })
  const root = useRef<Group>(null)
  const card = useRef<Mesh>(null)
  useCompiled(card)
  useFrame(({ camera, invalidate }) => {
    const group = root.current
    if (!group) return
    const { thief, act, start, from } = extras
    const t = still ? Infinity : performance.now() - start
    const eye = eyeOf(camera)
    let k = eye.size * THIEF_SIZE
    let tile = thief.tile
    let mirror = 1
    let spin = 0
    let y = 0
    let spot = tile >= 0 ? lurk(tile) : { x: 0, z: 0 }
    if (act === 'catch' && t < 1100) {
      const f = t / 1100
      tile = from
      spot = lurk(tile)
      y = Math.sin(Math.PI * Math.min(1, f * 1.15)) * 1.5
      spin = f * f * 14
      k *= 1 - smoothstep(f, 0.65, 1)
      invalidate()
      moved()
    } else if (act === 'thief' && t < RUN_MS) {
      const f = t / RUN_MS
      if (from < 0) y = (1 - f) ** 2 * 2.2
      else {
        // Đảo vỡ rồi thì trộm cũng chạy qua các ô khe.
        const path = pathOf(split.on ? 'broken' : '')
        const first = path.indexOf(from)
        const steps = stepsTo(from, tile, split.on ? 'broken' : '')
        const at = f * steps
        const i = Math.floor(at)
        const a = lurk(path[(first + i) % path.length]!)
        const b = lurk(path[(first + i + 1) % path.length]!)
        spot = { x: lerp(a.x, b.x, at - i), z: lerp(a.z, b.z, at - i) }
        y = Math.abs(Math.sin(at * Math.PI)) * 0.16
        spin = Math.sin(at * Math.PI) * 0.16
        const m = camera.matrixWorld.elements
        // Hình vẽ đang chạy sang phải; chạy sang trái màn hình thì lật lại.
        mirror = (b.x - a.x) * m[0]! + (b.z - a.z) * m[2]! < 0 ? -1 : 1
      }
      invalidate()
      moved()
    }
    group.visible = tile >= 0
    if (tile < 0) return
    group.position.set(spot.x, y + afloat(spot.x, spot.z), spot.z)
    stand(group, eye, Math.max(0.001, k))
    if (card.current) {
      card.current.rotation.z = spin
      card.current.scale.x = mirror
    }
  })
  return (
    <group ref={root}>
      <mesh ref={card} castShadow>
        <planeGeometry ref={pin} args={[...CARD]} />
        <meshStandardMaterial map={map} emissiveMap={map} emissive="#FFFFFF" emissiveIntensity={0.12} alphaTest={0.5} roughness={0.6} side={2} />
      </mesh>
      {extras.thief.bag > 0 && <Tag text={`${extras.thief.bag} CR`} y={0.52} />}
    </group>
  )
}

// ---------- Vali ----------

function suitcase() {
  const k = new Kit()
  const [leather, dark, brass] = ['#C4552F', '#6E2A1C', '#FFC93C']
  k.box(0.46, 0.3, 0.16, leather, 0, 0, 0)
  k.box(0.475, 0.035, 0.175, dark, 0, 0.19, 0)
  for (const x of [-0.13, 0.13]) {
    k.box(0.045, 0.31, 0.18, dark, x, -0.003, 0)
    k.box(0.06, 0.05, 0.19, brass, x, 0.18, 0)
  }
  for (const x of [-0.215, 0.215]) for (const y of [0, 0.255]) k.box(0.05, 0.05, 0.175, brass, x, y, 0)
  for (const x of [-0.06, 0.06]) k.box(0.025, 0.06, 0.035, dark, x, 0.3, 0)
  k.box(0.145, 0.025, 0.04, dark, 0, 0.35, 0)
  // Mấy miếng dán du lịch.
  k.box(0.09, 0.07, 0.17, '#FFF6E6', 0, 0.06, 0)
  k.box(0.05, 0.03, 0.175, '#35A5C9', 0, 0.08, 0)
  return pinned(k.merge())
}

/** Cành lộc (CN-42): nhành mai nảy từ dưới ô lên, treo bao lì xì. */
function branch() {
  const k = new Kit()
  const [bark, red, gold, bloom, heart] = ['#6B4630', '#D8261C', '#FFC93C', '#FFD23F', '#C4552F']
  k.pole(0.02, 0.035, 0.34, bark, 0, 0, 0, 6)
  const twigs = [[0.5, 0], [-0.55, 1.1], [0.62, 2.3], [-0.42, 3.4], [0.3, 4.6]] as const
  twigs.forEach(([lean, turn], i) => {
    k.at(0, 0, turn, 1, () => {
      const [base, long] = [0.14 + i * 0.045, 0.3 - i * 0.022]
      const [dx, dy] = [Math.sin(lean), Math.cos(lean)]
      k.put(new CylinderGeometry(0.009, 0.017, long, 5), bark, (dx * long) / 2, base + (dy * long) / 2, 0, 0, 0, -lean)
      for (const f of [0.55, 0.8, 1.02]) {
        const [x, y, z] = [dx * long * f, base + dy * long * f, (f - 0.78) * 0.13]
        k.put(new IcosahedronGeometry(0.036, 0), bloom, x, y, z)
        k.put(new IcosahedronGeometry(0.015, 0), heart, x, y + 0.031, z)
      }
      if (i % 2 === 0) {
        k.box(0.075, 0.11, 0.012, red, dx * long * 0.85, base + dy * long * 0.85 - 0.145, 0.03)
        k.box(0.03, 0.03, 0.016, gold, dx * long * 0.85, base + dy * long * 0.85 - 0.1, 0.03)
      }
    })
  })
  return pinned(k.merge())
}

const LIE = { along: 0.2, out: 0.02 }

/** Vali theo sóng văng lên ô; nhặt rồi thì bật nắp bay lên. Trên map Tết là cành lộc, nảy từ dưới lên. */
function Suitcase({ extras, still }: { extras: Extras; still: boolean }) {
  const tet = extras.isle === 'tet'
  const shape = useMemo(() => (tet ? branch() : suitcase()), [tet])
  useEffect(() => () => shape.dispose(), [shape])
  const root = useRef<Group>(null)
  const holder = useRef<Group>(null)
  useCompiled(holder)
  useFrame(({ camera, invalidate }) => {
    const group = root.current
    if (!group) return
    const { drift, act, start, from } = extras
    const t = still ? Infinity : performance.now() - start
    const size = eyeOf(camera).size
    const taken = act === 'drift' && t < 900
    const tile = taken ? from : drift
    group.visible = tile >= 0 && !(act === 'drift-in' && t < TOSS_MS[0])
    // Còn chờ sóng tới thì vẫn phải vẽ tiếp.
    if (act === 'drift-in' && t < TOSS_MS[1]) {
      invalidate()
      moved()
    }
    if (!group.visible) return
    const end = onTileNow(tile, LIE.along, LIE.out)
    const yaw = placeNow(tile).rotation + 0.35
    // Vali nổi được: mảnh ngập thì nó dập dềnh trên mặt nước.
    group.position.set(end.x, 0.02 + afloat(end.x, end.z, still ? 0 : 0.03 * Math.sin(performance.now() / 610)), end.z)
    group.rotation.set(0, yaw, 0)
    group.scale.setScalar(size)
    if (act === 'drift-in' && t < TOSS_MS[1]) {
      const f = (t - TOSS_MS[0]) / (TOSS_MS[1] - TOSS_MS[0])
      if (tet) return void group.scale.setScalar(size * Math.max(0.01, 1 - (1 - f) ** 3 * Math.cos(f * 5)))
      const sea = onTileNow(tile, LIE.along, 2.4)
      group.position.set(lerp(sea.x, end.x, f), 0.02 + Math.sin(Math.PI * f) * 1.3, lerp(sea.z, end.z, f))
      group.rotation.set(f * Math.PI * 2, yaw, 0)
    } else if (taken) {
      const f = t / 900
      group.position.y += Math.sin(Math.PI * 0.5 * f) * 1.1
      group.rotation.y += f * 7
      group.scale.setScalar(size * (1 - smoothstep(f, 0.6, 1)) + 0.001)
      invalidate()
      moved()
    }
  })
  return (
    <group ref={root}>
      <group ref={holder}>
        <mesh geometry={shape} castShadow>
          <meshStandardMaterial vertexColors roughness={0.6} side={2} />
        </mesh>
      </group>
      <Tag text="?" y={tet ? 0.7 : 0.62} />
    </group>
  )
}

// ---------- Bão ----------

/** Đám mây đậu ngoài khơi, rồi tràn vào hàng ô ở cạnh đó: cách giữa bàn bao xa, cao bao nhiêu. Nhìn từ trên xuống (điện thoại) thì đậu sát bờ hơn cho khỏi ra ngoài màn hình. */
const OFFSHORE = [9.7, 6.9] as const
const OVER = 5.9
const PARKED_Y = 1
const STRIKE_Y = 1.7
const PUFFS = 30
/** Một phần ba số cụm nằm trên, nhỏ hơn, bắt nắng. */
function puffAt(i: number) {
  const top = i % 3 === 2
  const u = (i / (PUFFS - 1)) * 2 - 1
  const s = (1.5 + ((i * 0.618) % 1) * 1.1 - Math.abs(u) * 0.5) * (top ? 0.62 : 1)
  return { top, s, x: u * 3.9, y: ((i * 0.37) % 1) * 0.3 + (top ? 0.42 : 0), z: (((i * 0.733) % 1) - 0.5) * (top ? 0.9 : 1.5) }
}
const DROPS = 260
const RAIN_TOP = 1.9
const FLASHES = [STRIKE_MS, STRIKE_MS + 620, STRIKE_MS + 1500]
const DARK = new Color('#39415C')
const PALE = new Color('#8993B4')
const LIT = new Color('#E8EEFF')

const puffMap = () =>
  paint(128, 128, (g) => {
    const blob = (x: number, y: number, r: number, a: number) => {
      const fill = g.createRadialGradient(x, y, 0, x, y, r)
      fill.addColorStop(0, `rgba(255,255,255,${a})`)
      fill.addColorStop(0.55, `rgba(235,238,250,${a * 0.75})`)
      fill.addColorStop(1, 'rgba(225,230,250,0)')
      g.fillStyle = fill
      g.fillRect(0, 0, 128, 128)
    }
    blob(64, 66, 60, 0.85)
    for (const [x, y, r] of [[44, 50, 30], [84, 46, 28], [64, 38, 26], [38, 76, 26], [92, 76, 26]] as const) blob(x, y, r, 0.6)
  })

/** Tia sét gấp khúc từ mây xuống đất, dựng thành dải để thấy rõ ở mọi máy. */
function boltShape() {
  const points = [[0, 2.1], [0.16, 1.55], [-0.06, 1.4], [0.14, 0.82], [-0.05, 0.7], [0.06, 0]] as const
  const position: number[] = []
  const index: number[] = []
  points.forEach(([x, y], i) => {
    const w = 0.075 * (1 - i / points.length) + 0.012
    position.push(x - w, y, 0, x + w, y, 0)
    if (i > 0) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setIndex(index)
  return pinned(g)
}

function rainShape() {
  const at = new Float32Array(DROPS * 6)
  for (let i = 0; i < DROPS; i++) {
    const x = ((i * 0.618) % 1) * 8.4 - 4.2
    const y = ((i * 0.377) % 1) * RAIN_TOP
    const z = ((i * 0.731) % 1) * 2.4 - 1.2
    at.set([x, y, z, x + 0.03, y + 0.24, z], i * 6)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(at, 3))
  return pinned(g)
}

function Storm({ extras, still }: { extras: Extras; still: boolean }) {
  const root = useRef<Group>(null)
  const holder = useRef<Group>(null)
  const rain = useRef<LineSegments>(null)
  const bolts = useRef<(Mesh | null)[]>([])
  const puffs = useRef<(Sprite | null)[]>([])
  const [made] = useState(() => {
    const map = puffMap()
    const cloud = new SpriteMaterial({ map, color: DARK, transparent: true, depthWrite: false, opacity: 0.92, toneMapped: false })
    // Lớp trên bắt nắng nên sáng hơn: mây có khối, không thành vệt khói.
    const top = new SpriteMaterial({ map, color: PALE, transparent: true, depthWrite: false, toneMapped: false })
    return { map, cloud, top, bolt: boltShape(), rain: rainShape() }
  })
  useEffect(
    () => () => {
      made.map.dispose()
      made.cloud.dispose()
      made.top.dispose()
      made.bolt.dispose()
      made.rain.dispose()
    },
    [made],
  )
  useCompiled(holder)
  const seat = tilePlacement(extras.storm * 10 + 5)
  const away = Math.hypot(seat.x, seat.z)
  const out = { x: seat.x / away, z: seat.z / away }
  const raging = extras.act === 'storm'

  useFrame(({ camera, invalidate }) => {
    const group = root.current
    if (!group) return
    const now = performance.now()
    const t = still ? Infinity : now - extras.start
    const near = raging ? smoothstep(t, 0, STRIKE_MS) : 0
    // Mới có tin thì mây từ ngoài khơi trôi tới; quật xong thì tan dần.
    const arriving = extras.act === 'storm-warn' ? 1 - smoothstep(t, 0, 1800) : 0
    const gone = raging ? smoothstep(t, STORM_MS - 1300, STORM_MS - 200) : 0
    const eye = eyeOf(camera)
    const d = lerp(lerp(...OFFSHORE, eye.lean), OVER, near) + arriving * 3.5 + (split.on && !split.rafts ? GAP : 0)
    const y = lerp(PARKED_Y, STRIKE_Y, near)
    group.position.set(out.x * d, y, out.z * d)
    const flash = raging ? Math.max(0, ...FLASHES.map((at) => (t < at ? 0 : 1 - (t - at) / 260))) : still ? 0 : Math.max(0, Math.sin(now / 430) * Math.sin(now / 1370) - 0.86) * 4
    made.cloud.color.copy(DARK).lerp(LIT, clamp(flash, 0, 1) * 0.75)
    made.top.color.copy(PALE).lerp(LIT, clamp(flash, 0, 1) * 0.75)
    made.cloud.opacity = 0.92 * (1 - gone) * (1 - arriving * 0.8)
    made.top.opacity = made.cloud.opacity * 0.85
    if (!still)
      puffs.current.forEach((p, i) => {
        if (p) p.position.y = puffAt(i).y + Math.sin(now / 900 + i * 1.7) * 0.05
      })
    const falling = raging && t > 500 && gone < 1
    if (rain.current) {
      rain.current.visible = falling
      rain.current.position.y = -y
      if (falling) {
        const at = rain.current.geometry.attributes.position as BufferAttribute
        for (let i = 0; i < DROPS; i++) {
          const y = RAIN_TOP - ((now / 260 + i * 0.377 * RAIN_TOP * 7) % RAIN_TOP)
          at.setY(i * 2, y)
          at.setY(i * 2 + 1, y + 0.24)
        }
        at.needsUpdate = true
      }
    }
    bolts.current.forEach((b, i) => {
      if (!b) return
      const at = FLASHES[i]!
      b.visible = raging && t > at && t < at + 240
      b.rotation.y = eye.facing
    })
    if (raging || arriving > 0) invalidate()
  })
  return (
    <>
      <group ref={root} rotation={[0, seat.rotation, 0]}>
        <group ref={holder}>
          {Array.from({ length: PUFFS }, (_, i) => {
            const at = puffAt(i)
            return (
              <sprite
                key={i}
                ref={(p) => {
                  puffs.current[i] = p
                }}
                material={at.top ? made.top : made.cloud}
                position={[at.x, at.y, at.z]}
                scale={[at.s, at.s * 0.8, 1]}
                renderOrder={at.top ? 9 : 8}
              />
            )
          })}
          <lineSegments ref={rain} geometry={made.rain} renderOrder={7} frustumCulled={false} visible={false}>
            <lineBasicMaterial color="#CFE4FF" transparent opacity={0.65} depthWrite={false} toneMapped={false} />
          </lineSegments>
        </group>
      </group>
      {FLASHES.map((_, i) => {
        const tile = extras.hits.length > 0 ? extras.hits[i % extras.hits.length]! : extras.storm * 10 + 5
        const { x, z } = onTileNow(tile, i === 2 ? 0.2 : 0, -0.4)
        return (
          <mesh
            key={i}
            ref={(b) => {
              bolts.current[i] = b
            }}
            geometry={made.bolt}
            position={[x, 0.05, z]}
            visible={false}
            renderOrder={9}
          >
            <meshBasicMaterial color="#FFF7C2" toneMapped={false} side={2} />
          </mesh>
        )
      })}
    </>
  )
}

/** Sét Trời đánh xuống một ô (CN-41). */
function Thunder({ extras }: { extras: Extras }) {
  const bolt = useRef<Mesh>(null)
  const [shape] = useState(boltShape)
  useEffect(() => () => shape.dispose(), [shape])
  useCompiled(bolt)
  const { x, z } = onTileNow(extras.hits[0]!, 0, -0.4)
  const holder = useRef<Group>(null)
  useFrame(({ camera, invalidate }) => {
    const t = performance.now() - extras.start
    holder.current!.visible = THUNDER.some((from) => t > from && t < from + 220)
    holder.current!.rotation.y = eyeOf(camera).facing
    if (t < THUNDER[1]! + 400) invalidate()
  })
  return (
    <group ref={holder} position={[x, 0.05, z]} scale={[1.8, 3.4, 1.8]} visible={false}>
      <mesh ref={bolt} geometry={shape} renderOrder={9}>
        <meshBasicMaterial color="#FFF7C2" toneMapped={false} side={2} />
      </mesh>
    </group>
  )
}
const THUNDER = [520, 860] as const

/** Tên trộm, vali dạt bờ và cơn bão (CN-38); hai bộ hình dùng chung. Lỗi hay chưa tải xong thì bàn vẫn chơi được, thẻ báo đã nói đủ. */
export const Happenings = memo(function Happenings({ extras, still }: { extras: Extras; still: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [extras, still, invalidate])
  const { thief, drift, storm, act } = extras
  return (
    <Fallback fallback={null}>
      <Suspense fallback={null}>{(thief.tile >= 0 || act === 'catch') && <Thief extras={extras} still={still} />}</Suspense>
      {(drift >= 0 || act === 'drift') && <Suitcase extras={extras} still={still} />}
      {act === 'thunder' && extras.hits.length > 0 && !still && <Thunder key={extras.start} extras={extras} />}
      {storm >= 0 && <Storm key={storm} extras={extras} still={still} />}
    </Fallback>
  )
})
