import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Points, ShaderMaterial } from 'three'
import { dealer, detail, drawing, quiet, smooth, tet } from './matter'
import { COUNT, MIDNIGHT } from './show'

const { PI, sin, cos, sqrt } = Math
/** Chỗ nổ trên trời sau đình: x, y, z, nở to bao nhiêu, màu. */
const BURSTS = [
  [-3, 13, -46, 8.5, '#ff4a5a'], [7, 10.5, -42, 7, '#ffb43a'], [-20, 12, -42, 8, '#6ad0ff'], [-7.5, 9.5, -44, 6.5, '#8affb0'],
  [21, 12, -46, 8.5, '#ffd98a'], [2, 14, -48, 9, '#ff7ad0'], [-29, 9, -46, 7.5, '#ffc04a'], [8, 13, -46, 8, '#6ad0ff'],
  [30, 9, -44, 7.5, '#ff6a8a'], [-5, 12, -44, 8.5, '#ffe06a'],
] as const
/** Đợt nào nổ lúc nào, giây sau giao thừa. */
export const BANGS = [0, 0.3, 0.55, 0.8, 1, 1.2, 1.4, 1.6, 1.75, 1.9] as const

/** Pháo hoa giao thừa: mỗi tia một chùm điểm kéo đuôi. Trả về phần đặt giờ. */
export function fireworks(): { root: Group; set: (t: number) => void } {
  const random = dealer(5)
  const [rays, tail] = detail.light ? [70, 5] : [120, 7]
  const position: number[] = []
  const throws: number[] = []
  const color: number[] = []
  const timing: number[] = []
  BURSTS.forEach(([x, y, z, size, tint], b) => {
    const c = new Color(tint)
    for (let j = 0; j < rays; j++) {
      const [u, a, reach] = [2 * random() - 1, 2 * PI * random(), size * (0.86 + 0.2 * random())]
      const flat = sqrt(1 - u * u)
      for (let t = 0; t < tail; t++) {
        position.push(x, y, z)
        throws.push(flat * cos(a) * reach, u * reach, flat * sin(a) * reach)
        color.push(c.r, c.g, c.b)
        timing.push(BANGS[b]!, t / tail, random())
      }
    }
  })
  const shape = new BufferGeometry()
  for (const [name, list] of [['position', position], ['aThrow', throws], ['aTint', color], ['aWhen', timing]] as const) shape.setAttribute(name, new BufferAttribute(new Float32Array(list), 3))
  const clock = { value: -1 }
  const sparks = quiet(
    new Points(
      shape,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uClock: clock, uPixels: tet.uPixels },
        vertexShader: /* glsl */ `
          attribute vec3 aThrow, aTint, aWhen;
          uniform float uClock, uPixels;
          varying vec3 vTint;
          void main() {
            float t = (uClock - aWhen.x) / 2.5, k = max(0.0, t - aWhen.y * 0.16 * (1.0 - t * 0.4)), s = 1.0 - aWhen.y;
            vec4 v = modelViewMatrix * vec4(position + aThrow * (1.0 - pow(1.0 - min(k, 1.0), 3.0)) - vec3(0.0, k * k * 1.7, 0.0), 1.0);
            gl_Position = projectionMatrix * v;
            gl_PointSize = max(1.0, (0.18 + 0.36 * s) * uPixels / -v.z);
            vTint = mix(aTint, vec3(1.0, 0.95, 0.8), 0.55 * exp(-k * 5.0) + 0.25 * s) * smoothstep(1.05, 0.55, t) * step(0.001, k) * (0.25 + 0.75 * s * s) * 2.0;
            if (t > 0.6) vTint *= 0.55 + 0.45 * sin(uClock * 30.0 + aWhen.z * 60.0);
          }`,
        fragmentShader: 'varying vec3 vTint;\nvoid main() {\n  float r = length(gl_PointCoord - 0.5) * 2.0;\n  gl_FragColor = vec4(vTint * pow(max(0.0, 1.0 - r), 1.5), 1.0);\n}',
      }),
    ),
  )
  sparks.frustumCulled = false
  sparks.renderOrder = -5

  // Đếm ngược 3, 2, 1 rồi lời chúc, treo trên nóc đình.
  const map = drawing(2048, 512, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineJoin = 'round'
    const word = (text: string, x: number, y: number, size: number) => {
      g.font = `700 ${size}px Fredoka`
      g.strokeStyle = '#8c120c'
      g.lineWidth = size * 0.16
      g.strokeText(text, x, y)
      g.fillStyle = '#ffd34d'
      g.fillText(text, x, y)
    }
    ;['3', '2', '1'].forEach((n, i) => word(n, 128 + i * 256, 128, 220))
    word('Chúc mừng năm mới', 1024, 390, 180)
  })
  const plate = (u0: number, u1: number, v0: number, v1: number, width: number) => {
    const sheet = new PlaneGeometry(width, (width * (v1 - v0) * 512) / ((u1 - u0) * 2048))
    const uv = sheet.attributes.uv!
    for (let i = 0; i < 4; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i))
    const mesh = quiet(new Mesh(sheet, new MeshBasicMaterial({ map, transparent: true, depthTest: false, toneMapped: false, fog: false })))
    mesh.position.set(0, 13.2, -14)
    mesh.renderOrder = 20
    mesh.visible = false
    return mesh
  }
  const digits = [0, 1, 2].map((i) => plate(i / 8, (i + 1) / 8, 0.5, 1, 5.5))
  const wish = plate(0, 1, 0, 0.5, 15)
  const root = new Group().add(sparks, ...digits, wish)
  root.visible = false
  return {
    root,
    set: (t) => {
      root.visible = t >= 0
      clock.value = t - MIDNIGHT
      sparks.visible = t > MIDNIGHT
      digits.forEach((mesh, i) => {
        const k = t - COUNT[i]!
        mesh.visible = k > 0 && k < 0.95
        mesh.scale.setScalar(0.5 + 0.6 * smooth(0, 0.18, k) + 0.15 * k)
        ;(mesh.material as MeshBasicMaterial).opacity = 1 - smooth(0.7, 0.95, k)
      })
      const k = t - MIDNIGHT
      wish.visible = k > 0 && k < 2.6
      wish.scale.setScalar(0.6 + 0.4 * smooth(0, 0.35, k))
      ;(wish.material as MeshBasicMaterial).opacity = smooth(0, 0.2, k) * (1 - smooth(2.1, 2.6, k))
    },
  }
}
