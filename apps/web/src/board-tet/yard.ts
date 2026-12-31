import { CylinderGeometry, Mesh, PlaneGeometry, Shape, ShapeGeometry, TorusGeometry, type Matrix4 } from 'three'
import { BEND_Z, TIP_Z } from '../board/layout'
import { pause } from '../steps'
import { STILL, detail, drawing, many, matrixOf, matter, quiet, spread, type Put } from './matter'
import { model } from './models'
import { GOLD, RED, blossom, cloud, disc, fret, hoop, petals } from './ink'
import { flat, solid, type Kit } from './kit'

const { PI, sin, cos, hypot } = Math
/** Lòng chữ U: nửa bề ngang, từ cổng tới đáy. */
const HALF = 4.22
const [FROM, TO] = [TIP_Z - 0.3, BEND_Z + HALF]
/** Mâm xúc xắc. */
export const TRAY_Z = -2.8
/** Hồ bán nguyệt ở đáy sân. */
export const POND_Z = BEND_Z - 0.45
const POND = 3.3
/** Hai chiếu cói: bên trái gói bánh, bày cỗ; bên phải ông đồ. */
export const MATS = { left: [-2.72, 1.75], right: [2.72, 1.75] } as const

const PIXELS = 1024 / (2 * HALF)
const px = (x: number) => (x + HALF) * PIXELS
const pz = (z: number) => (z - FROM) * PIXELS

/** Số ngẫu nhiên đều cho nét vẽ. */
const roll = () => {
  let g = 7
  return () => (g = (g * 16807) % 2147483647) / 2147483647
}
/** Gạch Bát Tràng lát chéo. */
function bricks(g: CanvasRenderingContext2D, w: number, h: number, random: () => number) {
  g.fillStyle = '#5f2418'
  g.fillRect(0, 0, w, h)
  g.save()
  g.rotate(PI / 4)
  const size = 0.3 * PIXELS
  for (let i = -2; i * size < w + h; i++)
    for (let j = -Math.ceil(w / size); j * size < h; j++) {
      const s = random()
      g.fillStyle = `hsl(${11 + 6 * s} ${46 + 8 * s}% ${29 + 6 * random()}%)`
      g.fillRect(i * size + 1.5, j * size + 1.5, size - 3, size - 3)
    }
  g.restore()
}

