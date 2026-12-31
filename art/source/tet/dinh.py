from chung import *
NAU='#5b2f1c'; DO='#a3201c'; VA='#e0a83a'; NGOI='#7f3d28'; SU='#cfe0d2'; VOI='#e9ddc0'
def mai(s,W,B,E,H,Gx,vh,lift=2.4,day=1.3,cao=lambda v:.62*v+.38*v*v,nu=44,nv=18,ngoi=NGOI):
    """Mái đình bốn mặt, góc đao cong vút. Trả hàm lấy điểm góc."""
    def nang(u,v): return lift*abs(u)**6*(1-v)**2.4+.5*lift*abs(u)**24*(1-v)**4
    def ra_(u,v): return day*abs(u)**10*(1-v)**3
    def tr(u,v,q=0): g=W+(Gx-W)*min(v/vh,1); return (u*g+math.copysign(ra_(u,v),u),q*(-B*(1-v)-ra_(u,v)*.9),E+H*cao(v)+nang(u,v))
    def be(u,v,q=0): g=W+(Gx-W)*min(v/vh,1); return (q*(g+ra_(u,v)),u*B*(1-v)+math.copysign(ra_(u,v)*.9,u),E+H*cao(v)+nang(u,v))
    U=[math.copysign(1-(1-abs(t))**1.6,t) for t in np.linspace(-1,1,nu)]
    for q in(1,-1):
        g=[[tr(u,v,q) for u in U] for v in np.linspace(0,1,nv)]; s.luoi(g,'vayngoi',ngoi,lat=q<0); s.luoi([[(x,y*.985,z-.3) for x,y,z in r] for r in g],'go','#6b3a22',lat=q>0)
        g=[[be(u,v,q) for u in U] for v in np.linspace(0,vh,nv-4)]; s.luoi(g,'vayngoi',ngoi,lat=q<0); s.luoi([[(x*.985,y,z-.3) for x,y,z in r] for r in g],'go','#6b3a22',lat=q>0)
        # Diềm mái
        for P in([tr(u,0,q) for u in U],[be(u,0,q) for u in U]): dai(s,[(x,y,z-.34) for x,y,z in P],.16,.36,'go','#7d2a1a'); dai(s,[(x*1.003,y*1.003,z-.04) for x,y,z in P],.22,.12,'ngoi1','#c56a45')
        # Hồi: tam giác gỗ chạm
        a=[tr(q*.96,v,1) for v in np.linspace(vh,1,6)]; b=[tr(q*.96,v,-1) for v in np.linspace(1,vh,6)]; pts=[(q*(Gx-.9),y,z-.2) for _,y,z in a+b]; phang(s,pts if q<0 else pts[::-1],'go','#7a2c1a'); s.vao(q*(Gx-.85),0,E+H*cao(vh)+(H*(1-cao(vh)))*.38,0,1); s.cau(0,0,0,.8,'vang',VA,(16,8),(.1,1,1)); s.ra()
    # Bờ dải theo góc và theo hồi, bờ nóc
    for a in(1,-1):
        for q in(1,-1):
            P=[Vector(tr(a,v,q)) for v in np.linspace(0,vh,14)]; dai(s,[p+Vector((0,0,-.05)) for p in P],.42,.52,'vua',VOI); dai(s,[p+Vector((0,0,.47)) for p in P],.56,.1,'ngoi1',NGOI)
            dai(s,[Vector(tr(a,v,q))+Vector((-a*.1,0,-.05)) for v in np.linspace(vh,1,6)],.42,.5,'vua',VOI)
            # Đầu đao: cuộn mây vút lên
            d=(P[0]-P[2]).normalized(); d.z=0; d.normalize(); g=P[0]+Vector((0,0,.1)); C=[]
            for i in range(15): t=i/14; C.append(g+d*(1.7*sin(t*2.5)*.9)+Vector((0,0,2.1*t**1.25)))
            s.day(C,[.27*(1-t/16) for t in range(15)],7,'vua',SU)
            for t,k in((5,.55),(8,.5),(11,.4)):
                e=C[t]; s.day([e,e+d*.45*k*2+Vector((0,0,.1)),e+d*.6*k*2+Vector((0,0,.6*k*2)),e+d*.3*k*2+Vector((0,0,.8*k*2))],[.14,.11,.07,.02],6,'vua','#e6b85c')
            e=Vector(tr(a,vh,q)); s.vao(e.x,e.y,e.z+.4,0,1); con_nghe(s,q); s.ra()
    N=[(x,0,E+H-.1+.55*(abs(x)/Gx)**4) for x in np.linspace(-Gx-.1,Gx+.1,24)]; dai(s,N,.62,1.05,'vua',VOI); dai(s,[(x,y,z+1.05) for x,y,z in N],.8,.16,'ngoi1',NGOI); dai(s,[(x,y,z+.38) for x,y,z in N],.68,.22,'vua','#3f8f86')
    z=E+H+1.05
    for a in(1,-1): s.vao(a*4.9,0,z,0 if a<0 else PI,1); rong_noc(s); s.ra(); s.vao(a*Gx,0,z+.5,0 if a>0 else PI,1); dau_kim(s); s.ra()
    # Mặt nhật lửa
    s.vao(0,0,z+1.35,0,1,PI/2); s.tien(0,0,-.16,[(.02,0),(.7,0),(.78,.16),(.7,.32),(.02,.32)],24,'vang','#ffcf5a'); s.ra()
    for i in range(11):
        a=PI*(i/10)*1.3-.15*PI; e=Vector((cos(a),0,sin(a))); p=Vector((0,0,z+1.35)); w=Vector((-sin(a),0,cos(a))); s.day([p+e*.7,p+e*1.05+w*.12,p+e*(1.45+.2*(i%2))-w*.08],[.16,.12,.01],6,'son','#e8542a')
    s.hop(0,0,z-.05,1.6,.5,.65,'vua','#3f8f86')
