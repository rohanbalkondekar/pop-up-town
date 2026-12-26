import { pageMap } from './book'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Assets, group, matte, model, solid, PI, cos, sin, v, smooth } from './art'
import type { Chapter } from './worlds'

// Batch the pieces of each illustrated cutout into a single draw.
const cream = 0xffe3a1,
  gilt = 0xffbc4b,
  bronze = 0xa25c26,
  ink = 0x493026,
  teal = 0x225655,
  red = 0xa73a2b
function kit() {
  const pieces: T.BufferGeometry[] = []
  function piece(g: T.BufferGeometry, colour: number, x: number, y: number, z: number, a = 0) {
    const geo = g.index ? g.toNonIndexed() : g
    geo.rotateZ(a).translate(x, y, z)
    geo.deleteAttribute('uv')
    const c = new T.Color(colour)
    const data = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < data.length; i += 3) c.toArray(data, i)
    geo.setAttribute('color', new T.BufferAttribute(data, 3))
    pieces.push(geo)
  }
  const box = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, a = 0) =>
    piece(new T.BoxGeometry(w, h, d), color, x, y, z, a)
  const rim = (color: number, r: number, width: number, z: number, x = 0, y = 0) =>
    piece(new T.TorusGeometry(r, width, 5, 42), color, x, y, z)
  const disc = (color: number, r: number, z: number, x = 0, y = 0) =>
    piece(new T.CircleGeometry(r, 32), color, x, y, z)
  function cut(path: T.Shape, color: number, depth: number, z = 0) {
    piece(
      new T.ExtrudeGeometry(path, { depth, bevelEnabled: false, curveSegments: 16 }),
      color,
      0,
      0,
      z - depth / 2,
    )
  }
  return { box, rim, cut, disc, piece, finish: () => mergeGeometries(pieces) }
}
const stock = matte(0xffffff)
stock.vertexColors = true
stock.side = T.DoubleSide
function clockPlate() {
  const { box, disc, rim, finish } = kit()
  disc(teal, 0.94, -0.137)
  rim(gilt, 0.938, 0.025, -0.14)
  rim(bronze, 0.69, 0.015, -0.143)
  rim(gilt, 0.66, 0.008, -0.144)
  for (let i = 0; i < 36; i++) {
    const a = (2 * PI * i) / 36,
      x = cos(a) * 0.806,
      y = sin(a) * 0.806
    if (i % 6) {
      box(gilt, x, y, -0.143, 0.089, 0.019, 0.009, a)
      continue
    }
    disc(ink, 0.069, -0.15, x, y)
    disc(gilt, 0.048, -0.156, x, y)
    box(ink, x, y, -0.163, 0.073, 0.011, 0.008, a + 0.4)
  }
  disc(ink, 0.32, -0.148)
  rim(bronze, 0.33, 0.032, -0.16)
  disc(gilt, 0.165, -0.161)
  box(bronze, 0, 0, -0.199, 0.139, 0.17, 0.075)
  for (const s of [-1, 1]) rim(gilt, 0.137, 0.033, -0.237, s * 0.153, 0)
  return finish()
}
const back = clockPlate()
export function clockBack(parent: T.Group, r: number) {
  const panel = solid(parent, back, stock, 0, 0, 0)
  panel.scale.setScalar(r)
}
function wheel() {
  const { cut, rim, disc, finish } = kit()
  const outline = new T.Shape()
  for (let i = 0; i <= 96; i++) {
    const r = i % 4 === 1 || i % 4 === 2 ? 1.08 : 0.96,
      a = (i * PI) / 48
    if (!i) outline.moveTo(r, 0)
    else outline.lineTo(r * cos(a), r * sin(a))
  }
  const hole = new T.Path()
  hole.absarc(0, 0, 0.685, 0, PI * 2, true)
  outline.holes.push(hole)
  cut(outline, bronze, 0.09)
  for (const sign of [-1, 1]) {
    rim(gilt, 0.693, 0.026, 0.048 * sign)
    rim(gilt, 0.934, 0.016, 0.048 * sign)
    for (let i = 0; i < 12; i++) {
      const a = (PI * i) / 6
      disc(ink, 0.077, 0.047 * sign, 0.818 * cos(a), 0.818 * sin(a))
      disc(gilt, 0.044, 0.05 * sign, 0.818 * cos(a), 0.818 * sin(a))
    }
  }
  return finish()
}
function arch() {
  const { cut, box, rim, disc, finish } = kit()
  const path = new T.Shape()
  path.moveTo(-1.1, -0.25)
  path.lineTo(-0.68, -0.25)
  path.lineTo(-0.68, 0)
  path.absarc(0, 0, 0.68, PI, 0, true)
  path.lineTo(0.68, -0.25)
  path.lineTo(1.1, -0.25)
  path.lineTo(1.1, 1.06)
  path.lineTo(0, 1.58)
  path.lineTo(-1.1, 1.06)
  path.closePath()
  cut(path, cream, 0.175)
  for (const sign of [-1, 1]) {
    box(teal, 0.57 * sign, 1.31, 0, 1.34, 0.098, 0.31, -sign * 0.45)
    box(gilt, 0.58 * sign, 1.255, 0, 1.34, 0.03, 0.305, -sign * 0.45)
    box(red, 0.89 * sign, 0.04, 0, 0.48, 0.117, 0.24)
    for (let i = 0; i < 2; i++) {
      box(teal, 0.885 * sign, 0.38 + i * 0.37, 0, 0.18, 0.255, 0.192)
      box(gilt, 0.885 * sign, 0.38 + i * 0.37, 0, 0.03, 0.255, 0.205)
      box(gilt, 0.885 * sign, 0.38 + i * 0.37, 0, 0.18, 0.022, 0.205)
    }
    for (let j = 0; j < 17; j++) {
      const a = (PI * (j + 0.5)) / 17
      box(j % 2 ? bronze : red, 0.742 * cos(a), 0.742 * sin(a), 0.092 * sign, 0.103, 0.124, 0.02, a)
    }
    disc(teal, 0.246, 0.092 * sign, 0, 1.103)
    rim(gilt, 0.247, 0.022, 0.1 * sign, 0, 1.103)
    box(cream, 0.035, 1.163, sign * 0.104, 0.019, 0.163, 0.011, -0.52)
    box(cream, -0.05, 1.126, sign * 0.104, 0.026, 0.118, 0.011, 1.14)
  }
  return finish()
}

