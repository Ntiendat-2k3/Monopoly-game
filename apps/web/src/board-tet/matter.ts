import { CanvasTexture, DoubleSide, InstancedMesh, Matrix4, MeshStandardMaterial, Object3D, SRGBColorSpace, type BufferGeometry, type IUniform, type MeshStandardMaterialParameters, type Texture } from 'three'
import { dusk } from '../board/dusk'
import { shared } from '../board-v2/shared'
import { model } from './models'

/** Số chung của cảnh Tết, mọi vật liệu cùng đọc. */
export const tet = {
  uTime: shared.uTime,
  /** 0 là ngày, 1 là đêm */
  uNight: dusk,
  /** Đèn đã bật tới đâu */
  uLamps: { value: 1 },
  /** Hai bản đồ nhìn từ trên xuống: ánh đèn (đỏ) và bóng dưới chân vật (lục) */
  uFloor: { value: null as Texture | null },
  /** Chiều cuối năm trời âm u tới đâu; trăng rằm lên tới đâu; sân hội trải ra tới đâu */
  uGloom: { value: 0 },
  uMoon: { value: 0 },
  uFair: { value: 0 },
  /** Cỡ một đơn vị trên màn hình, để quầng sáng, khói to đúng tầm */
  uPixels: { value: 900 },
}
/** Vùng hai bản đồ che: góc x, góc z, bề rộng. */
export const FLOOR = [-21, -26, 42] as const

const floorAt = `vec2((vWorld.x - (${FLOOR[0].toFixed(1)})) / ${FLOOR[2].toFixed(1)}, 1.0 - (vWorld.z - (${FLOOR[1].toFixed(1)})) / ${FLOOR[2].toFixed(1)})`
/** Đèn đường không phải đèn thật: đọc bản đồ ánh đèn, càng cao càng nhạt. */
const LAMPS = /* glsl */ `
uniform float uNight, uLamps;
uniform sampler2D uFloor;
vec3 lampAt(vec3 at, float facing) {
  float l = texture2D(uFloor, ${floorAt.replaceAll('vWorld', 'at')}).r;
  vec3 tint = mix(vec3(0.94, 0.55, 0.28), vec3(1.0, 0.73, 0.44), min(l, 1.0)) * l;
  return tint * tint * uNight * uLamps * exp(-max(at.y - 1.3, 0.0) * 0.34) * (0.62 + 0.38 * facing) * 3.1;
}`

/** Ngói vẩy: viên trên đè viên dưới, mỗi viên một sắc. */
const SCALES = /* glsl */ `
vec2 p = vT * 2.4;
float done = 0.0, tone = 0.2;
for (int d = 2; d >= 0; d--) {
  float line = floor(p.y) + float(d), shift = mod(line, 2.0) * 0.5, dy = line + 1.0 - p.y, cx = floor(p.x + shift) + 0.5 - shift, dx = p.x - cx;
  float on = step(0.0, dy) * step(abs(dx), 0.485) * max(step(dy, 1.45), step(dx * dx * 4.0 + (dy - 1.45) * (dy - 1.45) * 3.3, 1.0)) * (1.0 - done);
  float r = fract(sin(dot(vec2(line, cx), vec2(12.98, 78.23))) * 4375.5);
  tone = mix(tone, (0.62 + 0.62 * r) * (0.55 + 0.35 * dy) * clamp((0.5 - abs(dx)) * 8.0, 0.45, 1.0) * clamp((2.0 - dy) * 2.6, 0.35, 1.0), on);
  done = max(done, on);
}
diffuseColor.rgb *= mix(tone * 1.12, 0.95, smoothstep(0.35, 0.95, fwidth(vT.y * 2.4)));`
const RIDGES = /* glsl */ `
float a = abs(sin(vT.x * 9.0)), h = fract(vT.y * 1.6);
diffuseColor.rgb *= mix((0.5 + 0.7 * a) * (0.72 + 0.4 * h), 0.95, smoothstep(0.35, 0.9, fwidth(vT.x * 2.9)));`

