import { memo, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { AddEquation, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, type Group } from 'three'
import { useAmbient } from '../board/ambient'
import { lake as show } from '../board/lake'
import { surf, swell } from '../board/surf'
import { once } from '../steps'
import { Sinking } from './Sinking'
import { along, circle, ringMesh, type Ring } from './rings'
import { SKY_GLSL, shared } from './shared'
import { SHORE_GLSL, WATER_Y } from './shore'
import { SAG_GLSL, SAG_DEEP, island } from './split'

/**
 * Mặt nước trong suốt đè lên đất và đáy biển: phản chiếu trời, nắng loé, bọt. Màu nước nông sâu do vật nằm dưới tự pha
 * (`underwater`), nên chỗ nông nhìn thấy đáy. `lite`: bản cho máy vẽ bằng CPU, bớt lần đọc ảnh.
 */
function waterMaterial(lake: boolean, lite: boolean) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    defines: { ...(lake && { LAKE: 1 }), ...(lite && { LITE: 1 }) },
    uniforms: shared,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying float vHigh;
      uniform float uGone, uApart;
      uniform vec2 uWay;
      ${SHORE_GLSL}
      void main() {
        gGone = uGone; gApart = uApart;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vHigh = 0.0;
        #ifndef LAKE
          vec2 q = world.xz - uWay;
          vHigh = wave(q).z * smoothstep(0.1, 3.0, shore(q)) * smoothstep(90.0, 72.0, length(q));
        #endif
        world.y += vHigh;
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      varying float vHigh;
      uniform sampler2D tRipple, tFoam;
      uniform vec3 uSunFrom, uSunLight, uShallow, uSwell;
      uniform float uGone, uApart, uWhirlpool, uNear, uReachAir;
      uniform vec2 uWay;
      uniform vec3 uAir;
      uniform vec4 uSag;
      ${SHORE_GLSL}
      ${SAG_GLSL}
      ${SKY_GLSL}
      void main() {
        gGone = uGone; gApart = uApart;
        vec2 p = vWorld.xz;
        #ifndef LAKE
          p -= uWay;
        #endif
        float t = uTime;
        #ifdef LAKE
          float d = 2.0, open = 0.0;
          vec2 slope = vec2(0.0);
        #else
          float d = shore(p), tide = 0.0;
          if (uApart > 0.5 && uSag.x + uSag.y + uSag.z + uSag.w > 0.0) {
            // Mảnh đang ngập: trên phố cũng là nước, không có mép bọt của bờ cũ.
            vec2 old = sign(p) * max(abs(p) - 1.0, 0.0), from = p - vec2(-seam(old.y), seam(old.x));
            tide = sagOf(old, sign(from)) / ${SAG_DEEP.toFixed(2)} * smoothstep(0.75, 1.5, min(abs(from.x), abs(from.y)));
            d = mix(d, max(d, 2.0), tide);
          }
          float open = smoothstep(0.1, 3.0, d);
          vec2 slope = wave(p).xy * open;
        #endif

        // Gợn nhỏ: vài lớp vân trôi ngược nhau.
        vec2 ripple = (texture2D(tRipple, p * 0.085 + t * vec2(-0.010, -0.007)).xy - 0.5) * 0.6;
        ripple += (texture2D(tRipple, p.yx * 0.19 + t * vec2(0.013, -0.011)).xy - 0.5) * 0.44;
        #ifndef LITE
          ripple += (texture2D(tRipple, p * 0.43 + t * vec2(-0.02, 0.017)).xy - 0.5) * 0.34;
        #endif
        #ifdef LAKE
          slope -= ripple * 0.4 * 0.32;
        #else
          // Có vùng lặng, có vùng gió.
          slope -= ripple * mix(0.4, 0.95, open) * (0.55 + 0.9 * texture2D(tFoam, p * 0.018 + t * 0.002).g);
        #endif

        vec3 view = isOrthographic ? normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])) : normalize(cameraPosition - vWorld);
        slope *= mix(0.22, 1.0, smoothstep(0.0, 0.32, view.y));
        vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
        float shine = 0.022 + 0.978 * pow(1.0 - max(dot(n, view), 0.0), 5.0);
        vec3 back = reflect(-view, n);
        back.y = abs(back.y) + 0.02;
        back = normalize(back);
        float glint = max(dot(back, uSunFrom), 0.0);
        vec3 light = sky(back, 2.0) * 0.9 * shine * 1.15;
        light += uSunLight * (pow(glint, 900.0) * 26.0 + pow(glint, 90.0) * 0.5) * min(1.0, shine * 14.0);
        // Nắng xuyên qua ngọn sóng.
        vec3 through = uShallow * (0.10 * smoothstep(0.0, 0.09, vHigh) + 0.05 * max(0.0, dot(n.xz, -uSunFrom.xz))) * open;

        float foam = 0.0;
        vec3 lace = texture2D(tFoam, p * 0.34 + slope * 0.05 + t * vec2(0.006, -0.004)).rgb;
        #ifdef LAKE
          foam = smoothstep(0.06, 0.0, 2.25 - length(p)) * 0.4;
        #else
          float patches = texture2D(tFoam, p * 0.11).g;
          if (d < 1.9) {
            // Mép nước, con sóng to, rồi hai đợt sóng nhỏ vỗ vào bờ.
            float at = d + 0.12 * sin(t * 0.55 + atan(p.y, p.x) * 3.0) + (texture2D(tFoam, p * 0.31).g - 0.5) * 0.16;
            foam = smoothstep(0.17, 0.0, at) * (0.65 + 0.5 * lace.r);
            if (uSwell.y > 0.0) {
              // Đầu sóng dày, đuôi bọt kéo dài ra khơi.
              float crest = at - uSwell.x + (patches - 0.5) * 0.35;
              float trail = smoothstep(0.75, 0.0, crest) * smoothstep(0.25, 0.8, lace.r) * 0.75;
              foam = max(foam, smoothstep(-0.07, 0.0, crest) * max(smoothstep(0.2, 0.02, crest), trail) * uSwell.y);
            }
            #ifdef LITE
            for (int i = 0; i < 1; i++) {
            #else
            for (int i = 0; i < 2; i++) {
            #endif
              float k = fract(t * 0.06 + float(i) / 2.0 + patches * 0.35);
              float q = at - mix(1.25, 0.02, k);
              float force = sin(k * 3.1416) * smoothstep(0.15, 0.6, texture2D(tFoam, p * 0.05 + float(i) * 0.37).g + k * 0.35);
              foam = max(foam, smoothstep(-0.05, 0.0, q) * smoothstep(0.42 * k + 0.08, 0.0, q) * force * smoothstep(0.2, 0.85, lace.r + 0.3 * smoothstep(0.08, 0.0, q)) * 0.85);
            }
          }
          // Bọt lững lờ trên phố ngập.
          foam = max(foam, tide * smoothstep(0.62, 0.95, lace.r) * smoothstep(0.35, 0.6, patches) * 0.32);
          // Đầu sóng bạc ngoài khơi.
          foam = max(foam, smoothstep(0.075, 0.12, vHigh + (patches - 0.5) * 0.07) * smoothstep(0.4, 0.95, lace.r) * 0.6 * open);
        #endif
        #ifndef LAKE
        if (uWhirlpool > 0.0) {
          float r = length(p), a = atan(p.y, p.x);
          float turn = a * 3.0 + log(r + 0.6) * 6.5 + t * 2.6;
          float band = pow(0.5 + 0.5 * sin(turn + 2.2 * texture2D(tFoam, p * 0.05).g), 2.0);
          float near = smoothstep(14.0, 3.0, r) * uWhirlpool * smoothstep(0.0, 1.5, d);
          foam = max(foam, near * band * smoothstep(0.15, 0.8, lace.r + 0.35 * near) * 0.95);
          light *= 1.0 - 0.8 * uWhirlpool * smoothstep(2.6, 0.3, r) * step(0.5, d);
        }
        #endif
        foam = clamp(foam, 0.0, 1.0);
        vec3 white = (mix(uSunLight, vec3(dot(uSunLight, vec3(0.33))), 0.55) * uSunFrom.y * 0.30 + 0.16) * 0.95;
        gl_FragColor = vec4(light * (1.0 - foam) + through + white * foam * 0.92, clamp(shine * 1.15 + foam * 0.92, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #ifndef LAKE
        // Nhìn phối cảnh thì biển xa chìm trong hơi nước.
        if (!isOrthographic) {
          float far = 1.0 - clamp((length(cameraPosition - vWorld) - uNear) / uReachAir, 0.0, 1.0);
          gl_FragColor = mix(vec4(uAir, 1.0), gl_FragColor, far * far);
        }
        #endif
      }`,
  })
}

/** Đáy hồ: xanh rêu ở giữa, sáng dần ra bờ. */
const lakebed = () =>
  new ShaderMaterial({
    uniforms: shared,
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 at;
      uniform sampler2D tRipple;
      uniform float uTime;
      void main() {
        float web = min(texture2D(tRipple, at * 0.2 + uTime * 0.006).b, texture2D(tRipple, at.yx * 0.24 - uTime * 0.007).b);
        vec3 c = mix(vec3(0.006, 0.075, 0.085), vec3(0.05, 0.2, 0.15), smoothstep(0.25, 1.0, length(at) / 2.3)) * 1.25;
        gl_FragColor = vec4(c * (1.0 + web * 0.7), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })

/** Lưới biển: dày ở gần bờ cho sóng cong mềm, thưa dần ra khơi. */
export const seaShape = once(() => {
  const near = [-0.45, -0.25, -0.1, 0.05, 0.2, 0.4, 0.65, 0.95, 1.3, 1.65, 2, 2.4, 2.8, 3.2, 3.6, 4, 4.4, 4.8, 5.3, 5.8, 6.4, 7, 7.7, 8.5]
  const rings: Ring[] = near.map(along)
  const last = along(8.5)
  for (let r = 17; r < 72; r *= r < 26 ? 1.035 : 1.2) {
    const least = r
    rings.push((a) => Math.max(least, last(a) + 0.1))
  }
  return ringMesh([circle(0.02), circle(0.8), circle(1.6), circle(2.4), circle(3.2), along(-3.4), along(-2.6), along(-1.8), along(-1.1), ...rings, circle(90), circle(500), circle(3000)], () => 0)
})

const FLAT = [-Math.PI / 2, 0, 0] as const

/** Biển và hồ. */
export const Water = memo(function Water({ alive, lite }: { alive: boolean; lite: boolean }) {
  const [shape] = useState(seaShape)
  const sea = useMemo(() => waterMaterial(false, lite), [lite])
  const lake = useMemo(() => waterMaterial(true, lite), [lite])
  const [bed] = useState(lakebed)
  // Đảo vỡ thì hồ thông ra biển, không còn mặt hồ riêng (CN-39).
  const pond = useRef<Group>(null)
  useFrame(() => {
    pond.current!.visible = island.x < 0.03 && !island.y
  })
  useAmbient(alive, (t) => {
    shared.uTime.value = t
    const { off, force, run } = swell(alive ? (performance.now() - surf.at) / 1000 : -1)
    shared.uSwell.value.set(off, force, run)
  }, () => show.busy)
  return (
    <>
      <Sinking>
        <mesh geometry={shape} material={sea} position={[0, WATER_Y, 0]} renderOrder={5} frustumCulled={false} raycast={() => null} />
      </Sinking>
      <group ref={pond}>
        <mesh rotation={[...FLAT]} position={[0, -0.09, 0]} material={bed}>
          <circleGeometry args={[2.3, 48]} />
        </mesh>
        <mesh rotation={[...FLAT]} position={[0, -0.055, 0]} material={lake} renderOrder={5}>
          <circleGeometry args={[2.26, 64]} />
        </mesh>
      </group>
    </>
  )
})
