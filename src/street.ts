import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, glow, matte, paint, solid, v } from './art'

// Cut the street furniture from a single batch of coloured card.
export function street(parent: T.Group) {
  const root = group(parent)
  const parts: T.BufferGeometry[] = []
  function piece(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
  ) {
    const geo = new T.BoxGeometry(w, h, d).rotateY(yaw).translate(x, y, z)
    const c = new T.Color(color),
      rgb = []
    for (let i = 0; i < 24; i++) rgb.push(c.r, c.g, c.b)
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    parts.push(geo)
  }
  const wood = 0xab653c,
    trim = 0x613c29
  for (const [x, z, n] of [
    [-2.57, 1.65, 5],
    [1.66, 1.63, 6],
    [2.55, 0.98, 4],
    [-1.65, 1.36, 4],
    [-2.75, -0.58, 5],
  ]) {
    for (let j = 0; j < n; j++)
      piece(wood, x + 0.107 * j, 0.076, z, 0.073, 0.15 + (j % 2) * 0.014, 0.023)
    for (const y of [0.037, 0.113])
      piece(trim, x + 0.053 * (n - 1), y, z + 0.016, n * 0.107, 0.022, 0.021)
  }
  for (const [x, z] of [
    [-0.046, 1.58],
    [-1.87, 0.42],
    [1.46, 1.38],
    [2.8, 0.89],
    [0.48, 0.08],
    [-2.97, -0.55],
  ]) {
    piece(trim, x, 0.17, z, 0.033, 0.34, 0.033)
    piece(wood, x, 0.035, z, 0.085, 0.07, 0.085)
    piece(0x2f493d, x, 0.323, z, 0.132, 0.026, 0.132)
    piece(0x2f493d, x, 0.468, z, 0.154, 0.025, 0.154)
    piece(0xa87734, x, 0.493, z, 0.071, 0.028, 0.071)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) piece(trim, x + a * 0.049, 0.397, z + b * 0.049, 0.01, 0.124, 0.01)
    piece(0xffeb9f, x, 0.398, z, 0.085, 0.111, 0.085)
    glow(root, x, 0.401, z + 0.063, 0.46, 0xffbd52, 0.74)
  }
  for (const [i, o] of parent.children
    .filter((o) => o instanceof T.Mesh && 'fold' in o)
    .slice(0, 6)
    .entries()) {
    const depth = [0.399, 0.625, 0.3915, 0.4335, 0.665, 0.62][i]
    const s = o.scale.x
    for (const [x, y, z, w, h, d, c] of [
      [0, 0.176, 0.081, 0.144, 0.028, 0.019, 0xfcc665],
      [0, 0.174, 0.092, 0.117, 0.01, 0.004, 0x281607],
      [0, 0.627, 0.081, 0.36, 0.041, 0.042, wood],
      [-0.148, 0.31, 0.061, 0.026, 0.62, 0.043, wood],
      [0.148, 0.31, 0.061, 0.026, 0.62, 0.043, wood],
      [0, 0.019, 0.097, 0.372, 0.038, 0.182, trim],
    ]) {
      const p = v(x, y, depth + z)
        .multiplyScalar(s)
        .applyQuaternion(o.quaternion)
        .add(o.position)
      piece(c, p.x, p.y, p.z, w * s, h * s, d * s, o.rotation.y)
    }
  }
  const paper = matte(0xffffff)
  paper.vertexColors = true
  solid(root, mergeGeometries(parts), paper)
  const map = paint(2048, 1408, (c) => {
    c.scale(320, 320)
    c.translate(3.2, 2.2)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    const lanes = [
      [
        [-2.94, 1.24],
        [-2.32, 1.22],
        [-1.64, 0.78],
        [-0.83, 0.27],
        [0.32, 0.3],
        [1.36, 0.55],
        [2.64, 0.86],
      ],
      [
        [-2.42, 0.6],
        [-2.39, 1.07],
        [-1.73, 1.73],
        [-0.68, 1.86],
        [0.38, 1.81],
        [0.41, 1.12],
        [0.36, 0.34],
      ],
      [
        [0.4, 1.79],
        [1.18, 1.59],
        [1.62, 0.88],
        [1.35, 0.29],
      ],
    ]
    for (const route of lanes) {
      c.beginPath()
      for (const [x, z] of route) c.lineTo(x, z)
      for (const [w, tint] of [
        [0.31, '#b08a55'],
        [0.293, '#ffe6b4'],
        [0.245, '#ddbb80'],
      ] as const) {
        c.strokeStyle = tint
        c.lineWidth = w
        c.stroke()
      }
      c.lineWidth = 0.014
      c.strokeStyle = '#fcdfad'
      c.setLineDash([0.005, 0.08])
      c.stroke()
      c.setLineDash([])
    }
  })
  const paving = new T.MeshBasicMaterial({ map, transparent: true, opacity: 0.79, depthWrite: false })
  const roads = solid(root, new T.PlaneGeometry(6.4, 4.4), paving, 0, 0.004, 0)
  roads.rotation.x = -Math.PI / 2
  roads.castShadow = false
  return root
}
