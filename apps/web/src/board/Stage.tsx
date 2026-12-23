import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useThree } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { AdditiveBlending, Matrix4, PerspectiveCamera, PMREMGenerator, type InstancedMesh, type WebGLRenderTarget } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { glowTexture, paint, type Quality } from './look'
import { compileAhead } from './warm'

const LAMPS = [
  [3.62, 3.62], [-3.62, 3.62], [3.62, -3.62], [-3.62, -3.62],
  [0, 3.66], [3.66, 0], [-3.66, 0], [0, -3.66],
] as const
const POSTS = [-3, -2, -1, 0, 1, 2, 3].flatMap((i) => [[i * 1.15, 3.76], [3.76, i * 1.15], [i * 1.15, -3.76], [-3.76, i * 1.15]] as const)

/** Nhiều khối giống nhau ở cùng một cao độ, vẽ trong một lệnh. */
function Copies({ spots, y, children }: { spots: readonly (readonly [number, number])[]; y: number; children: ReactNode }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = new Matrix4()
    spots.forEach(([x, z], i) => mesh.current!.setMatrixAt(i, m.makeTranslation(x, y, z)))
    mesh.current!.instanceMatrix.needsUpdate = true
  }, [spots, y])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, spots.length]} frustumCulled={false} castShadow>
      {children}
    </instancedMesh>
  )
}

/**
 * Ánh sáng phản chiếu nhẹ trên mọi vật; dựng lại khi ngữ cảnh WebGL được trả lại. Việc này nặng nên làm ở một nhịp
 * riêng, xong thì gọi `onReady` để phần biên dịch ngầm biết mà bắt đầu.
 */
function Reflections({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    let target: WebGLRenderTarget | null = null
    let alive = true
    const room = new RoomEnvironment()
    const timer = setTimeout(async () => {
      // Biên dịch ngầm vật liệu của căn phòng mẫu trước, để lúc chụp trang không đứng chờ GPU.
      await compileAhead(gl, room, new PerspectiveCamera(90, 1), room, false)
      if (!alive) return
      const maker = new PMREMGenerator(gl)
      target = maker.fromScene(room, 0.04)
      maker.dispose()
      scene.environment = target.texture
      scene.environmentIntensity = 0.16
      invalidate()
      onReady()
    })
    return () => {
      alive = false
      clearTimeout(timer)
      room.dispose()
      scene.environment = null
      target?.dispose()
    }
  }, [gl, scene, invalidate, onReady])
  return null
}

function drawSea(g: CanvasRenderingContext2D) {
  const shade = g.createRadialGradient(1024, 1024, 120, 1024, 1024, 1024)
  shade.addColorStop(0, '#2B7C9E')
  shade.addColorStop(0.36, '#1C5684')
  shade.addColorStop(0.62, '#17386D')
  shade.addColorStop(1, '#101F4B')
  g.fillStyle = shade
  g.fillRect(0, 0, 2048, 2048)
  // Dãy số cố định: sóng nằm đúng một chỗ ở mọi máy.
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  g.translate(1024, 1024)
  g.rotate(-Math.PI / 4)
  g.lineCap = 'round'
  for (let i = 0; i < 900; i++) {
    const x = (random() - 0.5) * 2600
    const y = (random() - 0.5) * 2600
    const l = 8 + random() * 34
    g.strokeStyle = `rgba(${random() > 0.86 ? '255,214,140' : '150,215,240'},${0.06 + random() * 0.2})`
    g.lineWidth = 1.5 + random() * 2
    g.beginPath()
    g.moveTo(x - l, y)
    g.quadraticCurveTo(x, y - 4, x + l, y)
    g.stroke()
  }
}

/** Biển đêm và bóng của cầu gỗ trên mặt nước. */
function Sea() {
  const [sea, shade] = useMemo(
    () => [
      paint(2048, 2048, drawSea),
      paint(128, 128, (g) => {
        // Tô mờ bằng viền bóng: `filter` của canvas không có trên Safari.
        g.shadowColor = '#06122F'
        g.shadowBlur = 14
        g.shadowOffsetX = 200
        g.fillStyle = '#06122F'
        g.fillRect(-181, 19, 90, 90)
      }),
    ],
    [],
  )
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh position={[0, 0, -0.75]}>
        <planeGeometry args={[34, 34]} />
        <meshBasicMaterial map={sea} />
      </mesh>
      <mesh position={[0.2, -0.2, -0.74]}>
        <planeGeometry args={[11.6, 11.6]} />
        <meshBasicMaterial map={shade} transparent opacity={0.7} depthWrite={false} />
      </mesh>
    </group>
  )
}

function Lamps({ quality }: { quality: Quality }) {
  const glow = useMemo(glowTexture, [])
  return (
    <group>
      <Copies spots={LAMPS} y={0.25}>
        <cylinderGeometry args={[0.018, 0.026, 0.5, 8]} />
        <meshStandardMaterial color="#3B2A4C" />
      </Copies>
      <Copies spots={LAMPS} y={0.54}>
        <sphereGeometry args={[0.062, 16, 12]} />
        <meshStandardMaterial color="#FFD98A" emissive="#FFB648" emissiveIntensity={3.2} />
      </Copies>
      {LAMPS.map(([x, z]) => (
        <group key={`${x},${z}`}>
          <mesh position={[x * 0.93, 0.03, z * 0.93]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.9, 1.9]} />
            <meshBasicMaterial map={glow} color="#FFA54A" transparent opacity={0.45} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
          {/* Có quầng sáng thật thì ẩn, không gỡ: hạ mức hình khỏi phải biên dịch thêm. */}
          <sprite position={[x, 0.54, z]} scale={0.62} visible={quality <= 1}>
            <spriteMaterial map={glow} color="#FFC46B" transparent opacity={0.75} blending={AdditiveBlending} depthWrite={false} />
          </sprite>
        </group>
      ))}
    </group>
  )
}

/** Cảnh nền của bàn: ánh trăng, biển, cầu gỗ, đèn bến (CN-25). Không đổi theo ván. */
export function Stage({ quality, onLit }: { quality: Quality; onLit: () => void }) {
  return (
    <>
      {/* Mức nhẹ nhất bỏ phản chiếu, bù bằng ánh sáng đều. */}
      {quality > 0 ? <Reflections onReady={onLit} /> : <ambientLight color="#C9D2FF" intensity={0.35} />}
      <hemisphereLight args={['#A9C4FF', '#2A2F66', 0.62]} />
      <directionalLight
        position={[-3, 11, 7]}
        color="#FFDDB0"
        intensity={1.45}
        castShadow={quality > 0}
        shadow-mapSize={[2048, 2048]}
        shadow-radius={3}
        shadow-bias={-0.0006}
      >
        <orthographicCamera attach="shadow-camera" args={[-7, 7, 7, -7, 0.5, 30]} />
      </directionalLight>
      <Sea />
      <RoundedBox args={[7.5, 0.42, 7.5]} radius={0.14} position={[0, -0.36, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#7A4B3A" roughness={0.75} />
      </RoundedBox>
      <RoundedBox args={[7.34, 0.1, 7.34]} radius={0.048} position={[0, -0.12, 0]} receiveShadow>
        <meshStandardMaterial color="#A66A4B" roughness={0.75} />
      </RoundedBox>
      <Copies spots={POSTS} y={-0.45}>
        <cylinderGeometry args={[0.085, 0.085, 0.85, 12]} />
        <meshStandardMaterial color="#5B362D" roughness={0.9} />
      </Copies>
      <Lamps quality={quality} />
    </>
  )
}
