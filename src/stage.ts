import * as T from 'three'
import {
  world,
  model,
  v,
  add,
  PI,
  sin,
  cos,
  min,
  max,
  random,
  matte,
  paint,
  box,
  glow,
  disc,
  shade,
  group,
  clamp,
  type Assets,
} from './art'

export const camera = new T.PerspectiveCamera(36, 1, 0.36, 35)
export const renderer = new T.WebGLRenderer({ powerPreference: 'high-performance', antialias: false })
document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
world.background = new T.Color(0x190f0c)
world.fog = new T.FogExp2(0x200f0a, 0.026)
const key = add(world, new T.DirectionalLight(0xffe0ae, 2.3), -4, 7, 3)
key.castShadow = true
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 16 })
key.shadow.mapSize.set(1536, 1536)
key.shadow.bias = -0.00035
key.shadow.normalBias = 0.009
key.shadow.radius = 3
add(world, new T.HemisphereLight(0xfff0dc, 0xffb179, 1.03))
add(world, new T.PointLight(0xffa13e, 13, 6), -4.1, 2.53, -1.4)
add(world, new T.PointLight(0xffcb8a, 21, 8), 2, 4, -2)
const target = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1), samples: 4 })
const post = new T.Scene(),
  ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const effects = new T.ShaderMaterial({
  uniforms: {
    sceneMap: { value: target.texture },
    depth: { value: target.depthTexture },
    size: { value: new T.Vector2() },
    focus: { value: 10 },
    quality: { value: 1 },
  },
  vertexShader: `varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `
 uniform sampler2D sceneMap,depth;
 uniform vec2 size;
 uniform float focus,quality;
 varying vec2 st;
 float distanceAt(vec2 p){return .36*35./(35.-texture2D(depth,p).x*34.64);}
 void main(){
 vec3 base=texture2D(sceneMap,st).rgb;
 float z=distanceAt(st);
 float farBlur=smoothstep(2.1,5.6,z-focus);
 float blur=farBlur*size.y*.007+.45;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 vec2 d=vec2(cos(grain*6.283),sin(grain*6.283));
 vec3 c=base,bloom=vec3(0.);
 float ao=0.;
 float n=quality>.5?12.:6.;
 for(float i=1.;i<=12.;i++){
 if(i>n)break;
 d=mat2(-.737,.676,-.676,-.737)*d;
 vec2 off=d*sqrt(i/n)/size;
 vec3 tap=texture2D(sceneMap,st+off*blur).rgb;
 c+=tap;
 vec3 nearLight=texture2D(sceneMap,st+off*size.y*.022).rgb;
 bloom+=nearLight*smoothstep(.69,1.,nearLight.r);
 float diff=z-distanceAt(st+off*size.y*.012);
 ao+=smoothstep(.014,.12,diff)*(1.-smoothstep(.16,.57,diff));
 }
 c=mix(base,c/(1.+n),.21+.79*farBlur);
 c*=1.-.69*ao/n;
 c+=bloom/n*vec3(.32,.21,.11);
 vec2 p=st-.5;c*=1.04-.85*dot(p,p);
 c=pow(max(c,vec3(0.)),vec3(1.06,1.08,1.09));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=.025*(grain-.5);
 }`,
})
post.add(new T.Mesh(new T.PlaneGeometry(2, 2), effects))
let quality = 1
export function resize() {
  camera.aspect = innerWidth / innerHeight
  const ratio =
    min(devicePixelRatio, innerWidth < 700 ? 2 : 1.4, Math.sqrt(2600000 / innerWidth / innerHeight)) *
    quality
  renderer.setPixelRatio(ratio)
  renderer.setSize(innerWidth, innerHeight)
  const size = renderer.getDrawingBufferSize(effects.uniforms.size.value)
  target.setSize(size.x, size.y)
  camera.updateProjectionMatrix()
}
resize()
window.addEventListener('resize', resize)
let slow = 0
export function draw(focus: number, dt: number) {
  if (dt < 0.14 && dt > 0.021) slow++
  else slow = max(0, slow - 0.5)
  if (slow > 40 && quality > 0.62) {
    slow = 0
    quality *= 0.78
    effects.uniforms.quality.value = 0
    target.samples = 0
    resize()
  }
  effects.uniforms.focus.value = focus
  renderer.setRenderTarget(target)
  renderer.render(world, camera)
  renderer.setRenderTarget(null)
  renderer.render(post, ortho)
}
export function room(a: Assets) {
  const timber = paint(1024, 512, (c) => {
    c.fillStyle = '#543228'
    c.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 2800; i++) {
      let x = random() * 1100 - 100,
        y = random() * 512
      c.strokeStyle = random() > 0.55 ? '#210c092b' : '#eea26718'
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 70, y + random() * 5, x + random() * 590, y)
      c.stroke()
    }
  })
  timber.wrapS = timber.wrapT = T.RepeatWrapping
  timber.repeat.set(3, 5)
  box(world, matte(0xffffff, timber), 0, -0.18, 0, 42, 0.36, 31)
  const shelves = model(world, a.room)
  shelves.castShadow = false
  shelves.material.color.setHex(0x84665f)
  const lamp = model(world, a.lamp, -4.25, 0, -1.94)
  glow(lamp, 0, 2.805, 0.84, 3.6, 0xffac46, 0.67)
  glow(lamp, 0, 2.92, 0.92, 1.6, 0xffdd80, 0.9)
  shade(world, -4.25, 0.01, -1.94, 3.8, 3.4)
  const stack = model(world, a.stack, 5, 0, -1.9)
  stack.rotation.y = -0.28
  model(world, a.pen, -3.47, 0.11, 3.2).rotation.y = -0.64
  model(world, a.letter, 3.32, 0.03, 3.21).rotation.y = 0.36
  const bot = group(world, -3.99, 0, 1.44)
  model(bot, a.bot)
  const eyes = model(bot, a.eyes)
  const footShade = shade(world, -3.95, 0.014, 1.44, 2.25, 1.84)
  for (let j = 0; j < 3; j++) {
    const pts = []
    for (let i = 0; i < 24; i++) {
      const x = (i - 12) * 0.78 + j * 0.24,
        y = 2.28 + j * 1.37 + cos(0.76 * x + j * 3.74) * 0.67 + 0.098 * x
      const z = -4.43 + sin(i) * 0.125
      pts.push(v(x, y + 0.15, z))
      const r = 0.13 + random() * 0.22
      glow(world, x, y, z, r, 0xffce73, 1.62, disc)
      glow(world, x, y, z, r * 4.1, 0xff8826, 0.6)
    }
    const line = add(
      world,
      new T.Line(
        new T.BufferGeometry().setFromPoints(pts),
        new T.LineBasicMaterial({ color: 0x211810 }),
      ),
    )
    line.frustumCulled = false
  }
  const dust = Array.from({ length: 174 }, () => v(random() * 15 - 7.5, random() * 7, random() * 7 - 5))
  const motes = add(
    world,
    new T.Points(
      new T.BufferGeometry().setFromPoints(dust),
      new T.PointsMaterial({
        color: 0xffce78,
        size: 0.023,
        map: disc,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  )
  return (
    time: number,
    plane: T.Vector3,
    cheer: number,
    portrait: number,
    open: number,
    night: number,
  ) => {
    key.intensity = 2.3 - night * 1.67
    motes.position.y = 0.23 * sin(time * 0.21)
    motes.position.x = 0.19 * cos(time * 0.43)
    bot.position.x = -3.99 + portrait * 2.49 + clamp(1 - open * 1.42) * (2.71 - portrait * 1.02)
    bot.position.z = 1.44 + portrait * 1.88
    bot.scale.setScalar(0.93 - portrait * 0.09)
    bot.rotation.y = -0.17
    bot.rotation.z = 0.09 * cheer
    bot.position.y = cheer * 0.097 + 0.29 * sin(PI * clamp(open * 1.42))
    footShade.position.set(bot.position.x, 0.014, bot.position.z)
    eyes.position.set(0.158 + 0.01 * clamp(plane.x, -3, 3), 1.144 + plane.y * 0.014, 0.417)
    eyes.rotation.set(0.114, 0.41, -0.148)
    eyes.scale.y = 0.08 + 0.92 * clamp(((time % 4.35) - 0.07) ** 2 * 240) * (1 - cheer * 0.6)
  }
}
