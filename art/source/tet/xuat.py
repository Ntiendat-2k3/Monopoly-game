"""Xuất mẫu map Tết: blender -b -P art/source/tet/xuat.py -- <nhóm>, nhóm là dinh, nha, cay, lan, hoi, ngay, v2.
Ghi art/export/tet/<nhóm>.bin và .json; goi.mjs giảm tam giác rồi gói cho web."""
import sys,os,struct; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import builtins
from chung import *
import chung
A=sys.argv[sys.argv.index('--')+1:]; NHOM=A[0]
# ---- Hạ số cạnh theo Q
Q=[1.0]; _cau,_ong,_day,_tien,_luoi=Xay.cau,Xay.ong,Xay.day,Xay.tien,Xay.luoi
f=lambda n,lo:max(lo,int(round(n*Q[0])))
def cau_(s,x,y,z,r,mat,c,seg=(8,6),k=(1,1,1),nhieu=0,seed=0): _cau(s,x,y,z,r,mat,c,(4,2) if mat in('hoa','mat') and r<.12 and NHOM=='cay' else (4,3) if r<.12 and Q[0]<.7 else (f(seg[0],5),f(seg[1],4 if r>.05 else 3)),k,nhieu,seed)
Xay.cau=cau_
Xay.ong=lambda s,p,q,r0,r1,n,mat,c,nap=True,smooth=True:_ong(s,p,q,r0,r1,f(n,3 if n<6 else 5),mat,c,nap and Q[0]>=.8,smooth)
_dm=[0]
def day_(s,pts,rs,n,mat,c):
    if n==4 and len(pts)==5 and mat=='go': pts=pts[::2]; rs=rs[::2]
    if not hasattr(rs,'__len__') and rs<.0125 and Q[0]<.95:
        _dm[0]+=1
        if _dm[0]%2: return
        rs*=1.5
    _day(s,pts,rs,f(n,3),mat,c)
Xay.day=day_
Xay.tien=lambda s,x,y,z,prof,n,mat,c,smooth=True,mau=None:_tien(s,x,y,z,prof,f(n,6),mat,c,smooth,mau)
import dinh as DI,cay,lan as LA,hoi as HI,ngay as NG_
def _la(s,rd,P,to,mau):
    n=len(P); b=LAK[0]; P=P[::b]; k0=to*b**.5*.92
    for p in P:
        n=Vector((rd.gauss(0,1),rd.gauss(0,1),rd.gauss(.5,.8))).normalized(); u=n.orthogonal().normalized(); a=rd.random()*TAU; w=n.cross(u); e=u*cos(a)+w*sin(a); t=n.cross(e); k=k0*rd.uniform(.7,1.2); b=len(s.v); s.v+=[tuple(x) for x in(p,p+e*k*.5+t*k*.27,p+e*k,p+e*k*.5-t*k*.27)]; s.f.append((b,b+1,b+2,b+3)); s.m.append('cay'); s.c.append(hx(rd.choice(mau))); s.sm.append(False)
def _hoa(s,rd,dau,so,to,mau,la=0,mla='#6fae3c',toa=.22):
    so=so//7; to*=2.3
    for i in range(so):
        p,_=rd.choice(dau); q=p+Vector((rd.gauss(0,toa),rd.gauss(0,toa),rd.gauss(0,toa))); n=Vector((rd.gauss(0,1),rd.gauss(0,1),rd.gauss(.4,1))).normalized(); u=n.orthogonal().normalized(); w=n.cross(u); k=to*rd.uniform(.7,1.25); c=hx(rd.choice(mau)); a0=rd.random()*TAU; b=len(s.v); s.v.append(tuple(q))
        for j in range(5): a=a0+j*TAU/5; s.v+=[tuple(q+(u*cos(a+d)+w*sin(a+d))*k*r+n*k*.28) for d,r in((-.42,.9),(.42,.9))]
        for j in range(5): s.f.append((b,b+1+2*j,b+2+2*j)); s.m.append('hoa'); s.c.append(c); s.sm.append(False)
        s.f.append((b+1,b+4,b+7)) ; s.m.append('hoa'); s.c.append(hx('#ffd84a')); s.sm.append(False); s.f.pop(); s.m.pop(); s.c.pop(); s.sm.pop()
    _la(s,rd,[rd.choice(dau)[0]+Vector((rd.gauss(0,toa),rd.gauss(0,toa),rd.gauss(0,toa))) for _ in range(la)],to*1.1,[mla,'#86c04a','#5a9a34'])
