import { memo, useState } from 'react'
import { BufferGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, MeshStandardMaterial, type WebGLProgramParametersWithUniforms } from 'three'
import { once } from '../steps'
import { CONTACT_SPAN } from './contact'
import { holy, town } from './holy'
import { along, circle, ringMesh, square } from './rings'
import { Sinking } from './Sinking'
import { SHORE_GLSL, ISLETS, WATER_Y, coast, landHeight, mix, seabedHeight } from './shore'
import { UNDERWATER_GLSL, shared, texture } from './shared'
import { cutApart } from './split'

const { sin, cos, hypot } = Math

/** Bán kính hồ giữa đảo. */
const LAKE = 2.3
/** Mép vỉa hè lát dưới 40 ô. */
const PLAZA = 6.24
/** Mặt cỏ, sỏi, đường nằm thấp hơn mặt ô một chút. */
const PARK_Y = -0.012

/** Gò nhấp nhô nhẹ của cát và cỏ, 0 tới 1. */
const bumps = (x: number, z: number) => 0.5 + 0.5 * sin(x * 1.9 + sin(z * 1.3) * 1.5) * cos(z * 2.1 + sin(x * 0.9))

export const islandShape = once((): BufferGeometry => {
  const plaza = square(PLAZA)
  const lawn = along(-1.15)
  const rings = [circle(LAKE), square(4.4), plaza, (a: number) => mix(plaza(a), lawn(a), 0.5), lawn, ...[-0.95, -0.75, -0.5, -0.3, -0.12, 0.05, 0.3].map(along)]
  return ringMesh(rings, (x, z, ring) => {
    if (ring < 3) return PARK_Y
    if (ring === 3) return 0.03 + 0.05 * bumps(x, z)
    return landHeight(coast(x, z)) + 0.03 * (bumps(x * 2, z * 2) - 0.5)
  })
})

export const seabedShape = once(() => ringMesh([circle(0.02), along(-4), ...[0.02, 0.3, 0.7, 1.2, 1.9, 2.8, 4.2, 6.5].map(along), circle(26), circle(90), circle(3000)], (x, z) => seabedHeight(coast(x, z))))

/** Đảo nhỏ: chóp cát tròn, chân thoải xuống nước. */
function isletShape(r: number): BufferGeometry {
  const shape = new CylinderGeometry(0.01, r + 0.25, 1, 40, 10, true)
  const at = shape.attributes.position!
  for (let i = 0; i < at.count; i++) {
    const q = hypot(at.getX(i), at.getZ(i))
    const d = q - r
    at.setY(i, d < 0 ? WATER_Y + 0.36 * (1 - (q / r) ** 2) ** 0.8 + 0.02 : WATER_Y - 0.55 * d - 0.42 * d * d)
  }
  shape.computeVertexNormals()
  return shape
}

/** Kè đá quanh hồ. */
function lakeEdge(): BufferGeometry {
  const PROFILE = [[2.22, -0.14], [2.24, 0], [2.27, 0.035], [2.36, 0.035], [2.385, 0]] as const
  const AROUND = 96
  const position: number[] = []
  const uv: number[] = []
  const color: number[] = []
  const index: number[] = []
  for (let i = 0; i <= AROUND; i++)
    PROFILE.forEach(([r, y], j) => {
      const a = (i / AROUND) * Math.PI * 2
      position.push(sin(a) * r, y, cos(a) * r)
      uv.push(a * 14 * 0.4, j * 0.28)
      color.push(...(j === 0 ? [0.3, 0.3, 0.3] : [0.9, 0.88, 0.85]))
      if (i === AROUND || j === PROFILE.length - 1) return
      const here = i * PROFILE.length + j
      const next = here + PROFILE.length
      index.push(here, next, here + 1, here + 1, next, next + 1)
    })
  const shape = new BufferGeometry()
  shape.setAttribute('position', new Float32BufferAttribute(position, 3))
  shape.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  shape.setAttribute('color', new Float32BufferAttribute(color, 3))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}

