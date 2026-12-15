import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import grounds from '../../../tools/assets/grounds.json'
import outline from '../../../tools/assets/outline.json'

// Footprint points are local metres (ODbL, OpenStreetMap way 24959847).
// Offset circulation band keeps the original selectable bowl unobstructed.
export function architecture({scene,P,PERIM,T2,renderer,sky,invalidate,concreteMat,wallRing}){
 const exterior=new THREE.Group(),roof=new THREE.Group()
 scene.add(exterior,roof)
 const edge=outline.map(([x,z])=>new THREE.Vector3(x*1.13,-.17,z*1.13))
 const walk=new THREE.BufferGeometry(),positions=[]
 edge.forEach((p,i)=>{
  const q=edge[(i+1)%edge.length]
  for(const v of [p,q,q.clone().multiplyScalar(1.08),p,q.clone().multiplyScalar(1.08),p.clone().multiplyScalar(1.08)])positions.push(...v.toArray())
 })
 walk.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));walk.computeVertexNormals()
 const apron=new THREE.Mesh(walk,new THREE.MeshStandardMaterial({color:0xb6aca0,side:THREE.DoubleSide}))
 const plaza=new THREE.Mesh(new THREE.CircleGeometry(1300,96),new THREE.MeshStandardMaterial({color:0x847868}))
 plaza.rotation.x=-Math.PI/2;plaza.position.y=-.25;plaza.receiveShadow=apron.receiveShadow=true
 exterior.add(apron,plaza)
 const outer=new THREE.Mesh(wallRing(46.3,-.2,T2.endY+1,{flip:true}),concreteMat)
 outer.receiveShadow=true;exterior.add(outer)
 const unit=new THREE.BoxGeometry(),post=new THREE.Object3D()
 const windows=new THREE.InstancedMesh(unit,new THREE.MeshStandardMaterial({color:0x23323d,roughness:.3,metalness:.32}),320)
 const columns=new THREE.InstancedMesh(unit,new THREE.MeshStandardMaterial({color:0xd8c5aa}),160)
 for(let i=0;i<160;i++){
  const s=i/160*PERIM
  post.position.set(...P(s,47,17.4));post.lookAt(0,17.4,0);post.scale.set(.58,35.25,1.6);post.updateMatrix();columns.setMatrixAt(i,post.matrix)
  for(let j=0;j<2;j++){
   post.position.set(...P(s+PERIM/320,46.65,j?21:4.4))
   post.scale.set(3.04,j?6:8.6,.32);post.updateMatrix();windows.setMatrixAt(2*i+j,post.matrix)
  }
 }
 exterior.add(windows,columns)
 // OSM horizontal geometry only. Heights and plants are illustrative.
 const paths=[],greens=[],blocks=[],trees=[]
 for(const {kind,p} of grounds){
  if(kind==='building'||kind==='grass'){
   if(p.length<4||p[0][0]!==p.at(-1)[0]||p[0][1]!==p.at(-1)[1])continue
   const poly=p.slice(0,-1)
   if(kind==='building'&&poly.some(([x,z])=>Math.hypot(Math.max(0,Math.abs(x)-43),Math.max(0,Math.abs(z)-12))<98))continue
   const y=kind==='building'?6:-.085
   for(const face of THREE.ShapeUtils.triangulateShape(poly.map(([x,z])=>new THREE.Vector2(x,z)),[])){
    for(const i of face)(kind==='building'?blocks:greens).push(poly[i][0],y,poly[i][1])
   }
   for(let i=1;i<p.length;i++){
    const [x,z]=p[i-1],[a,b]=p[i]
    if(kind==='building')blocks.push(x,y,z,a,y,b,a,-.25,b,x,y,z,a,-.25,b,x,-.25,z)
    else if(Math.hypot(x,z)>160&&Math.hypot(x-a,z-b)>6)trees.push([x,z])
   }
  }else{
   for(let i=1;i<p.length;i++){
    const [x,z]=p[i-1],[a,b]=p[i],l=Math.hypot(a-x,b-z)
    if(!l)continue
    const w=(kind==='service'?3:1.25)/l,u=(b-z)*w,v=(x-a)*w,y=kind==='service'?-.115:-.14
    paths.push(x-u,y,z-v,x+u,y,z+v,a+u,y,b+v,x-u,y,z-v,a+u,y,b+v,a-u,y,b-v)
   }
  }
 }
 for(const [points,col] of [[greens,0x486434],[paths,0x98958b],[blocks,0xc9b28e]]){
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geo.computeVertexNormals()
  const part=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide}));part.receiveShadow=true;exterior.add(part)
 }
 const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({color:0x416133}),trees.length)
 trees.forEach(([x,z],i)=>{const r=2+Math.abs(Math.sin(i))*1.4;post.position.set(x,r-.1,z);post.scale.set(r,r*1.3,r);post.rotation.set(0,i,0);post.updateMatrix();crowns.setMatrixAt(i,post.matrix)})
 exterior.add(crowns)
 const shadowCanvas=document.createElement('canvas')
 shadowCanvas.width=shadowCanvas.height=128
 const ctx=shadowCanvas.getContext('2d'),soft=ctx.createRadialGradient(64,64,5,64,64,64)
 soft.addColorStop(0,'rgba(19,13,10,.72)');soft.addColorStop(.58,'rgba(19,13,10,.36)');soft.addColorStop(1,'rgba(19,13,10,0)')
 ctx.fillStyle=soft;ctx.fillRect(0,0,128,128)
 const softMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false})
 const shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),softMat,trees.length+1)
 post.rotation.set(-Math.PI/2,0,0)
 trees.forEach(([x,z],i)=>{post.position.set(x-1.5,-.04,z+1);post.scale.set(11,9,1);post.updateMatrix();shadows.setMatrixAt(i,post.matrix)})
 post.position.set(-3,-.045,2);post.scale.set(350,276,1);post.updateMatrix();shadows.setMatrixAt(trees.length,post.matrix)
 exterior.add(shadows)

 let lamps
 function light(){
  windows.material.emissive.setHex(sky.visible?0x030508:0xa2551b)
  if(lamps){lamps.emissive.setRGB(...(sky.visible?[.4,.42,.45]:[5.4,5.2,4.6]))}
  invalidate()
 }
 document.getElementById('btnLight').addEventListener('click',light)
 new GLTFLoader().load('pavilion.glb',asset=>{
  asset.scene.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=false;o.receiveShadow=true
   if(o.name==='Lamp')lamps=o.material
   if(o.name==='Window'){o.material.roughness=.2;o.material.emissive.setHex(0x382217)}
  })
  roof.add(asset.scene);light()
 },undefined,()=>console.warn('Pavilion unavailable'))
 light()
 return mode=>{exterior.visible=mode==='drone';roof.visible=['seat','pitch','drone'].includes(mode)}
}