type Mount = [number, number, number, number, number, number?, number?]
const arches: Mount[] = [
  [3.321, 1.94, 0.343, 0.297, -0.93, 0, 1],
  [1.867, 3.481, -1.294, -0.857, 0.425, 0, 1],
  [-1.277, 1.076, 1.869, -0.955, -0.278, 0, 0.85],
  [-2.318, 3.596, -0.343, -0.56, -0.82, 0, 1],
  [-0.442, 3.77, -2.504, 0.983, 0.021, 0, 1],
]
const gears: Mount[] = [
  [2.2, 1.444, -0.338, 0.469, 0.643, 0.605, 1],
  [0.487, 4.193, -2.012, -0.939, -0.178, 0.293, 1],
  [-2.63, 3.367, -0.793, -0.064, 0.838, -0.541, 1],
  [3.394, 1.637, -0.017, 0.512, 0.708, -0.486, 1],
  [1.859, 1.334, 2.042, -0.881, -0.228, 0.415, 1],
  [-3.44, 1.789, -1.319, 0.199, -0.9, 0.389, 1],
  [-0.569, 3.692, -1.162, 0.107, 0.966, 0.234, 0.85],
  [-2.004, 2.264, 1.894, 0.804, 0.381, -0.456, 0.85],
  [1.776, 3.69, -1.783, -0.934, -0.305, -0.188, 1],
  [0.669, 3.633, 0.816, 0.072, 0.866, -0.495, 0.85],
]
export function scenery(page: Chapter, a: Assets, level: number) {
  const root = group(page.detail)
  const rotors: T.Mesh[] = []
  const wing = level === 0 ? arch() : level === 2 ? wheel() : null
  const mounts = level === 0 ? arches : level === 2 ? gears : []
  for (const [x, y, z, dx, dz, dy = 0, scale = 1] of mounts) {
    const pivot = group(root, x, y - 0.562, z)
    pivot.lookAt(v(x + dx, y + dy, z + dz))
    pivot.scale.setScalar(scale)
    const o = solid(pivot, wing!, stock, 0, 0, 0)
    if (level === 2) {
      rotors.push(o)
      if (y > 1.65)
        solid(pivot, new T.BoxGeometry(0.075, y - 0.9, 0.075), matte(bronze), 0, -0.45 - y * 0.5, 0)
    } else {
      for (const side of [-1, 1]) {
        solid(
          pivot,
          new T.BoxGeometry(0.41, y - 0.8, 0.18),
          matte(cream),
          0.89 * side,
          -(y - 0.3) / 2,
          0,
        )
      }
    }
  }
  if (level === 0) {
    for (const [x, z, id, size, yaw] of [
      [-3.45, -3.06, 3, 1.75, 0.42],
      [-1.75, -3.6, 6, 2.53, 0.19],
      [0.39, -3.87, 1, 1.11, -0.26],
      [2.16, -3.28, 2, 1.45, -0.05],
      [3.91, -2.86, 4, 1.79, -0.45],
      [4.63, -0.42, 3, 1.81, -1.48],
      [4.62, 1.85, 6, 1.58, -1.75],
      [2.82, 3.38, 2, 1.55, 3.46],
      [0.74, 3.51, 4, 2.07, 3.14],
      [-1.22, 3.39, 3, 1.95, 2.91],
      [-4.47, 0.15, 6, 1.85, 1.37],
    ]) {
      const facade = model(root, a['house' + id], x, 0, z)
      facade.scale.set(size, size, 0.62)
      facade.rotation.y = yaw
      facade.light.value = 0.26
    }
  }
  if (level === 1) {
    for (const [x, z, angle, k] of [
      [-2, -3.48, 0, 0],
      [0, -3.55, 0, 3],
      [3.65, -2.7, 0.27, 1],
      [4.12, 0.55, 1.26, 4],
      [3.9, 2.43, 2.88, 0],
      [0.3, 3.45, 3.1, 1],
      [-2.72, 3.66, 2.19, 3],
      [-4.4, 0.38, 1.67, 0],
      [-3.93, -1.58, 0, 9],
    ]) {
      const tree = group(root, x, 0, z)
      tree.rotation.y = angle
      tree.scale.set(0.88, 1.29, 0.57)
      model(tree, a.trunk)
      for (const j of [k, (k + 4) % 10, (k + 7) % 10]) model(tree, a['branch' + j])
    }
  }
  if (level === 2) {
    for (const [x, y, z, r, yaw] of [
      [-3.7, 3.85, -3.2, 1.36, 0.4],
      [-1.8, 2.4, -3.44, 1.16, 0],
      [0.25, 4.02, -3.36, 1.34, -0.2],
      [3.32, 3, -3.15, 1.76, -0.4],
      [4.57, 1.84, 0.02, 1.26, -1.65],
      [3.06, 3.21, 3.43, 1.46, 3.5],
      [1.02, 2.12, 3.46, 1.05, 2.95],
      [-0.88, 3.53, 3.61, 1.57, 2.94],
      [-4.5, 2.92, 0, 1.32, 1.52],
    ]) {
      const pivot = group(root, x, y - 0.56, z)
      pivot.rotation.y = yaw
      const gear = model(pivot, a['gear' + (rotors.length % 4)])
      gear.scale.setScalar(r * 2.24)
      rotors.push(gear)
      solid(pivot, new T.BoxGeometry(0.094, y, 0.1), matte(bronze), 0, -y / 2, -0.19)
    }
  }
  // The outer leaves open away from the spine. Keep the foreground
  // folded until the camera has crossed the edge of the spread.
  const hinges = [...root.children].map((child) => {
    const { x, z } = child.position
    const hinge = group(root, x, 0, z)
    child.position.x = child.position.z = 0
    hinge.add(child)
    const front = z > 2.7
    return { hinge, front, axis: v(z, 0, -x).normalize() }
  })
  // A second sheet under each outer row opens from underneath the page.
  const extensions: T.Group[] = []
  const sheet = matte(0xf4d29b, pageMap)
  for (const side of [-1, 1]) {
    for (const half of [-1, 1]) {
      const fold = group(page.detail, half * 2.39, -0.025, side * 2.185)
      const tab = solid(fold, new T.BoxGeometry(4.78, 0.036, 2.16), sheet, 0, 0, side * 1.08)
      tab.castShadow = false
      extensions.push(fold)
    }
    const edge = group(page.detail, side * 3.22, -0.025, 0)
    const tab = solid(edge, new T.BoxGeometry(1.76, 0.036, 4.36), sheet, side * 0.88, 0, 0)
    tab.castShadow = false
    extensions.push(edge)
  }
  page.extras = (time, leaving, clock) => {
    const angle = PI * 0.5 * (leaving ? smooth((time - 1.7) / 0.67) : 1 - smooth((time - 0.61) / 0.64))
    for (const fold of extensions) {
      if (fold.position.z) fold.rotation.x = angle * Math.sign(fold.position.z)
      else fold.rotation.z = -angle * Math.sign(fold.position.x)
    }
    for (const { hinge, front, axis } of hinges) {
      const t = leaving
        ? 1 - smooth((time - (front ? 0.02 : 1.05)) / (front ? 0.84 : 1.32))
        : smooth((time - (front ? 1.93 : 0.72)) / (front ? 0.76 : 1.19))
      hinge.visible = t > 0
      hinge.position.y = -0.9 * (1 - t)
      hinge.quaternion.setFromAxisAngle(axis, ((1 - t) * PI) / 2)
    }
    rotors.forEach((o, i) => (o.rotation.z = (i % 2 ? -1 : 1) * clock * 0.32))
  }
}