LAK=[1]; cay._la=_la; cay._hoa=_hoa
# ---- Lông thành dải mỏng
SOI_=[2600]
def long_dai(ten,goc,huong,dai_,mat,ru=.5,day=.006,n=5,seed=0,xoan=.15):
    rd=np.random.default_rng(seed); g=np.asarray(goc,float); h=np.asarray(huong,float); m=len(g); L=np.broadcast_to(np.asarray(dai_,float),(m,)); k=max(60,int(m*LONG[0])); i=rd.permutation(m)[:k]; g,h,L=g[i],h[i],L[i]*(.8+.5*rd.random(len(i))); h=h/(np.linalg.norm(h,axis=1,keepdims=True)+1e-6)+rd.normal(0,xoan,(len(i),3)); h/=np.linalg.norm(h,axis=1,keepdims=True)+1e-6; m=len(i)
    q=np.cross(h,rd.normal(0,1,(m,3))); q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-6; w=(L*.17+.012)[:,None]; P=[]
    for t,r in((0,1),(.5,.8),(1,.06)):
        c=g+h*t*L[:,None]+np.array([0,0,-1])*(t*t*L*ru)[:,None]; P+=[c-q*w*r/2,c+q*w*r/2]
    V=np.stack(P,1).reshape(-1,3); F=[(6*j+a,6*j+b,6*j+c,6*j+d) for j in range(m) for a,b,c,d in((0,1,3,2),(2,3,5,4))]
    me=bpy.data.meshes.new(ten); me.from_pydata(V.tolist(),[],F); me.materials.append(mat)
    c=me.color_attributes.new('Mau','FLOAT_COLOR','POINT'); s_=np.tile([.42,.42,.85,.85,1.12,1.12],m)*np.repeat(.86+.28*rd.random(m),6); c.data.foreach_set('color',np.repeat(s_,4)); 
    # Pháp tuyến theo hướng lông để khối lông tròn đều
    N=np.repeat(h*.8+np.array([0,0,.35]),6,axis=0); N/=np.linalg.norm(N,axis=1,keepdims=True); NRM[me.name]=N; return me
LONG=[.065]; NRM={}; LA.long=long_dai
# ---- Cây đèn đường gang đúc: thân có khía, ba tay cuộn, chụp sáu mặt, giá cờ ngả vào giữa (hướng +X)
CO=dict(goc=(.1,0,4.35),dau=(2.55,0,6.75))
def cot_den():
    s=Xay(); G='#1d3b34'; V='#d9a441'
    s.tien(0,0,0,[(.52,0),(.52,.16),(.44,.22),(.44,.34),(.36,.42)],8,'kim',G,False); s.tien(0,0,.42,[(.34,0),(.3,.5),(.2,.78),(.25,.86),(.25,.94),(.15,1.02)],12,'kim',G)
    for a in range(8): e=a*TAU/8; s.day([(.33*cos(e),.33*sin(e),.46),(.3*cos(e),.3*sin(e),.9),(.2*cos(e),.2*sin(e),1.18)],[.035,.03,.015],4,'kim',V if a%2 else G)
    s.tien(0,0,1.4,[(.13,0),(.085,4.5)],10,'kim',G); 
    for z,r in((1.44,.17),(3.1,.14),(4.35,.15),(5.7,.14)): s.tien(0,0,z,[(r*.8,-.07),(r,-.03),(r,.05),(r*.75,.1)],10,'vang',V)
    # Vòng hoa và ruy băng Tết quanh thân
    rd=random.Random(4)
    for i in range(26): a=i*2.4; s.cau(.2*cos(a),.2*sin(a),2.35+.045*(i%9),.075,'hoa',rd.choice(['#ff5f95','#ffc81e','#ff83ad','#f0303a']),(5,4))
    def chup(x,y,z,k=1):
        s.vao(x,y,z,0,k); s.tien(0,0,-.1,[(.03,-.12),(.1,-.05),(.2,.0),(.24,.06)],6,'kim',G,False); s.tien(0,0,-.04,[(.21,0),(.34,.62)],6,'longden','#ffd9a0',False); s.tien(0,0,.58,[(.4,0),(.42,.06),(.2,.26),(.08,.34),(.08,.42),(.0,.56)],6,'kim',G,False)
        for a in range(6): e=(a)*TAU/6; s.ong((.215*cos(e),.215*sin(e),-.04),(.345*cos(e),.345*sin(e),.6),.022,.022,4,'kim',G,False)
        s.cau(0,0,.22,.13,'sang','#ffe9bd',(8,6)); s.ra()
    chup(0,0,6.15,1.12); s.tien(0,0,5.88,[(.09,0),(.14,.06),(.05,.18)],8,'vang',V)
    for y in(-1,1):
        P=[(0,y*.08,5.0),(0,y*.45,4.92),(0,y*.85,5.1),(0,y*.98,5.42),(0,y*.98,5.5)]; s.day(P,[.055,.05,.045,.04,.04],6,'kim',G); s.day([(0,y*.12,4.62),(0,y*.4,4.55),(0,y*.62,4.72),(0,y*.5,4.9),(0,y*.36,4.8)],[.035,.035,.03,.025,.01],5,'vang',V); chup(0,y*.98,5.62,.8)
        DI.longden(s,0,y*.78,4.2,.3,'#e0201a') ; s.ong((0,y*.78,4.75),(0,y*.78,5.06),.012,.012,4,'son','#3a2a1a')
    # Giá cờ: ống nghiêng vào giữa, tay chống
    a,b=Vector(CO['goc']),Vector(CO['dau']); s.ong(a-(b-a)*.04,b,.045,.03,6,'son','#c9a06a'); s.cau(*(b+(b-a).normalized()*.05),.075,'vang','#ffcf5a',(7,5)); s.ong((.06,0,5.25),a.lerp(b,.34),.022,.022,4,'kim',G); s.ong(a-(b-a)*.05,a.lerp(b,.07),.075,.075,8,'vang',V)
    return [vat(s)]
