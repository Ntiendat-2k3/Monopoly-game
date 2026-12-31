import { memo, Suspense, useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { CHARACTERS } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { characterStyle } from '../characters'
import { portraitUrl } from '../Portrait'
import { isCorner, isTurned, onTile, tilePlacement, widthAt, OWNER_BADGE_RADIUS, type BoardShape } from './layout'
import { paint } from './look'
import { ownerMarks, type OwnerMark } from './placement'

const CELL = 256
const BADGE_Y = 0.05

/** Mỗi huy hiệu một ô vuông lấy phần của nhân vật trong ảnh chung, xoay cùng chiều với chữ trên ô. */
function badgeGeometry(marks: OwnerMark[]) {
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (const m of marks) {
    const col = CHARACTERS.findIndex((c) => c.id === m.character)
    if (col < 0) continue
    const base = position.length / 3
    const flip = isTurned(m.tile) ? -1 : 1
    const centre = tilePlacement(m.tile)
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
      const p = onTile(m.tile, (u - 0.5) * 2 * OWNER_BADGE_RADIUS * flip, (0.5 - v) * 2 * OWNER_BADGE_RADIUS * flip)
      position.push(m.x + p.x - centre.x, BADGE_Y, m.z + p.z - centre.z)
      uv.push((col + u) / CHARACTERS.length, v)
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  return geometry
}

/** Viền quanh ô và nền phớt theo màu chủ, để nhìn cả bàn là biết đất của ai (YC-114). */
const EDGE = 0.1
function groundGeometry(marks: OwnerMark[], part: 'edge' | 'fill') {
  const position: number[] = []
  const color: number[] = []
  const index: number[] = []
  const tint = new Color()
  const quad = (tile: number, a0: number, a1: number, o0: number, o1: number) => {
    const base = position.length / 3
    const place = tilePlacement(tile)
    for (const [a, o] of [[a0, o1], [a1, o1], [a1, o0], [a0, o0]] as const) {
      const p = onTile(tile, (a * widthAt(place, o)) / place.width, o)
      position.push(p.x, part === 'edge' ? 0.047 : 0.044, p.z)
      color.push(tint.r, tint.g, tint.b)
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  for (const { tile, character } of marks) {
    if (isCorner(tile)) continue
    tint.set(characterStyle(character).face)
    const { width, depth } = tilePlacement(tile)
    const a = width / 2 - 0.02
    const o = depth / 2 - 0.02
    if (part === 'fill') quad(tile, -a, a, -o + 0.44, o)
    else {
      quad(tile, -a, a, o - EDGE, o)
      quad(tile, -a, a, -o, -o + EDGE)
      quad(tile, -a, -a + EDGE, -o, o)
      quad(tile, a - EDGE, a, -o, o)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(color, 3))
  geometry.setIndex(index)
  return geometry
}

function Ground({ marks }: { marks: OwnerMark[] }) {
  const invalidate = useThree((s) => s.invalidate)
  const [edge, fill] = useMemo(() => [groundGeometry(marks, 'edge'), groundGeometry(marks, 'fill')], [marks])
  useEffect(() => {
    invalidate()
    return () => {
      edge.dispose()
      fill.dispose()
    }
  }, [edge, fill, invalidate])
  return (
    <>
      <mesh geometry={fill} frustumCulled={false} renderOrder={1}>
        <meshBasicMaterial vertexColors toneMapped={false} transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <mesh geometry={edge} frustumCulled={false} renderOrder={1}>
        <meshBasicMaterial vertexColors toneMapped={false} transparent depthWrite={false} />
      </mesh>
    </>
  )
}

function Badges({ marks }: { marks: OwnerMark[] }) {
  const invalidate = useThree((s) => s.invalidate)
  const art = useTexture(CHARACTERS.map((c) => portraitUrl(c.id, 'idle')))
  // Cả bốn huy hiệu vẽ sẵn vào một ảnh: bao nhiêu ô có chủ cũng chỉ một lệnh vẽ.
  const atlas = useMemo(
    () =>
      paint(CELL * CHARACTERS.length, CELL, (g) =>
        CHARACTERS.forEach((c, i) => {
          const disc = (r: number, color: string) => {
            g.fillStyle = color
            g.beginPath()
            g.arc((i + 0.5) * CELL, CELL / 2, r, 0, Math.PI * 2)
            g.fill()
          }
          g.save()
          disc(CELL / 2, characterStyle(c.id).face)
          disc(106, '#fff')
          g.clip()
          g.drawImage(art[i]!.image as HTMLImageElement, i * CELL + 18, 18, 220, 220)
          g.restore()
        }),
      ),
    [art],
  )
  useEffect(() => () => atlas.dispose(), [atlas])
  const geometry = useMemo(() => badgeGeometry(marks), [marks])
  useEffect(() => {
    invalidate()
    return () => geometry.dispose()
  }, [geometry, invalidate])
  return (
    <mesh geometry={geometry} frustumCulled={false} renderOrder={2}>
      <meshBasicMaterial map={atlas} toneMapped={false} transparent depthWrite={false} />
    </mesh>
  )
}

/** Huy hiệu mặt nhân vật của chủ trên mỗi ô có chủ (CN-14/AC-05, YC-64). */
export const Owners = memo(function Owners({ snapshot, shape }: { snapshot: GameSnapshot; shape: BoardShape }) {
  // `snapshot` là đối tượng mới ở mỗi lần nhận state: chỉ dựng lại khi chủ ô thật sự đổi.
  const key = JSON.stringify([shape, ownerMarks(snapshot.owners, snapshot.players)])
  const marks = useMemo(() => (JSON.parse(key) as [BoardShape, OwnerMark[]])[1], [key])
  if (marks.length === 0) return null
  return (
    <Suspense fallback={null}>
      <Ground marks={marks} />
      <Badges marks={marks} />
    </Suspense>
  )
})
