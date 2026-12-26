import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { clamp, mix, smooth, v, PI } from './art'
import { camera } from './stage'
import type { Chapter } from './worlds'

// Centre of the flight corridor, optional gate offsets, optional recipient index.
type Node=[number,number,number,number?,number?,number?]
const town:Node[]=[
 [.62,1.41,2.29],[.42,1.23,1.17,-.145,-.11],[.68,1.19,.64],[1.27,1.25,.56,-.1,.13,1],
 [1.67,1.51,.78],[1.85,1.79,1.51,.13,.19],[2.51,1.73,1.89],[3.02,1.68,1.38,-.13,.11,3],
 [3.25,1.89,.56],[3.48,2.1,-.27],[3.27,2.53,-1.16,-.22,-.1],[2.44,3.2,-1.46],
 [1.54,3.55,-1.09,.18,.19],[1.01,2.88,-.19],[.82,2.43,.91,-.12,-.08],
 [.39,1.65,1.81],[-.58,1.2,1.95,.12,-.14,2],
 [-1.74,1.04,1.84,-.19,.18],[-2.62,1.05,2.07],[-3.21,1.37,2.01],[ -3.34,1.74,1.26,.15,.13],
 [-2.92,1.77,1.12],[-2.37,1.48,1.23,.03,-.14,0],[-1.78,1.42,.88],
 [-1.42,1.19,.38],[-.82,1.15,.252,.005,.19],[-.05,1.3,.24],[.48,1.72,.34,-.13,.21],
 [.49,2.36,.51],[.06,2.89,.69],[-.95,3.32,.52,.19,.15],
 [-2.03,3.62,.05],[-2.66,3.48,-1.15,.22,-.18],[-2.03,3.68,-2.02],[-.82,3.71,-2.49,.21,.22],
 [.57,3.97,-2.24],[1.02,3.92,-1.17,-.16,.19],[.89,3.4,-.16],[.19,2.87,.58,.13,.07],
 [-.55,2.41,.48],[-1.29,2.1,.36,.04,-.2,4],[-1.93,2.35,.53],
 [-1.91,2.78,1.34,-.12,.2],[-1.04,2.97,1.97],[.22,2.57,1.94,.21,-.18],
 [.67,2.29,1.16],[.42,2.41,.48],[0,2.56,.21,-.12,.1,5]
]
export const courses=[town]
const up=v(0,1,0)
const trees=new WeakMap<T.BufferGeometry,MeshBVH>()
function surfaces(page:Chapter){
 const bodies:{mesh:T.Mesh,bvh:MeshBVH,inverse:T.Matrix4,box:T.Box3,scale:number}[]=[]
 page.root.traverse(o=>{
 if(!(o instanceof T.Mesh)||o.material.transparent||!o.castShadow)return
 const geo=o.geometry
 let bvh=trees.get(geo)
 if(!bvh){bvh=new MeshBVH(geo,{indirect:true}); trees.set(geo,bvh)}
 bodies.push({mesh:o,bvh,inverse:new T.Matrix4(),box:new T.Box3(),scale:1})
 })
 const local=v(),hit={point:v(),distance:0,faceIndex:0}
 function refresh(){
 page.root.updateWorldMatrix(true,true)
 for(const b of bodies){
 b.inverse.copy(b.mesh.matrixWorld).invert()
 b.box.copy(b.mesh.geometry.boundingBox!).applyMatrix4(b.mesh.matrixWorld)
 b.scale=b.mesh.matrixWorld.getMaxScaleOnAxis()
 }
 }
 function near(p:T.Vector3,r:number){
 if(p.y<.58+r)return true
 for(const b of bodies){
 if(b.box.distanceToPoint(p)>r)continue
 local.copy(p).applyMatrix4(b.inverse)
 if(b.bvh.closestPointToPoint(local,hit,r/b.scale,r/b.scale))return true
 }
 return false
 }
 return {near,refresh}
}
export function glide(page:Chapter,nodes:Node[]){
 const walls=surfaces(page)
 const path=new T.CatmullRomCurve3(nodes.map(([x,y,z])=>v(x,y,z)))
 path.arcLengthDivisions=(nodes.length-1)*48
 const lengths=path.getLengths(),length=path.getLength()
 const at=(d:number)=>path.getPointAt(clamp(d/length))
 function frame(d:number){
 const center=at(d)
 const dir=at(d+.42).sub(at(d-.42)).normalize()
 const right=dir.clone().cross(up).normalize()
 const vertical=right.clone().cross(dir)
 return {center,dir,right,vertical}
 }
 const gates=nodes.flatMap((node,i)=>{
 if(node[3]===undefined)return []
 const d=lengths[i*48]
 const f=frame(d)
 const offset=new T.Vector2(node[3],node[4])
 const goal=f.center.clone().addScaledVector(f.right,offset.x).addScaledVector(f.vertical,offset.y)
 return [{d,goal,offset,address:node[5]}]
 })
 const offset=new T.Vector2(),vel=new T.Vector2(),want=new T.Vector2()
 const pos=at(0),rot=new T.Quaternion(),view=v(),look=v(),eye=v(),sight=v()
 const marker=document.getElementById('edge')!
 const hint=v(),probe=v()
 let distance=0,index=0,started=false,bumps=0,impact=0,bank=0,hold=0
 let gate=gates[0]
 function reset(){
 offset.set(0,0);vel.set(0,0);index=distance=bumps=impact=bank=hold=0
 gate=gates[0];pos.copy(at(0));started=false
 }
 function advance(dt:number,active:boolean,keys:T.Vector2,pointer:T.Vector2|undefined,hit:(address:number|undefined,done:boolean)=>void){
 walls.refresh()
 if(!active||index===gates.length)return
 if(pointer||keys.lengthSq())started=true
 const remaining=gate.d-distance
 impact=Math.max(0,impact-dt)
 hold=Math.max(0,hold-dt)
 if(started&&hold<=0){
 const error=gate.offset.clone().sub(offset)
 if(pointer){
 const aim=pointer.clone().sub(hint)
 want.copy(gate.offset).addScaledVector(aim,.73)
 want.x=clamp(want.x,-.45,.45);want.y=clamp(want.y,-.44,.44)
 want.sub(offset).multiplyScalar(5)
 }else want.copy(keys).multiplyScalar(.76)
 if(remaining<.68&&error.length()<.22)want.addScaledVector(error,2.35)
 want.clampLength(0,.86)
 vel.lerp(want,1-Math.exp(-dt*(impact>.16?3:12)))
 offset.addScaledVector(vel,dt).clampLength(0,.46)
 const aligned=error.length()<.127
 const pace=.79*mix(.38,1,smooth(remaining/.42))
 distance=Math.min(gate.d,distance+dt*(aligned?.79:pace))
 const f=frame(distance)
 const trial=(s:number)=>probe.copy(f.center).addScaledVector(f.right,offset.x*s).addScaledVector(f.vertical,offset.y*s)
 let k=1
 while(k>0&&walls.near(trial(k),.079))k-=.125
 if(k<1){
 if(impact<=0){bumps++;impact=.25;vel.copy(offset).setLength(-.54)}
 offset.multiplyScalar(k)
 }
 pos.copy(trial(1))
 const turn=at(distance+.46).sub(f.center).normalize().dot(f.right)
 bank=mix(bank,clamp(-1.35*turn-.54*vel.x,-.7,.7),1-Math.exp(-dt*6))
 if(distance>=gate.d-.032&&pos.distanceTo(gate.goal)<.143){
 const old=gate
 index++
 if(index<gates.length)gate=gates[index]
 if(old.address!==undefined)hold=.44
 vel.multiplyScalar(.45)
 hit(old.address,index===gates.length)
 }
 }
 }
 function cameraPose(blend:number,dt:number){
 const f=frame(distance)
 const portrait=clamp((1-camera.aspect)/.54)
 const back=.64+portrait*.12
 
 const clear=(end:T.Vector3)=>{
 const n=Math.ceil(end.distanceTo(pos)/.049)
 for(let i=1;i<=n;i++)if(walls.near(probe.lerpVectors(pos,end,i/n),.043))return false
 return true
 }
 function boom(d:number,height:number,follow:number){
 const anchor=at(distance-d).addScaledVector(f.dir,Math.min(0,distance-d))
 return view.copy(anchor).addScaledVector(f.right,offset.x*follow).addScaledVector(f.vertical,height+offset.y*follow)
 }
 // Lower the chase boom under overhangs before shortening it.
 for(const [h,w] of [[.205,.59],[.147,.34],[.085,.18],[0,0],[-.09,0]]){
 if(clear(boom(back,h,w)))break
 }
 if(!clear(view)){
 for(let d=back-.05;d>.15;d-=.05)if(clear(boom(d,.052,.1)))break
 }
 if(!distance||!eye.lengthSq())eye.copy(view)
 else {
 eye.lerp(view,1-Math.exp(-dt*12))
 if(!clear(eye))eye.copy(view)
 }
 look.copy(pos).addScaledVector(f.dir,.26).addScaledVector(f.vertical,.096)
 if(!distance||!sight.lengthSq())sight.copy(look)
 else sight.lerp(look,1-Math.exp(-dt*14))
 camera.position.lerp(eye,blend)
  camera.fov=mix(36,62+portrait*22,blend)
 camera.near=mix(.36,.022,blend)
 camera.updateProjectionMatrix()
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye,sight,up))
 camera.quaternion.slerp(q,blend)
 camera.updateMatrixWorld()
 const forward=f.dir.clone().addScaledVector(f.right,vel.x*.47).addScaledVector(f.vertical,vel.y*.52).normalize()
 const facing=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(forward,v(),up))
 facing.multiply(new T.Quaternion().setFromAxisAngle(v(0,0,1),-bank))
 rot.slerp(facing,distance?1-Math.exp(-dt*15):1)
 const point=gate.goal.clone().project(camera)
 const behind=point.z>1
 if(behind)point.negate()
 const hiddenByWall=!clear(gate.goal)
 const margin=Math.max(1,Math.abs(point.x)/.87,Math.abs(point.y)/.74)
 hint.copy(point).divideScalar(margin)
 marker.hidden=blend<.96||index===gates.length||(!behind&&!hiddenByWall&&margin===1)
 if(!marker.hidden)marker.style.transform='translate('+((hint.x+1)*innerWidth/2)+'px,'+((1-hint.y)*innerHeight/2)+'px) rotate('+Math.atan2(-point.y*innerHeight,point.x*innerWidth)+'rad)'
 return camera.position.distanceTo(pos)
 }
 return {advance,cameraPose,reset,pos,rot,hint,gates,offset,at,get gate(){return gate},get index(){return index},get distance(){return distance},get started(){return started},get bumps(){return bumps},get impact(){return impact},get length(){return length},walls}
}
