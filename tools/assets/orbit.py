import numpy as np,cv2 as c,sys
c.setNumThreads(2)
im=c.imread('globe.jpg')
W,H=1440,900
Y,X=np.mgrid[:H,:W].astype('f')
X-=W/2;Y=H/2-Y
D=np.hypot(X,Y)
stars=np.zeros((H,W),'f')
rng=np.random.default_rng(360)
stars[rng.integers(H,size=1700),rng.integers(W,size=1700)]=rng.uniform(20,230,1700)
stars=c.GaussianBlur(stars,(3,3),.46)
def ease(x):
 x=max(0,min(1,x));return x*x*(3-2*x)
for i in range(108):
 t=i/30
 a=ease(t/2.12);b=ease((t-1.89)/.88);d=ease((t-3.08)/.52)
 R=(293+81*a)*9**b*4**d
 lat=np.float32(np.deg2rad(9+17.7*a+3.369*d))
 lon=np.float32(np.deg2rad(-89+120.29*a+.014*d))
 x=X/R;y=Y/R;z=np.sqrt(np.maximum(0,1-(D/R)**2))
 u=np.arctan2(x,z*np.cos(lat)-y*np.sin(lat))+lon
 v=np.arcsin(np.clip(y*np.cos(lat)+z*np.sin(lat),-1,1))
 src=c.remap(im,4096+u*1303.7973,2048-v*1303.7973,c.INTER_LINEAR,borderMode=c.BORDER_WRAP)
 light=np.clip(.75*z-.75*x+.46*y+.18,.038,1.06)
 glow=np.exp(-np.maximum(0,D-R)/19)
 blue=np.array([255,146,51],'f')
 out=src*light[:,:,None]+blue*((1-z)**3*light*1.14)[:,:,None]
 bg=(stars+4)[:,:,None]+blue*(glow*(.25+.6*light))[:,:,None]
 frame=np.where((D<R)[:,:,None],out,bg)
 if i in (0,54,87):c.imwrite('orbit%d.jpg'%i,np.clip(frame,0,255).astype('uint8'))
 sys.stdout.buffer.write(np.clip(frame,0,255).astype('uint8').tobytes())
