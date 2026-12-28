import { BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, Float32BufferAttribute, Matrix4, Sphere, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { pause } from '../steps'
import { LENGTH, girth } from './dragonPose'
import type { Models, Part } from './models'
import { mix, smooth } from './shore'

/*
 * Hình rồng (YC-157): thân, vây, bờm gai, răng, mắt dựng bằng số; đầu, hàm, tay nặn trong Blender (`rong.bin`). Mọi thứ đặt dọc
 * trục x như con rồng duỗi thẳng, `dragonSkin.ts` uốn theo thân.
 */

const { sin, cos, max, abs, sign, PI } = Math
const TAU = PI * 2
/** Đầu to gấp mấy, và gáy ở quãng nào của thân. */
export const HEAD = 1.22
export const NAPE = 1.05
/** Tay gác: gốc ở quãng này của thân, to gấp mấy. */
export const ARM = { s: 3.1, size: 1.35 }
/** Hai chân sau. */
export const LEG = { s: 17.4, size: 1.75, y: -0.16, z: 0.2 }

type V3 = readonly [number, number, number]
const rgb = (hex: string) => new Color(hex).toArray() as [number, number, number]
const blend = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** `trait`: cứng theo sọ (sừng), đi theo hàm dưới, thuộc bụng (thân) hay mí mắt (miệng) hay tay (phần nặn: 1 là tay gác, 0,5 là tay kia), tự sáng. */
class Mesher {
  private a = { position: [] as number[], normal: [] as number[], uv: [] as number[], aTrait: [] as number[], color: [] as number[] }
  readonly index: number[] = []
  get count() { return this.a.position.length / 3 }
  add(p: V3, n: V3, uv: readonly [number, number], trait: readonly [number, number, number, number], color: V3) {
    this.a.position.push(...p); this.a.normal.push(...n); this.a.uv.push(...uv); this.a.aTrait.push(...trait); this.a.color.push(...color)
  }
  done() {
    const g = new BufferGeometry()
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['aTrait', 4], ['color', 3]] as const) g.setAttribute(k, new Float32BufferAttribute(this.a[k], n))
    g.setIndex(this.index)
    g.boundingSphere = new Sphere(new Vector3(), 60)
    return g
  }
}
const WHITE: V3 = [1, 1, 1]

function body(rings = 214, sides = 20) {
  const g = new Mesher()
  let u = 0
  const n = new Vector3()
  for (let i = 0; i <= rings; i++) {
    const s = 0.75 + (LENGTH - 1.3) * (i / rings)
    const r = girth(s)
    if (i) u += (LENGTH - 0.75) / rings / max(r, 0.2)
    const slope = (girth(s + 0.05) - girth(s - 0.05)) / 0.1
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * TAU
      const [up, side] = [cos(a), sin(a)]
      const belly = smooth(0.5, 0.72, -up)
      const wide = r * (1 - 0.1 * belly + belly * 0.05 * abs(sin(u * 3.6))) * (1 + 0.07 * max(0, up) ** 6)
      n.set(slope, up, side).normalize()
      g.add([s, up * wide * 1.06, side * wide], [n.x + belly * 0.5 * cos(u * 3.6) * sign(sin(u * 3.6)), n.y, n.z], [(j / sides) * 3, (u * 3) / TAU], [0, 0, belly, 0], WHITE)
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1
    g.index.push(a, b, a + 1, a + 1, b, b + 1)
  }
  return g.done()
}

type Blade = { root: V3; toward: V3; across: V3; length: number; width: number; thick?: number; base: V3; tip: V3; curl?: V3; steps?: number; belly?: number }
/** Một lưỡi gai: gốc phình, có sống giữa, vuốt nhọn. */
function blade(g: Mesher, { root, toward, across, length, width, thick = 0.3, base, tip, curl = [0, 0, 0], steps = 4 }: Blade) {
  const H = new Vector3(...toward).normalize(), R = new Vector3(...across)
  R.addScaledVector(H, -R.dot(H)).normalize()
  const F = new Vector3().crossVectors(H, R).normalize(), bend = new Vector3(...curl), first = g.count
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, w = width * (1 - t) ** 0.8 * (1 + 0.5 * sin(t * 2.6)) + 0.002
    const p = new Vector3(...root).addScaledVector(H, length * t).addScaledVector(bend, t * t * length)
    const color = blend(base, tip, t ** 1.9)
    for (const [e, f] of [[-1, 0], [0, 1], [1, 0], [0, -1]] as const) {
      const q = p.clone().addScaledVector(R, e * w).addScaledVector(F, f * w * thick)
      const n = F.clone().multiplyScalar(f).addScaledVector(R, e * 0.55 + 0.0001).normalize()
      const shade = f ? 0.8 : 1.35
      g.add(q.toArray(), n.toArray(), [0, 0], [0, 0, 0, 0], [color[0] * shade, color[1] * shade, color[2] * shade])
    }
  }
  for (let i = 0; i < steps; i++) for (let k = 0; k < 4; k++) {
    const a = first + i * 4 + k, b = first + i * 4 + ((k + 1) % 4)
    g.index.push(a, b, a + 4, b, b + 4, a + 4)
  }
}