def con_nghe(s,q): s.cau(0,-.2*q,.35,.32,'vua',SU,(10,7),(1,1.4,1)); s.cau(0,-.55*q,.75,.26,'vua',SU,(10,7)); s.ong((0,.3*q,.3),(0,.55*q,1),.1,.03,6,'vua','#e6b85c')
def dau_kim(s): s.day([(-.3,0,-.3),(.1,0,.35),(.05,0,.95),(-.4,0,1.35),(-.85,0,1.2),(-.8,0,.85)],[.42,.4,.3,.24,.16,.05],8,'vua',SU); s.cau(-.05,0,.6,.2,'vua','#e6b85c')
def rong_noc(s):
    P=[(-3.9,0,.25),(-3.4,0,1.0),(-2.7,0,1.25),(-2.0,0,.75),(-1.3,0,.4),(-.5,0,.85),(.2,0,1.45),(.9,0,1.3),(1.5,0,.8),(2.2,0,.85),(2.75,0,1.45)]
    from itertools import pairwise
    Q=[]
    for i in range(len(P)-1):
        a,b,c,d=[Vector(P[max(0,min(len(P)-1,i+j))]) for j in(-1,0,1,2)]
        for t in np.linspace(0,1,6)[:-1]: Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    n=len(Q); s.day(Q,[.05+.27*min(1,i/14) for i in range(n)],8,'vua','#4f9e92')
    for i in range(3,n-1,1):
        p=Q[i]; t=(Q[i+1]-Q[i-1]).normalized(); u=Vector((-t.z,0,t.x)); r=.05+.27*min(1,i/14); s.them([p+u*r*.9-t*.12,p+u*r*.9+t*.12,p+u*(r+.3)-t*.12],[(0,1,2)],'vua','#e6b85c')
    p=Q[-1]; s.vao(p.x+.2,0,p.z+.1,0,1,0,.2); s.cau(0,0,0,.42,'vua','#4f9e92',(10,8),(1.25,.8,.8)); s.cau(.5,0,-.02,.24,'vua','#4f9e92',(8,6),(1.4,.9,.6)); s.cau(.45,0,-.25,.18,'vua','#d9563a',(8,6),(1.5,.8,.4))
    for y in(-.18,.18): s.day([(-.1,y,.25),(-.5,y*1.6,.6),(-1.0,y*2,.7)],[.09,.07,.01],5,'vua','#e6b85c'); s.cau(.25,y*1.3,.2,.1,'vua','#ffffff'); s.day([(-.3,y,0),(-.8,y*2,.1),(-1.1,y*2,.35)],[.12,.08,.01],5,'vua','#e6b85c')
    s.ra()
    for x,z in((-1.6,.3),(1.1,.5)): s.day([(x,.2,z+.3),(x+.35,.35,z-.1),(x+.7,.3,z-.35)],[.12,.09,.06],5,'vua','#4f9e92')
