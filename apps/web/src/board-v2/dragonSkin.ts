import { Color, DataTexture, FloatType, MeshStandardMaterial, RGBAFormat, Vector2, Vector3 } from 'three'
import { HEAD, NAPE } from './dragonShape'
import { LENGTH, type Point } from './dragonSwim'
import { UNDERWATER_GLSL, shared, texture } from './shared'
import { WATER_Y } from './shore'

/** Số điểm dọc thân mà shader dùng để uốn. */
const BENDS = 200

const data = new Float32Array(BENDS * 3 * 4)
/** Ba hàng: chỗ đứng, hướng về đầu, hướng lưng của từng điểm dọc thân. */
const spine = new DataTexture(data, BENDS, 3, RGBAFormat, FloatType)
spine.needsUpdate = true

/** Màu "ma mị long vương": vảy đen, viền tím xanh, sừng vàng cũ, ánh tím ngả ngọc. */
export const skin = {
  tSpine: { value: spine },
  uJaw: { value: 0.1 },
  uBack: { value: new Color('#030307') },
  uSide: { value: new Color('#0d0a1c') },
  uEdge: { value: new Color('#4a4f86') },
  uBelly: { value: new Color('#2f2c46') },
  /** Màu người thắng, và mức nhuộm từ 0 tới 1. */
  uCrown: { value: new Color('#ffffff') },
  uCrowned: { value: 0 },
  /** Nổi giận: vảy rực lên từng đợt, mắt sáng quắc (DY-37). */
  uRage: { value: 0 },
  /** Cả con to gấp mấy, và luồng sáng dọc thân đã chạy tới đâu. */
  uSize: { value: 1 },
  uFlow: { value: 0 },
}

const ahead = new Vector3()
const behind = new Vector3()
const along = new Vector3()
const up = new Vector3()

/**
 * Uốn thân theo `place`: chỗ của thân ở quãng `s`. Thân dựng đứng thì lưng không thể quay lên trời: `lean` là hướng rồng nhìn,
 * lưng ngả về phía ngược lại.
 */
export function bend(place: (s: number, out: Point) => void, lean: { x: number; z: number } | null = null) {
  for (let i = 0; i < BENDS; i++) {
    const s = (i / (BENDS - 1)) * LENGTH
    place(s - 0.12, ahead)
    place(s + 0.12, behind)
    along.subVectors(ahead, behind).normalize()
    up.set(lean ? -0.4 * lean.x : 0, 1, lean ? -0.4 * lean.z : 0)
    up.addScaledVector(along, -along.dot(up)).normalize()
    place(s, ahead)
    ahead.toArray(data, i * 4)
    along.toArray(data, (BENDS + i) * 4)
    up.toArray(data, (2 * BENDS + i) * 4)
  }
  spine.needsUpdate = true
}

const NECK = (NAPE * 0.9).toFixed(3)
const BEND_GLSL = /* glsl */ `
attribute vec4 aTrait;
uniform sampler2D tSpine;
uniform float uJaw, uTime, uSize;
varying vec4 vTrait;
varying vec3 vWorld;
varying float vAlong, vUpward;
vec3 spine(float s, int row) {
  float f = clamp(s / ${LENGTH.toFixed(2)}, 0.0, 1.0) * ${(BENDS - 1).toFixed(1)};
  int i = int(floor(f));
  return mix(texelFetch(tSpine, ivec2(i, row), 0).xyz, texelFetch(tSpine, ivec2(min(i + 1, ${BENDS - 1}), row), 0).xyz, fract(f));
}
vec2 openJaw(vec2 q) {
  float c = cos(uJaw * aTrait.y), s = -sin(uJaw * aTrait.y);
  return vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
}
vec3 bend(vec3 p) {
  vec2 hinge = vec2(${NAPE.toFixed(3)}, ${(-0.12 * HEAD).toFixed(3)});
  p.xy = hinge + openJaw(p.xy - hinge);
  p.yz += aTrait.x * vec2(sin(uTime * 2.6 - p.x * 2.2 + p.z * 3.0), cos(uTime * 2.1 - p.x * 1.7 + p.y * 4.0)) * vec2(0.55, 0.6);
  // Gáy và đầu cứng: đi thẳng theo hướng của gáy.
  float s = max(p.x, ${NECK});
  vec3 t = spine(s, 1), h = spine(s, 2);
  return spine(s, 0) + (t * (s - p.x) + h * p.y + normalize(cross(t, h)) * p.z) * uSize;
}
vec3 bendNormal(vec3 n) {
  n.xy = openJaw(n.xy);
  float s = max(position.x, ${NECK});
  vec3 t = normalize(spine(s, 1)), h = normalize(spine(s, 2));
  return normalize(-t * n.x + h * n.y + cross(t, h) * n.z);
}`

