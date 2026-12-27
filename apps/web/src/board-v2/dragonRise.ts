import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Points,
  ShaderMaterial, Sprite, SpriteMaterial, TubeGeometry, Vector3, CatmullRomCurve3, type IUniform,
} from 'three'
import { CLIMB, DIVE, EMERGE, PLUNGE, SLAP, SPLASH, SWIRL } from '../board/lake'
import { type Swim } from './dragonSwim'
import { shared } from './shared'
import { smooth } from './shore'

/** Quanh con rồng lúc trồi lên giữa hồ (DY-37): nước xoáy, cột nước nổ tung, sóng xung kích, sấm chớp, quầng sáng tím. */

const { sin, cos, exp, min, max, random, PI } = Math

const SPRAY = 900
const CHURN = 320
/** Mặt nước hồ. */
const SURFACE = -0.04

/** Uniform của nước nổ: cảnh giữa hồ và cảnh dìm đảo dùng chung, không diễn cùng lúc. */
export const own = {
  uWhirl: { value: 0 },
  uPixels: { value: 60 },
  /** Lần nổ nước gần nhất: được bao lâu, mạnh cỡ nào. */
  uBoom: { value: 99 },
  uPower: { value: 0 },
  /** 0: nước vọt thẳng lên thành cột; 1: toé ra quanh miệng hố thành vương miện, như vật nặng rơi xuống. */
  uCrown: { value: 0 },
  /** Thân đang trườn qua mặt nước nhanh cỡ nào: nước sôi lên quanh thân. */
  uChurn: { value: 0 },
  uShock: { value: 0 },
  /** Nổ ở đâu trên mặt hồ. */
  uHole: { value: new Vector3() },
}
const uniforms: Record<string, IUniform> = { ...shared, ...own }
const OUTPUT = '#include <tonemapping_fragment>\n#include <colorspace_fragment>'

