"""Nền chung của bản mẫu Tết: vật liệu, nạp mẫu v2, đặt vật. Mét, Z lên, mặt tiền -Y; toạ độ đặt theo game (x, y cao, z về phía người xem)."""
import bpy,sys,os,math,random,json,numpy as np
D=os.path.dirname(os.path.abspath(__file__)); G=os.path.abspath(D+'/../../..'); CL=G+'/art/source/v2/chat-lieu/'
sys.path[:0]=[D,G+'/art/source/v2/dung']
bpy.ops.wm.read_factory_settings(use_empty=True)
from dung import *
sc=bpy.context.scene; TAU=math.tau; PI=math.pi; sin,cos=math.sin,math.cos

def anh_np(ten,a,mau=True):
    h,w=a.shape[:2]; im=bpy.data.images.new(ten,w,h,float_buffer=not mau); b=np.ones((h,w,4),np.float32); b[...,:3]=a if a.ndim==3 else a[...,None]
    if not mau: im.colorspace_settings.name='Non-Color'
    im.pixels.foreach_set(b.ravel()); im.pack(); return im
def anh(f,mau=True):
    im=bpy.data.images.load(f if os.path.isabs(f) else CL+f+'.webp',check_existing=True)
    if not mau: im.colorspace_settings.name='Non-Color'
    return im
def ngoi_vay(n=768,k=8):
    """Ngói mũi hài: mỗi viên một mảnh bầu dưới, viên trên đè viên dưới."""
    rd=np.random.default_rng(5); r=rd.random((k,k)); y,x=np.mgrid[0:n,0:n]/n*k; cao=np.zeros((n,n)); ton=np.ones((n,n)); xong=np.zeros((n,n),bool)
    for d in(2,1,0,-1):
        hang=np.floor(y)+d; dy=hang+1-y; cx=np.floor(x+(hang%2)*.5)+.5-(hang%2)*.5; dx=x-cx
        o=(dy>=0)&((dy<1.45)|((dx/.5)**2+((dy-1.45)/.55)**2<1))&(np.abs(dx)<.49)&~xong
        c=np.clip(dy/2,0,1); cao[o]=(.25+.75*c*(1-1.2*np.abs(dx)**2.4))[o]; t=.68+.5*r[(hang%k).astype(int),(np.floor(cx+.25)%k).astype(int)]; mep=np.clip((2-dy)*2.2,.35,1)*np.clip((.5-np.abs(dx))*9,.4,1); ton[o]=(t*(.62+.38*c)*mep)[o]; xong|=o
    ton[~xong]=.2; return ton,cao
_t,_c=ngoi_vay(); NG_D=anh_np('ngoivay',np.clip(_t*.8,0,1)); NG_H=anh_np('ngoivay_h',_c,False); NG_TB=float(np.mean((_t*.8)**2.2))

