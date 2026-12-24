import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { BufferGeometry, Color, Float32BufferAttribute, Object3D, type InstancedMesh } from 'three'
import type { GameSnapshot } from '@benden/protocol'
import { isFlat, OWNER_BADGE_RADIUS } from './layout'
import { paint } from './look'
import { ownerMarks, type OwnerMark } from './placement'

const ART = import.meta.glob<string>('../assets/nhan-vat/quan/*.webp', { query: '?url', import: 'default', eager: true })
const NAMES = Object.keys(ART).map((path) => path.split('/').at(-1)!.replace('.webp', ''))

type Spot = { x: number; z: number; color: string }

/** Nhiều khối cùng hình, mỗi khối một màu, vẽ trong một lệnh. Dẹt sát mặt ô nên không đổ bóng. */
export function Marks({ spots, y, children }: { spots: Spot[]; y: number; children: ReactNode }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const at = new Object3D()
    const color = new Color()
    spots.forEach((s, i) => {
      at.position.set(s.x, y, s.z)
      at.updateMatrix()
      mesh.current!.setMatrixAt(i, at.matrix)
      mesh.current!.setColorAt(i, color.set(s.color))
    })
    mesh.current!.instanceMatrix.needsUpdate = true
    if (mesh.current!.instanceColor) mesh.current!.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, spots.length]} frustumCulled={false}>
      {children}
      <meshBasicMaterial />
    </instancedMesh>
  )
}

const CELL = 192
/** Phần mặt trong ảnh quân: trái, trên, rộng, cao (theo tỷ lệ của ảnh). */
const FACE = [0.12, 0.08, 0.76, 0.61] as const
/** Mặt nằm lọt trong vành màu. */
const FACE_RADIUS = OWNER_BADGE_RADIUS * 0.84
const FACE_Y = 0.052

/** Mỗi huy hiệu một ô vuông lấy phần mặt của nhân vật trong ảnh chung, xoay cùng chiều với chữ trên ô. */
function faceGeometry(marks: OwnerMark[]) {
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (const m of marks) {
    const col = NAMES.indexOf(m.character)
    if (col < 0) continue
    const base = position.length / 3
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
      const a = (u - 0.5) * 2 * FACE_RADIUS
      const b = (0.5 - v) * 2 * FACE_RADIUS
      position.push(m.x + (isFlat(m.tile) ? a : b), FACE_Y, m.z + (isFlat(m.tile) ? b : -a))
      uv.push((col + u) / NAMES.length, v)
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  return geometry
}

function Faces({ marks }: { marks: OwnerMark[] }) {
  const invalidate = useThree((s) => s.invalidate)
  const art = useTexture(NAMES.map((name) => ART[`../assets/nhan-vat/quan/${name}.webp`]!))
  // Cả bốn mặt vẽ sẵn vào một ảnh: bao nhiêu ô có chủ cũng chỉ một lệnh vẽ.
  const atlas = useMemo(
    () =>
      paint(CELL * NAMES.length, CELL, (g) =>
        art.forEach((texture, i) => {
          const image = texture.image as HTMLImageElement
          const [x, y, w, h] = FACE
          g.save()
          g.beginPath()
          g.arc((i + 0.5) * CELL, CELL / 2, CELL / 2 - 2, 0, Math.PI * 2)
          g.clip()
          g.fillStyle = '#FFF6E6'
          g.fillRect(i * CELL, 0, CELL, CELL)
          g.drawImage(image, x * image.width, y * image.height, w * image.width, h * image.height, i * CELL, 0, CELL, CELL)
          g.restore()
        }),
      ),
    [art],
  )
  useEffect(() => () => atlas.dispose(), [atlas])
  const geometry = useMemo(() => faceGeometry(marks), [marks])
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
export function Owners({ snapshot }: { snapshot: GameSnapshot }) {
  // `snapshot` là đối tượng mới ở mỗi lần nhận state: chỉ dựng lại khi chủ ô thật sự đổi.
  const key = JSON.stringify(ownerMarks(snapshot.owners, snapshot.players))
  const marks = useMemo(() => JSON.parse(key) as OwnerMark[], [key])
  if (marks.length === 0) return null
  return (
    <group>
      <Marks key={marks.length} y={0.03} spots={marks}>
        <cylinderGeometry args={[OWNER_BADGE_RADIUS, OWNER_BADGE_RADIUS, 0.04, 32]} />
      </Marks>
      <Suspense fallback={null}>
        <Faces marks={marks} />
      </Suspense>
    </group>
  )
}
