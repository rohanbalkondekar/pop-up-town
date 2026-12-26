import { garland } from './stars'
import { sin, mix, smooth, clamp, load, v } from './art'
import { draw, room, camera, renderer } from './stage'
import { animateBook } from './book'
import { town, tree, clocks, treeRoutes, clockRoutes } from './worlds'
import { flight, controls, townRoutes } from './flight'
import { cue, hush, wake, toggle, preload } from './sound'

const assets = await load('town')
const decorate = room(assets)
const chapters = [town(assets)]
const otherPages = Promise.all([load('tree'), load('clocks')]).then(([branches, brass]) => {
  for (const p of [tree(branches), clocks(brass)]) {
    p.root.visible = false
    chapters.push(p)
  }
})
const routes = [townRoutes, treeRoutes, clockRoutes]
const pilot = flight(assets)
const lightStars = garland()
let priorStars = 0,
  shownStars = -1
const params = new URLSearchParams(location.search)
const debug = import.meta.env.DEV && params.has('debug')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const el = (id: string) => document.getElementById(id)!
const ui = document.querySelector('main')!
let level = 0,
  phase = 'opening',
  time = 0,
  clock = 0,
  prev = 0,
  verse = '',
  until = 0,
  lastLine = '',
  lastCount = -1
let page = chapters[0],
  elapsedFlight = 0
const bedtime = 240
const deadline = el('deadline')
const hint = el('hint')
const touch = matchMedia('(pointer:coarse)').matches
const steerText = touch ? 'Drag anywhere to steer' : 'Move the mouse to steer'
let practice = 0,
  idle = 0,
  ringUntil = 0
