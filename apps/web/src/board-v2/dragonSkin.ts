import { Color, DataTexture, FloatType, MeshDepthMaterial, MeshStandardMaterial, RGBAFormat, Vector2, Vector3 } from 'three'
import { LENGTH, SIZE, asleep, type Point } from './dragonPose'
import { ARM, LEG, EYE_AT, HEAD, NAPE } from './dragonShape'
import { UNDERWATER_GLSL, shared, texture } from './shared'
import { WATER_Y } from './shore'

/** Số điểm dọc thân mà shader dùng để uốn. */
const BENDS = 260
const data = new Float32Array(BENDS * 3 * 4)
/** Ba hàng: chỗ đứng, hướng về đầu, hướng lưng của từng điểm dọc thân. */
const spine = new DataTexture(data, BENDS, 3, RGBAFormat, FloatType)
spine.needsUpdate = true

/** Rồng đêm (YC-157): giáp xanh thép sẫm, viền sáng như trăng, mắt hổ phách. */
export const skin = {
  tSpine: { value: spine },
  uJaw: { value: 0 },
  /** Mí nhắm tới đâu, và nhịp phập phồng của bụng. */
  uLid: { value: 1 },
  uBreath: { value: 0 },
  /** Nổi giận: mắt sáng quắc, khe vảy hắt sáng từng đợt. */
  uRage: { value: 0 },
  /** Cả con to gấp mấy. */
  uSize: { value: SIZE },
  /** Màu người thắng, và mức nhuộm từ 0 tới 1. */
  uCrown: { value: new Color('#ffffff') },
  uCrowned: { value: 0 },
  /** Tay gác còn chống trên cát tới đâu; 0 là đi theo thân. */
  uPlant: { value: 1 },
  uBack: { value: new Color('#070f22') },
  uSide: { value: new Color('#1b4a7c') },
  uEdge: { value: new Color('#a4c8f0') },
  uBelly: { value: new Color('#41597f') },
  uTip: { value: new Color('#a9c0dc') },
  /** Hai tay buông xuống, vuốt chìa ra trước bao nhiêu (radian), lúc không chống trên cát. */
  uReach: { value: 0 },
  uArmAt: { value: new Vector3() },
  uArmAlong: { value: new Vector3() },
  uArmUp: { value: new Vector3() },
  /** Chân sau, radian: đưa tới trước, dang ngang bên gần và bên xa đảo. */
  uLegSwing: { value: 0 },
  uLegOut: { value: 0 },
  uLegFar: { value: 0 },
}

const extra = { tScale: { value: null as unknown } }
const [ahead, behind, along, up] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
type Lean = { x: number; z: number }
/** Chỗ và hướng của một điểm trên thân. Thân dựng đứng thì lưng không thể quay lên trời: `lean` là hướng lưng ngả về. */
function frame(place: (s: number, out: Point) => void, s: number, step: number, lean: Lean | null) {
  place(s - step, ahead)
  place(s + step, behind)
  along.subVectors(ahead, behind).normalize()
  up.set(lean?.x ?? 0, 1, lean?.z ?? 0)
  up.addScaledVector(along, -along.dot(up)).normalize()
  place(s, ahead)
}
/** Uốn thân theo `place`; `lean` chỉ áp cho quãng `s` nhỏ hơn `upTo`. */
export function bend(place: (s: number, out: Point) => void, lean: Lean | null = null, upTo = Infinity) {
  for (let i = 0; i < BENDS; i++) {
    const s = (i / (BENDS - 1)) * LENGTH
    frame(place, s, 0.12, s < upTo ? lean : null)
    ahead.toArray(data, i * 4)
    along.toArray(data, (BENDS + i) * 4)
    up.toArray(data, (2 * BENDS + i) * 4)
  }
  spine.needsUpdate = true
}
/** Chân sau: nằm thì bám mép cát, bơi thì duỗi ra, bay thì đạp nhịp nhàng. */
export function poseLegs(mode: string, time: number) {
  const resting = mode === 'rest'
  skin.uLegSwing.value = resting ? 0 : mode === 'flight' ? -0.5 + 0.35 * Math.sin(time * 3) : 0.5
  skin.uLegOut.value = resting ? 0.06 : 0.5
  skin.uLegFar.value = resting ? 1.3 : 0.5
}
/** Tay chống trên cát, không theo cổ khi rồng ngẩng đầu. */
export function plantArm() {
  frame(asleep, ARM.s, 0.5, null)
  along.setY(0).normalize()
  skin.uArmAt.value.copy(ahead)
  skin.uArmAlong.value.copy(along)
  skin.uArmUp.value.set(0, 1, 0)
}

