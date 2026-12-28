import { useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { left, town } from './holy'

/** Thứ thuộc về biển: đảo bay lên thì tụt xuống và trôi lại phía sau (CN-41). */
export function Sinking({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null)
  useFrame(() => {
    const g = group.current!
    g.visible = town.sea
    g.position.set(left.x, left.y, left.z)
  })
  return <group ref={group}>{children}</group>
}
