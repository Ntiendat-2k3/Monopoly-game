import { Color, DataTexture, Vector2, Vector3, type Texture } from 'three'
import groundPack from '../assets/v2/dat.bin?url'
import { loadPack, toTexture } from './pack'
import { sag } from '../board/sinking'
import { WATER_Y } from './shore'

/** Nắng ban ngày của bản mẫu: hướng chiếu, màu, độ mạnh. */
export const SUN = { from: new Vector3(-4.6, 9.2, 6.6).normalize(), color: '#FFF0D6', power: 3.3 }
export const SEA_DEEP = '#05406A'
const SEA_SHALLOW = '#1FB5B0'

export const WHITE = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
WHITE.needsUpdate = true

/** Uniform dùng chung: đất, đáy biển, mặt nước cùng đọc nên luôn khớp nhau. */
export const shared = {
  uTime: { value: 8 },
  /** Mặt biển cao tới đâu, trôi về đâu; hơi nước phủ biển xa màu gì, từ đâu, dày trong bao xa (đảo bay, CN-41). */
  uSea: { value: WATER_Y },
  uWay: { value: new Vector2() },
  uAir: { value: new Color('#b4d6ee') },
  uNear: { value: 400 },
  uReachAir: { value: 900 },
  /** Đảo chìm và vỡ bốn (CN-39, `sink.ts` ghi): bờ rút vào bao xa, đã vỡ chưa, đất nứt tới đâu, nước xoáy mạnh cỡ nào. */
  uGone: { value: 0 },
  uApart: { value: 0 },
  uCrack: { value: 0 },
  /** Bốn mảnh đang lún bao sâu (nước dâng). */
  uSag: { value: sag },
  uWhirlpool: { value: 0 },
  /** Con sóng to đang vào bờ (`board/surf.ts`): còn cách bờ bao xa, bọt dày bao nhiêu, tràn lên cát bao xa. */
  uSwell: { value: new Vector3() },
  uDeep: { value: new Color(SEA_DEEP) },
  uShallow: { value: new Color(SEA_SHALLOW) },
  uSunFrom: { value: SUN.from },
  uSunLight: { value: new Color(SUN.color).multiplyScalar(SUN.power) },
  /** Vân nước: hai kênh đầu là độ nghiêng, kênh ba là vệt nắng dưới đáy. */
  tRipple: { value: null as Texture | null },
  /** Bọt và nhiễu loang. */
  tFoam: { value: null as Texture | null },
  tSky: { value: null as Texture | null },
  /** Xoay ảnh trời cho mặt trời trong ảnh trùng hướng nắng. */
  uSkyTurn: { value: 0.5947 - (Math.atan2(SUN.from.z, SUN.from.x) / (Math.PI * 2) + 0.5) },
  /** Bóng tiếp đất của phố, nhìn từ trên xuống (`contact.ts`); trắng là chưa có. */
  tContact: { value: WHITE as Texture },
  uHorizon: { value: new Color().setRGB(0.46, 0.68, 0.92) },
}

const loaded: Record<string, Texture> = {}

/** Một gói tải được: gọi nhiều lần chỉ tải một lần, lỗi thì lần sau tải lại. Ảnh vào kho chung, phần còn lại trả về. */
export function pack(url: string): () => Promise<Record<string, ArrayBuffer>> {
  let loading: Promise<Record<string, ArrayBuffer>> | null = null
  const load = async (): Promise<Record<string, ArrayBuffer>> => {
    const { mau, ...images } = await loadPack(url)
    await Promise.all(Object.entries(images).map(async ([name, data]) => void (loaded[name] = await toTexture(name, data))))
    return mau ? { mau } : {}
  }
  return () =>
    (loading ??= load().catch((err: unknown) => {
      loading = null
      throw err
    }))
}

const loadGroundPack = pack(groundPack)
export async function loadGround(): Promise<void> {
  await loadGroundPack()
  shared.tRipple.value = texture('song')
  shared.tFoam.value = texture('bot')
  shared.tSky.value = texture('troi')
}

/** Ảnh đã tải. Cảnh chỉ dựng sau khi gói của nó tải xong. */
export function texture(name: string): Texture {
  const found = loaded[name]
  if (!found) throw new Error(`Chưa có chất liệu ${name}`)
  return found
}

/**
 * Màu của vật nằm dưới nước: vệt nắng lay động, nước hút màu đỏ trước, càng sâu càng ngả màu biển.
 * Cần `uTime` khai báo trước.
 */
export const UNDERWATER_GLSL = /* glsl */ `
uniform sampler2D tRipple;
uniform vec3 uDeep, uShallow;
uniform float uSea;
vec3 underwater(vec3 color, vec3 at) {
  float depth = uSea - at.y;
  if (depth <= 0.0) return color;
  float web = min(texture2D(tRipple, at.xz * 0.115 + uTime * vec2(0.008, 0.005)).b, texture2D(tRipple, at.zx * 0.14 - uTime * vec2(0.006, 0.009)).b);
  color *= 0.82 + 3.4 * web * exp(-depth * 0.9) * smoothstep(0.0, 0.12, depth);
  color *= 1.0 - smoothstep(0.8, 3.1, depth + web * 0.5);
  vec3 left = exp(-depth * vec3(2.3, 0.62, 0.5));
  return color * left + mix(uShallow * 0.55, uDeep, smoothstep(0.1, 2.9, depth)) * (1.0 - exp(-depth * 1.15));
}`

/** Ảnh trời nén bằng x / (1 + x) rồi căn bậc hai: mở ngược lại để có đủ độ chói. Đường chân trời pha hơi nước. */
export const SKY_GLSL = /* glsl */ `
uniform sampler2D tSky;
uniform float uSkyTurn;
uniform vec3 uHorizon;
vec3 sky(vec3 d, float blur) {
  vec2 at = vec2(fract(atan(d.z, d.x) / 6.2831853 + 0.5 + uSkyTurn), asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5);
  vec3 t = textureLod(tSky, at, blur).rgb;
  t = min(t * t, 0.985);
  return mix(t / (1.0 - t), uHorizon, 0.85 * exp(-abs(d.y) * 7.0));
}`
