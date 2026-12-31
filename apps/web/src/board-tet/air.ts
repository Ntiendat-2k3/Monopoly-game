import { BackSide, InstancedMesh, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry } from 'three'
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

/** Vòm trời của các cảnh diễn: núi xa, mây, đêm thì sao và trăng rằm. Lúc chơi nhìn từ trên xuống không thấy nên không vẽ. */
export function dome(): Mesh {
  const mesh = quiet(
    new Mesh(
      new SphereGeometry(190, 40, 24),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        uniforms: tet,
        vertexShader: 'varying vec3 vAt;\nvoid main() {\n  vAt = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n}',
        fragmentShader: /* glsl */ `
          varying vec3 vAt;
          uniform float uTime, uNight, uGloom, uMoon;
          float h1(float x) { float p = fract(floor(x + 0.5) * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
          float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
          float h2(vec2 p) { vec3 q = fract(vec3(floor(p + 0.5).xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
          float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
          void main() {
            vec3 d = normalize(vAt);
            float y = d.y, a = atan(d.x, -d.z);
            vec3 day = mix(vec3(0.80, 0.90, 0.94), vec3(0.44, 0.70, 0.90), smoothstep(0.0, 0.28, y));
            day = mix(day, vec3(0.20, 0.46, 0.80), smoothstep(0.25, 0.9, y));
            vec3 night = mix(vec3(0.16, 0.075, 0.16), vec3(0.045, 0.040, 0.13), smoothstep(0.0, 0.25, y));
            night = mix(night, vec3(0.010, 0.013, 0.050), smoothstep(0.2, 0.8, y));
            vec2 q = d.xz / (max(y, 0.0) + 0.25) * 1.6;
            float cloud = n2(q * 1.3 + uTime * 0.01) * 0.55 + n2(q * 3.1 - uTime * 0.012) * 0.3 + n2(q * 7.0) * 0.15;
            cloud = smoothstep(0.52, 0.80, cloud) * smoothstep(0.02, 0.22, y);
            day = mix(day, vec3(0.96, 0.96, 0.95), cloud * 0.8);
            night = mix(night, vec3(0.13, 0.08, 0.15), cloud * 0.6);
            vec2 s = vec2(a * 60.0, y * 90.0);
            float star = step(0.965, h2(floor(s))) * smoothstep(0.22, 0.0, length(fract(s) - 0.5)) * smoothstep(0.08, 0.3, y);
            night += star * (0.6 + 0.4 * sin(uTime * 2.0 + h2(floor(s)) * 40.0)) * 0.8 * (1.0 - cloud);
            day = mix(day, mix(vec3(0.86, 0.76, 0.62), vec3(0.62, 0.66, 0.70), smoothstep(0.0, 0.5, y)), uGloom * 0.85);
            float off = acos(clamp(dot(d, normalize(vec3(-0.30, 0.44, -0.85))), -1.0, 1.0));
            night += uMoon * (vec3(1.0, 0.93, 0.74) * smoothstep(0.052, 0.047, off) * (0.86 + 0.14 * n2(d.xy * 42.0)) + vec3(0.42, 0.34, 0.24) * exp(-off * 7.0));
            vec3 color = mix(day, night, uNight);
            for (int k = 0; k < 2; k++) {
              float f = float(k), ridge = 0.055 - 0.03 * f + (0.115 - 0.035 * f) * n1(a * (3.0 + 3.0 * f) + 5.0 + f * 9.0) + 0.018 * n1(a * 17.0 + f * 7.0);
              vec3 hill = mix(mix(vec3(0.50, 0.70, 0.74), vec3(0.30, 0.52, 0.42), f), mix(vec3(0.075, 0.048, 0.12), vec3(0.030, 0.032, 0.060), f), uNight);
              color = mix(color, mix(hill, color, 0.12), smoothstep(0.004, -0.004, y - ridge));
            }
            color = mix(color, mix(mix(vec3(0.546, 0.723, 0.791), vec3(0.70, 0.62, 0.50), uGloom), vec3(0.016, 0.007, 0.0252), uNight), smoothstep(0.085, -0.01, y));
            gl_FragColor = vec4(color, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    ),
  )
  mesh.renderOrder = -10
  mesh.frustumCulled = false
  return mesh
}

/** Hoa đào bay kín màn trong lúc bàn vuông và biển nhường chỗ cho sân đình; `veil.value` từ 0 tới 1. */
export const veil = { value: 0 }
export function curtain(): Mesh {
  const mesh = quiet(
    new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: { uVeil: veil, uTime: tet.uTime, uWide: { value: 1 } },
        vertexShader: 'varying vec2 vAt;\nuniform float uWide;\nvoid main() {\n  vAt = position.xy * vec2(uWide, 1.0);\n  gl_Position = vec4(position.xy, 0.0, 1.0);\n}',
        fragmentShader: /* glsl */ `
          varying vec2 vAt;
          uniform float uVeil, uTime;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
          void main() {
            vec3 color = vec3(0.96, 0.44, 0.58);
            float cover = smoothstep(0.62, 0.95, uVeil);
            for (int k = 0; k < 5; k++) {
              float f = float(k), size = 2.2 + 1.3 * f;
              vec2 p = vAt * size + vec2(3.1 * uVeil + 0.4 * uTime * (1.0 + f * 0.3), (2.0 - uVeil) * (2.0 + f) + f * 7.7);
              vec2 cell = floor(p);
              float r = hash(cell + f * 17.0), a = r * 6.283 + uTime * (r - 0.5) * 3.0 + uVeil * 4.0;
              vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * (fract(p) - 0.5);
              float grow = clamp(uVeil * 2.0 - r, 0.0, 1.0) * 0.62;
              float petal = smoothstep(grow, grow * 0.9 - 0.01, length(q * vec2(1.0, 1.45)) + 0.05 * step(0.0, q.x) * abs(q.y) * 4.0);
              vec3 tint = r < 0.62 ? mix(vec3(0.95, 0.30, 0.48), vec3(1.0, 0.72, 0.80), fract(r * 9.0)) : r < 0.85 ? vec3(1.0, 0.77, 0.24) : vec3(0.86, 0.14, 0.12);
              color = mix(color, tint * (0.82 + 0.3 * smoothstep(0.5, -0.5, q.x)), petal);
              cover = max(cover, petal);
            }
            gl_FragColor = vec4(color, cover);
            #include <colorspace_fragment>
          }`,
      }),
    ),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 1000
  mesh.visible = false
  mesh.onBeforeRender = (gl) => {
    const canvas = gl.domElement
    ;(mesh.material as ShaderMaterial).uniforms.uWide!.value = canvas.width / canvas.height
  }
  return mesh
}
