"""Đồ hội Tết giữa sân: nồi bánh chưng, ông đồ, thủy đình rối nước, trụ đèn, lan can, kệ hoa, tranh, người ngồi."""
from chung import *
import dinh as DI,cay
DA_='#e8b088'
def ngoi(k,c='#2a4a9a',q='#26262e',khan=True,toc='#1c1512',tay=0,rau=False):
    """Người ngồi khoanh chân trên chiếu, mặt hướng -Y."""
    s=Xay(); s.tien(0,.05,0,[(.36,.02),(.38,.12),(.26,.3)],14,'vai',q)
    for a in(-1,1): s.day([(a*.16,.05,.16),(a*.4,-.2,.14),(a*.06,-.36,.1)],[.12,.12,.08],7,'vai',q)
    s.tien(0,.05,.14,[(.27,0),(.22,.28),(.23,.52),(.2,.64),(.075,.72)],12,'vai',c); s.ong((0,.05,.84),(0,.05,.95),.06,.055,8,'da_ng',DA_); s.cau(0,.03,1.07,.145,'da_ng',DA_,(14,10),(.92,.98,1.12)); s.cau(0,.065,1.12,.155,'son',toc,(12,8))
    if khan: s.tien(0,.05,1.13,[(.15,0),(.19,.03),(.185,.11),(.12,.13),(.01,.13)],16,'vai',c)
    if rau: s.day([(0,-.1,1.0),(0,-.15,.86),(0,-.13,.72)],[.06,.05,.01],6,'son','#f2efe8')
    for a in(-1,1): s.cau(a*.05,-.107,1.08,.014,'mat','#1a1210',(6,4))
    for a in(-1,1):
        P=[(a*.21,.05,.74),(a*.34,-.08,.52),(a*.16,-.36,.44)] if tay==0 or a<0 else [(a*.21,.05,.74),(a*.36,-.14,.62),(a*.14,-.46,.62)]
        s.day(P,[.075,.065,.05],7,'vai',c); s.cau(*P[-1],.05,'da_ng',DA_,(7,5))
    if tay: s.ong((.14,-.46,.8),(.1,-.52,.42),.018,.012,5,'go','#8a5a2a'); s.ong((.1,-.52,.42),(.09,-.535,.34),.022,.004,5,'son','#120d0c')
    return [vat(s)]
def noi():
    """Bếp ba hòn đầu rau, củi cháy, nồi bánh chưng lớn."""
    s=Xay(); rd=random.Random(2); s.tien(0,0,0,[(1.15,0),(1.1,.03),(.01,.05)],20,'da','#4a4038')
    for i in range(3): a=i*TAU/3+.5; s.hop(.72*cos(a),.72*sin(a),0,.4,.34,.42,'da','#8a5a48',rz=a,bo=.05)
    for i in range(9): a=i*TAU/9+.2; r=1.2+.2*rd.random(); s.ong((r*cos(a),r*sin(a),.1),(.2*cos(a),.2*sin(a),.2),.07,.06,7,'go','#7a5030')
    for i in range(16):
        a=i*TAU/16; r=.74+.2*((i*.618)%1); h=.42+.34*rd.random(); s.day([(r*cos(a),r*sin(a),.1),(r*cos(a)*1.05,r*sin(a)*1.05,.1+h*.5),(r*cos(a)*.8+.05,r*sin(a)*.8,.1+h)],[.13,.1,.01],6,'son',['#ff7a10','#ffa81e','#f04a0c'][i%3])
    s.tien(0,0,.42,[(.02,0),(.74,.02),(.84,.12),(.86,1.02),(.92,1.05),(.92,1.12),(.84,1.12),(.82,1.02),(.02,1.0)],26,'kim','#7d858c')
    for z in(.72,1.18): s.tien(0,0,z,[(.862,-.02),(.885,0),(.862,.02)],26,'kim','#b9c0c6')
    for a in(-1,1): s.day([(a*.86,-.16,1.3),(a*1.08,-.12,1.36),(a*1.08,.12,1.36),(a*.86,.16,1.3)],.04,6,'kim','#b9c0c6')
    # Bánh nổi trong nước sôi, lá dong phủ miệng
    for i,(x,y) in enumerate(((-.3,-.25),(.32,-.2),(-.05,.34),(.4,.32),(-.45,.2))): s.hop(x,y,1.36,.44,.44,.16,'la','#3f7a34',rz=i*.5,bo=.02); s.hop(x,y,1.37,.03,.46,.165,'vai','#e8dcae',rz=i*.5); s.hop(x,y,1.37,.46,.03,.165,'vai','#e8dcae',rz=i*.5)
    return [vat(s)]