/** Mặt hồ xoáy: vệt bọt cuộn vào tâm, giữa sâu hun hút, đáy hắt ánh tím. */
function whirl(): Mesh {
  const mesh = new Mesh(
    new CircleGeometry(2.26, 64).rotateX(-PI / 2),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
      varying vec2 vAt;
      uniform sampler2D tFoam;
      uniform float uTime, uWhirl, uBoom, uPower, uCrown, uChurn;
      uniform vec3 uHole;
      void main() {
        float r = length(vAt), a = atan(vAt.y, vAt.x);
        float turn = a + 2.6 * log(r + 0.25) + uTime * 3.4;
        float n = texture2D(tFoam, vAt * 0.42 + vec2(cos(uTime * 0.7), sin(uTime * 0.7)) * 0.2).g;
        float arms = smoothstep(0.35, 1.0, 0.5 + 0.5 * sin(turn * 3.0 + n * 3.5)) * smoothstep(0.15, 0.7, r) * (0.4 + 0.8 * n);
        float near = length(vAt - uHole.xz);
        float churn = smoothstep(1.15, 0.45, near + (n - 0.5) * 0.7) * smoothstep(0.0, 0.1, uBoom) * uPower;
        // Vòng sóng lan từ chỗ rồng phá nước.
        float ring = smoothstep(0.32, 0.0, abs(near - uBoom * 3.2)) * exp(-uBoom * 1.6) * uPower;
        // Nước đen dạt ra quanh thân, viền bọt trắng; rồi các vòng sóng đuổi nhau ra bờ.
        ring = max(ring, uChurn * smoothstep(0.3, 0.0, abs(near - 0.72 - 0.22 * (n - 0.5))));
        ring = max(ring, 0.6 * uCrown * uPower * exp(-uBoom * 0.9) * pow(0.5 + 0.5 * sin(near * 9.0 - uBoom * 13.0), 3.0) * smoothstep(0.0, 0.5, uBoom * 2.6 - near));
        float foam = clamp(max(arms * 0.85, churn) + ring, 0.0, 1.0);
        vec3 white = vec3(0.75, 1.0, 1.15);
        vec3 deep = mix(vec3(0.012, 0.0, 0.05), vec3(0.02, 0.10, 0.16), smoothstep(0.2, 2.0, r));
        vec3 glow = mix(vec3(0.42, 0.10, 1.25), vec3(0.05, 0.75, 0.85), smoothstep(0.3, 1.9, r)) * (0.25 + 0.5 * exp(-r * 1.3)) * (0.75 + 0.25 * sin(uTime * 9.0));
        gl_FragColor = vec4(mix(deep + glow, white, foam), uWhirl * smoothstep(2.26, 2.0, r) * mix(0.86, 1.0, foam));
        ${OUTPUT}
      }`,
    }),
  )
  mesh.position.y = SURFACE
  mesh.renderOrder = 6
  return mesh
}

/** Cột nước nổ tung lúc rồng phá mặt hồ: một phần vọt thẳng lên, phần còn lại toé ra thành vương miện. */
export function blast(): Points {
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array(SPRAY * 3), 3))
  shape.setAttribute('aRandom', new BufferAttribute(Float32Array.from({ length: SPRAY * 4 }, random), 4))
  const points = new Points(
    shape,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: /* glsl */ `
      attribute vec4 aRandom;
      uniform float uPixels, uBoom, uPower, uCrown;
      uniform vec3 uHole;
      varying float vFade, vTint;
      void main() {
        float a = aRandom.x * 6.283, up = step(mix(0.45, 0.8, uCrown), aRandom.w);
        float t = max(0.0, uBoom - 0.22 * aRandom.z * up);
        float out_ = mix(1.3 + 1.7 * aRandom.y, 0.25 + 0.75 * aRandom.y, up);
        float high = mix(3.0 + 2.6 * aRandom.z, 5.5 + 5.0 * aRandom.y * aRandom.z + 1.5 * aRandom.z, up) * sqrt(uPower) * mix(1.0, 0.85, uCrown);
        // Vương miện: toé rộng hơn cột nước, và thành từng tia.
        out_ *= mix(1.0, 1.25 + 0.35 * sin(a * 9.0), uCrown * (1.0 - up));
        vec3 p = uHole + vec3(cos(a), 0.0, sin(a)) * (0.45 + out_ * t) + vec3(0.0, high * t - 4.6 * t * t, 0.0);
        vFade = uPower * step(0.0, p.y) * step(0.001, t) * smoothstep(2.4, 1.2, t) * 0.8;
        vTint = aRandom.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        gl_PointSize = uPixels * (0.05 + 0.17 * aRandom.z * aRandom.z * aRandom.z + 0.03 * t) * step(0.01, vFade);
      }`,
      fragmentShader: /* glsl */ `
      varying float vFade, vTint;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = dot(c, c) * 4.0;
        if (r > 1.0) discard;
        // Sáng hơn trời đang tối: nước bắt ánh chớp và ánh tím của rồng.
        gl_FragColor = vec4(mix(vec3(0.75, 1.55, 1.9), vec3(1.7, 1.6, 2.2), vTint), vFade * (1.0 - r * r));
        ${OUTPUT}
      }`,
    }),
  )
  points.frustumCulled = false
  points.renderOrder = 8
  return points
}

/** Nước sôi quanh thân lúc nó trườn qua mặt hồ: bắn lên liên tục cho tới khi chót đuôi khuất. */
function churn(): Points {
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array(CHURN * 3), 3))
  shape.setAttribute('aRandom', new BufferAttribute(Float32Array.from({ length: CHURN * 4 }, random), 4))
  const points = new Points(
    shape,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: /* glsl */ `
      attribute vec4 aRandom;
      uniform float uPixels, uTime, uChurn;
      uniform vec3 uHole;
      varying float vFade;
      void main() {
        float k = fract(uTime * (1.2 + 0.7 * aRandom.w) + aRandom.x), a = aRandom.y * 6.283 + uTime * 0.7;
        float high = (2.0 + 2.4 * aRandom.z * aRandom.w) * uChurn;
        vec3 p = uHole + vec3(cos(a), 0.0, sin(a)) * (0.5 + (0.35 + 0.75 * aRandom.z) * k) + vec3(0.0, high * k - 3.4 * k * k, 0.0);
        vFade = uChurn * step(0.0, p.y) * (1.0 - k) * 0.7;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        gl_PointSize = uPixels * (0.07 + 0.16 * aRandom.w * aRandom.w + 0.12 * k) * step(0.01, vFade);
      }`,
      fragmentShader: /* glsl */ `
      varying float vFade;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = dot(c, c) * 4.0;
        if (r > 1.0) discard;
        gl_FragColor = vec4(0.85, 1.35, 1.6, vFade * (1.0 - r));
        ${OUTPUT}
      }`,
    }),
  )
  points.frustumCulled = false
  points.renderOrder = 8
  return points
}

/** Sóng xung kích: vòng sáng quét từ hồ ra khắp đảo. */
export function shock(): Mesh {
  const mesh = new Mesh(
    new PlaneGeometry(26, 26).rotateX(-PI / 2),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms,
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
      varying vec2 vAt;
      uniform float uBoom, uShock;
      void main() {
        float r = length(vAt), at = 1.5 + 11.0 * (1.0 - exp(-uBoom * 1.9));
        float ring = smoothstep(0.22, 0.0, abs(r - at)) + 0.45 * smoothstep(2.2, 0.0, at - r) * step(r, at);
        float a = ring * uShock * exp(-uBoom * 2.1) * step(2.2, r);
        if (a < 0.004) discard;
        gl_FragColor = vec4(mix(vec3(0.35, 0.85, 1.2), vec3(0.62, 0.35, 1.35), smoothstep(2.0, 9.0, r)) * a, 1.0);
        ${OUTPUT}
      }`,
    }),
  )
  mesh.position.y = 0.2
  mesh.renderOrder = 7
  return mesh
}

