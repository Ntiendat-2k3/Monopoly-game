import { BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, Euler, Float32BufferAttribute, Matrix4, Quaternion, Sphere, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { LENGTH, girth } from './dragonSwim'
import type { Models, Part } from './models'
import { mix, smooth } from './shore'

/*
 * Hình của rồng (CN-32), dựng thẳng dọc trục X: x là quãng `s` tính từ gáy về đuôi, y lên lưng, z sang ngang. Shader uốn cả con
 * theo đường bơi (`dragonSkin.ts`). Đầu, hàm dưới, chân nặn trong Blender; thân, vây, bờm, răng, mắt dựng ở đây.
 */

const { sin, cos, max, abs, sign, PI } = Math
const TAU = PI * 2

/** Cỡ đầu, và đầu gắn vào thân ở quãng nào. */
export const HEAD = 1.22
export const NAPE = 1.05

type V3 = readonly [number, number, number]
type RGB = V3
const rgb = (hex: string) => new Color(hex).toArray() as [number, number, number]
const blend = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** Gom đỉnh. `trait`: mềm đung đưa, đi theo hàm dưới, thuộc bụng, tự sáng. */
class Mesher {
  private position: number[] = []
  private normal: number[] = []
  private uv: number[] = []
  private trait: number[] = []
  private color: number[] = []
  readonly index: number[] = []
  get count() {
    return this.position.length / 3
  }
  add(p: V3, n: V3, uv: readonly [number, number], trait: readonly [number, number, number, number], color: RGB) {
    this.position.push(...p)
    this.normal.push(...n)
    this.uv.push(...uv)
    this.trait.push(...trait)
    this.color.push(...color)
  }
  done(): BufferGeometry {
    const shape = new BufferGeometry()
    shape.setAttribute('position', new Float32BufferAttribute(this.position, 3))
    shape.setAttribute('normal', new Float32BufferAttribute(this.normal, 3))
    shape.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    shape.setAttribute('aTrait', new Float32BufferAttribute(this.trait, 4))
    shape.setAttribute('color', new Float32BufferAttribute(this.color, 3))
    shape.setIndex(this.index)
    shape.boundingSphere = new Sphere(new Vector3(), 60)
    return shape
  }
}

const WHITE: RGB = [1, 1, 1]

function body(): BufferGeometry {
  const g = new Mesher()
  const rings = 300
  const sides = 26
  let u = 0
  const n = new Vector3()
  for (let i = 0; i <= rings; i++) {
    const s = 0.75 + (LENGTH - 0.75) * (i / rings)
    const r = girth(s)
    if (i) u += (LENGTH - 0.75) / rings / r
    const slope = (girth(s + 0.05) - girth(s - 0.05)) / 0.1
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * TAU
      const [up, side] = [cos(a), sin(a)]
      // Bụng dẹt, chia đốt ngang.
      const belly = smooth(0.5, 0.72, -up)
      const wide = r * (1 - 0.1 * belly + belly * 0.05 * abs(sin(u * 3.6))) * (1 + 0.05 * max(0, up) ** 6)
      n.set(slope, up, side).normalize()
      g.add([s, up * wide * 1.06, side * wide], [n.x + belly * 0.5 * cos(u * 3.6) * sign(sin(u * 3.6)), n.y, n.z], [(j / sides) * 4, (u * 4) / TAU], [0, 0, belly, 0], WHITE)
    }
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * (sides + 1) + j
      const b = a + sides + 1
      g.index.push(a, b, a + 1, a + 1, b, b + 1)
    }
  return g.done()
}

type Lock = { root: V3; toward: V3; across: V3; length: number; width: number; soft: number; jaw?: 0 | 1; base: RGB; tip: RGB; curl?: V3; steps?: number }

