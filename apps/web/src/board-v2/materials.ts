import { Color, DoubleSide, MeshStandardMaterial, Vector2, type MeshStandardMaterialParameters } from 'three'
import { holy } from './holy'
import { UNDERWATER_GLSL, shared, texture } from './shared'

type Recipe = MeshStandardMaterialParameters & {
  /** Tên ảnh màu và ảnh pháp tuyến trong gói */
  image?: string
  bumps?: string
  /** Ảnh lặp mấy lần trên một đơn vị uv */
  repeat?: number
  /** Độ đung đưa theo gió */
  sway?: number
  /** Màu trung bình của ảnh: chia ra để màu đỉnh quyết định màu cuối cùng */
  mean?: [number, number, number]
}

const bright = (r: number, g = r, b = r) => new Color().setRGB(r, g, b)
const bump = (v: number) => new Vector2(v, v)

/** Công thức vật liệu theo tên ghi trong mô hình (`art/source/v2/dung`). Số lấy từ bản mẫu "Đảo thật và rồng". */
const RECIPES: Record<string, Recipe> = {
  vua: { image: 'vua_d', bumps: 'vua_n', normalScale: bump(0.8), roughness: 0.92, repeat: 0.3, mean: [0.417, 0.373, 0.358] },
  ngoi: { image: 'ngoi_d', bumps: 'ngoi_n', normalScale: bump(1.3), roughness: 0.78, color: bright(1.5), repeat: 0.42 },
  ngoi1: { roughness: 0.8 },
  go: { image: 'go_d', bumps: 'go_n', roughness: 0.78, repeat: 0.5, mean: [0.079, 0.055, 0.04] },
  ton: { image: 'ton_d', bumps: 'ton_n', normalScale: bump(1.3), roughness: 0.55, metalness: 0.25, repeat: 0.45, mean: [0.098, 0.097, 0.081] },
  betong: { image: 'betong_d', bumps: 'betong_n', roughness: 0.93, repeat: 0.25, mean: [0.273, 0.241, 0.162] },
  da: { image: 'da_d', bumps: 'da_n', roughness: 0.9, color: bright(2.3), repeat: 0.4 },
  la: { image: 'la_d', bumps: 'la_n', roughness: 1, side: DoubleSide, repeat: 0.3, mean: [0.354, 0.259, 0.147] },
  dua: { image: 'dua_d', roughness: 0.95, repeat: 1.2, mean: [0.351, 0.297, 0.235] },
  kinh: { color: '#223540', roughness: 0.06, metalness: 0.35, envMapIntensity: 1.7 },
  den: { color: '#4A3D2A', roughness: 0.12, emissive: '#FFB45A', emissiveIntensity: 0.06 },
  son: { roughness: 0.55 },
  kim: { roughness: 0.28, metalness: 0.85 },
  xe: { roughness: 0.2, metalness: 0.15, envMapIntensity: 1.3 },
  vai: { roughness: 0.92, side: DoubleSide },
  nuocxanh: { roughness: 0.04, emissive: '#0A5A66', emissiveIntensity: 0.5 },
  vang: { roughness: 0.24, metalness: 1 },
  dendo: { roughness: 0.3, emissive: '#FF1A10', emissiveIntensity: 0.5 },
  denxanh: { roughness: 0.3, emissive: '#1A50FF', emissiveIntensity: 0.6 },
  cay: { roughness: 0.62, side: DoubleSide, sway: 0.02 },
  hoa: { roughness: 0.8, side: DoubleSide },
  tan: { roughness: 0.6, side: DoubleSide, sway: 0.013 },
  cay0_than: { image: 'than_d', roughness: 0.95, color: bright(2.6) },
  da0: { image: 'da0_d', bumps: 'da0_n', roughness: 0.92, color: bright(1.9, 2.3, 2.9) },
  da1: { image: 'da1_d', bumps: 'da1_n', roughness: 0.92, color: bright(1.1, 1.15, 1.25) },
  phao: { image: 'phao_d', roughness: 0.6 },
  /** Mọi mảnh sơn trơn dùng chung: độ nhám, ánh kim, màu tự sáng đọc ở từng đỉnh (`blend.ts`). */
  gop: { roughness: 1, metalness: 1 },
  dutch_ship_medium_hull: { image: 'tau_hull_d', roughness: 0.85, side: DoubleSide, color: bright(2) },
  dutch_ship_medium_sails: { image: 'tau_sails_d', roughness: 0.85, side: DoubleSide, color: bright(2) },
  dutch_ship_medium_rigging: { image: 'tau_rigging_d', roughness: 0.85, side: DoubleSide, color: bright(2) },
}

export const MATERIALS = Object.keys(RECIPES)

