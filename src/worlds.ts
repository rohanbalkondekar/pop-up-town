import * as T from 'three'
import {type Assets,model,add,group,world,clamp,sin,cos,PI,shade,glow,v,smooth} from './art'

export function chapter(){
 const root=group(world,0,.562,0)
 const cards:{o:ReturnType<typeof model>,delay:number}[]=[]
 const destinations:{pos:T.Vector3,light:(t:number)=>void,text?:string}[]=[]
 const obstacles:{x:number,y:number,r:number}[]=[]
 function card(g:T.BufferGeometry,x:number,z:number,h:number,delay:number,yaw=0){
 const o=model(root,g,x,0,z,h)
 o.rotation.y=yaw
 cards.push({o,delay});return o
 }
 function animate(pop:number,time:number,reduced:boolean){
 root.visible=pop>0
 for(const {o,delay} of cards){
 const t=clamp((pop-delay)/(1-delay))
 o.visible=pop>0
 const angle=PI/2*(1-smooth(t*1.31))-(reduced?0:.086*sin(PI*clamp((t-.62)/.38)))
 o.fold.value=angle
 }
 }
 return {root,cards,destinations,obstacles,card,animate}
}
export type Chapter=ReturnType<typeof chapter>
export function town(a:Assets){
 const page=chapter()
 const {card,destinations,root}=page
 for(const [id,x,z,yaw,h,d,wy] of [
 [6,-2.44,.15,.27,1,.46,.43],[3,1.32,-.49,-.16,1.27,.67,.84],
 [5,-.62,.97,-.05,1.03,.46,.47],[4,2.5,.25,-.33,.97,.44,.46],
 [2,-1.35,-.69,.16,1.54,.72,1.17],[1,0,-1.06,0,2.91,.76,1.83]
 ]){
 const o=card(a['house'+id],x,z,h,[0,0,.14,.21,.41,.34,.28][id],yaw)
 if(id===1)o.scale.setScalar(.89)
 const pos=v(x+sin(yaw)*d,.56+wy,z+d+.46)
 const light=glow(root,x+sin(yaw)*d,wy,z+d+.147,1.65,0xff9f29)
 const spill=add(root,new T.Mesh(new T.PlaneGeometry(2.2,1.53),new T.MeshBasicMaterial({map:light.material.map,color:0xff991e,transparent:true,depthWrite:false,blending:T.AdditiveBlending})),x,.015,z+d+.18)
 spill.rotation.x=-PI/2
 shade(root,x,.007,z,id===1?2.73:2.02,2.49)
 destinations.push({pos,light(t){o.light.value=t;light.material.opacity=t*.62;spill.material.opacity=t*.86}})
 }
 for(const [i,[x,z,h]] of [[-2.72,-1.04,1.54],[-2.24,-1.52,2.24],[-1.3,-1.53,2.795],[1.22,-1.49,2.746],[2.21,-1.44,1.977],[2.78,-1,1.474],[2.74,1.38,.797],[1.96,1.11,.99],[.9,1.39,.7],[-2.83,.89,.92],[-2.05,1.23,.67]].entries()){
 card(a[i?'Evergreen.'+String(i).padStart(3,'0'):'Evergreen'],x,z,h*.53,.12+i*.047)
 shade(root,x,.006,z,h*.72,h*.75)
 }
 page.obstacles.push({x:0,y:3.89,r:.285},{x:-1.41,y:2.56,r:.216},{x:1.36,y:2.18,r:.216})
 return page
}
