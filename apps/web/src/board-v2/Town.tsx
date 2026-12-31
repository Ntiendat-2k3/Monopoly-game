import { memo, useEffect, useRef, useState, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BufferGeometry, Color, Euler, Float32BufferAttribute, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Quaternion, Vector3, type WebGLRenderTarget } from 'three'
import { makeChopper, makeShade } from '../board/chopper'
import type { Playing } from '../board/Dice'
import type { Quality } from '../board/look'
import { ROW_SHADOW } from '../board/parts'
import { onLoop } from '../board/ride'
import { useCompiled } from '../board/warm'
import { pause } from '../steps'
import { blend, dress } from './blend'
import { contactShadow } from './contact'
import { crown } from './crown'
import { left, town as parts } from './holy'
import { materialOf } from './materials'
import { loadModels } from './loadModels'
import { merge, toGeometry, type Models, type Part } from './models'
import { SUN, WHITE, shared } from './shared'
import { sink } from './sink'
import { WATER_Y, waveHeight } from './shore'
import { anchored, island, spread } from './split'
import { tileModels } from './tileLayout'
import { BOATS, CARS, CHOPPERS, WHEEL, town, type Plant, type Put } from './townLayout'

const matrix = new Matrix4()
const at = new Vector3()
const facing = new Quaternion()
const angles = new Euler()
const scale = new Vector3()
const placed = (p: Put | Plant) => {
  const [x, z] = 'tilt' in p && p.tilt ? p.tilt : [0, 0]
  return new Matrix4().compose(at.set(p.x, p.y, p.z), facing.setFromEuler(angles.set(x, p.turn, z)), scale.setScalar(p.size))
}

/** Vẽ gộp nhiều cây cùng mẫu: mỗi vật liệu một lệnh vẽ. */
function row(parts: readonly Part[], plants: readonly Plant[], shadow: boolean): Group {
  const group = new Group()
  for (const part of parts) {
    const mesh = new InstancedMesh(toGeometry(part), materialOf(part.material, true), plants.length)
    plants.forEach((p, i) => {
      mesh.setMatrixAt(i, placed(p))
      mesh.setColorAt(i, new Color(1 + p.tint * 0.5, 1 + p.tint * 0.12, 1 - p.tint * 0.3))
    })
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.customDepthMaterial = ROW_SHADOW
    group.add(mesh)
  }
  return group
}

/** Một mẫu đứng riêng để còn chuyển động. */
function single(models: Models, name: string, size: number, shadow = false): Group {
  const group = new Group()
  for (const part of blend(models[name]!)) {
    const mesh = new Mesh(toGeometry(part), materialOf(part.material))
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    group.add(mesh)
  }
  group.scale.setScalar(size)
  return group
}