const v3 = (a: readonly number[]) => `vec3(${a.map((n) => n.toFixed(4)).join(', ')})`
const EYE = [NAPE - EYE_AT[0] * HEAD, EYE_AT[1] * HEAD, EYE_AT[2] * HEAD]
const BEND_GLSL = (kind: Kind) => /* glsl */ `
attribute vec4 aTrait;
uniform sampler2D tSpine;
uniform float uJaw, uLid, uBreath, uSize, uPlant, uReach, uLegSwing, uLegOut, uLegFar;
bool hind() { return aTrait.z > 0.55 && aTrait.z < 0.7; }
uniform vec3 uArmAt, uArmAlong, uArmUp;
varying vec4 vTrait;
varying vec3 vWorld;
varying float vAlong, vUpward;
varying vec3 vLocal, vFlat;
vec3 spine(float s, int row) {
  float f = clamp(s / ${LENGTH.toFixed(3)}, 0.0, 1.0) * ${(BENDS - 1).toFixed(1)};
  int i = int(floor(f));
  return mix(texelFetch(tSpine, ivec2(i, row), 0).xyz, texelFetch(tSpine, ivec2(min(i + 1, ${BENDS - 1}), row), 0).xyz, fract(f));
}
vec2 openJaw(vec2 q) {
  float c = cos(uJaw * aTrait.y), s = -sin(uJaw * aTrait.y);
  return vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
}
// Mí mắt xoay từ trên đỉnh xuống trùm con ngươi.
vec3 blink(vec3 q) {
  ${kind === 'mouth' ? 'if (abs(aTrait.z) > 0.5) { float a = mix(-0.75, 1.2, uLid), c = cos(a), s = sin(a) * aTrait.z; q.yz = vec2(c * q.y - s * q.z, s * q.y + c * q.z); }' : ''}
  return q;
}
// Mỗi đỉnh bám vào quãng nào của thân: đầu, sừng cứng theo gáy; tay cứng theo vai, không vặn theo khúc cổ đang cuộn.
float along(float x) {
  ${kind === 'carved' ? `if (aTrait.z > 0.25) return hind() ? ${LEG.s.toFixed(3)} : ${ARM.s.toFixed(3)};` : ''}
  return mix(max(x, ${(NAPE * 0.9).toFixed(3)}), ${(NAPE * 0.9).toFixed(3)}, aTrait.x);
}
// Tay xoay quanh vai, hai bên lệch nhịp nhau.
vec2 reach(vec2 q) {
  float a = hind() ? uLegSwing : uReach * (aTrait.z > 0.75 ? 1.0 : 0.82), c = cos(a), s = sin(a);
  return vec2(c * q.x - s * q.y, s * q.x + c * q.y);
}
vec2 splay(vec2 q) { float e = aTrait.z < 0.62 ? 1.0 : -1.0, a = e > 0.0 ? uLegOut : -uLegFar, c = cos(a), s = sin(a); vec2 h = vec2(0.0, 0.3 * e); q -= h; return h + vec2(c * q.x - s * q.y, s * q.x + c * q.y); }
vec3 bend(vec3 p) {
  ${kind === 'carved' ? `vec3 planted = uArmAt + (uArmAlong * (${ARM.s.toFixed(3)} - p.x) + uArmUp * p.y + normalize(cross(uArmAlong, uArmUp)) * p.z) * uSize;
  if (aTrait.z > 0.25) { vec2 shoulder = vec2(hind() ? ${LEG.s.toFixed(3)} : ${ARM.s.toFixed(3)}, 0.03); p.xy = shoulder + reach(p.xy - shoulder); if (hind()) p.yz = splay(p.yz); }` : ''}
  ${kind === 'mouth' ? `vec3 eye = ${v3(EYE)} * vec3(1.0, 1.0, aTrait.z); if (abs(aTrait.z) > 0.5) p = eye + blink(p - eye);` : ''}
  vec2 hinge = vec2(${NAPE.toFixed(3)}, ${(-0.12 * HEAD).toFixed(3)});
  p.xy = hinge + openJaw(p.xy - hinge);
  p.yz *= 1.0 + 0.055 * uBreath * smoothstep(2.2, 5.0, p.x) * (1.0 - smoothstep(9.0, 15.0, p.x));
  float s = along(p.x);
  vec3 t = spine(s, 1), h = spine(s, 2);
  vec3 at = spine(s, 0) + (t * (s - p.x) + h * p.y + normalize(cross(t, h)) * p.z) * uSize;
  return ${kind === 'carved' ? 'mix(at, planted, step(0.75, aTrait.z) * uPlant)' : 'at'};
}
vec3 bendNormal(vec3 n) {
  ${kind === 'carved' ? 'if (aTrait.z > 0.75 && uPlant > 0.5) return normalize(-uArmAlong * n.x + uArmUp * n.y + cross(uArmAlong, uArmUp) * n.z);' : ''}
  ${kind === 'carved' ? 'if (aTrait.z > 0.25) { n.xy = reach(n.xy); if (hind()) { float e = aTrait.z < 0.62 ? 1.0 : -1.0, a = e > 0.0 ? uLegOut : -uLegFar, c = cos(a), s = sin(a); n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z); } }' : ''}
  n = blink(n);
  n.xy = openJaw(n.xy);
  float s = along(position.x);
  vec3 t = normalize(spine(s, 1)), h = normalize(spine(s, 2));
  return normalize(-t * n.x + h * n.y + cross(t, h) * n.z);
}`

