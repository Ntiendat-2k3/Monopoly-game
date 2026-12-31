import { Suspense, useEffect, useRef, type RefObject, type ComponentType } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { CylinderGeometry, MathUtils, SRGBColorSpace, TorusGeometry, Vector3, type Group, type Mesh } from 'three'
import type { GameSnapshot } from '@benden/protocol'
import { BOARD, CLOUD_BASE } from '@benden/rules'
import { characterStyle } from '../characters'
import type { Playing } from './Dice'
import type { Extras } from './acts'
import { Fallback } from './Fallback'
import { split, tokenPlacement, type Spot } from './layout'
import { DICE_MS } from './motion'
import { GLAZE, painted } from './parts'
import { fold, folded } from './fold'
import { pin, pinned } from './pinned'
import { PoliceCar } from './PoliceCar'
import { placeLifted, placeMoving, placeRiding } from './pose'
import { moved } from './rest'
import { carAt, chopperAt, rideMs } from './ride'
import { SEA_Y, afloat, flood } from './sinking'
import { CARD, eyeOf, stand } from './stand'
import { useCompiled } from './warm'

export const ART = import.meta.glob<string>('../assets/nhan-vat/quan/*.webp', { query: '?url', import: 'default', eager: true })

/** Đứng chung ô thì nhỏ lại cho khỏi đè nhau. */
const CROWDED = 0.72
/** Quân ngồi trên xe thì nhỏ lại cho vừa thùng; nhìn từ trên xuống thì xe to thêm, quân nhỏ thêm, không thì quân che mất xe. */
const SEATED = [0.8, 0.6] as const
const CAR = [1, 1.35] as const

/** Dây cẩu của trực thăng, dài 1, gốc ở đầu dưới. */
const ROPE = pinned(painted([[new CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0), '#3A3F45']]))
const CHOPPER = [1.7, 1.75] as const
/** Trực thăng cao hơn chân quân bao nhiêu; nhìn thẳng từ trên xuống thì dạt lên phía trên màn hình bấy nhiêu, không thì che mất quân. */
const ABOVE = [1.75, 1.3] as const
const BESIDE = 1
const UP = new Vector3(0, 1, 0)
const low = new Vector3()
const high = new Vector3()

/** Bị sóng đẩy, bị thổi, đổi chỗ: nhảy vòng cung tới chỗ mới. Gần hơn chừng này là nhích chỗ trong cùng ô, không nhảy. */
const HOP_MS = 1000
const HOP_FROM = 0.9
type Hop = Spot & { start: number }

/** Phao cứu sinh, sọc đỏ trắng: đảo chìm thì quân nổi trên phao (CN-39). */
const FLOAT = pinned(painted(Array.from({ length: 8 }, (_, i) => [new TorusGeometry(0.34, 0.1, 10, 5, Math.PI / 4).rotateZ((i * Math.PI) / 4).rotateX(Math.PI / 2), i % 2 ? '#FFF6E6' : '#F0432A'] as const)))

/** Tấm đứng in hình nhân vật; mất kết nối thì mờ đi. */
function Card({ url, dim }: { url: string; dim: boolean }) {
  const map = useTexture(url, (t) => {
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 8
  })
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [map, invalidate])
  const card = useRef<Mesh>(null)
  useCompiled(card)
  return (
    <mesh ref={card} castShadow>
      <planeGeometry ref={pin} args={[...CARD]} />
      <meshStandardMaterial map={map} emissiveMap={map} emissive="#FFFFFF" emissiveIntensity={dim ? 0.05 : 0.35} color={dim ? '#7C86B8' : '#FFFFFF'} alphaTest={0.5} roughness={0.6} side={2} />
    </mesh>
  )
}

const NOBODY = {}
const NO_GHOSTS: Extras['ghosts'] = []

