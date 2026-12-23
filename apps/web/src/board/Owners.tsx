import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Color, Object3D, type InstancedMesh } from 'three'
import type { GameSnapshot } from '@benden/protocol'
import type { BadgeShape } from '../characters'
import { OWNER_BADGE_RADIUS, OWNER_STRIP_LENGTH } from './layout'
import { ownerMarks } from './placement'

type Spot = { x: number; z: number; rotationY: number; color: string }

/** Nhiều khối cùng hình, mỗi khối một màu, vẽ trong một lệnh. Dẹt sát mặt ô nên không đổ bóng. */
export function Marks({ spots, y, children }: { spots: Spot[]; y: number; children: ReactNode }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const at = new Object3D()
    const color = new Color()
    spots.forEach((s, i) => {
      at.position.set(s.x, y, s.z)
      at.rotation.y = s.rotationY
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

/** Số cạnh của lăng trụ; góc quay để nhìn từ góc ban đầu thì đúng dáng huy hiệu, không theo cạnh ô. */
const PRISM: Record<BadgeShape, { sides: number; turn: number }> = {
  diamond: { sides: 4, turn: Math.PI / 4 },
  square: { sides: 4, turn: 0 },
  circle: { sides: 24, turn: 0 },
  triangle: { sides: 3, turn: (-3 * Math.PI) / 4 },
}

/** Vạch màu và huy hiệu của chủ trên mép ngoài mỗi ô có chủ (CN-03/AC-20, YC-44). */
export function Owners({ snapshot }: { snapshot: GameSnapshot }) {
  const marks = ownerMarks(snapshot.owners, snapshot.players)
  if (marks.length === 0) return null
  return (
    <group>
      <Marks key={marks.length} y={0.025} spots={marks.map((m) => ({ ...m.strip, color: m.color }))}>
        <boxGeometry args={[OWNER_STRIP_LENGTH, 0.09, 0.09]} />
      </Marks>
      {(Object.keys(PRISM) as BadgeShape[]).map((shape) => {
        const spots = marks.filter((m) => m.shape === shape).map((m) => ({ ...m.badge, rotationY: PRISM[shape].turn, color: m.color }))
        if (spots.length === 0) return null
        return (
          <Marks key={`${shape}-${spots.length}`} y={0.04} spots={spots}>
            <cylinderGeometry args={[OWNER_BADGE_RADIUS, OWNER_BADGE_RADIUS, 0.09, PRISM[shape].sides]} />
          </Marks>
        )
      })}
    </group>
  )
}
