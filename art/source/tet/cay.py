from chung import *
from dinh import longden,co_vn
def _canh(s,rd,p,h,L,r,cap,dau,mat,c,cong=.35,len_=.25,tach=(2,3)):
    P=[p];d=h
    for i in range(4): d=(d+Vector((rd.gauss(0,cong),rd.gauss(0,cong),rd.gauss(len_,cong*.5)))*.45).normalized(); P.append(P[-1]+d*L/4)
    s.day(P,[r*(1-.42*i/4) for i in range(5)],6 if cap>1 else 4,mat,c)
    if cap<=2: dau+=[(P[i].lerp(P[i+1],t),d) for i in range(4) for t in (.2,.6)]
    if cap>0:
        for _ in range(rd.randint(*tach)):
            a=rd.random()*TAU; e=Vector((cos(a),sin(a),rd.uniform(.1,.9))).normalized(); _canh(s,rd,P[-1] if rd.random()<.6 else P[3],(d*.7+e).normalized(),L*rd.uniform(.62,.82),r*.55,cap-1,dau,mat,c,cong,len_,tach)
def _hoa(s,rd,dau,so,to,mau,la=0,mla='#6fae3c',toa=.22):
    """Hoa năm cánh rải theo cành."""
    V=[];F=[];C=[]
    for i in range(so):
        p,_=rd.choice(dau); q=p+Vector((rd.gauss(0,toa),rd.gauss(0,toa),rd.gauss(0,toa))); n=Vector((rd.gauss(0,1),rd.gauss(0,1),rd.gauss(.4,1))).normalized(); u=n.orthogonal().normalized(); w=n.cross(u); k=to*rd.uniform(.7,1.25); c=hx(rd.choice(mau)); a0=rd.random()*TAU; b=len(V)
        for j in range(5):
            a=a0+j*TAU/5; e=u*cos(a)+w*sin(a); t=u*-sin(a)+w*cos(a); b=len(V); V+=[q,q+e*k*.6+t*k*.42+n*k*.22,q+e*k+n*k*.38,q+e*k*.6-t*k*.42+n*k*.22]; F+=[(b,b+1,b+2,b+3)]; C.append(c)
        b=len(V); V+=[q+n*k*.12+u*k*.16,q+n*k*.12+w*k*.16,q+n*k*.12-u*k*.16,q+n*k*.12-w*k*.16]; F.append((b,b+1,b+2,b+3)); C.append(hx('#ffd84a'))
    for v,f,c in((V,F,C),): b=len(s.v); s.v+=[tuple(x) for x in v]; s.f+=[tuple(b+i for i in g) for g in f]; s.m+=['hoa']*len(f); s.c+=c; s.sm+=[False]*len(f)
    _la(s,rd,[rd.choice(dau)[0]+Vector((rd.gauss(0,toa),rd.gauss(0,toa),rd.gauss(0,toa))) for _ in range(la)],to*1.7,[mla,'#86c04a','#5a9a34'])
def _la(s,rd,P,to,mau):
    b=len(s.v)
    for p in P:
        n=Vector((rd.gauss(0,1),rd.gauss(0,1),rd.gauss(.5,.8))).normalized(); u=n.orthogonal().normalized(); a=rd.random()*TAU; w=n.cross(u); e=u*cos(a)+w*sin(a); t=n.cross(e); k=to*rd.uniform(.7,1.2); b=len(s.v); s.v+=[tuple(x) for x in(p,p+e*k*.5+t*k*.24,p+e*k,p+e*k*.5-t*k*.24)]; s.f.append((b,b+1,b+2,b+3)); s.m.append('cay'); s.c.append(hx(rd.choice(mau))); s.sm.append(False)
HONG=['#ff5f95','#ff83ad','#f7437f','#ffa3c2','#ff6fa0']; VANG=['#ffc81e','#ffd940','#ffb90a','#ffe25a']
def dao(k,mau=HONG,so=1500,la=130,than='#5a3b30'):
    rd=random.Random(k); s=Xay(); dau=[]; _canh(s,rd,Vector((0,0,-.1)),Vector((rd.uniform(-.2,.2),rd.uniform(-.2,.2),1)),1.5,.2,4,dau,'go',than,.4,.22); _hoa(s,rd,dau,so,.13,mau,la,toa=.2); return [vat(s)]