/** Trước hội: sân gạch cũ, hai vạt thóc phơi, lá rụng chưa quét. */
const plainFloor = () =>
  drawing(1024, Math.round((TO - FROM) * PIXELS), (g, w, h) => {
    const random = roll()
    bricks(g, w, h, random)
    for (const x of [-3.3, 1.1]) {
      const [z, wide, long] = [-9.6, 2.2, 3.7]
      const fill = g.createLinearGradient(px(x), 0, px(x + wide), 0)
      for (const [at, color] of [[0, '#b98a35'], [0.5, '#d9ac4e'], [1, '#b98a35']] as const) fill.addColorStop(at, color)
      g.fillStyle = fill
      g.beginPath()
      g.roundRect(px(x), pz(z), wide * PIXELS, long * PIXELS, 26)
      g.fill()
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,226,140,.5)' : 'rgba(110,70,15,.4)'
        g.fillRect(px(x + random() * wide), pz(z + random() * long), 3, 1.6)
      }
      g.strokeStyle = 'rgba(110,70,20,.4)'
      g.lineWidth = 3
      for (let k = 0.12; k < wide; k += 0.16) {
        g.beginPath()
        for (let u = 0.1; u < long - 0.1; u += 0.08) g.lineTo(px(x + k + 0.03 * sin(u * 6)), pz(z + u))
        g.stroke()
      }
    }
    hoop(g, px(0), pz(TRAY_Z), 2.1 * PIXELS, 9, '#b9a88a')
    hoop(g, px(0), pz(TRAY_Z), 3 * PIXELS, 5, '#b9a88a')
    for (let i = 0; i < 260; i++) {
      g.save()
      g.translate(random() * w, random() * h)
      g.rotate(random() * 6)
      g.fillStyle = ['#a8702a', '#c79a3a', '#7f5a22', '#8f8a3a'][i % 4]!
      g.beginPath()
      g.ellipse(0, 0, 7, 3.2, 0, 0, 7)
      g.fill()
      g.restore()
    }
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(${i % 2 ? '30,20,14' : '190,160,120'},.09)`
      g.fillRect(random() * w, random() * h, 4, 4)
    }
  })

/** Đường chạy theo lòng chữ U, cách mép bàn `inset`: x, z, hướng. */
function along(inset: number): (readonly [number, number, number])[] {
  const b = HALF - inset
  const line: (readonly [number, number, number])[] = []
  for (let z = FROM; z < BEND_Z; z += 0.02) line.push([-b, z, PI / 2])
  for (let i = 0; i <= 700; i++) {
    const a = PI - (PI * i) / 700
    line.push([b * cos(a), BEND_Z + b * sin(a), a - PI / 2])
  }
  for (let z = BEND_Z; z > FROM; z -= 0.02) line.push([b, z, -PI / 2])
  return line
}

/** Sân ngày hội: viền hồi văn, thảm đỏ từ cổng vào mâm, vòng múa cánh sen, hai chiếu cói. */
const fairFloor = () =>
  drawing(1024, Math.round((TO - FROM) * PIXELS), (g, w, h) => {
    const random = roll()
    bricks(g, w, h, random)
    const band = (inset: number, width: number, color: string) => {
      g.strokeStyle = color
      g.lineWidth = width * PIXELS
      g.beginPath()
      for (const [x, z] of along(inset)) g.lineTo(px(x), pz(z))
      g.stroke()
    }
    band(0.12, 0.26, '#d8c6a0')
    band(0.42, 0.36, RED)
    band(0.25, 0.035, GOLD)
    band(0.6, 0.035, GOLD)
    band(0.67, 0.05, '#d8c6a0')
    let gone = 0
    let before: readonly [number, number, number] | null = null
    for (const spot of along(0.425)) {
      if (before) gone += hypot(spot[0] - before[0], spot[1] - before[1])
      before = spot
      if (gone < 0.27) continue
      gone -= 0.27
      fret(g, px(spot[0]), pz(spot[1]), spot[2], 0.25 * PIXELS, GOLD)
    }

    const end = pz(POND_Z)
    g.fillStyle = '#d8c6a0'
    g.fillRect(px(-0.98), 0, 1.96 * PIXELS, end)
    g.fillStyle = RED
    g.fillRect(px(-0.86), 0, 1.72 * PIXELS, end)
    g.fillStyle = GOLD
    for (const side of [-1, 1]) {
      g.fillRect(px(side * 0.78) - 2, 0, 4, end)
      g.fillRect(px(side * 0.56) - 1.5, 0, 3, end)
    }
    for (let z = FROM + 0.35; z < POND_Z; z += 0.62) {
      blossom(g, px(0), pz(z), 0.17 * PIXELS, GOLD, RED, z)
      for (const side of [-1, 1]) blossom(g, px(side * 0.67), pz(z + 0.3), 0.06 * PIXELS, GOLD, RED)
    }

    const [cx, cy] = [px(0), pz(TRAY_Z)]
    for (const [r, color] of [[3.12, '#d8c6a0'], [3.04, RED], [2.72, GOLD], [2.69, '#dcb981']] as const) disc(g, cx, cy, r * PIXELS, color)
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * 2 * PI
      fret(g, cx + 2.88 * PIXELS * cos(a), cy + 2.88 * PIXELS * sin(a), a + PI / 2, 0.235 * PIXELS, GOLD)
    }
    petals(g, cx, cy, 24, [1.7 * PIXELS, 2.66 * PIXELS], 0.42 * PIXELS, ['#e6c893', '#cfa468'], '#a8662e')

    // Hai bên cổng: nền đá sáng cho chợ hoa, mây chìm.
    for (const side of [-1, 1]) {
      const [x0, z0] = [side > 0 ? 1.16 : -3.46, FROM + 0.2]
      g.fillStyle = '#b98a5c'
      g.fillRect(px(x0), pz(z0), 2.3 * PIXELS, 4.35 * PIXELS)
      g.strokeStyle = '#e2cfa6'
      g.lineWidth = 5
      g.strokeRect(px(x0) + 8, pz(z0) + 8, 2.3 * PIXELS - 16, 4.35 * PIXELS - 16)
      for (let j = 0; j < 4; j++) cloud(g, px(x0 + 1.15), pz(z0 + 0.65 + j * 1.02), 1.25, 0, 'rgba(120,60,30,.45)')
    }

    for (const [x, z] of Object.values(MATS)) {
      const [wide, long] = [2.36 * PIXELS, 2.5 * PIXELS]
      g.save()
      g.translate(px(x), pz(z))
      g.fillStyle = 'rgba(30,8,4,.45)'
      g.fillRect(-wide / 2 + 5, -long / 2 + 7, wide, long)
      g.fillStyle = '#ecd9a4'
      g.fillRect(-wide / 2, -long / 2, wide, long)
      for (let i = -long / 2; i < long / 2; i += 3) {
        g.fillStyle = `rgba(150,110,50,${0.08 + 0.12 * random()})`
        g.fillRect(-wide / 2, i, wide, 1.4)
      }
      g.strokeStyle = '#c8281e'
      g.lineWidth = 11
      g.strokeRect(-wide / 2 + 14, -long / 2 + 14, wide - 28, long - 28)
      g.lineWidth = 3
      g.strokeStyle = '#2f7a4a'
      g.strokeRect(-wide / 2 + 26, -long / 2 + 26, wide - 52, long - 52)
      for (const a of [-1, 1]) for (const b of x > 0 ? [-1] : [-1, 1]) blossom(g, a * (wide / 2 - 48), b * (long / 2 - 48), 17, '#d8281e', '#f0c63a')
      g.restore()
    }
    // Câu chúc vừa viết, phơi trên chiếu ông đồ.
    for (const [word, x, z, turn] of [['Lộc', 1.95, 2.42, 0.1], ['Thọ', 2.47, 2.5, -0.1], ['Đức', 2.99, 2.45, 0.06], ['An', 3.5, 2.42, -0.08]] as const) {
      g.save()
      g.translate(px(x), pz(z))
      g.rotate(turn)
      g.fillStyle = '#d91e14'
      g.fillRect(-26, -26, 52, 52)
      g.strokeStyle = '#f2c14e'
      g.lineWidth = 2
      g.strokeRect(-22, -22, 44, 44)
      g.fillStyle = '#190c08'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = 'italic 700 24px Fredoka'
      g.fillText(word, 0, 2, 42)
      g.restore()
    }
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = `rgba(${i % 2 ? '20,6,2' : '255,220,170'},.05)`
      g.fillRect(random() * w, random() * h, 3, 3)
    }
  })

const YEARS = ['TÝ', 'SỬU', 'DẦN', 'MÃO', 'THÌN', 'TỴ', 'NGỌ', 'MÙI', 'THÂN', 'DẬU', 'TUẤT', 'HỢI']
/** Mặt mâm sơn mài: mười hai con giáp vòng ngoài, mây, cánh sen, hoa mai ở giữa. */
const lacquer = () =>
  drawing(1024, 1024, (g) => {
    g.translate(512, 512)
    disc(g, 0, 0, 512, '#7d0f0a')
    hoop(g, 0, 0, 502, 12)
    disc(g, 0, 0, 484, '#1d0b09')
    hoop(g, 0, 0, 484, 4)
    const fill = g.createRadialGradient(0, 0, 40, 0, 0, 384)
    fill.addColorStop(0, '#d2281a')
    fill.addColorStop(1, '#8c120c')
    disc(g, 0, 0, 380, fill)
    hoop(g, 0, 0, 384, 5)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    YEARS.forEach((name, i) => {
      const a = (i / 12) * 2 * PI
      g.save()
      g.rotate(a)
      g.fillStyle = '#f2c965'
      g.font = '700 58px Fredoka'
      g.fillText(name, 0, -431, 150)
      g.rotate(PI / 12)
      blossom(g, 0, -434, 22, '#e23b2c', '#ffd66a')
      g.restore()
      g.save()
      g.rotate(a)
      cloud(g, 0, -318, 0.92, 0, '#eab54f', 6)
      g.restore()
    })
    hoop(g, 0, 0, 262, 4)
    hoop(g, 0, 0, 250, 2)
    petals(g, 0, 0, 16, [150, 244], 46, ['#f6dc97', '#eab54f'])
    disc(g, 0, 0, 158, '#7d0f0a')
    hoop(g, 0, 0, 158, 5)
    blossom(g, 0, 0, 138, '#ffcf3a', '#d2281a')
    g.strokeStyle = '#a8480f'
    g.lineWidth = 3
    for (let i = 0; i < 15; i++) {
      const [x, y] = [cos((i / 15) * 2 * PI), sin((i / 15) * 2 * PI)]
      g.beginPath()
      g.moveTo(24 * x, 24 * y)
      g.lineTo(58 * x, 58 * y)
      g.stroke()
      disc(g, 62 * x, 62 * y, 5, '#c8281e')
    }
  })

/** Nửa hình tròn, cạnh thẳng quay về đình. */
const half = (r: number) => new Shape().moveTo(-r, -POND_Z).absarc(0, -POND_Z, r, PI, 2 * PI, false).lineTo(-r, -POND_Z)

/** Sân hội trong lòng chữ U. Trả về phần chuyển động: rối nước. */
export async function yard(kit: Kit): Promise<(t: number) => void> {
  const all = kit.layer('always')
  const shape = new ShapeGeometry(new Shape().moveTo(-HALF, -FROM).lineTo(-HALF, -BEND_Z).absarc(0, -BEND_Z, HALF, PI, 2 * PI, false).lineTo(HALF, -FROM), 64)
  const uv = shape.attributes.uv!
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + HALF) / (2 * HALF), 1 - (-uv.getY(i) - FROM) / (TO - FROM))
  const before = plainFloor()
  await pause()
  const after = fairFloor()
  await pause()
  const floor = quiet(
    new Mesh(
      shape.rotateX(-PI / 2).translate(0, -0.105, 0),
      matter(
        { map: after, roughness: 0.72 },
        {
          packed: false,
          ground: true,
          head: 'uniform float uFair;\n#ifdef USE_MAP\nuniform sampler2D uBefore;\n#endif',
          uniforms: { uBefore: { value: before } },
          // Hội mở thì thảm loang từ mâm ra.
          paint: `float away = length(vWorld.xz - vec2(0.0, ${TRAY_Z.toFixed(1)})); diffuseColor.rgb = mix(texture2D(uBefore, vMapUv).rgb, diffuseColor.rgb, smoothstep(away - 0.35, away + 0.35, uFair * 14.0 - 0.5));`,
        },
      ),
    ),
  )
  floor.receiveShadow = true

  const top = new ShapeGeometry(new Shape().absarc(0, 0, 1.62, 0, 2 * PI, false), 72)
  const round = top.attributes.uv!
  for (let i = 0; i < round.count; i++) round.setXY(i, 0.5 + round.getX(i) / 3.24, 0.5 + round.getY(i) / 3.24)
  const tray = quiet(new Mesh(top.rotateX(-PI / 2).translate(0, 0.052, TRAY_Z), matter({ map: lacquer(), roughness: 0.24, metalness: 0.12 }, { packed: false })))
  tray.receiveShadow = true
  const brass = { rough: 0.3, metal: 0.8 }
  all.add(
    floor,
    tray,
    solid(new CylinderGeometry(1.68, 1.78, 0.14, 64).translate(0, -0.03, TRAY_Z), '#8c120c', { rough: 0.22 }),
    solid(new TorusGeometry(1.65, 0.035, 8, 64).rotateX(PI / 2).translate(0, 0.05, TRAY_Z), GOLD, brass),
    solid(new TorusGeometry(1.785, 0.03, 6, 64).rotateX(PI / 2).translate(0, -0.085, TRAY_Z), GOLD, brass),
  )

  const water = quiet(
    new Mesh(
      new ShapeGeometry(half(POND), 60).rotateX(-PI / 2).translate(0, -0.07, 0),
      matter(
        { color: '#1c7a66', roughness: 0.06, metalness: 0.1, envMapIntensity: 1.3 },
        {
          packed: false,
          paint: /* glsl */ `
            vec2 at = vWorld.xz;
            float s1 = sin(at.x * 5.0 + uTime * 1.1 + 2.0 * sin(at.y * 2.1 + uTime * 0.5)), s2 = sin(at.y * 6.3 - uTime * 0.9 + 2.0 * sin(at.x * 1.7));
            diffuseColor.rgb = mix(vec3(0.012, 0.17, 0.14), vec3(0.05, 0.36, 0.27), 0.5 + 0.25 * (s1 + s2)) + smoothstep(2.3, 3.4, length(at - vec2(0.0, ${POND_Z.toFixed(2)}))) * vec3(0.03, 0.14, 0.10);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.005, 0.045, 0.055), uNight);`,
          glow: 'totalEmissiveRadiance += (vec3(0.45, 0.75, 0.68) * (1.0 - uNight) * 0.22 + lampAt(vWorld + vec3(s1 * 0.35, 0.0, 0.8 + s2 * 0.5), 1.0) * 0.16) * (0.2 + pow(max(0.0, 0.5 + 0.25 * (s1 + s2)), 5.0));',
        },
      ),
    ),
  )
  water.receiveShadow = true
  all.add(flat(half(POND + 0.2), -0.09, '#d8c6a0'), water)

  const rail: Matrix4[] = []
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++) rail.push(matrixOf([side * (0.95 + 0.31 * (i + 0.5)), -0.1, POND_Z - 0.03, 0, 0.312]))
  for (let i = 0; i < 34; i++) {
    const a = (PI * (i + 0.5)) / 34
    const r = POND + 0.09
    rail.push(matrixOf([r * cos(a), -0.1, POND_Z + r * sin(a), PI / 2 - a, 0.315]))
  }
  const put = (name: string, puts: readonly Put[]) => all.add(...spread(name, puts, STILL, true))
  all.add(many(model('lancan', true), rail, STILL, true))
  put('thuydinh', [[0, -0.02, POND_Z + 0.98, 0, 0.32]])
  put('cauda', [[0, -0.02, POND_Z + 0.42, 0, 0.3]])
  put('sen', [[-2.35, -0.06, POND_Z + 0.75, 0.4, 0.19], [2.4, -0.06, POND_Z + 0.8, 2, 0.19], [-1.75, -0.06, POND_Z + 2.35, 3.4, 0.17], [1.8, -0.06, POND_Z + 2.3, 1, 0.17]])

  const floats: [Put[], Put[]] = [[], []]
  for (let i = 0; i < 26; i++) {
    const a = PI * (0.1 + 0.8 * ((i * 0.618) % 1))
    const r = POND * (0.45 + 0.46 * ((i * 0.37) % 1))
    const [x, z] = [r * cos(a), POND_Z + 0.12 + r * sin(a) * 0.95]
    floats[i % 2]!.push([x, -0.065, z, i, 0.55])
    kit.glow('floats', x, 0.05, z, 0.8)
    kit.pool('floats', x, z, 1.1, 0.4)
  }
  kit.layer('floats').add(...spread('hoadang', floats[0]), ...spread('hoadang2', floats[1]))
  kit.pool('always', 0, POND_Z + 1.2, 2.4, 0.9)
  kit.pool('always', 0, TRAY_Z, 3.6, 1)
  kit.glow('always', 0, 0.45, POND_Z + 1.5, 2.4)

  // Tễu nhấp nhô, rồng lượn quanh.
  const clown = many(model('teu', detail.light), [[0, -9, 0], [0, -9, 0]])
  const dragon = many(model('rongnuoc', detail.light), [[0, -9, 0]])
  for (const m of [clown, dragon]) {
    m.frustumCulled = false
    m.userData.free = true
  }
  kit.layer('puppets').add(clown, dragon)
  return (t) => {
    for (const [i, x] of [-0.62, 0.7].entries()) clown.setMatrixAt(i, matrixOf([x + 0.12 * sin(t * 0.7 + i * 2), 0.05 + 0.035 * sin(t * 3 + i), POND_Z + 1.98 + 0.08 * cos(t * 0.9 + i), 0.5 * sin(t * 1.3 + i * 2), 0.3]))
    clown.instanceMatrix.needsUpdate = true
    dragon.setMatrixAt(0, matrixOf([1.1 * sin(t * 0.35), -0.02 + 0.02 * sin(t * 2.4), POND_Z + 2.75 - 0.066 * Math.abs(sin(t * 0.35)), cos(t * 0.35) > 0 ? PI : 0, 0.3]))
    dragon.instanceMatrix.needsUpdate = true
  }
}

/** Tranh chữ treo trên giá ông đồ. */
export function scrolls(): Mesh[] {
  const map = drawing(1024, 512, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    ;['PHÚC', 'LỘC', 'THỌ', 'TÂM'].forEach((word, i) => {
      const x = i * 256
      g.fillStyle = '#f0b83a'
      g.fillRect(x + 8, 0, 240, 512)
      g.fillStyle = '#d3180f'
      g.fillRect(x + 22, 22, 212, 468)
      g.fillStyle = '#160a07'
      g.font = 'italic 700 96px Fredoka'
      g.fillText(word, x + 128, 200, 190)
      blossom(g, x + 128, 380, 46, '#f7c93c', '#8c120c', i)
      blossom(g, x + 70, 432, 24, '#f7c93c', '#8c120c', i + 1)
      blossom(g, x + 186, 330, 24, '#f7c93c', '#8c120c', i + 2)
    })
  })
  const material = matter({ map, roughness: 0.8 }, { packed: false })
  return [0, 1, 2, 3].map((i) => {
    const sheet = new PlaneGeometry(0.27, 0.54)
    const uv = sheet.attributes.uv!
    for (let k = 0; k < 4; k++) uv.setX(k, (i + uv.getX(k)) / 4)
    const mesh = quiet(new Mesh(sheet.translate(MATS.right[0] - 0.45 + i * 0.3, 0.33, MATS.right[1] - 0.985), material))
    mesh.castShadow = true
    return mesh
  })
}