def cot(s,x,y,h,r=.4,c='#6d2a18'):
    s.tien(x,y,0,[(r*1.75,0),(r*1.75,.16),(r*1.5,.2),(r*1.35,.42),(r*1.05,.5)],16,'da','#8d8a82'); s.tien(x,y,.45,[(r*.9,0),(r*1.02,h*.35),(r*.86,h)],16,'sonmai',c)
def dinh():
    s=Xay(); W,B,E,H,Gx,vh=18.5,11,6.2,10.2,12.6,.66; N=1.5
    # Nền ba cấp
    for i in range(4): s.hop(0,.3-(3-i)*.22,i*.375,36-(i*1.0)+1.2,20.5-i*.9+.8,.38,'da','#a9a090',bo=.04)
    for i in range(6): s.hop(0,-10.6-i*.46+.1,0,11,.6,N-.25*i-.02,'da','#b5ab99',bo=.03)
    for a in(-1,1): # rồng đá thành bậc
        for x in(5.8,1.9): P=[(a*x,-9.9,2.2),(a*x,-10.7,2.15),(a*x,-11.6,1.55),(a*x,-12.5,1.0),(a*x,-13.2,.75),(a*x,-13.7,1.0)]; s.day(P,[.2,.32,.34,.34,.34,.3],8,'da','#8f897b'); s.cau(a*x,-13.85,1.15,.42,'da','#8f897b',(10,8),(.9,1.2,.9)); s.hop(a*x,-11.9,0,.6,4,.75,'da','#8f897b')
    s.vao(0,0,N)
    X=[-16.2,-12.9,-9.6,-6.2,-2.4,2.4,6.2,9.6,12.9,16.2]
    for x in X:
        cot(s,x,-8.4,E-1.2); cot(s,x,-5.2,E+1.2,.44)
    for x in X[::9]:
        for y in(-1.5,2.5,6.5): cot(s,x,y,E)
    s.hop(0,1.5,0,33,13,E+1,'vua','#c58a3c'); s.hop(0,-4.75,0,32.4,.6,E+1.4,'go','#5a2313') # lõi nhà
    s.hop(0,-8.4,E-1.7,33.2,.42,.55,'sonmai',DO); s.hop(0,-8.4,E-1.05,33.6,.34,.36,'vang',VA)
    for i,(x0,x1) in enumerate(zip(X,X[1:])):
        m=(x0+x1)/2; w=x1-x0-.95; giua=3<=i<=5
        # Y môn chạm vàng treo dưới xà
        n=11; g=[[(m-w/2+w*j/(n-1),-8.4,E-1.7-t*(.5+.95*abs(2*j/(n-1)-1)**2.2)) for j in range(n)] for t in(0,1)]; s.luoi(g,'sonmai','#e0a030'); s.luoi(g,'sonmai','#e0a030',lat=True)
        for j in range(0,n,2): s.cau(g[1][j][0],-8.46,g[1][j][2]+.1,.17,'vang','#ffc857',(8,6))
        s.hop(m,-8.62,E-1.66,w*.7,.05,.42,'vang','#ffd36b')
        y=-5.12
        if giua:
            s.hop(m,y+.02,.1,w,.1,E-1.4,'sangam','#ffffff'); 
            for a in(-1,1): s.hop(m+a*(w/2-.3),y-.35,.05,.62,.12,E-1.5,'sonmai','#8e1d16',rz=a*.9)
            s.hop(m,y-.35,.05,w*.62,.9,1.35,'sonmai',DO); s.hop(m,y-.82,.5,w*.5,.06,.7,'vang',VA); s.hop(m,y-.2,1.4,w*.4,.6,.9,'vang','#e8aa3c'); s.hop(m,y-.1,2.3,w*.26,.5,1.2,'sonmai',DO); s.cau(m,y-.3,2.9,.42,'vang','#ffcf5a',(12,8),(1,.6,1.25))
            for a in(-1,1): s.ong((m+a*w*.24,y-.6,1.4),(m+a*w*.24,y-.6,2.3),.06,.1,8,'vang',VA); s.cau(m+a*w*.24,y-.6,2.4,.1,'sang','#ffd27a')
        else:
            k=4; b=w/k
            for j in range(k):
                x=m-w/2+b*(j+.5); s.hop(x,y,.1,b-.07,.14,1.9,'sonmai','#7a2616'); s.hop(x,y-.09,.35,b-.3,.05,1.35,'sonmai','#93301c'); s.hop(x,y+.08,2.0,b-.07,.05,E-3.5,'sangam','#ffffff')
                for t in range(5): s.hop(x-b/2+.1+t*(b-.2)/4,y-.02,2.0,.05,.08,E-3.5,'sonmai','#7a2616')
                for t in range(4): s.hop(x,y-.03,2.0+t*(E-3.5)/3-.03,b-.07,.08,.07,'sonmai','#7a2616')
    # Hoành phi và câu đối
    s.vao(0,-8.75,E-1.5,0,1,-.12); s.hop(0,0,0,6.6,.16,1.5,'vang','#d8962e',bo=.05); s.hop(0,-.08,.13,6.2,.1,1.24,'sonmai','#a3130f'); s.ra()
    for x in(X[3],X[4],X[5],X[6]): s.hop(x,-8.86,.95,.62,.06,3.3,'vang','#d8962e'); s.hop(x,-8.9,1.05,.5,.06,3.1,'sonmai','#a3130f')
    s.ra(); s.vao(0,0,N); mai(s,W,B,E,H,Gx,vh); s.ra()
    return [vat(s)]
