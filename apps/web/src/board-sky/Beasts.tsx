import { memo, useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  Box3,
  Frustum,
  type Camera,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  FloatType,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Plane,
  PlaneGeometry,
  Quaternion,
  RGBAFormat,
  ShaderMaterial,
  TorusGeometry,
  Vector3,
} from 'three'
import dragonPack from '../assets/v2/rong.bin?url'
import { dragonShapes, farShapes } from '../board-v2/dragonShape'
import { data as heroData, skin, skinMaterial, spine as heroSpine } from '../board-v2/dragonSkin'
import { readModels } from '../board-v2/models'
import { gunzip } from '../board-v2/pack'
import { pack, shared } from '../board-v2/shared'
import { calm, girth, heroSize, FOOT, K, LENGTH, STOUT, anchorAt, heroPlace, pillarAt, pillarPlace } from './flight'
import { moveWings, wings } from './wings'
import { fourLegs, legs } from './legs'
import { ADULT, adultPlace, kid } from './kid'
import lod from './lod.json'
import { N, show } from './show'

/** Phần chìm dưới biển mây thì cắt bỏ, khỏi in bóng lên các cụm mây phía sau. */
const CUT = new Plane(new Vector3(0, 1, 0), 9999)
type Kind = 'body' | 'carved' | 'spikes' | 'mouth'
const { sin, cos, max, min, PI } = Math
const [ahead, behind, along, up, at] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()]
/** Ghi chỗ, hướng đầu, hướng lưng của một điểm dọc thân. */
function write(place: (s: number, out: Vector3, back?: Vector3) => void, s: number, to: Float32Array, k: number, row: number) {
  place(s - 0.12, ahead)
  place(s + 0.12, behind)
  along.subVectors(ahead, behind).normalize()
  place(s, at, up)
  up.addScaledVector(along, -along.dot(up)).normalize()
  at.toArray(to, k)
  along.toArray(to, k + row)
  up.toArray(to, k + row * 2)
}

/* ---------- Chín rồng trụ: một lưới nhẹ, vẽ gộp chín bản ---------- */
const BENDS = 120
const data = new Float32Array(BENDS * 3 * (N + 1) * 4),
  spine = new DataTexture(data, BENDS, 3 * (N + 1), RGBAFormat, FloatType)