const DARK = rgb('#070d1a'), DEEP = rgb('#101f3a'), STEEL = rgb('#5d779f'), PALE = rgb('#b4c7e0')

function spikes(sparse = false) {
  const put = (b: Blade) => blade(g, sparse ? { ...b, steps: 2 } : b)
  const g = new Mesher()
  let seed = 5
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  // Vây lưng: lưỡi dài xen lưỡi ngắn, ngả ra sau.
  for (let s = 1.5, i = 0; s < LENGTH - 0.4; i++) {
    const r = girth(s)
    const tall = (0.5 + 0.38 * smooth(0, 9, s)) * (0.25 + (0.75 * r) / 0.5) * (i % 3 === 0 ? 1.15 : i % 3 === 1 ? 0.72 : 0.9)
    put({ root: [s, r * 0.96, 0], toward: [1.05, 1, 0], across: [1, -0.6, 0], length: tall, width: 0.09 + r * 0.17, thick: 0.28, base: DARK, tip: STEEL, curl: [0.38, -0.12, 0] })
    if (i % 2 === 0 && r > 0.2) for (const e of [-1, 1]) put({ root: [s + 0.1, r * 0.86, e * r * 0.42], toward: [1.3, 0.75, e * 0.5], across: [1, -0.6, 0], length: tall * 0.45, width: 0.05 + r * 0.08, base: DARK, tip: STEEL, curl: [0.3, -0.1, 0], steps: 3 })
    s += 0.2 + r * 0.42
  }
  // Bờm gai quanh gáy, nhiều tầng, thưa và ngắn dần xuống cổ.
  for (let row = 0; row < 6; row++) {
    const s = 1.35 + row * 0.42, r = girth(s) * 0.94, count = 15 - row
    for (let i = 0; i < count; i++) {
      const a = ((i + (row % 2) * 0.5) / (count - 0.5) - 0.5) * 4.3 + (random() - 0.5) * 0.12
      const [up, side] = [cos(a), sin(a)]
      const length = (0.98 - row * 0.12) * (0.75 + random() * 0.45) * (1 - 0.1 * abs(a))
      put({ root: [s, up * r, side * r], toward: [1, up * 0.42 + 0.05, side * 0.5], across: [0.15, -side, up], length, width: 0.085 - row * 0.006, thick: 0.35, base: DARK, tip: blend(STEEL, PALE, random() * 0.6), curl: [0.15, 0.1 * up - 0.06, 0.12 * side], steps: 5 })
    }
  }
  // Vảy giáp to xếp mái ngói hai bên cổ.
  for (let row = 0; row < (sparse ? 0 : 26); row++) {
    const s = 3.3 + row * 0.27, r = girth(s) * 1.02, fade = 1 - smooth(16, 26, row)
    for (let i = 0; i < 6; i++) for (const e of [-1, 1]) {
      const a = e * (0.42 + (i + (row % 2) * 0.5) * 0.33), [up, side] = [cos(a), sin(a)]
      put({ root: [s, up * r, side * r], toward: [1, up * 0.12, side * 0.12], across: [0, -side, up], length: 0.4, width: 0.105 * (0.35 + 0.65 * fade), thick: 0.22, base: DARK, tip: blend(DEEP, STEEL, 0.55), curl: [0, -up * 0.1 * (1 - fade), -side * 0.1 * (1 - fade)], steps: 2 })
    }
  }
  // Chót đuôi xoè gai.
  for (let i = 0; i < 15; i++) {
    const a = (i / 14 - 0.5) * 2.3
    put({ root: [LENGTH - 0.7 - abs(a) * 0.35, 0.02, 0], toward: [cos(a), sin(a) * 0.35 + 0.12, sin(a)], across: [-sin(a), 0, cos(a)], length: 1.35 - abs(a) * 0.45, width: 0.105, base: DARK, tip: PALE, curl: [0.1, 0.1, -a * 0.14], steps: 5 })
  }
  return g.done()
}

