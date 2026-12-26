import { scenery, clockBack } from './scenery'
import { street } from './street'
import * as T from 'three'
import {
  paint,
  matte,
  solid,
  type Assets,
  model,
  add,
  group,
  world,
  clamp,
  sin,
  cos,
  PI,
  shade,
  glow,
  v,
  smooth,
} from './art'

export function chapter() {
  const root = group(world, 0, 0.562, 0)
  const detail = group(root)
  detail.visible = false
  const cards: { o: ReturnType<typeof model>; delay: number }[] = []
  const destinations: { pos: T.Vector3; light: (t: number) => void; text?: string; note?: T.Mesh }[] = []
  const obstacles: { x: number; y: number; r: number }[] = []
  function card(g: T.BufferGeometry, x: number, z: number, h: number, delay: number, yaw = 0) {
    const o = model(root, g, x, 0, z, h)
    o.rotation.y = yaw
    cards.push({ o, delay })
    return o
  }
  function animate(pop: number, _time: number, reduced: boolean) {
    root.visible = pop > 0
    for (const { o, delay } of cards) {
      const t = clamp((pop - delay) / (1 - delay))
      o.visible = pop > 0
      const angle =
        (PI / 2) * (1 - smooth(t * 1.31)) - (reduced ? 0 : 0.086 * sin(PI * clamp((t - 0.62) / 0.38)))
      o.fold.value = angle
    }
  }
  return {
    root,
    detail,
    cards,
    destinations,
    obstacles,
    card,
    animate,
    extras: (_time: number, _leaving: boolean, _clock: number) => {},
  }
}
export type Chapter = ReturnType<typeof chapter>
export function town(a: Assets) {
  const page = chapter()
  const { card, destinations, root } = page
  for (const [id, x, z, yaw, h, d, wy] of [
    [6, -2.44, 0.15, 0.27, 1, 0.46, 0.43],
    [3, 1.32, -0.49, -0.16, 1.27, 0.67, 0.84],
    [5, -0.62, 0.97, -0.05, 1.03, 0.46, 0.47],
    [4, 2.5, 0.25, -0.33, 0.97, 0.44, 0.46],
    [2, -1.35, -0.69, 0.16, 1.54, 0.72, 1.17],
    [1, 0, -1.06, 0, 2.91, 0.76, 1.83],
  ]) {
    const o = card(a['house' + id], x, z, h, [0, 0, 0.14, 0.21, 0.41, 0.34, 0.28][id], yaw)
    if (id === 1) o.scale.setScalar(0.89)
    const pos = v(x + sin(yaw) * d, 0.56 + wy, z + d + 0.46)
    const light = glow(root, x + sin(yaw) * d, wy, z + d + 0.147, 1.65, 0xff9f29)
    const spill = add(
      root,
      new T.Mesh(
        new T.PlaneGeometry(2.2, 1.53),
        new T.MeshBasicMaterial({
          map: light.material.map,
          color: 0xff991e,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
      x,
      0.015,
      z + d + 0.18,
    )
    spill.rotation.x = -PI / 2
    shade(root, x, 0.007, z, id === 1 ? 2.73 : 2.02, 2.49)
    destinations.push({
      pos,
      light(t) {
        const power = t * smooth(1 - Math.abs(o.fold.value))
        o.light.value = power
        light.material.opacity = power * 0.62
        spill.material.opacity = power * 0.86
      },
    })
  }
  for (const [i, [x, z, h]] of [
    [-2.72, -1.04, 1.54],
    [-2.24, -1.52, 2.24],
    [-1.3, -1.53, 2.795],
    [1.22, -1.49, 2.746],
    [2.21, -1.44, 1.977],
    [2.78, -1, 1.474],
    [2.74, 1.38, 0.797],
    [1.96, 1.11, 0.99],
    [0.9, 1.39, 0.7],
    [-2.83, 0.89, 0.92],
    [-2.05, 1.23, 0.67],
  ].entries()) {
    card(
      a[i ? 'Evergreen.' + String(i).padStart(3, '0') : 'Evergreen'],
      x,
      z,
      h * 0.53,
      0.12 + i * 0.047,
    )
    shade(root, x, 0.006, z, h * 0.72, h * 0.75)
  }
  page.detail.add(street(root))
  page.obstacles.push(
    { x: 0, y: 3.89, r: 0.285 },
    { x: -1.41, y: 2.56, r: 0.216 },
    { x: 1.36, y: 2.18, r: 0.216 },
  )
  scenery(page, a, 0)
  return page
}

export const treeRoutes = [
  [
    [-1.45, 1.26],
    [0.93, 2.92],
    [-1.68, 4.17],
  ],
  [
    [-0.39, 1.02],
    [2.33, 2.39],
    [0.28, 3.99],
  ],
  [
    [2.53, 1.25],
    [0.21, 2.76],
    [-2.24, 1.22],
  ],
  [
    [-0.43, 4.59],
    [2.52, 2.44],
    [0.34, 1.23],
    [-1.81, 3.08],
  ],
  [
    [2.25, 1.32],
    [-0.47, 2.52],
    [-2.68, 3.37],
  ],
  [
    [0.39, 4.45],
    [2.57, 2.23],
    [-0.8, 1.26],
    [-2.53, 3.61],
  ],
]

const poem = [
  'One loose thread becomes the moon.',
  'A sparrow sleeps beneath the eaves.',
  'The house grows feathers in its dreams.',
  'Swallows stitch the sky to night.',
  'I fold the miles into a wing.',
  'You leave one window bright.',
]
export function tree(a: Assets) {
  const page = chapter()
  const { root, card, destinations } = page
  const trunk = card(a.trunk, 0, -0.24, 1.28, 0)
  shade(root, 0, 0.009, 0, 3.72, 2.6)
  const branches = Array.from({ length: 10 }, (_, i) => {
    const y = [0.812, 1.113, 1.433, 1.772, 2.125][i >> 1]
    const branch = card(a['branch' + i], 0, -0.24, 2.25, 0.18 + i * 0.049)
    return { branch, y }
  })
  const leaves = [
    [-2.16, 2.65, 0.3],
    [1.86, 3.58, 0.6],
    [-1.16, 1.93, 0.6],
    [1.77, 2.04, 0.64],
    [-1.17, 3.81, 0.55],
    [0.27, 3.31, 1.03],
  ]
  const notes = leaves.map(([x, y, z], i) => {
    const anchor = group(root, x, y - 0.562, z)
    const geo = new T.BufferGeometry()
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [
          -0.39, 0, 0, -0.16, 0.14, 0, 0.2, 0.17, 0, 0.39, 0, 0, 0.18, -0.147, 0, -0.17, -0.16, 0, 0, 0,
          0.075,
        ],
        3,
      ),
    )
    geo.setIndex([0, 6, 1, 1, 6, 2, 2, 6, 3, 3, 6, 4, 4, 6, 5, 5, 6, 0])
    geo.computeVertexNormals()
    geo.setAttribute(
      'uv',
      new T.Float32BufferAttribute(
        [0, 0.5, 0.295, 0.94, 0.756, 1, 1, 0.5, 0.73, 0.04, 0.28, 0, 0.5, 0.5],
        2,
      ),
    )
    const letter = paint(512, 210, (c) => {
      const paper = c.createLinearGradient(0, 0, 0, 210)
      paper.addColorStop(0, '#f8ca80')
      paper.addColorStop(0.495, '#ffefbb')
      paper.addColorStop(0.505, '#f5d594')
      paper.addColorStop(1, '#ffeaba')
      c.fillStyle = paper
      c.fillRect(0, 0, 512, 210)
      c.fillStyle = '#451d0e'
      c.textAlign = 'center'
      c.font = 'italic bold 36px Georgia'
      const words = poem[i].split(' ')
      const candidates = words
        .slice(1)
        .map((_, j) => [words.slice(0, j + 1).join(' '), words.slice(j + 1).join(' ')])
      const width = (pair: string[]) => Math.max(...pair.map((line) => c.measureText(line).width))
      const pair = candidates.sort((a, b) => width(a) - width(b))[0]
      c.font = 'italic bold ' + Math.min(38, (36 * 318) / width(pair)) + 'px Georgia'
      c.fillText(pair[0], 256, 95, 318)
      c.fillText(pair[1], 256, 139, 318)
    })
    const leaf = solid(anchor, geo, matte(0xffffff, letter))
    leaf.material.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 uv=vMapUv;
      if(!gl_FrontFacing)uv.x=1.-uv.x;
      diffuseColor*=texture2D(map,uv);`,
      )
    }
    const attachment = [
      [-1.72, 2.94],
      [1.29, 3.63],
      [-0.64, 2.21],
      [1.19, 2.11],
      [-0.71, 3.41],
      [0.05, 2.77],
    ][i]
    const vein = new T.QuadraticBezierCurve3(
      v(),
      v((attachment[0] - x) * 0.69, 0.019, -0.16),
      v(attachment[0] - x, attachment[1] - y, -z - 0.12),
    )
    solid(anchor, new T.TubeGeometry(vein, 12, 0.01, 5, false), matte(0xa45524))
    const shine = glow(anchor, 0, 0, 0.15, 1.37, 0xff941a)
    destinations.push({
      pos: v(x, y, z + 0.44),
      text: poem[i],
      note: leaf,
      light(t) {
        leaf.material.emissive.setRGB(t * 0.46, t * 0.21, t * 0.022)
        shine.material.opacity = t * 0.6
      },
    })
    return anchor
  })
  // Secondary boughs fill the open sides of the original silhouette.
  for (const [n, angle] of [
    [0, 1.17],
    [3, -0.98],
    [4, 1.22],
    [8, -1.43],
    [9, -0.94],
  ]) {
    const extra = model(page.detail, a['branch' + n], 0, 0, -0.24)
    extra.rotation.y = angle
  }
  const animate = page.animate
  page.animate = (pop, time, reduced) => {
    animate(pop, time, reduced)
    for (const [i, { branch, y }] of branches.entries()) {
      const a = trunk.fold.value,
        b = branch.fold.value
      branch.position.y = y * (cos(a) - cos(b))
      branch.position.z = -0.24 + (y > 1.28 ? 2.56 - y : y) * sin(a) - y * sin(b)
      branch.rotation.y = (reduced ? 0 : 0.031 * sin(time * 1.1 + i)) * smooth(pop)
    }
    for (const [i, note] of notes.entries()) {
      const t = smooth((pop - 0.62 - i * 0.028) / 0.22)
      note.visible = t > 0.02
      note.rotation.z = 0.23 * sin(i * 4 + (reduced ? 0 : time * 0.95))
      note.rotation.y = PI * 0.5 * (1 - t)
      note.position.y = leaves[i][1] - 0.562 - 0.16 * (1 - t)
    }
  }
  page.obstacles.push(
    { x: 0.09, y: 1.45, r: 0.16 },
    { x: -0.83, y: 2.01, r: 0.18 },
    { x: 1.3, y: 2.86, r: 0.19 },
    { x: 0.15, y: 2.91, r: 0.17 },
  )
  scenery(page, a, 1)
  return page
}

export const clockRoutes = [
  [
    [-0.31, 2.61],
    [-1.94, 1.44],
    [0.25, 3.74],
  ],
  [
    [0.63, 2.05],
    [-1.73, 3.29],
    [-2.48, 1.18],
  ],
  [
    [-0.63, 3.23],
    [1.95, 1.18],
    [-0.5, 2.22],
  ],
  [
    [2.42, 1.57],
    [-0.56, 3.71],
    [-2.31, 1.94],
  ],
  [
    [1.3, 2.29],
    [-0.42, 1.33],
    [-2.62, 3.48],
  ],
  [
    [1.82, 1.38],
    [-0.82, 2.72],
    [1.51, 3.78],
  ],
  [
    [-0.94, 2.26],
    [1.92, 3.37],
    [2.34, 1.14],
    [-1.66, 2.66],
  ],
]
export function clocks(a: Assets) {
  const page = chapter()
  const { root, destinations, obstacles } = page
  const specs = [
    [0, 0.03, 1.822, 1.19],
    [1.58, -0.11, 1.12, 0.593],
    [-1.79, -0.17, 1.53, 0.634],
    [-1.42, -0.88, 2.902, 0.51],
    [1.57, -0.81, 2.51, 0.55],
    [-2.55, -1.1, 0.757, 0.52],
    [2.53, -1.1, 1.627, 0.491],
    [0.78, 1.11, 0.768, 0.395],
    [2.26, 1.11, 0.626, 0.31],
    [-0.61, 0.78, 0.446, 0.286],
    [-2.58, 0.82, 1.21, 0.38],
  ]
  const units = specs.map(([x, z, h, r], i) => {
    const axis = group(root, x, 0, z)
    axis.rotation.y = -x * 0.14
    const pivot = group(axis)
    const dial = model(pivot, a['clock' + i])
    const hands = group(pivot, 0, h)
    hands.rotation.x = -0.13
    clockBack(hands, r)
    const short = model(hands, a['Hour' + i], 0, 0, r * 0.225)
    const long = model(hands, a['Second' + i], 0, 0, r * (i === 0 ? 0.35 : 0.28))
    const light = glow(hands, 0, 0, 0.42 * r, r * 3.95, 0xffb132, 0)
    shade(root, x, 0.007, z, r * 2.4, r * 1.69)
    return { x, z, r, h, dial, pivot, short, long, light }
  })
  const gears = [
    [-0.25, 0.876, 0.91, 0.359],
    [0.82, 0.8, 1.18, 0.287],
    [-0.922, 0.11, 0.8, 0.424],
    [1.73, 0.35, 0.97, 0.314],
  ].map(([x, z, y, r], i) => {
    const base = group(root, x, 0, z)
    const wheel = model(base, a['gear' + i], 0, y, 0)
    return { base, wheel, r }
  })
  for (const i of [4, 2, 6, 5, 3, 1, 0]) {
    const { x, h, z, dial, light, r } = units[i]
    destinations.push({
      pos: v(x + 0.26 * r, 0.562 + h + 0.18 * r, Math.max(i === 5 ? 1.62 : 0.74, z + 0.7 * r)),
      light(t) {
        light.material.opacity = t * 0.56
        dial.light.value = t * 1.7
      },
    })
  }
  const animate = page.animate
  page.animate = (pop, time, reduced) => {
    animate(pop, time, reduced)
    obstacles.length = 0
    for (const [i, { x, h, r, pivot, short, long }] of units.entries()) {
      const u = clamp((pop - 0.045 * i) / (1 - 0.045 * i))
      const a =
        (1 - smooth(u * 1.22)) * PI * 0.5 - (reduced ? 0 : 0.077 * sin(PI * clamp((u - 0.67) / 0.33)))
      pivot.rotation.x = a
      pivot.scale.z = Math.max(0.025, cos(a))
      pivot.position.y = 0.024 * sin(a)
      short.rotation.z = -1.91 * i - 1.36 - time * 0.13
      long.rotation.z = -1.91 * i + 0.43 - time * (reduced ? 0.78 : 1.51 + i * 0.079)
      if (i < 7) {
        for (let j = 1; j <= 6; j++) {
          const length = j * r * 0.133
          obstacles.push({
            x: x - length * sin(long.rotation.z),
            y: 0.562 + h + length * cos(long.rotation.z),
            r: i === 0 ? 0.145 : 0.093,
          })
        }
      }
    }
    for (const [i, { wheel, base, r }] of gears.entries()) {
      base.rotation.x = (1 - smooth((pop - 0.29 - i * 0.088) / 0.4)) * PI * 0.5
      base.scale.z = Math.max(0.035, cos(base.rotation.x))
      wheel.rotation.z = (time * (i % 2 ? 1 : -1) * (reduced ? 0.1 : 0.53)) / r
    }
  }
  scenery(page, a, 2)
  return page
}
