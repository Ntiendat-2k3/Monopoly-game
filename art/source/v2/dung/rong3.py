# Đầu, hàm, tay của rồng (DY-49): như rong2.py nhưng nặn lại cho sắc cạnh, không dùng ảnh nướng (ảnh của rong2 vỡ mảnh, mặt loang lổ).
# Khe tối, sừng, miệng ghi vào màu đỉnh; pháp tuyến lấy thẳng từ hình gốc. blender -b --python rong3.py -- [nháp]
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np,time,math
from sdf import *
from mathutils import Vector,Matrix
DRAFT='nhap' in sys.argv
OUT=os.environ.get('RONG_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'); os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
T=time.time()
H=0.02 if DRAFT else 0.014
TIP=H*0.9
def spike(f,root,to,r,curl=(0,0,0),k=0.02,n=6):
    a=np.array(root,float); b=np.array(to,float); c=np.array(curl,float)
    pts=[a+(b-a)*t+c*(4*t*(1-t)) for t in np.linspace(0,1,n)]
    return f.chain(pts,[float(max(TIP,r*(1-t)**0.85)) for t in np.linspace(0,1,n)],k=k)
def curve(pts,rs,m=3):
    """Đường mềm qua các mốc (Catmull-Rom): sừng cong đều, không gãy khúc."""
    a=np.array([list(p)+[r] for p,r in zip(pts,rs)],float); a=np.vstack([2*a[0]-a[1],a,2*a[-1]-a[-2]]); o=[]
    for i in range(1,len(a)-2):
        for t in np.linspace(0,1,m,endpoint=False): o.append(.5*(2*a[i]+(a[i+1]-a[i-1])*t+(2*a[i-1]-5*a[i]+4*a[i+1]-a[i+2])*t*t+(3*a[i]-a[i-1]-3*a[i+1]+a[i+2])*t**3))
    o.append(a[-2]); return [tuple(x[:3]) for x in o],[float(max(TIP,x[3])) for x in o]
