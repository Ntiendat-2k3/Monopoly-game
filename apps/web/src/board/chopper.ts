import {
  BoxGeometry, BufferAttribute, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, SphereGeometry,
  type BufferGeometry, type Material,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { pinned } from './pinned'

/*
 * Trực thăng thay ô tô khi đảo vỡ (CN-39, YC-175): đầu về +Z, thân dài chừng 1,2. Dựng bằng số, không tốn thêm tệp tải.
 * Màu, độ bóng, đèn ghi ở từng đỉnh theo cách của vật liệu `gop` (`board-v2/blend.ts`) nên cả thân là một lệnh vẽ; bộ hình cũ chỉ đọc màu.
 */

const { PI } = Math

type Coat = { color: string; rough?: number; metal?: number; glow?: string }
const GLASS: Coat = { color: '#3E7C9C', rough: 0.08, metal: 0.25 }
const STEEL: Coat = { color: '#8D969C', rough: 0.3, metal: 0.8 }
const DARK: Coat = { color: '#22262B', rough: 0.55 }
const BLADE: Coat = { color: '#6B757D', rough: 0.5 }

function coat(shape: BufferGeometry, { color, rough = 0.25, metal = 0.1, glow = '#000' }: Coat): BufferGeometry {
  const n = shape.attributes.position!.count
  const [c, g] = [new Color(color), new Color(glow)]
  const fill = (size: number, values: readonly number[]) => new BufferAttribute(Float32Array.from({ length: n * size }, (_, i) => values[i % size]!), size)
  shape.setAttribute('color', fill(3, [c.r, c.g, c.b]))
  shape.setAttribute('aGloss', fill(2, [rough, metal]))
  shape.setAttribute('aGlow', fill(3, [g.r, g.g, g.b]))
  return shape
}

/** Thân bầu: mũi tròn, thuôn dần về đuôi, bụng phẳng hơn lưng. `grow`: nhích ra ngoài cho kính, sọc nằm trên vỏ. */
function hull(shape: BufferGeometry, grow = 1): BufferGeometry {
  const p = shape.attributes.position as BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const thin = z < 0 ? 1 - 0.5 * z * z : 1
    p.setXYZ(i, x * 0.215 * thin * grow, (y * (y < 0 ? 0.15 : 0.19) * thin + (z < 0 ? 0.045 * z * z : 0)) * grow, z * 0.36 * grow)
  }
  shape.computeVertexNormals()
  return shape
}

const at = (shape: BufferGeometry, x: number, y: number, z: number, rx = 0, rz = 0) => shape.applyMatrix4(new Matrix4().makeRotationX(rx).premultiply(new Matrix4().makeRotationZ(rz)).setPosition(x, y, z))

/** `body` là màu sơn, `trim` là sọc và đuôi; `police` thì có đèn đỏ, đèn xanh. */
function bodyShape(body: string, trim: string, police: boolean): BufferGeometry {
  const parts: BufferGeometry[] = []
  const add = (shape: BufferGeometry, paint: Coat) => parts.push(coat(shape, paint))
  const [paint, stripe]: Coat[] = [{ color: body }, { color: trim }]
  add(hull(new SphereGeometry(1, 32, 22)), paint!)
  // Kính buồng lái ôm mũi, chia đôi bằng một nẹp; hai ô kính cửa.
  for (const side of [-1, 1]) add(hull(new SphereGeometry(1, 14, 12, PI / 2 + (side > 0 ? 0.05 : -1.05), 1, 0.62, 0.92), 1.012), GLASS)
  for (const side of [0, PI]) add(hull(new SphereGeometry(1, 12, 8, side + (side ? -0.42 : -0.2), 0.62, 0.72, 0.6), 1.012), GLASS)
  add(hull(new SphereGeometry(1, 40, 3, 0, PI * 2, 1.68, 0.2), 1.014), stripe!)
  // Hộp máy trên lưng, trục cánh quạt.
  add(at(new CapsuleGeometry(0.075, 0.2, 6, 14), 0, 0.17, -0.06, PI / 2), paint!)
  add(at(new CylinderGeometry(0.03, 0.045, 0.09, 12), 0, 0.27, -0.02), STEEL)
  for (const x of [-0.05, 0.05]) add(at(new CylinderGeometry(0.022, 0.022, 0.09, 10), x, 0.18, -0.23, PI / 2 - 0.25), DARK)
  // Đuôi: ống thuôn, cánh đuôi đứng và ngang, cánh quạt nhỏ một bên.
  add(at(new CylinderGeometry(0.024, 0.062, 0.52, 14), 0, 0.075, -0.52, -PI / 2 + 0.04), paint!)
  add(at(new BoxGeometry(0.018, 0.24, 0.1), 0, 0.17, -0.8, -0.42), stripe!)
  add(at(new BoxGeometry(0.018, 0.1, 0.07), 0, 0.02, -0.76, 0.4), stripe!)
  add(at(new BoxGeometry(0.27, 0.014, 0.075), 0, 0.09, -0.68), stripe!)
  for (const turn of [0.5, 0.5 + PI / 2]) add(at(new BoxGeometry(0.01, 0.2, 0.024), 0.035, 0.19, -0.81, turn), DARK)
  // Càng đáp.
  for (const side of [-1, 1]) {
    add(at(new CapsuleGeometry(0.014, 0.5, 4, 8), side * 0.18, -0.235, 0.02, PI / 2), STEEL)
    for (const z of [-0.12, 0.15]) add(at(new CylinderGeometry(0.01, 0.01, 0.14, 6), side * 0.15, -0.175, z, 0, side * 0.45), STEEL)
  }
  add(at(new SphereGeometry(0.02, 10, 8), 0, 0.29, -0.83), { color: '#FF3B2E', rough: 0.3, glow: '#8A0F08' })
  if (police) {
    add(at(new SphereGeometry(0.036, 12, 8), 0.055, 0.225, 0.09), { color: '#FF2A1E', rough: 0.2, glow: '#C01208' })
    add(at(new SphereGeometry(0.036, 12, 8), -0.055, 0.225, 0.09), { color: '#2A62FF', rough: 0.2, glow: '#0C2FC0' })
  }
  const whole = mergeGeometries(parts)!
  for (const p of parts) p.dispose()
  return pinned(whole)
}