const own = {
  tSpine: { value: spine },
  uSize: { value: K },
  uKid: { value: 0.4 },
  /** Con thứ mấy (`N` là rồng con đã lớn) vẽ ở lượt nào. */
  uSlot: { value: Array.from({ length: N + 1 }, (_, i) => i) },
  uJaw: { value: 0.25 },
  uLid: { value: 0 },
  uBreath: { value: 0 },
  uRage: { value: 0.2 },
  uPlant: { value: 0 },
  uReach: { value: 0.9 },
  uCrowned: { value: 0 },
  uHind: { value: -0.5 },
  uSplay: { value: { x: 0.35, y: 0.35, z: 0, w: 0 } },
  uTuck: { value: { x: 0, y: 0, z: 0, w: 0 } },
  // Màu riêng: rồng chính đổi màu thì chín con này không đổi theo.
  uBack: { value: new Color('#0b2350') },
  uSide: { value: new Color('#2f7fc4') },
  uEdge: { value: new Color('#d8ecff') },
  uBelly: { value: new Color('#d9b066') },
  uTip: { value: new Color('#ffe2a0') },
}
/** Lam, ngọc, tím xen nhau. */
const TINT = [
  '1.0,1.05,1.1',
  '0.62,1.35,1.0',
  '1.35,0.95,1.5',
  '1.0,1.05,1.1',
  '0.62,1.35,1.0',
  '1.35,0.95,1.5',
  '1.0,1.05,1.1',
  '0.62,1.35,1.0',
  '1.35,0.95,1.5',
  '3.6,1.7,3.4',
]
function pillarSkin(kind: Kind) {
  const m = skinMaterial(kind) as MeshStandardMaterial,
    base = m.onBeforeCompile.bind(m)
  m.defines = { ...m.defines, HOLY: 1, RIENG: 1 }
  m.onBeforeCompile = (s, gl) => {
    base(s, gl)
    if (kind === 'carved') legs(s)
    if (kind === 'mouth') s.vertexShader = s.vertexShader.replace('1.2, uLid)', '1.2, gl_InstanceID > 8 ? 0.0 : uLid)')
    Object.assign(s.uniforms, own)
    const swap = (code: string, pairs: [string, string][]) =>
      pairs.reduce((c, [a, b]) => {
        if (!c.includes(a)) throw new Error('rồng: ' + a)
        return c.replaceAll(a, b)
      }, code)
    s.vertexShader = swap(s.vertexShader, [
      ['* 259.0', `* ${BENDS - 1}.0`],
      ['min(i + 1, 259)', `min(i + 1, ${BENDS - 1})`],
      ['ivec2(i, row)', 'ivec2(i, row + gl_InstanceID * 3)'],
      [`${BENDS - 1}), row)`, `${BENDS - 1}), row + gl_InstanceID * 3)`],
      ['uJaw * aTrait.y', 'uJaw * (0.55 + 0.45 * sin(uTime * 0.9 + float(gl_InstanceID) * 2.3)) * aTrait.y'],
      [
        'attribute vec4 aTrait;',
        `attribute vec4 aTrait;\nuniform float uTime;\nvarying vec3 vTint;\nconst vec3 TINT[${N + 1}] = vec3[${N + 1}](${TINT.map((t) => `vec3(${t})`).join(',')});`,
      ],
      ['* uSize', '* (gl_InstanceID > 8 ? uKid : uSize)'],
      ['uniform vec3 uArmAt,', `uniform float uKid;\nuniform int uSlot[${N + 1}];\nuniform vec3 uArmAt,`],
      ['vWorld = transformed;', 'vWorld = transformed;\nvTint = TINT[gl_InstanceID];'],
    ])
    s.vertexShader = s.vertexShader.replaceAll('gl_InstanceID', 'uSlot[gl_InstanceID]')
    s.fragmentShader = swap(s.fragmentShader, [
      ['varying vec4 vTrait;', 'varying vec4 vTrait;\nvarying vec3 vTint;'],
      ['#include <alphatest_fragment>', `#include <alphatest_fragment>\n${kind === 'mouth' ? '' : 'diffuseColor.rgb *= vTint * 1.25;'}`],
    ])
  }
  m.clippingPlanes = [CUT]
  m.customProgramCacheKey = () => `tru-${kind}`
  return m
}