export function Tokens({
  snapshot,
  me,
  playing,
  points,
  away = NOBODY,
  ghosts = NO_GHOSTS,
  still = false,
  Police = PoliceCar,
  Chopper,
}: {
  snapshot: GameSnapshot
  me: string | null
  playing: RefObject<Playing | null>
  /** Chỗ quân đang đứng, theo thứ tự ghế; cập nhật tại đây mỗi khung vẽ để công trình biết mà mờ đi */
  points: readonly Vector3[]
  /** Sóng chưa tới: ai còn đứng ở ô khe nào (CN-39) */
  away?: Readonly<Record<string, number>>
  /** Ai đã hóa ma thì `Ghosts` vẽ, quân thôi hiện (CN-40) */
  ghosts?: Extras['ghosts']
  /** Giảm chuyển động: đổi chỗ là đổi ngay */
  still?: boolean
  /** Xe cảnh sát của bộ hình */
  Police?: ComponentType
  /** Trực thăng cảnh sát; chỉ dựng khi đảo sắp vỡ hay đã vỡ */
  Chopper?: ComponentType
}) {
  const ids = Object.keys(snapshot.players)
  const groups = useRef<(Group | null)[]>([])
  /** Chỗ quân đứng ngay trước lúc đi */
  const origins = useRef<Spot[]>([])
  const hops = useRef(new Map<string, Hop>())
  const floats = useRef<(Mesh | null)[]>([])
  /** Khung trước đảo đã vỡ chưa: lúc đổi thì quân ở luôn chỗ mới, không nhảy */
  const wasSplit = useRef(split.on || split.sky || split.tet)
  const car = useRef<Group>(null)
  const chopper = useRef<Group>(null)
  const rope = useRef<Mesh>(null)
  // Ưu tiên -1: chạy trước phần làm mờ trong cùng khung vẽ.
  useFrame(({ invalidate, camera }) => {
    const move = playing.current?.move
    const elapsed = playing.current ? performance.now() - playing.current.start : 0
    const eye = eyeOf(camera)
    const { lean, size } = eye
    const t = elapsed - DICE_MS
    const carSize = size * MathUtils.lerp(...CAR, lean)
    const riding = !!move?.ride && !move.air && t < rideMs(move.from)
    if (chopper.current) chopper.current.visible = false
    if (rope.current) rope.current.visible = false
    if (car.current) {
      car.current.visible = riding
      if (riding) {
        const at = carAt(move.from, t)
        car.current.position.set(at.x, 0.015 + 0.04 * Math.max(0, at.drive - 0.9) * 10, at.z)
        car.current.rotation.y = at.heading
        car.current.scale.setScalar(carSize)
      }
    }
    const tileOf = (id: string) => away[id] ?? snapshot.players[id]!.position
    const settled = wasSplit.current === (split.on || split.sky || split.tet) && split.part === 1 && !still
    wasSplit.current = split.on || split.sky || split.tet
    const now = performance.now()
    const gone = (id: string) => ghosts.some((g) => g.id === id)
    ids.forEach((id, i) => {
      const group = groups.current[i]
      if (!group) return
      group.visible = !gone(id)
      if (!group.visible) {
        // Ma không đè lên nhà: đừng làm mờ nhà ở chỗ quân cũ.
        points[i]?.set(0, -99, 0)
        const ring = floats.current[i]
        if (ring) ring.visible = false
        return
      }
      const tile = tileOf(id)
      const here = ids.filter((other) => tileOf(other) === tile && !gone(other))
      const end = tokenPlacement(tile, here.indexOf(id), here.length)
      let walking = false
      if (move?.player === id) {
        const from = origins.current[i] ?? tokenPlacement(move.from)
        walking = move.air ? placeLifted(group.position, from, end, t) : move.ride ? placeRiding(group.position, move.from, from, end, t, carSize) : placeMoving(group.position, move, from, tokenPlacement, end, elapsed)
        if (walking) {
          moved()
          invalidate()
        }
      } else {
        const from = origins.current[i]
        if (from && settled && Math.hypot(from.x - end.x, from.z - end.z) > HOP_FROM) hops.current.set(id, { ...from, start: now })
        const hop = hops.current.get(id)
        const f = hop ? (now - hop.start) / HOP_MS : 1
        if (hop && f < 1 && settled) {
          const e = MathUtils.smoothstep(f, 0, 1)
          group.position.set(MathUtils.lerp(hop.x, end.x, e), MathUtils.lerp(hop.y ?? 0, end.y ?? 0, e) + 1.6 * Math.sin(Math.PI * f), MathUtils.lerp(hop.z, end.z, e))
          moved()
          invalidate()
        } else {
          hops.current.delete(id)
          group.position.set(end.x, end.y ?? 0, end.z)
        }
      }
      if (!walking) origins.current[i] = end
      // Bàn đang mở ra thành chữ U: quân đứng trên ô, bay cùng ô (CN-42).
      if (!walking && fold.x > 0) {
        const at = folded(end, tile)
        group.position.set(at.x, at.y, at.z)
      }
      // Đứng trên ô khe thì nhấp nhô theo ô lúc sóng dội.
      if (!walking && tile >= BOARD.length && tile < CLOUD_BASE) group.position.y -= 0.62 * flood.surge
      const ring = floats.current[i]
      if (ring) ring.visible = false
      // Mảnh đang ngập (CN-39): đứng thì đeo phao nổi tại ô, đi thì lội qua.
      const float = afloat(group.position.x, group.position.z, walking || still ? 0 : 0.03 * Math.sin(now / 520 + i * 1.9))
      group.position.y += float
      if (ring && float < SEA_Y / 2 && !walking) {
        ring.visible = true
        ring.position.copy(group.position)
        ring.position.y += 0.02
        ring.rotation.set(0, 0, 0)
        ring.scale.setScalar(size)
      }
      if (flood.deep > 0) {
        // Đảo chìm dưới chân: quân nổi trên phao, trôi một vòng theo xoáy rồi về đúng ô.
        const { x, z } = group.position
        const ground = flood.tiltX * x + flood.tiltZ * z - flood.deep
        const a = flood.swirl * Math.PI * 2
        const pull = 1 - 0.3 * Math.sin(flood.swirl * Math.PI)
        const bob = SEA_Y + 0.05 * Math.sin(now / 420 + i * 1.9)
        group.position.set((x * Math.cos(a) - z * Math.sin(a)) * pull, Math.max(ground, flood.deep > 0.2 ? bob : ground), (x * Math.sin(a) + z * Math.cos(a)) * pull)
        if (ring) {
          ring.visible = flood.deep > 0.2 && ground < bob + 0.12
          ring.position.copy(group.position)
          ring.position.y += 0.02
          ring.rotation.set(0.12 * Math.sin(now / 590 + i), now / 2000, 0.12 * Math.cos(now / 710 + i))
          ring.scale.setScalar(size)
        }
      }
      const k = size * (walking && move?.ride && !move.air ? MathUtils.lerp(...SEATED, lean) : !walking && here.length > 1 ? CROWDED : 1)
      stand(group, eye, k)
      points[i]?.copy(group.position)
      if (walking && move?.air && chopper.current && rope.current) {
        const fly = chopperAt(origins.current[i] ?? tokenPlacement(move.from), end, Math.max(0, t))
        const side = -BESIDE * lean * size
        chopper.current.visible = true
        chopper.current.position.set(
          fly.x + Math.sin(fly.heading) * fly.ahead + Math.sin(eye.facing) * side,
          fly.y + MathUtils.lerp(...ABOVE, lean) * size + fly.rise,
          fly.z + Math.cos(fly.heading) * fly.ahead + Math.cos(eye.facing) * side,
        )
        chopper.current.rotation.set(fly.pitch, fly.heading, 0, 'YXZ')
        chopper.current.scale.setScalar(size * MathUtils.lerp(...CHOPPER, lean))
        // Dây nối từ đỉnh đầu quân lên bụng trực thăng.
        rope.current.visible = fly.rope
        low.set(0, (CARD[1] / 2 - 0.08) * k, 0).applyQuaternion(group.quaternion).add(group.position)
        high.copy(chopper.current.position)
        rope.current.position.copy(low)
        high.sub(low)
        rope.current.scale.set(size, high.length(), size)
        rope.current.quaternion.setFromUnitVectors(UP, high.normalize())
      }
    })
  }, -1)
  return (
    <group>
      <group ref={car} visible={false}>
        <Police />
      </group>
      {Chopper && (
        <>
          <group ref={chopper} visible={false}>
            <Chopper />
          </group>
          <mesh ref={rope} geometry={ROPE} material={GLAZE} visible={false} dispose={null} />
        </>
      )}
      {ids.map((id, i) => (
        <mesh
          key={`phao-${id}`}
          ref={(m) => {
            floats.current[i] = m
          }}
          geometry={FLOAT}
          material={GLAZE}
          visible={false}
          renderOrder={6}
          dispose={null}
        />
      ))}
      {ids.map((id, i) => {
        const player = snapshot.players[id]!
        const { id: character } = characterStyle(player.character)
        return (
          <group
            key={id}
            ref={(g) => {
              groups.current[i] = g
            }}
          >
            <Fallback fallback={null}>
              <Suspense fallback={null}>
                {id === me && (
                  <mesh position={[0, 0, -0.02]}>
                    <circleGeometry ref={pin} args={[0.43, 40]} />
                    <meshBasicMaterial color="#FFB829" toneMapped={false} />
                  </mesh>
                )}
                <Card url={ART[`../assets/nhan-vat/quan/${character}.webp`]!} dim={!player.connected} />
              </Suspense>
            </Fallback>
          </group>
        )
      })}
    </group>
  )
}