/** Đất của cả đảo trong một vật liệu: cát, cát ướt, cỏ, lối sỏi, vỉa hè, đường nhựa có vạch. Chỗ nào là gì tính từ toạ độ. */
/** `low`: đáy biển và đảo nhỏ, đứng yên khi đảo lớn chìm hay vỡ. */
function groundMaterial(seabed: boolean, low = seabed): MeshStandardMaterial {
  const material = holy(new MeshStandardMaterial({ roughness: 1, depthWrite: !seabed }), { DAT: 1, ...(low && { RIENG: 1, TROI: 1 }) })
  if (low) material.defines = { ...material.defines, FIXED: 1, ...(seabed && { NEN: 1 }) }
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, shared, {
      uSeabed: { value: low ? 1 : 0 },
      tSand: { value: texture('cat_d') },
      tSandN: { value: texture('cat_n') },
      tGrass: { value: texture('co_d') },
      tGrassN: { value: texture('co_n') },
      tPaving: { value: texture('gach_d') },
      tAsphalt: { value: texture('nhua_d') },
    })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorld;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #ifdef NEN
        // Nằm sau mọi vật: vẽ sau cùng mà vẫn không đè lên đảo, chỗ bị che thì GPU khỏi tô.
        gl_Position.z = gl_Position.w * 0.99999;
        #endif`)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying vec3 vWorld;
        uniform sampler2D tSand, tSandN, tGrass, tGrassN, tPaving, tAsphalt, tFoam, tContact;
        ${SHORE_GLSL}
        ${UNDERWATER_GLSL}
        uniform vec3 uSwell;
        uniform float uGone, uApart, uCrack, uSeabed;
        uniform vec2 uWay;
        float crack = 0.0;
        float wet, sandy, grassy, offshore;`,
      )
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
        vec2 p = vWorld.xz;
        if (uSeabed > 0.5) {
          gGone = uGone;
          gApart = uApart;
          p -= uWay;
        }
        // Qua cổng trời thì cát và đường nhựa thành đồng cỏ có hoa (CN-41).
        float vuon = smoothstep(-0.5, 0.7, passed(vWorld));
        #ifndef NEN
        offshore = shore(p);
        #endif
        float wide = texture2D(tFoam, p * 0.09).g, fine = texture2D(tFoam, p * 0.31).g;
        sandy = smoothstep(-1.22, -0.98, offshore + (fine - 0.5) * 0.7);
        // Mỏm cát chỗ rồng ngủ thì không mọc cỏ.
        sandy = max(sandy, smoothstep(0.35, -0.35, cape(p) + (fine - 0.5) * 1.1 + (wide - 0.5) * 0.9));
        sandy *= 1.0 - vuon;
        vec3 sand = texture2D(tSand, p * 0.33).rgb * vec3(2.65, 2.55, 2.25) * (0.86 + 0.28 * wide);
        vec3 grass = texture2D(tGrass, p * 0.62).rgb * mix(vec3(0.30, 0.78, 0.26), vec3(0.62, 1.05, 0.36), wide) * (0.75 + 0.5 * fine);
        vec3 land = mix(grass, sand, sandy);
        float edge = max(abs(p.x), abs(p.y));
        // Đáy khe là cát, không còn đường nhựa hay lối đi của đảo cũ.
        if (uSeabed > 0.5 && uApart > 0.5) {
          sandy = 1.0;
          land = sand;
          edge = 99.0;
        }
        grassy = 1.0 - sandy;
        if (vuon > 0.0) {
          vec2 cell = p * 4.6, id = floor(cell), h = fract(sin(vec2(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)))) * 43758.5453);
          vec3 hue = h.y < 0.3 ? vec3(0.45, 0.75, 1.0) : h.y < 0.6 ? vec3(0.75, 0.5, 1.0) : vec3(0.95, 0.95, 1.0);
          land = mix(land, hue, smoothstep(0.2, 0.1, length(fract(cell) - 0.28 - 0.44 * h)) * step(0.5, wide * 0.8 + h.x * 0.45) * vuon * grassy * 0.85);
        }
        if (edge < 6.3) {
          float r = length(p);
          float path = max(smoothstep(0.23, 0.2, abs(r - 2.56)), step(r, 4.3) * smoothstep(0.22, 0.19, min(abs(p.x), abs(p.y))));
          vec3 gravel = texture2D(tSand, p * 0.9 + 0.3).rgb * vec3(2.3, 2.1, 1.75) * (0.8 + 0.4 * fine);
          land = mix(land, gravel, path * step(edge, 4.05));
          float plaza = step(4.0, edge) * step(edge, ${PLAZA.toFixed(2)});
          land = mix(land, texture2D(tPaving, p * 0.55).rgb * vec3(2.0, 1.95, 1.85), plaza);
          // Đường vòng quanh phố: vạch đứt giữa đường, vạch liền hai mép.
          float across = abs(edge - 4.24), run = abs(p.x) > abs(p.y) ? p.y : p.x;
          float line = smoothstep(0.018, 0.012, across) * step(0.5, fract(run * 1.85)) + smoothstep(0.012, 0.007, abs(across - 0.175));
          vec3 road = mix(texture2D(tAsphalt, p * 1.1).rgb * vec3(0.42, 0.43, 0.46), vec3(0.75), clamp(line, 0.0, 1.0) * 0.75);
          land = mix(land, mix(road, gravel * 0.7, vuon), smoothstep(mix(0.205, 0.3, vuon), 0.195, across));
          grassy = 1.0 - max(plaza, path);
        }
        // Đất vừa từ đáy biển lên: rêu bám, sẫm nước; lúc rồng đâm xuống thì nứt toác.
        if (uApart > 0.5 && uSeabed < 0.5) {
          float moss = smoothstep(0.47, 0.62, wide * 0.7 + fine * 0.35) * (1.0 - step(4.0, edge) * step(edge, 6.24));
          land = mix(land * 0.86, vec3(0.035, 0.11, 0.075) * (0.6 + 1.1 * fine), moss * 0.62);
        }
        if (uCrack > 0.0 && uSeabed < 0.5) {
          float vein = min(abs(texture2D(tFoam, p * 0.055 + 0.2).g - 0.5), abs(texture2D(tFoam, p * 0.09 + 0.61).g - 0.5) * 1.3), fault = min(abs(p.y - seam(p.x)), abs(p.x + seam(p.y)));
          float open = smoothstep(uCrack * 12.0, uCrack * 12.0 - 2.5, length(p));
          crack = max(smoothstep(0.03, 0.008, vein), smoothstep(0.17, 0.05, fault + (fine - 0.5) * 0.12)) * open;
          land = mix(land, vec3(0.01, 0.015, 0.03), crack);
          crack *= max(smoothstep(0.016, 0.0, vein), smoothstep(0.09, 0.0, fault));
        }
        // Ảnh chụp từ trên xuống, trục dọc của ảnh ngược với z.
        if (uSeabed < 0.5 || uApart < 0.5) land *= texture2D(tContact, vec2(0.5 + p.x / ${CONTACT_SPAN.toFixed(1)}, 0.5 - p.y / ${CONTACT_SPAN.toFixed(1)})).r;
        // Cát ướt theo nhịp sóng vỗ, cùng nhịp với mép bọt.
        float swash = 0.12 * sin(uTime * 0.55 + atan(p.y, p.x) * 3.0) + (fine - 0.5) * 0.16;
        // Sóng to thì nước tràn lên cát, mép có viền bọt.
        float reach = offshore + swash + uSwell.z * (0.7 + 0.6 * wide);
        wet = smoothstep(-0.34, -0.14, reach) * sandy * (1.0 - vuon);
        // Sát vách vỡ thì đất nứt, lộ đá.
        if (vuon > 0.0) land = mix(land, texture2D(tSand, p * 0.5).rgb * vec3(1.1, 1.0, 0.95), vuon * smoothstep(4.36, 4.58, min(abs(p.x), abs(p.y)) + (fine - 0.5) * 0.16));
        diffuseColor.rgb = land * mix(1.0, 0.52, wet);
        if (uSwell.z > 0.0) {
          float lace = texture2D(tFoam, p * 0.34).r;
          float froth = smoothstep(-0.26, -0.2, reach) * max(smoothstep(-0.08, -0.17, reach), smoothstep(0.45, 0.95, lace) * 0.45 * (0.4 + 0.6 * wide));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.9), froth * uSwell.y * smoothstep(0.0, 0.15, uSwell.z) * sandy);
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `
        vec3 grain = mix(texture2D(tGrassN, vWorld.xz * 0.62).xyz, texture2D(tSandN, vWorld.xz * 0.33).xyz, sandy) * 2.0 - 1.0;
        float rough = max(sandy * 0.9 * (1.0 - wet * 0.6), grassy * 0.9);
        normal = normalize(normal + (viewMatrix * vec4(grain.x * rough, 0.0, -grain.y * rough, 0.0)).xyz);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.22, wet);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(0.12, 0.95, 1.5) * crack * uCrack * 1.6;')
      // Độ sâu để pha màu nước lấy theo khoảng cách tới bờ, vì lưới đáy biển gần phẳng.
      .replace(
        '#include <tonemapping_fragment>',
        /* glsl */ `
        float out0 = max(offshore, 0.0);
        gl_FragColor.rgb = underwater(gl_FragColor.rgb, vec3(vWorld.x, min(vWorld.y, (uSeabed > 0.5 ? uSea + 0.3 : 0.0) - 0.27 - 0.36 * out0 - 0.13 * out0 * out0), vWorld.z));
        #include <tonemapping_fragment>`,
      )
      // Sâu quá tầm nắng thì đáy chỉ còn màu nước (đúng kết quả của `underwater`): khỏi tính cát, nắng, bóng đổ.
      .replace(
        '#include <clipping_planes_fragment>',
        /* glsl */ `#include <clipping_planes_fragment>
        #ifdef NEN
        gGone = uGone;
        gApart = uApart;
        offshore = shore(vWorld.xz - uWay);
        float far0 = max(offshore, 0.0), deep = uSea - min(vWorld.y, uSea + 0.03 - 0.36 * far0 - 0.13 * far0 * far0);
        if (deep > 3.1) {
          gl_FragColor = vec4(uDeep * (1.0 - exp(-deep * 1.15)), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
          return;
        }
        #endif`,
      )
  }
  material.customProgramCacheKey = () => 'v2-ground' + low
  return material
}