/* ---------- Xích ---------- */
const PITCH = 0.3
const LINK = new TorusGeometry(0.15, 0.05, 5, 10).scale(1.25, 0.82, 1)
const GOLD = new MeshStandardMaterial({
  color: '#ffc04d',
  metalness: 0.9,
  roughness: 0.28,
  emissive: '#7a4405',
  emissiveIntensity: 0.55,
  envMapIntensity: 1.35,
})
GOLD.defines = { ...GOLD.defines, HOLY: 1, RIENG: 1 }
const [q, q2, m4, one, X, side, mid] = [new Quaternion(), new Quaternion(), new Matrix4(), new Vector3(), new Vector3(1, 0, 0), new Vector3(), new Vector3()]
function link(mesh: InstancedMesh, k: number, p: Vector3, r: Vector3, size: number, turn: number) {
  side.subVectors(r, p)
  const len = side.length()
  if (size < 0.01 || len < 1e-4) {
    m4.makeScale(0, 0, 0)
    mesh.setMatrixAt(k, m4)
    return
  }
  q.setFromUnitVectors(X, side.divideScalar(len)).multiply(q2.setFromAxisAngle(X, turn))
  mid.addVectors(p, r).multiplyScalar(0.5)
  m4.compose(mid, q, one.set(max(size, (len / PITCH) * size * 0.86), size, size))
  mesh.setMatrixAt(k, m4)
}
/** Xích quấn quanh chín trụ rồi giăng về mép đảo. Đứng yên nên tính một lần, hiện dần theo số mắt. */
function wraps() {
  const all: [Vector3, Vector3, number, number, number][] = []
  const chain = (point: (t: number) => Vector3, length: number, size: number, from: number, to: number) => {
    const n = Math.round(length / (PITCH * size))
    let p = point(0)
    for (let j = 1; j <= n; j++) {
      const r = point(j / n)
      all.push([p, r, j, size, from + ((to - from) * j) / n])
      p = r
    }
  }
  pillarAt.forEach((c, i) => {
    const e = anchorAt[i]!,
      turn = i % 2 ? -1 : 1,
      a = Math.atan2(e.z - c.z, e.x - c.x),
      R = STOUT + 0.24,
      low = -9,
      high = c.y - 0.55,
      TURNS = Math.round((high - low) / 3.4)
    // Quấn từ dưới lên, tới đỉnh thì đúng phía đảo mà giăng ra.
    chain(
      (t) => new Vector3(c.x + cos(a + turn * (t - 1) * TURNS * 2 * PI) * R, low + (high - low) * t, c.z + sin(a + turn * (t - 1) * TURNS * 2 * PI) * R),
      Math.hypot(TURNS * 2 * PI * R, high - low),
      1.7,
      0,
      0.45,
    )
    const p = new Vector3(c.x + cos(a) * R, high, c.z + sin(a) * R),
      far = p.distanceTo(e)
    // Hai sợi song song, võng xuống như xích thật.
    for (const w of [-0.75, 0.75])
      chain(
        (t) =>
          new Vector3(p.x + (e.x - p.x) * t - sin(a) * w * t, p.y + (e.y - p.y) * t - far * 0.11 * 4 * t * (1 - t), p.z + (e.z - p.z) * t + cos(a) * w * t),
        far * 1.04,
        2.5,
        0.45,
        1,
      )
  })
  all.sort((x, y) => x[4] - y[4])
  const mesh = new InstancedMesh(LINK, GOLD, all.length)
  all.forEach(([p, r, j, size], k) => link(mesh, k, p, r, size, (j % 2) * PI * 0.5 + 0.4))
  mesh.frustumCulled = false
  return { mesh, total: all.length }
}
/** Bốn sợi từ hai vòng cổ của rồng về bốn góc bàn. */
const TOW = 56,
  corners = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([x, z]) => new Vector3(6.75 * x!, 0.12, 6.75 * z!))
const line = Array.from({ length: TOW + 1 }, () => new Vector3()),
  chest = new Vector3(),
  COLLARS = [5, 8.5]
function tow(mesh: InstancedMesh, time: number) {
  corners.forEach((c, i) => {
    heroPlace(COLLARS[i >> 1]!, time, chest)
    chest.y -= 0.5
    const far = min(1, show.tow),
      slack = (1 - show.pull) * 2.6 + 0.7
    for (let j = 0; j <= TOW; j++) {
      const t = j / TOW
      line[j]!.lerpVectors(chest, c, t * far).y -= slack * sin(t * PI)
    }
    for (let j = 0; j < TOW; j++)
      link(mesh, i * TOW + j, line[j]!, line[j + 1]!, show.tow > 1 ? 1.9 * (2 - show.tow) : 1.9 * min(1, far * 3), (j % 2) * PI * 0.5 + 0.4)
  })
}

