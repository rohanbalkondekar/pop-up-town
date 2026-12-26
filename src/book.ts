import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  PI,
  sin,
  cos,
  clamp,
  random,
  world,
  paint,
  matte,
  box,
  solid,
  group,
  glow,
  shade,
  gold,
} from './art'

function grain(c: CanvasRenderingContext2D, w: number, h: number, a: number) {
  const data = c.getImageData(0, 0, w, h)
  for (let i = 0; i < data.data.length; i += 4) {
    const amount = (random() - 0.5) * a
    for (let j = 0; j < 3; j++) data.data[i + j] += amount
  }
  c.putImageData(data, 0, 0)
}
const cover = paint(1024, 1360, (c) => {
  c.fillStyle = '#922d23'
  c.fillRect(0, 0, 1024, 1360)
  for (let x = 0; x < 1024; x += 3) {
    c.fillStyle = '#2d0d071e'
    c.fillRect(x, 0, 1, 1360)
  }
  const g = c.createLinearGradient(0, 0, 1024, 1100)
  ;['#b57127', '#fff1a8', '#d78a36', '#ffdc80', '#d48034'].forEach((k, i) => g.addColorStop(i / 4, k))
  c.fillStyle = c.strokeStyle = g
  c.lineWidth = 6
  c.strokeRect(62, 56, 906, 1248)
  c.lineWidth = 2
  c.strokeRect(75, 69, 880, 1222)
  c.translate(515, 680)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      c.save()
      c.scale(a, b)
      c.translate(440, 611)
      c.lineWidth = 5
      c.beginPath()
      c.arc(0, 0, 78, PI, 1.5 * PI)
      c.stroke()
      c.rotate(-PI / 4)
      for (let j = 0; j < 5; j++) {
        c.rotate(PI / 12)
        c.beginPath()
        c.ellipse(0, -33, 6, 25, 0, 0, PI * 2)
        c.fill()
      }
      c.restore()
    }
  c.textAlign = 'center'
  c.font = 'bold 162px Georgia,serif'
  c.fillText('Pop-Up', 0, -124)
  c.font = 'italic 213px Georgia,serif'
  c.fillText('Town', -9, 60)
  c.lineWidth = 3
  for (const a of [-1, 1]) {
    c.beginPath()
    c.moveTo(a * 72, 132)
    c.lineTo(a * 286, 132)
    c.stroke()
    c.beginPath()
    c.moveTo(a * 94, -361)
    c.lineTo(a * 236, -361)
    c.stroke()
  }
  function star(x: number, y: number, r: number) {
    c.beginPath()
    for (let i = 0; i < 8; i++) {
      let s = i % 2 ? r * 0.24 : r
      c.lineTo(x + s * sin((i * PI) / 4), y + s * cos((i * PI) / 4))
    }
    c.fill()
  }
  star(0, -361, 56)
  star(0, 132, 24)
  for (let i = 0; i < 18; i++) star((random() - 0.5) * 670, 216 + random() * 236, 4 + random() * 12)
  c.lineWidth = 7
  c.beginPath()
  for (let i = -2; i <= 2; i++) {
    const x = i * 111,
      y = [383, 343, 229, 314, 390][i + 2]
    c.moveTo(x - 55, 479)
    c.lineTo(x - 55, y + 62)
    c.lineTo(x, y)
    c.lineTo(x + 55, y + 62)
    c.lineTo(x + 55, 479)
    if (!i) {
      c.moveTo(-19, y + 143)
      c.rect(-19, y + 95, 38, 48)
    } else c.fillRect(x - 10, y + 70, 20, 29)
  }
  c.moveTo(-337, 479)
  c.lineTo(337, 479)
  c.stroke()
  c.resetTransform()
  grain(c, 1024, 1360, 37)
})
export const pageMap = paint(1024, 1360, (c) => {
  const g = c.createLinearGradient(0, 0, 1024, 0)
  g.addColorStop(0, '#956140')
  g.addColorStop(0.061, '#ecd09b')
  g.addColorStop(0.19, '#ffedc6')
  g.addColorStop(1, '#f0d29e')
  c.fillStyle = g
  c.fillRect(0, 0, 1024, 1360)
  c.strokeStyle = '#b18142'
  c.lineWidth = 2
  for (const d of [50, 60]) c.strokeRect(d + 12, d, 1024 - 2 * d - 12, 1360 - 2 * d)
  const story = [
    'When the library grew quiet, the little postman took to the air.',
    'One light at a time, a town appeared beside the sleeping river.',
    'In the eaves, a sparrow waited for a letter from the moon.',
    'The clock looked down to see a red wing sailing over its hands.',
  ]
  c.font = 'italic 23px Georgia'
  c.fillStyle = 'rgba(100,49,15,.214)'
  for (let j = 0; j < 34; j++) c.fillText(story[j % 4], 99, 116 + j * 35, 824)
  for (let j = 0; j < 14500; j++) {
    let x = random() * 1024,
      y = random() * 1360
    c.strokeStyle = random() > 0.45 ? '#89441a29' : '#fff8dd9c'
    c.lineWidth = random() * 1.6
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + random() * 13 - 6, y + random() * 9 - 4)
    c.stroke()
  }
  grain(c, 1024, 1360, 21)
})
const red = matte(0x992a1f),
  paper = matte(0xffffff, pageMap)
