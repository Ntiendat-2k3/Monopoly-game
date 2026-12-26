import { MathUtils, type Camera, type Group } from 'three'

/** Khổ tấm hình của quân. */
export const CARD = [0.62, 0.775] as const
/** Nhìn cả bàn thì quân to lên cho dễ thấy: độ phóng 30 gấp rưỡi, từ 80 trở đi đúng cỡ (số của bản mẫu). */
const sizeAt = (zoom: number) => MathUtils.clamp(1.8 - zoom * 0.01, 1, 1.5)
/** Nhìn gần thẳng từ trên xuống thì tấm hình ngả ra và nhấc lên, không thì chỉ thấy mép giấy. */
const HOVER = 0.9

export type Eye = { facing: number; steep: number; lean: number; size: number }

/** Camera đang nhìn từ đâu, để tấm hình đứng quay mặt về đó. */
export function eyeOf(camera: Camera & { zoom?: number }): Eye {
  const m = camera.matrixWorld.elements
  const steep = Math.asin(MathUtils.clamp(m[9]!, -1, 1))
  return { facing: Math.atan2(m[8]!, m[10]!), steep, lean: MathUtils.smoothstep(steep, 0.8, 1.1), size: sizeAt(camera.zoom ?? 80) }
}

/** Dựng tấm hình cỡ `k` lên khỏi chỗ đang đứng, mặt về phía người xem. */
export function stand(group: Group, eye: Eye, k: number) {
  group.position.y += MathUtils.lerp(0.04 + (CARD[1] / 2) * k, HOVER, eye.lean)
  group.scale.setScalar(k)
  group.rotation.set(-eye.steep * eye.lean, eye.facing, 0, 'YXZ')
}