f=Field((-2.3,-0.6,-1.05),(1.35,1.75,1.05),H)
X,Y,Z=f.X,f.Y,f.AZ
step=lambda v,a,b: (lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
# ---------- Sọ hẹp, mõm vuông thành sắc cạnh, mũi khoằm ----------
d=smin(f.ell((-0.05,0.12,0),(0.45,0.29,0.3)),f.chain([(-0.25,0.05,0),(-0.55,-0.02,0)],[.3,.26],k=0.1),0.16)
d=smin(d,f.chain([(0.15,0.11,0),(0.6,0.06,0),(1.0,0.055,0)],[.25,.175,.15],k=0.08,zs=1.25),0.1)
d=smin(d,f.ell((1.02,0.07,0),(0.17,0.13,0.18)),0.05)
# Vát hai bên sống mũi và hai má cho thành mặt phẳng
snout=step(X,0.42,0.62)
d=smax(d,(0.80*Y+0.60*Z-0.205-0.03*step(X,0.85,1.0))*snout-(1-snout)*0.4,0.025)
d=smax(d,(-0.35*Y+0.94*Z-0.205)*snout-(1-snout)*0.4,0.03)
# Sống mũi gồ, có đốt
d=smin(d,f.chain([(1.05,0.2,0),(0.8,0.2,0),(0.5,0.24,0),(0.15,0.4,0)],[.03,.045,.05,.06],k=.04),0.03)
d-=0.016*np.clip((Y-0.12)/0.08,0,1)*step(X,0.46,0.56)*(1-step(X,0.9,0.97))*np.maximum(0,np.sin((X+0.5*Z)*46))**2
# Cánh mũi phồng, lỗ mũi sâu
d=smin(d,f.chain([(1.1,0.1,0.13),(1.0,0.17,0.14),(0.86,0.17,0.14)],[.05,.06,.015],k=.03),0.025)
d=smax(d,-(f.seg((1.16,0.13,0.17),(1.02,0.125,0.115),.05,.018)),0.015)
# Môi trên cứng như giáp, nhọn mỏ ở chóp
d=smin(d,f.chain([(1.17,-0.02,0.0),(1.19,-0.13,0.0)],[.055,.02],k=.02),0.03)
d=smin(d,f.chain([(1.12,-0.055,0.06),(1.05,-0.075,0.14),(0.88,-0.075,0.205),(0.62,-0.04,0.215),(0.32,-0.085,0.29),(0.0,-0.06,0.385),(-0.3,0.06,0.52)],[.045,.046,.04,.034,.042,.046,.012]),0.025)
# Mày sụp dữ, kéo dài thành gai
brow=f.chain([(0.66,0.17,0.08),(0.5,0.29,0.16),(0.29,0.37,0.265),(0.02,0.47,0.37),(-0.32,0.68,0.48)],[.02,.06,.075,.06,.012])
d=smin(d,brow,0.022)
# Gờ má từ mắt ra sau
d=smin(d,f.chain([(0.56,0.07,0.2),(0.28,0.05,0.305),(-0.05,0.1,0.41),(-0.42,0.22,0.56)],[.018,.04,.05,.012]),0.022)
E=(0.345,0.215,0.2)
d=smax(d,-(np.sqrt((X-E[0])**2+(Y-E[1])**2+(Z-E[2])**2)-0.104),0.018)
d=smin(d,f.ring((0.345,0.19,0.232),(0.3,0.3,0.95),0.102,0.017),0.014)
# Rãnh chạy dọc má
chk=step(Z,0.2,0.28)*(1-step(X,0.2,0.32))*step(X,-0.4,-0.25)*(1-step(Y,0.1,0.22))
d-=0.014*chk*np.maximum(0,np.sin((X*0.8+Y*1.1)*46))
inm=np.clip((X-0.06)/0.12,0,1); roofy=-0.115+0.02*np.clip((X-0.95)/0.2,0,1)-0.05*step(X,1.12,1.18)
d=smax(d,(roofy-Y)*inm-(1-inm)*0.35,0.025)
flesh=d
# ---------- Sừng chính dài, cong chữ S, khía vòng sắc; cặp sừng phụ thấp hơn ----------
hp=[(-0.02,0.34,0.15),(-0.28,0.62,0.23),(-0.66,0.82,0.33),(-1.08,0.93,0.42),(-1.5,1.08,0.46),(-1.85,1.32,0.43),(-2.08,1.62,0.36)]
horn=f.chain(*curve(hp,[.125,.112,.092,.072,.052,.032,TIP]),k=.02)
run=np.sqrt((X+0.02)**2+(Y-0.34)**2)
horn+=0.013*(np.abs(np.sin(19*run))**0.5-0.8)*np.clip((2.1-run)/1.2,0,1)
S=[f.chain(*curve([(-0.1,0.3,0.25),(-0.42,0.5,0.42),(-0.85,0.58,0.57),(-1.22,0.76,0.62)],[.085,.07,.045,TIP]),k=.02)]
# Bờm gai quanh gáy và má, hai tầng
for a,x,L,r in [(10,-0.28,.6,.05),(40,-0.33,.62,.055),(66,-0.28,.8,.066),(86,-0.2,.95,.072),(106,-0.14,.8,.066),(126,-0.1,.64,.056),(146,-0.08,.46,.045),(76,.0,.52,.045),(97,.04,.5,.045),(117,.06,.42,.04)]:
    t=math.radians(a); c,s=math.cos(t),math.sin(t); R=.3
    S.append(spike(f,(x,.06+R*c,R*s),(x-L*.88,.06+(R+L*.42)*c-(.02 if a>90 else 0),(R+L*.46)*s),r,curl=(0,-.05*c,-.05*s)))
for i,(x,y,z) in enumerate([(0.4,0.36,0.22),(0.22,0.42,0.3),(0.04,0.48,0.37)]): S.append(spike(f,(x,y,z),(x-.28-.06*i,y+.17+.03*i,z+.08),.036+.006*i,curl=(0,-.02,0)))
for x,y,L in [(1.04,.2,.3),(.87,.19,.17),(.72,.2,.15),(.57,.23,.16),(.42,.28,.18),(.26,.35,.22)]: S.append(spike(f,(x,y,0),(x-L*.95,y+L*.8,0),.036,curl=(0,-.02,0),n=4))
for i in range(3): S.append(spike(f,(0.16-i*.14,-0.07+.03*i,.36+.035*i),(-.12-i*.17,-.2+.04*i,.52+.05*i),.036,curl=(0,-.02,0)))
sp=S[0]
for q in S[1:]: sp=np.minimum(sp,q)
hard=np.minimum(horn,sp)
allh=smin(flesh,hard,0.022)
def nor(field,F,V):
    e=field.h*1.1; n=np.stack([field.sample(V+np.eye(3)[i]*e,F)-field.sample(V-np.eye(3)[i]*e,F) for i in range(3)],1); return n/np.maximum(1e-6,np.linalg.norm(n,axis=1,keepdims=True))
# Khe tối: đi ra ngoài theo pháp tuyến mà vẫn gần mặt khác thì là khe.
def cavity(field,F,V,N):
    o=np.ones(len(V))
    for r,w in ((.03,.35),(.07,.4),(.14,.35)): o-=w*np.clip(1-field.sample(V+N*r,F)/r,0,1)
    return np.clip(o,0,1)
parts=[]
def finish(name,field,F,n,paint):
    V,Q=nets(F,field.lo,field.h); o=mesh(name+'_cao',V,Q)
    # Mảnh vụn rời ở chót gai thì bỏ
    import bmesh
    b=bmesh.new(); b.from_mesh(o.data); seen=set(); groups=[]
    for v in b.verts:
        if v in seen: continue
        g=[v]; seen.add(v)
        for x in g:
            for e in x.link_edges:
                y=e.other_vert(x)
                if y not in seen: seen.add(y); g.append(y)
        groups.append(g)
    big=max(map(len,groups)); bmesh.ops.delete(b,geom=[v for g in groups if len(g)<big*.05 for v in g],context='VERTS'); b.to_mesh(o.data); b.free()
    m=o.modifiers.new('d','DECIMATE'); m.ratio=n/(len(o.data.polygons)*2)
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.name=name
    bpy.data.objects.remove(o)
    P=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',P); P=P.reshape(-1,3)
    N=nor(field,F,P); C=np.concatenate([paint(P,N),np.ones((len(P),1))],1).astype(np.float32); C[:,0]=cavity(field,F,P,N)
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    c=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); c.data.foreach_set('color',C.ravel())
    me.color_attributes.active_color=c; me.color_attributes.render_color_index=0
    me.shade_smooth(); me.normals_split_custom_set_from_vertices(N)
    q=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(q); parts.append(q)
    print(name,len(me.polygons),'tam giác',len(P),'đỉnh',round(time.time()-T)); return q
