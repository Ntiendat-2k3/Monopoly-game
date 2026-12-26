# Đầu, hàm, tay của rồng kiểu mới (theo ảnh mẫu): sừng dài vuốt sau, gai xoè quanh má và gáy. blender -b --python rong2.py -- [nháp]
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np,time,math
from sdf import *
from mathutils import noise,Vector
DRAFT='nhap' in sys.argv
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'); os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
T=time.time()
H=0.02 if DRAFT else 0.0115
def spike(f,root,to,r,curl=(0,0,0),k=0.02,n=5,ridge=0):
    a=np.array(root,float); b=np.array(to,float); c=np.array(curl,float)
    pts=[a+(b-a)*t+c*(4*t*(1-t)) for t in np.linspace(0,1,n)]
    return f.chain(pts,[r*(1-t)**0.8+0.006 for t in np.linspace(0,1,n)],k=k)
f=Field((-2.0,-0.75,-0.95),(1.35,1.35,0.95),H)
# ---------- Thịt: sọ hẹp, má hóp, mõm dài gồ mũi ----------
d=smin(f.ell((-0.05,0.12,0),(0.46,0.31,0.31)),f.chain([(-0.3,0.05,0),(-0.75,-0.02,0),(-1.3,-0.05,0)],[.30,.3,.285],k=0.1),0.16)
d=smin(d,f.chain([(0.2,0.09,0),(0.6,0.03,0),(0.98,0.03,0)],[.235,.165,.15],k=0.08,zs=1.2),0.1)
d=smin(d,f.ell((1.02,0.085,0),(0.165,0.125,0.165)),0.06)
d=smin(d,f.seg((1.02,0.15,0.12),(0.82,0.18,0.15),.075,.025),0.04)
d=smin(d,f.ell((0.08,-0.03,0.27),(0.24,0.15,0.12)),0.08)
# Môi vểnh, mép cứng như giáp
lip=f.chain([(1.13,-0.06,0.0),(1.08,-0.075,0.12),(0.9,-0.08,0.195),(0.6,-0.045,0.21),(0.3,-0.09,0.285),(0.0,-0.07,0.38),(-0.2,0.04,0.46)],[.055,.06,.05,.042,.048,.05,.01])
d=smin(d,lip,0.035)
# Mày sụp, gồ thành gờ dữ
brow=f.chain([(0.62,0.17,0.09),(0.46,0.3,0.17),(0.26,0.365,0.265),(0.0,0.46,0.36),(-0.22,0.62,0.45)],[.03,.07,.085,.06,.008])
d=smin(d,brow,0.035)
d=smin(d,f.chain([(0.9,0.17,0),(0.55,0.2,0),(0.15,0.4,0)],[.04,.06,.06],k=.05),0.06)
# Gờ má từ mắt ra sau
d=smin(d,f.chain([(0.5,0.08,0.21),(0.25,0.06,0.3),(-0.05,0.1,0.39),(-0.3,0.2,0.47)],[.025,.045,.05,.008]),0.035)
E=(0.345,0.215,0.2)
d=smax(d,-(np.sqrt((f.X-E[0])**2+(f.Y-E[1])**2+(f.AZ-E[2])**2)-0.104),0.025)
d=smin(d,f.ring((0.345,0.195,0.235),(0.3,0.3,0.95),0.1,0.022),0.02)
d=smax(d,-(f.seg((1.13,0.16,0.14),(1.0,0.12,0.1),.042,.02)),0.025)
top=np.clip((f.Y-0.05)/0.1,0,1)*np.clip((f.X-0.48)/0.06,0,1)*np.clip((0.93-f.X)/0.06,0,1)
d-=0.02*top*np.maximum(0,np.sin((f.X+0.35*f.AZ)*50))
chk=np.clip((f.AZ-0.2)/0.08,0,1)*np.clip((0.3-f.X)/0.1,0,1)*np.clip((f.X+0.35)/0.1,0,1)*np.clip((0.2-f.Y)/0.1,0,1)
d-=0.014*chk*np.maximum(0,np.sin((f.X*0.8+f.Y*1.1)*46))
inm=np.clip((f.X-0.06)/0.12,0,1); roofy=-0.115+0.03*np.clip((f.X-0.95)/0.2,0,1)
d=smax(d,(roofy-f.Y)*inm-(1-inm)*0.35,0.03)
flesh=d
# ---------- Sừng chính: dài, vuốt ra sau rồi vểnh lên ----------
hp=[(-0.04,0.34,0.15),(-0.3,0.62,0.22),(-0.68,0.82,0.3),(-1.1,0.93,0.37),(-1.5,1.03,0.4),(-1.86,1.2,0.38)]
horn=f.chain(hp,[.115,.1,.082,.062,.038,.007],k=.06)
run=np.sqrt((f.X+0.04)**2+(f.Y-0.34)**2)
horn-=0.009*np.abs(np.sin(26*run))
S=[]
# Hàng gai sau gáy, từ đỉnh xuống má: (góc quanh cổ, x gốc, dài, to)
for a,x,L,r in [(12,-0.25,.62,.05),(38,-0.3,.6,.055),(62,-0.26,.78,.066),(84,-0.2,.92,.07),(104,-0.16,.74,.064),(124,-0.12,.6,.055),(144,-0.1,.44,.045)]:
    t=math.radians(a); c,s=math.cos(t),math.sin(t); R=.3
    S.append(spike(f,(x,.06+R*c,R*s),(x-L*.88,.06+(R+L*.42)*c-(.02 if a>90 else 0),(R+L*.46)*s),r,curl=(0,-.05*c,-.05*s)))
