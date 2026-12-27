import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, Quaternion, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ROW_SHADOW } from '../board/parts'
import { useCompiled } from '../board/warm'
import { seam } from './seam'
import { UNDERWATER_GLSL, shared, texture } from './shared'
import { coast, landHeight, rayTo } from './shore'
import { island } from './split'

/*
 * Bốn mảnh đảo vừa từ đáy biển lên (CN-39): vách đá dọc hai đường nứt, cột Long Cung gãy, san hô. Đứng theo toạ độ đảo còn
 * nguyên nên dạt cùng đảo.
 */

const { sin, cos, PI, min, hypot, abs, asin, atan2 } = Math

/** Vách đá: mỗi điểm mép có chỗ đứng, hướng lùi vào đất, độ cao mép. */
type Edge = readonly [x: number, z: number, backX: number, backZ: number, top: number]
const DROP = [0, -0.1, -0.22, -0.36, -0.5]

function cliffs(): BufferGeometry {
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  /** `side`: đứng bên nào đường nứt, 0 là không theo đường nứt; `quarter`: đường dọc là đường ngang quay một phần tư vòng. */
  const strip = (edge: readonly Edge[], side: number, quarter: boolean) =>
    edge.forEach(([x, z, bx, bz, top], i) =>
      DROP.forEach((y, j) => {
        const n = position.length / 3
        const back = 0.006 + (j === 0 ? 0 : 0.05 + 0.07 * sin(i * 1.7 + j * 2.1) + 0.03 * j)
        const X = x + bx * back
        const Z = z + bz * back
        const line = seam(X) + side * 0.006
        const kept = side !== 0 && (Z - line) * side < 0 ? line : Z
        if (quarter) position.push(-kept, top + y, X)
        else position.push(X, top + y, kept)
        uv.push(i * 0.09, y * 0.5)
        if (i > 0 && j > 0) index.push(n, n - 1, n - DROP.length - 1, n, n - DROP.length - 1, n - DROP.length)
      }),
    )
  for (const quarter of [false, true])
    for (const side of [1, -1])
      for (const way of [1, -1]) {
        const edge: Edge[] = []
        for (let along = 2.1; along < 9.6; along += 0.12) {
          const x = along * way
          const z = seam(x)
          const d = quarter ? coast(-z, x) : coast(x, z)
          if (hypot(x, z) < 2.22 || d > 0.4) continue
          edge.push([x, z, 0, side, (d < -1.15 ? -0.012 : landHeight(d)) + 0.004])
        }
        strip(edge, side, quarter)
      }
  // Lòng hồ cũ, nay thông ra biển.
  const right = asin(seam(2.17) / 2.23)
  const left = PI - asin(seam(-2.17) / 2.23)
  const seams = [right, right + PI / 2, left, left + PI / 2, right + 2 * PI]
  for (let k = 0; k < 4; k++) {
    const [from, to] = [seams[k]! + 0.03, seams[k + 1]! - 0.03]
    strip(
      Array.from({ length: 31 }, (_, i): Edge => {
        const a = from + ((to - from) * i) / 30
        const n = 0.15 + 0.85 * min(1, min(a - from, to - a) / 0.3)
        return [cos(a) * 2.24, sin(a) * 2.24, cos(a) * n, sin(a) * n, -0.02]
      }),
      0,
      false,
    )
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new Float32BufferAttribute(position, 3))
  shape.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}