def long_treo(c='#e0201a'): s=Xay(); DI.longden(s,0,0,0,.42,c); return [vat(s)]
def hoa_dang(c): s=Xay(); s.cau(0,0,.1,.13,'sang','#ffcf7a',(7,5),(1,1,1.2)); [s.luoi([[((.13+.16*t)*cos(a+q*(1-t*.8)),(.13+.16*t)*sin(a+q*(1-t*.8)),.02+.2*t) for q in(-.32,0,.32)] for t in(0,.5,1)],'longden',c) for a in np.arange(8)*TAU/8]; return [vat(s)]
def lu():
    rd=random.Random(3); s=Xay(); [s.day([(.5*cos(a),.5*sin(a),0),(.62*cos(a),.62*sin(a),.35),(.5*cos(a),.5*sin(a),.75)],[.09,.12,.14],8,'dong','#b8803a') for a in(PI/2,PI/2+TAU/3,PI/2+2*TAU/3)]; s.tien(0,0,.6,[(.02,0),(.6,.08),(.82,.4),(.8,.75),(.66,.95),(.78,1.05),(.78,1.13),(.66,1.13),(.6,1.0),(.02,1.0)],20,'dong','#b8803a')
    for a in(-1,1): s.day([(a*.75,0,1.3),(a*1.05,0,1.45),(a*1.08,0,1.9),(a*.9,0,2.05)],[.08,.08,.08,.06],6,'dong','#c89040')
    for i in range(12): a=rd.random()*TAU; r=.45*rd.random(); s.ong((r*cos(a),r*sin(a),1.55),(r*cos(a)*1.15,r*sin(a)*1.15,2.35+rd.random()*.3),.02,.016,4,'son','#c8201a')
    return [vat(s)]