const REACH = 0.62
let rotor: BufferGeometry | null = null
/** Bốn lá cánh quạt, đầu lá sơn vàng; mọi chiếc dùng chung. */
function rotorShape(): BufferGeometry {
  if (rotor) return rotor
  const parts = [coat(new CylinderGeometry(0.045, 0.045, 0.03, 12), STEEL)]
  for (let i = 0; i < 4; i++) {
    const turn = new Matrix4().makeRotationY((i * PI) / 2)
    parts.push(coat(new BoxGeometry(REACH - 0.1, 0.01, 0.034).translate((REACH - 0.1) / 2 + 0.02, 0, 0).applyMatrix4(turn), BLADE))
    parts.push(coat(new BoxGeometry(0.08, 0.011, 0.034).translate(REACH - 0.04, 0, 0).applyMatrix4(turn), { color: '#F2B632', rough: 0.5 }))
  }
  return (rotor = pinned(mergeGeometries(parts)!))
}
/** Vệt mờ của cánh quạt đang quay. */
const blur = pinned(new CircleGeometry(REACH, 40).rotateX(-PI / 2))
const haze = new MeshBasicMaterial({ color: '#E8F0F6', transparent: true, opacity: 0.26, depthWrite: false })

export type Chopper = { all: Group; /** Quay cánh quạt tới góc này */ spin: (angle: number) => void }

export function makeChopper(material: Material, body: string, trim: string, police = false, shadow = true): Chopper {
  const all = new Group()
  const mesh = new Mesh(bodyShape(body, trim, police), material)
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  const blades = new Mesh(rotorShape(), material)
  const disc = new Mesh(blur, haze)
  blades.position.set(0, 0.32, -0.02)
  disc.position.set(0, 0.325, -0.02)
  disc.renderOrder = 7
  all.add(mesh, blades, disc)
  all.traverse((o) => void (o.raycast = () => {}))
  return { all, spin: (angle) => void (blades.rotation.y = angle) }
}

/**
 * Vệt bóng mềm trên mặt đất cho trực thăng bay quanh phố. Lúc bàn yên thì bóng thật chỉ dựng lại mỗi 0,6 giây (`rest.ts`), vật bay suốt
 * mà dùng bóng thật thì bóng nhảy từng nấc.
 */
export function makeShade(): Mesh {
  const shape = pinned(new CircleGeometry(0.34, 24).rotateX(-PI / 2))
  const n = shape.attributes.position!.count
  // Đậm ở giữa, tan dần ra mép.
  shape.setAttribute('color', new BufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => (i % 4 === 3 ? (i === 3 ? 0.62 : 0) : 0.03)), 4))
  const shade = new Mesh(shape, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
  shade.raycast = () => {}
  return shade
}

export const POLICE_PAINT = ['#F4F6F7', '#1F4FC4'] as const