const onHead = (x: number, y: number, z: number): V3 => [NAPE - x * HEAD, y * HEAD, z * HEAD]
const flip = (x: number, y: number, z: number): V3 => [-x, y, z]
export const EYE_AT = [0.345, 0.212, 0.196] as const

/** Răng, mắt, mí, lưỡi. */
function mouth() {
  const g = new Mesher()
  const put = (shape: BufferGeometry, place: Matrix4, color: V3 | ((n: Vector3) => V3), jaw: 0 | 1, glow = 0, lid = 0) => {
    shape.applyMatrix4(place)
    const { position: p, normal: n } = shape.attributes
    const first = g.count, facing = new Vector3()
    for (let i = 0; i < p!.count; i++) {
      facing.fromBufferAttribute(n!, i)
      g.add(onHead(p!.getX(i), p!.getY(i), p!.getZ(i)), flip(facing.x, facing.y, facing.z), [0, 0], [0, jaw, lid, glow], typeof color === 'function' ? color(facing) : color)
    }
    for (let i = 0; i < shape.index!.count; i++) g.index.push(first + shape.index!.getX(i))
  }
  const ivory = rgb('#dfe4ea')
  const fang = (x: number, z: number, h: number, jaw: 0 | 1) => {
    const shape = new ConeGeometry(0.018 + h * 0.14, h, 8, 5)
    const p = shape.attributes.position!
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - (p.getY(i) / h + 0.5) ** 2 * h * 0.35)
    shape.computeVertexNormals()
    put(shape, jaw ? new Matrix4().setPosition(x, -0.14 + h * 0.36, z) : new Matrix4().makeScale(1, -1, -1).setPosition(x, -0.1 - h * 0.36, z), ivory, jaw)
  }
  const upper = [[1.08, 0.05, 0.13], [1.05, 0.13, 0.29], [0.95, 0.18, 0.17], [0.84, 0.2, 0.14], [0.72, 0.205, 0.21], [0.6, 0.21, 0.13], [0.48, 0.23, 0.15], [0.37, 0.255, 0.11], [0.27, 0.285, 0.09]] as const
  const lower = [[1.0, 0.045, 0.12], [0.96, 0.115, 0.24], [0.82, 0.155, 0.12], [0.7, 0.17, 0.15], [0.57, 0.18, 0.11], [0.44, 0.2, 0.1], [0.32, 0.225, 0.08]] as const
  const [pupil, iris, ring, white] = [rgb('#120802'), rgb('#ffb52a'), rgb('#d24a00'), rgb('#3a2a18')]
  for (const e of [-1, 1]) {
    for (const [x, z, h] of upper) fang(x, z * e, h, 0)
    for (const [x, z, h] of lower) fang(x, z * e, h, 1)
    const gaze = new Vector3(0.45, 0.12, 0.88 * e).normalize()
    const eye = (n: Vector3): V3 => {
      const ahead = n.dot(gaze)
      if (ahead < 0) return white
      const off = n.clone().addScaledVector(gaze, -ahead), far = off.length()
      const across = Math.sqrt(max(0, far * far - off.y * off.y))
      return Math.hypot(across * 4.2, off.y) < 0.42 ? pupil : far < 0.6 ? iris : far < 0.78 ? ring : white
    }
    put(new SphereGeometry(0.098, 24, 16), new Matrix4().setPosition(EYE_AT[0], EYE_AT[1], EYE_AT[2] * e), eye, 0, 0.9)
    // Mí: nửa vỏ cầu, đỉnh hướng lên khi mở; shader xoay nó ra trước khi nhắm.
    put(new SphereGeometry(0.111, 24, 8, 0, TAU, 0, PI * 0.5), new Matrix4().setPosition(EYE_AT[0], EYE_AT[1], EYE_AT[2] * e), rgb('#182c4c'), 0, 0, e)
  }
  const tongue = new CatmullRomCurve3([[0.12, -0.13], [0.5, -0.1], [0.85, -0.07], [1.05, 0]].map(([x, y]) => new Vector3(x, y, 0)))
  put(new TubeGeometry(tongue, 14, 0.07, 8), new Matrix4().makeScale(1, 0.45, 1.3).setPosition(0, -0.06, 0), rgb('#7d1c2c'), 1)
  return g.done()
}

