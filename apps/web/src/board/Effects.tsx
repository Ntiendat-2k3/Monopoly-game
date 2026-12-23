import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { HalfFloatType, Mesh, PlaneGeometry, ShaderMaterial, RawShaderMaterial, UniformsUtils, Vector2, WebGLRenderTarget, type Camera, type Scene, type WebGLRenderer } from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js'
import { OutputShader } from 'three/examples/jsm/shaders/OutputShader.js'
import { createPace, type Pace } from './pace'
import { lastMove } from './rest'

const X = new Vector2(1, 0)
const Y = new Vector2(0, 1)

/**
 * Cảnh, quầng sáng và chỉnh màu trong ít lượt vẽ nhất. Hình giống hệt chuỗi RenderPass → UnrealBloomPass → OutputPass của three,
 * nhưng quầng sáng được cộng ngay ở lượt cuối: chuỗi kia cộng ngược vào ảnh khử răng cưa nên GPU phải gộp ảnh đó hai lần.
 */
class Pipeline {
  private scene = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 })
  private blur = new UnrealBloomPass(new Vector2(1, 1), 0.3, 0.5, 1.25)
  private quad = new FullScreenQuad()
  /** Ảnh đã chỉnh màu, chờ làm mịn viền; chỉ cấp bộ nhớ khi dùng. */
  private flat = new WebGLRenderTarget(1, 1, { depthBuffer: false })
  private smooth = new ShaderMaterial({
    name: 'BenDenFXAA',
    uniforms: UniformsUtils.clone(FXAAShader.uniforms),
    vertexShader: FXAAShader.vertexShader,
    fragmentShader: FXAAShader.fragmentShader,
    depthTest: false,
    depthWrite: false,
  })
  private output = new RawShaderMaterial({
    name: 'BenDenOutput',
    uniforms: { ...UniformsUtils.clone(OutputShader.uniforms), tBloom: { value: null }, bloom: { value: 1 } },
    vertexShader: OutputShader.vertexShader,
    fragmentShader: OutputShader.fragmentShader
      .replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse;\nuniform sampler2D tBloom;\nuniform float bloom;')
      .replace('gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_FragColor = texture2D( tDiffuse, vUv );\nif (bloom > 0.5) gl_FragColor.rgb += texture2D( tBloom, vUv ).rgb;'),
    defines: { SRGB_TRANSFER: '', ACES_FILMIC_TONE_MAPPING: '' },
    depthTest: false,
    depthWrite: false,
  })

  /** Biên dịch ngầm lượt làm mịn viền, để lúc hạ mức hình không khựng. */
  warm(gl: WebGLRenderer, camera: Camera) {
    const plane = new PlaneGeometry()
    void gl.compileAsync(new Mesh(plane, this.smooth), camera).finally(() => plane.dispose())
  }

  /** `samples` 0: bỏ khử răng cưa nhiều mẫu (phần nặng nhất ở màn hình lớn), làm mịn viền bằng FXAA. */
  setSize(width: number, height: number, samples: number) {
    if (this.scene.samples !== samples) {
      this.scene.samples = samples
      this.scene.dispose()
    }
    this.scene.setSize(width, height)
    this.blur.setSize(width, height)
    this.flat.setSize(samples ? 1 : width, samples ? 1 : height)
    this.smooth.uniforms.resolution!.value.set(1 / width, 1 / height)
  }

  private pass(gl: WebGLRenderer, material: FullScreenQuad['material'], target: WebGLRenderTarget | null) {
    this.quad.material = material
    gl.setRenderTarget(target)
    this.quad.render(gl)
  }

  render(gl: WebGLRenderer, scene: Scene, camera: Camera, bloom: boolean) {
    gl.setRenderTarget(this.scene)
    gl.render(scene, camera)
    const b = this.blur
    const auto = gl.autoClear
    gl.autoClear = false // mỗi lượt dưới đây đều phủ kín ảnh đích
    if (bloom) {
      b.materialHighPassFilter.uniforms.tDiffuse!.value = this.scene.texture
      this.pass(gl, b.materialHighPassFilter, b.renderTargetBright)
      let from = b.renderTargetBright
      b.separableBlurMaterials.forEach((m, i) => {
        m.uniforms.colorTexture!.value = from.texture
        m.uniforms.direction!.value = X
        this.pass(gl, m, b.renderTargetsHorizontal[i]!)
        m.uniforms.colorTexture!.value = b.renderTargetsHorizontal[i]!.texture
        m.uniforms.direction!.value = Y
        this.pass(gl, m, b.renderTargetsVertical[i]!)
        from = b.renderTargetsVertical[i]!
      })
      b.compositeMaterial.uniforms.bloomRadius!.value = b.radius
      this.pass(gl, b.compositeMaterial, b.renderTargetsHorizontal[0]!)
    }
    const u = this.output.uniforms
    u.tDiffuse!.value = this.scene.texture
    u.tBloom!.value = b.renderTargetsHorizontal[0]!.texture
    u.bloom!.value = bloom ? 1 : 0
    u.toneMappingExposure!.value = gl.toneMappingExposure
    if (this.scene.samples) this.pass(gl, this.output, null)
    else {
      this.pass(gl, this.output, this.flat)
      this.smooth.uniforms.tDiffuse!.value = this.flat.texture
      this.pass(gl, this.smooth, null)
    }
    gl.autoClear = auto
  }

  dispose() {
    this.scene.dispose()
    this.blur.dispose()
    this.output.dispose()
    this.flat.dispose()
    this.smooth.dispose()
    this.quad.dispose()
  }
}

/** Vẽ qua ảnh trung gian, kèm quầng sáng quanh đèn và cửa sổ khi `bloom`, khử răng cưa nhiều mẫu khi `fine`. Ưu tiên 1: thay lượt vẽ của R3F. */
export function Bloom({ bloom, fine }: { bloom: boolean; fine: boolean }) {
  const { gl, scene, camera, size, viewport } = useThree()
  const pipeline = useMemo(() => new Pipeline(), [])
  const dpr = viewport.dpr
  useEffect(() => {
    // Màn hình nét gấp đôi thì răng cưa đã nhỏ, hai mẫu là đủ.
    pipeline.setSize(Math.round(size.width * dpr), Math.round(size.height * dpr), !fine ? 0 : dpr >= 1.75 ? 2 : 4)
  }, [pipeline, size, dpr, fine])
  useEffect(() => pipeline.warm(gl, camera), [pipeline, gl, camera])
  useEffect(() => () => pipeline.dispose(), [pipeline])
  // Nhiều lượt vẽ một khung: cộng dồn cho bảng đo, không để mỗi lượt xoá số của lượt trước.
  useEffect(() => {
    gl.info.autoReset = false
    return () => {
      gl.info.autoReset = true
    }
  }, [gl])
  useFrame(() => {
    gl.info.reset()
    pipeline.render(gl, scene, camera, bloom)
  }, 1)
  return null
}

/** Bàn đang chuyển động mà vẽ chậm thì hạ mức hình (CN-17/AC-18). */
export function Watchdog({ onSlow }: { onSlow: (pace: Exclude<Pace, 'ok'>) => void }) {
  const run = useRef({ last: 0, moving: false, pace: createPace() })
  useFrame(() => {
    const r = run.current
    const now = performance.now()
    const pace = r.pace(now - r.last, r.moving)
    r.moving = lastMove() > r.last
    r.last = now
    if (pace !== 'ok') onSlow(pace)
  })
  return null
}
