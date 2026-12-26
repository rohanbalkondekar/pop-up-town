import * as T from 'three'
import {
  world,
  glow,
  group,
  v,
  solid,
  model,
  PI,
  sin,
  cos,
  clamp,
  smooth,
  mix,
  disc,
  type Assets,
} from './art'
import { star } from './stars'
import { cue } from './sound'
import { camera, overlay } from './stage'
import { courses, glide } from './course'
import type { Chapter } from './worlds'

const keys = new Set<string>()
const pointer = new T.Vector2()
let aiming = false
export function controls(wake: () => void) {
  const canvas = document.querySelector('canvas')!
  let motion = 0
  function aim(e: PointerEvent) {
    const x = (e.clientX / innerWidth) * 2 - 1,
      y = 1 - (e.clientY / innerHeight) * 2
    if (x !== pointer.x || y !== pointer.y) motion = 0.22
    pointer.set(x, y)
    aiming = true
  }
  canvas.onpointerdown = (e) => {
    wake()
    canvas.setPointerCapture(e.pointerId)
    aim(e)
  }
  canvas.onpointermove = (e) => {
    if (e.buttons || e.pointerType === 'mouse') aim(e)
  }
  window.addEventListener('keydown', (e) => {
    wake()
    keys.add(e.code)
    aiming = false
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => {
    keys.clear()
    motion = 0
    aiming = false
  })
  // Bridge short gaps between pointer events, but never count a parked cursor.
  return (dt: number) => {
    motion = Math.max(0, motion - dt)
    return (
      motion > 0 || (keys.size > 0 && [...keys].some((code) => /^(Arrow|Key[WASD])/.test(code)))
    )
  }
}
const routes = [
  [
    [-1.04, 1.41],
    [-2.61, 2.53],
  ],
  [
    [-1.99, 3.24],
    [0.12, 2.61],
    [2.27, 3.35],
  ],
  [
    [2.68, 1.01],
    [0.73, 2.82],
    [-2.24, 1.57],
  ],
  [
    [-2.34, 3.73],
    [0.13, 3.08],
    [2.07, 4.32],
    [1.02, 1.34],
  ],
  [
    [1.84, 3.29],
    [-0.02, 1.07],
    [-2.66, 3.77],
  ],
  [
    [0.28, 4.85],
    [2.57, 2.61],
    [-0.42, 1.19],
    [-2.47, 3.38],
  ],
]
export const townRoutes = routes
export function flight(a: Assets) {
  const rig = group(world)
  const plane = model(rig, a.plane)
  plane.scale.setScalar(0.57)
  plane.material.emissive.setRGB(0.27, 0.018, 0.005)
  const halo = glow(rig, 0, 0, -0.11, 1.04, 0xff7b32, 0.38)
  const ring = group(world)
  const outline = group(ring)
  const prize = star(ring, 0.295)
  const rim = solid(
    outline,
    new T.TorusGeometry(0.242, 0.021, 8, 54),
    new T.MeshBasicMaterial({ color: 0xffe392 }),
  )
  rim.castShadow = false
  solid(outline, new T.TorusGeometry(0.295, 0.004, 5, 54), new T.MeshBasicMaterial({ color: 0xffcc52 }))
  glow(ring, 0, 0, 0.01, 1.43, 0xffaf26, 0.51)
  const jewel = group(ring)
  for (const r of [0, PI / 2]) {
    const o = solid(jewel, new T.OctahedronGeometry(0.122), new T.MeshBasicMaterial({ color: 0xfff4bb }))
    o.scale.set(0.25, 1, 0.25)
    o.rotation.z = r
  }
  const mail = model(ring, a.letter)
  mail.rotation.x = PI / 2
  mail.position.z = 0.04
  mail.scale.setScalar(0.179)
  mail.material.emissive.setRGB(0.19, 0.082, 0.015)
  const dots = Array.from({ length: 18 }, () => glow(world, 0, 0, 0, 0.065, 0xffce6e, 1, disc))
  const trail = Array.from({ length: 19 }, () => glow(world, 0, 0, 0, 0.052, 0xffe5a1, 1, disc))
  const sparks = Array.from({ length: 23 }, () => glow(world, 0, 0, 0, 0.062, 0xffbc49, 1, disc))
  const pos = v(),
    velocity = v(),
    goal = v(),
    wish = v(),
    last = v(),
    burst = v()
  const forward = v(),
    up = v(),
    right = v(),
    basis = new T.Matrix4(),
    attitude = new T.Quaternion(),
    ray = new T.Raycaster()
  let index = 0,
    step = 0,
    lock = 0,
    flash = 0,
    shield = 0,
    bounces = 0,
    started = false,
    mailbox = false
  let page: Chapter, path: number[][][]
  function target() {
    mailbox = step === path[index].length
    const dest = page.destinations[index].pos
    if (mailbox) goal.copy(dest)
    else {
      const [x, y, z] = path[index][step]
      goal.set(x, y, z ?? (y < 2.1 ? 1.98 : y > 3.7 ? 0.24 : 1.29))
    }
    last.copy(pos)
  }
  let route3d: ReturnType<typeof glide> | undefined
  const cache = new WeakMap<Chapter, ReturnType<typeof glide>>()
  const deliveries: number[] = []
  const startPose = new T.Quaternion()
  const exitPose = new T.Quaternion().setFromEuler(new T.Euler(-0.22, -Math.PI / 2, -0.38, 'YXZ'))
  const reading = solid(
    overlay,
    new T.BufferGeometry(),
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  )
  reading.visible = false
  reading.renderOrder = 100
  reading.castShadow = false
  reading.frustumCulled = false
  let readTime = 0,
    stars = 0,
    shine = 0
  const confetti = Array.from({ length: 9 }, () => star(world, 0.027))
  function collect() {
    stars++
    shine = 0.7
    cue('bell', 0.39, 1.24 + stars * 0.046)
  }
  function reset(p: Chapter, route: number[][][], level: number, reduced: boolean) {
    route3d = undefined
    if (!reduced && courses[level]) {
      if (!cache.has(p)) cache.set(p, glide(p, courses[level]))
      route3d = cache.get(p)!
      route3d.reset()
    }
    stars = shine = 0
    for (const piece of confetti) piece.visible = false
    deliveries.length = 0
    reading.visible = false
    readTime = 0
    plane.scale.setScalar(0.57)
    halo.scale.setScalar(1.04)
    document.getElementById('edge')!.hidden = true
    page = p
    path = route
    pos.set(0.83, 1.47, 2.23)
    velocity.set(0, 0, 0)
    started = aiming = false
    index = step = lock = flash = shield = bounces = 0
    forward.set(-1, 0.18, -0.04).normalize()
    for (const t of trail) {
      t.position.copy(pos)
      t.visible = false
    }
    target()
  }
  function bump(x: number, y: number, r: number) {
    const dx = pos.x - x,
      dy = pos.y - y,
      l = Math.hypot(dx, dy)
    if (l > r || shield > 0 || goal.distanceTo(pos) < 0.45) return
    velocity.set(dx, dy, 0).setLength(2.32)
    pos.addScaledVector(velocity, 0.048)
    shield = 1.18
    bounces++
  }
  function update(
    dt: number,
    time: number,
    ready: boolean,
    reduced: boolean,
    obstacles: Chapter['obstacles'],
    onHit: (delivery: boolean, done: boolean, text?: string) => void,
  ) {
    const done = index >= page.destinations.length
    rig.rotation.z = 0
    rig.visible = ready
    ring.visible = ready && !done
    lock -= dt
    shield -= dt
    flash -= dt
    const dir = (...codes: string[]) => Number(codes.some((code) => keys.has(code)))
    const x = dir('ArrowRight', 'KeyD') - dir('ArrowLeft', 'KeyA'),
      y = dir('ArrowUp', 'KeyW') - dir('ArrowDown', 'KeyS')
    const bonus = () => !mailbox && (step === 0 || (step === 1 && index < 8 - path.length))
    if (ready && !done && lock <= 0) {
      wish.set(x, y, 0)
      if (aiming) {
        ray.setFromCamera(pointer, camera)
        const r = ray.ray
        // A target on a deeper page must be reachable with a stationary pointer.
        const distance = r.distanceToPoint(goal)
        const depth = mix(goal.z, pos.z, smooth((distance - 0.27) / 0.55))
        wish
          .copy(r.direction)
          .multiplyScalar((depth - r.origin.z) / r.direction.z)
          .add(r.origin)
          .sub(pos)
        wish.z = 0
        if (wish.length() < 0.02) wish.setScalar(0)
        else wish.multiplyScalar(6)
      }
      if (wish.length() > 0.08) started = true
      wish.clampLength(0, 1).multiplyScalar(1.48)
      velocity.lerp(wish, 1 - Math.exp(-dt * (shield > 1.07 ? 2 : 10)))
      pos.addScaledVector(velocity, dt)
      pos.x = clamp(pos.x, -3, 3)
      pos.y = clamp(pos.y, 0.89, 5.12)
      const dist = Math.hypot(pos.x - goal.x, pos.y - goal.y)
      const t = 1 - smooth(dist / Math.max(0.6, Math.hypot(last.x - goal.x, last.y - goal.y)))
      pos.z = mix(last.z, goal.z, t) + Math.min(0.58, 0.18 * last.distanceTo(goal)) * sin(PI * t)
      for (const o of obstacles) bump(o.x, o.y, o.r)
      if (dist < (mailbox ? 0.294 : 0.24)) {
        burst.copy(goal)
        flash = mailbox ? 0.88 : 0.47
        if (mailbox) {
          index++
          step = 0
          lock = 0.54
          velocity.multiplyScalar(0.23)
        } else {
          if (bonus() && reduced) collect()
          step++
        }
        const end = index >= page.destinations.length
        onHit(mailbox, end, mailbox ? page.destinations[index - 1].text : undefined)
        if (!end) target()
      }
    }
    const mp = reduced ? 0 : 1
    rig.position.copy(pos)
    rig.position.y += 0.033 * sin(time * 3) * mp
    if (done) forward.lerp(v(-1, 0.19, 0), 1 - Math.exp(-dt * 9))
    else if (velocity.length() > 0.12) {
      const angle = Math.atan2(velocity.y, velocity.x) - Math.atan2(forward.y, forward.x)
      forward.applyAxisAngle(v(0, 0, 1), Math.atan2(sin(angle), cos(angle)) * (1 - Math.exp(-dt * 15)))
    }
    up.copy(camera.position).sub(pos).normalize()
    right.crossVectors(up, forward).normalize()
    up.crossVectors(forward, right).normalize()
    basis.makeBasis(right, up, forward)
    attitude.setFromRotationMatrix(basis)
    plane.quaternion.slerp(attitude, ready ? 1 - Math.exp(-dt * 19) : 1)
    plane.rotateZ((-0.48 + 0.18 * velocity.y + mp * 0.089 * sin(time * 2)) * Math.min(dt * 15, 1))
    halo.material.opacity = shield > 0 ? 0.77 : 0.29
    ring.position.copy(goal)
    ring.quaternion.copy(camera.quaternion)
    ring.scale.setScalar((mailbox ? 1.29 : 1) + 0.046 * mp * sin(time * 4))
    prize.visible = bonus()
    outline.visible = !prize.visible
    jewel.visible = !mailbox && !prize.visible
    mail.visible = mailbox
    mail.rotation.y = 0.12 * mp * sin(time * 3)
    const n = clamp(Math.floor(goal.distanceTo(pos) / 0.155), 2, dots.length)
    for (const [i, dot] of dots.entries()) {
      dot.visible = ring.visible && i < n
      const u = (i + ((0.5 * time * mp) % 1)) / n
      dot.position.lerpVectors(pos, goal, u)
      dot.position.y += 0.217 * sin(PI * u)
      dot.material.opacity = 0.35 + u * 0.61
    }
    for (let i = trail.length - 1; i >= 0; i--) {
      const o = trail[i]
      o.visible = ready && started && !reduced && !done
      o.position.lerp(i ? trail[i - 1].position : rig.position, 1 - Math.exp(-dt * 42))
      o.material.opacity = 0.85 - i * 0.044
    }
    for (const [i, o] of sparks.entries()) {
      o.visible = flash > 0 && !reduced
      const u = 1 - clamp(flash / 0.63),
        ang = i * 2.4,
        d = (0.39 + (i % 5) * 0.1) * Math.sqrt(u)
      o.position.copy(burst).add(v(cos(ang) * d, sin(ang) * d + 0.32 * u, (i % 3) * 0.09))
      o.material.opacity = 1 - u
    }
    for (const [i, d] of page.destinations.entries())
      d.light(i === index - 1 ? smooth((0.54 - lock) / 0.28) : Number(i < index))
  }
  function chase(
    dt: number,
    time: number,
    blend: number,
    active: boolean,
    onHit: (delivery: boolean, done: boolean, text?: string) => void,
  ) {
    const r = route3d!
    const dir = (...codes: string[]) => Number(codes.some((c) => keys.has(c)))
    const steering = new T.Vector2(
      dir('ArrowRight', 'KeyD') - dir('ArrowLeft', 'KeyA'),
      dir('ArrowUp', 'KeyW') - dir('ArrowDown', 'KeyS'),
    )
    flash -= dt
    lock -= dt
    r.advance(dt, active, steering, aiming ? pointer : undefined, (address, done, bonus) => {
      burst.copy(goal)
      flash = 0.46
      if (bonus) {
        collect()
        return
      }
      if (address !== undefined) {
        deliveries.push(address)
        index++
        step = 0
        lock = 0.54
        const note = page.destinations[address].note
        if (note) {
          reading.geometry = note.geometry
          reading.material.map = (note.material as T.MeshStandardMaterial).map
          readTime = 1.47
        }
      } else step++
      onHit(
        address !== undefined,
        done,
        address === undefined ? undefined : page.destinations[address].text,
      )
    })
    readTime -= dt
    pos.copy(r.pos)
    goal.copy(r.gate.goal)
    started = r.started
    bounces = r.bumps
    reading.visible = readTime > 0
    const focus = r.cameraPose(blend, dt, time, reading.visible)
    if (reading.visible) {
      const appear = smooth((1.47 - readTime) / 0.2),
        fade = smooth(readTime / 0.19)
      const height = Math.tan((camera.fov * PI) / 360) * 0.85
      const width = Math.min(height * camera.aspect * 1.13, height * 0.76)
      reading.scale.set(width, width, 0.038)
      reading.position
        .set(0, height * (0.065 + 0.21 * appear), -0.425)
        .applyQuaternion(camera.quaternion)
        .add(camera.position)
      reading.quaternion.copy(camera.quaternion)
      reading.rotateX(-0.85 * (1 - appear))
      reading.rotateZ(0.04 * sin(time * 2))
      reading.material.opacity = fade * appear
    }
    rig.position.copy(pos)
    rig.visible = true
    rig.rotation.z = 0
    plane.scale.setScalar(mix(0.57, 0.195, blend))
    if (!r.started) plane.quaternion.copy(startPose).slerp(r.rot, smooth(blend * 1.5))
    else plane.quaternion.copy(r.rot)
    halo.material.opacity = r.impact > 0 ? 0.5 : 0.22
    halo.scale.setScalar(0.32)
    mailbox = r.gate.address !== undefined
    ring.visible = blend > 0.76 && index < page.destinations.length
    ring.position.copy(r.ringPosition)
    ring.quaternion.copy(camera.quaternion)
    ring.scale.setScalar(r.ringScale)
    prize.visible = r.gate.star
    prize.rotation.z = 0.21 * sin(time * 3.52)
    prize.rotation.y = 0.38 * cos(time * 3.15)
    outline.visible = !prize.visible
    jewel.visible = !mailbox && !prize.visible
    mail.visible = mailbox
    shine = Math.max(0, shine - dt)
    for (const [i, o] of confetti.entries()) {
      o.visible = shine > 0
      if (!o.visible) continue
      const u = 1 - shine / 0.7,
        a = i * 2.4 + u * 1.56
      o.position
        .set(cos(a) * 0.34 * u, sin(a) * 0.26 * u, 0.16 * u)
        .applyQuaternion(camera.quaternion)
        .add(pos)
      o.quaternion.copy(camera.quaternion)
      o.rotateZ(a + u * 4)
      o.scale.setScalar(0.034 * sin(PI * u))
    }
    halo.material.opacity += shine * 0.9
    for (const [i, dot] of dots.entries()) {
      const d = r.distance + 0.22 + i * 0.132 + ((time * 0.19) % 0.132)
      dot.visible = ring.visible && d < r.gate.d - 0.19
      if (!dot.visible) continue
      dot.position.copy(r.at(d)).lerp(goal, smooth((d - r.gate.d + 0.86) / 0.86) * 0.56)
      dot.scale.setScalar(0.026)
      dot.material.opacity = 0.75
    }
    for (const [i, o] of sparks.entries()) {
      o.visible = flash > 0 && (r.clean || i < 10)
      if (!o.visible) continue
      const u = 1 - flash / 0.46,
        ang = i * 2.4,
        d = (0.15 + (i % 5) * 0.024) * Math.sqrt(u)
      o.position
        .set(cos(ang) * d, sin(ang) * d + 0.08 * u, (i % 3) * 0.035)
        .applyQuaternion(camera.quaternion)
        .add(burst)
      o.scale.setScalar(0.025)
      o.material.opacity = 1 - u
    }
    for (const [i, d] of page.destinations.entries())
      d.light(deliveries.includes(i) ? (i === deliveries.at(-1) ? smooth((0.54 - lock) / 0.28) : 1) : 0)
    return focus
  }
  function enter(t: number) {
    rig.visible = true
    rig.position.set(pos.x + 5.8 * (1 - t), pos.y + 2.1 * sin(PI * t), pos.z + 1.48 * (1 - t))
    rig.rotation.z = -0.67 * cos(t * PI) * (1 - t)
    if (route3d) {
      rig.position.lerp(route3d.pos, smooth(t))
      startPose.copy(plane.quaternion)
    }
  }
  function leave(t: number) {
    rig.position.set(pos.x - 7 * t, pos.y + 2.8 * sin(PI * t * 0.86), pos.z + 2 * t)
    if (route3d) plane.quaternion.slerp(exitPose, smooth(t * 4))
    rig.rotation.z = -0.28 * cos(PI * t) * smooth(t * 3)
  }
  return {
    reset,
    chase,
    ring,
    reading,
    get recipients() {
      return deliveries
    },
    get chaseRoute() {
      return route3d
    },
    update,
    enter,
    leave,
    pos,
    goal,
    get starTarget() {
      return prize.visible
    },
    get stars() {
      return stars
    },
    get count() {
      return index
    },
    get step() {
      return step
    },
    get started() {
      return started
    },
    get bumps() {
      return bounces
    },
    get cheer() {
      return clamp(lock * 2)
    },
  }
}
