import { Box3, Ray, Vector3, type Camera, type Material } from 'three'

/**
 * Vật liệu có phần đục lưới điểm: từ cao độ `from` của mẫu trở lên chỉ còn một nửa điểm ảnh, xen kẽ như bàn cờ.
 * `perInstance`: bật tắt theo thuộc tính `aFade` của từng công trình vẽ gộp; không thì luôn bật.
 */
export function fadingMaterial(source: Material, from: number, perInstance: boolean): Material {
  const material = source.clone()
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${perInstance ? 'attribute float aFade;\n' : ''}varying float vFade;\nvarying float vLevel;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFade = ${perInstance ? 'aFade' : '1.0'};\nvLevel = position.y;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFade;\nvarying float vLevel;')
      .replace(
        'void main() {',
        `void main() {\nif (vFade > 0.5 && vLevel > ${from.toFixed(2)} && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) > 0.5) discard;`,
      )
  }
  material.customProgramCacheKey = () => `benden-fade-${from}-${perInstance}`
  return material
}

const ray = new Ray()
const box = new Box3()

/** Phần dễ che của một mẫu, theo đơn vị của mẫu: nửa rộng, nửa sâu, từ cao độ nào tới đâu. */
export type Volume = { wide: number; deep: number; from: number; top: number }

/** Phần đó của mô hình đặt ở `b` có nằm giữa camera và một trong các điểm không. */
export function hides(camera: Camera, b: { x: number; z: number; yaw: number; scale: number }, volume: Volume, points: readonly Vector3[]): boolean {
  // Camera trực giao: mọi tia nhìn song song, đi ngược hướng nhìn.
  camera.getWorldDirection(ray.direction).negate()
  const wide = volume.wide * b.scale
  const deep = volume.deep * b.scale
  const turned = Math.abs(Math.sin(b.yaw)) > 0.5
  const hx = turned ? deep : wide
  const hz = turned ? wide : deep
  box.min.set(b.x - hx, volume.from * b.scale, b.z - hz)
  box.max.set(b.x + hx, volume.top * b.scale, b.z + hz)
  return points.some((p) => {
    ray.origin.copy(p)
    return ray.intersectsBox(box)
  })
}