/** Một tia sét gãy khúc từ trời xuống, có nhánh; lõi trắng, vỏ tím. */
export function bolt(x: number, z: number): Group {
  const line = (from: Vector3, to: Vector3, rough: number, steps: number) =>
    new CatmullRomCurve3(
      Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps
        const p = from.clone().lerp(to, t)
        if (i > 0 && i < steps) p.add(new Vector3(random() - 0.5, (random() - 0.5) * 0.4, random() - 0.5).multiplyScalar(rough))
        return p
      }),
      false,
      'catmullrom',
      0.02,
    )
  const [sky, ground] = [new Vector3(x * 0.75, 13, z - 1), new Vector3(x, 0, z)]
  const main = line(sky, ground, 1.5, 12)
  const branches = [0.35, 0.55, 0.72].map((t) => {
    const from = main.getPoint(t)
    return line(from, from.clone().add(new Vector3((random() - 0.5) * 4, -1.8 - random() * 1.5, (random() - 0.5) * 2)), 0.7, 5)
  })
  const core = new MeshBasicMaterial({ color: new Color(3.2, 3, 4), toneMapped: false, transparent: true })
  const shell = new MeshBasicMaterial({ color: new Color(0.55, 0.3, 1.5), toneMapped: false, transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false })
  const group = new Group()
  for (const [path, wide] of [[main, 1], ...branches.map((b) => [b, 0.55] as const)] as const) {
    group.add(new Mesh(new TubeGeometry(path, 60, 0.035 * wide, 5), core), new Mesh(new TubeGeometry(path, 60, 0.15 * wide, 6), shell))
  }
  group.visible = false
  return group
}

function halo(): Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const g = canvas.getContext('2d')!
  const light = g.createRadialGradient(64, 64, 2, 64, 64, 64)
  light.addColorStop(0, 'rgba(190,140,255,.75)')
  light.addColorStop(0.35, 'rgba(110,70,235,.34)')
  light.addColorStop(0.7, 'rgba(30,120,170,.1)')
  light.addColorStop(1, 'rgba(20,60,120,0)')
  g.fillStyle = light
  g.fillRect(0, 0, 128, 128)
  const sprite = new Sprite(new SpriteMaterial({ map: new CanvasTexture(canvas), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }))
  // Sau lưng rồng: vẽ trước con rồng, không che gì.
  sprite.renderOrder = 2
  sprite.position.set(-0.5, 2.6, -1.8)
  sprite.scale.setScalar(10.5)
  return sprite
}

/** Sét đánh lúc nào kể từ lúc phá nước, tia thứ mấy. Cả màn ba lần, không quá hai lần mỗi giây: chớp dồn dập dễ làm người chơi khó chịu. */
const STRIKES = [[0, 0], [CLIMB * 0.75, 1], [CLIMB + 0.45, 2]] as const
/** Loé lên rồi tắt dần, không nháy. */
const flicker = (t: number) => (t < 0 || t > 0.32 ? 0 : 1 - t / 0.32)

