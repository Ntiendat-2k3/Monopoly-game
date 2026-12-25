import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np,time,math
from sdf import *
from mathutils import noise,Vector
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','out')
bpy.ops.wm.read_factory_settings(use_empty=True)
T=time.time()
H=0.0105
# ---------- Đầu ----------
f=Field((-1.4,-0.5,-0.75),(1.35,1.4,0.75),H)
skull=f.ell((-0.02,0.12,0),(0.48,0.33,0.33))
neck=f.chain([(-0.3,0.05,0),(-0.75,-0.02,0),(-1.3,-0.05,0)],[.31,.33,.36],k=0.1)
d=smin(skull,neck,0.16)
snout=f.chain([(0.22,0.07,0),(0.6,0.02,0),(0.95,0.03,0)],[.25,.185,.165],k=0.1,zs=1.18)
d=smin(d,snout,0.12)
d=smin(d,f.ell((1.0,0.09,0),(0.17,0.13,0.17)),0.07)
d=smin(d,f.seg((1.0,0.14,0.13),(0.86,0.17,0.17),.085,.03),0.05)
d=smin(d,f.ell((0.1,-0.02,0.27),(0.24,0.17,0.13)),0.1)
lip=f.chain([(1.12,-0.05,0.0),(1.08,-0.06,0.12),(0.9,-0.075,0.2),(0.6,-0.05,0.215),(0.3,-0.085,0.29),(0.03,-0.08,0.375),(-0.12,0.0,0.43)],[.055,.06,.055,.045,.05,.05,.012])
d=smin(d,lip,0.045)
brow=f.chain([(0.56,0.2,0.1),(0.42,0.33,0.19),(0.2,0.4,0.27),(-0.02,0.45,0.36),(-0.2,0.56,0.46)],[.035,.075,.08,.05,.01])
d=smin(d,brow,0.05)
d=smin(d,f.chain([(0.8,0.17,0),(0.5,0.22,0),(0.15,0.42,0)],[.05,.07,.06],k=.05),0.07)
E=(0.345,0.215,0.2)
d=smax(d,-(np.sqrt((f.X-E[0])**2+(f.Y-E[1])**2+(f.AZ-E[2])**2)-0.105),0.03)
d=smin(d,f.ring((0.345,0.21,0.235),(0.3,0.25,0.95),0.1,0.026),0.025)
d=smax(d,-(f.seg((1.1,0.17,0.15),(0.98,0.12,0.1),.045,.02)),0.03)
# Nếp nhăn mũi và gò má
top=np.clip((f.Y-0.05)/0.1,0,1)*np.clip((f.X-0.48)/0.06,0,1)*np.clip((0.93-f.X)/0.06,0,1)
d-=0.018*top*np.maximum(0,np.sin((f.X+0.35*f.AZ)*52))
chk=np.clip((f.AZ-0.2)/0.08,0,1)*np.clip((0.3-f.X)/0.1,0,1)*np.clip((f.X+0.35)/0.1,0,1)*np.clip((0.2-f.Y)/0.1,0,1)
d-=0.014*chk*np.maximum(0,np.sin((f.X*0.8+f.Y*1.1)*46))
# Vòm miệng
roofy=-0.115+0.03*np.clip((f.X-0.95)/0.2,0,1)
inm=np.clip((f.X-0.06)/0.12,0,1)
d=smax(d,(roofy-f.Y)*inm-(1-inm)*0.3,0.03)
flesh=d
horn=f.chain([(-0.06,0.34,0.15),(-0.26,0.6,0.22),(-0.56,0.78,0.28),(-0.88,0.86,0.36),(-1.18,1.02,0.4)],[.09,.072,.056,.04,.01])
horn=smin(horn,f.chain([(-0.27,0.6,0.22),(-0.3,0.84,0.31),(-0.44,1.04,0.38)],[.055,.038,.008]),0.05)
horn=smin(horn,f.chain([(-0.58,0.78,0.28),(-0.7,1.0,0.25),(-0.9,1.17,0.27)],[.045,.032,.008]),0.05)
horn-=0.006*np.sin(28*np.sqrt((f.X+0.06)**2+(f.Y-0.34)**2))
ear=smax(f.ell((-0.26,0.26,0.4),(0.2,0.085,0.07)),-f.ell((-0.24,0.28,0.455),(0.15,0.05,0.045)),0.02)
allh=smin(np.minimum(flesh,horn*1.0),flesh,0.001); allh=smin(flesh,horn,0.035); allh=smin(allh,ear,0.05)
V,Q=nets(allh,f.lo,H)
hs=np.clip((f.sample(V,flesh)-f.sample(V,horn))/0.03+0.4,0,1)
def nor(field,F,V):
    e=field.h*1.5; n=np.stack([field.sample(V+np.eye(3)[i]*e,F)-field.sample(V-np.eye(3)[i]*e,F) for i in range(3)],1); return n/np.linalg.norm(n,axis=1,keepdims=True)