/** Lưới thưa hơn: đỉnh nằm chung một ô nhỏ cạnh `cell` thì gộp làm một. Chân sau nhỏ và khuất, không cần dày như tay trước. */
function thin(parts: readonly Part[], cell: number): Part[] {
  return parts.map(({ position: p, normal: n, color: c, index }) => {
    const slots = new Map<string, number>()
    const sums: number[][] = []
    const to = Array.from({ length: p.length / 3 }, (_, i) => {
      const at = [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!]
      const key = at.map((v) => Math.round(v / cell)).join()
      let slot = slots.get(key)
      if (slot === undefined) {
        slots.set(key, (slot = sums.length))
        sums.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
      }
      const sum = sums[slot]!
      for (let k = 0; k < 3; k++) {
        sum[k]! += at[k]!
        sum[3 + k]! += n[i * 3 + k]!
        sum[6 + k]! += c[i * 3 + k]!
      }
      sum[9]!++
      return slot
    })
    const kept: number[] = []
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, d] = [to[index[i]!]!, to[index[i + 1]!]!, to[index[i + 2]!]!]
      if (a !== b && b !== d && d !== a) kept.push(a, b, d)
    }
    const take = (from: number, scale: (s: number[]) => number) => Float32Array.from(sums.flatMap((s) => [s[from]! / scale(s), s[from + 1]! / scale(s), s[from + 2]! / scale(s)]))
    return { position: take(0, (s) => s[9]!), normal: take(3, (s) => Math.hypot(s[3]!, s[4]!, s[5]!) || 1), color: take(6, (s) => s[9]!), index: Uint32Array.from(kept) } as Part
  })
}

function carved(models: Models) {
  const g = new Mesher()
  const put = (parts: readonly Part[], place: (x: number, y: number, z: number) => V3, turn: (x: number, y: number, z: number) => V3, jaw: 0 | 1, arm: 0 | 0.5 | 0.6 | 0.65 | 1, mirrored = false) => {
    for (const { position: p, normal: n, color: c, index } of parts) {
      const first = g.count
      for (let i = 0; i < p.length / 3; i++) g.add(place(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!), turn(n[i * 3]!, n[i * 3 + 1]!, n[i * 3 + 2]!), [0, 0], [jaw || arm ? 0 : smooth(0.34, 0.46, p[i * 3 + 1]!), jaw, arm, 0], [c[i * 3]!, c[i * 3 + 1]!, c[i * 3 + 2]!])
      for (let i = 0; i < index.length; i++) g.index.push(first + index[mirrored ? i - (i % 3) + ((3 - (i % 3)) % 3) : i]!)
    }
  }
  put(models.dau!, onHead, flip, 0, 0)
  put(models.ham!, onHead, flip, 1, 0)
  const k = ARM.size
  put(models.tay!, (x, y, z) => [ARM.s - x * k, y * k + 0.03, z * k + 0.24], flip, 0, 1)
  put(models.tay!, (x, y, z) => [ARM.s - x * k, y * k + 0.03, -z * k - 0.24], (x, y, z) => [-x, y, -z], 0, 0.5, true)
  const q = LEG.size
  const leg = thin(models.tay!, 0.05)
  put(leg, (x, y, z) => [LEG.s - x * q, y * q + LEG.y, z * q + LEG.z], flip, 0, 0.6)
  put(leg, (x, y, z) => [LEG.s - x * q, y * q + LEG.y, -z * q - LEG.z], (x, y, z) => [-x, y, -z], 0, 0.65, true)
  return g.done()
}

/** Thân và gai cho con đứng xa, vẽ nhiều con một lúc (CN-41). */
export const farShapes = () => ({ body: body(120, 12), spikes: spikes(true) })

/** Mỗi phần một nhịp, nhường máy giữa chừng để trang không đứng hình. */
export async function dragonShapes(models: Models) {
  const parts = { body: body(), spikes: spikes() }
  await pause()
  return { ...parts, carved: carved(models), mouth: mouth() }
}