export function createRise() {
  const group = new Group()
  const [pool, water, boil, wave, glow] = [whirl(), blast(), churn(), shock(), halo()]
  const bolts = [bolt(-4.4, -3.4), bolt(4.6, -2.6), bolt(-1.2, -5.2)]
  group.add(pool, water, boil, wave, glow, ...bolts)
  group.visible = false
  /** `dark`: trời tối tới đâu; `flash`: chớp sáng tới đâu; `quake`: màn hình rung cỡ nào. */
  const state = { dark: 0, flash: 0, quake: 0 }
  /** Lao xuống được mấy giây, đếm tiếp cả khi rồng đã rời hồ. */
  let last = -Infinity
  /** Đang đứng chờ cả bàn góp cống tới đâu, 0 tới 1. */
  let waiting = 0

  return {
    group,
    state,
    update(dt: number, swim: Swim, pixels: number) {
      const { lake, clear, fall } = swim.state
      const on = clear > 0
      group.visible = on
      // Rồng luồn xuống dưới đảo: đảo rung mỗi lúc một mạnh, tới lúc nước nổ thì thôi.
      const tremor = lake < EMERGE ? 0.5 * smooth(0.15, DIVE, lake) : 0
      Object.assign(state, { dark: 0, flash: 0, quake: tremor })
      if (!on) {
        last = -Infinity
        waiting = 0
        return
      }
      // Lặn xong rồi, đĩa đang nổi lên: mặt hồ còn sóng sánh theo cú quật đuôi.
      const over = lake === Infinity
      if (!over) last = fall
      else last += dt
      const t = over ? 99 : lake
      const rise = t - EMERGE
      const dive = last - SPLASH
      const slap = last - SLAP
      waiting += ((fall === -Infinity && rise > CLIMB + 1 && !over ? 1 : 0) - waiting) * min(1, dt * 2)
      own.uPixels.value = pixels
      own.uWhirl.value = smooth(0, 1, clear)
      const second = dive > 0
      own.uBoom.value = slap > 0 ? slap : second ? dive : rise > 0 ? rise : 99
      own.uPower.value = slap > 0 ? 0.42 : second ? 0.85 : rise > 0 ? 1 : 0
      own.uCrown.value = second ? 1 : 0
      own.uShock.value = second ? 0 : 1
      own.uChurn.value = second ? smooth(0, 0.12, dive) * (1 - 0.35 * smooth(0.3, 1.2, dive)) * (1 - smooth(-0.35, 0.05, slap)) : smooth(0.1, 0.3, rise) * (1 - smooth(CLIMB * 0.6, CLIMB, rise))
      boil.visible = own.uChurn.value > 0.01
      // Tan hết rồi thì thôi vẽ: hai thứ này phủ gần kín màn hình.
      water.visible = own.uBoom.value < 2.5
      wave.visible = !second && own.uBoom.value < 2.6
      // Lần đầu phá nước ở chỗ thân đang trồi lên, lần sau ở chỗ rồng lao xuống.
      if (second) own.uHole.value.set(swim.entry().x, 0, swim.entry().z)
      else {
        swim.place(rise > 0.25 ? 14 : 0, own.uHole.value)
        own.uHole.value.y = 0
      }

      STRIKES.forEach(([at]) => (state.flash = max(state.flash, flicker(rise - at))))
      bolts.forEach((b, i) => (b.visible = STRIKES.some(([at, which]) => which === i && flicker(rise - at) > 0.12)))
      // Đứng chờ góp cống thì trời sáng lại một chút cho dễ đọc bảng.
      state.dark = smooth(SWIRL, EMERGE, t) * (1 - smooth(0.1, PLUNGE - SPLASH, dive)) * smooth(0, 0.6, clear) * (1 - 0.45 * waiting)
      state.quake = max(tremor, rise > 0 ? exp(-rise * 2.4) : 0, clear === 1 ? 0.35 * max(0, swim.state.jaw - 0.15) : 0, second ? 0.6 * exp(-dive * 3.2) : 0, slap > 0 ? 0.25 * exp(-slap * 5) : 0)
      const material = glow.material as SpriteMaterial
      material.opacity = 0.85 * state.dark * smooth(0, 0.5, rise) * (0.85 + 0.15 * sin(t * 7)) + 0.5 * state.flash
      glow.position.x = -0.5 + 0.2 * cos(t)
    },
  }
}
