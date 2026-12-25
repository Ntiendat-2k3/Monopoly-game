import { ClampToEdgeWrapping, Color, DoubleSide, Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type Object3D, type WebGLRenderer } from 'three'

/** Bề rộng vùng đất nằm trong ảnh bóng tiếp đất. */
export const CONTACT_SPAN = 18
const SIZE = 1024

/**
 * Bóng tiếp đất: chụp phần thấp của `things` từ trên xuống một lần rồi làm nhoè, để chân nhà, chân cột tối lại chỗ chạm đất.
 * Kết quả nằm trên GPU nên mất ngữ cảnh thì chụp lại.
 */
export function contactShadow(gl: WebGLRenderer, things: Object3D): WebGLRenderTarget {
  const sharp = new WebGLRenderTarget(SIZE, SIZE)
  const half = new WebGLRenderTarget(SIZE, SIZE, { depthBuffer: false })
  const camera = new OrthographicCamera(-CONTACT_SPAN / 2, CONTACT_SPAN / 2, CONTACT_SPAN / 2, -CONTACT_SPAN / 2, 0.1, 20)
  // Chỉ thấy từ 0,32 trở xuống: mái và tán lá không in xuống đất.
  camera.position.set(0, 0.42, 0)
  camera.up.set(0, 0, -1)
  camera.lookAt(0, 0, 0)
  const room = new Scene()
  room.background = new Color('#fff')
  const black = new MeshBasicMaterial({ color: '#000', side: DoubleSide })
  room.overrideMaterial = black
  const home = things.parent
  room.add(things)

  const blur = new ShaderMaterial({
    uniforms: { map: { value: sharp.texture }, stride: { value: new Vector2(1 / SIZE, 0) }, last: { value: 0 } },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 at;
      uniform sampler2D map;
      uniform vec2 stride;
      uniform float last;
      void main() {
        float sum = 0.0, weight = 0.0;
        for (int i = -8; i <= 8; i++) {
          float w = exp(-float(i * i) / 24.0);
          sum += texture2D(map, at + stride * float(i)).r * w;
          weight += w;
        }
        sum /= weight;
        gl_FragColor = vec4(vec3(last > 0.5 ? mix(0.42, 1.0, smoothstep(0.1, 1.0, sum)) : sum), 1.0);
      }`,
  })
  const sheet = new Mesh(new PlaneGeometry(2, 2), blur)
  sheet.frustumCulled = false
  const page = new Scene()
  page.add(sheet)

  const before = gl.getRenderTarget()
  gl.setRenderTarget(sharp)
  gl.render(room, camera)
  gl.setRenderTarget(half)
  gl.render(page, camera)
  blur.uniforms.map!.value = half.texture
  blur.uniforms.stride!.value.set(0, 1 / SIZE)
  blur.uniforms.last!.value = 1
  gl.setRenderTarget(sharp)
  gl.render(page, camera)
  gl.setRenderTarget(before)
  home?.add(things)
  if (!home) room.remove(things)
  half.dispose()
  black.dispose()
  blur.dispose()
  sheet.geometry.dispose()
  sharp.texture.wrapS = sharp.texture.wrapT = ClampToEdgeWrapping
  return sharp
}