def nha_nho(k):
    """Nhà dãy sau: chỉ khối tường, cửa sổ, mái."""
    s=Xay(); w=4.6; d=8; T=DI.TUONG[k%6]; h=5.9 if k%3 else 8.4; R=1.9; f=-d/2; s.hop(0,0,0,w,d,h,'vua',T); C=DI.CHOP[k%5]
    for a,l in((-1,False),(1,True)): s.luoi([[(x,a*(d/2+.45)*(1-t),h-.12+R*t) for x in(-w/2+.1,w/2-.1)] for t in np.linspace(0,1,3)],'ngoi','#8a6048',False,lat=l)
    for a in(-1,1): s.them([(a*w/2,-d/2-.3,h-.1),(a*w/2,d/2+.3,h-.1),(a*w/2,.35,h+R+.3),(a*w/2,-.35,h+R+.3),(a*(w/2-.22),-d/2-.3,h-.1),(a*(w/2-.22),d/2+.3,h-.1),(a*(w/2-.22),.35,h+R+.3),(a*(w/2-.22),-.35,h+R+.3)],[(0,1,2,3),(4,7,6,5)],'vua',T); [dai(s,[(a*(w/2-.1),q*(-d/2-.32),h-.16),(a*(w/2-.1),q*-.3,h+R+.24)],.3,.2,'vua','#e9dcc0') for q in(1,-1)]
    for t in range(1 if h<7 else 2):
        for i in range(3): 
            for q in(1,-1): x=(i-1)*1.42; s.hop(x,q*(f-.01),3.5+t*2.7,.62,.06,1.7,'kinh','#ffffff'); [s.hop(x+a*.5,q*(f-.05),3.5+t*2.7,.3,.06,1.7,'go',C) for a in(-1,1)]
    return [vat(s)]
def mam_ngu_qua():
    s=Xay(); s.tien(0,0,0,[(.3,0),(.12,.15),(.12,.5),(.7,.6),(.75,.68),(.02,.68)],14,'sonmai','#b3160f'); 
    for x,y,z,r,c in((-.3,-.1,.95,.3,'#6fae3c'),(.28,-.15,.93,.28,'#ff9a1c'),(0,.2,1.0,.32,'#e8c23a'),(.05,-.3,.9,.2,'#d8301a'),(0,0,1.35,.3,'#8ac04a')): s.cau(x,y,z,r,'mat',c,(9,7))
    return [vat(s)]
# ---- Chuyển lưới Blender sang mảng nén
MAU_VA={'vayngoi':1,'ngoi':2,'cay':3,'hoa':3,'kinh':4,'sangam':5,'longden':5,'sang':5,'den':5,'gach':6}
CHINH=dict(ngoi=.8,da=1.15,co=.5)
def mang(ds):
    P=[];NN=[];C=[];X=[];U=[];I=[]; b=0
    for me in ds:
        me.calc_loop_triangles(); nt=len(me.loop_triangles); L=np.empty(nt*3,np.int32); me.loop_triangles.foreach_get('loops',L); MI=np.empty(nt,np.int32); me.loop_triangles.foreach_get('material_index',MI); nl=len(me.loops); VI=np.empty(nl,np.int32); me.loops.foreach_get('vertex_index',VI); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
        if me.name in NRM: n=NRM[me.name][VI]
        else: n=np.empty(nl*3,np.float32); me.corner_normals.foreach_get('vector',n); n=n.reshape(-1,3)
        ca=me.color_attributes; c=np.ones((nl,4),np.float32)
        if ca:
            a=ca[0]; t=np.empty(len(a.data)*4,np.float32); a.data.foreach_get('color',t); t=t.reshape(-1,4); c=t if a.domain=='CORNER' else t[VI]
        uv=np.zeros((nl,2),np.float32)
        if me.uv_layers: t=np.empty(nl*2,np.float32); me.uv_layers[0].data.foreach_get('uv',t); uv=t.reshape(-1,2)
        mi=np.repeat(MI,3); rgb=c[L,:3].copy(); ex=np.zeros((len(L),4),np.float32)
        for k,m in enumerate(me.materials):
            ten=m.name.split('.')[0]; p=chung.VLP.get(ten); o=mi==k
            if not o.any(): continue
            if p is None: print('? vat lieu',ten); p=dict(mau=(1,1,1),nham=.7,kim=0,sang=0,vc=True,ms=None,co_tb=True)
            q=np.array(p['mau'] if (p['co_tb'] or not p['vc'] or ten.startswith('long_')) else (CHINH.get(ten,1),)*3)
            rgb[o]=(rgb[o] if p['vc'] or ten.startswith('long_') else 1)*q
            if ten in('sangam','kinh','den') : rgb[o]=np.array(hx('#ffb35e') if ten!='kinh' else hx('#3a4f5c'))
            ex[o]=(p['nham'],min(p['kim'],.9),{'sangam':.85,'sang':1,'longden':.75,'den':1,'kinh':.6,'dendo':.4,'denxanh':.4}.get(ten,0),9 if ten.startswith('long_') else MAU_VA.get(ten,0))
        P.append(co[VI[L]]); NN.append(n[L]); C.append(rgb); X.append(ex); U.append(uv[L])
    P,NN,C,X,U=[np.concatenate(z) for z in(P,NN,C,X,U)]; P=P[:,[0,2,1]]*[1,1,-1]; NN=NN[:,[0,2,1]]*[1,1,-1]; lo,hi=P.min(0),P.max(0); k=float(np.abs(P).max())/32000
    B=np.zeros(len(P),np.dtype([('p','<i2',4),('n','i1',4),('c','u1',4),('x','u1',4),('u','<i2',2)])); B['p'][:,:3]=np.round(P/k); B['n'][:,:3]=np.round(NN*127); B['c'][:,:3]=np.clip(np.sqrt(np.clip(C,0,1))*255,0,255); B['c'][:,3]=X[:,0]*255; B['x'][:,0]=X[:,1]*255; B['x'][:,1]=X[:,2]*255; B['x'][:,2]=X[:,3]; co_uv=np.isin(X[:,3],(1,2,6)); B['u'][co_uv]=np.clip(U[co_uv]*256,-32767,32767)
    v,ix=np.unique(B.view('V24').ravel(),return_inverse=True); return v.tobytes(),len(v),ix.ravel().astype('<u4' if len(v)>65535 else '<u2').tobytes(),len(ix),k,lo.tolist(),hi.tolist()
