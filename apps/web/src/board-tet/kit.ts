import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, Group, InstancedMesh, Mesh, MeshBasicMaterial, PlaneGeometry, Points, ShaderMaterial, Shape, ShapeGeometry } from 'three'
import { FLOOR, STILL, drawing, matter, quiet, tet } from './matter'

/** Cảnh chia lớp, mỗi ngày bật một số lớp (`days.ts`). `always` luôn có; `town` là nhà, đình, cột đèn: cũng luôn có, mọc lên lúc bàn mở ra. */
export type Layer = 'always' | 'town' | 'graves' | 'sweep' | 'pole' | 'lanterns' | 'carpet' | 'flowers' | 'market' | 'wrap' | 'ladders' | 'scholar' | 'border' | 'cauldron' | 'supper' | 'altar' | 'crackers' | 'feast' | 'crowd' | 'ring' | 'drums' | 'children' | 'swing' | 'guests' | 'pots' | 'puppets' | 'banners' | 'floats' | 'palanquin'

type Glow = readonly [x: number, y: number, z: number, size: number, red: 0 | 1]
type Pool = readonly [x: number, z: number, radius: number, power: number]
export type Kit = ReturnType<typeof makeKit>

/** Chỗ gom vật của cả cảnh trong lúc dựng: nhóm theo lớp, đèn sáng ở đâu, vật nào có bóng dưới chân. */
export function makeKit() {
  const layers = new Map<Layer, Group>()
  const glows = new Map<Layer, Glow[]>()
  const pools = new Map<Layer, Pool[]>()
  const shades = new Map<Layer, Pool[]>()
  const push = <T,>(to: Map<Layer, T[]>, name: Layer, item: T) => void (to.get(name)?.push(item) ?? to.set(name, [item]))
  return {
    layers,
    layer(name: Layer): Group {
      const found = layers.get(name) ?? new Group()
      layers.set(name, found)
      return found
    },
    /** Quầng sáng quanh ngọn đèn ban đêm; `red`: đèn lồng đỏ */
    glow: (name: Layer, x: number, y: number, z: number, size: number, red: 0 | 1 = 0) => push(glows, name, [x, y, z, size, red]),
    /** Vũng sáng trên mặt đất */
    pool: (name: Layer, x: number, z: number, radius: number, power: number) => push(pools, name, [x, z, radius, power]),
    /** Bóng mờ dưới chân vật */
    shade: (name: Layer, x: number, z: number, radius: number, power = 1) => push(shades, name, [x, z, radius, power]),
    glows,
    pools,
    shades,
  }
}

const SIZE = 1024
/** Vẽ lại hai bản đồ mặt đất cho các lớp đang bật: ánh đèn ở kênh đỏ, bóng dưới chân ở kênh lục. */
export function drawFloor(kit: Kit, on: ReadonlySet<Layer>) {
  const texture = (tet.uFloor.value as CanvasTexture | null) ?? new CanvasTexture(Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }))
  const g = (texture.image as HTMLCanvasElement).getContext('2d')!
  const k = SIZE / FLOOR[2]
  g.globalCompositeOperation = 'source-over'
  g.fillStyle = '#000'
  g.fillRect(0, 0, SIZE, SIZE)
  g.globalCompositeOperation = 'lighter'
  const spot = ([x, z, radius, power]: Pool, stops: readonly (readonly [number, string, number])[]) => {
    const [px, py, r] = [(x - FLOOR[0]) * k, (z - FLOOR[1]) * k, radius * k]
    const fill = g.createRadialGradient(px, py, 0, px, py, r)
    for (const [at, ink, a] of stops) fill.addColorStop(at, `rgba(${ink},${a * power})`)
    g.fillStyle = fill
    g.fillRect(px - r, py - r, 2 * r, 2 * r)
  }
  const shown = (from: Map<Layer, Pool[]>) => [...from].filter(([name]) => name === 'always' || on.has(name)).flatMap(([, list]) => list)
  for (const p of shown(kit.pools)) spot(p, [[0, '255,0,0', 0.62], [0.35, '240,0,0', 0.36], [1, '180,0,0', 0]])
  for (const p of shown(kit.shades)) spot(p, [[0, '0,255,0', 0.62], [0.45, '0,255,0', 0.4], [1, '0,255,0', 0]])
  tet.uFloor.value = texture
  texture.needsUpdate = true
}