def mai_vang(k): return dao(k+50,VANG,1300,160,'#6b5138')
def chau_su(s,r=.55,h=.75): s.tien(0,0,0,[(r*.62,0),(r*.66,.05),(r*.9,h*.45),(r,h*.86),(r*1.08,h*.9),(r*1.08,h),(r*.9,h),(r*.86,h*.86),(.02,h*.86)],20,'sonmai','#f4f2ea',True); s.tien(0,0,0,[(r*.8,h*.24),(r*.925,h*.5)],20,'sonmai','#2d56a8'); s.tien(0,0,0,[(r*1.09,h*.91),(r*1.09,h*.96)],20,'sonmai','#2d56a8')
def quat(k):
    rd=random.Random(k); s=Xay(); chau_su(s); s.ong((0,0,.6),(0,0,1.3),.07,.05,6,'go','#5a4030'); P=[]
    def r_(t): return 1.02*(1-t)**.75*min(1,(t+.06)*5)
    for _ in range(1500): t=rd.random()**1.2; a=rd.random()*TAU; q=r_(t)*rd.uniform(.72,1.04); P.append(Vector((q*cos(a),q*sin(a),.95+2.35*t)))
    _la(s,rd,P,.24,['#2f7a2c','#3f8f34','#256b2a','#4d9e3a']); s.tien(0,0,.95,[(.02,0)]+[(r_(t)*.78,2.3*t) for t in np.linspace(.02,.97,9)],10,'cay','#1f5524')
    for _ in range(95): t=rd.random()**1.15*.94; a=rd.random()*TAU; q=r_(t)*1.0; s.cau(q*cos(a),q*sin(a),.95+2.35*t,.105,'mat',rd.choice(['#ff8a12','#ff9e1c','#f77a0c']),(8,6))
    for a in(0,1,2): s.vao(0,0,.42,a*TAU/3); s.hop(0,-.5,0,.26,.03,.26,'son','#d8201a',ry=PI/4); s.ra()
    return [vat(s)]
def chau_hoa(k):
    rd=random.Random(k); s=Xay(); chau_su(s,.36,.42); m=[['#ffc81e','#ffb400'],['#e0243a','#ff4a55'],['#ff7fb0','#ff5a9a'],['#ffffff','#fff0c0'],['#ff8a1c','#ffa63a']][k%5]; s.cau(0,0,.58,.4,'cay','#3a7a2c',(10,6),(1,1,.62))
    for _ in range(46): a=rd.random()*TAU; b=rd.random()**.5; s.cau(.44*b*cos(a),.44*b*sin(a),.62+.28*(1-b*b)**.5,.085,'hoa',rd.choice(m),(6,4),(1,1,.75))
    return [vat(s)]
