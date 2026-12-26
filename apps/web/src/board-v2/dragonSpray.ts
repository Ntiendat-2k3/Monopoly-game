import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, Group, InstancedBufferGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, Points,
  ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, Vector3, Vector4, type IUniform,
} from 'three'
import { EMERGE } from '../board/lake'
import { LENGTH, girth, type Point, type Swim } from './dragonSwim'
import { shared } from './shared'
import { SHORE_GLSL, WATER_Y, mix, smooth } from './shore'

/** Bọt, nước bắn, nước phun, sương tím, viên ngọc và tiền vỡ ra từ ngọc: mọi thứ quanh con rồng (CN-32). */

const { sin, cos, min, max, hypot, random } = Math

/** Nhiều nhất chừng này chỗ thân xuyên mặt nước; mỗi chỗ bấy nhiêu giọt. */
const SLOTS = 14
const DROPS = 34
const JET = 1100
const MIST = 80
const COINS = 46
const RAIN = 760
const DRIPS = 110
/** Nhiều nhất sáu nhà cùng góp cống, mỗi nhà bay ra chừng này đồng. */
const PAYERS = 6
const PAID = 20
/** Tiền góp bay tới miệng rồng trong bao lâu, giây. */
const PAY_SECONDS = 1.6

const own = {
  /** Chỗ thân xuyên mặt nước: x, z, hướng đi x, z; và mạnh tới đâu. */
  uCross: { value: Array.from({ length: SLOTS }, () => new Vector4()) },
  uForce: { value: new Array<number>(SLOTS).fill(0) },
  /** Một đơn vị của cảnh dài mấy điểm ảnh, để tính cỡ hạt. */
  uPixels: { value: 60 },
  uMouth: { value: new Vector3() },
  uAim: { value: new Vector3(1, 0, 0) },
  uJet: { value: 0 },
  uRain: { value: 0 },
  /** 1: phun thẳng lên rồi xoè ra như đài phun, lúc rồng ở giữa hồ. */
  uGush: { value: 0 },
  uTile: { value: new Vector3() },
  /** Tiền văng ra được bao lâu, giây; âm là chưa. */
  uBurst: { value: -1 },
  /** Tiền góp bay từ những chỗ nào (`w` = 0 là không có), bay được bao lâu. */
  uFrom: { value: Array.from({ length: PAYERS }, () => new Vector4()) },
  uPaid: { value: 99 },
}
const uniforms: Record<string, IUniform> = { ...shared, ...own }

const OUTPUT = '#include <tonemapping_fragment>\n#include <colorspace_fragment>'
const SURFACE = WATER_Y.toFixed(2)

/** Hạt có số ngẫu nhiên `aRandom`; `slot` thì mỗi hạt thuộc một chỗ thân xuyên nước. */
function particles(count: number, vertexShader: string, fragmentShader: string, slot = false): Points {
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3))
  shape.setAttribute('aRandom', new BufferAttribute(Float32Array.from({ length: count * 4 }, random), 4))
  if (slot) shape.setAttribute('aSlot', new BufferAttribute(Float32Array.from({ length: count }, (_, i) => i % SLOTS), 1))
  const points = new Points(shape, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms, vertexShader, fragmentShader }))
  points.frustumCulled = false
  points.renderOrder = 8
  return points
}

const WATER_DROP = /* glsl */ `
varying float vFade;
uniform vec3 uSunLight;
uniform float uGush;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = dot(c, c) * 4.0;
  if (r > 1.0) discard;
  gl_FragColor = vec4(mix(uSunLight * 0.3 + 0.2, vec3(0.7, 1.5, 1.8), uGush), vFade * (1.0 - r));
  ${OUTPUT}
}`