/** Một lọn vây hay lông, cong như ngọn lửa. */
function lock(g: Mesher, { root, toward, across, length, width, soft, jaw = 0, base, tip, curl = [0, 0, 0], steps = 5 }: Lock) {
  const H = new Vector3(...toward).normalize()
  const R = new Vector3(...across).normalize()
  const F = new Vector3().crossVectors(H, R).normalize()
  const bend = new Vector3(...curl)
  const first = g.count
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const w = width * (1 - t) ** 0.75 * (1 + 0.35 * sin(t * 5.2))
    const p = new Vector3(...root).addScaledVector(H, length * t).addScaledVector(bend, t * t * length)
    const color = blend(base, tip, t)
    for (const [e, f] of [[-1, 0], [0, 1], [1, 0], [0, -1]] as const) {
      const q = p.clone().addScaledVector(R, e * w).addScaledVector(F, f * w * 0.22)
      const n = F.clone().multiplyScalar(f || 0.001).addScaledVector(R, e * 0.6).normalize()
      const shade = f ? 1 : 0.72
      g.add(q.toArray(), n.toArray(), [0, 0], [soft * t * t, jaw, 0, 0], [color[0] * shade, color[1] * shade, color[2] * shade])
    }
  }
  for (let i = 0; i < steps; i++)
    for (let k = 0; k < 4; k++) {
      const a = first + i * 4 + k
      const b = first + i * 4 + ((k + 1) % 4)
      g.index.push(a, b, a + 4, b, b + 4, a + 4)
    }
}

/** Điểm và hướng trên đầu (hệ của Blender, x về phía mũi) sang hệ dọc thân. */
const onHead = (x: number, y: number, z: number): V3 => [NAPE - x * HEAD, y * HEAD, z * HEAD]
const flip = (x: number, y: number, z: number): V3 => [-x, y, z]

/** Chỗ mọc chân: quãng `s`, cỡ. */
const LEGS = [[4.6, 1], [15.5, 0.95]] as const

function hair(): BufferGeometry {
  const g = new Mesher()
  let seed = 5
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  // Màu chỉ để shader biết gốc và ngọn: gốc tối, ngọn sáng.
  const dark = rgb('#4a0606')
  const middle = rgb('#b3170c')
  const bright = rgb('#f07a22')
  // Vây lưng: cao ở gáy, thấp dần về đuôi.
  for (let s = 1.3; s < LENGTH - 0.5; ) {
    const r = girth(s)
    const length = (0.36 + 0.14 * sin(s * 2.1)) * (0.35 + (0.65 * r) / 0.5) + 0.05
    lock(g, { root: [s, r, 0], toward: [0.75, 1, 0], across: [1, -0.4, 0], length, width: 0.1 + r * 0.16, soft: 0.05, base: dark, tip: bright, curl: [0.5, -0.05, 0], steps: 4 })
    s += 0.13 + r * 0.3
  }
  // Bờm: từ sau má và gáy, xoã về sau.
  for (let i = 0; i < 120; i++) {
    const a = (i / 120 - 0.5) * 4.1 + (random() - 0.5) * 0.1
    const layer = i % 3
    const x = -0.16 - layer * 0.15 - random() * 0.06
    const length = (0.75 + random() * 0.75) * (1 - 0.12 * abs(a))
    const root = [middle, dark, rgb('#8e1208')][layer]!
    const toward = flip(-1, cos(a) * (0.5 + random() * 0.3), sin(a) * (0.55 + random() * 0.3))
    const width = 0.055 + random() * 0.035
    const tip = blend(middle, bright, 0.4 + random() * 0.6)
    lock(g, { root: onHead(x, 0.1 + cos(a) * 0.33, sin(a) * 0.37), toward, across: [cos(a) * 0.2, -sin(a), cos(a)], length, width, soft: 0.35, base: [root[0] * 0.8, root[1] * 0.8, root[2] * 0.8], tip, curl: [0.32, -0.42 * cos(a), -0.32 * sin(a)], steps: 7 })
  }
  // Vây má xoè.
  for (const e of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const t = i / 6
      lock(g, { root: onHead(-0.02 - t * 0.02, 0.16 - t * 0.36, e * 0.38), toward: flip(-0.9, 0.55 - t * 1.05, e * 0.75), across: [0.2, 1, 0], length: 0.52 - abs(t - 0.4) * 0.3, width: 0.07, soft: 0.1, base: dark, tip: bright, curl: [0.2, 0, -e * 0.25], steps: 4 })
    }
  // Râu cằm đi theo hàm dưới.
  for (let i = 0; i < 26; i++) {
    const t = i / 25
    const e = i % 2 ? 1 : -1
    lock(g, { root: onHead(0.98 - t * 0.95, -0.27 - 0.02 * random(), e * (0.03 + t * 0.24)), toward: flip(-0.5, -1, e * 0.25), across: [1, 0, 0.2], length: 0.3 + random() * 0.25 - t * 0.05, width: 0.035, soft: 0.3, jaw: 1, base: dark, tip: bright, curl: [0.6, 0.1, 0] })
  }
  // Lông mày.
  for (const e of [-1, 1])
    for (let i = 0; i < 6; i++)
      lock(g, { root: onHead(0.4 - i * 0.09, 0.4 + i * 0.012, e * (0.2 + i * 0.035)), toward: flip(-0.8, 0.75, e * 0.35), across: [1, 0.3, 0], length: 0.24 + i * 0.03, width: 0.035, soft: 0.1, base: middle, tip: bright, curl: [0.4, -0.2, 0], steps: 4 })
  // Túm lông đuôi.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU
    lock(g, { root: [LENGTH - 1 + (i % 5) * 0.2, 0, 0], toward: [1, sin(a) * 0.75, cos(a) * 0.28], across: [0, 1, 0.3], length: 1 + random() * 0.7, width: 0.1, soft: 0.35, base: dark, tip: bright, curl: [0.3, -sin(a) * 0.4, 0], steps: 7 })
  }
  // Lông khuỷu chân.
  for (const [s, r] of LEGS)
    for (const e of [-1, 1])
      for (let i = 0; i < 6; i++)
        lock(g, { root: [s + 0.42 + i * 0.03, -0.42 * r - 0.1 + i * 0.05, e * (0.45 + 0.02 * i)], toward: [1, 0.4 - i * 0.12, e * 0.3], across: [0, 1, 0], length: 0.42, width: 0.045, soft: 0.2, base: dark, tip: bright, curl: [0.2, 0.2, 0], steps: 4 })
  for (const e of [-1, 1]) whisker(g, e)
  return g.done()
}

