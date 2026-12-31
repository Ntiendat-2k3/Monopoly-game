import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, DirectionalLight, Fog, HemisphereLight } from 'three'
import { dusk } from '../board/dusk'
import { SUN } from '../board-v2/shared'
import { tet } from './matter'
import { scene as show } from './show'

type Light = { sky: Color; earth: Color; sun: Color }
/** Sương che chân trời lúc máy quay hạ thấp. */
const HAZE = { day: new Color('#c3dde6'), night: new Color('#22142c'), gloom: new Color('#d9c6a6') }
const light = (sky: string, earth: string, sun: string): Light => ({ sky: new Color(sky), earth: new Color(earth), sun: new Color(sun) })
const DAY = light('#CFE6FF', '#7A6146', '#ffe6c0')
/** Trên bàn thì ấm như đứng dưới lồng đèn; phố xá tự nhuộm xanh lại ở `matter`. */
const NIGHT = light('#ffd9b8', '#a85a38', '#93a4ff')
/** Chiều 25 tháng Chạp: trời cuối năm hanh vàng. */
const GLOOM = light('#dcd6cc', '#7f6a50', '#ffcf94')
/** Sương của `Stage`: xa quá tầm nhìn. */
const CLEAR = { near: 5000, far: 6000 }
/** Độ sáng của `Stage`: nắng, phản chiếu, phơi sáng. */
const PLAIN = { sun: SUN.power, around: 0.78, exposure: 0.92 }

/** Đổi nắng, ánh trời theo ngày đêm của làng. Rời làng thì trả lại như cũ. */
export function Mood({ on, lit }: { on: boolean; lit: boolean }) {
  const scene = useThree((s) => s.scene)
  const gl = useThree((s) => s.gl)
  const found = useRef<{ sun: DirectionalLight; sky: HemisphereLight } | null>(null)
  useEffect(() => {
    if (!on) return
    return () => {
      const l = found.current
      gl.toneMappingExposure = PLAIN.exposure
      scene.environmentIntensity = PLAIN.around
      if (scene.fog instanceof Fog) Object.assign(scene.fog, CLEAR)
      if (!l) return
      l.sun.color.set(SUN.color)
      l.sun.intensity = PLAIN.sun
      l.sky.color.set('#CFE6FF')
      l.sky.groundColor.set('#6A5A40')
      l.sky.intensity = lit ? 0.3 : 2.2
    }
  }, [on, lit, gl, scene])
  useFrame(({ camera }) => {
    if (!on) return
    // `Stage` dựng lại đèn sau khi mất ngữ cảnh.
    if (!found.current?.sun.parent) {
      const [sun, sky] = [scene.getObjectsByProperty('isDirectionalLight', true)[0], scene.getObjectsByProperty('isHemisphereLight', true)[0]]
      if (!(sun instanceof DirectionalLight) || !(sky instanceof HemisphereLight)) return
      found.current = { sun, sky }
    }
    const { sun, sky } = found.current
    const night = dusk.value
    const gloom = tet.uGloom.value * (1 - night)
    sky.color.lerpColors(DAY.sky, NIGHT.sky, night).lerp(GLOOM.sky, gloom * 0.8)
    sky.groundColor.lerpColors(DAY.earth, NIGHT.earth, night).lerp(GLOOM.earth, gloom * 0.6)
    sun.color.lerpColors(DAY.sun, NIGHT.sun, night).lerp(GLOOM.sun, gloom * 0.8)
    sun.intensity = PLAIN.sun - 2.5 * night - 0.9 * gloom
    // Mức thấp không có ảnh phản chiếu, chỉ có ánh sáng đều bù vào.
    sky.intensity = lit ? 0.45 + 1.25 * night + 0.1 * gloom : 2.2 - 0.3 * night
    scene.environmentIntensity = 0.62 - 0.5 * night
    gl.toneMappingExposure = PLAIN.exposure + 0.1 * night
    if (!(scene.fog instanceof Fog)) return
    const far = camera.userData.far as number | undefined
    if (show.kind === '' || far === undefined) Object.assign(scene.fog, CLEAR)
    else {
      Object.assign(scene.fog, { near: far + 24 - 16 * gloom, far: far + 140 - 62 * gloom })
      scene.fog.color.lerpColors(HAZE.day, HAZE.night, night).lerp(HAZE.gloom, gloom * 0.9)
    }
  })
  return null
}
