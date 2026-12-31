import { useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { Group } from 'three'
import { tetDay } from '@benden/rules'
import type { BackdropProps } from '../board/Frame'
import { useAmbient } from '../board/ambient'
import { dusk } from '../board/dusk'
import { omens } from '../board/omens'
import { moved } from '../board/rest'
import { useCompiled } from '../board/warm'
import { village, type Village } from './build'
import { appear, layersOf } from './days'
import { drawFloor, type Layer } from './kit'
import { tet } from './matter'
import { Mood } from './Mood'

/** Một lớp cảnh hiện ra trong bao lâu, giây; cả phố treo đèn thì lâu hơn. */
const COME: Partial<Record<Layer, number>> = { lanterns: 3.2, flowers: 2.4 }
const [COME_IN, GO] = [1.5, 0.6]
/** Trời tối hay sáng lại trong chừng này. */
const TURN = 1.6

type Props = Pick<BackdropProps, 'isle' | 'day' | 'quality' | 'alive' | 'still'> & {
  /** Cảnh đã hiện: nền trơn nhường chỗ */
  onShown: (shown: boolean) => void
}

/** Làng ăn Tết quanh bàn chữ U, mỗi vòng một ngày (CN-42). Gói riêng, chỉ tải khi sắp tới vòng 21. */
export function TetShow({ isle, day, quality, alive, still, onShown }: Props) {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const holder = useRef<Group>(null)
  const [built, setBuilt] = useState<Village | null>(null)
  const light = quality === 0
  useEffect(() => {
    let alive = true
    village(light).then(
      (v) => alive && setBuilt(v),
      (err: unknown) => {
        omens.tetComing = false
        console.warn('Không dựng được cảnh Tết', err)
      },
    )
    return () => void (alive = false)
  }, [light])
  useCompiled(holder, built !== null)
  useEffect(() => {
    omens.tetComing = true
    return () => {
      omens.tetComing = false
      dusk.value = 0
      onShown(false)
    }
  }, [onShown])

  const here = isle === 'tet'
  /** Từng lớp đang hiện tới đâu */
  const grown = useRef(new Map<Layer, number>())
  const seen = useRef<{ built: Village | null; day: number }>({ built: null, day: 0 })
  const busy = useRef(false)
  const shown = useRef(false)

  useAmbient(alive && here, (t) => void (here && (tet.uTime.value = t)), () => here && busy.current)

  useFrame(({ camera, size }, tick) => {
    const root = holder.current
    if (!root?.visible || !built) return
    omens.tetComing = false
    built.root.visible = here
    if (shown.current !== here) onShown((shown.current = here))
    if (!here) return
    const dt = Math.min(tick, 0.1)
    const on = layersOf(day)
    const s = seen.current
    // Vào ván, hay vừa đổi mức hình: vào thẳng cảnh của ngày, không diễn lại (CN-42/AC-21).
    const jump = still || s.built !== built || s.day === 0
    if (s.day !== day || s.built !== built) drawFloor(built.kit, on)
    let growing = false
    for (const [name, group] of built.kit.layers) {
      if (name === 'always') continue
      const goal = Number(on.has(name))
      const was = grown.current.get(name) ?? 0
      if (was === goal && !jump) continue
      const k = jump ? goal : goal > was ? Math.min(1, was + dt / (COME[name] ?? COME_IN)) : Math.max(0, was - dt / GO)
      grown.current.set(name, k)
      appear(group, k)
      growing ||= k !== goal
      if (name === 'lanterns') built.unfurl(k)
      moved()
    }
    const now = tetDay(day)
    const first = now.key === 'chap25'
    const ease = (uniform: { value: number }, goal: number, seconds: number) => {
      const gap = goal - uniform.value
      if (gap === 0) return
      const step = jump ? 1 : dt / seconds
      uniform.value = Math.abs(gap) <= step ? goal : uniform.value + Math.sign(gap) * step
      growing ||= uniform.value !== goal
    }
    ease(dusk, Number(now.night), TURN)
    ease(tet.uGloom, Number(first), TURN)
    ease(tet.uFair, Number(!first), 2.2)
    ease(tet.uMoon, Number(now.key === 'ram'), TURN)
    seen.current = { built, day }
    busy.current = growing
    if (growing) invalidate()
    built.move(tet.uTime.value)
    camera.updateMatrixWorld()
    tet.uPixels.value = (camera.projectionMatrix.elements[5]! * size.height * gl.getPixelRatio()) / 2
  })

  return (
    <>
      <group ref={holder}>{built && <primitive object={built.root} />}</group>
      <Mood on={here && built !== null} lit={quality > 0} />
    </>
  )
}
