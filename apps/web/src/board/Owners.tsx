import { memo, Suspense, useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { CHARACTERS } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { characterStyle } from '../characters'
import { portraitUrl } from '../Portrait'
import { isTurned, onTile, tilePlacement, OWNER_BADGE_RADIUS } from './layout'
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
      <meshBasicMaterial map={atlas} transparent depthWrite={false} />
    </mesh>
  )
}

/** Huy hiệu mặt nhân vật của chủ trên mỗi ô có chủ (CN-14/AC-05, YC-64). */
export const Owners = memo(function Owners({ snapshot }: { snapshot: GameSnapshot }) {
  // `snapshot` là đối tượng mới ở mỗi lần nhận state: chỉ dựng lại khi chủ ô thật sự đổi.
  const key = JSON.stringify(ownerMarks(snapshot.owners, snapshot.players))
  const marks = useMemo(() => JSON.parse(key) as OwnerMark[], [key])
  if (marks.length === 0) return null
  return (
    <Suspense fallback={null}>
      <Badges marks={marks} />
    </Suspense>
  )
})