def goi_banh():
    """Nong lá dong, gạo nếp, đậu xanh, thịt và bánh đang gói."""
    s=Xay(); rd=random.Random(5)
    def nong(x,y,r,c): s.tien(x,y,.02,[(r,0),(r*1.04,.1),(r*.97,.11),(r*.93,.04),(.01,.04)],22,'la','#d9b26a'); s.tien(x,y,.05,[(r*.86,0),(r*.6,.07),(.01,.1)],18,'vai',c)
    nong(0,0,.62,'#f6f1e0'); nong(1.15,.25,.42,'#f0c63a'); nong(-1.1,.3,.4,'#d98a78')
    for i in range(12): a=rd.uniform(-.5,.5); s.vao(-.75+.03*i,-.72+.02*i,.03+.012*i,a); s.luoi([[(x,y*(1-abs(x)**2*1.2),.05*abs(y)) for x in np.linspace(-.62,.62,5)] for y in(-.17,0,.17)],'la',['#3f8a36','#4f9a40','#2f7a30'][i%3],False); s.ra()
    for x,y,r in((.55,-.75,.1),(.98,-.62,.5)): s.hop(x,y,.02,.4,.4,.14,'la','#3f7a34',rz=r,bo=.02); s.hop(x,y,.022,.03,.42,.145,'vai','#e8dcae',rz=r); s.hop(x,y,.022,.42,.03,.145,'vai','#e8dcae',rz=r)
    return [vat(s)]
def ban_do():
    """Án thư thấp, giấy đỏ, nghiên mực, ống bút."""
    s=Xay(); s.hop(0,0,.32,1.9,.86,.08,'sonmai','#8a1a12',bo=.02); s.hop(0,0,.24,1.7,.7,.08,'sonmai','#5a120c')
    for a in(-1,1):
        for b in(-1,1): s.day([(a*.82,b*.32,.28),(a*.9,b*.36,.14),(a*.84,b*.33,0)],[.07,.055,.05],6,'sonmai','#5a120c')
    s.hop(-.05,-.02,.402,.62,.7,.012,'son','#e0261c'); s.hop(.62,-.1,.402,.3,.22,.07,'da','#22201f',bo=.02); s.tien(.62,.22,.4,[(.09,0),(.1,.2),(.085,.2),(.02,.05)],12,'vua','#3f6ea8')
    for i in range(4): a=i*1.6; s.ong((.62+.03*cos(a),.22+.03*sin(a),.45),(.62+.1*cos(a),.22+.1*sin(a),.86),.012,.014,5,'go','#c9a06a')
    for i in range(3): s.ong((-.82+.02*i,-.3,.45+.0*i+.05*(i==2)),(-.82+.02*i,.3,.45+.05*(i==2)),.05,.05,10,'son',['#e0261c','#f0b83a','#c81a14'][i])
    return [vat(s)]
def gia_chu():
    """Giá tre treo tranh chữ, tranh gắn ở web."""
    s=Xay()
    for a in(-1,1): s.ong((a*1.9,0,0),(a*1.9,0,2.5),.06,.05,8,'go','#c9a558'); s.ong((a*1.9,.55,0),(a*1.9,0,1.7),.045,.04,7,'go','#c9a558'); [s.tien(a*1.9,0,z,[(.062,-.02),(.072,0),(.062,.02)],8,'go','#8a6a30') for z in(.5,1,1.5,2)]
    s.ong((-2.15,0,2.4),(2.15,0,2.4),.055,.055,8,'go','#c9a558'); s.ong((-2,0,.45),(2,0,.45),.035,.035,7,'go','#c9a558')
    return [vat(s)]
