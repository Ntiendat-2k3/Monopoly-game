import { useCallback, useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3, type Group } from 'three'
import { tetDay } from '@benden/rules'
import type { BackdropProps } from '../board/Frame'
import { useAmbient } from '../board/ambient'
import { dusk } from '../board/dusk'
import { FOLDED, fold } from '../board/fold'
import { lake } from '../board/lake'
import { placeNow } from '../board/layout'
import { omens } from '../board/omens'
import { moved } from '../board/rest'
import { useCompiled } from '../board/warm'
import { veil } from './air'
import { village, type Village } from './build'
import { appear, layersOf } from './days'
import { Film } from './Film'
import { BANGS } from './fireworks'
import { HALL_Z } from './homes'
import { drawFloor, type Layer } from './kit'
import { smooth, tet } from './matter'
import { Mood } from './Mood'
import { LONG, MIDNIGHT, SWAP, VEILED, begin, scene, since } from './show'

/** Một lớp cảnh hiện ra trong bao lâu, giây; cả phố treo đèn thì lâu hơn. */
const COME: Partial<Record<Layer, number>> = { lanterns: 2.3, flowers: 2 }
const [COME_IN, GO] = [1.5, 0.6]
/** Trời tối hay sáng lại trong chừng này. */
const TURN = 1.6
const DOOR = new Vector3(0, 0.9, HALL_Z + 4.2)

type Props = Pick<BackdropProps, 'isle' | 'day' | 'quality' | 'alive' | 'still' | 'view' | 'air' | 'playing'> & {
  onAir: (air: boolean) => void
  /** Cảnh đã hiện: nền trơn nhường chỗ */
  onShown: (shown: boolean) => void
}

/** Làng ăn Tết quanh bàn chữ U, mỗi vòng một ngày (CN-42). Gói riêng, chỉ tải khi sắp tới vòng 21. */
export function TetShow({ isle, day, quality, alive, still, view, air, playing, onAir, onShown }: Props) {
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

  /** Hết cảnh lớn, hay người chơi đã đi tiếp: trả máy quay và bàn về như thường. */
  const cut = useCallback(() => {
    scene.kind = ''
    fold.x = 0
    veil.value = 0
    lake.quake = 0
    built?.coins.clear()
    built?.night.set(-1)
    if (built) built.curtain.visible = false
    onAir(false)
    moved()
    invalidate()
  }, [built, onAir, invalidate])
  useEffect(() => {
    omens.tetComing = true
    return () => {
      omens.tetComing = false
      dusk.value = 0
      onShown(false)
    }
  }, [onShown])
  useEffect(() => () => void (scene.kind !== '' && cut()), [cut])

  const here = isle === 'tet'
  useEffect(
    () =>
      omens.listen((omen) => {
        if (omen.kind === 'calm') {
          if (scene.kind !== '') cut()
          return false
        }
        if (!built || !holder.current?.visible || still) return false
        if (omen.kind === 'feast') begin('feast')
        else if (!here) return false
        else if (omen.kind === 'lanterns' || omen.kind === 'new-year') {
          begin(omen.kind, omen.tiles)
          for (const tile of omen.tiles) {
            const { x, z } = placeNow(tile)
            const spot = new Vector3(x * 0.96, 0.4, z)
            if (omen.kind === 'lanterns') built.coins.toss(spot, DOOR, 0.7, 7, 0.2)
            else built.coins.toss(new Vector3(x * 0.7, 8, z - 1.5), spot, MIDNIGHT + 0.1, 12, 0.35)
          }
          onAir(true)
        } else if (omen.kind !== 'day') return false
        invalidate()
        return true
      }),
    [built, here, still, cut, onAir, invalidate],
  )

  /** Từng lớp đang hiện tới đâu */
  const grown = useRef(new Map<Layer, number>())
  const seen = useRef<{ built: Village | null; day: number }>({ built: null, day: 0 })
  const busy = useRef(false)
  const shown = useRef(false)

  useAmbient(alive && here, (t) => void (here && (tet.uTime.value = t)), () => here && busy.current)

  // Trước quân, máy quay: ô đang bay tới đâu, hoa che màn tới đâu.
  useFrame(() => {
    if (scene.kind === '' || !built) return
    const t = since(scene.start)
    // Người chơi tung tiếp giữa cảnh thì thôi diễn.
    if (t > LONG[scene.kind] + (scene.kind === 'feast' && !here ? 4 : 0) || (scene.kind !== 'feast' && (playing.current?.start ?? 0) > scene.start)) return cut()
    if (scene.kind === 'feast') {
      if (here && scene.arrived === 0) scene.arrived = performance.now()
      const landed = scene.arrived ? since(scene.arrived) : 0
      fold.x = here ? SWAP + landed : 0
      if (fold.x > FOLDED) fold.x = 0
      if (t > VEILED && !air) onAir(true)
      veil.value = smooth(0.7, 1.55, t) * (1 - (scene.arrived ? smooth(0.2, 1.3, landed) : 0))
      built.curtain.visible = veil.value > 0.001
      lake.quake = 0
    }
    if (scene.kind === 'new-year') lake.quake = BANGS.reduce<number>((sum, at) => sum + Math.max(0, 0.16 - Math.abs(t - MIDNIGHT - at - 0.08)), 0)
    moved()
    invalidate()
  }, -3)

  useFrame(({ camera, size }, tick) => {
    const root = holder.current
    if (!root?.visible || !built) return
    omens.tetComing = false
    built.root.visible = here
    if (shown.current !== here) onShown((shown.current = here))
    const t = scene.kind === '' ? -1 : since(scene.start)
    built.coins.set(t)
    built.night.set(scene.kind === 'new-year' ? t : -1)
    built.sky.visible = air
    if (!here) {
      seen.current.day = 0
      return
    }
    const dt = Math.min(tick, 0.1)
    // Đêm 30 xuống ngay từ lúc đếm ngược, chưa đợi tới lúc tiền về.
    const today = scene.kind === 'new-year' && !tetDay(day).night ? day + 1 : day
    const on = layersOf(today)
    const s = seen.current
    // Vào ván, hay vừa đổi mức hình: vào thẳng cảnh của ngày, không diễn lại (CN-42/AC-21).
    const jump = still || s.built !== built || s.day === 0
    if (s.day !== today || s.built !== built) drawFloor(built.kit, on)
    let growing = false
    for (const [name, group] of built.kit.layers) {
      if (name === 'always') continue
      const rising = name === 'town'
      const goal = rising && scene.kind === 'feast' ? Math.min(1, (scene.arrived ? since(scene.arrived) : 0) / 5) : Number(rising || on.has(name))
      const was = grown.current.get(name) ?? 0
      if (was === goal && !jump) continue
      const k = jump || rising ? goal : goal > was ? Math.min(1, was + dt / (COME[name] ?? COME_IN)) : Math.max(0, was - dt / GO)
      grown.current.set(name, k)
      appear(group, k)
      growing ||= k !== goal
      if (name === 'lanterns') built.unfurl(k)
      moved()
    }
    const now = tetDay(today)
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
    seen.current = { built, day: today }
    busy.current = growing
    if (growing) invalidate()
    built.move(tet.uTime.value)
    camera.updateMatrixWorld()
    tet.uPixels.value = (camera.projectionMatrix.elements[5]! * size.height * gl.getPixelRatio()) / 2
  })

  return (
    <>
      <group ref={holder}>
        {built && <primitive object={built.root} />}
        {built && <primitive object={built.curtain} />}
      </group>
      <Mood on={here && built !== null} lit={quality > 0} />
      {air && <Film view={view} />}
    </>
  )
}