/** Đá, phần dưới mép nước thì ngả màu nước. `fade`: chân vách tan vào nước. */
export function wetStone(tint: string, fade = false): MeshStandardMaterial {
  const stone = new MeshStandardMaterial({ map: texture('da_d'), normalMap: texture('da_n'), roughness: 0.75, side: DoubleSide, transparent: fade })
  stone.color.set(tint).multiplyScalar(2.1)
  stone.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared)
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWet;').replace(
      '#include <project_vertex>',
      /* glsl */ `#include <project_vertex>
      vec4 wetAt = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wetAt = instanceMatrix * wetAt;
      #endif
      vWet = (modelMatrix * wetAt).xyz;`,
    )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWet;\nuniform float uTime;\n${UNDERWATER_GLSL}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(0.42, 0.6, 0.5), vec3(1.0), smoothstep(-0.34, -0.1, vWet.y));${fade ? '\ndiffuseColor.a *= smoothstep(-0.5, -0.3, vWet.y);' : ''}`)
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = underwater(gl_FragColor.rgb, vWet);\n#include <tonemapping_fragment>')
  }
  stone.customProgramCacheKey = () => `v2-wet-stone-${fade}`
  return stone
}

/** Cột đá Long Cung: thân có rãnh, có đế; `high` là phần còn lại, `capped` là còn đầu cột. */
function column(high: number, capped: boolean): BufferGeometry {
  const shaft = new CylinderGeometry(0.115, 0.135, high, 20, 6)
  const at = shaft.attributes.position!
  for (let i = 0; i < at.count; i++) {
    const [x, z] = [at.getX(i), at.getZ(i)]
    const a = atan2(z, x)
    if (hypot(x, z) > 0.05) {
      const k = 1 - 0.09 * (0.5 + 0.5 * cos(a * 10))
      at.setX(i, x * k)
      at.setZ(i, z * k)
    }
    if (!capped && at.getY(i) > high / 2 - 0.01) at.setY(i, at.getY(i) + 0.09 * sin(a * 2 + high * 9))
  }
  shaft.computeVertexNormals()
  shaft.translate(0, high / 2, 0)
  const parts: BufferGeometry[] = [shaft, new CylinderGeometry(0.17, 0.2, 0.09, 20).translate(0, 0.045, 0)]
  if (capped) parts.push(new CylinderGeometry(0.19, 0.13, 0.1, 20).translate(0, high + 0.03, 0), new RoundedBoxGeometry(0.42, 0.07, 0.42, 2, 0.02).translate(0, high + 0.1, 0))
  return mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!
}

/** Một bụi san hô: thân cong toả ra, đầu nhánh nhạt màu. */
function coral(seed: number): BufferGeometry {
  const parts: BufferGeometry[] = []
  let n = seed
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647
  const up = new Vector3(0, 1, 0)
  const grow = (at: Vector3, way: Vector3, length: number, r: number, deep: number) => {
    const branch = new CylinderGeometry(r * 0.72, r, length, 6, 1).translate(0, length / 2, 0)
    branch.applyMatrix4(new Matrix4().compose(at, new Quaternion().setFromUnitVectors(up, way), new Vector3(1, 1, 1)))
    const p = branch.attributes.position!
    const color: number[] = []
    for (let i = 0; i < p.count; i++) {
      const k = 0.55 + 0.75 * min(1, Math.max(0, p.getY(i))) ** 1.4
      color.push(k, k, k)
    }
    branch.setAttribute('color', new Float32BufferAttribute(color, 3))
    parts.push(branch)
    if (deep === 0) return
    const tip = at.clone().addScaledVector(way, length * 0.94)
    const forks = random() > 0.5 ? 3 : 2
    for (let i = 0; i < forks; i++) {
      const turn = new Vector3(random() - 0.5, 0.15 + random() * 0.3, random() - 0.5).multiplyScalar(1.25)
      grow(tip, way.clone().add(turn).normalize(), length * (0.62 + 0.25 * random()), r * 0.7, deep - 1)
    }
  }
  for (let i = 0; i < 4; i++) grow(new Vector3(0, -0.03, 0), new Vector3(random() - 0.5, 0.9, random() - 0.5).normalize(), 0.34, 0.085, 2)
  return mergeGeometries(parts)!
}

/** Cột đứng: x, z, cao, còn đầu cột. Tránh các ô và đường quân đi. */
const STANDING: readonly (readonly [number, number, number, boolean])[] = [
  [-2.75, 0.32, 1.15, true], [-2.55, 1.35, 0.55, false], [2.8, -0.35, 0.8, false], [2.5, 1.4, 1.15, true], [-2.7, -1.35, 0.75, false],
  [2.62, -1.42, 1.05, true], [-1.6, -2.35, 1.15, true], [1.55, -2.42, 0.45, false], [-7, 0.35, 0.9, true], [7.1, -0.4, 0.6, false],
  [7.05, -1.45, 1, true], [-6.9, -1.6, 0.5, false], [0.4, 2.8, 1.1, true], [-1.45, 2.6, 0.5, false], [-0.4, -2.85, 0.6, false],
  [0.4, 7.05, 0.95, true], [-1.5, 7, 0.5, false], [-0.45, -7, 1, true], [1.5, -6.95, 0.5, false],
]
/** Cột nằm đổ: x, z, xoay. */
const FALLEN = [[-2.95, 2, 0.5], [2.85, -2.05, 2.2], [6.8, 2.1, 1.1]] as const
const CORAL_COLORS = ['#ff5a4e', '#ff8fb0', '#ffb347', '#b06cf0', '#38d6c4']

/** Chỗ mọc san hô: dọc hai mép nước và quanh bãi cát, chừa hàng ô và chỗ rồng nằm. */
function reefs(): (readonly [number, number, number])[] {
  const spots: (readonly [number, number, number])[] = []
  for (const quarter of [false, true])
    for (let x = -9; x < 9; x += 0.42)
      for (const side of [1, -1]) {
        const a = x + 0.2 * sin(x * 9 + side)
        const b = seam(a) + side * (0.14 + 0.16 * abs(sin(x * 5)))
        const [X, Z] = quarter ? [-b, a] : [a, b]
        const d = coast(X, Z)
        if (d > 0.1 || (abs(a) > 4 && abs(a) < 6.45) || hypot(X, Z) < 2.6 || abs(sin(x * 3.3 + side)) <= 0.45) continue
        spots.push([X, d < -1.15 ? 0 : landHeight(d), Z])
      }
  for (let i = 0; i < 46; i++) {
    const a = i * 2.399
    const r = rayTo(a, -0.35 + 0.45 * ((i * 0.618) % 1))
    const [x, z] = [cos(a) * r, sin(a) * r]
    if (abs(x - 2.5) < 4 && z < -7) continue
    spots.push([x, landHeight(coast(x, z)), z])
  }
  return spots
}

function build() {
  const all = new Group()
  const stone = wetStone('#c9c4b4')
  const wall = new Mesh(cliffs(), wetStone('#a99a80', true))
  wall.receiveShadow = true
  all.add(wall)
  const put = (high: number, capped: boolean) => {
    const mesh = new Mesh(column(high, capped), stone)
    mesh.castShadow = mesh.receiveShadow = true
    all.add(mesh)
    return mesh
  }
  for (const [x, z, high, capped] of STANDING) {
    const mesh = put(high, capped)
    mesh.position.set(x, -0.03, z)
    mesh.rotation.set(0.05 * sin(x * 7), x * 3, 0.07 * cos(z * 5))
  }
  for (const [x, z, a] of FALLEN) {
    const mesh = put(0.9, false)
    mesh.position.set(x, 0.09, z)
    mesh.rotation.set(PI / 2 - 0.05, a, 0, 'YXZ')
  }
  const at = new Object3D()
  const spots = reefs()
  const skin = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })
  ;[7, 91, 333].forEach((seed, k) => {
    const mine = spots.filter((_, i) => i % 3 === k)
    const bush = new InstancedMesh(coral(seed), skin, mine.length)
    mine.forEach(([x, y, z], i) => {
      at.position.set(x, y, z)
      at.rotation.set(0, i * 2.1, 0)
      at.scale.setScalar(0.32 + 0.22 * ((i * 0.37) % 1))
      at.updateMatrix()
      bush.setMatrixAt(i, at.matrix)
      bush.setColorAt(i, new Color(CORAL_COLORS[(i * 2 + k) % CORAL_COLORS.length]))
    })
    bush.castShadow = true
    bush.frustumCulled = false
    bush.customDepthMaterial = ROW_SHADOW
    all.add(bush)
  })
  all.traverse((o) => void (o.raycast = () => {}))
  return all
}

export const Ruins = memo(function Ruins() {
  const holder = useRef<Group>(null)
  const shown = useRef<Group>(null)
  const all = useMemo(build, [])
  useCompiled(holder)
  useEffect(
    () => () =>
      all.traverse((o) => {
        const mesh = o as Mesh
        mesh.geometry?.dispose()
        for (const m of [mesh.material ?? []].flat()) m.dispose()
      }),
    [all],
  )
  useFrame(() => {
    shown.current!.visible = island.y > 0
  })
  return (
    <group ref={holder}>
      <group ref={shown} visible={false}>
        <primitive object={all} />
      </group>
    </group>
  )
})
