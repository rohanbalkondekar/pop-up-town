import * as T from 'three'
import {box,matte,solid,type Assets,model,add,group,world,clamp,sin,cos,PI,shade,glow,v,smooth} from './art'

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

export const treeRoutes=[
 [[-1.45,1.26],[.93,2.92],[-1.68,4.17]],
 [[-.39,1.02],[2.33,2.39],[.28,3.99]],
 [[2.53,1.25],[.21,2.76],[-2.24,1.22]],
 [[-.43,4.59],[2.52,2.44],[.34,1.23],[-1.81,3.08]],
 [[2.25,1.32],[-.47,2.52],[-2.68,3.37]],
 [[.39,4.45],[2.57,2.23],[-.8,1.26],[-2.53,3.61]]
]

const poem=[
 'At dusk the rooftops fold their wings.',
 'A chimney keeps the sky.',
 'The last train threads a silver needle',
 'through the evening light.',
 'I send my name on paper wings.',
 'You leave the window bright.'
]
export function tree(a:Assets){
 const page=chapter()
 const {root,card,destinations}=page
 const trunk=card(a.trunk,0,-.24,1.28,0)
 shade(root,0,.009,0,3.72,2.6)
 const branches=Array.from({length:10},(_,i)=>{
 const y=[.812,1.113,1.433,1.772,2.125][i>>1]
 const branch=card(a['branch'+i],0,-.24,2.25,.18+i*.049)
 return {branch,y}
 })
 const leaves=[[-2.16,2.65,.3],[1.86,3.58,.6],[-1.16,1.93,.6],[1.77,2.04,.64],[-1.17,3.81,.55],[.27,3.31,1.03]]
 const notes=leaves.map(([x,y,z],i)=>{
 const anchor=group(root,x,y-.562,z)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-.39,0,0,-.16,.14,0,.2,.17,0,.39,0,0,.18,-.147,0,-.17,-.16,0,0,0,.075],3))
 geo.setIndex([0,6,1,1,6,2,2,6,3,3,6,4,4,6,5,5,6,0])
 geo.computeVertexNormals()
 const leaf=solid(anchor,geo,matte(0xffecba))
 const ink=matte(0x8a4622)
 for(let n=0;n<3;n++)box(anchor,ink,0,.053-n*.048,.079,n===2?.18:.37,.01,.003)
 const shine=glow(anchor,0,0,.15,1.37,0xff941a)
 destinations.push({pos:v(x,y,z+.44),text:poem[i],light(t){
 leaf.material.emissive.setRGB(t*1.18,t*.44,t*.04);shine.material.opacity=t*.81
 }})
 return anchor
 })
 const animate=page.animate
 page.animate=(pop,time,reduced)=>{
 animate(pop,time,reduced)
 for(const [i,{branch,y}] of branches.entries()){
 const a=trunk.fold.value,b=branch.fold.value
 branch.position.y=y*(cos(a)-cos(b))
 branch.position.z=-.24+(y>1.28?2.56-y:y)*sin(a)-y*sin(b)
 branch.rotation.y=(reduced?0:.031*sin(time*1.1+i))*smooth(pop)
 }
 for(const [i,note] of notes.entries()){
 const t=smooth((pop-.62-i*.028)/.22)
 note.visible=t>.02
 note.rotation.z=.23*sin(i*4+(reduced?0:time*.95))
 note.rotation.y=PI*.5*(1-t)
 note.position.y=leaves[i][1]-.562-.16*(1-t)
 }
 }
 page.obstacles.push({x:.09,y:1.45,r:.16},{x:-.83,y:2.01,r:.18},{x:1.3,y:2.86,r:.19},{x:.15,y:2.91,r:.17})
 return page
}

export const clockRoutes=[
 [[-.31,2.61],[-1.94,1.44],[.25,3.74]],
 [[.63,2.05],[-1.73,3.29],[-2.48,1.18]],
 [[-.63,3.23],[1.95,1.18],[-.5,2.22]],
 [[2.42,1.57],[-.56,3.71],[-2.31,1.94]],
 [[1.3,2.29],[-.42,1.33],[-2.62,3.48]],
 [[1.82,1.38],[-.82,2.72],[1.51,3.78]],
 [[-.94,2.26],[1.92,3.37],[2.34,1.14],[-1.66,2.66]]
]
export function clocks(a:Assets){
 const page=chapter()
 const {root,destinations,obstacles}=page
 const specs=[
 [0,.03,1.822,1.19],[1.58,-.11,1.12,.593],[-1.79,-.17,1.53,.634],
 [-1.42,-.88,2.902,.51],[1.57,-.81,2.51,.55],[-2.55,-1.1,.757,.52],
 [2.53,-1.1,1.627,.491],[.78,1.11,.768,.395],[2.26,1.11,.626,.31],
 [-.61,.78,.446,.286],[-2.58,.82,1.21,.38]]
 const units=specs.map(([x,z,h,r],i)=>{
 const axis=group(root,x,0,z)
 axis.rotation.y=-x*.14
 const pivot=group(axis)
 const dial=model(pivot,a['clock'+i])
 const hands=group(pivot,0,h)
 hands.rotation.x=-.13
 const short=model(hands,a['Hour'+i],0,0,r*.225)
 const long=model(hands,a['Second'+i],0,0,r*.28)
 const light=glow(hands,0,0,.42*r,r*3.95,0xffb132,0)
 shade(root,x,.007,z,r*2.4,r*1.69)
 return {x,z,r,h,dial,pivot,short,long,light}
 })
 const gears=[[.156,.51,.91,.359],[.596,.46,1.18,.287],[-.922,.11,.8,.424],[1.73,.35,.97,.314]].map(([x,z,y,r],i)=>{
 const base=group(root,x,0,z)
 const wheel=model(base,a['gear'+i],0,y,0)
 return {base,wheel,r}
 })
 for(const i of [4,2,6,5,3,1,0]){
 const {x,h,z,dial,light,r}=units[i]
 destinations.push({pos:v(x+.26*r,.562+h+.18*r,Math.max(.57,z+.7*r)),light(t){
 light.material.opacity=t*.56;dial.light.value=t*1.7
 }})
 }
 const animate=page.animate
 page.animate=(pop,time,reduced)=>{
 animate(pop,time,reduced)
 obstacles.length=0
 for(const [i,{x,h,r,pivot,short,long}] of units.entries()){
 const u=clamp((pop-.045*i)/(1-.045*i))
 pivot.rotation.x=(1-smooth(u*1.22))*PI*.5-(reduced?0:.077*sin(PI*clamp((u-.67)/.33)))
 short.rotation.z=-1.91*i-1.36-time*.13
 long.rotation.z=-1.91*i+.43-time*(reduced?.78:1.51+i*.079)
 if(i<7){
 for(let j=1;j<=6;j++){
 const length=j*r*.133
 obstacles.push({x:x-length*sin(long.rotation.z),y:.562+h+length*cos(long.rotation.z),r:i===0?.145:.093})
 }
 }
 }
 for(const [i,{wheel,base,r}] of gears.entries()){
 base.rotation.x=(1-smooth((pop-.29-i*.088)/.4))*PI*.5
 wheel.rotation.z=time*(i%2?1:-1)*(reduced?.1:.53)/r
 }
 }
 return page
}