N=nor(f,allh,V)
def bumps(V,N,scale,amp,mask):
    o=np.zeros(len(V))
    idx=np.where(mask>0.02)[0]
    for i in idx:
        ds,_=noise.voronoi(Vector(V[i]*scale)); o[i]=min(1,(ds[1]-ds[0])*2.2)
    return V+N*(amp*o*mask)[:,None],o
mouth=((V[:,1]<-0.085)&(N[:,1]<-0.55)&(V[:,0]>0.05)&(np.abs(V[:,2])<0.2)).astype(float)
smask=(1-hs)*(1-mouth)*np.clip((0.75-V[:,0])/0.25,0.25,1)
V2,b=bumps(V,N,15,0.013,smask)
def mix(a,b,t): return a+(np.array(b)-a)*t[:,None]
def paint(V,N,b,hs,mouth):
    c=np.tile([0.80,0.80,0.80],(len(V),1))          # trắng xám = nhuộm bằng màu da lúc chạy
    c*= (0.62+0.38*b)[:,None]
    return c
C=np.stack([1-hs-mouth, hs, mouth],1).clip(0,1)      # R da, G sừng, B miệng
head=mesh('dau_cao',V2,Q,C)
print('dau',len(V),time.time()-T)
# ---------- Hàm dưới (quay quanh bản lề (0,-0.12)) ----------
j=Field((-0.3,-0.5,-0.5),(1.25,0.2,0.5),H)
r=j.chain([(-0.06,-0.14,0.3),(0.3,-0.2,0.24),(0.7,-0.215,0.15),(0.98,-0.2,0.0)],[.075,.08,.07,.075])
r=smin(r,j.ell((0.5,-0.235,0),(0.55,0.075,0.2)),0.06)
r=smin(r,j.chain([(0.95,-0.24,0),(0.99,-0.33,0)],[.06,.02]),0.05)
r=smin(r,j.chain([(0.98,-0.155,0.0),(0.93,-0.15,0.12),(0.6,-0.15,0.17),(0.25,-0.13,0.25)],[.04,.04,.035,.03]),0.03)
r=smax(r,-(j.ell((0.52,-0.12,0),(0.47,0.075,0.13))),0.03)
VJ,QJ=nets(r,j.lo,H); NJ=nor(j,r,VJ)
mj=((NJ[:,1]>0.35)&(np.abs(VJ[:,2])<0.15)&(VJ[:,0]>0.05)&(VJ[:,0]<0.93)).astype(float)
VJ2,bj=bumps(VJ,NJ,15,0.011,(1-mj)*np.clip((0.8-VJ[:,0])/0.25,0.25,1))
jaw=mesh('ham_cao',VJ2,QJ,np.stack([1-mj,0*mj,mj],1))
# ---------- Chân: gốc ở vai, duỗi ra sau và xuống ----------
l=Field((-0.95,-1.15,-0.45),(0.65,0.35,0.5),0.011)
g=l.chain([(0,0,0),(-0.22,-0.3,0.1),(-0.38,-0.5,0.12)],[.25,.17,.11],mirror=False,k=.1)
g=smin(g,l.chain([(-0.38,-0.5,0.12),(-0.1,-0.72,0.14),(0.06,-0.86,0.14)],[.11,.085,.075],mirror=False,k=.08),0.07)
g=smin(g,l.chain([(-0.38,-0.5,0.12),(-0.55,-0.52,0.13),(-0.75,-0.42,0.15)],[.07,.035,.008],mirror=False,k=.03),0.05)
claw=None
for k,(ax,az,L) in enumerate([(0.42,-0.2,1),(0.5,0.1,1.1),(0.42,0.38,1),(-0.22,0.2,0.75)]):
    s=np.array([0.06,-0.88,0.14]); t=np.array([ax,-0.93,az]); m=(s+t)/2+np.array([0,0.09,0])
    g=smin(g,l.chain([s,m,t],[.07,.055,.05],mirror=False,k=.04),0.04)
    dirn=(t-s)/np.linalg.norm(t-s); tip=t+dirn*0.17*L+np.array([0,-0.14,0]); md=t+dirn*0.12*L
    c=l.chain([t,md,tip],[.048,.038,.005],mirror=False,k=.02); claw=c if claw is None else np.minimum(claw,c)