/** Quầng sáng của mọi ngọn đèn trong một lớp: một lệnh vẽ. */
export function halo(list: readonly Glow[]): Points {
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(Float32Array.from(list.flatMap(([x, y, z]) => [x, y, z])), 3))
  shape.setAttribute('aS', new BufferAttribute(Float32Array.from(list.flatMap(([, , , size, red]) => [size, red])), 2))
  const points = quiet(
    new Points(
      shape,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: tet,
        vertexShader: /* glsl */ `
          attribute vec2 aS;
          uniform float uPixels, uNight, uLamps, uTime;
          varying vec3 vTint;
          void main() {
            vec4 v = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * v;
            gl_Position.z -= 0.0006 * gl_Position.w;
            float beat = 0.9 + 0.1 * sin(uTime * 5.0 + position.x * 9.0 + position.z * 7.0);
            // Máy trực giao không chia theo độ sâu.
            gl_PointSize = min(200.0, aS.x * uPixels * (projectionMatrix[3][3] > 0.5 ? 1.0 : 1.0 / -v.z)) * beat * step(0.01, uNight);
            vTint = mix(vec3(1.0, 0.66, 0.30) * 0.42, vec3(1.0, 0.36, 0.16) * 0.34, aS.y) * uNight * uLamps;
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vTint;
          void main() {
            float r = length(gl_PointCoord - 0.5) * 2.0;
            gl_FragColor = vec4(vTint * (pow(max(0.0, 1.0 - r), 2.4) + 0.5 * pow(max(0.0, 1.0 - r * 2.6), 2.0)), 1.0);
          }`,
      }),
    ),
  )
  points.frustumCulled = false
  points.renderOrder = 5
  return points
}

const ink = new Color()
export type Look = { rough?: number; metal?: number; shine?: number; /** Loại vân, như `aX.z` của gói mẫu; mặt đất: 6 gạch, 7 đá lát, 8 cỏ */ kind?: number }
/** Hình dựng tại chỗ mặc cùng bộ thuộc tính với mẫu trong gói, để dùng chung vật liệu. */
export function tinted(shape: BufferGeometry, color: string, { rough = 0.8, metal = 0, shine = 0, kind = 0 }: Look = {}): BufferGeometry {
  const count = shape.attributes.position!.count
  const root = ink.set(color).toArray().map((v) => Math.round(Math.sqrt(v) * 255))
  const tint = new Uint8Array(count * 4)
  const extra = new Uint8Array(count * 4)
  for (let i = 0; i < count; i++) {
    tint.set([...root, rough * 255], i * 4)
    extra.set([metal * 255, shine * 255, kind, 0], i * 4)
  }
  shape.setAttribute('aC', new BufferAttribute(tint, 4, true))
  shape.setAttribute('aX', new BufferAttribute(extra, 4))
  shape.setAttribute('aT', new BufferAttribute(new Float32Array(count * 2), 2))
  shape.deleteAttribute('uv')
  return shape
}