const SKIN_GLSL = /* glsl */ `
varying vec4 vTrait;
varying vec3 vWorld;
varying float vAlong, vUpward;
varying vec3 vLocal, vFlat;
uniform sampler2D tScale;
uniform vec3 uBack, uSide, uEdge, uBelly, uTip, uCrown;
uniform float uTime, uRage, uLid, uCrowned;
${UNDERWATER_GLSL}
// Vảy nhỏ trên đầu và tay: áp cùng mẫu vảy của thân theo hướng mặt, mịn hơn hẳn.
vec3 plates() {
  vec3 w = pow(abs(vFlat), vec3(4.0)); w /= w.x + w.y + w.z;
  vec3 q = vLocal * 3.4;
  return texture2D(tScale, q.yz).rgb * w.x + texture2D(tScale, q.zx).rgb * w.y + texture2D(tScale, q.yx).rgb * w.z;
}
// Viền lạnh như ánh trăng hắt ở mép giáp; nổi giận thì khe vảy hắt sáng chạy dọc thân; thắng ván thì mang màu người thắng.
vec3 rim(vec3 n, vec3 view, float k, float gap) {
  float f = 1.0 - abs(dot(normalize(view), n));
  // Ánh vảy đổi dần từ lục lam sang tím dọc theo thân.
  vec3 cold = mix(mix(vec3(0.10, 0.52, 0.74), vec3(0.42, 0.26, 0.92), 0.5 + 0.5 * sin(vAlong * 0.55)), uCrown, uCrowned);
  float run = pow(0.5 + 0.5 * sin(vAlong * 1.3 + uTime * 7.0), 4.0);
  return cold * (k * (1.0 + 1.6 * uCrowned + 0.8 * uRage) * f * f * f + gap * (uRage * (0.1 + 0.9 * run) + 0.35 * uCrowned));
}`

