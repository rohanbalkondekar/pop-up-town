import * as T from 'three'
import { add, cos, disc, glow, group, PI, sin, smooth, world } from './art'

// Ten triangular facets meet along the ridges of a folded foil star.
const gold = new T.BufferGeometry()
const points: number[] = [],
  colors: number[] = []
for (let i = 0; i < 10; i++) {
  points.push(0, 0, 0.32)
  for (const j of [i, i + 1]) {
    const a = (PI * j) / 5,
      r = j % 2 ? 0.46 : 1
    points.push(-sin(a) * r, cos(a) * r, 0)
  }
  colors.push(
    2,
    1.4,
    0.43,
    ...(i % 2 ? [1.75, 0.72, 0.045, 1.23, 0.44, 0.015] : [1.9, 1.27, 0.33, 2, 1.63, 0.6]),
  )
}
gold.setAttribute('position', new T.Float32BufferAttribute(points, 3))
gold.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
const foil = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
export function star(parent: T.Object3D, r: number) {
  const o = add(parent, new T.Mesh(gold, foil))
  o.scale.setScalar(r)
  return o
}

export function garland() {
  const root = group(world)
  const lights = Array.from({ length: 8 }, (_, i) => {
    const side = i % 2 ? 1 : -1,
      x = 0.48 + Math.floor(i / 2) * 0.68
    const pendant = group(root)
    const lamp = star(pendant, 0.135)
    const halo = glow(pendant, 0, 0, 0.014, 1.22, 0xffab32, 0.82)
    const beads = Array.from({ length: 3 }, (_, j) =>
      glow(pendant, side * (j - 1.5) * 0.17, 0, 0, 0.076, 0xffed9a, 1.7, disc),
    )
    const pool = glow(root, side * x, 0.63, 1.56, 1.52, 0xffb72d, 0.23)
    return { x, side, pendant, lamp, halo, beads, pool }
  })
  const aura = add(world, new T.PointLight(0xffb24b, 0, 6), 0, 2.64, 1.65)
  return (count: number, level: number, pop: number, time: number, reduced: boolean) => {
    aura.intensity = (level === 2 ? 0.64 : 0.92) * count * pop
    root.visible = count > 0 && pop > 0
    if (!root.visible) return
    const height = (x: number) =>
      [3.86, 4.19, 3.82][level] - 0.74 * x + 0.14 * x * x + 0.12 * sin(x * 2.4)
    for (const [i, { x, side, pendant, lamp, halo, beads, pool }] of lights.entries()) {
      pendant.visible = pool.visible = i < count
      if (i >= count) continue
      const h = height(x)
      pendant.position.set(side * x, 0.57 + pop * (h - 0.57), 0.38 + 0.53 * sin(x * 1.23))
      pendant.scale.setScalar(smooth(pop))
      lamp.rotation.z = side * (0.18 + 0.09 * sin(time * 2 + i))
      halo.material.opacity = 0.79 + 0.16 * sin(time * 3 + i)
      for (const b of beads) b.position.y = height(x + side * b.position.x) - h
      pool.material.opacity = 0.28 * pop
      if (reduced) lamp.rotation.z = 0
    }
  }
}
