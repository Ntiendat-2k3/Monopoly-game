import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial, Vector3 } from 'three'
import { shared } from '../board-v2/shared'
import { girth, heroPlace, heroSize } from './flight'
import { show, smooth } from './show'

/*
 * Cánh rồng thánh quang, có xương thật: vai, khuỷu, cổ tay, bàn. Lông mọc theo xương nên xương gập thì lông tự xếp lại. Vỗ thì vai đi
 * trước, khuỷu và bàn theo sau một nhịp; lúc nâng lên thì hơi co. Đậu thì gấp lại và ôm cong theo mình rồng.
 */
const { sin, cos, max, min, exp, PI } = Math
/** Quãng thân chỗ vai; số khung thân gửi cho shader, cách nhau bao nhiêu. */
const AT = 3.75,
  FRAMES = 12,
  GAP = 0.8,
  BEFORE = 3
const list = () => Array.from({ length: FRAMES }, () => new Vector3())
const u = {
  uC: { value: list() },
  uU: { value: list() },
  uT: { value: list() },
  uR: { value: new Float32Array(FRAMES) },
  uUnit: { value: 1 },
  uFold: { value: 1 },
  uClose: { value: 0 },
  uPhi: { value: new Vector3() },
  uFlex: { value: 0 },
  uShow: { value: 0 },
}