# Gai mày, gai sống mũi, sừng mũi
for i,(x,y,z) in enumerate([(0.36,0.36,0.23),(0.18,0.42,0.3),(0.0,0.47,0.36)]): S.append(spike(f,(x,y,z),(x-.26-.05*i,y+.15+.02*i,z+.08),.036+.006*i,curl=(0,-.02,0)))
for x,y,L in [(1.0,.18,.24),(.84,.17,.14),(.7,.17,.12),(.56,.2,.13)]: S.append(spike(f,(x,y,0),(x-L*.9,y+L*.8,0),.034,curl=(0,-.02,0),n=4))
# Gai mép hàm trên
for i in range(3): S.append(spike(f,(0.14-i*.13,-0.08+.03*i,.36+.03*i),(-.12-i*.16,-.2+.04*i,.5+.04*i),.036,curl=(0,-.02,0)))
sp=S[0]
for q in S[1:]: sp=np.minimum(sp,q)
hard=np.minimum(horn,sp)
allh=smin(flesh,hard,0.03)
V,Q=nets(allh,f.lo,H)
hs=np.clip((f.sample(V,flesh)-f.sample(V,hard))/0.03+0.35,0,1)
def nor(field,F,V):
    e=field.h*1.5; n=np.stack([field.sample(V+np.eye(3)[i]*e,F)-field.sample(V-np.eye(3)[i]*e,F) for i in range(3)],1); return n/np.maximum(1e-6,np.linalg.norm(n,axis=1,keepdims=True))
N=nor(f,allh,V)
def bumps(V,N,scale,amp,mask):
    o=np.zeros(len(V))
    for i in np.where(mask>0.02)[0]:
        ds,_=noise.voronoi(Vector(V[i]*scale)); o[i]=min(1,(ds[1]-ds[0])*2.2)
    return V+N*(amp*o*mask)[:,None],o
