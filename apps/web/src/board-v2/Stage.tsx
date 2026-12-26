import { useEffect, useLayoutEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { BackSide, Mesh, PMREMGenerator, PerspectiveCamera, Scene, ShaderMaterial, SphereGeometry, type WebGLRenderTarget } from 'three'
import type { Quality } from '../board/look'
import { compileAhead } from '../board/warm'
import { shine } from './materials'
import { SKY_GLSL, SUN, shared } from './shared'

/** Phản chiếu và ánh sáng tản lấy từ ảnh trời. Nằm trên GPU nên mất ngữ cảnh thì phải dựng lại (đổi `key`). */
function Sky({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    let target: WebGLRenderTarget | null = null
    let alive = true
    const room = new Scene()
    const dome = new Mesh(
      new SphereGeometry(80, 32, 20),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        toneMapped: false,
        uniforms: shared,
        vertexShader: 'varying vec3 at; void main() { at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 at; ${SKY_GLSL} void main() { vec3 d = normalize(at); d.y = abs(d.y); gl_FragColor = vec4(sky(d, 1.6), 1.0); }`,
      }),
    )
    room.add(dome)
    const timer = setTimeout(async () => {
      await compileAhead(gl, room, new PerspectiveCamera(90, 1), room)
      if (!alive) return
      const maker = new PMREMGenerator(gl)
      target = maker.fromScene(room, 0.01, 0.1, 100)
      maker.dispose()
      scene.environment = target.texture
      scene.environmentIntensity = 0.78
      invalidate()
      onReady()
    })
    return () => {
      alive = false
      clearTimeout(timer)
      dome.geometry.dispose()
      dome.material.dispose()
      scene.environment = null
      target?.dispose()
    }
  }, [gl, scene, invalidate, onReady])
  return null
}

const AT = SUN.from.clone().multiplyScalar(24)

/** Nắng ban ngày, số lấy từ bản mẫu "Đảo thật và rồng". */
export function Stage({ quality, onLit }: { quality: Quality; onLit: () => void }) {
  const lit = quality > 0
  useLayoutEffect(() => {
    shine.value = lit ? 1 : 0
  }, [lit])
  return (
    <>
      {/* Mức nhẹ nhất bỏ phản chiếu, bù bằng ánh sáng đều. */}
      {lit && <Sky onReady={onLit} />}
      <hemisphereLight args={['#CFE6FF', '#6A5A40', lit ? 0.3 : 2.2]} />
      <directionalLight
        position={AT}
        color={SUN.color}
        intensity={SUN.power}
        castShadow={lit}
        shadow-mapSize={[2048, 2048]}
        shadow-radius={2.2}
        shadow-bias={-0.0004}
        shadow-normalBias={0.018}
      >
        <orthographicCamera attach="shadow-camera" args={[-10, 10, 10, -10, 1, 50]} />
      </directionalLight>
    </>
  )
}