def tru_bieu(h=11.5,to=1):
    s=Xay(); w=1.5*to
    s.hop(0,0,0,w*1.8,w*1.8,.5,'da','#a9a090',bo=.05); s.hop(0,0,.5,w*1.45,w*1.45,.6,'vua',VOI,bo=.08); s.hop(0,0,1.1,w,w,h*.55,'vua',VOI)
    for a in range(4): s.vao(0,0,0,a*PI/2); s.hop(0,-w/2-.02,1.5,w*.56,.06,h*.55-.8,'sonmai','#a3130f'); s.hop(0,-w/2,1.42,w*.7,.05,h*.55-.64,'vang',VA); s.ra()
    z=1.1+h*.55
    for i,(k,t,c) in enumerate(((1.35,.22,VOI),(1.6,.2,VOI),(1.2,.18,'#3f8f86'))): s.hop(0,0,z,w*k,w*k,t,'vua',c,bo=.04); z+=t
    s.hop(0,0,z,w*.8,w*.8,h*.13,'sangam','#ffffff')
    for a in(-1,1):
        for b in(-1,1): s.hop(a*w*.42,b*w*.42,z,.16,.16,h*.13,'vua',VOI)
    z+=h*.13
    for k,t,c in((1.3,.2,VOI),(1.65,.2,'#a8492c'),(1.1,.25,VOI)): s.hop(0,0,z,w*k,w*k,t,'vua',c,bo=.04); z+=t
    # Bốn chim phượng chụm đuôi thành trái dành
    for a in range(4):
        s.vao(0,0,z,a*PI/2+PI/4); s.day([(0,-.55*to,.1),(0,-.75*to,.5*to),(0,-.5*to,1.1*to),(0,-.12*to,1.7*to),(0,-.02,2.4*to)],[.2*to,.26*to,.24*to,.14*to,.02],8,'vua',SU); s.day([(0,-.7*to,.5*to),(0,-1.05*to,.75*to),(0,-1.0*to,1.05*to),(0,-1.2*to,1.0*to)],[.12*to,.1*to,.09*to,.01],6,'vua','#e6b85c'); s.ra()
    return [vat(s)]
