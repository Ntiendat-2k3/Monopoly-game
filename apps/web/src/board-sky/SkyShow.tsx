import { useCallback, useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { Group } from 'three'
import type { BackdropProps } from '../board/Frame'
import { lake } from '../board/lake'
import { omens } from '../board/omens'
import { moved } from '../board/rest'
import { useCompiled } from '../board/warm'
import { shared } from '../board-v2/shared'
import { pause } from '../steps'
import { Air } from './Air'
import { Beasts, paintHero } from './Beasts'
import { Burst } from './Burst'
import { Coins, Gaze, Mood } from './Coins'
import { DIVED, acting, advance, depart, jump, lift, reset } from './direct'
import { Garden } from './Garden'
import { eat, hatch, keepUp, roofsOf, settle } from './kid'
import { Kids } from './Kids'
import { mood } from './look'
import { show, smooth } from './show'
import { Altar, Rock, Sky } from './Sky'
import { SkyView } from './SkyView'

const EXPOSURE = 0.92
/** Đĩa xúc xắc bay phía trên ổ rồng, hiện từ lúc tung tới khi quân đi xong. */
const DICE_HIGH = 4.6
/** Máy khựng hay tab vừa ẩn thì diễn bù cho kịp thẻ báo và tiếng, không diễn trễ. */
const CATCH_UP = 30

const PARTS = [Air, Rock, Altar, Garden, Sky, Coins, Gaze, Kids, Burst] as const

type Props = Pick<BackdropProps, 'isle' | 'sky' | 'levels' | 'round' | 'view' | 'still' | 'quality' | 'air'> & {
  /** Đang ở trên trời: máy quay phối cảnh thay máy của bàn; `gone`: rồng dưới hồ đã lặn khuất */
  onAir: (air: boolean, gone: boolean) => void
}

/** Rồng kéo đảo lên trời, rồi vườn địa đàng ở đó tới hết ván (CN-41). Gói riêng, chỉ tải khi sắp tới vòng 20. */
export function SkyShow({ isle, sky, levels, round, view, still, quality, air, onAir }: Props) {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const holder = useRef<Group>(null)
  const [ready, setReady] = useState(false)
  const beasts = useCallback(() => setReady(true), [])
  /** Dựng từng phần, mỗi nhịp một phần: ván đang chơi không đứng hình */
  const [built, setBuilt] = useState(0)
  useEffect(() => {
    if (built >= PARTS.length) return
    let alive = true
    void pause().then(() => alive && setBuilt(built + 1))
    return () => void (alive = false)
  }, [built])
  const whole = ready && built === PARTS.length
  const clock = useRef({ last: 0, seen: 0, dark: 1, gone: false })
  // Trụ và xích dưới lớp mây thì cắt đi; phải bật trước khi biên dịch.
  useState(() => (gl.localClippingEnabled = true))
  useCompiled(holder, whole)
  const shown = () => whole && holder.current?.visible === true

  const enter = useCallback(
    (gone: boolean) => {
      clock.current.gone = gone
      onAir(true, gone)
      invalidate()
    },
    [onAir, invalidate],
  )
  const leave = useCallback(() => {
    reset()
    paintHero(0)
    moved()
    lake.aloft = 0
    clock.current.gone = false
    onAir(false, false)
  }, [onAir])

  useEffect(() => {
    roofsOf(levels)
    invalidate()
  }, [levels, invalidate])
  const early = useRef(true)
  useEffect(() => {
    if (sky) keepUp(sky, round, early.current)
    early.current = false
    invalidate()
  }, [sky, round, invalidate])
  useEffect(() => {
    omens.skyComing = true
    return () => void (omens.skyComing = false)
  }, [])

  useEffect(
    () =>
      omens.listen((omen) => {
        if (!whole || !holder.current?.visible || still) return false
        invalidate()
        if (omen.kind === 'lift') {
          lift()
          enter(false)
          // Rồng dưới hồ lặn xuống trước đã.
          omens.send({ kind: 'dive' })
          return true
        }
        if (show.phase !== 'troi') return false
        if (omen.kind === 'hatch') hatch()
        else if (omen.kind === 'fly') depart(omen.gift, omen.side, omen.tiles)
        else if (omen.kind === 'feed') eat(omen.tiles)
        else if (omen.kind === 'perch') settle(omen.tile, omen.first)
        else if (omen.kind === 'rear' || omen.kind === 'roar') Object.assign(show, { flash: 0.5, quake: 0.6 })
        else return false
        return true
      }),
    [whole, still, enter, invalidate],
  )
  useEffect(
    () => () => {
      reset()
      paintHero(0)
      Object.assign(lake, { aloft: 0, busy: false, clear: 0 })
      gl.toneMappingExposure = EXPOSURE
    },
    [gl],
  )

  useFrame(() => {
    if (!shown()) return
    omens.skyComing = false
    // Vào ván lúc đảo đã bay, hay giảm chuyển động: tới thẳng cảnh cuối.
    if (isle === 'sky' && show.phase === 'yen') {
      jump()
      if (sky) keepUp(sky, round, true)
      lake.aloft = DICE_HIGH
      enter(true)
      moved()
    } else if (isle === '' && show.phase === 'troi') leave()
    const c = clock.current
    const [now, time] = [performance.now(), shared.uTime.value]
    const flowed = Math.min(0.1, Math.max(0, time - c.last))
    let owed = c.seen > 0 && acting() ? Math.min(CATCH_UP, Math.max(flowed, (now - c.seen) / 1000)) : flowed
    c.last = time
    c.seen = now
    const [was, split] = [show.phase, show.vo]
    for (; owed > 0; owed -= 0.1) advance(Math.min(0.1, owed))
    if (show.phase === 'yen') return
    if (was !== show.phase) lake.aloft = DICE_HIGH
    if (split !== show.vo || was !== show.phase) moved()
    if (!c.gone && show.t >= DIVED) enter(true)
    // Rồng dưới hồ còn đó thì nó lo ánh sáng và nhịp vẽ.
    if (!c.gone) return
    const busy = acting()
    if (busy && !lake.busy) invalidate()
    lake.busy = busy
    const len = show.phase === 'len'
    // Rồng phá mặt hồ thì đĩa xúc xắc chìm; ở trên trời nó hiện trên cao, từ lúc tung tới khi quân đi xong.
    lake.clear = len ? smooth(DIVED, 3.1, show.t) : 0
    const want = len ? 1 - 0.36 * smooth(0, 2, show.t) * (1 - smooth(9, 13, show.t)) : 1
    c.dark += (want - c.dark) * (1 - Math.exp(-Math.min(0.1, flowed + 0.001) * 2.2))
    gl.toneMappingExposure = EXPOSURE * (c.dark * (1 + (mood.expo.value - 1) * show.holy) + (show.flight === 'phat' ? 0.5 : 0.16) * show.flash)
  }, -1)

  return (
    <>
      <group ref={holder}>
        <Mood lit={quality > 0} />
        {PARTS.slice(0, built).map((Part, i) => (
          <Part key={i} />
        ))}
        <Beasts onReady={beasts} />
      </group>
      {air && <SkyView view={view} isle={isle} still={still} />}
    </>
  )
}
