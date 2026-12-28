import { memo, Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { MathUtils, SRGBColorSpace, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import { hauntedTiles } from '@benden/rules'
import { characterStyle } from '../characters'
import { BOO_MS, type Extras } from './acts'
import { Fallback } from './Fallback'
import { onTileNow, placeNow } from './layout'
import { paint } from './look'
import { pin } from './pinned'
import { moved } from './rest'
import { CARD, eyeOf, stand } from './stand'
import { ART } from './Tokens'
import { useCompiled } from './warm'

const { lerp, smoothstep } = MathUtils

/** Ma bay từ ô này sang ô kia, và cả cảnh hù: mili giây. */
const GLIDE_MS = 900
/** Đứng phóng to cho kịp nhìn, rồi mới tan. */
const HOLD_MS = 500
const FADE_MS = 700
/** Hù thì phóng to gấp chừng này. */
const BOO = 2.4
const HAZE = 0.82

/** Nằm trên lớp màu của chủ ô (`Owners`). */
const MIST_Y = 0.056

/** Chỗ ma lơ lửng: lệch khỏi giữa ô cho khỏi che quân đang đứng đó. */
const hover = (tile: number) => onTileNow(tile, 0.26, -0.1)

/** Chân ma tan dần thành ba vạt áo; `alphaMap` đọc độ sáng. */
function useShroud() {
  const map = useMemo(
    () =>
      paint(64, 80, (g) => {
        g.fillStyle = '#000'
        g.fillRect(0, 0, 64, 80)
        const fill = g.createLinearGradient(0, 46, 0, 80)
        fill.addColorStop(0, '#FFF')
        fill.addColorStop(1, '#333')
        g.fillStyle = fill
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(64, 0)
        g.lineTo(64, 66)
        for (const [x, y] of [[53, 80], [43, 66], [32, 80], [21, 66], [11, 80], [0, 66]] as const) g.lineTo(x, y)
        g.fill()
      }),
    [],
  )
  useEffect(() => () => map.dispose(), [map])
  return map
}

function Ghost({ ghost, extras, still }: { ghost: Extras['ghosts'][number]; extras: Extras; still: boolean }) {
  const map = useTexture(ART[`../assets/nhan-vat/quan/${characterStyle(ghost.character).id}.webp`]!, (t) => {
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 8
  })
  const shroud = useShroud()
  const root = useRef<Group>(null)
  const card = useRef<Mesh>(null)
  const skin = useRef<MeshBasicMaterial>(null)
  /** Chỗ đang bay tới, chỗ xuất phát và lúc bắt đầu bay */
  const trip = useRef({ tile: ghost.tile, x: NaN, z: NaN, start: -Infinity })
  useCompiled(card)
  useFrame(({ camera, invalidate }) => {
    const group = root.current
    if (!group) return
    const now = performance.now()
    const eye = eyeOf(camera)
    const go = trip.current
    if (go.tile !== ghost.tile) trip.current = { tile: ghost.tile, x: group.position.x, z: group.position.z, start: now }
    const { x: fromX, z: fromZ, start } = trip.current
    const end = hover(ghost.tile)
    const f = still ? 1 : smoothstep((now - start) / GLIDE_MS, 0, 1)
    let x = f < 1 ? lerp(fromX, end.x, f) : end.x
    let z = f < 1 ? lerp(fromZ, end.z, f) : end.z
    let k = eye.size
    let haze = HAZE
    const t = now - extras.start
    const booing = !still && extras.act === 'scare' && extras.scarer === ghost.id && t < BOO_MS + HOLD_MS + FADE_MS
    if (booing) {
      const rush = smoothstep(t, 0, BOO_MS)
      const fade = smoothstep(t, BOO_MS + HOLD_MS, BOO_MS + HOLD_MS + FADE_MS)
      const at = onTileNow(extras.from, 0, 0)
      x = lerp(x, at.x, rush * (1 - fade))
      z = lerp(z, at.z, rush * (1 - fade))
      k *= lerp(1, BOO, rush * (1 - fade))
      haze = lerp(HAZE, 0.95, rush * (1 - fade))
    }
    if (f < 1 || booing) {
      invalidate()
      moved()
    }
    const bob = still ? 0 : Math.sin(now / 620 + ghost.tile)
    group.position.set(x, 0.22 + 0.07 * bob, z)
    stand(group, eye, k)
    if (card.current) card.current.rotation.z = 0.08 * bob
    if (skin.current) skin.current.opacity = haze
  })
  return (
    <group ref={root}>
      <mesh ref={card} renderOrder={10}>
        <planeGeometry ref={pin} args={[...CARD]} />
        <meshBasicMaterial ref={skin} map={map} alphaMap={shroud} color="#A9A2FF" transparent opacity={HAZE} depthWrite={false} toneMapped={false} side={2} />
      </mesh>
    </group>
  )
}

/** Khói tím trên các ô đang bị ám: nhìn là biết chỗ nào nên né. */
function Mist({ tiles }: { tiles: readonly number[] }) {
  const map = useMemo(
    () =>
      paint(128, 128, (g) => {
        const fill = g.createRadialGradient(64, 64, 6, 64, 64, 62)
        fill.addColorStop(0, 'rgba(98,52,196,0.9)')
        fill.addColorStop(0.6, 'rgba(98,52,196,0.62)')
        fill.addColorStop(1, 'rgba(98,52,196,0)')
        g.fillStyle = fill
        g.fillRect(0, 0, 128, 128)
      }),
    [],
  )
  useEffect(() => () => map.dispose(), [map])
  return tiles.map((tile) => {
    const { x, z, y = 0, rotation } = placeNow(tile)
    return (
      <mesh key={tile} position={[x, y + MIST_Y, z]} rotation={[-Math.PI / 2, 0, rotation]} renderOrder={4}>
        <planeGeometry args={[1.15, 1.6]} />
        <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    )
  })
}

/** Ma cháy túi (CN-40); hai bộ hình dùng chung. Lỗi hay chưa tải xong thì bàn vẫn chơi được, thẻ báo đã nói đủ. */
export const Ghosts = memo(function Ghosts({ extras, still }: { extras: Extras; still: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [extras, still, invalidate])
  const haunted = [...new Set(extras.ghosts.flatMap((g) => (g.haunting ? hauntedTiles(g.tile, extras.isle) : [])))]
  return (
    <Fallback fallback={null}>
      <Mist tiles={haunted} />
      {extras.ghosts.map((g) => (
        <Suspense key={g.id} fallback={null}>
          <Ghost ghost={g} extras={extras} still={still} />
        </Suspense>
      ))}
    </Fallback>
  )
})
