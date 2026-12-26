import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { clamp, mix, smooth, v, PI } from './art'
import { camera } from './stage'
import type { Chapter } from './worlds'

// Centre of the flight corridor, optional gate offsets, optional recipient index or loose star.
type Node = [number, number, number, number?, number?, (number | 'star')?]
const town: Node[] = [
  [0.62, 1.41, 2.29],
  [0.42, 1.23, 1.17, 0.276, 0.128, 'star'],
  [0.68, 1.19, 0.64],
  [1.27, 1.25, 0.56, -0.1, 0.13, 1],
  [1.62, 1.64, 0.78],
  [1.85, 1.79, 1.51, 0.29, 0.09, 'star'],
  [2.51, 1.73, 1.89],
  [3.02, 1.68, 1.38, -0.13, 0.11],
  [3.25, 1.89, 0.56],
  [3.48, 2.1, -0.27],
  [3.27, 2.53, -1.16, -0.22, -0.1, 3],
  [2.44, 3.2, -1.46],
  [1.54, 3.55, -1.09, -0.28, 0.14, 'star'],
  [0.91, 3.15, -0.19],
  [0.82, 2.43, 0.91, -0.12, -0.08],
  [0.39, 1.65, 1.81],
  [-0.58, 1.2, 1.95, 0.12, -0.14, 2],
  [-1.74, 1.04, 1.84, -0.19, 0.18],
  [-2.62, 1.05, 2.07],
  [-3.21, 1.37, 2.01],
  [-3.34, 1.74, 1.26, 0.29, 0.12, 'star'],
  [-2.92, 1.77, 1.12],
  [-2.37, 1.48, 1.23, 0.03, -0.14, 0],
  [-1.78, 1.42, 0.88],
  [-1.42, 1.19, 0.38],
  [-0.82, 1.15, 0.252, 0.09, 0.281, 'star'],
  [-0.05, 1.3, 0.24],
  [0.48, 1.62, 0.52, -0.1, 0.15],
  [0.54, 2, 1.13],
  [0.24, 2.6, 1.64],
  [-0.66, 3.16, 1.43, -0.28, 0.17, 'star'],
  [-2.03, 3.62, 0.05],
  [-2.66, 3.48, -1.15, 0.22, -0.18],
  [-2.03, 3.68, -2.02],
  [-0.82, 3.71, -2.49, 0.21, 0.22, 4],
  [0.57, 3.97, -2.24],
  [1.02, 3.92, -1.17, 0.29, 0.1, 'star'],
  [0.89, 3.4, -0.16],
  [0.19, 2.87, 0.58, 0.13, 0.07],
  [-0.55, 2.41, 0.48],
  [-1.29, 2.1, 0.36, 0.04, -0.2],
  [-1.93, 2.35, 0.53],
  [-1.91, 2.78, 1.34, -0.12, 0.2],
  [-1.04, 2.97, 1.97],
  [0.22, 2.57, 1.94, -0.27, 0.14, 'star'],
  [0.67, 2.29, 1.16],
  [0.42, 2.41, 0.48],
  [0, 2.56, 0.21, -0.12, 0.1, 5],
]
const tree: Node[] = [
  [0.78, 1.44, 2.3],
  [0.46, 1.19, 1.32, 0.28, 0.09, 'star'],
  [0.63, 1.24, 0.26],
  [1.11, 1.15, -0.81, 0.17, -0.13, 3],
  [1.89, 1.32, -1.55],
  [2.83, 1.66, -1.21, -0.2, -0.15],
  [3.06, 1.93, -0.28],
  [2.68, 2.17, 0.65],
  [1.77, 2.19, 1.12, -0.27, 0.15, 'star'],
  [0.68, 1.83, 1.53],
  [-0.56, 1.43, 1.47, 0.19, 0.17],
  [-1.49, 1.26, 0.42],
  [-1.54, 1.46, -0.64, -0.12, 0.18, 0],
  [-2.42, 1.72, -1.46],
  [-3.12, 2.13, -0.9, 0.16, -0.16],
  [-3.04, 2.42, 0.19],
  [-2.26, 2.57, 0.94, -0.28, 0.12, 'star'],
  [-1.03, 2.72, 1.16],
  [0.22, 2.86, 1.69, -0.18, 0.17],
  [1.56, 3.02, 1.54],
  [2.43, 3.45, 0.81, 0.27, -0.17, 'star'],
  [2.86, 3.84, -0.29],
  [2.51, 4.27, -1.24, -0.22, 0.1, 1],
  [1.25, 4.36, -1.42],
  [0.73, 4.46, -0.31],
  [1.25, 4.12, 0.97, 0.24, 0.2, 'star'],
  [1.88, 3.64, 1.22, -0.1, 0.16],
  [2.39, 3.07, 1.03],
  [2.87, 2.13, 0.04, 0.15, 0.14],
  [2.38, 1.47, -1.13],
  [1.22, 1.18, -1.54, -0.3, 0.1, 'star'],
  [-0.26, 1.36, -1.35],
  [-1.1, 1.31, -0.61, 0.12, 0.14, 2],
  [-1.84, 1.49, 0.52],
  [-1.31, 1.91, 1.16, -0.12, -0.12],
  [-0.18, 2.31, 1.65],
  [1.17, 2.99, 1.68, -0.19, 0.11],
  [1.28, 3.78, 1.02],
  [0.69, 4.35, 0.99, 0.29, 0.1, 'star'],
  [-0.27, 4.61, 0.87],
  [-1.21, 4.06, 1.13, 0.11, -0.18, 4],
  [-2.35, 3.99, 0.92],
  [-3.01, 3.37, -0.04, 0.18, 0.17],
  [-2.82, 2.57, -1.18],
  [-1.7, 1.73, -1.99, 0.17, -0.12],
  [-0.54, 1.11, -1.41],
  [-0.62, 1.42, -0.17, -0.26, 0.17, 'star'],
  [-0.49, 2.04, 1.39],
  [-0.96, 2.63, 2.22, 0.2, -0.08],
  [-0.16, 3.11, 2.54],
  [0.27, 3.37, 1.67, -0.13, 0.1, 5],
]
const clocks: Node[] = [
  [0.23, 1.54, 2.27],
  [0.26, 1.42, 1.31, -0.29, 0.08, 'star'],
  [0.25, 1.04, 0.81],
  [0.61, 0.92, 0.19, 0.11, 0.13, 5],
  [1.16, 0.87, -0.48],
  [2.05, 1.3, -0.46, 0.13, 0.12],
  [2.42, 1.96, 0.21],
  [1.65, 2.51, 0.56, 0.29, 0.12, 'star'],
  [1.42, 3.13, -0.16, 0.12, -0.16, 0],
  [2.48, 3.89, -0.73],
  [1.04, 4.04, -1.92, 0.19, -0.12],
  [-0.39, 4.39, -1.96],
  [-1.55, 4.13, -1.86, -0.29, 0.1, 'star'],
  [-2.64, 3.35, -0.77],
  [-2.56, 2.54, 0.34],
  [-1.76, 2.09, 0.51, 0.13, 0.14, 1],
  [-0.82, 2.21, 0.612, 0.08, -0.21],
  [-0.18, 2.08, 0.7],
  [0.63, 2.29, 0.619, -0.126, 0.263, 'star'],
  [1.49, 2.54, 0.44],
  [2.43, 2.29, -0.34, 0.14, 0.15, 2],
  [3.13, 2.06, -0.61],
  [3.38, 1.35, 0.58, 0.16, 0.19],
  [2.33, 1.16, 1.99],
  [1.06, 1.74, 1.84, -0.21, 0.05],
  [0.03, 2.22, 1.45],
  [-1.12, 1.62, 1.17, 0.27, 0.14, 'star'],
  [-1.72, 1.24, 0.76],
  [-2.08, 1.11, 0.24, 0.02, -0.15],
  [-2.62, 1.38, -0.51, 0.13, 0.15, 3],
  [-3.42, 1.55, -0.73],
  [-3.26, 2.04, -1.78],
  [-2.32, 2.92, -2.27, -0.18, 0.12],
  [-0.88, 3.44, -1.92],
  [-0.56, 3.76, -0.85, 0.27, -0.14, 'star'],
  [-1.05, 3.87, 0.36],
  [-1.59, 3.39, -0.04, -0.16, 0.11],
  [-2.48, 2.83, 0.82],
  [-2.03, 2.28, 1.88, 0.21, -0.12, 4],
  [-0.73, 1.72, 1.76],
  [0.32, 1.03, 1.63, 0.1, 0.16],
  [1.36, 1.18, 1.35],
  [1.78, 1.82, 0.58, 0.233, 0.179, 'star'],
  [2.44, 2.59, 0.57],
  [2.9, 3.21, -0.51, -0.16, 0.09],
  [2.28, 3.74, -1.62],
  [1.03, 3.56, -1.7, 0.15, -0.13],
  [0.74, 3.93, -0.45],
  [0.71, 3.69, 0.72, 0.26, 0.17, 'star'],
  [-0.02, 2.83, 1.48],
  [-0.43, 2.57, 0.6, -0.11, 0.14, 6],
]
export const courses = [town, tree, clocks]
const up = v(0, 1, 0)
const trees = new WeakMap<T.BufferGeometry, MeshBVH>()
function surfaces(page: Chapter) {
  const bodies: { mesh: T.Mesh; bvh: MeshBVH; inverse: T.Matrix4; box: T.Box3; scale: number }[] = []
  page.root.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material.transparent || !o.castShadow) return
    const geo = o.geometry
    let bvh = trees.get(geo)
    if (!bvh) {
      bvh = new MeshBVH(geo, { indirect: true })
      trees.set(geo, bvh)
    }
    bodies.push({ mesh: o, bvh, inverse: new T.Matrix4(), box: new T.Box3(), scale: 1 })
  })
  const local = v(),
    hit = { point: v(), distance: 0, faceIndex: 0 }
  function refresh() {
    page.root.updateWorldMatrix(true, true)
    for (const b of bodies) {
      b.inverse.copy(b.mesh.matrixWorld).invert()
      b.box.copy(b.mesh.geometry.boundingBox!).applyMatrix4(b.mesh.matrixWorld)
      b.scale = b.mesh.matrixWorld.getMaxScaleOnAxis()
    }
  }
  function near(p: T.Vector3, r: number) {
    if (p.y < 0.58 + r) return true
    for (const b of bodies) {
      if (b.box.distanceToPoint(p) > r) continue
      local.copy(p).applyMatrix4(b.inverse)
      // A leaf inside the search radius may contain only distant triangles
      // (especially around holes). Check the actual distance as well.
      const radius = r / b.scale
      if (b.bvh.closestPointToPoint(local, hit, radius, radius) && hit.distance < radius) return true
    }
    return false
  }
  return { near, refresh }
}
export function glide(page: Chapter, nodes: Node[]) {
  const walls = surfaces(page)
  const path = new T.CatmullRomCurve3(nodes.map(([x, y, z]) => v(x, y, z)))
  path.arcLengthDivisions = (nodes.length - 1) * 48
  const lengths = path.getLengths(),
    length = path.getLength()
  const at = (d: number) => path.getPointAt(clamp(d / length))
  function frame(d: number) {
    const center = at(d)
    const dir = at(d + 0.42)
      .sub(at(d - 0.42))
      .normalize()
    const right = dir.clone().cross(up).normalize()
    const vertical = right.clone().cross(dir)
    return { center, dir, right, vertical }
  }
  const gates = nodes.flatMap((node, i) => {
    if (node[3] === undefined) return []
    const d = lengths[i * 48]
    const f = frame(d)
    const offset = new T.Vector2(node[3], node[4])
    const address = typeof node[5] === 'number' ? node[5] : undefined
    const goal = f.center
      .clone()
      .addScaledVector(f.right, offset.x)
      .addScaledVector(f.vertical, offset.y)
    return [{ d, goal, offset, star: node[5] === 'star', address, cruise: 0 }]
  })
  // Longer stretches have more tailwind. Reserve time to bank on sharp curves.
  let start = 0,
    first = 0
  for (const [i, g] of gates.entries()) {
    if (g.address === undefined) continue
    const span = g.d - start
    const seconds = first === 0 ? 2.4 : Math.min(7.74, 3.4 + 0.45 * span)
    const cruise = span / seconds
    for (let j = first; j <= i; j++) gates[j].cruise = cruise
    start = g.d
    first = i + 1
  }
  const offset = new T.Vector2(),
    vel = new T.Vector2(),
    want = new T.Vector2()
  const pos = at(0),
    rot = new T.Quaternion(),
    view = v(),
    look = v(),
    eye = v(),
    sight = v()
  const horizon = new T.Quaternion()
  const marker = document.getElementById('edge')!
  const lesson = document.getElementById('hint')!
  const hint = v(),
    ringPosition = v(),
    probe = v()
  let distance = 0,
    index = 0,
    started = false,
    bumps = 0,
    impact = 0,
    bank = 0,
    speed = gates[0].cruise,
    linedUp = false,
    clean = false,
    lag = 0,
    ringScale = 1
  let gate = gates[0],
    tracked = -1
  const previous = new T.Vector2(10, 10)
  function reset() {
    offset.set(0, 0)
    vel.set(0, 0)
    index = distance = bumps = impact = bank = 0
    speed = gates[0].cruise
    lag = 0
    linedUp = clean = false
    tracked = -1
    previous.set(10, 10)
    gate = gates[0]
    pos.copy(at(0))
    started = false
  }
  function advance(
    dt: number,
    active: boolean,
    keys: T.Vector2,
    pointer: T.Vector2 | undefined,
    hit: (address: number | undefined, done: boolean, star: boolean) => void,
  ) {
    walls.refresh()
    if (!active || index === gates.length) return
    started = true
    const remaining = gate.d - distance
    impact = Math.max(0, impact - dt)

    const error = gate.offset.clone().sub(offset)
    if (pointer) {
      const aim = pointer.clone().sub(hint)
      if (!previous.equals(pointer)) {
        previous.copy(pointer)
        tracked = aim.length() < (gate.star ? 0.155 : 0.116) && pointer.length() > 0.025 ? index : -1
      }
      const pull = tracked === index ? 1 : gate.star ? 0 : 0.8 * smooth(1 - aim.length() / 0.54)
      want.copy(pointer).multiplyScalar(0.46).lerp(gate.offset, pull)
      want.sub(offset).multiplyScalar(5)
    } else want.copy(keys).multiplyScalar(0.76)
    // Ease a missed approach into the ring without ever stopping at its plane.
    const approach = remaining / speed
    if (approach > 0.42) linedUp = error.length() < 0.115
    const assist = gate.star ? 0 : smooth(1 - approach / 0.84)
    const steering = error.clone().multiplyScalar(6)
    want.lerp(steering, assist)
    want.clampLength(0, 0.86)
    vel.lerp(want, 1 - Math.exp(-dt * (impact > 0.16 ? 3 : 12)))
    offset.addScaledVector(vel, dt).clampLength(0, 0.46)
    const aligned = smooth(1 - error.length() / 0.28)
    const bend = frame(distance + 0.43).dir.dot(frame(distance - 0.24).dir)
    // Ease off when the rate-limited camera needs to catch up on a hairpin.
    const bankSpeed =
      mix(0.6, 1.07, smooth((bend - 0.2) / 0.68)) * (1 - 0.59 * smooth((lag - 0.14) / 0.24))
    const pace = gate.cruise * bankSpeed * (mix(0.915, 1.06, aligned) + (clean ? 0.035 : 0))
    speed = mix(speed, pace, 1 - Math.exp(-dt * 6))
    distance = Math.min(length, distance + dt * speed)
    const f = frame(distance)
    const trial = (s: number) =>
      probe
        .copy(f.center)
        .addScaledVector(f.right, offset.x * s)
        .addScaledVector(f.vertical, offset.y * s)
    let k = 1
    while (k > 0 && walls.near(trial(k), 0.079)) k -= 0.125
    if (k < 1) {
      if (impact <= 0) {
        bumps++
        impact = 0.25
        vel.copy(offset).setLength(-0.54)
      }
      offset.multiplyScalar(k)
    }
    pos.copy(trial(1))
    const turn = at(distance + 0.46)
      .sub(f.center)
      .normalize()
      .dot(f.right)
    bank = mix(bank, clamp(-1.35 * turn - 0.54 * vel.x, -0.7, 0.7), 1 - Math.exp(-dt * 6))
    if (distance >= gate.d) {
      clean = linedUp && impact <= 0 && pos.distanceTo(gate.goal) < 0.09
      linedUp = false
      const old = gate
      index++
      if (index < gates.length) gate = gates[index]
      vel.multiplyScalar(0.45)
      if (!old.star || pos.distanceTo(old.goal) < 0.112)
        hit(old.address, index === gates.length, old.star)
    }
  }
  function cameraPose(blend: number, dt: number, time: number, reading: boolean) {
    const f = frame(distance)
    const portrait = clamp((1 - camera.aspect) / 0.54)
    const back = 0.64 + portrait * 0.12

    const clear = (end: T.Vector3, from = pos, radius = 0.043) => {
      const n = Math.ceil(end.distanceTo(from) / 0.049)
      for (let i = 1; i <= n; i++)
        if (walls.near(probe.lerpVectors(from, end, i / n), mix(0.043, radius, i / n))) return false
      return true
    }
    function boom(d: number, height: number, follow: number) {
      const anchor = at(distance - d).addScaledVector(f.dir, Math.min(0, distance - d))
      return view
        .copy(anchor)
        .addScaledVector(f.right, offset.x * follow)
        .addScaledVector(f.vertical, height + offset.y * follow)
    }
    // Lower the chase boom under overhangs before shortening it.
    for (const [h, w] of [
      [0.205, 0.59],
      [0.147, 0.34],
      [0.085, 0.18],
      [0, 0],
      [-0.09, 0],
    ]) {
      if (clear(boom(back, h, w))) break
    }
    if (!clear(view)) {
      for (let d = back - 0.05; d > 0.15; d -= 0.05) if (clear(boom(d, 0.052, 0.1))) break
    }
    if (!distance || !eye.lengthSq()) eye.copy(view)
    else {
      eye.lerp(view, 1 - Math.exp(-dt * 12))
      if (!clear(eye)) {
        eye.lerp(view, 0.14)
        if (walls.near(eye, 0.04)) eye.copy(view)
      }
    }
    look.copy(pos).addScaledVector(f.dir, 0.26).addScaledVector(f.vertical, 0.096)
    if (!distance || !sight.lengthSq()) sight.copy(look)
    else sight.lerp(look, 1 - Math.exp(-dt * 14))
    camera.position.lerp(eye, blend)
    camera.fov = mix(36, 62 + portrait * 22, blend)
    camera.near = mix(0.36, 0.022, blend)
    camera.updateProjectionMatrix()
    const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye, sight, up))
    if (!distance) horizon.copy(q)
    else {
      const arc = horizon.angleTo(q)
      lag = arc
      horizon.rotateTowards(q, Math.min(arc * (1 - Math.exp(-dt * 19)), dt * PI * 0.66))
    }
    camera.quaternion.slerp(horizon, blend)
    camera.updateMatrixWorld()
    const forward = f.dir
      .clone()
      .addScaledVector(f.right, vel.x * 0.47)
      .addScaledVector(f.vertical, vel.y * 0.52)
      .normalize()
    const facing = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(forward, v(), up))
    facing.multiply(new T.Quaternion().setFromAxisAngle(v(0, 0, 1), -bank))
    rot.slerp(facing, distance ? 1 - Math.exp(-dt * 15) : 1)
    // Constrain the whole billboard, including its outer rim, in camera space.
    // Around corners bring it in front of the scenery and point toward the turn.
    camera.worldToLocal(ringPosition.copy(gate.goal))
    const depth = -ringPosition.z
    const focal = (innerHeight * camera.projectionMatrix.elements[5]) / 2
    const pixels = focal / Math.max(0.1, Math.abs(depth))
    const x = ringPosition.x * pixels,
      y = ringPosition.y * pixels
    const halfW = innerWidth / 2,
      halfH = innerHeight / 2
    const size =
      (gate.star ? 0.64 : gate.address === undefined ? 0.567 : 0.67) + 0.023 * Math.sin(time * 3)
    const radius = clamp(size * pixels * 0.3, 16, Math.min(halfW, halfH) * 0.38)
    const top = reading ? halfH * 0.18 : halfH - Math.min(74, halfH * 0.37)
    const bottom = innerWidth < 560 && lesson.classList.contains('lesson') ? 100 : 26
    const margin = Math.max(
      1,
      Math.abs(x) / (halfW - 25 - radius),
      -y / Math.max(1, halfH - bottom - radius),
      y / Math.max(1, top - radius),
    )
    hint.set(x / (margin * halfW), y / (margin * halfH), 0)
    const pinned = margin > 1 || depth < 0.15
    const z =
      pinned || !clear(gate.goal, camera.position, size * 0.3)
        ? Math.max(0.15, camera.near + 0.08)
        : depth
    ringScale = (radius * z) / (0.3 * focal)
    ringPosition
      .set((x / margin / focal) * z, (y / margin / focal) * z, -z)
      .applyQuaternion(camera.quaternion)
      .add(camera.position)
    marker.hidden = blend < 0.96 || index === gates.length || !pinned
    if (!marker.hidden) {
      const angle = Math.atan2(-y, x)
      marker.style.transform =
        'translate(' +
        (halfW + x / margin + Math.cos(angle) * (radius + 12)) +
        'px,' +
        (halfH - y / margin + Math.sin(angle) * (radius + 12)) +
        'px) rotate(' +
        angle +
        'rad)'
    }
    return camera.position.distanceTo(pos)
  }
  return {
    advance,
    cameraPose,
    reset,
    pos,
    rot,
    hint,
    gates,
    offset,
    at,
    ringPosition,
    get ringScale() {
      return ringScale
    },
    get clean() {
      return clean
    },
    get gate() {
      return gate
    },
    get index() {
      return index
    },
    get distance() {
      return distance
    },
    get started() {
      return started
    },
    get bumps() {
      return bumps
    },
    get impact() {
      return impact
    },
    get length() {
      return length
    },
    walls,
  }
}