if NHOM.startswith('v2'):
    V2=nap(G+'/art/export/v2/pho.glb'); RN=nap(G+'/art/export/v2/rong3.glb'); vl('ronglua',(.95,.62,.12),nham=.3,kim=.3,vc=False)
    if 'hoi' in A: print({k:sum(len(p.vertices)-2 for p in v[0].polygons) for d in(V2,RN) for k,v in d.items()})
def dau_rong(m,ti=.35):
    d=RN[m][0].copy(); d.materials.clear(); d.materials.append(bpy.data.materials['ronglua']); o=bpy.data.objects.new('r',d); sc.collection.objects.link(o); mo=o.modifiers.new('d','DECIMATE'); mo.ratio=ti; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); return [bpy.data.meshes.new_from_object(e)]
def giam(ds,ti):
    r=[]
    for d in ds: o=bpy.data.objects.new('r',d); sc.collection.objects.link(o); mo=o.modifiers.new('d','DECIMATE'); mo.ratio=ti; r.append(bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())))
    return r
def q_(k,la,fn): Q[0]=k; LAK[0]=la; return fn()
BO={
'ngay':{'mo0':lambda:q_(.7,1,lambda:NG_.mo(0)),'mo1':lambda:q_(.7,1,lambda:NG_.mo(1)),'thang':lambda:q_(.8,1,NG_.thang),'doden':lambda:q_(.7,1,NG_.do_den),'mamco':lambda:q_(.7,1,NG_.mam_co),'dukhung':lambda:q_(.8,1,NG_.du_khung),'dughe':lambda:q_(.7,1,NG_.du_ghe),'gianieu':lambda:q_(.8,1,NG_.gia_nieu),'nieu':lambda:q_(.8,1,NG_.nieu),'kieu':lambda:q_(.8,1,NG_.kieu),'long':lambda:q_(.8,1,NG_.long_),'cohoi':lambda:q_(.9,1,NG_.co_hoi),'choi':lambda:q_(1,1,NG_.choi),'ngkieu':lambda:q_(.7,1,lambda:cay.nguoi(4,'dan'))},
'hoi':{'noi':lambda:q_(.9,1,HI.noi),'goibanh':lambda:q_(.8,1,HI.goi_banh),'bando':lambda:q_(.9,1,HI.ban_do),'giachu':lambda:q_(.9,1,HI.gia_chu),'thuydinh':lambda:q_(.8,1,HI.thuy_dinh),'teu':lambda:q_(.8,1,HI.teu),'rongnuoc':lambda:q_(.9,1,HI.rong_nuoc),'truden':lambda:q_(.8,1,HI.tru_den),'lancan':lambda:q_(.7,1,HI.lan_can),'kehoa':lambda:q_(.6,1,HI.ke_hoa),'cauda':lambda:q_(1,1,HI.cau_da),'ngoi0':lambda:q_(.7,1,lambda:HI.ngoi(0,'#f4f0ea','#f4f0ea',True,'#e8e4dc',1,True)),'ngoi1':lambda:q_(.7,1,lambda:HI.ngoi(1,'#e0243a','#f4f0ea',False)),'ngoi2':lambda:q_(.7,1,lambda:HI.ngoi(2,'#2a5a9a','#26262e')),'ngoi3':lambda:q_(.7,1,lambda:HI.ngoi(3,'#ff9a2a','#26262e',False))},
'lan':{'lan':lambda:q_(.72,1,lambda:LA.lan('lan',1,mieng=.7)),'su':lambda:q_(.72,1,lambda:LA.lan('su',2,mieng=.6)),'xanh':lambda:q_(.6,1,lambda:LA.lan('xanh',5,mieng=.5))},
'dinh':{'dinh':lambda:q_(.75,1,DI.dinh),'trubieu':lambda:q_(.8,1,DI.tru_bieu),'trubieu2':lambda:q_(.7,1,lambda:DI.tru_bieu(7.6,.72)),'cotden':lambda:q_(.6,1,cot_den),'lu':lambda:q_(1,1,lu),**{f'nhanho{i}':(lambda i=i:q_(1,1,lambda:nha_nho(i))) for i in range(3)}},
'nha':{f'nha{i}':(lambda i=i:q_(.6,1,lambda:nha_that(i))) for i in range(6)},
'cay':{**{f'dao{i}':(lambda i=i:q_(.5,3,lambda:cay.dao((1,4,7)[i]))) for i in range(2)},'mai':lambda:q_(.5,3,lambda:cay.mai_vang(2)),'quat':lambda:q_(.6,6,lambda:cay.quat(3)),**{f'chau{i}':(lambda i=i:q_(.4,1,lambda:cay.chau_hoa(i))) for i in range(4)},'neu':lambda:q_(.7,2,cay.neu),'da':lambda:q_(.7,9,cay.da_co),'banh':lambda:q_(1,1,lambda:cay.banh_chung(3)),'dua':lambda:q_(.4,1,cay.dua_hau),'nguqua':lambda:q_(.8,1,mam_ngu_qua),
  'trong':lambda:q_(.6,1,cay.trong),'phao':lambda:q_(.7,1,cay.phao),**{f'den{i}':(lambda c=c:q_(.5,1,lambda:long_treo(c))) for i,c in enumerate(('#e0201a','#ff8a1c','#ffc01e','#ff4a7a'))},'hoadang':lambda:q_(1,1,lambda:hoa_dang('#ff7a9a')),'hoadang2':lambda:q_(1,1,lambda:hoa_dang('#ffb03a')),
  **{f'ng{i}':(lambda i=i,k=k:q_(.6,1,lambda:cay.nguoi(i,k))) for i,k in enumerate(('nu','nam','non','be','nu','nam','nu','non'))},'ngtrong':lambda:q_(.65,1,lambda:cay.nguoi(1,'trong'))},
'v2':{**{k:(lambda k=k:V2[k]) for k in('sap0','sap1','sen')},'rongdau':lambda:dau_rong('dau'),'rongham':lambda:dau_rong('ham')},
}
def nha_that(i):
    o=DI.longden; c=DI.co_vn; DI.longden=lambda *a,**k:None; DI.co_vn=lambda *a,**k:None; _h=Xay.hop; DI.Xay.hop=lambda s,x,y,z,w,d,h,mat,c,rz=0,bo=0,rx=0,ry=0:None if rx==.5 and int(round(z*1000))%2 else _h(s,x,y,z,w,d,h*(1.5 if rx==.5 else 1),mat,c,rz,bo,rx,ry); r=DI.nha_co(i); DI.Xay.hop=_h; DI.longden=o; DI.co_vn=c; return r
H={}; out=bytearray()
for ten,fn in BO[NHOM].items():
    if ten not in A[1:] and len(A)>1 and 'hoi' not in A: continue
    v,nv,ix,ni,k,lo,hi=mang(fn())
    while len(out)%4: out.append(0)
    a=len(out); out+=v; 
    while len(out)%4: out.append(0)
    b=len(out); out+=ix; H[ten]=dict(v=a,nv=nv,i=b,ni=ni,k=k,lo=[round(x,3) for x in lo],hi=[round(x,3) for x in hi]); print('%-10s %7d tam giac %7d dinh'%(ten,ni//3,nv))
RA=G+'/art/export/tet'; os.makedirs(RA,exist_ok=True); open(RA+f'/{NHOM}.bin','wb').write(out); json.dump(H,open(RA+f'/{NHOM}.json','w')); print('XONG',NHOM,len(out)//1024,'KB')