/** Mặt đất: gạch, đá lát, cỏ vẽ bằng chỗ đứng trên bàn, nhìn xa thì vân tan vào màu trung bình. */
export const GROUND = matter(
  {},
  {
    ground: true,
    paint: /* glsl */ `
    float blur = smoothstep(0.3, 0.8, fwidth(vWorld.x * 2.5) + fwidth(vWorld.z * 2.5)), r;
    vec2 g, f;
    if (vX.z > 5.5 && vX.z < 6.5) {
      g = vWorld.xz * vec2(2.5, 5.0); g.x += 0.5 * mod(floor(g.y), 2.0);
      r = fract(sin(dot(floor(g), vec2(12.98, 78.23))) * 4375.5); f = min(fract(g), 1.0 - fract(g));
      diffuseColor.rgb *= mix((0.74 + 0.4 * r) * (0.5 + 0.5 * smoothstep(0.02, 0.09, min(f.x * 1.6, f.y))), 0.88, blur);
    }
    if (vX.z > 6.5 && vX.z < 7.5) {
      g = vWorld.xz * 1.25; g.x += 0.5 * mod(floor(g.y), 2.0);
      r = fract(sin(dot(floor(g), vec2(12.98, 78.23))) * 4375.5); f = min(fract(g), 1.0 - fract(g));
      diffuseColor.rgb *= mix((0.8 + 0.28 * r) * (0.55 + 0.45 * smoothstep(0.01, 0.05, min(f.x, f.y))), 0.88, blur);
    }
    if (vX.z > 7.5) {
      r = fract(sin(dot(floor(vWorld.xz * 26.0), vec2(12.98, 78.23))) * 4375.5);
      diffuseColor.rgb *= mix(0.78 + 0.42 * r, 1.0, blur) * (1.0 + 0.16 * sin(vWorld.x * 1.7 + 2.0 * sin(vWorld.z * 0.9)) * sin(vWorld.z * 1.3));
    }`,
  },
)

/** Một mảng phẳng nằm trên mặt đất. */
export function flat(shape: Shape, y: number, color: string, look?: Look): Mesh {
  const mesh = quiet(new Mesh(tinted(new ShapeGeometry(shape, 48).rotateX(-Math.PI / 2).translate(0, y, 0), color, look), GROUND))
  mesh.receiveShadow = true
  return mesh
}
export function rect(x0: number, x1: number, z0: number, z1: number, round = 0): Shape {
  const [y0, y1, r] = [-z1, -z0, round]
  const s = new Shape().moveTo(x0 + r, y0).lineTo(x1 - r, y0)
  if (r) s.quadraticCurveTo(x1, y0, x1, y0 + r)
  s.lineTo(x1, y1 - r)
  if (r) s.quadraticCurveTo(x1, y1, x1 - r, y1)
  s.lineTo(x0 + r, y1)
  if (r) s.quadraticCurveTo(x0, y1, x0, y1 - r)
  s.lineTo(x0, y0 + r)
  if (r) s.quadraticCurveTo(x0, y0, x0 + r, y0)
  return s
}
/** Bóng mờ dưới chân vật đi lại: bản đồ mặt đất chỉ có bóng của vật đứng yên. */
let soft: MeshBasicMaterial | null = null
const softly = () =>
  (soft ??= new MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    color: '#1a0606',
    map: drawing(128, 128, (g) => {
      const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64)
      for (const [at, a] of [[0, 0.62], [0.55, 0.36], [1, 0]] as const) fill.addColorStop(at, `rgba(255,255,255,${a})`)
      g.fillStyle = fill
      g.fillRect(0, 0, 128, 128)
    }),
  }))
export function blob(width: number, depth: number): Mesh {
  const mesh = quiet(new Mesh(new PlaneGeometry(width, depth).rotateX(-Math.PI / 2), softly()))
  mesh.renderOrder = 1
  return mesh
}
export function blobs(size: number, count: number): InstancedMesh {
  const mesh = quiet(new InstancedMesh(new PlaneGeometry(size, size).rotateX(-Math.PI / 2), softly(), count))
  mesh.renderOrder = 1
  return mesh
}

/** Một khối dựng tại chỗ. */
export function solid(shape: BufferGeometry, color: string, look?: Look): Mesh {
  const mesh = quiet(new Mesh(tinted(shape, color, look), STILL))
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
