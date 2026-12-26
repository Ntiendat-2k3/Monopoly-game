import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, Vector3 } from 'three'
import { shared } from './shared'

const COUNT = 36
/** Hơi thở phả ra từ hai lỗ mũi theo nhịp ngủ. */
export function createBreath() {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(COUNT * 3), 3))
  g.setAttribute('aSeed', new Float32BufferAttribute(Array.from({ length: COUNT }, (_, i) => i / COUNT), 1))
  const uniforms = { uTime: shared.uTime, uFrom: { value: new Vector3() }, uDir: { value: new Vector3(1, 0, 0) }, uPixels: { value: 60 }, uPower: { value: 1 } }
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `attribute float aSeed; uniform float uTime, uPixels, uPower; uniform vec3 uFrom, uDir; varying float vA;
      void main() {
        float round = 4.6, t = fract(uTime / round), born = 0.52 + aSeed * 0.3;
        float age = fract(t - born) * round / 2.3;
        float w = fract(aSeed * 91.7) - 0.5, e = aSeed * float(${COUNT}) ;
        float side = mod(e, 2.0) < 0.5 ? -1.0 : 1.0;
        vec3 across = normalize(vec3(-uDir.z, 0.0, uDir.x));
        vec3 p = uFrom + across * side * (0.24 + age * 0.3) + uDir * (age * 1.15 * uPower + w * 0.12) + vec3(0.0, 0.06 + age * age * 0.55 + w * 0.15, 0.0);
        vA = smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(0.35, 1.0, age));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        gl_PointSize = uPixels * (0.16 + 0.75 * age);
      }`,
    fragmentShader: /* glsl */ `varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(0.93, 0.97, 1.0, vA * 0.17 * pow(max(0.0, 1.0 - d), 1.4)); }`,
  })
  const points = new Points(g, material)
  points.frustumCulled = false
  points.renderOrder = 8
  points.raycast = () => {}
  return { points, uniforms }
}