/** Nước bắn chỗ thân xuyên mặt nước. */
const drops = () =>
  particles(
    SLOTS * DROPS,
    /* glsl */ `
    attribute vec4 aRandom;
    attribute float aSlot;
    uniform vec4 uCross[${SLOTS}];
    uniform float uForce[${SLOTS}];
    uniform float uTime, uPixels;
    varying float vFade;
    void main() {
      vec4 cross = uCross[int(aSlot)];
      float force = uForce[int(aSlot)];
      float k = fract(uTime * (0.75 + aRandom.w * 0.5) + aRandom.x);
      float a = aRandom.y * 6.283;
      vec2 d = vec2(cos(a), sin(a));
      vec2 p = cross.xy + d * 0.42 + (d * (0.35 + 0.5 * aRandom.z) - cross.zw * 0.35) * k;
      float y = ${SURFACE} + (1.0 + 1.5 * aRandom.z) * force * k - 2.3 * k * k;
      vFade = 0.75 * force * (1.0 - k) * step(${SURFACE}, y);
      gl_Position = projectionMatrix * viewMatrix * vec4(p.x, y, p.y, 1.0);
      gl_PointSize = uPixels * (0.05 + 0.08 * aRandom.w) * step(0.01, force);
    }`,
    WATER_DROP,
    true,
  )

/** Rồng phun nước. */
const jet = () =>
  particles(
    JET,
    /* glsl */ `
    attribute vec4 aRandom;
    uniform float uTime, uPixels, uJet, uGush;
    uniform vec3 uMouth, uAim;
    varying float vFade;
    void main() {
      float k = fract(uTime * 0.8 + aRandom.x);
      vec3 l = (aRandom.yzw - 0.5) * vec3(0.55, 0.4, 0.55);
      vec3 p = uMouth + (uAim * 4.6 + l * 1.6) * k + l * 0.12 - vec3(0.0, 3.1 * k * k, 0.0);
      float a = aRandom.y * 6.283, late = max(0.0, k - 0.45);
      vec3 high = uMouth + uAim * (2.4 + 0.9 * aRandom.w) * sin(k * 1.9) + vec3(cos(a), 0.0, sin(a)) * (0.15 + 0.85 * aRandom.z) * (0.9 * k + 4.6 * k * k) - vec3(0.0, 11.0 * late * late, 0.0);
      p = mix(p, high, uGush);
      vFade = uJet * mix(0.5 * (1.0 - k * 0.8), 0.85 * smoothstep(1.0, 0.7, k), uGush) * step(${SURFACE}, p.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      gl_PointSize = uPixels * mix(0.07 + 0.2 * k, 0.1 + 0.16 * k * aRandom.w, uGush) * step(0.01, uJet);
    }`,
    WATER_DROP,
  )

/** Nước rồng phun rơi xuống cả đảo, lẫn vài giọt vàng là tiền (CN-37). */
const rain = () =>
  particles(
    RAIN,
    /* glsl */ `
    attribute vec4 aRandom;
    uniform float uTime, uPixels, uRain;
    varying float vFade, vGold;
    void main() {
      float k = fract(uTime * (0.55 + 0.25 * aRandom.w) + aRandom.x);
      float r = 9.4 * sqrt(aRandom.y), a = aRandom.z * 6.283;
      // Từ trên đầu rồng toả ra rồi rơi.
      vec2 p = vec2(cos(a), sin(a)) * r * mix(0.45, 1.0, k);
      float y = mix(4.6, 5.4, aRandom.w) * (1.0 - k * k);
      vGold = step(0.8, aRandom.w);
      vFade = uRain * smoothstep(0.0, 0.12, k) * mix(0.75, 1.0, vGold);
      gl_Position = projectionMatrix * viewMatrix * vec4(p.x, y, p.y, 1.0);
      gl_PointSize = uPixels * mix(0.24, 0.18, vGold) * step(0.01, uRain);
    }`,
    /* glsl */ `
    varying float vFade, vGold;
    void main() {
      vec2 c = (gl_PointCoord - 0.5) * 2.0;
      // Giọt nước dài theo chiều rơi, tiền thì tròn.
      c.x *= mix(3.2, 1.0, vGold);
      float r = dot(c, c);
      if (r > 1.0) discard;
      gl_FragColor = vec4(mix(vec3(0.8, 1.3, 1.5), vec3(2.0, 1.25, 0.18), vGold), vFade * mix(1.0 - r, 1.0, vGold));
      ${OUTPUT}
    }`,
  )