export type Extra = {
  /** GLSL dời đỉnh (`transformed`, `seed`), đổi màu (`diffuseColor`), cộng ánh sáng (`totalEmissiveRadiance`) */
  move?: string
  paint?: string
  glow?: string
  /** Khai báo thêm cho cả hai shader */
  head?: string
  uniforms?: Record<string, IUniform>
  /** Hình từ gói mẫu: màu, độ nhám, ánh kim, độ sáng ghi ở đỉnh */
  packed?: boolean
  /** Mặt đất: có bóng dưới chân vật */
  ground?: boolean
}
/** Vật liệu của cảnh Tết. Mẫu trong gói dùng chung một vật liệu, thông số nằm ở đỉnh. */
export function matter(options: MeshStandardMaterialParameters, { move = '', paint = '', glow = '', head = '', uniforms = {}, packed = true, ground = false }: Extra = {}): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ side: DoubleSide, ...options })
  // Cảnh đứng yên lúc các ô bay sang chữ U (`board-v2/split.ts`).
  material.defines = { ...material.defines, FIXED: 1 }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, tet, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorld;\nuniform float uTime, uNight, uLamps;\n${packed ? 'attribute vec4 aC, aX;\nattribute vec2 aT;\nvarying vec4 vC, vX;\nvarying vec2 vT;' : ''}\n${head}`)
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
        ${packed ? 'vC = aC; vX = aX; vT = aT;' : ''}
        float seed = 0.0;
        #ifdef USE_INSTANCING
          seed = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;
        #endif
        ${move}`,
      )
      .replace(
        '#include <project_vertex>',
        /* glsl */ `#include <project_vertex>
        vec4 placed = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          placed = instanceMatrix * placed;
        #endif
        vWorld = (modelMatrix * placed).xyz;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorld;\nuniform float uTime;\n${packed ? 'varying vec4 vC, vX;\nvarying vec2 vT;' : ''}\n${LAMPS}\n${head}`)
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        float shine = 0.0;
        ${
          packed
            ? /* glsl */ `diffuseColor.rgb *= vC.rgb * vC.rgb;
        if (vX.z > 0.5 && vX.z < 1.5) { ${SCALES} }
        else if (vX.z > 1.5 && vX.z < 2.5) { ${RIDGES} }
        shine = vX.y / 255.0;
        if (vX.z > 3.5 && vX.z < 4.5) shine *= step(0.35, fract(sin(dot(floor(vWorld.xz * 1.3) + floor(vWorld.y * 1.1), vec2(3.1, 7.7))) * 437.5));`
            : ''
        }
        ${paint}
        ${ground ? `diffuseColor.rgb *= 1.0 - 0.62 * min(1.0, texture2D(uFloor, ${floorAt}).g * 1.35);` : ''}`,
      )
      // Đêm: đèn cảnh để sáng vừa cho nhà, cốc xóc trên bàn; phố xá thì chìm xuống, chỉ sáng ở chỗ có đèn.
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.19, 0.27, 0.58), uNight);')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n${packed ? 'if (vX.z > 8.5) normal = normalize(vNormal);' : ''}`)
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
        float up = (normal * mat3(viewMatrix)).y;
        totalEmissiveRadiance += diffuseColor.rgb * lampAt(vWorld, max(0.0, up)) + diffuseColor.rgb * shine * mix(0.35, 2.6, uNight) * mix(1.0, uLamps, uNight);
        ${glow}`,
      )
    if (packed)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vC.a;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vX.x / 255.0 * 0.5;')
  }
  const key = ['tet', packed, ground, move, paint, glow, head].join('|')
  material.customProgramCacheKey = () => key
  return material
}

/** Lá, hoa đung đưa; mọi thứ khác đứng yên. */
export const STILL = matter({}, { move: 'if (aX.z > 2.5 && aX.z < 3.5) transformed += 0.0175 * position.y * vec3(sin(uTime * 1.3 + seed + position.y * 2.0), 0.0, cos(uTime * 1.1 + seed));' })
/** Người đứng xem nhún nhảy, đèn treo đu đưa. */
export const LIVELY = matter({}, { move: 'transformed.y += 0.09 * abs(sin(uTime * (3.2 + 0.6 * fract(seed)) + seed * 5.0)); transformed.x += 0.05 * position.y * sin(uTime * 1.9 + seed * 3.0);' })
export const HANGING = matter({}, { move: 'float sway = 0.13 * sin(uTime * 1.5 + seed * 2.0); transformed.xy = mat2(cos(sway), sin(sway), -sin(sway), cos(sway)) * (transformed.xy - vec2(0.0, 1.0)) + vec2(0.0, 1.0);' })

/** Chỗ đứng của một vật: x, y, z, xoay quanh trục đứng, cỡ. */
export type Put = readonly [x: number, y: number, z: number, turn?: number, size?: number | readonly [number, number, number]]
const o = new Object3D()
export function matrixOf([x, y, z, turn = 0, size = 1]: Put): Matrix4 {
  o.position.set(x, y, z)
  o.rotation.set(0, turn, 0)
  if (typeof size === 'number') o.scale.setScalar(size)
  else o.scale.set(...size)
  o.updateMatrix()
  return o.matrix.clone()
}
export const quiet = <T extends Object3D>(m: T): T => {
  m.raycast = () => {}
  return m
}

/** Nhiều chiếc của một hình, một lệnh vẽ. */
export function many(shape: BufferGeometry, puts: readonly (Put | Matrix4)[], material: MeshStandardMaterial = STILL, shadow = false): InstancedMesh {
  const mesh = quiet(new InstancedMesh(shape, material, puts.length))
  puts.forEach((p, i) => mesh.setMatrixAt(i, p instanceof Matrix4 ? p : matrixOf(p)))
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  mesh.computeBoundingSphere()
  return mesh
}

/** Khung nhìn lúc chơi chỉ thấy bàn và sân trước đình: ngoài đó là vật ở xa. */
const far = (x: number, z: number) => Math.abs(x) > 9.4 || z < -15.5
/** Mức đồ họa thấp thì mọi vật dùng bản nhẹ. */
export const detail = { light: false }
/** Như `many` cho một mẫu trong gói, chia theo vùng: vùng nào ngoài khung hình thì three bỏ qua cả vùng; vùng xa dùng bản nhẹ. */
export function spread(name: string, puts: readonly Put[], material: MeshStandardMaterial = STILL, shadow = false): InstancedMesh[] {
  const areas = new Map<string, Put[]>()
  for (const p of puts) {
    const [x, , z] = p
    const key = `${far(x, z)}${x < -12.4 ? 0 : x < -6.2 ? 1 : x < 6.2 ? 2 : x < 12.4 ? 3 : 4}${z < -9.7}`
    areas.set(key, [...(areas.get(key) ?? []), p])
  }
  return [...areas.values()].map((group) => {
    const mesh = many(model(name, detail.light || far(group[0]![0], group[0]![2])), group, material, shadow)
    mesh.name = name
    return mesh
  })
}

/** Ảnh vẽ bằng canvas, màu sRGB. */
export function drawing(width: number, height: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!, width, height)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** Số ngẫu nhiên theo hạt giống: cảnh máy nào cũng như nhau. */
export const dealer = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