def dau(P,N):
    hs=np.clip((f.sample(P,flesh)-f.sample(P,hard))/0.03+0.35,0,1)
    m=((P[:,1]<-0.085)&(N[:,1]<-0.55)&(P[:,0]>0.05)&(np.abs(P[:,2])<0.2)).astype(float)
    return np.stack([hs*0,hs*(1-m),m],1)
head=finish('dau',f,allh,14500,dau)
# ---------- Hàm dưới ----------
j=Field((-0.8,-0.85,-0.75),(1.25,0.2,0.75),H)
r=j.chain([(-0.06,-0.14,0.3),(0.3,-0.2,0.24),(0.7,-0.215,0.155),(1.0,-0.2,0.0)],[.075,.07,.06,.065])
r=smin(r,j.ell((0.5,-0.235,0),(0.55,0.065,0.2)),0.05)
r=smin(r,j.chain([(1.0,-0.15,0.0),(0.94,-0.15,0.12),(0.6,-0.145,0.175),(0.25,-0.13,0.255),(-0.05,-0.1,0.35)],[.036,.036,.032,.032,.03]),0.02)
r-=0.012*np.clip((-0.2-j.Y)/0.05,0,1)*np.maximum(0,np.sin((j.X+0.4*j.AZ)*34))
fr=smax(r,-(j.ell((0.52,-0.12,0),(0.47,0.075,0.13))),0.025)
S=[spike(j,(1.0,-0.23,0),(0.8,-0.6,0),.06,curl=(.06,-.02,0)),spike(j,(0.86,-0.25,0.05),(0.6,-0.5,.12),.042,curl=(.03,-.02,0))]
for x,z,L in [(0.72,.12,.3),(0.54,.165,.34),(0.34,.21,.4),(0.14,.27,.46),(-0.04,.32,.52)]: S.append(spike(j,(x,-.23,z),(x-L*.9,-.23-L*.45,z+L*.38),.044,curl=(0,-.03,0)))
sj=S[0]
for q in S[1:]: sj=np.minimum(sj,q)
r=smin(fr,sj,0.022)
def ham(P,N):
    h=np.clip((j.sample(P,fr)-j.sample(P,sj))/0.03+0.35,0,1)
    m=((N[:,1]>0.35)&(np.abs(P[:,2])<0.15)&(P[:,0]>0.05)&(P[:,0]<0.93)&(P[:,1]>-.25)).astype(float)
    return np.stack([h*0,h*(1-m),m],1)