const reverse = pageMap.clone()
reverse.repeat.x = -1
reverse.offset.x = 1
const verso = matte(0xffffff, reverse)
const binding = group(world, 0, 0.58, 0)
export const left = group(binding)
export const pane = group(left, -1.67, -0.58, 0)
const windowPane = group(pane, -0.0096, -0.007, 1.167)
const glass = new T.MeshBasicMaterial({ color: 0xffee89 })
for (const x of [-1, 1])
  for (const z of [-1, 1]) {
    box(windowPane, glass, 0.028 * x, 0, 0.038 * z, 0.044, 0.009, 0.064).castShadow = false
  }
glow(windowPane, 0, -0.015, 0, 0.91, 0xff9424, 0.83)
shade(world, 0.15, 0.009, 0, 13, 8)
const geo = new RoundedBoxGeometry(3.41, 0.18, 4.67, 3, 0.058)
for (const side of [-1, 1]) {
  const base = side < 0 ? left : binding
  solid(base, geo, red, side * 1.685, -0.48, 0)
  for (const h of [-0.53, -0.436]) box(base, gold, side * 1.687, h, 0, 3.42, 0.014, 4.678)
  for (let i = 0; i < 10; i++)
    box(
      base,
      matte([0xc69961, 0xe5c68b, 0xf1d098, 0xffe6b6][i % 4]),
      side * (1.609 + random() * 0.013),
      -0.378 + 0.037 * i,
      0,
      3.196,
      0.038,
      4.39 + random() * 0.035,
    )
  const top = solid(
    base,
    new T.PlaneGeometry(3.24, 4.4),
    side < 0 ? verso : paper,
    side * 1.62,
    -0.019,
    0,
  )
  top.rotation.x = -PI / 2
  top.scale.x = side
}
const coverFace = solid(pane, new T.PlaneGeometry(3.29, 4.56), matte(0xffffff, cover))
coverFace.rotation.x = PI / 2
coverFace.scale.set(-1, -1, 1)
solid(binding, new RoundedBoxGeometry(0.255, 0.56, 4.754, 4, 0.105), red, 0, -0.28, 0)
for (const z of [-2.08, -1.9, 1.9, 2.08]) box(binding, gold, 0, -0.28, z, 0.26, 0.564, 0.036)
box(binding, red, 0.116, -0.031, 1.74, 0.193, 0.021, 1.56)
box(binding, red, 0.116, -0.258, 2.524, 0.193, 0.465, 0.021)
const leafGeo = new T.PlaneGeometry(3.24, 4.414, 44, 1)
const leaf = solid(binding, leafGeo, paper)
export function animateBook(open: number, turn: number, end: boolean) {
  left.rotation.z = -PI * (1 - open)
  windowPane.visible = end && open < 0.5
  leaf.visible = turn > 0 && turn < 1
  if (!leaf.visible) return
  const a = leafGeo.attributes.position
  for (let j = 0; j < 2; j++) {
    let x = 0,
      y = 0.003
    for (let i = 0; i <= 44; i++) {
      const theta =
        PI * clamp(turn + 0.145 * sin(PI * turn) * (1 - (2 * i) / 44) + 0.015 * j * sin(turn * PI))
      a.setXYZ(i + j * 45, x, y, (j - 0.5) * 4.414)
      x += (cos(theta) * 3.24) / 44
      y += (sin(theta) * 3.24) / 44
    }
  }
  a.needsUpdate = true
  leafGeo.computeVertexNormals()
  leaf.frustumCulled = false
}