/** Tiền góp cống: từng nhà một dòng xu bay vòng lên miệng rồng (CN-38). */
const offerings = () =>
  particles(
    PAYERS * PAID,
    /* glsl */ `
    attribute vec4 aRandom;
    uniform vec4 uFrom[${PAYERS}];
    uniform float uPaid, uPixels;
    uniform vec3 uMouth;
    varying float vFade, vTurn;
    void main() {
      vec4 from = uFrom[int(mod(float(gl_VertexID), ${PAYERS}.0))];
      float k = clamp((uPaid - 0.55 * aRandom.x) / 0.95, 0.0, 1.0);
      float e = k * k * (3.0 - 2.0 * k);
      vec3 p = mix(from.xyz, uMouth, e);
      p.y += (2.2 + 1.2 * aRandom.y) * 4.0 * e * (1.0 - e) * 0.6;
      p += (aRandom.yzw - 0.5) * 0.7 * (1.0 - e) * smoothstep(0.0, 0.2, k);
      vFade = from.w * step(0.001, k) * step(k, 0.999);
      vTurn = abs(cos(uPaid * (7.0 + 6.0 * aRandom.w) + aRandom.z * 6.283));
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      gl_PointSize = uPixels * (0.22 + 0.08 * aRandom.w) * step(0.01, vFade);
    }`,
    /* glsl */ `
    varying float vFade, vTurn;
    void main() {
      vec2 c = (gl_PointCoord - 0.5) * 2.0;
      c.x /= max(0.18, vTurn);
      float r = dot(c, c);
      if (r > 1.0) discard;
      gl_FragColor = vec4(mix(vec3(1.5, 1.0, 0.2), vec3(0.8, 0.4, 0.04), smoothstep(0.5, 0.75, r)) * (0.75 + 0.55 * vTurn), vFade);
      ${OUTPUT}
    }`,
  )

/** Nước nhỏ giọt từ thân đang ở trên cao. `position.xyz` là chỗ, `aRandom.w` ở đây là độ đậm. */
const drips = () =>
  particles(
    DRIPS,
    /* glsl */ `
    attribute vec4 aRandom;
    uniform float uPixels;
    varying float vFade;
    void main() {
      vFade = aRandom.w;
      gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      gl_PointSize = uPixels * (0.06 + 0.1 * aRandom.z) * step(0.01, vFade);
    }`,
    WATER_DROP,
  )

/** Sương tím bám quanh chỗ thân nổi. `position.xyz` là chỗ, `aRandom.w` ở đây là độ đậm. */
const mist = () =>
  particles(
    MIST,
    /* glsl */ `
    attribute vec4 aRandom;
    uniform float uPixels;
    varying float vFade;
    void main() {
      vFade = aRandom.w;
      gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      gl_PointSize = uPixels * 1.7 * step(0.01, vFade);
    }`,
    /* glsl */ `
    varying float vFade;
    uniform sampler2D tFoam;
    uniform float uTime;
    void main() {
      float r = length(gl_PointCoord - 0.5) * 2.0;
      float n = texture2D(tFoam, gl_PointCoord * 0.22 + uTime * 0.012 + vFade).g;
      gl_FragColor = vec4(mix(vec3(0.16, 0.07, 0.42), vec3(0.10, 0.42, 0.50), n) * 1.25, vFade * smoothstep(1.0, 0.1, r) * smoothstep(0.2, 0.75, n));
      ${OUTPUT}
    }`,
  )

