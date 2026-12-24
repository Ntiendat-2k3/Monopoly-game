import { memo, useMemo } from 'react'
import { CylinderGeometry } from 'three'
import { Kit } from './townShape'

/** Xe bán tải của cảnh sát, đầu xe về +Z: buồng lái phía trước, quân đứng ở thùng sau. */
function build() {
  const k = new Kit()
  const [cream, blue, ink] = ['#FFF6E6', '#2F5BD0', '#3B3166']
  k.box(0.36, 0.1, 0.78, cream, 0, 0.07, 0)
  k.box(0.37, 0.045, 0.79, blue, 0, 0.09, 0)
  k.box(0.33, 0.17, 0.27, cream, 0, 0.17, 0.12)
  k.box(0.34, 0.1, 0.2, '#4C86B8', 0, 0.21, 0.12)
  k.box(0.27, 0.1, 0.28, '#4C86B8', 0, 0.21, 0.125)
  k.box(0.3, 0.03, 0.06, ink, 0, 0.34, 0.12)
  k.box(0.13, 0.055, 0.075, '#FF3B4E', 0.08, 0.355, 0.12)
  k.box(0.13, 0.055, 0.075, '#3C7BFF', -0.08, 0.355, 0.12)
  for (const x of [-0.17, 0.17]) k.box(0.02, 0.1, 0.36, blue, x, 0.17, -0.2)
  k.box(0.36, 0.1, 0.02, blue, 0, 0.17, -0.38)
  for (const x of [-0.18, 0.18]) for (const z of [-0.24, 0.24]) k.put(new CylinderGeometry(0.08, 0.08, 0.06, 12), ink, x, 0.08, z, 0, 0, Math.PI / 2)
  for (const x of [-0.12, 0.12]) k.box(0.07, 0.04, 0.02, '#FFE98A', x, 0.11, 0.39)
  return k.merge()
}

export const PoliceCar = memo(function PoliceCar() {
  const shape = useMemo(build, [])
  return (
    <mesh geometry={shape} castShadow>
      {/* Cùng tham số với thị trấn để dùng chung chương trình vẽ. */}
      <meshStandardMaterial vertexColors roughness={0.85} side={2} />
    </mesh>
  )
})