def neu():
    s=Xay(); P=[Vector((2.6*max(0,(t-.62)/.38)**2.2,0,17*t-1.4*max(0,(t-.72)/.28)**2.4)) for t in np.linspace(0,1,24)]; s.day(P,[.15*(1-.85*i/23) for i in range(24)],8,'son','#7f9a3e')
    for i in range(1,23): p=P[i]; s.tien(p.x,p.y,p.z,[(.165*(1-.85*i/23),-.03),(.165*(1-.85*i/23),.03)],8,'son','#5c7a2c')
    rd=random.Random(2); _la(s,rd,[P[rd.randint(15,23)]+Vector((rd.gauss(0,.35),rd.gauss(0,.35),rd.gauss(0,.3))) for _ in range(210)],.6,['#6f9a34','#85ad44','#5a8a2e'])
    e=P[-1]; s.ong(e,e-Vector((0,0,1)),.02,.02,4,'son','#5a3a20'); s.vao(e.x,0,e.z-2.0,0,1); s.tien(0,0,0,[(.62,.5),(.62,.56),(.01,.6)],16,'vang','#e8b04a'); longden(s,0,0,-.35,.5)
    for i,c in enumerate(('#d8201a','#ffc81e','#2f8a4a','#2d6fc0','#e87a1c')): # cá chép và dải lụa
        a=i/5*TAU; x,y=.6*cos(a),.6*sin(a); L=2.6+.5*(i%2); g=[[(x+.12*(j-.5)*2*-sin(a)+.18*sin(t*6+i),y+.12*(j-.5)*2*cos(a)+.1*cos(t*5+i),.5-L*t) for j in(0,1)] for t in np.linspace(0,1,12)]; s.luoi(g,'vai',c)
    s.ra()
    for a in range(5): # dây cờ đuôi nheo tới chân
        q=Vector((6.5*cos(a*TAU/5+.4),6.5*sin(a*TAU/5+.4),.4)); p0=P[14]
        L=[p0.lerp(q,t)-Vector((0,0,1.3*sin(PI*t))) for t in np.linspace(0,1,17)]; s.day(L,.015,3,'son','#7a5a3a')
        for i in range(1,16): p=L[i]; t=(L[i+1]-L[i-1]).normalized()*.17; s.them([p-t,p+t,p-Vector((0,0,.5))],[(0,1,2)],'vai',['#d8201a','#ffc81e','#2f8a4a','#2d6fc0','#e87a1c'][i%5])
    s.tien(0,0,0,[(.9,0),(.85,.3),(.3,.42),(.01,.42)],12,'da','#9a9284'); return [vat(s)]
def da_co():
    rd=random.Random(9); s=Xay(); dau=[]; _canh(s,rd,Vector((0,0,-.2)),Vector((.1,0,1)),4.4,1.0,4,dau,'go','#6f5a48',.45,.1,(3,3))
    for i in range(9): a=i/9*TAU; s.day([(1.3*cos(a)*1.5,1.3*sin(a)*1.5,-.2),(1.1*cos(a),1.1*sin(a),.6),(.7*cos(a),.7*sin(a),2.4)],[.12,.28,.3],6,'go','#6f5a48')
    P=[rd.choice(dau)[0]+Vector((rd.gauss(0,1.15),rd.gauss(0,1.15),rd.gauss(.1,.8))) for _ in range(15000)]; _la(s,rd,P,.72,['#3c6b2a','#4d7f33','#2f5a26','#5f8f3a']); return [vat(s)]
def co_hoi():
    """Cờ hội năm màu, viền răng cưa."""
    s=Xay(); s.ong((0,0,0),(0,0,8),.07,.05,8,'sonmai','#a3130f'); s.cau(0,0,8.1,.16,'vang','#e8b04a')
    def p(u,v,e): return (.06+2.7*u+.05*sin(v*5),.22*sin(u*5.5+v)*u+e,7.8-2.7*v-.35*u*u)
    for i,c in enumerate(('#2b8f4a','#ffcf1e','#2d5fc0','#f4f1e6','#d8201a')):
        a=i*.1
        for e in((-.012,.012) if i else (0,)): e*=i; g=[[p(a+(1-2*a)*j/10,a+(1-2*a)*t/8,e) for j in range(11)] for t in range(9)]; s.luoi(g,'vai',c)
    for i in range(12):
        t=i/12
        for q in((lambda x,o:p(x,1+o,0)),(lambda x,o:p(1+o,x,0)),(lambda x,o:p(x,-o,0))): s.them([q(t,0),q(t+1/12,0),q(t+.09,.14)],[(0,1,2)],'vai','#d8201a')
    return [vat(s)]
