import { memo, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { PoliceCar as OldCar } from '../board/PoliceCar'
import { useCompiled } from '../board/warm'
import { blend } from './blend'
import { useModels } from './loadModels'
import { materialOf } from './materials'
import { toGeometry, type Part } from './models'

const SIZE = 0.15

/** Xe bán tải cảnh sát của v2; quân đứng ở thùng sau. Tải lỗi thì dùng xe của v1; đang tải thì để trống, vì đổi xe giữa lúc biên dịch làm bàn hiện chậm. */
export const PoliceCar = memo(function PoliceCar() {
  const models = useModels()
  if (models === 'lỗi') return <OldCar />
  return models && <Truck parts={models.bantai!} />
})

function Truck({ parts }: { parts: readonly Part[] }) {
  const meshes = useMemo(() => blend(parts).map((part) => ({ shape: toGeometry(part), material: materialOf(part.material) })), [parts])
  const holder = useRef<Group>(null)
  useCompiled(holder)
  // Mẫu có đầu xe về +X; trò chơi lái xe theo +Z.
  return (
    <group ref={holder}>
      <group rotation={[0, -Math.PI / 2, 0]} scale={SIZE}>
        {meshes.map((m, i) => (
          <mesh key={i} geometry={m.shape} material={m.material} castShadow receiveShadow dispose={null} />
        ))}
      </group>
    </group>
  )
}