export type Kind = 'body' | 'carved' | 'spikes' | 'mouth'
const PIECES: Record<Kind, readonly (readonly [string, string])[]> = {
  body: [
    ['map_fragment', /* glsl */ `vec3 m = texture2D(map, vMapUv).rgb;
      vec3 scales = mix(uSide, uBack, smoothstep(0.1, 0.95, vUpward + 0.2 * sin(vAlong * 1.7 + sin(vAlong * 0.6) * 2.0)));
      scales = mix(scales * (0.3 + 0.95 * m.b), uEdge, m.g * 0.34) * m.r;
      diffuseColor.rgb = mix(scales, uBelly * mix(0.45, 1.0, abs(sin(vMapUv.y * 5.655))), vTrait.z);`],
    ['normal_fragment_maps', 'vec3 smoothed = normal;\n#include <normal_fragment_maps>\nnormal = normalize(mix(normal, smoothed, vTrait.z));'],
    ['roughnessmap_fragment', 'float roughnessFactor = mix(mix(0.46, 0.3, m.g), 0.55, vTrait.z);'],
    ['metalnessmap_fragment', 'float metalnessFactor = 0.45 * (1.0 - vTrait.z);'],
    ['emissivemap_fragment', 'totalEmissiveRadiance += rim(normal, vViewPosition, 0.24, m.g * (1.0 - vTrait.z));'],
  ],
  carved: [
    // Màu đỉnh của phần nặn không phải màu: đỏ là chỗ thoáng (0 là khe), lục là sừng gai vuốt, lam là trong miệng.
    ['color_fragment', /* glsl */ `vec3 m = vColor.rgb;
      vec3 sc = plates();
      bool limb = vTrait.z > 0.25;
      vec2 onHead = vec2(${NAPE.toFixed(3)} - vLocal.x, vLocal.y) / ${HEAD.toFixed(3)};
      // Mõm và mày trơn như giáp, má và tay mới có vảy.
      float fine = (limb ? 0.9 : 0.75 * (1.0 - smoothstep(0.25, 0.6, onHead.x))) * (1.0 - m.g) * (1.0 - m.b);
      vec3 hide = mix(uSide, uBack, smoothstep(-0.1, 0.95, vUpward));
      hide = mix(hide * vec3(0.62, 0.68, 0.72), mix(hide * (0.3 + 1.0 * sc.b), uEdge, sc.g * 0.3) * mix(0.5, 1.0, sc.r), fine);
      float far = limb ? 0.35 + 0.65 * smoothstep(1.3, 1.9, abs((vTrait.z > 0.55 && vTrait.z < 0.7 ? ${LEG.s.toFixed(3)} : ${ARM.s.toFixed(3)}) - vLocal.x)) : smoothstep(0.45, 1.5, length(vec3(onHead - vec2(0.1, 0.15), vLocal.z / ${HEAD.toFixed(3)})));
      vec3 horn = mix(uBack * 1.3, uTip, far * far * far);
      diffuseColor.rgb = mix(mix(hide, horn, m.g), vec3(0.22, 0.02, 0.03), m.b) * mix(0.12, 1.0, m.r * m.r);`],
    ['normal_fragment_maps', /* glsl */ `#include <normal_fragment_maps>
      float lift = sc.b * mix(0.004, 0.013, fine) * (1.0 - m.g) * (1.0 - m.b);
      vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
      float det = dot(px, r1);
      normal = normalize(abs(det) * normal - sign(det) * (dFdx(lift) * r1 + dFdy(lift) * r2));`],
    ['roughnessmap_fragment', 'float roughnessFactor = mix(mix(0.5, 0.34, sc.g * fine), 0.38, m.g);'],
    ['metalnessmap_fragment', 'float metalnessFactor = 0.4 * (1.0 - m.b);'],
    ['emissivemap_fragment', 'totalEmissiveRadiance += rim(normal, vViewPosition, 0.3 * m.r * (1.0 - m.b), 0.5 * sc.g * fine);'],
  ],
  spikes: [['emissivemap_fragment', 'totalEmissiveRadiance += rim(normal, vViewPosition, 0.14, 0.0);']],
  mouth: [['emissivemap_fragment', 'if (vTrait.w > 0.01) totalEmissiveRadiance += vec3(1.0, 0.40, 0.05) * smoothstep(0.2, 0.75, vColor.r) * vTrait.w * (0.45 + 0.75 * uRage);']],
}

export function skinMaterial(kind: Kind): MeshStandardMaterial {
  const material =
    kind === 'body'
      ? new MeshStandardMaterial({ map: texture('vay_m'), normalMap: texture('vay_n'), normalScale: new Vector2(1.35, 1.35) })
      : kind === 'carved'
        ? new MeshStandardMaterial({ vertexColors: true })
        : new MeshStandardMaterial({ vertexColors: true, roughness: kind === 'spikes' ? 0.4 : 0.24, metalness: kind === 'spikes' ? 0.45 : 0, side: kind === 'spikes' ? 2 : 0 })
  // Lặn sâu thì tan vào màu nước, không thành mảng sẫm trên nền biển nông.
  material.transparent = true
  material.defines = { ...material.defines, FIXED: 1 }
  material.forceSinglePass = true
  material.onBeforeCompile = (shader) => {
    extra.tScale.value = texture('vay_m')
    Object.assign(shader.uniforms, shared, skin, extra)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${BEND_GLSL(kind)}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = bendNormal(normal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = bend(position);\nvTrait = aTrait;\nvWorld = transformed;\nvAlong = position.x;\nvLocal = position;\nvFlat = normal;\nvUpward = normal.y;')
    shader.fragmentShader = PIECES[kind]
      .reduce((code, [name, piece]) => code.replace(`#include <${name}>`, piece), shader.fragmentShader)
      .replace('#include <common>', `#include <common>\n${SKIN_GLSL}`)
      .replace('#include <tonemapping_fragment>', `gl_FragColor.rgb = underwater(gl_FragColor.rgb, vWorld);\ngl_FragColor.a = 1.0 - smoothstep(0.7, 2.1, ${WATER_Y.toFixed(2)} - vWorld.y);\n#include <tonemapping_fragment>`)
  }
  material.customProgramCacheKey = () => `dragon-${kind}`
  return material
}

/** Bóng đổ phải uốn theo thân. */
export function shadowMaterial(kind: Kind) {
  const material = new MeshDepthMaterial({ side: 2 })
  material.defines = { FIXED: 1 }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, skin)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${BEND_GLSL(kind)}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = bend(position);')
  }
  material.customProgramCacheKey = () => `dragon-shadow-${kind}`
  return material
}