const GULLS = 9
/** Vệt bóng của trực thăng nằm sát mặt ô. */
const SHADE_Y = 0.03
/** Hải âu: thân thon, mỗi cánh hai khúc, đầu cánh sẫm. Cánh vỗ trong shader. */
function gulls(): InstancedMesh {
  const position: number[] = []
  const color: number[] = []
  const index: number[] = []
  const add = (points: readonly (readonly [number, number, number])[], tint: readonly [number, number, number]) => {
    const first = position.length / 3
    for (const p of points) {
      position.push(...p)
      color.push(...tint)
    }
    return first
  }
  const body = add([[0.16, 0, 0], [0.05, 0.028, 0], [0.05, 0, 0.03], [0.05, -0.028, 0], [0.05, 0, -0.03], [-0.17, 0.005, 0]], [0.95, 0.95, 0.95])
  for (let k = 0; k < 4; k++) {
    const [a, b] = [body + 1 + k, body + 1 + ((k + 1) % 4)]
    index.push(body, a, b, body + 5, b, a)
  }
  for (const e of [-1, 1]) {
    const inner = add([[0.07, 0.01, e * 0.02], [-0.05, 0.01, e * 0.02], [0.09, 0.03, e * 0.18], [-0.02, 0.03, e * 0.18]], [0.9, 0.9, 0.92])
    index.push(inner, inner + 1, inner + 2, inner + 1, inner + 3, inner + 2)
    const tip = add([[0.09, 0.03, e * 0.18], [-0.02, 0.03, e * 0.18], [-0.03, 0.02, e * 0.42]], [0.55, 0.57, 0.6])
    index.push(tip, tip + 1, tip + 2)
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new Float32BufferAttribute(position, 3))
  shape.setAttribute('color', new Float32BufferAttribute(color, 3))
  shape.setIndex(index)
  shape.computeVertexNormals()
  const feather = new MeshStandardMaterial({ vertexColors: true, side: 2, roughness: 0.8 })
  feather.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shared.uTime
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
      float beat = sin(uTime * 7.0 + instanceMatrix[3].x * 0.4) * smoothstep(-0.4, 0.5, sin(uTime * 0.7 + instanceMatrix[3].z));
      transformed.y += (abs(position.z) * abs(position.z) * 3.2 + abs(position.z) * 0.25) * beat;`,
    )
  }
  // Chim bay trên trời, không chìm hay dạt theo đảo.
  feather.defines = { ...feather.defines, FIXED: 1 }
  const flock = new InstancedMesh(shape, feather, GULLS)
  flock.frustumCulled = false
  return flock
}

const CABINS = ['#E8B13A', '#2F8AB8', '#5FAE5A', '#D8572A']

/** Chi tiết nhỏ hay nằm lọt trong khối khác: bỏ khỏi lượt vẽ bóng mà mắt không nhận ra. */
const NO_SHADOW = new Set(['kinh', 'den', 'kim', 'hoa', 'cay', 'ngoi1', 'dendo', 'denxanh', 'phao', 'son', 'vang', 'nuocxanh', 'ton', 'la'])

type Item = [Part, Matrix4, Color?]
/** Chia mô hình theo vật liệu để gộp mỗi vật liệu một lệnh vẽ; vật `leaves` để riêng vì có lúc phải ẩn. */
function sortByMaterial(models: Models, puts: readonly (Put & { leaves: boolean })[]) {
  const byMaterial = new Map<string, Item[]>()
  for (const put of puts) {
    const place = placed(put)
    const paint = put.paint ? new Color(put.paint) : undefined
    for (const part of models[put.model]!) {
      const worn = dress(part)
      const key = (put.leaves ? 'phố:' : '') + (NO_SHADOW.has(part.material) ? `${worn.material}:nhạt` : worn.material)
      const items = byMaterial.get(key) ?? []
      byMaterial.set(key, items)
      // Chỉ nhuộm nước sơn, kính và lốp giữ nguyên.
      items.push([worn, place, part.material === 'xe' ? paint : undefined])
    }
  }
  return byMaterial
}
function mergedMesh(key: string, items: Item[]) {
  const mesh = new Mesh(anchored(merge(items), items), materialOf(items[0]![0].material))
  mesh.castShadow = !key.endsWith(':nhạt')
  mesh.receiveShadow = true
  return mesh
}

/** Mô hình đứng trên ô của bàn chữ U; bàn vuông thì chúng nằm chung với phố (CN-42). */
async function buildTiles() {
  const models = await loadModels()
  const all = new Group()
  for (const [key, items] of sortByMaterial(models, tileModels('u').map((p) => ({ ...p, leaves: false })))) {
    await pause()
    all.add(mergedMesh(key, items))
  }
  all.traverse((o) => void (o.raycast = () => {}))
  return all
}
let tiling: Promise<Group> | null = null
export const loadTiles = () => (tiling ??= buildTiles())

export const TileProps = memo(function TileProps() {
  const [built, setBuilt] = useState<Group | null>(null)
  const holder = useRef<Group>(null)
  useCompiled(holder, built !== null)
  useEffect(() => {
    let alive = true
    loadTiles().then(
      (b) => alive && setBuilt(b),
      (err: unknown) => {
        tiling = null
        console.warn('Không dựng được mô hình trên ô', err)
      },
    )
    return () => {
      alive = false
    }
  }, [])
  return <group ref={holder}>{built && <primitive object={built} />}</group>
})

async function build() {
  const models = await loadModels()
  await pause()
  const layout = town()

  // Đảo thành vườn thì phố lặn xuống; chỉ đá ở gần bờ hồ ở lại (CN-41).
  const stays = (p: Put) => p.model.startsWith('da') && Math.min(Math.abs(p.x), Math.abs(p.z)) <= 3.6 && Math.hypot(p.x, p.z) <= 7.4
  const byMaterial = sortByMaterial(models, [...layout.still.map((p) => ({ ...p, leaves: !stays(p) })), ...tileModels().map((p) => ({ ...p, leaves: false }))])
  const still = new Group()
  const homes = new Group()
  still.add(homes)
  for (const [key, items] of byMaterial) {
    await pause()
    ;(key.startsWith('phố:') ? homes : still).add(mergedMesh(key, items))
  }
  await pause()
  const trees = new Group().add(row(models.dua_nhe!, layout.palms, true), row(models.cay0_than!, layout.trees, false), row([crown()], layout.trees, true))
  /** Thứ nhỏ, mức hình thấp thì bỏ. */
  const small = new Group().add(row(models.co!, layout.grass, false), row(models.hoa!, layout.flowers, false), row(models.bui!, layout.bushes, false))
  await pause()

  const boats = BOATS.map((b) => {
    const boat = new Group()
    const hull = single(models, b.model, b.size)
    hull.position.y = -b.sink
    return boat.add(hull)
  })
  const blob = new MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35, depthWrite: false })
  const cars = CARS.map(([model]) => {
    const car = new Group()
    const body = single(models, model, 0.088)
    body.rotation.y = -Math.PI / 2
    // Xe chạy suốt mà bóng đổ chỉ dựng lại thưa: xe mang theo mảng tối của mình.
    const under = new Mesh(new BufferGeometry().setFromPoints([[-0.09, -0.2], [0.09, -0.2], [0.09, 0.2], [-0.09, 0.2]].map(([x, z]) => new Vector3(x, 0.004, z))).setIndex([0, 2, 1, 0, 3, 2]), blob)
    return car.add(body, under)
  })
  const choppers = CHOPPERS.map(({ body, trim }) => {
    const chopper = makeChopper(materialOf('gop'), body, trim, false, false)
    const shade = makeShade()
    chopper.all.visible = shade.visible = false
    return { ...chopper, shade }
  })
  const wheel = new Group()
  wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z)
  wheel.rotation.y = WHEEL.turn
  const spokes = single(models, 'duquay', WHEEL.size, true)
  const cabins = models.cabin!.map((part) => {
    const mesh = new InstancedMesh(toGeometry(part), materialOf(part.material, true), 8)
    for (let i = 0; i < 8; i++) mesh.setColorAt(i, new Color(part.material === 'xe' ? CABINS[i % 4]! : '#fff'))
    mesh.castShadow = true
    mesh.frustumCulled = false
    mesh.customDepthMaterial = ROW_SHADOW
    return mesh
  })
  wheel.add(spokes, ...cabins)
  const flock = gulls()
  parts.list = [homes, wheel]
  const all = new Group().add(still, trees, small, ...boats, ...cars, ...choppers.flatMap((c) => [c.all, c.shade]), wheel, flock)
  // Chạm vào phố, cây là chạm vào ô phía sau.
  all.traverse((o) => void (o.raycast = () => {}))
  return { all, still, small, boats, cars, choppers, spokes, cabins, flock }
}

type Built = Awaited<ReturnType<typeof build>>
let building: Promise<Built> | null = null

/** Phố, cây, thuyền, hải đăng (CN-30). Tải sau bàn; lỗi thì đảo chỉ có cỏ và hồ, ván vẫn chơi được. */
export const Town = memo(function Town(props: { quality: Quality; playing: RefObject<Playing | null>; restores: number }) {
  const [built, setBuilt] = useState<Built | null>(null)
  useEffect(() => {
    let alive = true
    building ??= build()
    building.then(
      (b) => alive && setBuilt(b),
      (err: unknown) => {
        building = null
        console.warn('Không dựng được thị trấn', err)
      },
    )
    return () => {
      alive = false
    }
  }, [])
  return built && <Life built={built} {...props} />
})

const spot = new Object3D()
const look = new Euler(0, 0, 0, 'YXZ')

function Life({ built, quality, playing, restores }: { built: Built; quality: Quality; playing: RefObject<Playing | null>; restores: number }) {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const holder = useRef<Group>(null)
  useCompiled(holder)
  useEffect(() => {
    if (quality === 0) return
    let alive = true
    let shadow: WebGLRenderTarget | null = null
    void contactShadow(gl, built.still, () => alive).then((made) => {
      if (!made) return
      if (!alive) return made.dispose()
      shadow = made
      shared.tContact.value = made.texture
      invalidate()
    })
    return () => {
      alive = false
      shared.tContact.value = WHITE
      shadow?.dispose()
    }
  }, [gl, built, quality, restores, invalidate])

  /** Đảo còn đang chìm lúc nào: nổi hẳn lên rồi trực thăng mới cất cánh; vào ván đã vỡ sẵn thì đang bay rồi */
  const wet = useRef(-Infinity)
  useFrame(() => {
    const t = shared.uTime.value
    BOATS.forEach((b, i) => {
      const h = waveHeight(b.x, b.z, t)
      const boat = built.boats[i]!
      boat.visible = parts.sea
      boat.position.set(b.x + left.x, WATER_Y + h - 0.03 + left.y, b.z + left.z)
      boat.rotation.set((waveHeight(b.x, b.z + 0.4, t) - h) * 1.8, b.turn + 0.08 * Math.sin(t * 0.3 + b.phase), (h - waveHeight(b.x + 0.4, b.z, t)) * 1.8 + 0.02 * Math.sin(t + b.phase))
    })
    // Có xe cảnh sát thì nhường đường; đảo vỡ thì đường đứt, trực thăng thay xe (YC-175).
    const ride = Boolean(playing.current?.move?.ride)
    CARS.forEach(([, start], i) => {
      const car = built.cars[i]!
      car.visible = !ride && !island.y && island.x === 0 && !parts.gone
      const d = start + t * 0.5
      const back = onLoop(d - 0.12)
      const front = onLoop(d + 0.12)
      car.position.set((back.x + front.x) / 2, 0, (back.z + front.z) / 2)
      car.rotation.y = Math.atan2(front.x - back.x, front.z - back.z)
    })
    // Mức thấp thì đồng hồ dừng ngay khi đảo nổi lại: treo sẵn trên cao, không chờ cất cánh.
    if (quality > 0 && island.x > 0.02) wet.current = t
    const lift = MathUtils.smoothstep(t - wet.current, 0.2, 4)
    CHOPPERS.forEach(({ start, high, size }, i) => {
      const { all, spin, shade } = built.choppers[i]!
      all.visible = shade.visible = island.y > 0 && island.x < 0.02 && lift > 0
      if (!all.visible) return
      const d = start + t * 0.55
      const [back, now, front] = [onLoop(d - 0.7), onLoop(d), onLoop(d + 0.7)]
      const [dx, dz] = [front.x - back.x, front.z - back.z]
      all.position.set(spread((back.x + 2 * now.x + front.x) / 4), 0.14 + lift * (high + 0.07 * Math.sin(t * 1.3 + i * 2)), spread((back.z + 2 * now.z + front.z) / 4))
      // Bóng dạt theo hướng nắng, bay càng cao càng xa.
      const up = (all.position.y - SHADE_Y) / SUN.from.y
      shade.position.set(all.position.x - SUN.from.x * up, SHADE_Y, all.position.z - SUN.from.z * up)
      // Vào cua thì nghiêng mình.
      const bank = (now.x - back.x) * (front.z - now.z) - (now.z - back.z) * (front.x - now.x)
      all.rotation.set(0.1 * lift, Math.atan2(dx, dz), bank * 0.7, 'YXZ')
      all.scale.setScalar(size)
      spin(t * 17 + i)
    })
    const spin = t * 0.16
    built.spokes.rotation.z = spin
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + spin
      matrix.makeScale(WHEEL.size, WHEEL.size, WHEEL.size).setPosition(Math.cos(a) * WHEEL.reach, Math.sin(a) * WHEEL.reach, 0)
      for (const cabin of built.cabins) cabin.setMatrixAt(i, matrix)
    }
    for (const cabin of built.cabins) cabin.instanceMatrix.needsUpdate = true
    for (let i = 0; i < GULLS; i++) {
      const a = t * (0.1 + 0.02 * (i % 3)) + i * 0.75 + Math.floor(i / 3) * 1.4
      const r = 7.4 + (i % 4) * 1.5 + Math.sin(t * 0.2 + i) * 0.7
      spot.position.set(Math.cos(a) * r, 2.5 + (i % 3) * 0.4 + 0.3 * Math.sin(t * 0.5 + i * 2), Math.sin(a) * r)
      spot.quaternion.setFromEuler(look.set(0.3 * Math.sin(t * 0.4 + i), -a - Math.PI / 2, 0))
      spot.scale.setScalar(0.55)
      spot.updateMatrix()
      built.flock.setMatrixAt(i, spot.matrix)
    }
    built.flock.instanceMatrix.needsUpdate = true
    built.flock.visible = sink.dark < 0.15
  })
  return (
    <group ref={holder}>
      <primitive object={built.all} />
    </group>
  )
}