jaw=finish('ham',j,r,4200,ham)
# ---------- Tay gác lên cát: gốc ở vai, x ra trước, y lên, z ra ngoài; mặt cát ở y = -0.27 ----------
def paw(l,g,wrist,G,fingers,k=.035):
    claw=None
    for ax,az,L in fingers:
        s=np.array(wrist,float); t=np.array([ax,G+.055,az]); m=(s+t)/2+np.array([0,.09,0])
        g=smin(g,l.chain([s,m,t],[.078,.07,.06],mirror=False,k=.03),k)
        g=smin(g,l.ell(tuple(m+np.array([0,.03,0])),(.075,.055,.065),mirror=False),.02)
        u=(t-s)*np.array([1,0,1]); u/=np.linalg.norm(u)
        c=l.chain([t+[0,.02,0],t+u*.12*L+[0,.07,0],t+u*.26*L+[0,.035,0],t+u*.36*L+[0,-.045,0]],[.052,.045,.028,TIP],mirror=False,k=.02)
        claw=c if claw is None else np.minimum(claw,c)
    return g,claw
G=-0.27
l=Field((-0.95,-0.36,-0.35),(2.0,0.5,1.35),H*1.05)
g=l.chain([(0.05,0.02,0.0),(-0.2,0.02,0.28),(-0.36,-0.06,0.5)],[.27,.2,.13],mirror=False,k=.1)
g=smin(g,l.chain([(-0.36,-0.06,0.5),(0.1,-0.07,0.6),(0.62,-0.13,0.6),(0.92,-0.14,0.56)],[.13,.145,.1,.09],mirror=False,k=.07),0.05)
g=smin(g,l.ell((1.02,-0.16,0.54),(0.17,0.09,0.16),mirror=False),0.045)
# Bắp tay cuộn, gân dọc cẳng
g=smin(g,l.chain([(-0.3,0.03,0.5),(0.12,0.05,0.62),(0.55,-0.05,0.6)],[.05,.07,.03],mirror=False,k=.03),0.03)
g,claw=paw(l,g,(1.02,-0.14,0.54),G,[(1.36,0.24,1.0),(1.47,0.47,1.12),(1.44,0.72,1.08),(1.22,0.92,0.9)])
for p,q,rr in [((-0.36,-.04,.5),(-0.86,.14,.62),.065),((-.12,.06,.62),(-.5,.3,.8),.048),((.14,.05,.66),(-.18,.26,.86),.042),((.4,.0,.66),(.12,.18,.84),.034)]:
    c=l.chain([p,(np.array(p)+q)/2+[0,.03,0],q],[rr,rr*.7,TIP],mirror=False,k=.02); claw=np.minimum(claw,c)
A=smin(g,claw,0.018)
def tay(P,N):
    h=np.clip((l.sample(P,g)-l.sample(P,claw))/0.02+0.4,0,1); return np.stack([h*0,h,h*0],1)
arm=finish('tay',l,A,4000,tay)
if DRAFT:
    sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sc.display.shading.light='STUDIO'; sc.display.shading.show_cavity=True; sc.display.shading.color_type='VERTEX'
    sc.render.resolution_x=1000; sc.render.resolution_y=700; arm.location=(0.4,3.4,0)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'
    for n,(eye,at,sz) in {'ngang':((0,.3,6),(-.45,.4,0),3.8),'cheo':((3.2,2.6,4.5),(-.3,.3,0),3.6),'truoc':((6,1.4,1.6),(0,.4,0),3),'tay':((3.2,6,4.5),(1.0,3.4,.4),3)}.items():
        e,a=Vector(eye),Vector(at); z=(e-a).normalized(); x=Vector((0,1,0)).cross(z).normalized(); y=z.cross(x)
        cam.matrix_world=Matrix(((x.x,y.x,z.x,e.x),(x.y,y.y,z.y,e.y),(x.z,y.z,z.z,e.z),(0,0,0,1))); cam.data.ortho_scale=sz
        sc.render.filepath=os.path.join(OUT,'nhap3_'+n+'.png'); bpy.ops.render.render(write_still=True)
    print('nháp',time.time()-T); sys.exit(0)
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'rong3.glb'),use_selection=True,export_yup=False,export_materials='NONE',export_texcoords=False,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_tangents=False)
print('xong',time.time()-T)
