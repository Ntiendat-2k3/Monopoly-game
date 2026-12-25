import { useEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MeshDepthMaterial, MeshStandardMaterial, type Mesh, type MeshStandardMaterial as Standard, type Object3D } from 'three'
import { fadingMaterial } from './fade'

/**
 * Vật liệu chung của mọi mô hình GLB: màu nằm ở đỉnh, phần tự sáng ở thuộc tính `aGlow`. Nhờ vậy mỗi mô hình là một lệnh vẽ
 * thay vì ba (Palette, Signal, Pulse), và cả bàn chỉ biên dịch một lần (CN-17/AC-06).
 */
function modelMaterial() {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aGlow;\nvarying vec3 vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;')
  }
  material.customProgramCacheKey = () => 'benden-model'
  return material
}

export const SOLID = modelMaterial()
/** Bản đục lưới từ cao độ `from`, dùng khi mô hình che quân. */
export const FADED = fadingMaterial(SOLID, 1.05)
/**
 * Bản riêng cho vật vẽ gộp nhiều chiếc một lệnh. Dùng chung một vật liệu cho cả hai kiểu thì three phải chọn lại chương trình vẽ
 * mỗi lần đổi kiểu, hàng chục lần một khung (CN-17/AC-20).
 */
export const SOLID_ROW = modelMaterial()
/** Nhà nào che quân thì mang `aFade` bằng 1. */
export const FADED_ROW = fadingMaterial(SOLID_ROW, 1.05, true)
/** Như trên, cho lượt vẽ bóng đổ. */
export const ROW_SHADOW = new MeshDepthMaterial()

/** Sơn mỗi hình một màu rồi gộp thành một hình: mọi phần vẽ trong một lệnh (CN-17/AC-20). Các hình đưa vào bị huỷ. */
export function painted(parts: readonly (readonly [BufferGeometry, string])[]): BufferGeometry {
  const position: number[] = []
  const normal: number[] = []
  const color: number[] = []
  const tint = new Color()
  for (const [shape, hex] of parts) {
    const flat = shape.index ? shape.toNonIndexed() : shape
    tint.set(hex)
    const { position: p, normal: n } = flat.attributes
    for (let i = 0; i < p!.count; i++) {
      position.push(p!.getX(i), p!.getY(i), p!.getZ(i))
      normal.push(n!.getX(i), n!.getY(i), n!.getZ(i))
      color.push(tint.r, tint.g, tint.b)
    }
    shape.dispose()
  }
  const whole = new BufferGeometry()
  whole.setAttribute('position', new Float32BufferAttribute(position, 3))
  whole.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  whole.setAttribute('color', new Float32BufferAttribute(color, 3))
  return whole
}

/** Men bóng của xúc xắc, cốc và đĩa. */
export const GLAZE = new MeshStandardMaterial({ vertexColors: true, roughness: 0.32 })

/** Gộp các phần của một mẫu; mẫu xuất từ Blender không có phép biến đổi riêng ở từng phần. */
export function mergeModel(root: Object3D): BufferGeometry {
  const position: number[] = []
  const normal: number[] = []
  const color: number[] = []
  const glow: number[] = []
  const index: number[] = []
  const tint = new Color()
  root.traverse((o) => {
    const mesh = o as Mesh
    if (!mesh.isMesh) return
    const { attributes, index: order } = mesh.geometry
    const material = mesh.material as Standard
    const base = position.length / 3
    const shine = material.emissiveIntensity
    for (let i = 0; i < attributes.position!.count; i++) {
      position.push(attributes.position!.getX(i), attributes.position!.getY(i), attributes.position!.getZ(i))
      normal.push(attributes.normal!.getX(i), attributes.normal!.getY(i), attributes.normal!.getZ(i))
      if (attributes.color) tint.fromBufferAttribute(attributes.color as Float32BufferAttribute, i)
      else tint.copy(material.color)
      color.push(tint.r, tint.g, tint.b)
      glow.push(material.emissive.r * shine, material.emissive.g * shine, material.emissive.b * shine)
    }
    if (order) for (let i = 0; i < order.count; i++) index.push(base + order.getX(i))
    else for (let i = 0; i < attributes.position!.count; i++) index.push(base + i)
  })
  const merged = new BufferGeometry()
  merged.setAttribute('position', new Float32BufferAttribute(position, 3))
  merged.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  merged.setAttribute('color', new Float32BufferAttribute(color, 3))
  merged.setAttribute('aGlow', new Float32BufferAttribute(glow, 3))
  merged.setIndex(index)
  merged.computeBoundingBox()
  merged.computeBoundingSphere()
  return merged
}

const merged = new WeakMap<Object3D, BufferGeometry>()

/** Hình đã gộp của một mẫu; dùng chung cho mọi chỗ đặt mẫu đó nên người dùng không được huỷ (`dispose={null}`). */
export function useModel(url: string): BufferGeometry {
  const { scene } = useGLTF(url)
  const invalidate = useThree((s) => s.invalidate)
  const geometry = useMemo(() => {
    const known = merged.get(scene)
    if (known) return known
    const made = mergeModel(scene)
    merged.set(scene, made)
    return made
  }, [scene])
  const seen = useRef<BufferGeometry>(null)
  useEffect(() => {
    if (seen.current === geometry) return
    seen.current = geometry
    invalidate()
  }, [geometry, invalidate])
  return geometry
}