const SKIN_GLSL = /* glsl */ `
varying vec4 vTrait;
varying vec3 vWorld;
varying float vAlong, vUpward;
uniform vec3 uBack, uSide, uEdge, uBelly, uCrown;
uniform float uTime, uCrowned, uRage, uFlow;
${UNDERWATER_GLSL}
// Ánh tím chuyển ngọc theo góc nhìn, và một luồng sáng chạy dọc thân.
vec3 sheen(vec3 n, vec3 view, float s, float gap) {
  float f = 1.0 - abs(dot(normalize(view), n));
  vec3 c = mix(vec3(0.34, 0.05, 0.95), vec3(0.02, 0.72, 0.62), smoothstep(0.25, 0.85, f + 0.28 * sin(s * 1.1 + 0.6)));
  c = mix(c, uCrown * 0.75, uCrowned);
  float run = pow(0.5 + 0.5 * sin(s * 0.75 - uFlow), 10.0);
  return c * (0.5 * f * f * f + gap * (0.09 + 1.5 * run + uRage * (0.35 + 2.4 * pow(0.5 + 0.5 * sin(s * 1.3 + uTime * 9.0), 4.0)))) * (1.0 + 0.3 * uCrowned + 0.9 * uRage);
}`

type Kind = 'body' | 'carved' | 'hair' | 'mouth'

