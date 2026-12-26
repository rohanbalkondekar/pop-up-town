import {PI,sin,cos,mix,smooth,clamp,load,world,model,v} from './art'
import {draw,room,camera} from './stage'
import {animateBook} from './book'
import {town} from './worlds'

const assets=await load('town')
const decorate=room(assets)
const page=town(assets)
const plane=model(world,assets.plane)
const start=performance.now()
const params=new URLSearchParams(location.search)
let prev=start
function frame(now:number){
 const dt=(now-prev)/1000;prev=now
 const t=Number(params.get('time'))||(now-start)/1000
 const open=smooth((t-.56)/1.23),pop=clamp((t-1.61)/1.47)
 const portrait=clamp((1.25-camera.aspect)/.78)
 const focus=mix(1.26,0,open)
 const z=mix(5.7,10,open)+portrait*mix(2,5.8,open)
 const y=mix(8.1,5.89,open)
 camera.position.set(mix(2.85,1.17,open),y,z)
 const center=v(focus,mix(.66,1.87,open),0)
 camera.lookAt(center)
 animateBook(open,0,false)
 page.animate(pop,t,false)
 page.destinations.forEach((d,i)=>d.light(i<t-5?1:0))
 plane.visible=t>2.81;plane.scale.setScalar(.56)
 plane.position.set(.76,1.51+.12*sin(t*2),2.29);plane.rotation.set(-.32,-1.21,.29,'YXZ')
 decorate(t,plane.position,0,portrait,open)
 draw(camera.position.distanceTo(center),dt)
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