TUONG=['#e0a63c','#d98f35','#e9c777','#cf7f3f','#e2d3a4','#d9b04e']; CHOP=['#2f6b4f','#3b7a63','#6b3a20','#2d5f6e','#40724a']
def longden(s,x,y,z,r=.42,c='#e0201a',cao=.9):
    s.ong((x,y,z+r*cao+.05),(x,y,z+r*cao+.6),.015,.015,4,'son','#3a2a1a',False); n=14
    prof=[(r*max(.32,sin(PI*(.14+.72*i/8))),-r*cao+2*r*cao*i/8) for i in range(9)]
    s.tien(x,y,z,prof,n,'longden',c)
    for i in range(n): a=i/n*TAU; s.day([(x+p*1.015*cos(a),y+p*1.015*sin(a),z+h) for p,h in prof[::2]],.012*r/.42,3,'vang','#e8b04a')
    for h,q in((r*cao,.36),(-r*cao-.09,.36)): s.tien(x,y,z+h,[(.01,0),(r*q*1.1,0),(r*q*1.1,.1),(.01,.1)],10,'vang','#e8b04a')
    for i in range(6): a=i/6*TAU; s.ong((x+.05*cos(a),y+.05*sin(a),z-r*cao-.09),(x+.09*cos(a),y+.09*sin(a),z-r*cao-.09-r*1.5),.018,.012,4,'vai','#f0b030',False)
def co_vn(s,x,y,z,rz=0,k=1):
    s.vao(x,y,z,rz,k); s.ong((0,0,0),(0,-1.3,2.0),.03,.025,6,'go','#c9a06a'); a=Vector((0,-1.3,2.0)); d=Vector((0,.55,-.835)); W=1.75; h=1.15; n=9
    def p(u,v,e=0): return (u*W+e*0,a.y+d.y*(v*h+.05)+.08*sin(u*7)*u+e,a.z+d.z*(v*h+.05)-.32*u*u)
    g=[[p(j/(n-1),i/3) for j in range(n)] for i in range(4)]; s.luoi(g,'vai','#d81a14')
    for e in(-.02,.02):
        q=[p(.5+(.3 if i%2==0 else .115)*h/W*cos(i*PI/5-PI/2),.5+(.3 if i%2==0 else .115)*sin(i*PI/5-PI/2),e) for i in range(10)]; c=p(.5,.5,e); s.them([c]+q,[(0,1+i,1+(i+1)%10) for i in range(10)],'vai','#ffd81a')
    s.ra()