const titles = ['The Town', 'The Tree', 'The Clocks']
function begin(which: number, intro = true) {
  hush()
  if (!which) elapsedFlight = 0
  priorStars = which === level + 1 && phase === 'turn' ? priorStars + pilot.stars : 0
  shownStars = -1
  practice = idle = ringUntil = 0
  level = which
  page = chapters[level]
  time = 0
  phase = intro ? 'opening' : 'fly'
  for (const p of chapters) p.root.visible = false
  pilot.reset(page, routes[level], level, reduced)
  el('again').hidden = true
  verse = ''
  until = 0
  lastCount = -1
  el('name').textContent = titles[level]
}
begin(0)
preload()
const steering = controls(wake)
el('audio').onclick = toggle
function restart() {
  wake()
  begin(0)
}
el('again').onclick = el('restart').onclick = restart
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  if (e.code === 'KeyM') toggle()
  if (e.code === 'KeyR' || (phase === 'end' && e.code === 'Enter')) restart()
  if (debug && e.code === 'KeyH') ui.hidden = !ui.hidden
  if (debug && +e.key >= 1 && +e.key <= chapters.length) begin(+e.key - 1, false)
})
const target = v()
function hit(delivery: boolean, done: boolean, line?: string) {
  if (delivery) {
    cue('bell', 0.34, 0.85 + pilot.count * 0.048)
    if (line && reduced) {
      verse = line
      until = clock + 2.35
    }
  } else cue(pilot.step % 2 ? 'rustle' : 'fold', 0.42, 0.96 + 0.084 * pilot.step)
  if (done) {
    phase = 'lit'
    time = 0
  }
}
function lesson(dt: number) {
  const moved = steering(dt)
  if (level !== 0 || phase !== 'fly') return ''
  if (reduced || pilot.started) {
    if (moved) {
      idle = 0
      practice += dt
    } else idle += dt
    if (idle >= 8) practice = 0
    if (pilot.stars > 0 && pilot.stars > shownStars) {
      practice = 1
      idle = 0
    }
  }
  if (practice < 1) return steerText
  if (!ringUntil && pilot.ring.visible && !pilot.starTarget) ringUntil = clock + 2.8
  return clock < ringUntil ? 'Fly through the ring to deliver a letter' : ''
}
function step(dt: number) {
  const duration = reduced ? 0.42 : 1
  const before = time
  time += dt
  clock += dt
  const at = (t: number) => before < t * duration && time >= t * duration
  let open = 1,
    pop = 1,
    turn = 0
  if (phase === 'opening') {
    const t = time / duration
    open = smooth((t - 0.56) / 1.23)
    pop = clamp((t - 1.61) / 1.47)
    if (at(0.56)) cue('page', 0.6)
    if (at(1.66)) cue('fold', 0.79)
    if (t >= 3.08) {
      phase = 'fly'
      time = 0
    }
  } else if (
    phase === 'lit' &&
    time > (pilot.chaseRoute ? 4.64 : 2.58) &&
    (level === titles.length - 1 || chapters[level + 1])
  ) {
    phase = level === titles.length - 1 ? 'closing' : 'turn'
    time = 0
    cue('fold', 0.81, 0.87)
  } else if (phase === 'turn') {
    const t = time / duration
    pop = 1 - clamp(t / 1.13)
    turn = smooth((t - 1.03) / 1.42)
    if (at(1.03)) cue('page', 0.72, 0.9)
    if (t > 2.45) {
      begin(level + 1, false)
      phase = 'rise'
      pop = 0
      cue('rustle', 0.8)
    }
  } else if (phase === 'rise') {
    pop = clamp(time / duration / 1.61)
    if (pop === 1) {
      phase = 'fly'
      time = 0
      cue(level === 1 ? 'wind' : 'tick', 0.55)
    }
  } else if (phase === 'closing') {
    const t = time / duration
    pop = 1 - clamp(t / 1.39)
    open = 1 - smooth((t - 1.36) / 1.54)
    if (at(1.43)) cue('close', 0.74)
    if (t > 3.03) {
      phase = 'end'
      el('again').hidden = false
      verse = elapsedFlight <= bedtime ? 'Home before midnight.' : 'Good night, little town.'
      until = clock + 6
    }
  } else if (phase === 'end') {
    pop = open = 0
  }
  if (reduced) {
    // Cut between still spreads instead of sweeping the camera across the desk.
    open = Number(open >= 0.5)
    turn = 0
    pop = Number(pop >= 0.5)
  }
  const ready = phase === 'fly' || phase === 'lit'
  if (phase === 'fly' && pilot.started) elapsedFlight += dt
  deadline.style.strokeDashoffset = String(Math.floor(100 * clamp(elapsedFlight / bedtime)))
  const portrait = clamp((1.25 - camera.aspect) / 0.78)
  const drift = reduced ? 0 : 0.18 * sin(clock * 0.3)
  const center = v(mix(1.2 + portrait * 0.36, 0, open), mix(0.66, 1.91 - portrait * 0.02, open), 0)
  camera.position.set(
    mix(2.85 - portrait * 1.12, (1.17 + drift) * (1 - portrait), open),
    mix(8.1 + portrait * 5.3, 5.89 + portrait * 7.6, open),
    mix(5.7, 10.2, open) + portrait * mix(4.33, 11.45, open),
  )
  camera.position.z += Math.max(0, 1 / camera.aspect - 2.17) * 11
  camera.near = 0.36
  camera.fov = 36
  camera.updateProjectionMatrix()
  camera.lookAt(center)
  camera.updateMatrixWorld()
  animateBook(open, turn, phase === 'end' || phase === 'closing')
  page.animate(pop, clock, reduced)
  const chase = pilot.chaseRoute && ready
  const blend = chase ? (phase === 'fly' ? smooth(time / 2.18) : 1 - smooth((time - 0.68) / 2.25)) : 0
  page.detail.visible = !!chase && blend > 0.2
  if (page.detail.visible) page.extras(time, phase === 'lit', clock)
  const focus = chase
    ? pilot.chase(dt, clock, blend, phase === 'fly' && time > 2.18, hit)
    : camera.position.distanceTo(center)
  if (!chase) pilot.update(dt, clock, ready, reduced, page.obstacles, hit)
  lightStars(pilot.stars, level, pop, reduced ? 0 : clock, reduced)
  const tip = lesson(dt)
  if (shownStars !== pilot.stars) {
    shownStars = pilot.stars
    el('stars').textContent = '★ ' + shownStars
    el('result').textContent = '★ ' + (priorStars + shownStars) + ' / 24'
  }
  el('result').hidden = phase !== 'end'
  const launch = smooth((pop - 0.55) / 0.45)
  if (!reduced) {
    if ((phase === 'opening' || phase === 'rise') && launch > 0) pilot.enter(launch)
    if (phase === 'lit' && time > 1.85) pilot.leave(smooth((time - 1.85) / 1.58))
  }
  decorate(
    reduced ? 1 : clock,
    pilot.pos,
    reduced ? 0 : pilot.cheer,
    portrait,
    open,
    blend,
    phase === 'closing' || phase === 'end' ? 1 - open : 0,
  )
  el('info').hidden = !ready
  if (lastCount !== pilot.count) {
    lastCount = pilot.count
    el('count').innerHTML =
      '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 6 9 7 9-7"/></svg>' +
      pilot.count +
      ' / ' +
      page.destinations.length
  }
  const line = clock < until ? verse : tip
  if (lastLine !== line) {
    hint.textContent = line
    hint.classList.toggle('lesson', !!tip)
    hint.classList.toggle('drag', touch && line === steerText)
    lastLine = line
  }
  return focus
}
let speed = 1,
  paused = false