def thuy_dinh():
    """Nhà rối nước: sàn trên cọc, mành tre, hai tầng mái cong, cờ phướn."""
    s=Xay(); W,B=3.0,1.75; D='#a3201c'
    for x in(-2.6,-.9,.9,2.6):
        for y in(-1.4,1.4): s.ong((x,y,-.6),(x,y,.5),.14,.13,8,'da','#8d8a82')
    s.hop(0,0,.4,6.2,3.7,.22,'sonmai','#8a1a12',bo=.04); s.hop(0,0,.62,5.9,3.4,.06,'go','#b07a48'); [s.hop(x,-1.86,.44,.5,.06,.12,'vang','#e8b04a') for x in np.linspace(-2.6,2.6,7)]
    for x in(-2.5,-.95,.95,2.5):
        for y in(-1.3,1.3): s.tien(x,y,.66,[(.2,0),(.2,.08),(.13,.12),(.13,2.3)],12,'sonmai',D); s.tien(x,y,2.6,[(.14,0),(.17,.06),(.14,.12)],12,'vang','#e8b04a')
    s.hop(0,-1.3,2.72,5.4,.16,.26,'sonmai',D); s.hop(0,1.3,2.72,5.4,.16,.26,'sonmai',D); [s.hop(a*2.5,0,2.72,.16,2.8,.26,'sonmai',D) for a in(-1,1)]; s.hop(0,-1.39,2.76,4.6,.04,.17,'vang','#e8b04a')
    # Mành tre che nghệ nhân
    for k,(x0,x1) in enumerate(((-2.36,-1.08),(-.82,.82),(1.08,2.36))):
        for i in range(17): z=.72+i*.118; s.ong((x0,-1.2,z),(x1,-1.2,z),.05,.05,5,'go',['#c9a558','#b8923f','#d8b86a'][(i+k)%3],nap=False)
    for x in(-2.36,-.82,1.08): s.hop(x+.65 if x!=-.82 else 0,-1.27,1.5,.34,.02,.5,'son','#e0261c')
    for a in(-1,1): s.hop(a*2.45,0,.7,.05,2.4,1.9,'go','#7a4a2a')
    s.hop(0,1.25,.7,4.8,.05,1.9,'go','#7a4a2a')
    s.vao(0,0,2.9,0,.19); q=DI.rong_noc,DI.dau_kim,DI.con_nghe
    DI.con_nghe=lambda *a:None
    DI.mai(s,18.5,11.5,0,7.6,11.5,.66,nu=20,nv=8); DI.rong_noc,DI.dau_kim,DI.con_nghe=q; s.ra()
    for a in(-1,1): s.ong((a*2.95,-1.7,.6),(a*2.95,-1.7,3.3),.035,.03,6,'go','#c9a558'); s.luoi([[(a*(2.95+u*.5),-1.7-.05*sin(u*5),3.25-v*1.5-.12*u) for u in np.linspace(0,1,5)] for v in(0,1)],'vai',['#e0261c','#f0b83a'][a>0],True)
    return [vat(s)]
def teu():
    """Chú Tễu: rối gỗ sơn, bụng phệ, tay giơ."""
    s=Xay(); s.tien(0,0,-.1,[(.3,0),(.36,.2),(.3,.42)],14,'son','#d8201a'); s.tien(0,0,.3,[(.3,0),(.31,.16),(.24,.42),(.09,.52)],14,'da_ng','#f0b890'); s.cau(0,0,1.02,.25,'da_ng','#f0b890',(14,10))
    for a in(-1,1): s.cau(a*.17,.03,1.24,.09,'son','#1c1512'); s.cau(a*.09,-.225,1.05,.028,'mat','#1a1210',(6,4)); s.cau(a*.14,-.19,.97,.05,'da_ng','#f08a7a'); s.day([(a*.25,0,.68),(a*.46,-.05,.8),(a*.5,-.08,1.12)],[.075,.065,.05],7,'da_ng','#f0b890'); s.luoi([[(a*(.12+.13*u),-.2-.12*u,.3+.42*v) for u in(0,1)] for v in(0,1)],'son','#d8201a')
    s.day([(-.09,-.235,.93),(0,-.26,.9),(.09,-.235,.93)],.018,5,'son','#a3130f'); return [vat(s)]
def rong_nuoc():
    """Rồng rối nước: ba khúc nhô khỏi mặt nước, phun tia."""
    s=Xay(); X='#1f9a5a'; V='#f0b83a'
    for i,(x,r) in enumerate(((.0,.42),(1.15,.36),(2.15,.28))):
        P=[(x-.42*r/.42,0,-.25),(x-.3*r/.42,0,.25*r/.36),(x,0,.55*r/.42),(x+.3*r/.42,0,.25*r/.36),(x+.42*r/.42,0,-.25)] if i else [(.4,0,-.25),(.28,0,.3),(.05,0,.72),(-.22,0,1.0),(-.5,0,1.05)]
        s.day(P,[r*.44,r*.5,r*.52,r*.5,r*.42],9,'sonmai',X)
        for a,b in zip(P[:-1],P[1:]):
            for t in(.2,.7): p=Vector(a).lerp(Vector(b),t); d=(Vector(b)-Vector(a)).normalized(); n=Vector((-d.z,0,d.x)); n=n if n.z>-.2 or i==0 else -n; s.them([p+n*r*.45-d*.09,p+n*r*.45+d*.09,p+n*(r*.45+.2)],[(0,1,2)],'son','#e8542a')
    s.cau(-.66,0,1.05,.27,'sonmai',X,(12,8),(1.3,.95,.85)); s.cau(-.98,0,1.0,.17,'sonmai',X,(10,7),(1.3,1,.7)); s.cau(-.95,0,.86,.13,'son','#e0261c',(10,6),(1.4,.9,.45))
    for a in(-1,1): s.cau(-.76,a*.17,1.2,.07,'vua','#ffffff'); s.cau(-.81,a*.2,1.21,.035,'mat','#1a1210'); s.day([(-.55,a*.12,1.24),(-.35,a*.22,1.48),(-.1,a*.24,1.5)],[.05,.04,.01],6,'vang',V); s.day([(-1.05,a*.12,1.02),(-1.25,a*.26,1.1),(-1.4,a*.3,1.0)],[.022,.018,.006],5,'vang',V)
    for i in range(7): a=i*TAU/7; s.day([(-.42,.1*cos(a),1.02+.12*sin(a)),(-.2,.32*cos(a),1.02+.34*sin(a))],[.07,.01],5,'son','#f0b83a')
    return [vat(s)]