A=smin(g,claw,0.015); VL,QL=nets(A,l.lo,0.011); NL=nor(l,A,VL)
cl=np.clip((l.sample(VL,g)-l.sample(VL,claw))/0.02+0.4,0,1)
VL2,bl=bumps(VL,NL,13,0.012,1-cl)
leg=mesh('chan_cao',VL2,QL,np.stack([1-cl,cl,0*cl],1))
print('nặn xong',len(VJ),len(VL),time.time()-T)
# ---------- Lưới nhẹ, trải UV chung, nướng pháp tuyến và bóng khe ----------
def low(o,n,name):
    c=o.copy(); c.data=o.data.copy(); c.name=name; bpy.context.scene.collection.objects.link(c)
    m=c.modifiers.new('d','DECIMATE'); m.ratio=n/(len(o.data.polygons)*2); m.use_symmetry=False
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(c.evaluated_get(dg)); c.modifiers.clear(); c.data=me; me.name=name; me.shade_smooth(); return c
lows=[low(head,9000,'dau'),low(jaw,2600,'ham'),low(leg,2600,'chan')]
bpy.ops.object.select_all(action='DESELECT')
for o in lows: o.select_set(True)
bpy.context.view_layer.objects.active=lows[0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=0.004); 
bpy.ops.object.mode_set(mode='OBJECT')
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=12; sc.cycles.use_denoising=False
if sc.world is None: sc.world=bpy.data.worlds.new('w')
def img(n,data=True):
    i=bpy.data.images.new(n,1024,1024); 
    if data:i.colorspace_settings.name='Non-Color'
    return i
IN,IA,IC=img('n'),img('ao'),img('c')
mat=bpy.data.materials.new('rong'); mat.use_nodes=True; nt=mat.node_tree; tn=nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active=tn
hm=bpy.data.materials.new('cao'); hm.use_nodes=True; ht=hm.node_tree; at=ht.nodes.new('ShaderNodeVertexColor'); at.layer_name='Col'; em=ht.nodes.new('ShaderNodeEmission'); ht.links.new(at.outputs[0],em.inputs[0])
outn=next(n for n in ht.nodes if n.type=='OUTPUT_MATERIAL'); bsdf=next(n for n in ht.nodes if n.type=='BSDF_PRINCIPLED')
highs=[head,jaw,leg]
for o in lows: o.data.materials.clear(); o.data.materials.append(mat)
for o in highs: o.data.materials.append(hm)
# Kéo các cặp ra xa nhau để không che lẫn nhau
for i,(a,b2) in enumerate(zip(highs,lows)): a.location.z=b2.location.z=i*6
def bake(kind,im):
    tn.image=im; first=True
    for a,b2 in zip(highs,lows):
        bpy.ops.object.select_all(action='DESELECT'); a.select_set(True); b2.select_set(True); bpy.context.view_layer.objects.active=b2
        bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=0.03,max_ray_distance=0.08,margin=6,use_clear=first); first=False
bake('NORMAL',IN); print('nor',time.time()-T)
bake('AO',IA); print('ao',time.time()-T)
ht.links.new(em.outputs[0],outn.inputs[0]); sc.cycles.samples=1
bake('EMIT',IC); print('mask',time.time()-T)
for i in IN,IA,IC:
    i.filepath_raw=os.path.join(OUT,'rong_'+i.name.split('.')[0]+'.png'); i.file_format='PNG'; i.save()
for o in lows: o.location.z=0
bpy.ops.object.select_all(action='DESELECT')
for o in lows: o.select_set(True)
for o in lows:
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'rong.glb'),use_selection=True,export_yup=False,export_materials='NONE',export_tangents=False,export_apply=False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(os.path.join(OUT,'rong.blend')))
print('xong',[len(o.data.polygons) for o in lows],time.time()-T)
