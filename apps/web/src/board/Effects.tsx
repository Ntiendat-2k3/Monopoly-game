import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { HalfFloatType, Vector2, WebGLRenderTarget } from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import type { Quality } from './look'

/** Quầng sáng quanh đèn và cửa sổ, chỉ ở mức hình cao nhất. Ưu tiên 1: thay lượt vẽ của R3F. */
export function Bloom() {
  const { gl, scene, camera, size, viewport } = useThree()
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }))
    c.addPass(new RenderPass(scene, camera))
    c.addPass(new UnrealBloomPass(new Vector2(1, 1), 0.3, 0.5, 1.25))
    c.addPass(new OutputPass())
    return c
  }, [gl, scene, camera])
  useEffect(() => {
    composer.setPixelRatio(viewport.dpr)
    composer.setSize(size.width, size.height)
  }, [composer, size, viewport.dpr])
  useEffect(
    () => () => {
      composer.passes.forEach((p) => p.dispose())
      composer.dispose()
    },
    [composer],
  )
  // Nhiều lượt vẽ một khung: cộng dồn cho bảng đo, không để mỗi lượt xoá số của lượt trước.
  useEffect(() => {
    gl.info.autoReset = false
    return () => {
      gl.info.autoReset = true
    }
  }, [gl])
  useFrame(() => {
    gl.info.reset()
    composer.render()
  }, 1)
  return null
}

/** Chuỗi khung liền nhau đủ dài mới xét, để lần tải mẫu hay dựng bóng đầu tiên không bị tính. */
const WINDOW = 24
const SLOW_MS = 34

/** Bàn đang chuyển động mà vẽ chậm hơn 30 khung mỗi giây thì hạ một mức hình. */
export function Watchdog({ quality, onSlow }: { quality: Quality; onSlow: () => void }) {
  const run = useRef({ last: 0, times: [] as number[] })
  useFrame(() => {
    const r = run.current
    const now = performance.now()
    const gap = now - r.last
    r.last = now
    // Vẽ theo yêu cầu: khoảng nghỉ dài là không có gì để vẽ, không phải chậm.
    if (gap > 400) {
      r.times = []
      return
    }
    r.times.push(gap)
    if (r.times.length < WINDOW) return
    const sorted = [...r.times].sort((a, b) => a - b)
    r.times = []
    if (quality > 0 && sorted[WINDOW / 2]! > SLOW_MS) onSlow()
  })
  return null
}
