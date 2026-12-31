import { InstancedMesh, PlaneGeometry, ShaderMaterial } from 'three'
import { dealer, detail, matrixOf, quiet, tet } from './matter'

/** Cánh đào, cánh mai bay ngang sân; chiều cuối năm thì là lá khô. */
export function petals(): InstancedMesh {
  const random = dealer(31)
  const count = detail.light ? 120 : 240
  const mesh = quiet(
    new InstancedMesh(
      new PlaneGeometry(0.075, 0.05),
      new ShaderMaterial({
        side: 2,
        uniforms: tet,
        vertexShader: /* glsl */ `
          uniform float uTime, uGloom;
          varying vec3 vTint;
          void main() {
            vec3 from = instanceMatrix[3].xyz, at = from, p = position;
            float k = fract(from.x * 7.31 + from.z * 3.7), a = uTime * (1.5 + k) + k * 50.0;
            at.y = mod(from.y - uTime * (0.25 + 0.2 * k), 5.5);
            at.x += sin(uTime * 0.7 + k * 40.0) * 0.5;
            at.z += cos(uTime * 0.5 + k * 30.0) * 0.4;
            p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz;
            p.xy = mat2(cos(a * 0.6), sin(a * 0.6), -sin(a * 0.6), cos(a * 0.6)) * p.xy;
            vTint = k < 0.7 ? mix(vec3(1.0, 0.30, 0.50), vec3(1.0, 0.62, 0.74), fract(k * 9.0)) : vec3(1.0, 0.75, 0.12);
            vTint = mix(vTint, mix(vec3(0.62, 0.36, 0.10), vec3(0.78, 0.60, 0.18), fract(k * 7.0)), uGloom);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(at + p, 1.0);
          }`,
        fragmentShader: 'varying vec3 vTint;\nuniform float uNight;\nvoid main() {\n  gl_FragColor = vec4(vTint * mix(1.0, 0.55, uNight), 1.0);\n  #include <colorspace_fragment>\n}',
      }),
      count,
    ),
  )
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, matrixOf([-10 + 20 * random(), 5.5 * random(), -15 + 28 * random()]))
  mesh.frustumCulled = false
  return mesh
}
