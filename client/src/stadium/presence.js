import * as T from 'three'
export function presence({scene,sky,grassTex,concreteMat,highSeatGeo,highSeatMat,invalidate}){
 const loader=new T.TextureLoader()
 function photo(name){
  const t=loader.load('./lighting/'+name+'.webp',invalidate)
  t.colorSpace=T.SRGBColorSpace
  return t
 }
 const day=photo('day'),night=photo('night')
 const dome=new T.Mesh(new T.SphereGeometry(1600,48,32),new T.ShaderMaterial({
 uniforms:{photo:{value:night},dark:{value:1}},side:T.BackSide,transparent:true,depthWrite:false,
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform sampler2D photo;uniform float dark;
 void main(){
 vec3 d=normalize(v);
 vec2 uv=vec2(atan(d.z,d.x)/6.283185+.5,.17+.83*asin(clamp(d.y,0.,1.))*.63662);
 vec3 c=texture2D(photo,uv).rgb;
 c=mix(c, c*vec3(.085,.16,.32)+vec3(.026,.013,.005)*exp(-d.y*6.),dark);
 gl_FragColor=vec4(c,smoothstep(.01,.14,d.y)*.91);
 #include <colorspace_fragment>
 }`
 }))
 dome.renderOrder=-8
 const bounce=new T.HemisphereLight(0xffedd9,0xadbede,1)
 scene.add(dome,bounce)
 function surface(tex,name,alpha,tiles){
 const im=new Image()
 im.onload=()=>{
 const c=tex.image,g=c.getContext('2d')
 g.save();g.resetTransform();g.globalCompositeOperation='soft-light';g.globalAlpha=alpha
 const size=Math.ceil(c.width/tiles)
 for(let x=0;x<c.width;x+=size)for(let y=0;y<c.height;y+=size)g.drawImage(im,x,y,size,size)
 g.restore();tex.needsUpdate=true;invalidate()
 }
 im.src='./lighting/'+name+'.webp'
 }
 surface(grassTex,'turf',.47,11);surface(concreteMat.map,'cement',.8,1)
 const {position:p,color}=highSeatGeo.attributes
 for(let i=0;i<p.count;i++){
 const y=p.getY(i),x=p.getX(i)
 if(y<.39)continue
 const value=(.58+.46*T.MathUtils.smoothstep(y,.42,.85))*(1+.1*Math.cos(x*30))
 color.setXYZ(i,value,value,value)
 const edge=(x/.23)**2, back=T.MathUtils.smoothstep(y,.44,.68)
 p.setY(i,y-.062*edge**3*T.MathUtils.smoothstep(y,.71,.88)+.024*edge*(1-back))
 p.setZ(i,p.getZ(i)+.048*edge*back-.036*edge**2*T.MathUtils.smoothstep(p.getZ(i),.10,.22))
 p.setX(i,x*(1-.046*back))
 }
 highSeatGeo.computeVertexNormals()
 highSeatMat.clearcoatRoughness=.43
 const group=new T.Group(),o=new T.Object3D()
 scene.add(group)
 const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=1024
 const ctx=atlas.getContext('2d')
 ctx.font='bold 45px Arial';ctx.textAlign='center'
 for(let n=0;n<256;n++){
 const x=n%16*128,y=Math.floor(n/16)*64
 ctx.fillStyle='#e6e3d9';ctx.beginPath();ctx.roundRect(x+3,y+3,122,58,12);ctx.fill()
 ctx.fillStyle='#142436';ctx.fillText(n,x+64,y+48)
 for(const a of [14,114]){ctx.beginPath();ctx.arc(x+a,y+32,4,0,7);ctx.fill()}
 }
 const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const label=new T.MeshStandardMaterial({map,alphaTest:.5})
 const shadow=new T.MeshBasicMaterial({transparent:true,opacity:.65,depthWrite:false,color:0x080e19})
 shadow.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=1.-smoothstep(.07,.5,length(vUv-.5));\n#include <opaque_fragment>')}
 shadow.defines={USE_UV:''}
 function near(sec,seat){
 for(const obj of [...group.children]){group.remove(obj);obj.geometry.dispose();obj.dispose?.()}
 const seats=sec.seats.filter(q=>Math.hypot(q.x-seat.x,q.z-seat.z)<9)
 const feet=new T.InstancedMesh(new T.PlaneGeometry(.61,.74).rotateX(-Math.PI/2),shadow,seats.length)
 const plane=new T.PlaneGeometry(.115,.057).toNonIndexed(),pos=[],uv=[],v=new T.Vector3()
 seats.forEach((q,i)=>{
 o.position.set(q.x,q.y+.009,q.z);o.rotation.set(0,q.yaw,0);o.updateMatrix();feet.setMatrixAt(i,o.matrix)
 o.translateZ(-.264);o.translateY(.755);o.rotateY(Math.PI);o.rotateX(-.14);o.updateMatrix()
 for(let j=0;j<6;j++){
 v.fromBufferAttribute(plane.attributes.position,j).applyMatrix4(o.matrix);pos.push(...v.toArray())
 uv.push((q.num%16+plane.attributes.uv.getX(j))/16,(15-Math.floor(q.num/16)+plane.attributes.uv.getY(j))/16)
 }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 group.add(feet,new T.Mesh(g,label))
 }
 return {near,sync(mode){
 group.visible=mode==='seat';dome.visible=group.visible||mode==='pitch'
 bounce.intensity=sky.visible?.22:1.05
 dome.material.uniforms.photo.value=sky.visible?day:night
 dome.material.uniforms.dark.value=sky.visible?0:1
 }}
}
