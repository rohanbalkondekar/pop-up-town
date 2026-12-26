import * as T from 'three'
export const { sin, cos, PI, abs, min, max } = Math
export const clamp = (x: number, a = 0, b = 1) => min(b, max(a, x))
export const mix = T.MathUtils.lerp
export function smooth(t: number) {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
let seed = 2357
export function random() {
  return (seed = (seed * 16807) % 2147483647) / 2147483647
}
export const world = new T.Scene()
export function add<O extends T.Object3D>(p: T.Object3D, o: O, x = 0, y = 0, z = 0) {
  p.add(o)
  o.position.set(x, y, z)
  return o
}
export const group = (p: T.Object3D, x = 0, y = 0, z = 0) => add(p, new T.Group(), x, y, z)
export function solid<M extends T.Material>(
  p: T.Object3D,
  geo: T.BufferGeometry,
  m: M,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = add(p, new T.Mesh(geo, m), x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export const matte = (color: number, map: T.Texture | null = null) =>
  new T.MeshStandardMaterial({ color, map, side: T.DoubleSide, roughness: 0.79 })
export const gold = new T.MeshStandardMaterial({ color: 0xffc56b, metalness: 0.36, roughness: 0.32 })
export const box = (
  p: T.Object3D,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => solid(p, new T.BoxGeometry(w, h, d), m, x, y, z)
function radial(soft: boolean) {
  return paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [x, a] of soft
      ? [
          [0, 1],
          [0.09, 0.78],
          [0.27, 0.32],
          [0.63, 0.075],
          [1, 0],
        ]
      : [
          [0, 1],
          [0.55, 1],
          [0.65, 0.84],
          [0.7, 0.15],
          [1, 0],
        ])
      g.addColorStop(x, 'rgba(255,255,255,' + a + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
export const haze = radial(true),
  disc = radial(false)
export function glow(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  size: number,
  color = 0xff9f39,
  opacity = 0.62,
  map = haze,
) {
  const s = add(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map,
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
    x,
    y,
    z,
  )
  s.scale.setScalar(size)
  return s
}
export function shade(p: T.Object3D, x: number, y: number, z: number, w: number, d: number) {
  const o = add(
    p,
    new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        map: haze,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
        color: 0x301505,
      }),
    ),
    x,
    y,
    z,
  )
  o.rotation.x = -PI / 2
  return o
}
type Data = [[string, number, number, number][], Record<string, [number[], number[]]>]
export async function load(file: string) {
  const r = await fetch('./' + file + '.mesh')
  const [palette, meshes]: Data = await new Response(
    r.body!.pipeThrough(new DecompressionStream('gzip')),
  ).json()
  const colors = palette.map(([name, r, g, b]) => {
    const window = /^0.* lights/.test(name)
    const light = /Little eyes|Fairy lights/.test(name)
    const shiny = /Fittings|Nickel|Smoked|brass|Brass|Bound gilt|Copper$|Enamel/.test(name)
    return [r / 4096, g / 4096, b / 4096, window ? 1 : light ? 2 : shiny ? 3 : 0]
  })
  const assets: Record<string, T.BufferGeometry> = {}
  for (const [name, [a, indices]] of Object.entries(meshes)) {
    const pos = [],
      norm = [],
      col = [],
      kind = []
    for (let i = 0; i < a.length; i += 7) {
      pos.push(a[i] / 1e4, a[i + 1] / 1e4, a[i + 2] / 1e4)
      norm.push(a[i + 3] / 127, a[i + 4] / 127, a[i + 5] / 127)
      const [r, g, b, k] = colors[a[i + 6]]
      col.push(r, g, b)
      kind.push(k)
    }
    const geo = (assets[name] = new T.BufferGeometry())
    for (const [key, list] of Object.entries({ position: pos, normal: norm, color: col, kind }))
      geo.setAttribute(key, new T.Float32BufferAttribute(list, key === 'kind' ? 1 : 3))
    geo.setIndex(indices)
  }
  return assets
}
export type Assets = Awaited<ReturnType<typeof load>>
// A horizontal score separates the two moving panels. The upper panel
// counter-rotates so even the tall spire packs into half its height.
export function model(p: T.Object3D, geo: T.BufferGeometry, x = 0, y = 0, z = 0, crease = 0) {
  const m = matte(0xffffff)
  m.vertexColors = true
  const o = solid(p, geo, m, x, y, z)
  const fold = { value: 0 },
    light = { value: 0 }
  const transform = `
 float a=fold;
 float upper=max(0.,position.y-score);
 float tilt=sin(a);
 transformed.z=position.z*max(.015,cos(a))+(position.y-2.*upper)*tilt;
 transformed.y=position.y*cos(a)+.012*(position.z+1.)*tilt;
 `
  const vert = (s: string) =>
    ('uniform float fold,score;\n' + s).replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n' + (crease ? transform : ''),
    )
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { fold, score: { value: crease }, lit: light })
    s.vertexShader =
      'attribute float kind; varying float k; varying vec3 local;\n' +
      vert(s.vertexShader).replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
 k=kind;local=position;
 float fa=fold*(position.y>score?-1.:1.);
 objectNormal.yz=mat2(cos(fa),sin(fa),-sin(fa),cos(fa))*objectNormal.yz;`,
      )
    s.fragmentShader =
      'uniform float lit,score; varying float k; varying vec3 local;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 if(k==1.)diffuseColor.rgb=vec3(.023,.033,.046)+.031*max(0.,vNormal.y);
 if(score>0.) diffuseColor.rgb*=.963+.037*fract(sin(dot(floor(local.xy*370.),vec2(41.2,29.8)))*1323.23);
 if(score>0.)diffuseColor.rgb*=.83+.17*smoothstep(0.,.013,abs(local.y-score));
 `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n if(k==3.)roughnessFactor=.27;',
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
 if(k==1.) {
 float cloth=smoothstep(.18,.48,abs(fract((local.x+local.z)*4.2)-.5));
 float pleats=.8+.2*sin(local.x*156.+local.y*5.);
 totalEmissiveRadiance=vec3(3.8,1.52,.35)*lit*mix(1.,pleats*.39,cloth);
 }
 if(k==2.)totalEmissiveRadiance=diffuseColor.rgb*3.;
 totalEmissiveRadiance+=lit*vec3(.34,.092,.008)*diffuseColor.rgb;`,
        )
  }
  m.customProgramCacheKey = () => (crease ? 'card' : 'static')
  if (crease) {
    const depth = (o.customDepthMaterial = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      side: T.DoubleSide,
    }))
    depth.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { fold, score: { value: crease } })
      s.vertexShader = vert(s.vertexShader)
    }
    depth.customProgramCacheKey = () => 'cardDepth'
    o.frustumCulled = false
  }
  return Object.assign(o, { fold, light })
}
export type Model = ReturnType<typeof model>