/* ---------- Vầng sáng của rồng thánh quang ---------- */
const glow = { uShow: { value: 0 } }
/** Vầng hào quang sau đầu, luôn quay về người xem. */
function halo() {
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...shared, ...glow },
    vertexShader:
      'varying vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0) + vec4(position.xy, -0.55, 0.0)); }',
    fragmentShader: /* glsl */ `varying vec2 v; uniform float uTime, uShow;
      void main() { float r = length(v) / 3.2, a = atan(v.y, v.x);
        float ring = exp(-pow((r - 0.56) / 0.025, 2.0)) + 0.6 * exp(-pow((r - 0.66) / 0.012, 2.0));
        float rays = pow(0.5 + 0.5 * cos(a * 16.0 + uTime * 0.15), 10.0) * smoothstep(0.62, 0.72, r) * smoothstep(1.0, 0.7, r) + 0.6 * pow(0.5 + 0.5 * cos(a * 16.0 + 3.1416 + uTime * 0.15), 16.0) * smoothstep(0.62, 0.7, r) * smoothstep(0.86, 0.7, r);
        float soft = 0.42 * exp(-r * r * 5.0);
        float k = clamp(ring + rays * 0.9, 0.0, 1.0);
        gl_FragColor = vec4(mix(vec3(1.0, 0.94, 0.72), vec3(1.0, 0.70, 0.16), k), max(k * 0.8, soft * 0.7) * uShow * smoothstep(1.0, 0.92, r));
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(new PlaneGeometry(6.4, 6.4), m)
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return mesh
}

/** Trụ có rãnh, đế và đầu trụ hoa sen, dài đúng một đơn vị thân. */
function fluted() {
  const g = new CylinderGeometry(STOUT * 0.94, STOUT, 1, 90, 1),
    p = g.attributes.position!
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      k = 1 - 0.09 * Math.abs(sin(a * 10))
    p.setX(i, p.getX(i) * k)
    p.setZ(i, p.getZ(i) * k)
  }
  g.computeVertexNormals()
  return g
}
const WHITE_STONE = new MeshStandardMaterial({ color: '#d9c6a2', roughness: 0.45, metalness: 0.05, emissive: '#6b4a1c', emissiveIntensity: 0.2 })
WHITE_STONE.defines = { STANDARD: '', HOLY: 1, RIENG: 1 }
const RINGS = 6
/** Vòng vàng đai thân trụ, đầu trụ loe, và khoen xích trên mép đảo. */
function bands() {
  const belt = new InstancedMesh(new TorusGeometry(STOUT * 1.0, 0.15, 8, 32).rotateX(PI / 2), GOLD, N * RINGS),
    cap = new InstancedMesh(new CylinderGeometry(STOUT * 1.62, STOUT * 0.95, 0.85, 32), GOLD, N),
    eye = new InstancedMesh(new TorusGeometry(0.62, 0.19, 8, 22), GOLD, N * 2),
    slab = new InstancedMesh(new CylinderGeometry(STOUT * 1.5, STOUT * 1.5, 0.22, 40), WHITE_STONE, N)
  pillarAt.forEach((p, i) => {
    for (let j = 0; j < RINGS; j++) belt.setMatrixAt(i * RINGS + j, m4.makeTranslation(p.x, p.y - 1.6 - j * 3.6, p.z))
    cap.setMatrixAt(i, m4.makeTranslation(p.x, p.y - 0.1, p.z))
    slab.setMatrixAt(i, m4.makeTranslation(p.x, p.y + 0.42, p.z))
    const e = anchorAt[i]!,
      a = Math.atan2(p.z - e.z, p.x - e.x)
    ;[-0.75, 0.75].forEach((w, j) => eye.setMatrixAt(i * 2 + j, m4.makeRotationY(-a).setPosition(e.x + sin(a) * w, e.y, e.z - cos(a) * w)))
  })
  const g = new Group().add(belt, cap, eye, slab)
  g.children.forEach((m) => {
    m.frustumCulled = false
  })
  return g
}
/** Hai vòng cổ vàng để móc xích. */
function collars() {
  const m = new InstancedMesh(new TorusGeometry(1, 0.2, 10, 36).rotateY(PI / 2), GOLD, 2)
  m.frustumCulled = false
  return m
}
const load = pack(dragonPack)
/** Màu đêm và màu thánh quang của rồng chính. */
const COLORS = (['uBack', 'uSide', 'uEdge', 'uBelly', 'uTip'] as const).map(
  (k, i) =>
    [k, (skin[k].value as Color).clone(), new Color(['#f2d9a0', '#fff1cf', '#ffffff', '#ffc040', '#ffac1c'][i]!).multiplyScalar(i < 3 ? 1.15 : 1.2)] as const,
)
const thu = { a: 0.3, h: 0.3, sx: 0.5, sy: 0.5, hx: 0.5, hy: 0.5, tx: 0.7, ty: 0.7, tz: 0.7, fh: 0.12, fs: 0.75, ft: 0.35, ta: 1.35, th: 0.9, ts: 0 }
const grace = { uGrace: { value: 0 }, uHind: { value: -0.5 }, uSplay: { value: { x: 0, y: 0, z: 0, w: 0 } }, uTuck: { value: { x: 0, y: 0, z: 0, w: 0 } } }
/** Gai, bờm, râu có màu riêng ở đỉnh: hóa vàng theo. */
function heroSkin(kind: Kind) {
  const m = skinMaterial(kind) as MeshStandardMaterial,
    base = m.onBeforeCompile.bind(m)
  m.defines = { ...m.defines, HOLY: 1, RIENG: 1 }
  if (kind === 'spikes')
    m.onBeforeCompile = (s, gl) => {
      base(s, gl)
      Object.assign(s.uniforms, grace)
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uGrace;')
        .replace(
          '#include <alphatest_fragment>',
          '#include <alphatest_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.5, 0.86, 0.2) * (0.35 + 1.6 * dot(vColor.rgb, vec3(0.3, 0.59, 0.11))), uGrace);',
        )
    }
  if (kind === 'carved')
    m.onBeforeCompile = (s, gl) => {
      base(s, gl)
      legs(s)
      Object.assign(s.uniforms, grace)
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uGrace;')
        .replace(
          '#include <alphatest_fragment>',
          '#include <alphatest_fragment>\ndiffuseColor.rgb *= mix(vec3(1.0), vec3(1.75, 1.42, 1.0), uGrace * (1.0 - vColor.b));\nif (vTrait.z > 0.25) diffuseColor.rgb *= mix(vec3(1.0), vec3(1.0, 0.66, 0.30), uGrace);\ndiffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0));\ndiffuseColor.rgb /= max(1.0, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)));',
        )
        .replace('#include <lights_physical_fragment>', 'totalEmissiveRadiance = max(totalEmissiveRadiance, vec3(0.0));\n#include <lights_physical_fragment>')
    }
  m.customProgramCacheKey = () => `chinh-${kind}`
  return m
}
export function paintHero(g: number) {
  for (const [k, a, b] of COLORS) (skin[k].value as Color).copy(a).lerp(b, g)
  skin.uCrown.value.set('#ffc14d')
  skin.uCrowned.value = g
  grace.uGrace.value = g
}

async function build() {
  const { mau } = await load()
  const full = await dragonShapes(await readModels(await gunzip(mau!))),
    lite = farShapes(),
    hands = fourLegs(full.carved, lod.carved)
  const thin = (shape: BufferGeometry, index: number[]) => {
    const g = shape.clone()
    g.setIndex(index)
    return g
  }
  const beasts = new Group()
  for (const [kind, shape] of [
    ['body', lite.body],
    ['carved', thin(full.carved, hands)],
    ['spikes', lite.spikes],
    ['mouth', thin(full.mouth, lod.mouth)],
  ] as const) {
    const mesh = new InstancedMesh(shape, pillarSkin(kind), N + 1)
    for (let i = 0; i <= N; i++) mesh.setMatrixAt(i, new Matrix4())
    mesh.frustumCulled = false
    mesh.renderOrder = 3
    beasts.add(mesh)
  }
  const hero = new Group()
  for (const kind of ['body', 'carved', 'spikes', 'mouth'] as const) {
    const mesh = new Mesh(full[kind], heroSkin(kind))
    mesh.frustumCulled = false
    mesh.renderOrder = 3
    mesh.receiveShadow = true
    hero.add(mesh)
  }
  const wrap = wraps(),
    ropes = new InstancedMesh(LINK, GOLD, TOW * 4)
  ropes.frustumCulled = false
  const wing = wings(),
    aura = halo(),
    belts = bands(),
    collar = collars()
  const shafts = new InstancedMesh(
    fluted(),
    new MeshStandardMaterial({ color: '#d9c6a2', roughness: 0.45, metalness: 0.05, emissive: '#6b4a1c', emissiveIntensity: 0.2 }),
    N,
  )
  ;(shafts.material as MeshStandardMaterial).defines = { STANDARD: '', HOLY: 1, RIENG: 1 }
  shafts.frustumCulled = false
  for (const m of [GOLD, WHITE_STONE, shafts.material as MeshStandardMaterial]) m.clippingPlanes = [CUT]
  const all = new Group().add(beasts, hero, wrap.mesh, ropes, wing, aura, shafts, belts, collar)
  all.traverse((o) => void (o.raycast = () => {}))
  return { all, beasts, hero, wrap, ropes, wing, aura, shafts, belts, collar }
}

const [view, seen, room] = [new Frustum(), new Matrix4(), new Box3()]
/** Xếp vào `uSlot` những con lọt khung, trả về số con. Nhìn gần mặt bàn thì phần lớn chín trụ ở ngoài: khỏi tính, khỏi vẽ. */
function inView(camera: Camera, slots: number[]) {
  // Đang diễn thì đầu rồng vươn ra xa trụ, lửa phun vào đảo: vẽ đủ.
  const all = show.phase !== 'troi' || show.alert > 0
  view.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  let n = 0
  pillarAt.forEach(({ x, y, z }, i) => {
    room.min.set(x - 4, show.cloud - 0.3, z - 4)
    room.max.set(x + 4, y + 4, z + 4)
    if (all || view.intersectsBox(room)) slots[n++] = i
  })
  if (kid.adult > 0.01) slots[n++] = N
  return n
}

const nape = new Vector3()
const tail = new Vector3()
export const Beasts = memo(function Beasts({ onReady }: { onReady: () => void }) {
  const [b, set] = useState<Awaited<ReturnType<typeof build>> | null>(null)
  useEffect(() => {
    let on = true
    build()
      .then((x) => {
        if (on) {
          set(x)
          onReady()
        }
      })
      .catch((e) => console.error('không dựng được rồng', e))
    return () => {
      on = false
    }
  }, [onReady])
  useFrame(({ camera }) => {
    if (!b) return
    const time = shared.uTime.value
    CUT.constant = show.pillars > 0 ? 0.3 - show.cloud : 9999
    const slots = own.uSlot.value
    const count = inView(camera, slots)
    b.beasts.visible = count > 0 && show.rise.some((r) => r > 0)
    if (b.beasts.visible) {
      const up = show.alert
      own.uJaw.value = 0.04 + 0.26 * up + 0.75 * show.fire
      own.uLid.value = 0.62 * (1 - up)
      own.uRage.value = 0.15 + 0.35 * up + 0.5 * show.fire
      own.uHind.value = thu.th
      own.uReach.value = thu.ta * (1 - up) + (0.75 + 0.15 * sin(time * 2)) * up
      own.uSplay.value.x = own.uSplay.value.y = thu.ts * (1 - up) + 0.35 * up
      for (const i of slots.slice(0, count))
        for (let j = 0; j < BENDS; j++)
          write((s, out, back) => (i < N ? pillarPlace(i, s, time, out, back) : adultPlace(s, out, back)), (j / (BENDS - 1)) * LENGTH, data, (i * 3 * BENDS + j) * 4, BENDS * 4)
      for (const m of b.beasts.children) (m as InstancedMesh).count = count
      own.uKid.value = 1.4 * ADULT * (0.15 + 0.85 * kid.adult)
      spine.needsUpdate = true
    }
    b.wrap.mesh.visible = show.tight > 0
    b.wrap.mesh.count = Math.floor(b.wrap.total * min(1, show.tight))
    b.shafts.visible = show.pillars > 0
    b.belts.visible = show.pillars >= 1
    if (show.pillars > 0) {
      pillarAt.forEach((p, i) => {
        const tall = (p.y - FOOT) * show.pillars
        b.shafts.setMatrixAt(i, m4.makeScale(1, tall, 1).setPosition(p.x, FOOT + tall / 2, p.z))
      })
      b.shafts.instanceMatrix.needsUpdate = true
    }
    b.ropes.visible = show.tow > 0 && show.tow < 2
    b.collar.visible = b.ropes.visible
    if (b.ropes.visible) {
      tow(b.ropes, time)
      b.ropes.instanceMatrix.needsUpdate = true
      COLLARS.forEach((s, i) => {
        heroPlace(s - 0.3, time, nape)
        heroPlace(s + 0.3, time, tail)
        heroPlace(s, time, at)
        side.subVectors(nape, tail).normalize()
        const r = (girth(s) * heroSize() * 1.16 + 0.06) * min(1, show.tow * 3) * (show.tow > 1 ? 2 - show.tow : 1)
        b.collar.setMatrixAt(i, m4.compose(at, q.setFromUnitVectors(X, side), one.setScalar(max(0.001, r))))
      })
      b.collar.instanceMatrix.needsUpdate = true
    }
    const on = show.phase !== 'yen' && show.hero > 0
    b.hero.visible = on
    b.wing.visible = b.aura.visible = on && show.wings > 0.01
    if (!on) return
    const rows = heroSpine.image.width as number
    for (let j = 0; j < rows; j++) write((s, out, back) => heroPlace(s, time, out, back), (j / (rows - 1)) * LENGTH, heroData, j * 4, rows * 4)
    heroSpine.needsUpdate = true
    const perched = calm()
    skin.uSize.value = heroSize()
    skin.uLid.value = 0.35 * perched
    skin.uPlant.value = 0
    skin.uBreath.value = 0.5 - 0.5 * cos(time * 1.4)
    skin.uRage.value = 0.25 + 0.75 * show.pull
    skin.uJaw.value = 0.16 + (0.25 + 0.2 * sin(time * 1.3)) * show.pull + 0.45 * show.flash
    skin.uReach.value = (0.8 + 0.12 * sin(time * 2.1)) * (1 - perched) + thu.a * perched
    // Bốn chân cùng một dáng; chân sau đạp lệch nhịp với tay trước.
    const air = 1 - perched,
      g = grace
    g.uHind.value = (0.8 + 0.12 * sin(time * 2.1 + 2.4)) * air + thu.h * perched
    g.uSplay.value.x = 0.25 * air + thu.sx * perched
    g.uSplay.value.y = 0.25 * air + thu.sy * perched
    g.uSplay.value.z = 0.25 * air + thu.hx * perched
    g.uSplay.value.w = 0.25 * air + thu.hy * perched
    g.uTuck.value.x = thu.tx * perched
    g.uTuck.value.y = thu.ty * perched
    g.uTuck.value.z = g.uTuck.value.w = thu.tz * perched
    paintHero(show.grace)
    if (!b.wing.visible) return
    moveWings(time)
    glow.uShow.value = show.wings
    heroPlace(1.5, time, b.aura.position)
    b.aura.scale.setScalar(1)
  })
  return b && <primitive object={b.all} />
})