/** Tiền văng ra khi viên ngọc vỡ: đồng xu xoay, rơi xuống ô. */
const coins = () =>
  particles(
    COINS,
    /* glsl */ `
    attribute vec4 aRandom;
    uniform float uPixels, uBurst;
    uniform vec3 uTile;
    varying float vFade, vTurn;
    void main() {
      float t = max(uBurst, 0.0), a = aRandom.x * 6.283;
      vec3 v = vec3(cos(a) * (0.35 + 0.75 * aRandom.y), 1.9 + 1.5 * aRandom.z, sin(a) * (0.35 + 0.75 * aRandom.y));
      vec3 p = uTile + v * t - vec3(0.0, 3.6 * t * t, 0.0);
      p.y = max(p.y, 0.1);
      vFade = step(0.0, uBurst) * smoothstep(1.5, 1.1, t);
      vTurn = abs(cos(t * (6.0 + 6.0 * aRandom.w) + a));
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      gl_PointSize = uPixels * (0.15 + 0.07 * aRandom.w) * step(0.01, vFade);
    }`,
    /* glsl */ `
    varying float vFade, vTurn;
    void main() {
      vec2 c = (gl_PointCoord - 0.5) * 2.0;
      c.x /= max(0.18, vTurn);
      float r = dot(c, c);
      if (r > 1.0) discard;
      vec3 gold = mix(vec3(1.0, 0.72, 0.16), vec3(0.62, 0.32, 0.03), smoothstep(0.5, 0.75, r)) * (0.75 + 0.55 * vTurn);
      gl_FragColor = vec4(gold, vFade);
      ${OUTPUT}
    }`,
  )