/** Đoạn thay vào shader của three cho từng phần. */
const PIECES: Record<Kind, readonly (readonly [string, string])[]> = {
  body: [
    [
      'map_fragment',
      /* glsl */ `vec3 m = texture2D(map, vMapUv).rgb;
      vec3 scales = mix(uSide, uBack, smoothstep(0.15, 0.95, vUpward + 0.18 * (0.5 + 0.5 * sin(vAlong * 1.7 + sin(vAlong * 0.6) * 2.0))));
      scales = mix(scales * (0.35 + 0.8 * m.b), mix(uEdge, uCrown * 0.4, uCrowned), m.g * mix(0.55, 0.4, uCrowned)) * m.r;
      diffuseColor.rgb = mix(scales, uBelly * mix(0.55, 1.0, abs(sin(vMapUv.y * 5.655))), vTrait.z);`,
    ],
    ['normal_fragment_maps', 'vec3 smoothed = normal;\n#include <normal_fragment_maps>\nnormal = normalize(mix(normal, smoothed, vTrait.z));'],
    ['roughnessmap_fragment', 'float roughnessFactor = mix(mix(0.36, 0.22, m.g), 0.5, vTrait.z);'],
    ['metalnessmap_fragment', 'float metalnessFactor = 0.6 * (1.0 - vTrait.z);'],
    ['emissivemap_fragment', 'totalEmissiveRadiance += sheen(normal, vViewPosition, vAlong, m.g * (1.0 - vTrait.z));'],
  ],
  carved: [
    [
      'map_fragment',
      /* glsl */ `vec3 m = texture2D(map, vMapUv).rgb;
      float open = m.r * m.r;
      vec3 hide = mix(mix(uSide, uBack, smoothstep(0.35, 1.0, vUpward)), uBelly, smoothstep(-0.35, -0.8, vUpward) * 0.7);
      hide = mix(hide * 0.55, mix(hide, uEdge, 0.22), open);
      vec3 horn = mix(vec3(0.05, 0.025, 0.01), vec3(0.50, 0.33, 0.12), open);
      diffuseColor.rgb = mix(mix(hide, horn, m.g), vec3(0.36, 0.03, 0.03), m.b) * mix(0.45, 1.0, m.r);`,
    ],
    ['roughnessmap_fragment', 'float roughnessFactor = mix(0.38, 0.45, m.g);'],
    ['metalnessmap_fragment', 'float metalnessFactor = 0.6 * (1.0 - max(m.g, m.b));'],
    ['emissivemap_fragment', 'totalEmissiveRadiance += sheen(normal, vViewPosition, vAlong, (1.0 - m.r) * 0.55 * (1.0 - m.b) * (1.0 - m.g));'],
  ],
  // Bờm khói: gốc đen tím, ngọn phát sáng.
  hair: [
    ['color_fragment', '#include <color_fragment>\nfloat tip = smoothstep(0.02, 0.42, diffuseColor.g);\ndiffuseColor.rgb = mix(vec3(0.022, 0.008, 0.06), mix(vec3(0.20, 0.07, 0.55), uCrown * 0.5, uCrowned), tip);'],
    ['emissivemap_fragment', 'totalEmissiveRadiance += mix(mix(vec3(0.10, 0.01, 0.34), vec3(0.06, 0.62, 0.70), smoothstep(0.55, 1.0, tip)), uCrown, uCrowned) * tip * tip * 0.9;'],
  ],
  mouth: [
    ['color_fragment', '#include <color_fragment>\nif (diffuseColor.b > 0.3 && vTrait.w > 0.001) diffuseColor.rgb *= vec3(0.03, 0.10, 0.10);'],
    ['emissivemap_fragment', 'if (vTrait.w > 0.01) totalEmissiveRadiance += vec3(0.05, 1.0, 0.72) * smoothstep(0.02, 0.45, vColor.g) * (1.0 - smoothstep(0.2, 0.5, vColor.b)) * vTrait.w * (1.15 + 2.6 * uRage);'],
  ],
}

function skinMaterial(kind: Kind): MeshStandardMaterial {
  const material =
    kind === 'body'
      ? new MeshStandardMaterial({ map: texture('vay_m'), normalMap: texture('vay_n'), normalScale: new Vector2(1.3, 1.3) })
      : kind === 'carved'
        ? new MeshStandardMaterial({ map: texture('rong_m'), normalMap: texture('rong_n'), normalScale: new Vector2(-1.2, 1.2) })
        : new MeshStandardMaterial({ vertexColors: true, roughness: kind === 'hair' ? 0.55 : 0.22, side: kind === 'hair' ? 2 : 0 })
  // Lặn sâu thì tan vào màu nước, không thành mảng sẫm trên nền biển nông.
  material.transparent = true
  material.forceSinglePass = true
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, skin)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${BEND_GLSL}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = bendNormal(normal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = bend(position);\nvTrait = aTrait;\nvWorld = transformed;\nvAlong = position.x;\nvUpward = normal.y;')
    shader.fragmentShader = PIECES[kind]
      .reduce((code, [name, piece]) => code.replace(`#include <${name}>`, piece), shader.fragmentShader)
      .replace('#include <common>', `#include <common>\n${SKIN_GLSL}`)
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = underwater(gl_FragColor.rgb, vWorld);\ngl_FragColor.a = 1.0 - smoothstep(0.7, 2.1, UNDER - vWorld.y);\n#include <tonemapping_fragment>'.replace('UNDER', WATER_Y.toFixed(2)))
  }
  material.customProgramCacheKey = () => `dragon-${kind}`
  return material
}

export const dragonSkins = () => ({ body: skinMaterial('body'), carved: skinMaterial('carved'), hair: skinMaterial('hair'), mouth: skinMaterial('mouth') })