/** Ria dài hai bên mép. */
function whisker(g: Mesher, e: number) {
  const steps = 26
  const sides = 5
  const first = g.count
  const spine = [[1.04, 0.03, 0.17], [1.12, 0.1, 0.42], [0.9, 0.26, 0.72], [0.45, 0.2, 0.92], [-0.1, 0.36, 1.05], [-0.7, 0.24, 1.15], [-1.3, 0.42, 1.12]] as const
  const curve = new CatmullRomCurve3(spine.map(([x, y, z]) => new Vector3(...onHead(x, y, z * e))))
  const frames = curve.computeFrenetFrames(steps)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const c = curve.getPointAt(t)
    const r = 0.04 * (1 - t) ** 0.7 + 0.004
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * TAU
      const n = frames.normals[i]!.clone().multiplyScalar(cos(a)).addScaledVector(frames.binormals[i]!, sin(a))
      g.add(c.clone().addScaledVector(n, r).toArray(), n.toArray(), [0, 0], [0.55 * t * t, 0, 0, 0], blend(rgb('#c8641a'), rgb('#ffd98a'), t))
    }
  }
  for (let i = 0; i < steps; i++)
    for (let k = 0; k < sides; k++) {
      const a = first + i * sides + k
      const b = first + i * sides + ((k + 1) % sides)
      g.index.push(a, a + sides, b, b, a + sides, b + sides)
    }
}