mouth=((V[:,1]<-0.085)&(N[:,1]<-0.55)&(V[:,0]>0.05)&(np.abs(V[:,2])<0.2)).astype(float)
V2,b=bumps(V,N,12,0.017,(1-hs)*(1-mouth)*np.clip((0.75-V[:,0])/0.25,0.3,1))
head=mesh('dau_cao',V2,Q,np.stack([1-hs-mouth,hs,mouth],1).clip(0,1)); print('dau',len(V),time.time()-T)
# ---------- Hàm dưới ----------
HJ=H
j=Field((-0.75,-0.75,-0.6),(1.25,0.2,0.6),HJ)
r=j.chain([(-0.06,-0.14,0.3),(0.3,-0.2,0.24),(0.7,-0.215,0.15),(0.98,-0.2,0.0)],[.075,.075,.065,.07])
r=smin(r,j.ell((0.5,-0.235,0),(0.55,0.07,0.2)),0.05)
r=smin(r,j.chain([(0.98,-0.155,0.0),(0.93,-0.15,0.12),(0.6,-0.15,0.17),(0.25,-0.13,0.25)],[.04,.04,.035,.03]),0.03)
fr=smax(r,-(j.ell((0.52,-0.12,0),(0.47,0.075,0.13))),0.03)
S=[spike(j,(0.95,-0.24,0),(0.7,-0.52,0),.06,curl=(.05,-.02,0))]
for i,(x,z,L) in enumerate([(0.78,.1,.26),(0.58,.15,.3),(0.36,.2,.34),(0.14,.26,.38),(-0.04,.3,.42)]): S.append(spike(j,(x,-.24,z),(x-L*.85,-.24-L*.5,z+L*.32),.042,curl=(0,-.03,0)))
sj=S[0]
for q in S[1:]: sj=np.minimum(sj,q)
r=smin(fr,sj,0.03)
VJ,QJ=nets(r,j.lo,HJ); NJ=nor(j,r,VJ); hj=np.clip((j.sample(VJ,fr)-j.sample(VJ,sj))/0.03+0.35,0,1)
mj=((NJ[:,1]>0.35)&(np.abs(VJ[:,2])<0.15)&(VJ[:,0]>0.05)&(VJ[:,0]<0.93)&(VJ[:,1]>-.25)).astype(float)
VJ2,_=bumps(VJ,NJ,12,0.013,(1-mj)*(1-hj)*np.clip((0.8-VJ[:,0])/0.25,0.25,1))
jaw=mesh('ham_cao',VJ2,QJ,np.stack([(1-mj)*(1-hj),(1-mj)*hj,mj],1))
# ---------- Tay gác lên cát: gốc ở vai, x ra trước, y lên, z ra ngoài; mặt cát ở y = -0.27 ----------
def paw(l,g,wrist,G,fingers,k=.04):
    claw=None
    for ax,az,L in fingers:
        s=np.array(wrist,float); t=np.array([ax,G+.055,az]); m=(s+t)/2+np.array([0,.075,0])
        g=smin(g,l.chain([s,m,t],[.075,.066,.058],mirror=False,k=.04),k)
        u=(t-s)*np.array([1,0,1]); u/=np.linalg.norm(u)
        c=l.chain([t+[0,.015,0],t+u*.1*L+[0,.05,0],t+u*.21*L+[0,.02,0],t+u*.29*L+[0,-.045,0]],[.05,.043,.026,.005],mirror=False,k=.02)
        claw=c if claw is None else np.minimum(claw,c)
    return g,claw
G=-0.27
l=Field((-0.75,-0.36,-0.35),(1.95,0.4,1.25),0.02 if DRAFT else 0.0125)
g=l.chain([(0.05,0.02,0.0),(-0.2,0.02,0.28),(-0.36,-0.06,0.5)],[.27,.2,.13],mirror=False,k=.1)
g=smin(g,l.chain([(-0.36,-0.06,0.5),(0.1,-0.08,0.6),(0.62,-0.14,0.6),(0.92,-0.15,0.56)],[.13,.135,.1,.095],mirror=False,k=.08),0.06)
g=smin(g,l.ell((1.02,-0.17,0.54),(0.17,0.085,0.16),mirror=False),0.05)
g,claw=paw(l,g,(1.02,-0.15,0.54),G,[(1.36,0.24,1.0),(1.47,0.47,1.12),(1.44,0.72,1.08),(1.22,0.92,0.9)])
el=None
for p,q,rr in [((-0.36,-.04,.5),(-0.72,.1,.6),.06),((-.1,.06,.62),(-.42,.24,.76),.042),((.16,.05,.66),(-.12,.2,.8),.036)]:
    c=l.chain([p,(np.array(p)+q)/2+[0,.03,0],q],[rr,rr*.7,.006],mirror=False,k=.02); el=c if el is None else np.minimum(el,c)
claw=np.minimum(claw,el)
A=smin(g,claw,0.02); VL,QL=nets(A,l.lo,l.h); NL=nor(l,A,VL)
cl=np.clip((l.sample(VL,g)-l.sample(VL,claw))/0.02+0.4,0,1)
VL2,_=bumps(VL,NL,10,0.016,1-cl)
arm=mesh('tay_cao',VL2,QL,np.stack([1-cl,cl,0*cl],1))
print('nặn xong',len(VJ),len(VL),time.time()-T)
if DRAFT:
    sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sc.display.shading.light='STUDIO'; sc.display.shading.show_cavity=True; sc.display.shading.color_type='VERTEX'
    sc.render.resolution_x=1000; sc.render.resolution_y=700
    arm.location=(0.4,2.6,0)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; cam.data.ortho_scale=3.7
    from mathutils import Matrix
    for n,(eye,at,sz) in {'ngang':((0,.3,6),(-.3,.25,0),3.7),'cheo':((3.2,2.6,4.5),(-.3,.2,0),3.7),'tay':((3.2,2.6+4,4.5),(1.0,2.6,.4),3)}.items():
        e,a=Vector(eye),Vector(at); z=(e-a).normalized(); x=Vector((0,1,0)).cross(z).normalized(); y=z.cross(x)
        cam.matrix_world=Matrix(((x.x,y.x,z.x,e.x),(x.y,y.y,z.y,e.y),(x.z,y.z,z.z,e.z),(0,0,0,1))); cam.data.ortho_scale=sz
        sc.render.filepath=os.path.join(OUT,'nhap_'+n+'.png'); bpy.ops.render.render(write_still=True)
    print('nháp',time.time()-T); sys.exit(0)