type Finish = { roughness: number; metalness: number; glow: readonly number[]; tint: readonly number[] }
/** Số của một vật liệu sơn trơn để ghi vào đỉnh; vật liệu có ảnh, hai mặt hay đung đưa thì null. */
export function finishOf(name: string): Finish | null {
  const recipe = RECIPES[name]
  if (!recipe || name === 'gop' || recipe.image || recipe.bumps || recipe.sway || recipe.side !== undefined) return null
  const { roughness = 1, metalness = 0, color = '#fff', emissive = '#000', emissiveIntensity = 1 } = recipe
  return { roughness, metalness, glow: new Color(emissive).multiplyScalar(emissiveIntensity).toArray(), tint: new Color(color).toArray() }
}

/** 0 khi cảnh không có ảnh phản chiếu: kim loại chỉ sáng nhờ phản chiếu, thiếu nó thì vàng đen thui nên vẽ như sơn thường. */
export const shine = { value: 1 }

/** Vật liệu cùng kiểu thì dùng chung một chương trình vẽ. */
const kindOf = (name: string) => {
  const { image, bumps, sway = 0 } = RECIPES[name]!
  return `v2-${!!image}-${!!bumps}-${sway > 0}-${name === 'gop'}`
}

/** `row`: cây, đá trồng thành hàng. Góc đảo vỡ thì nhà trôi theo ô, còn cây rơi xuống (CN-41). */
function make(name: string, row: boolean): MeshStandardMaterial {
  const recipe = RECIPES[name]
  if (!recipe) throw new Error(`Chưa có vật liệu ${name}`)
  const { image, bumps, repeat = 1, sway = 0, mean, ...rest } = recipe
  const material = holy(new MeshStandardMaterial({ vertexColors: true, ...rest }), { VO: row ? 2 : 1 })
  if (image) material.map = texture(image)
  if (bumps) material.normalMap = texture(bumps)
  if (mean) material.color.setRGB(1 / mean[0], 1 / mean[1], 1 / mean[2])
  // Độ lặp và gió là uniform: các vật liệu cùng kiểu dùng chung một chương trình vẽ.
  const mixed = name === 'gop'
  const own = { uRepeat: { value: repeat }, uSway: { value: sway } }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, own, { uShine: shine })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorld;\nuniform float uTime, uRepeat, uSway;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>${image ? '\nvMapUv *= uRepeat;' : ''}${bumps ? '\nvNormalMapUv *= uRepeat;' : ''}`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>${
          sway
            ? /* glsl */ `
          #ifdef USE_INSTANCING
            vec3 root = instanceMatrix[3].xyz;
          #else
            vec3 root = floor(position * 2.0);
          #endif
          float gust = uTime * 1.5 + root.x * 1.7 + root.z * 2.3;
          transformed.xz += uSway * (sin(gust) * vec2(1.0, 0.4) + 0.5 * sin(gust * 2.7 + position.x * 9.0 + position.z * 7.0) * vec2(0.4, 1.0)) * max(0.0, position.y);`
            : ''
        }`,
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
    if (mixed) {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aGloss;\nattribute vec3 aGlow;\nvarying vec2 vGloss;\nvarying vec3 vGlow;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = aGloss;\nvGlow = aGlow;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGloss;\nvarying vec3 vGlow;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vGloss.x;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vGloss.y;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;')
    }
    // Lá mỏng hai mặt: giữ pháp tuyến hướng ra ngoài để cả tán bắt nắng như một khối.
    if (sway) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorld;\nuniform float uTime, uShine;\n${UNDERWATER_GLSL}`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= uShine;')
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = underwater(gl_FragColor.rgb, vWorld);\n#include <tonemapping_fragment>')
  }
  material.customProgramCacheKey = () => kindOf(name)
  return material
}

const made = new Map<string, MeshStandardMaterial>()
/**
 * Vật liệu của v2, mỗi tên một bản. `row` là bản cho vật vẽ gộp nhiều chiếc một lệnh: dùng chung với vật thường thì three phải
 * chọn lại chương trình vẽ mỗi lần đổi kiểu (CN-17/AC-20). Three vẽ theo thứ tự vật liệu được tạo: tạo một lượt, cùng kiểu đứng
 * cạnh nhau, thì mỗi khung ít lần đổi chương trình hơn (CN-17/AC-25).
 */
export function materialOf(name: string, row = false): MeshStandardMaterial {
  const key = row ? `${name}:row` : name
  if (made.size === 0) {
    const names = [...MATERIALS].sort((a, b) => kindOf(a).localeCompare(kindOf(b)) || Number(RECIPES[a]!.side ?? 0) - Number(RECIPES[b]!.side ?? 0))
    for (const end of ['', ':row']) for (const each of names) made.set(each + end, make(each, end !== ''))
  }
  const material = made.get(key)
  if (!material) throw new Error(`Chưa có vật liệu ${name}`)
  return material
}
