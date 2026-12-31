from chung import *
def lm(ten,c,r=.5): m=vl(ten,hx(c),nham=r,vc=False); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Sheen Weight'].default_value=.35; return m
LM={k:lm('long_'+k,c) for k,c in dict(trang='#fbf3e2',vang='#ffc62a',do='#d3140c',cam='#ff7a12',hong='#ff5f95',den='#241a16',vangnhat='#ffd96a').items()}
def cung(P,n):
    """Rải điểm đều theo đường gấp khúc."""
    P=np.asarray(P,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.linspace(0,d[-1],n); return np.stack([np.interp(t,d,P[:,i]) for i in range(3)],1)
def lan(kieu='lan',seed=1,ngang=0,cao=0,mieng=.5,buoc=0,day_=1):
    """Lân (có sừng, vảy đỏ vàng) hoặc sư tử (lông vàng phủ kín). ngang: đầu quay; cao: chồm hai chân trước."""
    su=kieu=='su'; rd=np.random.default_rng(seed); T=dict(lan=('#d3140c','#ffb516','trang','vang','do'),su=('#ffb21a','#ffcf4a','vang','cam','vangnhat'),hong=('#ff5f95','#fff0f4','trang','hong','vangnhat'),xanh=('#1c9a8a','#ffcf1e','trang','vang','cam'))[kieu]; C,C2,L1,L2,L3=T; R=[]; ho={k:[[],[],[]] for k in LM}
    def rai(m,g,h,d):
        g=np.asarray(g,float); h=np.broadcast_to(np.asarray(h,float),g.shape); d=np.broadcast_to(np.asarray(d,float),(len(g),)); j=rd.random(len(g))<.45; g=np.concatenate([g,g[j]+rd.normal(0,.012,(j.sum(),3))]); h=np.concatenate([h,h[j]]); d=np.concatenate([d,d[j]]); ho[m][0].append(g); ho[m][1].append(np.broadcast_to(np.asarray(h,float),g.shape)); ho[m][2].append(np.broadcast_to(np.asarray(d,float),(len(g),)))
    s=Xay()
    # ---- Đầu, hệ toạ độ riêng: mặt nhìn -Y
    H=Matrix.Translation((0,-1.55,1.62+cao*1.35))@Matrix.Rotation(ngang,4,'Z')@Matrix.Rotation(-.32*cao+.04,4,'X')@Matrix.Scale(1.12,4); H3=np.array(H.to_3x3()); Ht=np.array(H.translation)
    def rd_(m,g,h,d): g=np.asarray(g,float); h=np.broadcast_to(np.asarray(h,float),g.shape); rai(m,g@H3.T+Ht,h@H3.T,d)
    s.M.append(H)
    s.cau(0,.05,.12,.6,'sonmai',C,(28,18),(1.0,.92,.86)); s.cau(0,-.32,-.08,.42,'sonmai',C,(24,14),(1.25,.85,.62))  # sọ, gò má
    for a in(-1,1):
        x=a*.27
        s.cau(x,-.47,.2,.205,'sonmai','#fff6e0',(22,14),(1,.8,1)); s.cau(x,-.545,.2,.165,'mat','#ffffff',(20,14),(1,.8,1)); s.cau(x,-.625,.19,.105,'mat','#ffb516',(18,10),(1,.6,1)); s.cau(x,-.668,.185,.068,'mat','#0c0806',(16,10),(1,.5,1)); s.cau(x+.03,-.7,.225,.02,'sang','#ffffff',(8,6))
        g=[[(x+.222*sin(b)*cos(t)*1.0,-.49-.2*sin(b)*sin(t)*1.0,.205+.222*cos(b)) for t in np.linspace(-.1,PI+.1,14)] for b in np.linspace(.02,1.12+.1*a*0,7)]; s.luoi(g,'sonmai',C); s.luoi(g,'sonmai',C,lat=True); s.day(g[-1],.018,5,'vang','#ffcf5a')
        # Má xoáy và viền vàng
        for r0,c in((.17,'#ffb516'),(.11,'#fff3df'),(.055,C)): s.cau(a*.47,-.47,-.1,r0,'sonmai',c,(16,10),(.55,.9,.9) if r0>.16 else (.62+.2*(.17-r0),1.0,.9))
        s.day([(a*.1,-.63,.4),(a*.3,-.6,.5),(a*.52,-.4,.46),(a*.6,-.2,.3)],[.012,.03,.028,.01],6,'sonmai',C2); s.day([(a*.12,-.55,.55),(a*.3,-.48,.62),(a*.5,-.28,.56)],[.01,.024,.01],6,'sonmai','#fff3df')
        # Tai
        g=[[(a*(.56+.36*t+.0*j),.02+.16*(j-1)*(1-t)*1.0+.04*t,.42+.17*t-.09*(abs(j-1)<.1)*(1-t)) for j in(0,.5,1,1.5,2)] for t in np.linspace(0,1,6)]; s.luoi(g,'vai',C); s.luoi([[(x,y-.012,z) for x,y,z in r] for r in g],'vai','#ffd0a0',lat=True)
        e=np.array([(a*(.56+.36*t),.02+q*.16*(1-t),.42+.17*t) for q in(-1,1) for t in rd.random(260)]); rd_(L1,e,(a*.6,-.3,.5),.13)
        # Lông mày
        B=cung([(a*.06,-.58,.42),(a*.2,-.63,.48),(a*.38,-.55,.5),(a*.53,-.38,.44)],620)+rd.normal(0,.018,(620,3)); rd_(L1,B,np.stack([a*(.25+B[:,0]*a*.8),np.full(620,-.75),np.full(620,.75)],1),.16)
        # Quả bông
        for x0,y0,z0,m in((.3,-.18,.72,'cam' if not su else 'do'),(.52,.05,.62,'vang' if not su else 'hong')):
            s.ong((a*x0*.8,y0+.05,z0-.22),(a*x0,y0,z0+.12),.01,.01,5,'kim','#d8b060'); v=rd.normal(0,1,(420,3)); v/=np.linalg.norm(v,axis=1,keepdims=True); rd_(m,np.array([a*x0,y0,z0+.14])+v*.02,v,.075)
    # Mũi, môi trên
    s.cau(0,-.8,.02,.13,'sonmai','#ffb516' if not su else '#ff6a8a',(18,12),(1.35,.85,.8)); 
    for a in(-1,1): s.cau(a*.12,-.8,-.005,.085,'sonmai','#ffb516' if not su else '#ff6a8a',(12,8)); s.cau(a*.1,-.88,-.015,.03,'sonmai','#3a0a08',(8,6))
    s.day([(0,-.66,.12),(0,-.62,.3),(0,-.52,.5)],[.07,.055,.03],8,'sonmai',C2)
    mo=.12+.3*mieng; A=np.linspace(-1.32,1.32,30)
    tren=[(.62*sin(t),-.2-.56*cos(t),-.17+.07*t*t*.6) for t in A]; s.day(tren,.062,9,'sonmai',C2); g=[[(x*k,-.2+(y+.2)*k,z-.02) for x,y,z in tren] for k in(1,.5,.02)]; s.luoi(g,'sonmai','#a00c14'); s.luoi(g,'sonmai','#a00c14',lat=True)
    M=Matrix.Translation((0,-.05,-.2))@Matrix.Rotation(mo,4,'X'); s.M.append(s.M[-1]@M)
    duoi=[(.55*sin(t),-.12-.54*cos(t),-.12+.04*t*t) for t in A]; s.day(duoi,.055,9,'sonmai',C2); g=[[(x*k,-.12+(y+.12)*k,z-.1*(1-k)) for x,y,z in duoi] for k in(1,.55,.02)]; s.luoi(g,'sonmai','#8a0a12'); s.luoi([[(x*1.02,y*1.02,z-.05-.12*(1-k)) for x,y,z in r] for r,k in zip(g,(1,.55,.02))],'sonmai',C,lat=True)
    g=[[(.2*j*(1-.25*t*t),-.12-.52*t,-.13+.05*sin(t*PI)+.025*abs(j)) for j in np.linspace(-1,1,7)] for t in np.linspace(0,1.12,9)]; s.luoi(g,'mat','#ff5a6a'); s.luoi(g,'mat','#ff5a6a',lat=True)
    for i in range(3,27,2): x,y,z=duoi[i]; s.hop(x*.93,y*.93-.0,z+.03,.05,.03,.05,'mat','#fffdf2',rz=A[i],bo=.008)
    MM=H@M; m3=np.array(MM.to_3x3()); mt=np.array(MM.translation); g=cung(duoi,900)+rd.normal(0,.02,(900,3)); g[:,2]-=.05; h=g*[1.1,1.2,0]+[0,.1,-.5]; rai(L1,g@m3.T+mt,h@m3.T,.3+.32*np.exp(-(g[:,0]/.2)**2)); s.M.pop()
    for i in range(3,27,2): x,y,z=tren[i]; s.hop(x*.93,-.2+(y+.2)*.93,z-.1,.055,.03,.06,'mat','#fffdf2',rz=A[i],bo=.008)
    for a in(-1,1): s.ong((a*.33,-.6,-.17),(a*.34,-.64,-.33),.032,.004,8,'mat','#fffdf2')
    g=cung(tren,1000)+rd.normal(0,.016,(1000,3)); g[:,2]+=.045; rd_(L1,g,g*[1.1,1.2,0]+[0,-.05,.12],.13)
    # Sừng, gương trán
    if not su: s.day([(0,-.12,.6),(0,-.16,.78),(0,-.1,.95),(0,.04,1.06)],[.12,.1,.07,.015],12,'vang','#ffcf5a'); [s.tien(0,-.14,z,[(.125-.25*(z-.62),0),(.125-.25*(z-.62),.035)],14,'sonmai',C) for z in(.66,.76)]
    s.M.append(s.M[-1]@Matrix.Translation((0,-.47,.5))@Matrix.Rotation(PI/2-.62,4,'X')); s.tien(0,0,0,[(.01,.05),(.1,.05),(.105,.03),(.14,.03),(.145,0)],22,'vang','#ffcf5a'); s.tien(0,0,0,[(.01,.056),(.09,.056)],20,'mat','#cfe8ff'); s.M.pop()
    # Bờm quanh gáy
    for lop,(m,r,y0,d) in enumerate(((L1,.6,.02,.3),(L2,.62,.16,.34),(L3,.62,.3,.34),(L1,.56,.44,.36))):
        t=rd.uniform(-2.45,2.45,1900); g=np.stack([r*1.0*np.sin(t),np.full(len(t),y0)+rd.normal(0,.03,len(t)),.1+r*.88*np.cos(t)],1); rd_(m,g,np.stack([np.sin(t),np.full(len(t),.35+.15*lop),np.cos(t)*.85],1),d*(1.25 if su else 1))
    if su:
        v=rd.normal(0,1,(2600,3)); v/=np.linalg.norm(v,axis=1,keepdims=True); v=v[(v[:,2]>.35)|(np.abs(v[:,0])>.72)]; v=v[v[:,1]>-.35]; rd_('vang',v*[.59,.54,.51]+[0,.05,.12],v+[0,.5,.1],.2)
    s.M.pop()
    # ---- Thân: vải phủ hai người múa
    co=Vector(H@Vector((0,.38,.06))); hong=1.24; Pm=[co,Vector((0,-.55,1.52+cao*1.0)),Vector((0,.2,1.5+cao*.5)),Vector((0,1.0,1.4+.12*buoc)),Vector((0,1.65,1.34)),Vector((0,2.05,1.12))]
    q=cung([tuple(p) for p in Pm],25); q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4; q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4; n=len(q); J=21; g=[]
    for i,p in enumerate(q):
        t=i/(n-1); r=.4+.06*sin(PI*t); sau=.62-.1*sin(t*PI*2)+ (.0 if t<.94 else -.12); tt=np.gradient(q,axis=0)[i]; tt/=np.linalg.norm(tt); up=np.array([0,-tt[2],tt[1]]); hg=[]
        for j in range(J):
            a=-1+2*j/(J-1); x=r*sin(min(1,abs(a)*1.7)*PI/2)*(1 if a>0 else -1)*(1+.12*max(0,abs(a)-.6)); z=.16*cos(min(1,abs(a)*1.7)*PI/2)-max(0,abs(a)-.45)/.55*sau; x+=.02*sin(i*1.9+j)*(abs(a)>.5); hg.append(tuple(p+up*z+np.array([x,0,0])))
        g.append(hg)
    for i in range(n-1): s.luoi(g[i:i+2],'vai',C if (i//2)%2==0 or su else C2); s.luoi([[(x*.98,y,z-.01) for x,y,z in r] for r in g[i:i+2]],'vai','#8a0a12',lat=True)
    G_=np.array(g)
    if not su: # vảy ánh vàng
        for i in range(1,n-2,2):
            for j in range(2,J-2,2): a,b=G_[i][j],G_[i+1][j]; c=(a+b)/2; nn=np.cross(G_[i][j+1]-G_[i][j-1],G_[i+1][j]-G_[i-1][j]); nn=nn/np.linalg.norm(nn); nn=-nn if nn[2]<0 and abs(nn[2])>.2 else nn; nn=nn if nn[2]>.2 or nn[0]*c[0]>0 else -nn; e=Vector(c+nn*.012); u=Vector(nn).orthogonal().normalized(); w=Vector(nn).cross(u); s.them([e+Vector(nn)*.015]+[e+(u*cos(k*TAU/8)+w*sin(k*TAU/8))*.05 for k in range(8)],[(0,1+k,1+(k+1)%8) for k in range(8)],'vang','#ffcf5a')
    for m_i,i in enumerate(range(1,n-1,1 if su else 3)): # diềm lông ngang lưng
        k=900 if not su else 700; j=rd.random(k)*(J-1); j0=np.floor(j).astype(int).clip(0,J-2); f=(j-j0)[:,None]; g0=G_[i][j0]*(1-f)+G_[i][j0+1]*f; a=(j/(J-1)*2-1); rai([L1,L2,L3][m_i%3] if not su else ['vang','vangnhat','cam'][m_i%3],g0,np.stack([a*.8,np.full(k,.75),.55-1.1*np.abs(a)],1),.2 if not su else .26)
    for j,sg in((0,-1),(J-1,1)): e=cung(G_[:,j],2100); rai(L1,e+rd.normal(0,.012,e.shape),(sg*.25,.1,-1),.27); e=cung(G_[:,2 if j==0 else J-3],1500); rai(L2,e,(sg*.6,.15,-.9),.2)
    # Đuôi
    e=q[-1]; k=1500; v=rd.normal(0,.35,(k,3))+[0,.75,.9]; rai(L1,e+rd.normal(0,.05,(k,3)),v,.55); v=rd.normal(0,.3,(700,3))+[0,.9,.6]; rai(L2,e+rd.normal(0,.05,(700,3)),v,.4)
    # Chân bốn cái: quần lông, giày
    def chan(x,y,z0,gx,gz,bx=0):
        a=Vector((x,y,z0)); b=Vector((x+bx,gx,gz)); m=(a+b)/2+Vector((0,-.16,.04)); s.day([a,m,b],[.17,.15,.1],10,'vai',C); s.cau(b.x,b.y-.09,b.z-.02,.115,'son',C,(14,8),(.85,1.75,.62)); s.cau(b.x,b.y-.13,b.z-.065,.115,'son','#fffaf0',(14,6),(.92,1.75,.24)); s.cau(b.x,b.y-.26,b.z+.03,.05,'vang','#ffcf5a',(8,6))
        P=cung([tuple(a),tuple(m),tuple(b)],1700); t=rd.random(len(P))*TAU; o=np.stack([np.cos(t),np.sin(t),np.zeros(len(P))],1); band=(np.linspace(0,5,len(P))).astype(int)%2
        for w,mm in((0,L1),(1,L2)): rai(mm,(P+o*.12)[band==w],(o+[0,0,-.75])[band==w],.17)
    f=cao*1.25
    chan(-.21,-.75,.95+f,-.95-.25*buoc,.1+f+.28*buoc,-.04); chan(.21,-.7,.95+f,-.62+.1*buoc,.1+f,.04); chan(-.22,1.35,.9,1.2,.1,-.05); chan(.22,1.45,.9,1.72,.1,.05)
    R.append(vat(s))
    for i,(m,(g,h,d)) in enumerate(ho.items()):
        if g: R.append(long('l_'+m,np.concatenate(g),np.concatenate(h),np.concatenate(d),LM[m],ru=.45,day=.0047*day_,seed=seed+i))
    return R
def ong_dia():
    s=Xay(); A='#2d6fc0'
    for a in(-1,1): s.ong((a*.18,0,.1),(a*.17,0,.75),.13,.17,10,'vai','#f0b81e'); s.cau(a*.2,-.08,.07,.11,'son','#1c1512',(12,8),(.95,1.8,.6))
    s.cau(0,-.06,1.0,.44,'vai',A,(24,16),(1,1.02,1)); s.tien(0,-.03,0,[(.43,.82),(.44,.92)],24,'vai','#d8201a'); s.cau(0,-.42,1.08,.13,'da_ng','#ffc4a0',(12,8),(1.4,.6,1.2)); s.cau(0,0,1.32,.3,'vai',A,(18,10),(1.15,.8,.7))
    s.cau(0,-.02,1.86,.4,'sonmai','#ffb596',(28,20),(1.02,.92,1)); 
    for a in(-1,1):
        s.cau(a*.2,-.3,1.78,.12,'sonmai','#ff7f7a',(14,10),(1,.7,.9)); s.day([(a*.07,-.385,1.93),(a*.14,-.4,1.985),(a*.22,-.355,1.93)],[.012,.02,.01],6,'mat','#241210'); s.day([(a*.06,-.37,2.03),(a*.15,-.37,2.09),(a*.25,-.32,2.04)],[.01,.026,.01],6,'son','#3a1a12'); s.cau(a*.41,.02,1.82,.09,'sonmai','#ffb596',(10,8),(.5,.8,1.3)); s.day([(a*.4,0,1.3),(a*.62,-.18,1.2),(a*.6 if a<0 else .74,-.4,1.36 if a<0 else 1.6)],[.12,.1,.08],8,'vai',A); s.cau(a*.6 if a<0 else .74,-.45,1.4 if a<0 else 1.66,.075,'da_ng','#ffc4a0',(10,8))
    s.cau(0,-.4,1.84,.06,'sonmai','#ff9a84',(12,8),(1.2,.9,.9)); g=[[(.2*sin(t)*k,-.36-.03*cos(t)+.02*k*0,1.73-.13*cos(t*1.0)*(.35+.65*k)+.035) for t in np.linspace(-1.35,1.35,15)] for k in(1.0,.15)]; s.day([(.19*sin(t),-.375+.03*(1-cos(t)),1.745-.12*cos(t)) for t in np.linspace(-1.4,1.4,15)],.017,6,'mat','#9a1018'); s.day([(.13*sin(t),-.388+.03*(1-cos(t)),1.72-.05*cos(t)) for t in np.linspace(-1.4,1.4,11)],.02,6,'mat','#fffaf0')
    s.cau(0,.05,2.24,.09,'son','#1c1512',(10,8)); s.tien(0,.02,2.16,[(.2,0),(.13,.05),(.02,.07)],16,'son','#1c1512')
    # Quạt mo
    g=[[(.74+.0+r*sin(t),-.5-.02*r,1.72+r*cos(t)) for t in np.linspace(-.95,.95,15)] for r in(.06,.3,.55)]; s.luoi(g,'la','#f0d89a'); s.luoi(g,'la','#f0d89a',lat=True); s.day(g[-1],.014,5,'son','#d8201a'); s.ong((.74,-.5,1.5),(.74,-.5,1.8),.018,.014,6,'go','#8a5a38')
    return [vat(s)]