if (debug) {
  await otherPages
  ui.hidden = params.has('hide')
  if (params.has('level'))
    begin(clamp(Math.floor(Number(params.get('level')) || 1) - 1, 0, chapters.length - 1), false)
  Object.assign(window, {
    book: {
      get state() {
        const chase = pilot.chaseRoute
        const point = chase?.hint ?? target.copy(pilot.goal).project(camera)
        const ndc = pilot.pos.clone().project(camera)
        const rim = pilot.ring.position.clone().project(camera)
        const radius =
          (0.3 * pilot.ring.scale.x * camera.projectionMatrix.elements[5]) /
          -camera.worldToLocal(pilot.ring.position.clone()).z
        return {
          planeNdc: Math.max(Math.abs(ndc.x), Math.abs(ndc.y)),
          rim: pilot.ring.visible
            ? Math.max(Math.abs(rim.x) + radius / camera.aspect, Math.abs(rim.y) + radius)
            : 0,
          reading: pilot.reading.visible,
          d: chase?.distance,
          length: chase?.length,
          gate: chase?.index,
          delta: chase?.gate.offset.clone().sub(chase.offset).toArray(),
          gap: chase?.pos.distanceTo(camera.position),
          camera: camera.quaternion.toArray(),
          wall: chase?.walls.near(camera.position, 0.029),
          player: chase?.walls.near(chase.pos, 0.038),
          phase,
          level,
          time,
          count: pilot.count,
          stars: pilot.stars,
          bonus: chase?.gate.star,
          total: priorStars + pilot.stars,

          recipients: pilot.recipients,
          step: pilot.step,
          bumps: pilot.bumps,
          x: ((point.x + 1) * innerWidth) / 2,
          y: ((1 - point.y) * innerHeight) / 2,
          px: pilot.pos.x,
          py: pilot.pos.y,
          gx: pilot.goal.x,
          gy: pilot.goal.y,
          ratio: renderer.getPixelRatio(),
        }
      },
      inspect: (clearance = 0.105) => {
        const r = pilot.chaseRoute!
        r.walls.refresh()
        return {
          length: r.length,
          near: Array.from({ length: Math.floor(r.length * 20) }, (_, i) => i / 20)
            .filter((d) => r.walls.near(r.at(d), clearance))
            .map((d) => [
              d,
              ...r
                .at(d)
                .toArray()
                .map((x) => +x.toFixed(2)),
            ]),
          blocked: r.gates.flatMap((g, i) => (r.walls.near(g.goal, 0.113) ? [i] : [])),
        }
      },
      jump: (n: number) => begin(n - 1, false),
      hide: (hide: boolean) => (ui.hidden = hide),
      speed: (n: number) => (speed = n),
      pause: (p: boolean) => (paused = p),
      advance: (s: number) => {
        while (s > 0) {
          step(Math.min(s, 1 / 60))
          s -= 1 / 60
        }
      },
    },
  })
}
function frame(now: number) {
  const dt = prev ? (now - prev) / 1000 : 0
  prev = now
  let elapsed = paused ? 0 : Math.min(dt, 0.0667) * speed
  while (elapsed > 1 / 60) {
    step(1 / 60)
    elapsed -= 1 / 60
  }
  draw(step(elapsed), dt)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