def nha_co(k):
    rd=random.Random(k*7+3); s=Xay(); w=4.6; d=8; h1=3.15; h2=2.75; T=TUONG[k%6]; C=CHOP[k%5]; f=-d/2; ba=k%3==2
    s.hop(0,.8,0,w,d-1.6,h1,'vua',T); 
    for a in(-1,1): s.hop(a*(w/2-.14),f+.8,0,.28,1.7,h1,'vua',T)
    s.hop(0,f+1.55,.1,w-.5,.08,h1-.3,'sangam','#ffffff'); s.hop(0,f+.8,-.02,w,1.8,.14,'da','#a9a090')
    for r in range(3): # hàng Tết trong tiệm
        s.hop(0,f+1.3-r*.08,.45+r*.75,w-.9,.45,.06,'go','#8a5a38')
        for i in range(9): c=rd.choice(['#d8201a','#e8b030','#c8281e','#f0d060','#d8481a','#2f8a4a']); s.hop(-1.7+i*.42,f+1.25-r*.08,.51+r*.75,.3,.3,.25+rd.random()*.3,'son',c)
    s.hop(0,f+.2,.1,w-1.5,.75,.72,'go','#7a4a2a'); 
    for i in range(7): s.hop(-1.2+i*.4,f+.2,.82,.32,.5,.12+.2*rd.random(),'son',rd.choice(['#d8201a','#e8b030','#2f7a3a','#f3e6c8']))
    z=h1; tang=2 if ba else 1
    for t in range(tang):
        s.hop(0,0,z,w,d,h2,'vua',T); s.hop(0,f-.08,z-.1,w+.1,.3,.2,'vua','#f3e8d0'); s.hop(0,f-.06,z+h2-.16,w+.06,.24,.16,'vua','#f3e8d0')
        nn=2 if (k+t)%2 else 3
        for i in range(nn):
            x=(i-(nn-1)/2)*(1.95 if nn==2 else 1.42); ww=.8 if nn==2 else .62; hh=1.75
            s.hop(x,f-.01,z+.42,ww,.06,hh,'kinh','#ffffff'); s.hop(x,f-.05,z+.34,ww+.2,.14,.09,'vua','#f3e8d0'); s.hop(x,f-.05,z+.42+hh,ww+.2,.14,.1,'vua','#f3e8d0'); s.hop(x,f-.05,z+.42,.05,.05,hh,'son',C)
            for a in(-1,1):
                s.hop(x+a*(ww/2+ww*.24),f-.1,z+.42,ww*.46,.06,hh,'go',C,rz=a*.18)
                for q in range(8): s.hop(x+a*(ww/2+ww*.24),f-.15,z+.52+q*hh/8.6,ww*.36,.05,.05,'go',C,rx=.5)
        if (k+t)%2==0:
            s.hop(0,f-.45,z+.12,w-.3,.95,.1,'go','#5a3520'); s.hop(0,f-.9,z+.95,w-.3,.07,.07,'go',C)
            for i in range(19): s.hop(-(w-.4)/2+i*(w-.4)/18,f-.9,z+.2,.045,.045,.76,'go',C)
            for a in(-1,1): s.hop(a*(w-.36)/2,f-.45,z+.95,.06,.9,.07,'go',C)
            for i in range(4): x=-1.6+i*1.06; s.hop(x,f-1.02,z+.5,.5,.22,.2,'ngoi1','#a8492c'); [s.cau(x+rd.uniform(-.2,.2),f-1.02+rd.uniform(-.1,.1),z+.78+rd.random()*.12,.09,'hoa',rd.choice(['#ff5a8a','#ffd23a','#ff8a2a','#f03a3a'])) for _ in range(9)]; s.cau(x,f-1.02,z+.72,.2,'cay','#3f7a30',(8,6),(1.3,.8,.7))
        z+=h2
    # Mái ngói và tường hồi
    R=1.9
    for a,l in((-1,False),(1,True)): g=[[(x,a*(d/2+.45)*(1-t),z-.12+R*t) for x in(-w/2+.1,w/2-.1)] for t in np.linspace(0,1,4)]; s.luoi(g,'ngoi','#8a6048',False,lat=l)
    for a in(-1,1): s.them([(a*w/2,-d/2-.3,z-.1),(a*w/2,d/2+.3,z-.1),(a*w/2,.35,z+R+.3),(a*w/2,-.35,z+R+.3),(a*(w/2-.22),-d/2-.3,z-.1),(a*(w/2-.22),d/2+.3,z-.1),(a*(w/2-.22),.35,z+R+.3),(a*(w/2-.22),-.35,z+R+.3)],[(0,1,2,3),(4,7,6,5)],'vua',T); [dai(s,[(a*(w/2-.1),q*(-d/2-.32),z-.16),(a*(w/2-.1),q*-.3,z+R+.24)],.3,.2,'vua','#e9dcc0') for q in(1,-1)]; s.vao(a*(w/2+.01),0,z+.75,0,1,0,PI/2); s.tien(0,0,-.03,[(.01,.06),(.3,.06),(.36,.0)],14,'vua','#e9dcc0'); s.ra(); s.hop(a*(w/2-.11),0,z+R+.28,.4,1,.35,'vua','#e9dcc0')
    s.hop(0,0,z+R-.12,w-.3,.3,.24,'ngoi1','#8d4630')
    # Mái hiên
    if k%2: 
        g=[[(x,f-.05-1.35*t,h1-.05-.55*t) for x in np.linspace(-w/2+.05,w/2-.05,12)] for t in(0,1)]
        for j in range(11): s.luoi([r[j:j+2] for r in g],'vai',['#c8281e','#f3e6c8'][j%2],False); 
    else: g=[[(x,f-.05-1.3*(1-t),h1-.62+.6*t) for x in(-w/2,w/2)] for t in(0,1)]; s.luoi(g,'ngoi','#8a6048',False)
    for a in(-1,1): longden(s,a*1.55,f-1.05,h1-1.0,.34)
    s.hop(0,f-.62,h1+.02 if k%2 else h1-.02,2.6,.08,.62,'son',['#a3130f','#1f5a4a','#7a2616'][k%3]); s.hop(0,f-.665,h1+.09 if k%2 else h1+.05,2.4,.03,.48,'son',['#f0b83a','#f3e6c8','#f0b83a'][k%3])
    co_vn(s,w/2-.35,f,h1+1.1,0,.95)
    return [vat(s)]