def banh_chung(tang=3):
    s=Xay()
    def cai(x,y,z,rz=0): s.vao(x,y,z,rz); s.hop(0,0,0,.62,.62,.2,'la','#3f7a34',bo=.03); [s.hop(q,0,-.008,.025,.64,.216,'vai','#e8dcae') or s.hop(0,q,-.008,.64,.025,.216,'vai','#e8dcae') for q in(-.15,.15)]; s.hop(0,0,.2,.2,.2,.012,'son','#d8201a',rz=PI/4); s.ra()
    for t in range(tang):
        n=tang-t
        for i in range(n):
            for j in range(n): cai((i-(n-1)/2)*.68,(j-(n-1)/2)*.68,t*.215,.05*((i*3+j+t)%3-1))
    return [vat(s)]
def dua_hau():
    s=Xay()
    for x,y,z in((-.42,0,0),(.42,0,0),(0,-.1,.62)):
        s.cau(x,y,z+.38,.4,'mat','#2c7a35',(18,10),(1,1,.95))
        for i in range(9): a=i/9*TAU; s.day([(x+.405*sin(b)*cos(a+.08*sin(b*9)),y+.405*sin(b)*sin(a+.08*sin(b*9)),z+.38+.385*cos(b)) for b in np.linspace(.15,PI-.15,9)],.022,4,'mat','#153f1c')
        s.hop(x,y-.4,z+.27,.24,.03,.24,'son','#d8201a',ry=PI/4)
    return [vat(s)]
def trong():
    s=Xay(); s.vao(0,0,1.55,0,1,PI/2-.25)
    s.tien(0,0,-.75,[(.72,0),(.9,.4),(.95,.75),(.9,1.1),(.72,1.5)],28,'sonmai','#b3160f'); s.tien(0,0,-.75,[(.01,-.01),(.72,0)],28,'vua','#f3e2b8'); s.tien(0,0,-.75,[(.72,1.5),(.01,1.51)],28,'vua','#f3e2b8'); s.tien(0,0,-.75,[(.3,1.515),(.01,1.518)],24,'son','#c8281e')
    for z in(-.66,.66):
        for i in range(28): a=i/28*TAU; s.cau(.76*cos(a),.76*sin(a),z,.035,'vang','#ffcf5a',(5,4))
    for q in(-.3,.3): s.tien(0,0,q,[(.955,-.04),(.965,.04)],28,'vang','#e8b04a')
    s.ra()
    for a in(-1,1):
        for b in(-1,1): s.ong((a*.95,b*.75,0),(a*.62,b*.3,1.9),.07,.06,6,'sonmai','#7a1a10')
        s.hop(a*.85,0,.5,.1,1.3,.1,'sonmai','#7a1a10')
    s.hop(0,0,.55,1.7,.1,.1,'sonmai','#7a1a10'); return [vat(s)]
def phao():
    """Tràng pháo đỏ treo trên cọc."""
    s=Xay(); s.ong((0,0,0),(0,0,5.4),.07,.05,8,'go','#8a6a40'); s.ong((0,0,5.3),(0,-1.1,5.5),.05,.04,6,'go','#8a6a40')
    for i in range(46):
        z=5.3-i*.1; 
        for j in range(5): a=i*.7+j*TAU/5; s.ong((.05*cos(a),-1+.05*sin(a),z),(.23*cos(a),-1+.23*sin(a),z-.1),.042,.042,6,'son',['#d8160f','#e8281a'][(i+j)%2])
    s.cau(0,-1,.62,.2,'sang','#ffd27a',(8,6)); return [vat(s)]