/** Đảo, đáy biển, đảo nhỏ, kè hồ. Không đổi theo ván. */
export const Ground = memo(function Ground() {
  const [things] = useState(() => {
    const stone = holy(new MeshStandardMaterial({ map: texture('da_d'), normalMap: texture('da_n'), roughness: 0.9, vertexColors: true, side: DoubleSide }))
    stone.color.setRGB(2.3, 2.3, 2.3)
    const land = (town.land = groundMaterial(false))
    return {
      land,
      islet: groundMaterial(false, true),
      seabed: groundMaterial(true),
      stone,
      island: cutApart(islandShape()),
      floor: seabedShape(),
      islets: ISLETS.map(([, , r]) => isletShape(r)),
      edge: cutApart(lakeEdge()),
    }
  })
  return (
    <>
      {/* Đáy biển vẽ sau mọi vật đục, ở độ sâu xa nhất và không ghi độ sâu: đảo luôn đè lên, chỗ bị che thì khỏi tô (CN-17/AC-27). */}
      <Sinking>
        <mesh geometry={things.floor} material={things.seabed} renderOrder={10} receiveShadow raycast={() => null} />
        {ISLETS.map(([x, z], i) => (
          <mesh key={i} geometry={things.islets[i]} material={things.islet} position={[x, 0, z]} renderOrder={2} />
        ))}
      </Sinking>
      <mesh ref={(m) => void (town.island = m)} geometry={things.island} material={things.land} renderOrder={2} receiveShadow />
      <mesh geometry={things.edge} material={things.stone} castShadow receiveShadow />
    </>
  )
})
