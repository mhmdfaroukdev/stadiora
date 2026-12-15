import {presence} from "./presence.js"
import * as THREE from 'three'
export function enhance(args){const {P,PERIM,T2,scene,renderer,sky,grassTex,concreteMat,highSeatMat,sun,lite,invalidate}=args
 const ring=new THREE.Group()
 const metal=new THREE.MeshStandardMaterial({color:0x7f8990,metalness:.46,roughness:.35})
 const bulb=new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,3.5,4)})
 const mast=new THREE.CylinderGeometry(.33,.75,51,10)
 const panel=new THREE.BoxGeometry(13,6,.6),lamp=new THREE.PlaneGeometry(1.33,1.16)
 const lamps=new THREE.InstancedMesh(lamp,bulb,128),pivot=new THREE.Object3D()
 let n=0
 for(const x of [-97,97])for(const z of [-83,83]){
 const tower=new THREE.Group();tower.position.set(x,0,z);tower.lookAt(0,0,0)
 const pole=new THREE.Mesh(mast,metal);pole.position.y=25.5;tower.add(pole)
 const board=new THREE.Mesh(panel,metal);board.position.y=52;tower.add(board)
 tower.updateMatrixWorld()
 for(let a=0;a<8;a++)for(let b=0;b<4;b++){
 pivot.position.set((a-3.5)*1.57,52+(b-1.5)*1.42,.35);pivot.updateMatrix()
 lamps.setMatrixAt(n++,new THREE.Matrix4().multiplyMatrices(tower.matrixWorld,pivot.matrix))
 }
 ring.add(tower)
 }
 lamps.material=bulb;ring.add(lamps);scene.add(ring)
 highSeatMat.clearcoat=.7;highSeatMat.roughness=.32
 if(!lite){renderer.shadowMap.enabled=true;sun.shadow.radius=2;renderer.shadowMap.needsUpdate=true}
 const horizon=new THREE.Mesh(new THREE.SphereGeometry(2200,48,24),new THREE.ShaderMaterial({
 side:THREE.BackSide,depthWrite:false,
 vertexShader:'varying vec3 d;void main(){d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;
 void main(){vec3 dir=normalize(d);float h=abs(dir.y);
 vec3 c=mix(vec3(.012,.02,.069),vec3(.245,.114,.12),exp(-h*9.));
 c+=vec3(.34,.09,.015)*pow(max(dot(dir,normalize(vec3(1.,.05,.4))),0.),24.);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
 }))
 scene.add(horizon);horizon.name='liveSky'
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#fcffff');grad.addColorStop(.16,'#c1dcff99');grad.addColorStop(.55,'#87aeff23');grad.addColorStop(1,'#719bff00')
 g.fillStyle=grad;g.fillRect(0,0,128,128)
 const glow=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false})
 for(const tower of ring.children.filter(o=>o.isGroup)){const flare=new THREE.Sprite(glow);flare.scale.set(41,32,1);flare.position.set(0,52,1);tower.add(flare)}
 // Perimeter fixtures share geometry and materials across all stands.
 const fittings=new THREE.InstancedMesh(new THREE.BoxGeometry(.15,3,.15),metal,36)
 const bars=new THREE.InstancedMesh(new THREE.BoxGeometry(4.5,.75,.3),metal,36)
 const strips=new THREE.InstancedMesh(new THREE.BoxGeometry(4.25,.44,.32),bulb,36)
 const flares=[]
 for(let i=0;i<36;i++){
   const arc=(i+.5)*PERIM/36
   pivot.position.set(...P(arc,T2.endD,T2.endY+2.5))
   pivot.lookAt(0,pivot.position.y,0);pivot.updateMatrix();fittings.setMatrixAt(i,pivot.matrix)
   pivot.position.y+=1.55;pivot.updateMatrix();bars.setMatrixAt(i,pivot.matrix)
   pivot.translateZ(.12);pivot.updateMatrix();strips.setMatrixAt(i,pivot.matrix)
   const sprite=new THREE.Sprite(glow)
   sprite.position.copy(pivot.position);sprite.scale.set(15,10,1);flares.push(sprite);ring.add(sprite)
 }
 ring.add(fittings,bars,strips)
 function light(){
 const night=!sky.visible;horizon.visible=night;glow.opacity=night?.75:0
 bulb.color.setRGB(...(night?[6,7,9]:[.78,.8,.82]))
 sky.material.uniforms.turbidity.value=7
 sky.material.uniforms.rayleigh.value=2.2
 renderer.toneMappingExposure=night?.88:.68
 invalidate()
 }
 light();document.querySelector('#btnLight').addEventListener('click',light)
return presence(args)
}