def cot_mai_hoa(h): s=Xay(); s.ong((0,0,0),(0,0,h),.1,.1,10,'sonmai','#c8201a'); s.tien(0,0,h,[(.3,0),(.3,.08),(.01,.08)],16,'vai','#ffcf1e'); s.tien(0,0,0,[(.45,0),(.42,.08),(.12,.12)],12,'kim','#8a8a8a'); [s.tien(0,0,z,[(.104,0),(.104,.14)],10,'vang','#ffcf5a') for z in np.arange(.4,h-.2,.55)]; return [vat(s)]
DA='#f0c09a'
def nguoi(k,kieu=None):
    """Người đi hội: áo dài, khăn đóng, nón lá, trẻ con, đội trống lân."""
    rd=random.Random(k*13+1); s=Xay(); kieu=kieu or rd.choice(['nu','nu','nam','nam','be','non']); A={'nu':['#e0243a','#ff7fb0','#ffc02a','#f4f0ea','#8a4ac0','#1f9a8a'],'non':['#ff7fb0','#7ac0e8','#f4f0ea','#ffb02a'],'nam':['#2a4a9a','#8a1a1a','#1f5a3a','#3a3a4a','#c88a1a'],'be':['#e0201a','#ffc01e','#ff6a2a'],'trong':['#ffc01e'],'dan':['#ffc01e']}[kieu]; c=rd.choice(A); k_=.7 if kieu=='be' else 1; s.vao(0,0,0,0,k_); q='#f4f0ea' if kieu in('nu','non') else '#26262e'
    if kieu in('trong','dan'): q='#d8201a'
    for a in(-1,1): s.ong((a*.1,0,.05),(a*.1,0,.85),.085,.11,8,'vai',q); s.cau(a*.1,-.05,.05,.09,'son','#2a2018',(8,5),(.9,1.6,.6))
    if kieu in('nu','non','nam','be'): s.tien(0,0,0,[(.3 if kieu!='nam' else .26,.32),(.235,.75),(.17,1.04),(.2,1.25),(.19,1.38),(.075,1.46)],12,'vai',c)
    else: s.tien(0,0,0,[(.21,.75),(.19,1.0),(.22,1.25),(.2,1.38),(.075,1.46)],12,'vai',c); s.tien(0,0,0,[(.215,.95),(.21,1.03)],12,'vai','#d8201a')
    s.ong((0,0,1.42),(0,0,1.54),.06,.055,8,'da_ng',DA); s.cau(0,0,1.66,.145,'da_ng',DA,(14,10),(.92,.98,1.12)); s.cau(0,.025,1.71,.155,'son','#1c1512',(12,8),(1,1,.98)) if kieu!='non' else None
    if kieu=='nu': s.day([(0,.12,1.72),(0,.19,1.5),(0,.17,1.15)],[.13,.12,.03],8,'son','#1c1512'); s.tien(0,.02,1.7,[(.15,.0),(.2,.03),(.19,.12),(.13,.14)],16,'vai',c) if k%2 else None
    if kieu=='nam': s.tien(0,.02,1.72,[(.15,0),(.185,.03),(.18,.11),(.12,.13),(.01,.13)],16,'vai',c)
    if kieu=='non': s.tien(0,.02,1.7,[(.36,0),(.01,.27)],20,'la','#f0dba0'); s.day([(0,.12,1.66),(0,.18,1.4),(0,.16,1.1)],[.12,.1,.03],8,'son','#1c1512')
    if kieu in('trong','dan'): s.tien(0,.02,1.72,[(.155,0),(.165,.05)],14,'vai','#d8201a')
    for a in(-1,1): s.cau(a*.05,-.137,1.67,.014,'mat','#1a1210',(6,4))
    vay=rd.random()<.5
    for a in(-1,1):
        if kieu=='trong': P=[(a*.2,0,1.34),(a*.36,-.18,1.2),(a*.2,-.42,1.42 if a>0 else 1.15)]
        elif vay and a>0: P=[(a*.2,0,1.34),(a*.38,-.05,1.5),(a*.34,-.12,1.86)]
        else: P=[(a*.2,0,1.34),(a*.29,-.02,1.08),(a*.2,-.2,.95)]
        s.day(P,[.075,.065,.055],7,'vai',c); e=P[-1]; s.cau(*e,.05,'da_ng',DA,(7,5))
        if kieu=='trong': s.ong(e,(e[0]*.4,e[1]-.3,e[2]-.22),.018,.022,6,'go','#e8c890')
    if kieu=='be': s.ong((.2,-.2,.95),(.2,-.3,1.5),.012,.012,4,'go','#c9a06a'); s.cau(.2,-.3,1.62,.15,'longden','#ff3a2a',(10,8))
    s.ra(); return [vat(s)]