def tru_den():
    """Trụ đèn sơn son, lồng đèn tròn lớn trên đầu."""
    s=Xay(); s.hop(0,0,0,.62,.62,.16,'da','#cfc3aa',bo=.03); s.tien(0,0,.16,[(.24,0),(.24,.06),(.13,.14),(.13,1.05),(.2,1.12),(.2,1.18)],14,'sonmai','#b3160f'); [s.tien(0,0,z,[(.132,-.025),(.15,0),(.132,.025)],14,'vang','#e8b04a') for z in(.5,.9)]
    n=20; P=[]
    for i in range(9):
        t=-PI/2+PI*(.12+.76*i/8); P.append([((.5*cos(t))*(1-.05*(j%2))*cos(j*TAU/n),(.5*cos(t))*(1-.05*(j%2))*sin(j*TAU/n),1.72+.46*sin(t)) for j in range(n+1)])
    s.luoi(P,'son','#d81a10'); [s.tien(0,0,z,[(.2,0),(.22,.05),(.2,.1),(.01,.1)],14,'vang','#e8b04a') for z in(1.24,2.12)]
    s.tien(0,0,2.22,[(.05,0),(.05,.12),(.09,.17),(.01,.28)],10,'vang','#e8b04a'); return [vat(s)]
def lan_can():
    """Một nhịp lan can đá trắng, trụ búp sen, dài 1 đơn vị theo X."""
    s=Xay(); s.hop(0,0,0,1,.2,.1,'da','#e6dcc6',bo=.015); s.hop(0,0,.4,1,.11,.08,'da','#efe6d2',bo=.015); s.hop(0,0,.1,1,.05,.3,'da','#d9ceb6')
    for x in(-.25,.25): s.tien(x,-.03,.25,[(.11,-.01)],10,'da','#c8281e') if 0 else s.hop(x,0,.16,.32,.07,.18,'da','#f2ead8',bo=.01)
    s.hop(-.5,0,0,.18,.22,.56,'da','#efe6d2',bo=.02); s.tien(-.5,0,.56,[(.06,0),(.11,.07),(.1,.15),(.01,.27)],10,'da','#f0b0b8'); return [vat(s)]
def ke_hoa():
    """Kệ tre ba bậc bày chậu cúc, thược dược thẳng hàng. Mặt trước -Y."""
    s=Xay(); rd=random.Random(8); M=['#ffc21e','#ff4f86','#ff7a1c','#f6f0e6','#e02a3a']
    for b in range(3):
        y=-.6+b*.6; z=.12+b*.3; s.hop(0,y,z,4.6,.56,.06,'go','#c08a4c',bo=.01); [s.hop(x,y,0,.08,.5,z,'go','#8a5a30') for x in(-2.2,0,2.2)]
        for i in range(8):
            x=-2.0+i*.571; c=M[(i//2+b)%5]; s.tien(x,y,z+.06,[(.13,0),(.19,.2),(.21,.21),(.17,.21)],10,'vua',['#b5532e','#3f6ea8','#e9ddc0'][(i+b)%3])
            s.cau(x,y,z+.4,.21,'cay','#4f8a34',(8,5),(1,1,.75)); 
            for j in range(9): a=j*2.4; r=.2*((j+.5)/9)**.5; s.cau(x+r*cos(a),y+r*sin(a),z+.55-.35*r+.02*rd.random(),.075,'hoa',c,(6,4),(1,1,.65))
    return [vat(s)]
def cau_da():
    """Cầu ván ra thủy đình."""
    s=Xay(); [s.hop(0,i*.26,.0,1.1,.23,.07,'go',['#b07a48','#a06c3c'][i%2]) for i in range(7)]; return [vat(s)]
