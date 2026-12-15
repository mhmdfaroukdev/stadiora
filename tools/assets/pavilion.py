import bpy, math, os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
batches={}
def beam(a,b,w,h,mat):
 a,b=Vector(a),Vector(b);d=(b-a).normalized()
 u=d.cross(Vector((0,0,1)) if abs(d.z)<.95 else Vector((1,0,0))).normalized()*w*.5
 v=d.cross(u).normalized()*h*.5
 vs,fs=batches.setdefault(mat,([],[]));n=len(vs)
 vs.extend([p+i*u+j*v for p in (a,b) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]])
 for face in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:fs.append([n+i for i in face])
def deck(x,y,z,L,W,H,m):
 beam((x-L/2,y,z),(x+L/2,y,z),W,H,m)
deck(0,-112,36,85,7,.65,'Sandstone')
deck(0,-112,38.3,84,6.6,4,'Window')
deck(0,-102,41,88,24,.55,'Ivory')
deck(0,-90,41,88,.4,.98,'Sandstone')
deck(0,-112,42.8,60,4,3,'Louver')
for j in range(29):
 x=(j-14)*3
 beam((x,-108.55,36),(x,-108.55,41),.16,.22,'Ivory')
 beam((x,-114,0),(x,-114,36),.55,.6,'Sandstone')
for i in range(111):
 x=(i-55)*.78
 beam((x,-114,41.34),(x,-90,41.34),.085,.12,'Aluminium')
for i in range(61):
 x=i-30
 beam((x,-109.91,41.4),(x,-109.91,44.4),.1,.15,'Aluminium')
for j in range(15):
 x=(j-7)*6
 beam((x,-110,38.8),(x,-90,40.6),.16,.2,'Aluminium')
 beam((x,-110,40.6),(x,-90,40.6),.13,.13,'Aluminium')
 for t in range(10):
  beam((x,-110+2*t,40.6 if t%2 else 38.8+t*.18),(x,-108+2*t,38.8+(t+1)*.18 if t%2 else 40.6),.09,.09,'Aluminium')
for i in range(14):
 x=(i-6.5)*5
 deck(x,-93,42.42,3.8,.65,1.65,'Louver')
 for a in range(7):
  for b in range(3):deck(x+(a-3)*.51,-92.63,42.4+(b-1)*.48,.443,.15,.405,'Lamp')
for m,(vs,fs) in batches.items():
 mesh=bpy.data.meshes.new(m);mesh.from_pydata(vs,[],fs);mesh.update()
 obj=bpy.data.objects.new(m,mesh);bpy.context.collection.objects.link(obj)
 mat=bpy.data.materials.new(m);mat.diffuse_color={'Ivory':(.76,.74,.66,1),'Sandstone':(.57,.47,.35,1),'Window':(.03,.05,.075,1),'Louver':(.11,.115,.12,1),'Aluminium':(.36,.38,.39,1),'Lamp':(1,1,1,1)}[m]
 mesh.materials.append(mat)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('pavilion.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('../output/cairo/pavilion.glb'),export_format='GLB',export_yup=True)