export function wings() {
  const position: number[] = [],
    feather: number[] = [],
    kind: number[] = [],
    index: number[] = [],
    SEG = 8
  const rows = [
    { n: 30, long: 1, wide: 0.2, up: 0 },
    { n: 32, long: 0.5, wide: 0.17, up: 0.05 },
    { n: 34, long: 0.3, wide: 0.145, up: 0.09 },
    { n: 38, long: 0.17, wide: 0.115, up: 0.125 },
  ]
  for (const e of [-1, 1]) {
    rows.forEach((r, row) => {
      for (let i = 0; i < r.n; i++) {
        // Bàn cánh và cẳng cánh dày lông hơn cánh tay.
        const k = i / (r.n - 1),
          c = k < 0.16 ? k / 0.16 : k < 0.56 ? 1 + (k - 0.16) / 0.4 : 2 + (k - 0.56) / 0.44,
          first = position.length / 3,
          jit = sin(i * 12.9 + row * 4.1) * 0.5
        for (let j = 0; j <= SEG; j++)
          for (const w of [-1, 0, 1]) {
            const t = j / SEG,
              tip = row === 0 ? 0.62 + 0.38 * smooth(0, 0.35, t) : 0.7 + 0.3 * smooth(0, 0.3, t),
              blade = r.wide * tip * Math.sqrt(max(0, 1 - max(0, (t - 0.72) / 0.28) ** 2))
            position.push(t * r.long, w * blade, r.up)
            feather.push(e, c, row, t)
            kind.push(w, jit)
          }
        for (let j = 0; j < SEG; j++)
          for (const w of [0, 1]) {
            const a = first + j * 3 + w
            index.push(a, a + 1, a + 3, a + 1, a + 4, a + 3)
          }
      }
    })
    // Xương cánh: ống thuôn dọc ba đốt, hàng thứ tư.
    const first = position.length / 3,
      RING = 8,
      ALONG = 26
    for (let j = 0; j <= ALONG; j++)
      for (let i = 0; i <= RING; i++) {
        const c = (j / ALONG) * 3,
          a = (i / RING) * 2 * PI,
          r = 0.2 - 0.05 * c + 0.05 * exp(-(((c - 1) / 0.16) ** 2)) + 0.04 * exp(-(((c - 2) / 0.14) ** 2))
        position.push(cos(a) * r, 0, sin(a) * r)
        feather.push(e, c, 4, i / RING)
        kind.push(0, 0)
      }
    for (let j = 0; j < ALONG; j++)
      for (let i = 0; i < RING; i++) {
        const a = first + j * (RING + 1) + i
        index.push(a, a + 1, a + RING + 1, a + 1, a + RING + 2, a + RING + 1)
      }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('aFeather', new Float32BufferAttribute(feather, 4))
  g.setAttribute('aKind', new Float32BufferAttribute(kind, 2))
  g.setIndex(index)
  const m = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...shared, ...u },
    vertexShader: /* glsl */ `attribute vec4 aFeather; attribute vec2 aKind; varying vec4 vF; varying vec3 vW; varying float vR, vJit;
      uniform vec3 uC[${FRAMES}], uU[${FRAMES}], uT[${FRAMES}], uPhi; uniform float uR[${FRAMES}], uUnit, uFold, uClose, uFlex, uTime;
      void body(float b, out vec3 c, out vec3 up, out vec3 t, out float r) { float f = clamp(b / ${GAP.toFixed(2)} + ${BEFORE.toFixed(1)}, 0.0, ${(FRAMES - 1.001).toFixed(3)}); int i = int(f); float k = f - float(i);
        c = mix(uC[i], uC[i + 1], k); up = normalize(mix(uU[i], uU[i + 1], k)); t = normalize(mix(uT[i], uT[i + 1], k)); r = mix(uR[i], uR[i + 1], k); }
      // Hướng trong mặt cánh: x ra ngoài, y lên, z về phía đuôi. th tính từ hướng ra ngoài.
      vec3 aim(float th, float phi) { return vec3(cos(th) * cos(phi), cos(th) * sin(phi), sin(th)); }
      void main() { vF = aFeather; vR = aKind.x; vJit = aKind.y; float e = aFeather.x, c = aFeather.y, f = uFold;
        vec3 th = mix(vec3(0.38, -0.30, 0.20), vec3(1.32, -1.24, 1.50), f);
        vec3 a = 1.25 * aim(th.x, uPhi.x), b = 2.15 * aim(th.y, uPhi.y), h = 2.2 * aim(th.z, uPhi.z);
        vec3 base = c < 1.0 ? a * c : c < 2.0 ? a + b * (c - 1.0) : a + b + h * (c - 2.0);
        float phi = c < 1.0 ? uPhi.x : c < 2.0 ? mix(uPhi.x, uPhi.y, smoothstep(1.0, 1.5, c)) : mix(uPhi.y, uPhi.z, smoothstep(2.0, 2.5, c)), t = aFeather.w; vec3 p;
        if (aFeather.z > 3.5) { vec3 bone = normalize(c < 1.0 ? a : c < 2.0 ? b : h), up = normalize(vec3(-sin(phi), cos(phi), 0.0)), fore = cross(bone, up); p = base + (fore * position.x + up * position.z) * (1.0 - 0.5 * f); }
        else {
          // Lông xoè quạt: ở vai chĩa về sau, ra tới đầu cánh thì chĩa ra ngoài.
          float fan = c < 1.0 ? mix(1.74, 1.62, c) : c < 2.0 ? mix(1.62, 1.44, c - 1.0) : mix(1.44, 0.34, pow(c - 2.0, 1.12));
          float len = c < 1.0 ? mix(1.6, 2.2, c) : c < 2.0 ? mix(2.2, 2.8, c - 1.0) : 2.8 + 1.0 * sin(1.5708 * min(1.0, (c - 2.0) * 1.7)) - 0.75 * smoothstep(0.62, 1.0, c - 2.0);
          float w = mix(fan, 1.50 + 0.05 * (c - 1.5), f) + 0.03 * aKind.y; len *= (1.0 - 0.12 * f) * (1.0 + 0.06 * aKind.y);
          vec3 d = aim(w, phi), up = vec3(-sin(phi), cos(phi), 0.0), across = normalize(cross(up, d));
          float run = position.x * len; p = base + d * (run - 0.10) + across * position.y * (1.0 - 0.25 * f);
          // Khum như máng, chúc nhẹ ở ngọn; quạt xuống thì gió bẻ ngọn lên.
          p += up * (position.z * (1.0 - 0.3 * f) - 0.035 * aKind.x * aKind.x * (1.0 - t) - 0.018 * run * run * (1.0 - f) + uFlex * 0.05 * run * run + 0.012 * c * (1.0 - f)); p += up * 0.02 * sin(uTime * 7.0 + c * 9.0 + t * 3.0) * t * (1.0 - f);
        }
        vec3 C, U, T; float R; body(0.0, C, U, T, R); vec3 Z = normalize(cross(T, U)) * e; const float A0 = 0.62;
        vec3 open = C + (U * cos(A0) + Z * sin(A0)) * R * 0.82 + (Z * p.x + U * p.y + T * p.z) * uUnit;
        // Gấp lại: phần ra ngoài quấn theo vòng thân, phần về sau chạy dọc thân.
        body(p.z * uUnit / max(uUnit, 1e-3), C, U, T, R); Z = normalize(cross(T, U)) * e; float turn = 0.22 + 0.98 * (1.0 - exp(-max(p.x, -0.2) * uUnit / R / 0.98));
        vec3 shut = C + (U * cos(turn) + Z * sin(turn)) * (R * 1.1 + (aFeather.z > 3.5 ? 0.02 + position.z * 0.3 : 0.09 + aFeather.z * 0.035 + 0.02 * sin(c * 40.0)) * uUnit);
        vec3 q = mix(open, shut, uClose); vW = q; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`,
    fragmentShader: /* glsl */ `varying vec4 vF; varying vec3 vW; varying float vR, vJit; uniform float uShow, uTime;
      void main() { float t = vF.w, r = abs(vR), row = vF.z;
        if (fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > uShow * 1.02) discard;
        vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), eye = normalize(cameraPosition - vW); if (dot(n, eye) < 0.0) n = -n;
        vec3 sun = normalize(vec3(-0.35, 0.75, 0.45)); float day = 0.5 + 0.5 * dot(n, sun), back = pow(max(0.0, dot(-eye, sun)), 3.0);
        vec3 c;
        if (row > 3.5) c = vec3(0.86, 0.66, 0.34);
        else {
          c = row < 0.5 ? mix(vec3(0.92, 0.84, 0.68), vec3(0.93, 0.62, 0.22), smoothstep(0.62, 1.0, t)) : mix(vec3(0.90, 0.74, 0.46), vec3(0.97, 0.90, 0.76), smoothstep(0.25, 0.95, t));
          float barb = sin((t * 46.0 - r * 7.0) * (row < 0.5 ? 2.0 : 1.0) + vJit * 5.0); c *= 1.0 - 0.055 * (0.5 + 0.5 * barb) * smoothstep(0.05, 0.2, r);
          c = mix(c, vec3(0.80, 0.56, 0.26), smoothstep(0.09, 0.02, r) * 0.7); c *= 1.0 - 0.34 * smoothstep(0.72, 1.0, r); // sống lông và bóng ở mép
          c *= mix(0.62, 1.0, smoothstep(row < 0.5 ? 0.35 : 0.2, row < 0.5 ? 0.62 : 0.6, t)); c *= 1.0 + 0.07 * vJit; // gốc lông khuất dưới lớp trên
        }
        c *= 0.42 + 0.62 * day; c += vec3(0.95, 0.66, 0.28) * (0.05 + 0.16 * pow(1.0 - abs(dot(n, eye)), 3.0) + 0.2 * back);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(g, m)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  return mesh
}

let beat = 0,
  fold = 1,
  last = 0
const [head, foot, at, back] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
/** Tính nhịp vỗ, độ gấp và khung thân cho khung hình này. */
export function moveWings(time: number) {
  const dt = min(0.1, max(0, time - last))
  last = time
  const air = show.flight ? show.fly : show.hero > 1.1 && show.hero < 2.86 ? 0.4 : 1,
    flying = air < 0.925
  // Mở ra thì dứt khoát, gấp lại thì từ tốn.
  const want = flying ? 1 - show.wings : 1
  fold += (want - fold) * (1 - exp(-dt * (want < fold ? 3.4 : 1.7)))
  const rise = show.flight ? 1 - smooth(0.12, 0.3, show.fly) : 0,
    brake = show.flight ? smooth(0.7, 0.8, show.fly) : smooth(2.6, 2.8, show.hero),
    haul = show.pull
  // Đang lượn thì vỗ vài nhịp rồi dang cánh trôi; lúc cất mình, kéo đảo và hãm để đáp thì vỗ liền.
  const drift = smooth(0.1, 0.75, sin(time * 0.9)) * (1 - max(rise, brake, haul)),
    power = (1 - fold) * (0.72 + 0.28 * max(rise, brake, haul)) * (1 - 0.88 * drift)
  beat += dt * (3.9 + 1.5 * rise + 1.9 * brake - 0.4 * haul) * (1 - 0.5 * drift)
  const q = beat + 0.38 * sin(beat),
    idle = 0.02 * sin(time * 1.3)
  // Thi thoảng đang nằm thì rùng cánh một cái.
  const fuss = fold > 0.97 ? max(0, sin(time * 0.62)) ** 40 : 0
  const a = 0.16 + 0.1 * drift + 0.12 * brake + power * 0.62 * sin(q) + idle,
    b = a - 0.05 + power * 0.32 * sin(q - 0.65),
    c = b + 0.03 * drift + power * 0.46 * sin(q - 1.2),
    open = 1 - fold
  u.uPhi.value.set(a * open, b * open, c * open)
  u.uFlex.value = -power * cos(q - 0.4) + 0.25 * drift
  u.uShow.value = show.wings
  const tuck = fold + (1 - fold) * power * 0.3 * max(0, cos(q - 0.35))
  u.uFold.value = tuck - 0.1 * fuss - 0.02 * fuss * sin(time * 38)
  u.uClose.value = smooth(0.5, 0.97, fold) - 0.07 * fuss
  show.bob = -0.2 * power * sin(q - 0.9)
  const size = heroSize()
  u.uUnit.value = size * 1.08
  for (let i = 0; i < FRAMES; i++) {
    const s = AT + (i - BEFORE) * GAP * 1.08
    heroPlace(s - 0.25, time, head)
    heroPlace(s + 0.25, time, foot)
    heroPlace(s, time, at, back)
    const t = u.uT.value[i]!.subVectors(foot, head).normalize()
    u.uC.value[i]!.copy(at)
    u.uU.value[i]!.copy(back).addScaledVector(t, -t.dot(back)).normalize()
    u.uR.value[i] = girth(s) * size
  }
}