/** Răng, mắt, lưỡi. */
function mouth(): BufferGeometry {
  const g = new Mesher()
  const put = (shape: BufferGeometry, place: Matrix4, color: RGB | ((n: Vector3) => RGB), jaw: 0 | 1, glow = 0) => {
    shape.applyMatrix4(place)
    const { position: p, normal: n } = shape.attributes
    const first = g.count
    const facing = new Vector3()
    for (let i = 0; i < p!.count; i++) {
      facing.fromBufferAttribute(n!, i)
      g.add(onHead(p!.getX(i), p!.getY(i), p!.getZ(i)), flip(facing.x, facing.y, facing.z), [0, 0], [0, jaw, 0, glow], typeof color === 'function' ? color(facing) : color)
    }
    for (let i = 0; i < shape.index!.count; i++) g.index.push(first + shape.index!.getX(i))
    shape.dispose()
  }
  const ivory = rgb('#f3e6c4')
  const fang = (x: number, z: number, h: number, jaw: 0 | 1) => {
    const shape = new ConeGeometry(0.02 + h * 0.15, h, 8, 5)
    const p = shape.attributes.position!
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - (p.getY(i) / h + 0.5) ** 2 * h * 0.35)
    shape.computeVertexNormals()
    put(shape, jaw ? new Matrix4().setPosition(x, -0.14 + h * 0.36, z) : new Matrix4().makeScale(1, -1, -1).setPosition(x, -0.1 - h * 0.36, z), ivory, jaw)
  }
  const upper = [[1.08, 0.05, 0.1], [1.05, 0.13, 0.25], [0.95, 0.175, 0.13], [0.84, 0.195, 0.12], [0.72, 0.2, 0.17], [0.6, 0.205, 0.12], [0.48, 0.225, 0.11], [0.37, 0.25, 0.1], [0.27, 0.28, 0.08]] as const
  const lower = [[1.0, 0.045, 0.1], [0.96, 0.1, 0.2], [0.82, 0.145, 0.1], [0.7, 0.16, 0.11], [0.57, 0.175, 0.1], [0.44, 0.2, 0.09], [0.32, 0.225, 0.08]] as const
  const [pupil, iris, ring, white] = [rgb('#1a0a02'), rgb('#ffb01e'), rgb('#c43a00'), rgb('#e9dcc0')]
  for (const e of [-1, 1]) {
    for (const [x, z, h] of upper) fang(x, z * e, h, 0)
    for (const [x, z, h] of lower) fang(x, z * e, h, 1)
    // Mắt: lòng sáng, con ngươi dọc.
    const gaze = new Vector3(0.45, 0.12, 0.88 * e).normalize()
    const eye = (n: Vector3): RGB => {
      const ahead = n.dot(gaze)
      if (ahead < 0) return white
      const off = n.clone().addScaledVector(gaze, -ahead)
      const far = off.length()
      const across = Math.sqrt(max(0, far * far - off.y * off.y))
      return Math.hypot(across * 3.6, off.y) < 0.4 ? pupil : far < 0.52 ? iris : far < 0.66 ? ring : white
    }
    put(new SphereGeometry(0.098, 30, 22), new Matrix4().compose(new Vector3(0.345, 0.212, 0.196 * e), new Quaternion().setFromEuler(new Euler()), new Vector3(1, 1, 1)), eye, 0, 0.9)
  }
  const tongue = new CatmullRomCurve3([[0.12, -0.13], [0.5, -0.1], [0.85, -0.07], [1.05, 0]].map(([x, y]) => new Vector3(x, y, 0)))
  put(new TubeGeometry(tongue, 14, 0.07, 8), new Matrix4().makeScale(1, 0.45, 1.3).setPosition(0, -0.06, 0), rgb('#b3202a'), 1)
  return g.done()
}

/** Đầu, hàm, bốn chân từ mẫu nặn sẵn. */
function carved(models: Models): BufferGeometry {
  const g = new Mesher()
  const put = (parts: readonly Part[], place: (x: number, y: number, z: number) => V3, turn: (x: number, y: number, z: number) => V3, jaw: 0 | 1, mirrored = false) => {
    for (const { position: p, normal: n, uv, index } of parts) {
      const first = g.count
      for (let i = 0; i < p.length / 3; i++) g.add(place(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!), turn(n[i * 3]!, n[i * 3 + 1]!, n[i * 3 + 2]!), [uv[i * 2]!, uv[i * 2 + 1]!], [0, jaw, 0, 0], WHITE)
      for (let i = 0; i < index.length; i += 3) {
        const [b, c] = mirrored ? [index[i + 2]!, index[i + 1]!] : [index[i + 1]!, index[i + 2]!]
        g.index.push(first + index[i]!, first + b, first + c)
      }
    }
  }
  put(models.dau!, onHead, flip, 0)
  put(models.ham!, onHead, flip, 1)
  for (const [s, size] of LEGS) for (const e of [-1, 1]) put(models.chan!, (x, y, z) => [s - x * size, y * size - 0.12, e * (z * size + 0.34)], (x, y, z) => [-x, y, e * z], 0, e === -1)
  return g.done()
}

export type DragonShapes = Record<'body' | 'carved' | 'hair' | 'mouth', BufferGeometry>

/** Nhường luồng chính cho cú chạm đang chờ. */
const pause = () => new Promise<void>((resolve) => setTimeout(resolve))

export async function dragonShapes(models: Models): Promise<DragonShapes> {
  const shapes = { body: body() } as DragonShapes
  await pause()
  shapes.hair = hair()
  await pause()
  shapes.carved = carved(models)
  await pause()
  shapes.mouth = mouth()
  return shapes
}