DEM='dem' in sys.argv
VLP={}
def vl(ten,mau=(1,1,1),nham=.6,kim=0,anhd=None,nor=None,lap=1,tb=None,sang=0,mausang=None,cao=None,kcao=.3,vc=True,them=None,phu=0,mo=0):
    VLP[ten]=dict(mau=tuple(mau)[:3],nham=nham,kim=kim,sang=sang,vc=vc,ms=mausang,co_tb=bool(tb))
    m=bpy.data.materials.new(ten); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=next(n for n in N if n.type=='BSDF_PRINCIPLED'); I=b.inputs
    I['Roughness'].default_value=nham; I['Metallic'].default_value=kim; ra=None
    if phu: I['Coat Weight'].default_value=phu
    def nhan(a,c):
        v=N.new('ShaderNodeVectorMath'); v.operation='MULTIPLY'
        for i,z in enumerate((a,c)):
            if hasattr(z,'links'): L.new(z,v.inputs[i])
            else: v.inputs[i].default_value=tuple(z)[:3]
        return v.outputs[0]
    if vc: c=N.new('ShaderNodeVertexColor'); ra=c.outputs[0]
    if anhd or nor or cao:
        u=N.new('ShaderNodeUVMap'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(lap,lap,1); L.new(u.outputs[0],mp.inputs[0])
        def tx(im): t=N.new('ShaderNodeTexImage'); t.image=im; L.new(mp.outputs[0],t.inputs[0]); return t.outputs[0]
        if anhd:
            t=tx(anhd if not isinstance(anhd,str) else anh(anhd)); ra=nhan(t,ra) if ra else t
            if tb: ra=nhan(ra,tuple(1/x for x in tb))
        if nor: n=N.new('ShaderNodeNormalMap'); n.inputs[0].default_value=kcao*3; L.new(tx(anh(nor,False)),n.inputs[1]); L.new(n.outputs[0],I['Normal'])
        if cao: n=N.new('ShaderNodeBump'); n.inputs['Strength'].default_value=kcao; n.inputs['Distance'].default_value=.05; L.new(tx(cao),n.inputs['Height']); L.new(n.outputs[0],I['Normal'])
    if tuple(mau)!=(1,1,1): ra=nhan(ra,mau) if ra else None
    if ra: L.new(ra,I['Base Color'])
    else: I['Base Color'].default_value=(*mau,1)
    if sang:
        I['Emission Strength'].default_value=sang
        if mausang: I['Emission Color'].default_value=(*mausang,1)
        elif ra: L.new(ra,I['Emission Color'])
        else: I['Emission Color'].default_value=(*mau,1)
    if mo: I['Subsurface Weight'].default_value=0
    return m
ko=1 if DEM else 0
AM=hx('#FFB45A')
vl('vua',anhd='vua_d',nor='vua_n',lap=.3,tb=(.417,.373,.358),nham=.92)
vl('ngoi',(1.5,1.5,1.5),anhd='ngoi_d',nor='ngoi_n',lap=.42,nham=.78); vl('ngoi1',nham=.8)
vl('vayngoi',anhd=NG_D,cao=NG_H,kcao=1,lap=.3,tb=(NG_TB,)*3,nham=.72)
vl('go',anhd='go_d',nor='go_n',lap=.5,tb=(.079,.055,.04),nham=.6)
vl('ton',anhd='ton_d',nor='ton_n',lap=.45,tb=(.098,.097,.081),nham=.55,kim=.25)
vl('betong',anhd='betong_d',nor='betong_n',lap=.25,tb=(.273,.241,.162),nham=.93)
vl('da',(2.3,2.3,2.3),anhd='da_d',nor='da_n',lap=.4,nham=.9)
vl('la',anhd='la_d',nor='la_n',lap=.3,tb=(.354,.259,.147),nham=1); vl('dua',anhd='dua_d',lap=1.2,tb=(.351,.297,.235),nham=.95)
vl('kinh',hx('#223540'),nham=.08,kim=.3,vc=False,sang=.5+1.6*ko,mausang=hx('#FFA64A')); vl('den',hx('#4A3D2A'),nham=.2,vc=False,sang=3+6*ko,mausang=AM)
vl('son',nham=.5); vl('sonmai',nham=.22,phu=.6); vl('kim',nham=.3,kim=.85); vl('xe',nham=.2,kim=.15); vl('vai',nham=.9); vl('nuocxanh',nham=.05,sang=.4); vl('vang',nham=.27,kim=1); vl('dong',nham=.38,kim=.95)
vl('dendo',nham=.3,sang=.5); vl('denxanh',nham=.3,sang=.5); vl('cay',nham=.6); vl('hoa',nham=.75); vl('sang',nham=.6,sang=2.2+1.2*ko); vl('sangam',vc=False,mau=AM,sang=2.2+2.5*ko); vl('longden',nham=.6,sang=.9+2.2*ko); vl('mat',nham=.05,phu=1); vl('da_ng',nham=.55)

def nap(f):
    a=set(bpy.data.objects); cu=set(bpy.data.materials); bpy.ops.import_scene.gltf(filepath=f); R={}
    for o in [o for o in bpy.data.objects if o not in a]:
        if o.type=='MESH':
            M=o.matrix_world.copy(); M.translation=(0,0,0); o.parent=None; o.matrix_world=Matrix(); o.data.transform(M)
            for i,m in enumerate(o.data.materials):
                g=m.name.split('.')[0]
                if g in bpy.data.materials and bpy.data.materials[g] in cu: o.data.materials[i]=bpy.data.materials[g]
            if o.data.color_attributes: o.data.color_attributes.render_color_index=0
            R[o.name.split('.')[0]]=[o.data]
        bpy.data.objects.remove(o)
    return R
def vat(s,chia=0): o=s.ra_vat('v',chia,False); m=o.data; bpy.data.objects.remove(o); return m
def dat(mau,x,y,z,xoay=0,k=1,nghieng=None,ten='o'):
    """Đặt mẫu (danh sách data) ở toạ độ game."""
    ra=[]
    for d in(mau if isinstance(mau,(list,tuple)) else [mau]):
        o=bpy.data.objects.new(ten,d); o.location=(x,-z,y); o.rotation_euler=(*(nghieng or (0,0)),xoay); o.scale=(k,k,k) if not hasattr(k,'__len__') else k; sc.collection.objects.link(o); ra.append(o)
    return ra
def dai(s,P,w,h,mat,c,smooth=False):
    """Thanh tiết diện chữ nhật chạy theo đường."""
    P=[Vector(p) for p in P]; v=[]; n=len(P)
    for i,p in enumerate(P):
        t=(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized(); q=t.cross(Vector((0,0,1))); q=q.normalized() if q.length>1e-4 else Vector((1,0,0)); u=q.cross(t); a=(w[i] if hasattr(w,'__len__') else w)/2; b=h[i] if hasattr(h,'__len__') else h
        v+=[p-q*a,p+q*a,p+q*a+u*b,p-q*a+u*b]
    f=[(i*4+k,i*4+(k+1)%4,i*4+4+(k+1)%4,i*4+4+k) for i in range(n-1) for k in range(4)]+[(0,3,2,1),(n*4-4,n*4-3,n*4-2,n*4-1)]
    s.them(v,f,mat,c,smooth)
def phang(s,pts,mat,c): s.them(pts,[tuple(range(len(pts)))],mat,c)
def long(ten,goc,huong,dai_,mat,ru=.5,day=.006,n=5,seed=0,xoan=.15):
    """Lông thật (Curves): gốc, hướng, độ dài từng sợi, rủ theo trọng lực."""
    rd=np.random.default_rng(seed); g=np.asarray(goc,np.float32); h=np.asarray(huong,np.float32); m=len(g); L=np.broadcast_to(np.asarray(dai_,np.float32),(m,))*(.7+.6*rd.random(m)); h=h+rd.normal(0,xoan,(m,3)); h/=np.linalg.norm(h,axis=1,keepdims=True)+1e-6
    c=bpy.data.hair_curves.new(ten); c.add_curves([n]*m); t=np.linspace(0,1,n)[None,:,None]; P=g[:,None]+h[:,None]*t*L[:,None,None]+np.array([0,0,-1])*(t**2)*L[:,None,None]*ru+rd.normal(0,.03,(m,1,3))*t**2*L[:,None,None]
    A=c.attributes.get('position') or c.attributes.new('position','FLOAT_VECTOR','POINT'); A.data.foreach_set('vector',P.astype(np.float32).ravel())
    r=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT'); r.data.foreach_set('value',np.tile(day*np.array([1,1,.9,.7,.25] if n==5 else np.linspace(1,.2,n)),m).astype(np.float32)); c.materials.append(mat); return c
