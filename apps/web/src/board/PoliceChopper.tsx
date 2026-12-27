import { memo, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshStandardMaterial, type Group, type Material } from 'three'
import { POLICE_PAINT, makeChopper } from './chopper'
import { useCompiled } from './warm'

const plain = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })

/** Trực thăng cảnh sát chở quân ra tù khi đảo đã vỡ (CN-39, YC-175). */
export const PoliceChopper = memo(function PoliceChopper({ paint = plain }: { paint?: () => Material }) {
  const chopper = useMemo(() => makeChopper(paint(), ...POLICE_PAINT, true), [paint])
  const holder = useRef<Group>(null)
  useCompiled(holder)
  useFrame(() => chopper.spin(performance.now() / 45))
  return (
    <group ref={holder}>
      <primitive object={chopper.all} />
    </group>
  )
})