# ---------- Lưới nhẹ, UV chung, nướng pháp tuyến, bóng khe, mặt nạ ----------
def low(o,n,name):
    c=o.copy(); c.data=o.data.copy(); c.name=name; bpy.context.scene.collection.objects.link(c)
    m=c.modifiers.new('d','DECIMATE'); m.ratio=n/(len(o.data.polygons)*2)
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(c.evaluated_get(dg)); c.modifiers.clear(); c.data=me; me.name=name; me.shade_smooth(); return c
lows=[low(head,11000,'dau'),low(jaw,3200,'ham'),low(arm,3400,'tay')]
bpy.ops.object.select_all(action='DESELECT')
for o in lows: o.select_set(True)
bpy.context.view_layer.objects.active=lows[0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=0.004); bpy.ops.object.mode_set(mode='OBJECT')
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=12; sc.cycles.use_denoising=False
if sc.world is None: sc.world=bpy.data.worlds.new('w')
def img(n):
    i=bpy.data.images.new(n,1024,1024); i.colorspace_settings.name='Non-Color'; return i
IN,IA,IC=img('n'),img('ao'),img('c')
mat=bpy.data.materials.new('rong'); mat.use_nodes=True; nt=mat.node_tree; tn=nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active=tn
hm=bpy.data.materials.new('cao'); hm.use_nodes=True; ht=hm.node_tree; at=ht.nodes.new('ShaderNodeVertexColor'); at.layer_name='Col'; em=ht.nodes.new('ShaderNodeEmission'); ht.links.new(at.outputs[0],em.inputs[0])
outn=next(n for n in ht.nodes if n.type=='OUTPUT_MATERIAL')
highs=[head,jaw,arm]
for o in lows: o.data.materials.clear(); o.data.materials.append(mat)
for o in highs: o.data.materials.append(hm)
for i,(a,b2) in enumerate(zip(highs,lows)): a.location.z=b2.location.z=i*6
def bake(kind,im):
    tn.image=im; first=True
    for a,b2 in zip(highs,lows):
        bpy.ops.object.select_all(action='DESELECT'); a.select_set(True); b2.select_set(True); bpy.context.view_layer.objects.active=b2
        bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=0.03,max_ray_distance=0.08,margin=6,use_clear=first); first=False
bake('NORMAL',IN); bake('AO',IA); print('nướng',time.time()-T)
ht.links.new(em.outputs[0],outn.inputs[0]); sc.cycles.samples=1; bake('EMIT',IC)
# rong_m: đỏ = bóng khe, lục = sừng gai, lam = miệng
px=lambda i:np.array(i.pixels[:],np.float32).reshape(1024,1024,4)
ao,c=px(IA),px(IC); m=np.dstack([ao[...,0],c[...,1],c[...,2],np.ones((1024,1024))]).astype(np.float32)
IM=img('m'); IM.pixels[:]=m.ravel()
for i,n in ((IN,'rong_n'),(IM,'rong_m')):
    sc.render.image_settings.file_format='WEBP'; sc.render.image_settings.quality=88; sc.render.image_settings.color_mode='RGB'
    i.filepath_raw=os.path.join(OUT,n+'.png'); i.file_format='PNG'; i.save()
    i.file_format='WEBP'; i.filepath_raw=os.path.join(OUT,n+'.webp'); i.save()
for o in lows: o.location.z=0
bpy.ops.object.select_all(action='DESELECT')
for o in lows:
    o.select_set(True)
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'rong.glb'),use_selection=True,export_yup=False,export_materials='NONE',export_tangents=False,export_apply=False)
print('xong',[len(o.data.polygons) for o in lows],time.time()-T)