/** Bọt loang và vệt nước ở mỗi chỗ thân xuyên mặt nước. */
function foam(): Mesh {
  const plane = new PlaneGeometry(4.6, 3, 14, 8).rotateX(-Math.PI / 2)
  const shape = new InstancedBufferGeometry()
  shape.setAttribute('position', plane.attributes.position!)
  shape.setIndex(plane.index)
  shape.instanceCount = SLOTS
  const mesh = new Mesh(
    shape,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: /* glsl */ `
      uniform vec4 uCross[${SLOTS}];
      uniform float uForce[${SLOTS}];
      varying vec2 vAt, vWorldAt;
      varying float vForce;
      ${SHORE_GLSL}
      void main() {
        vec4 cross = uCross[gl_InstanceID];
        vForce = uForce[gl_InstanceID];
        vAt = position.xz;
        vec2 p = cross.xy + cross.zw * (vAt.x - 0.9) + vec2(-cross.w, cross.z) * vAt.y;
        vWorldAt = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p.x, ${SURFACE} + 0.025 + wave(p).z * smoothstep(0.1, 3.0, shore(p)), p.y, 1.0);
      }`,
      fragmentShader: /* glsl */ `
      varying vec2 vAt, vWorldAt;
      varying float vForce;
      uniform sampler2D tFoam;
      uniform float uTime;
      uniform vec3 uSunLight;
      void main() {
        if (vForce < 0.01) discard;
        float r = length((vAt - vec2(0.9, 0.0)) * vec2(0.85, 1.0));
        vec3 lace = texture2D(tFoam, vWorldAt * 0.55 + uTime * 0.01).rgb;
        float ring = smoothstep(1.0, 0.42, r + (lace.g - 0.5) * 0.7);
        float gone = smoothstep(0.9, -2.2, vAt.x);
        float wake = smoothstep(0.24, 0.0, abs(abs(vAt.y) - (0.38 + (0.9 - vAt.x) * 0.27))) * step(vAt.x, 0.9) * (1.0 - gone);
        float a = max(ring * smoothstep(0.1, 0.6, lace.r + 0.45 * ring), wake * smoothstep(0.2, 0.8, lace.r + 0.2));
        a = max(a, 0.22 * (0.5 + 0.5 * sin(r * 13.0 - uTime * 5.0)) * smoothstep(1.45, 0.6, r));
        gl_FragColor = vec4(mix(uSunLight, vec3(dot(uSunLight, vec3(0.33))), 0.5) * 0.25 + 0.17, clamp(a * vForce, 0.0, 0.95));
        ${OUTPUT}
      }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  return mesh
}

function glow(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const g = canvas.getContext('2d')!
  const light = g.createRadialGradient(64, 64, 4, 64, 64, 64)
  light.addColorStop(0, 'rgba(255,225,255,.9)')
  light.addColorStop(0.25, 'rgba(200,170,255,.35)')
  light.addColorStop(1, 'rgba(140,100,255,0)')
  g.fillStyle = light
  g.fillRect(0, 0, 128, 128)
  return new CanvasTexture(canvas)
}

/** Ngọc bay tới ô trong bao lâu, đứng xoay bao lâu rồi vỡ, tiền rơi bao lâu; giây. */
const FLY = 1.15
const HOVER = 0.35
const FALL = 1.5

export function createSpray() {
  const group = new Group()
  const around = new Group()
  const haze = mist()
  haze.renderOrder = 7
  const gold = coins()
  const pearl = new Group()
  const ball = new Mesh(new SphereGeometry(0.13, 24, 16), new MeshStandardMaterial({ color: '#5a2bd0', roughness: 0.08, emissive: '#7a3cff', emissiveIntensity: 0.35 }))
  const halo = new Sprite(new SpriteMaterial({ map: glow(), color: new Color('#8f6bff'), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }))
  halo.scale.setScalar(1.4)
  pearl.add(ball, halo)
  const shower = rain()
  const wet = drips()
  const paid = offerings()
  around.add(foam(), drops(), jet(), haze, shower, wet, paid)
  group.add(around, pearl, gold)

  const [a, b, neck, start] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
  const target = new Vector3()
  let thrown = Infinity
  /** Ngọc vỡ rồi thì hiện lại dần trước mặt rồng. */
  let size = 1

  return {
    group,
    /** Đang có gì phải vẽ không, cả khi rồng vắng. */
    busy: () => thrown < FLY + HOVER + FALL,
    /** Tiền góp bay từ các chỗ này tới miệng rồng, sau `wait` giây. */
    offer(spots: readonly { x: number; z: number }[], wait: number) {
      own.uFrom.value.forEach((v, i) => {
        const at = spots[i]
        v.set(at?.x ?? 0, 0.5, at?.z ?? 0, at ? 1 : 0)
      })
      own.uPaid.value = -wait
    },
    /** Ném ngọc vào ô; rồng vắng thì ngọc bay lên từ biển ngoài ô đó. */
    throwPearl(x: number, z: number, fromDragon: boolean) {
      if (fromDragon) start.copy(pearl.position)
      else start.set(x * 1.75, WATER_Y - 0.4, z * 1.75)
      target.set(x, 0.75, z)
      thrown = 0
    },
    update(dt: number, time: number, swim: Swim, pixels: number) {
      own.uPixels.value = pixels
      own.uPaid.value = min(99, own.uPaid.value + dt)
      paid.visible = own.uPaid.value > 0 && own.uPaid.value < PAY_SECONDS
      const { visible, spray, mode, size: large, stir } = swim.state
      around.visible = visible
      const place = (s: number, out: Point) => swim.place(s, out)

      if (visible) {
        // Chỗ thân xuyên mặt nước.
        let n = 0
        place(0.6, a)
        for (let s = 0.6; s < LENGTH && n < SLOTS; s += 0.32) {
          place(s + 0.32, b)
          const [ha, hb] = [a.y - WATER_Y, b.y - WATER_Y]
          if (ha * hb < 0) {
            const f = ha / (ha - hb)
            const l = hypot(a.x - b.x, a.z - b.z) || 1
            own.uCross.value[n]!.set(mix(a.x, b.x, f), mix(a.z, b.z, f), (a.x - b.x) / l, (a.z - b.z) / l)
            own.uForce.value[n] = min(1, 0.35 + girth(s) * 1.4) * (s < 6 ? 1.25 : 1) * stir
            n++
          }
          a.copy(b)
        }
        own.uForce.value.fill(0, n)

        place(-0.6, a)
        place(1.4, neck)
        const aim = own.uAim.value.subVectors(a, neck).normalize()
        own.uMouth.value.copy(a).addScaledVector(aim, mode === 'rest' ? 0.05 * large : 0.2)
        own.uJet.value = spray
        own.uRain.value = swim.state.rain
        own.uGush.value = mode === 'lake' ? 1 : 0
        shower.visible = swim.state.rain > 0.01
        if (thrown >= FLY + HOVER) {
          size = min(1, size + dt * 0.8)
          pearl.position.copy(a).addScaledVector(aim, 2 * large)
          pearl.position.y = max(pearl.position.y + 0.35 + 0.15 * sin(time * 1.7), WATER_Y + 0.32)
          pearl.position.x += 0.18 * cos(time * 1.1)
        }
        aim.setY(aim.y + 0.35).normalize()

        const { position, aRandom } = haze.geometry.attributes as Record<string, BufferAttribute>
        for (let i = 0; i < MIST; i++) {
          // Hai số ngẫu nhiên giữ nguyên, chỗ và độ đậm tính lại theo thân.
          const [p, q, w] = [aRandom!.getX(i), aRandom!.getY(i), aRandom!.getZ(i)]
          const k = (time * (0.12 + 0.1 * w) + q) % 1
          place(p * LENGTH * 0.66, b)
          position!.setXYZ(i, b.x + (q - 0.5) * 1.5 + 0.5 * k, max(b.y, WATER_Y + 0.05) + (w - 0.3) * 0.5 + k * 0.7, b.z + (w - 0.5) * 1.5)
          aRandom!.setW(i, smooth(-0.45, 0.25, b.y - WATER_Y) * sin(k * Math.PI) * 0.42)
        }
        position!.needsUpdate = aRandom!.needsUpdate = true

        // Vừa ở dưới nước lên nên thân ướt sũng: lúc vọt lên và lúc lao xuống thì nước rơi nhiều, đứng yên thì chỉ nhỏ giọt.
        const { lake, fall } = swim.state
        const soaked = mode === 'lake' ? max(0.25, 1 - smooth(EMERGE + 0.6, EMERGE + 3, lake), smooth(0, 0.6, fall)) : 0
        wet.visible = soaked > 0
        if (soaked > 0) {
          const { position: at, aRandom: seed } = wet.geometry.attributes as Record<string, BufferAttribute>
          for (let i = 0; i < DRIPS; i++) {
            const [p, q, w] = [seed!.getX(i), seed!.getY(i), seed!.getZ(i)]
            const k = (time * (0.9 + 0.5 * w) + q) % 1
            place(p * LENGTH * 0.92, b)
            const y = b.y - girth(p * LENGTH) * 0.8 - 3.4 * k * k
            at!.setXYZ(i, b.x + (q - 0.5) * 0.7, y, b.z + (w - 0.5) * 0.7)
            seed!.setW(i, b.y > 0.6 && y > 0 ? 0.75 * soaked * (1 - 0.6 * k) : 0)
          }
          at!.needsUpdate = seed!.needsUpdate = true
        }
      } else wet.visible = false

      thrown += dt
      const flying = thrown < FLY + HOVER
      if (flying) {
        const t = smooth(0, FLY, thrown)
        pearl.position.lerpVectors(start, target, t)
        pearl.position.y += 2.4 * t * (1 - t)
        size = min(1, 0.4 + thrown * 2) * (1 + 0.35 * smooth(FLY, FLY + HOVER, thrown))
        if (thrown + dt >= FLY + HOVER) size = 0
      }
      pearl.visible = flying || (visible && mode !== 'coil' && mode !== 'lake' && size > 0.02)
      pearl.scale.setScalar(max(0.001, size))
      const burst = thrown - FLY - HOVER
      gold.visible = burst >= 0 && burst < FALL
      own.uBurst.value = gold.visible ? burst : -1
      own.uTile.value.copy(target)
    },
  }
}
