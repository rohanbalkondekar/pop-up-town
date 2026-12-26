import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,glow,matte,paint,solid,PI,v} from './art'

// Cut the street furniture from a single batch of coloured card.
export function street(parent:T.Group){
 const root=group(parent)
 const parts:T.BufferGeometry[]=[]
 function piece(color:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0){
 const geo=new T.BoxGeometry(w,h,d).rotateY(yaw).translate(x,y,z)
 const c=new T.Color(color),rgb=[]
 for(let i=0;i<24;i++)rgb.push(c.r,c.g,c.b)
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));parts.push(geo)
 }
 const wood=0xab653c,trim=0x613c29
 for(const [x,z,n] of [[-2.57,1.65,5],[1.66,1.63,6],[2.55,.98,4],[-1.65,1.36,4],[-2.75,-.58,5]]){
 for(let j=0;j<n;j++)piece(wood,x+.107*j,.076,z,.073,.15+(j%2)*.014,.023)
 for(const y of [.037,.113])piece(trim,x+.053*(n-1),y,z+.016,n*.107,.022,.021)
 }
 for(const [x,z] of [[-.046,1.58],[-1.87,.42],[1.46,1.38],[2.8,.89],[.48,.08],[-2.97,-.55]]){
 piece(trim,x,.17,z,.033,.34,.033)
 piece(wood,x,.035,z,.085,.07,.085)
 piece(0x2f493d,x,.323,z,.132,.026,.132)
 piece(0x2f493d,x,.468,z,.154,.025,.154)
 piece(0xa87734,x,.493,z,.071,.028,.071)
 for(const a of [-1,1])for(const b of [-1,1])piece(trim,x+a*.049,.397,z+b*.049,.01,.124,.01)
 piece(0xffeb9f,x,.398,z,.085,.111,.085)
 glow(root,x,.401,z+.063,.46,0xffbd52,.74)
 }
 for(const [i,o] of parent.children.filter(o=>o instanceof T.Mesh&&'fold' in o).slice(0,6).entries()){
 const depth=[.399,.625,.3915,.4335,.665,.62][i]
 const s=o.scale.x
 for(const [x,y,z,w,h,d,c] of [[0,.176,.081,.144,.028,.019,0xfcc665],[0,.174,.092,.117,.01,.004,0x281607],[0,.627,.081,.36,.041,.042,wood],[-.148,.31,.061,.026,.62,.043,wood],[.148,.31,.061,.026,.62,.043,wood],[0,.019,.097,.372,.038,.182,trim]]){
 const p=v(x,y,depth+z).multiplyScalar(s).applyQuaternion(o.quaternion).add(o.position)
 piece(c,p.x,p.y,p.z,w*s,h*s,d*s,o.rotation.y)
 }
 }
 const paper=matte(0xffffff);paper.vertexColors=true
 solid(root,mergeGeometries(parts),paper)
 const map=paint(2048,1408,c=>{
 c.scale(320,320);c.translate(3.2,2.2)
 c.lineCap='round';c.lineJoin='round'
 const lanes=[[[-2.94,1.24],[-2.32,1.22],[-1.64,.78],[-.83,.27],[.32,.3],[1.36,.55],[2.64,.86]],
 [[-2.42,.6],[-2.39,1.07],[-1.73,1.73],[-.68,1.86],[.38,1.81],[.41,1.12],[.36,.34]],
 [[.4,1.79],[1.18,1.59],[1.62,.88],[1.35,.29]]]
 for(const route of lanes){
 c.beginPath()
 for(const [x,z] of route)c.lineTo(x,z)
 for(const [w,tint] of [[.31,'#b08a55'],[.293,'#ffe6b4'],[.245,'#ddbb80']] as const){
 c.strokeStyle=tint;c.lineWidth=w;c.stroke()
 }
 c.lineWidth=.014;c.strokeStyle='#fcdfad';c.setLineDash([.005,.08]);c.stroke();c.setLineDash([])
 }
 })
 const paving=new T.MeshBasicMaterial({map,transparent:true,opacity:.79,depthWrite:false})
 const roads=solid(root,new T.PlaneGeometry(6.4,4.4),paving,0,.004,0)
 roads.rotation.x=-Math.PI/2;roads.castShadow=false
 return root
}
