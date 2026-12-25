import sys,os; D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D)
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from dung import *
TR='#f3ece0'; GO='#8a5a38'; TH='#3b3f45'
def cua_so(x,z,s,w=1.0,h=1.35,chop=None,y=0,den=False,ac=False):
    s.hop(x,y+.03,z,w,.05,h,'den' if den else 'kinh','#ffffff')
    for dx in(-1,1): s.hop(x+dx*w/2,y-.05,z-.04,.09,.16,h+.08,'son',TR)
    s.hop(x,y-.05,z+h,w+.18,.18,.1,'son',TR); s.hop(x,y-.1,z-.12,w+.3,.28,.1,'son',TR); s.hop(x,y-.02,z,.05,.07,h,'son',TR); s.hop(x,y-.02,z+h*.62,w,.07,.05,'son',TR)
    if chop:
        for dx in(-1,1):
            s.hop(x+dx*(w/2+.28),y-.06,z,.46,.06,h,'go',chop)
            for i in range(5): s.hop(x+dx*(w/2+.28),y-.1,z+.12+i*h/5.4,.36,.05,.06,'go',chop,rx=.5)
    if ac: cuc_nong(s,x+.9,y-.25,z-.55)
def cuc_nong(s,x,y,z):
    s.hop(x,y,z,.8,.34,.58,'son','#e8e6df',bo=.03); s.tien(0,0,0,[(0,0)],3,'son',TH) if 0 else None
    s.vao(x-.12,y-.18,z+.29,0,1,math.pi/2); s.tien(0,0,0,[(.23,0),(.23,.03),(.02,.03)],12,'son','#565b60'); s.ra()
def lan_can(s,x0,x1,y,z,h=.95,c=TH,kieu=0,sau=0):
    s.hop((x0+x1)/2,y,z+h,x1-x0+.06,.07,.06,'son',c); s.hop((x0+x1)/2,y,z+.1,x1-x0,.04,.04,'son',c)
    n=int((x1-x0)/.17)
    for i in range(n+1): s.ong((x0+(x1-x0)*i/n,y,z+.1),(x0+(x1-x0)*i/n,y,z+h),.018,.018,4,'son',c,False)
    if sau:
        for x in(x0,x1):
            s.hop(x,y+sau/2,z+h,.06,sau,.06,'son',c)
            for i in range(int(sau/.2)): s.ong((x,y+.2*i+.1,z),(x,y+.2*i+.1,z+h),.018,.018,4,'son',c,False)
def chau(s,x,y,z,k=1,seed=1,c='#4c8a35'):
    s.tien(x,y,z,[(.12*k,0),(.18*k,.3*k),(.2*k,.3*k),(.15*k,.27*k)],8,'ngoi1','#b5623c'); s.cau(x,y,z+.5*k,.3*k,'cay',c,(7,5),(1,1,.95),.5,seed)
def mai(s,w,d,z,cao,mat='ngoi',c='#ffffff',chia=6,cong=.25,dua=.35,gan=True,y0=0):
    """Mái hai dốc, sống mái dọc X, hơi võng như mái cổ."""
    W=w/2+dua; Dd=d/2+dua
    def p(u,v,e,up=0):
        t=abs(v); x=u*W; y=e*t*Dd; zz=z+cao*(1-t)-math.sin(t*math.pi)*cong*.45+cong*(abs(u)**4)*t*.9+cong*.12*abs(u)**3+up; return (x,y+y0,zz)
    for e in(-1,1):
        g=[[p(-1+2*i/8,j/chia,e) for i in range(9)] for j in range(chia+1)]; s.luoi(g,mat,c,True,lat=e>0)
        g2=[[p(-1+2*i/8,j/2,e,-.1) for i in range(9)] for j in range(3)]; s.luoi(g2,'go','#6b4a30',True,lat=e<0)
        s.day([p(-1+2*i/8,1.0,e,-.03) for i in range(9)],.06,5,'ngoi1','#a8583a')
        if gan:
            n=int(2*W/.42)
            for k in range(n+1):
                u=-1+2*k/n; s.day([p(u,j/4,e,.03) for j in range(5)],.075,5,'ngoi1',(0.42,0.13,0.06) if k%3 else (0.34,0.10,0.05))
    s.day([p(-1.02+2.04*i/10,0,1,.08) for i in range(11)],.13,7,'ngoi1','#8e4a33')
    return W,Dd
def hoi(s,w,d,z,cao,c,mat='vua'):
    for e in(-1,1): s.them([(e*w/2,-d/2,z),(e*w/2,d/2,z),(e*w/2,0,z+cao*.96)],[(0,1,2) if e>0 else (2,1,0)],mat,c)
def nha_ong(ten,w,d,tang,son,chop,mai_kieu,cua,bang=None,seed=0):
    s=Xay(); rd=random.Random(seed); H=3.2; h=tang*H; f=-d/2
    s.hop(0,0,-.1,w+.3,d+.5,.22,'betong','#b9b3a8'); s.hop(0,0,.1,w,d,h,'vua',son)
    for e in(-1,1): s.hop(e*(w/2-.12),f-.05,.1,.26,.16,h,'vua',TR)
    for t in range(1,tang+1): s.hop(0,f-.04,.1+t*H-.16,w+.12,.24,.18,'son',TR)
    s.vao(0,f,0)
    if cua=='cuon':
        s.hop(0,.0,.12,w-.9,.1,2.5,'ton','#aab4ba'); s.hop(0,-.05,2.6,w-.7,.3,.3,'son',TH)
    elif cua=='go':
        for i in range(4): s.hop(-1.05+i*.7,-.03,.12,.66,.1,2.5,'go',chop); s.hop(-1.05+i*.7,-.09,1.3,.42,.03,1.05,'den' if i in(1,2) else 'kinh','#ffffff')
    else:
        s.hop(-.55,-.02,.12,1.9,.08,2.4,'den','#ffffff'); s.hop(1.05,-.04,.12,.95,.1,2.4,'go',chop)
        for x in(-1.5,-.55,.4): s.hop(x,-.07,.12,.06,.08,2.4,'son',TH)
    # Mái hiên vải sọc cong
    if bang:
        n=8
        for i in range(n):
            x0=-w/2+.1+(w-.2)*i/n; x1=x0+(w-.2)/n
            s.luoi([[(x0,-.05-1.25*t,3.05-.75*t*t),(x1,-.05-1.25*t,3.05-.75*t*t)] for t in(0,.35,.7,1)]+[[(x0,-1.3,2.12),(x1,-1.3,2.12)]],'vai',bang if i%2 else '#f6efe2',True,lat=True)
        for x in(-w/2+.2,w/2-.2): s.ong((x,-1.25,.1),(x,-1.25,2.3),.03,.03,5,'son',TH)
    for t in range(1,tang):
        z=.1+t*H
        if t%2==1:
            s.hop(0,-.55,z-.05,w-.1,1.15,.16,'betong',TR); lan_can(s,-w/2+.12,w/2-.12,-1.06,z+.1,.95,TH,sau=.95)
            s.hop(0,-.01,z+.12,1.7,.06,2.25,'den' if rd.random()<.6 else 'kinh','#ffffff')
            for x in(-.87,0,.87): s.hop(x,-.05,z+.12,.08,.12,2.3,'go',chop)
            s.hop(0,-.05,z+2.37,1.9,.14,.1,'son',TR)
            for k in range(rd.randint(2,3)): chau(s,-w/2+.45+k*.75*rd.uniform(.9,1.3),-.85,z+.11,rd.uniform(.8,1.15),seed*7+k,rd.choice(['#4c8a35','#6aa03c','#3d7a3a']))
            if rd.random()<.8: cuc_nong(s,w/2-.55,-.25,z+.12)
        else:
            for x in(-.9,.9): cua_so(x,z+.85,s,.95,1.45,chop,0,rd.random()<.5)
    s.ra()
    for e in(-1,1): 
        for t in range(tang): s.hop(e*(w/2+.02),.6,1.1+t*H,.06,.9,1.1,'kinh','#ffffff')
    top=.1+h
    if mai_kieu=='ngoi': hoi(s,w,d,top,1.7,son); mai(s,w,d,top+.02,1.75,cong=.18,dua=.35)
    else:
        for x,y,a,b in((0,f+.08,w,.16),(0,-f-.08,w,.16),(-w/2+.08,0,.16,d),(w/2-.08,0,.16,d)): s.hop(x,y,top,a,b,.75,'vua',son)
        s.hop(0,f+.08,top+.75,w+.14,.3,.1,'son',TR); s.hop(0,0,top,w-.3,d-.3,.05,'betong','#a09a90')
        s.hop(-.6,1.0,top,w*.5,1.9,2.2,'vua',son); s.hop(-.6,1.0,top+2.2,w*.5+.4,2.4,.14,'ton','#b0563f' if mai_kieu=='ton' else '#8d9aa0')
        # Bồn nước inox nằm ngang trên chân sắt
        s.vao(w/2-.85,-.2,top+1.0,0,1,0,math.pi/2); s.tien(0,0,-.75,[(.02,-.12),(.35,-.04),(.44,.08),(.44,1.42),(.35,1.54),(.02,1.62)],14,'kim','#dfe6ea'); s.ra()
        for x in(-.5,.5):
            for y in(-.3,.3): s.ong((w/2-.85+x,-.2+y,top),(w/2-.85+x,-.2+y,top+.62),.03,.03,4,'son',TH)
        for k in range(2): chau(s,-w/2+.5+k*.8,f+.55,top+.05,1.2,seed+k+20)
        if mai_kieu=='ton':
            s.luoi([[(-w/2-.1+(w+.2)*i/2,f+.2-.4+j*1.5,top+2.55-j*.14) for i in range(3)] for j in range(3)],'ton','#5f8fa8',False); 
            for x in(-w/2+.15,w/2-.15): s.ong((x,f+.2,top+.7),(x,f+.2,top+2.5),.035,.035,5,'son',TH)
    return s.ra_vat(ten)
O=[]
O.append(nha_ong('ong0',4.2,6.4,2,'#e8b04a','#2f6f63','ngoi','go','#c8402f',1))
O.append(nha_ong('ong1',4.0,6.4,3,'#7fb7c4','#e9e2d2','bang','kinh','#2f7fa8',2))
O.append(nha_ong('ong2',4.2,6.4,2,'#d98a7a','#7a3f2a','ngoi','cuon',None,3))
O.append(nha_ong('ong3',4.0,6.4,3,'#efe3c4','#3f7f8c','ton','go','#d98a2b',4))
O.append(nha_ong('ong4',4.2,6.4,2,'#9cc08c','#6b4a30','bang','kinh','#3c8f63',5))
def nha_ngoi(ten,w,d,son,cot,seed):
    s=Xay(); h=2.7; s.hop(0,-.5,-.1,w+.8,d+2.0,.45,'da','#cfc6b6'); s.hop(0,0,.35,w,d,h,'vua',son); f=-d/2
    s.hop(0,f-1.6,-.1,2.4,.5,.22,'da','#cfc6b6')
    hoi(s,w,d,h+.35,2.3,son); mai(s,w,d,h+.33,2.35,cong=.5,dua=.55)
    s.luoi([[(-w/2-.5+(w+1)*i/6,f+.1-1.7*t,h+.35-.75*t-.12*math.sin(t*3.14)) for i in range(7)] for t in(0,.33,.66,1)],'ngoi','#ffffff',True,lat=True)
    for k in range(int((w+1)/.42)+1): s.day([(-w/2-.5+k*.42,f+.1-1.7*t,h+.4-.75*t-.12*math.sin(t*3.14)) for t in(0,.5,1)],.07,5,'ngoi1',(0.40,0.12,0.06) if k%3 else (0.32,0.1,0.05))
    for i in range(5): x=-w/2+.1+(w-.2)*i/4; s.ong((x,f-1.35,.35),(x,f-1.35,2.45),.11,.1,8,'go',cot); s.tien(x,f-1.35,.33,[(.2,0),(.2,.1),(.13,.18)],8,'da','#bdb5a6')
    s.hop(0,f-1.35,2.42,w+.3,.16,.18,'go',cot)
    for i in range(6): s.hop(-1.5+i*.6,f-.04,.35,.56,.08,2.2,'go',cot); s.hop(-1.5+i*.6,f-.09,1.5,.4,.03,.85,'den' if i%3 else 'kinh','#ffffff')
    for x in(-w/2+1.1,w/2-1.1): cua_so(x,1.25,s,1.0,1.1,cot,f)
    for k in range(4): chau(s,(-1,1)[k%2]*(w/2-.2-.5*(k//2)),f-1.75,.3,1.3,seed+k)
    # Chum nước
    s.tien(w/2+.55,f+.4,-.05,[(.25,0),(.45,.35),(.42,.7),(.27,.85),(.31,.92)],12,'ngoi1','#7a4a34')
    return s.ra_vat(ten)
O.append(nha_ngoi('ngoi0',7.6,4.4,'#efd9a2','#6d3f26',1)); O.append(nha_ngoi('ngoi1',7.0,4.2,'#f2ede0','#4f6b4a',2))
def khach_san():
    s=Xay(); w,d=8.4,6.2; f=-d/2; H=3.0; n=7
    s.hop(0,0,-.1,w+1.2,d+1.4,.35,'da','#d8cfc0',bo=.06); s.hop(0,0,.25,w+.5,d+.5,3.6,'vua','#e9ddc6'); s.hop(0,0,3.85,w+.9,d+.9,.25,'son','#f7f2e8')
    s.hop(0,f-.3,.25,5.6,.1,2.9,'den','#ffffff')
    for x in(-2.8,-1.4,0,1.4,2.8): s.hop(x,f-.38,.25,.12,.14,3.0,'kim','#c9a24a')
    s.luoi([[(-2.4+4.8*i/4,f-.3-1.9*t,3.5+.25*math.sin(t*3.1)) for i in range(5)] for t in(0,.5,1)],'son','#8e2430',True,lat=True)
    for x in(-2.2,2.2): s.ong((x,f-2.1,.2),(x,f-2.1,3.5),.08,.08,8,'kim','#c9a24a')
    s.hop(0,0,4.1,w,d,n*H,'vua','#f4eee2')
    for e in(-1,1): s.hop(e*(w/2-.35),f-.1,4.1,.75,.35,n*H+.6,'vua','#d9a566')
    rd=random.Random(9)
    for t in range(n):
        z=4.1+t*H; s.hop(0,f-.6,z-.06,w-1.5,1.2,.18,'son','#ffffff')
        s.hop(0,f-1.16,z+.12,w-1.55,.05,.95,'kinh','#cfe6ea'); s.hop(0,f-1.16,z+1.06,w-1.5,.08,.06,'kim','#d8dde0')
        for i in range(3):
            x=-2.3+i*2.3; s.hop(x,f-.03,z+.1,1.75,.08,2.4,'den' if rd.random()<.45 else 'kinh','#ffffff')
            for q in(-.9,0,.9): s.hop(x+q,f-.08,z+.1,.07,.1,2.45,'son',TH)
            if rd.random()<.5: chau(s,x+.9,f-.9,z+.1,.9,t*5+i)
        for x in(-1.15,1.15): s.hop(x,f-.6,z+.1,.12,1.1,2.8,'vua','#f4eee2')
        for e in(-1,1):
            for y in(-1.6,0,1.6): s.hop(e*(w/2+.02),y,z+.7,.08,1.0,1.5,'den' if rd.random()<.35 else 'kinh','#ffffff')
    for t in range(n): # mặt sau
        for x in(-2.8,-.95,.95,2.8): s.hop(x,d/2+.02,4.1+t*H+.7,1.1,.08,1.5,'den' if rd.random()<.35 else 'kinh','#ffffff'); s.hop(x,d/2+.08,4.1+t*H+.58,1.3,.2,.1,'son','#ffffff')
    top=4.1+n*H
    s.hop(0,0,top,w+.5,d+.5,.3,'son','#ffffff',bo=.05); s.hop(0,.9,top+.3,4.2,2.8,2.2,'vua','#d9a566'); s.hop(0,.9,top+2.5,4.8,3.4,.2,'son','#ffffff')
    s.hop(-1.2,f+1.1,top+.3,4.6,1.7,.35,'son','#ffffff'); s.hop(-1.2,f+1.1,top+.55,4.3,1.45,.12,'nuocxanh','#38c6d8'); lan_can(s,-w/2,w/2,f-.1,top+.3,.9,'#d8dde0')
    # Biển hiệu đứng
    s.hop(w/2+.45,f+.6,top-9,.25,1.1,8.6,'son','#8e2430',bo=.04)
    for i in range(6): s.hop(w/2+.59,f+.6,top-8.6+i*1.4,.05,.75,.95,'den','#fff2cc')
    for k in range(6): chau(s,(-1,1)[k%2]*(3.4-.0*k),f-.9-.0*k-(k//2)*.0+(k//2)*.0,.25+.0*k,1.7,60+k)
    return s.ra_vat('khachsan',1.6)
O.append(khach_san())
def nha_con(ten,son,mk,cot):
    s=Xay(); w,d,h=2.6,2.8,3.4; f=-d/2; s.hop(0,0,0,w+.2,d+.3,.18,'betong','#b9b3a8'); s.hop(0,0,.18,w,d,h,'vua',son); s.hop(0,f-.05,1.95,w+.1,.2,.14,'son',TR)
    s.hop(-.45,f-.03,.18,.8,.08,1.6,'go',cot); s.hop(.6,f-.03,.75,.85,.08,.9,'den','#ffffff'); s.hop(.6,f-.08,.65,1.05,.16,.08,'son',TR)
    s.hop(0,f-.3,2.05,w-.2,.6,.1,'son',TR); s.hop(0,f-.56,2.5,w-.2,.06,.06,'son',TH)
    for i in range(9): s.hop(-w/2+.15+i*(w-.3)/8,f-.56,2.12,.04,.04,.4,'son',TH)
    for x in(-.6,.6): s.hop(x,f-.03,2.2,.65,.08,1.1,'kinh' if x<0 else 'den','#ffffff')
    if mk=='ngoi': hoi(s,w,d,h+.18,1.25,son); mai(s,w,d,h+.18,1.3,cong=.2,dua=.28,chia=3)
    else:
        s.hop(0,0,h+.18,w+.16,d+.16,.16,'son',TR); s.hop(-.3,.4,h+.3,1.3,1.3,.9,'vua',son); s.hop(-.3,.4,h+1.2,1.6,1.6,.1,'ton','#b0563f'); s.tien(.85,-.5,h+.3,[(.34,0),(.34,.75),(.12,.9)],10,'kim','#dfe6ea')
    return s.ra_vat(ten,0)
O+= [nha_con('con0','#e8b04a','ngoi','#2f6f63'),nha_con('con1','#8cc0cc','bang','#e9e2d2'),nha_con('con2','#df9484','ngoi','#7a3f2a')]
def hai_dang():
    s=Xay(); r=lambda z:2.3-1.05*(z/15)**.8; P=[(r(z),z) for z in [i*15/20 for i in range(21)]]
    s.tien(0,0,-.3,[(3.3,0),(3.3,.5),(2.7,.62),(2.4,.9)],20,'da','#cfc6b6')
    s.tien(0,0,.5,P,24,'vua','#fff',mau=[('#c8372c' if (i//4)%2 else '#f6f1e6',) for i in range(20)])
    s.tien(0,0,15.4,[(1.2,0),(2.0,.45),(2.0,.65),(1.1,.65)],20,'son',TH)
    for i in range(20): a=i/20*math.tau; s.ong((1.9*math.cos(a),1.9*math.sin(a),16),(1.9*math.cos(a),1.9*math.sin(a),17),.03,.03,4,'son',TH,False)
    s.tien(0,0,17,[(1.87,0),(1.93,.04),(1.87,.08)],20,'son',TH)
    s.tien(0,0,16,[(1.0,0),(1.0,2.0)],12,'kinh','#ffffff'); s.tien(0,0,16.3,[(.05,0),(.5,.2),(.5,1.2),(.05,1.4)],10,'den','#fff2cc')
    for i in range(12): a=i/12*math.tau; s.ong((1.02*math.cos(a),1.02*math.sin(a),16),(1.02*math.cos(a),1.02*math.sin(a),18),.035,.035,4,'son',TH,False)
    s.tien(0,0,18,[(1.35,0),(1.2,.35),(.75,.85),(.25,1.15),(.16,1.4),(.03,2.1)],20,'son','#b3322a')
    s.hop(0,-2.25,.5,1.3,.5,2.5,'go','#3f5f6b'); 
    for k,z in enumerate((5,8.5,12)): s.hop(0,-r(z)-.02,z,.6,.18,1.0,'kinh','#ffffff')
    return s.ra_vat('haidang',1.6)
O.append(hai_dang())
def than_tau(s,L,W,Hh,mau,n=14,m=7,mui=.9):
    """Vỏ thuyền cong: mũi hết, đuôi vuông."""
    def sec(t):
        b=W/2*(1-max(0,(t-.45)/.55)**2.4)*(.72+.28*min(1,t/.25)); sh=Hh*(1+mui*max(0,(t-.35)/.65)**2+.18*(1-t)**2); ke=Hh*.75*max(0,(t-.6)/.4)**2.2
        return b,sh,ke
    for e in(-1,1):
        for lop,(t0,t1,c) in enumerate(((0,.62,mau[0]),(.62,.84,mau[1]),(.84,1,mau[2]))):
            g=[]
            for i in range(n+1):
                t=i/n; b,sh,ke=sec(t); row=[]
                for j in range(m if lop==0 else 3):
                    q=t0+(t1-t0)*j/((m if lop==0 else 3)-1); a=q*math.pi/2; row.append((t*L-L/2,e*max(b,.03)*math.sin(a)**.75,ke+(sh-ke)*(1-math.cos(a))**.9))
                g.append(row)
            s.luoi(g,'son',c,True,lat=e>0)
        s.day([(i/n*L-L/2,e*max(sec(i/n)[0],.03),sec(i/n)[1]) for i in range(n+1)],.07,5,'go',mau[3])
    g=[[(i/n*L-L/2,(j-1)*max(sec(i/n)[0]-.05,0),sec(i/n)[1]-.28) for j in range(3)] for i in range(n+1)]; s.luoi(g,'go','#b98a5a',False,lat=True)
    b,sh,ke=sec(0); s.them([(-L/2,b*math.sin(q*math.pi/2)**.75*e,(sh)*(1-math.cos(q*math.pi/2))**.9) for e in(1,) for q in(0,.3,.6,.85,1)]+[(-L/2,-b*math.sin(q*math.pi/2)**.75,(sh)*(1-math.cos(q*math.pi/2))**.9) for q in(1,.85,.6,.3)],[tuple(range(9))],'son',mau[0])
    return sec
def tau_ca():
    s=Xay(); sec=than_tau(s,9,2.9,1.15,('#1f6fae','#c8372c','#f2ead8','#7a4a2a'))
    s.hop(-1.9,0,.95,2.4,1.9,1.9,'son','#f2ead8',bo=.05); s.hop(-1.75,0,2.0,2.45,1.6,.6,'kinh','#ffffff'); s.hop(-1.9,0,2.85,3.0,2.3,.12,'son','#1f6fae',bo=.03)
    s.ong((.6,0,1),(.6,0,5.2),.07,.045,7,'go','#8a5a38'); s.ong((.6,0,2.2),(3.4,0,4.0),.05,.035,6,'go','#8a5a38')
    for q in((4.2,0,2.1),(-4.2,0,1.2),(3.4,0,4)): s.ong((.6,0,5.1),q,.012,.012,3,'son',TH,False)
    s.luoi([[(.62+x,.0+.06*math.sin(x*3+z),4.6+z) for x in(0,.35,.7,1.05)] for z in(-.65,0)],'vai','#d8261c',True); s.luoi([[(.62+x,.012+.06*math.sin(x*3+z),4.6+z) for x in(0,.35,.7,1.05)] for z in(-.65,0)],'vai','#d8261c',True,lat=True)
    for e in(-1,1):
        s.vao(3.1,e*.93,1.28,0,1,math.pi/2*e); s.cau(0,0,0,.26,'son','#fdf8ec',(12,6),(1.5,1,.25)); s.cau(.08,0,.05,.13,'son','#111318',(10,6),(1,1,.3)); s.ra()
    for k in range(6): s.vao(1.6+.5*(k%3),-.35+.6*(k//3),.95); s.hop(0,0,0,.42,.5,.3,'go',('#c9a15e','#3f8fbf','#c9a15e')[k%3],bo=.02); s.ra()
    s.cau(2.9,.2,1.25,.32,'vai','#2f8a78',(8,5),(1.3,1,.5),.5,3)
    for k in range(5): s.tien(-1.2+k*.9,-1.42,.95,[(.12,-.02),(.2,.05),(.2,.12),(.12,.19)],10,'son','#e07a1f')
    return s.ra_vat('tauca',1.4)
def ghe_buom(ten,c,vo):
    s=Xay(); than_tau(s,7.5,2.2,.95,(vo,'#efe5d0',vo,'#6d4526'),mui=1.1); s.ong((.4,0,.6),(.4,0,8),.08,.05,7,'go','#8a5a38')
    def buom(p0,p1,p2,phong,cc):
        g=[]
        for i in range(9):
            a=i/8; A=Vector(p0).lerp(Vector(p1),a); B=Vector(p0).lerp(Vector(p2),a) ; g.append([tuple(A.lerp(B,j/6)+Vector((0,phong*math.sin(a*2.6)*math.sin(j/6*3.14),0))) for j in range(7)])
        s.luoi(g,'vai',cc,True); s.luoi([[(x,y+.01,z) for x,y,z in r] for r in g],'vai',cc,True,lat=True)
    buom((.3,0,7.6),(.3,0,1.7),(-3.3,0,1.9),.75,c); buom((.6,0,7.2),(.7,0,1.8),(3.6,0,1.9),.55,'#f8f3e6'); s.ong((.4,0,1.65),(-3.4,0,1.85),.05,.04,6,'go','#8a5a38')
    return s.ra_vat(ten,1.6)
def thung():
    s=Xay(); s.tien(0,0,0,[(.02,0),(.7,.05),(1.05,.35),(1.2,.75),(1.26,.8),(1.18,.82),(1.0,.4),(.6,.12),(.02,.1)],20,'la','#d8b27a'); s.tien(0,0,.74,[(1.2,0),(1.3,.06),(1.2,.12)],20,'go','#6d4526')
    s.hop(0,0,.35,2.1,.35,.07,'go','#a87b50'); s.cau(-.1,0,.95,.3,'vai','#5a4aa0',(10,7),(1,1.15,1.5)); s.cau(-.05,0,1.55,.17,'son','#e2ab84',(10,7)); s.tien(-.05,0,1.6,[(.5,0),(.03,.32)],14,'la','#ecd9a4')
    s.ong((.2,.35,1.05),(.9,1.5,.2),.03,.03,5,'go','#8a5a38'); s.hop(.98,1.62,.0,.2,.45,.05,'go','#8a5a38',rx=-.9)
    for e in(-1,1): s.day([(-.1,e*.3,1.2),(.12,e*.36,1.0),(.3,e*.3,.98)],.06,6,'son','#e2ab84')
    return s.ra_vat('thung',0)
O+=[tau_ca(),ghe_buom('buom0','#c8402f','#7a4a2a'),ghe_buom('buom1','#e8a93a','#2f6f8c'),thung()]
def xe(ten,c,L=4.2,buyt=False,cs=False):
    s=Xay(); W=1.8
    def sec(x,b,z0,z1,n=12,bo=.28):
        r=[]
        for i in range(n):
            a=(i+.5)/n*math.tau; ca,sa=math.cos(a),math.sin(a); p=5; k=(abs(ca)**p+abs(sa)**p)**(-1/p); r.append((x,b*ca*k,(z0+z1)/2+(z1-z0)/2*sa*k))
        return r+[r[0]]
    if buyt:
        L=7.6; g=[sec(x,b,.35,z) for x,b,z in((-3.8,.85,2.6),(-3.7,1.05,2.85),(-1,1.1,2.9),(2,1.1,2.9),(3.55,1.05,2.85),(3.8,.88,2.5))]; s.luoi(g,'xe',c,True,lat=False)
        for x,q in((-3.82,g[0]),(3.82,g[-1])): s.them([(x,p[1],p[2]) for p in q[:-1]],[tuple(range(12)) if x>0 else tuple(range(11,-1,-1))],'xe',c)
        for e in(-1,1):
            s.hop(-.2,e*1.1,1.55,6.4,.05,.95,'kinh','#ffffff')
            for i in range(6): s.hop(-3.1+i*1.1,e*1.13,1.5,.1,.04,1.05,'xe',c)
            s.hop(0,e*1.1,.95,7.2,.06,.22,'xe','#f6efe2')
        s.hop(3.78,0,1.45,.1,1.8,1.15,'kinh','#ffffff'); wx=(-2.4,2.4)
    else:
        g=[sec(x,b,z0,z1) for x,b,z0,z1 in((-2.1,.7,.42,.85),(-2.02,.84,.34,.98),(-1.3,.9,.28,1.02),(0,.92,.26,1.0),(1.2,.9,.28,.94),(1.95,.82,.32,.8),(2.12,.68,.4,.7))]; s.luoi(g,'xe',c,True)
        for x,q in((-2.1,g[0]),(2.12,g[-1])): s.them([(x,p[1],p[2]) for p in q[:-1]],[tuple(range(12)) if x>0 else tuple(range(11,-1,-1))],'xe',c)
        g=[sec(x,b,.85,z) for x,b,z in((-1.75,.7,1.0),(-1.2,.74,1.42),(-.3,.76,1.5),(.35,.74,1.46),(1.15,.7,.98))]; s.luoi(g,'kinh','#ffffff',True); s.hop(-.45,0,1.42,1.35,1.3,.09,'xe',c,bo=.03)
        for x in(-.45,): 
            for e in(-1,1): s.hop(x,e*.73,.95,.1,.06,.52,'xe',c)
        wx=(-1.3,1.3)
        if cs:
            for e in(-1,1): s.hop(0,e*.915,.6,3.2,.03,.2,'xe','#1f4fae')
            s.hop(-.45,0,1.5,.35,1.1,.1,'son',TH); s.hop(-.45,.32,1.55,.3,.45,.16,'dendo','#ff2a2a',bo=.03); s.hop(-.45,-.32,1.55,.3,.45,.16,'denxanh','#2a5aff',bo=.03)
    for x in wx:
        for e in(-1,1): s.vao(x,e*(W/2+(.18 if buyt else 0)),.36 if not buyt else .5,0,1.35 if buyt else 1,math.pi/2); s.tien(0,0,-.12,[(.05,-.02),(.2,-.01),(.23,0),(.35,0),(.37,.05),(.37,.19),(.35,.24),(.23,.24),(.2,.25),(.05,.26)],14,'son','#17181b',mau=[('#c9ced2','kim'),('#8b9196','kim'),('#17181b','son'),('#17181b','son'),('#17181b','son'),('#17181b','son'),('#17181b','son'),('#8b9196','kim'),('#c9ced2','kim')]); s.ra()
    fx=3.86 if buyt else 2.05
    for e in(-1,1): s.hop(fx,e*.6,.62 if not buyt else .75,.12,.32,.16,'den','#fff2cc'); s.hop(-fx-.02,e*.6,.68 if not buyt else .85,.1,.3,.14,'dendo','#d8261c')
    return s.ra_vat(ten,0)
O+=[xe('xe0','#b9281f'),xe('xe1','#e8b13a'),xe('xe2','#e9eef0'),xe('xecs','#f2f4f5',cs=True),xe('buyt','#d8572a',buyt=True)]
def sap(ten,c,q):
    s=Xay(); s.hop(0,0,0,3.4,1.5,.95,'go','#a87b50'); s.hop(0,-.1,.95,3.6,1.8,.08,'go','#c89a66'); rd=random.Random(4)
    for i in range(4):
        s.hop(-1.25+i*.83,-.15,1.03,.74,1.2,.14,'go','#8a5a38')
        for k in range(12): s.cau(-1.25+i*.83+rd.uniform(-.26,.26),-.15+rd.uniform(-.45,.45),1.22+rd.uniform(0,.1),.12,'son',q[i%len(q)],(6,4))
    for x in(-1.65,1.65):
        for y,z in((-1.0,2.5),(.8,3.0)): s.ong((x,y,0),(x,y,z),.05,.05,6,'go','#8a5a38')
    n=10
    for i in range(n):
        x0=-1.95+3.9*i/n; x1=x0+3.9/n; g=[[(x,1.0-2.5*t,3.05-.5*t-.18*math.sin(t*3.14)) for x in(x0,x1)] for t in(0,.25,.5,.75,1)]+[[(x0,-1.5,2.28),((x0+x1)/2*1.0+.195,-1.5,2.28)]]; s.luoi(g,'vai',c if i%2 else '#f6efe2',True,lat=True)
    return s.ra_vat(ten,0)
O+=[sap('sap0','#c8402f',('#e8871e','#d8261c','#7fae2f','#f2c53a')),sap('sap1','#2f7fa8',('#7fae2f','#d8261c','#e9e2d2','#8a3f8f'))]
def o_du(ten,c):
    s=Xay(); s.ong((0,0,0),(0,0,2.6),.05,.04,7,'go','#c9b08a'); n=8
    for i in range(n):
        a0,a1=i/n*math.tau,(i+1)/n*math.tau; g=[]
        for t in(0,.35,.7,1): r=1.7*t; z=2.75-.55*t**1.7; g.append([(r*math.cos(a0),r*math.sin(a0),z),(r*math.cos((a0+a1)/2)*.96,r*math.sin((a0+a1)/2)*.96,z-.05*t),(r*math.cos(a1),r*math.sin(a1),z)])
        s.luoi(g,'vai',c if i%2 else '#f8f3e6',True,lat=False)
    for e in(-1,1):
        s.vao(e*1.15,.1); s.hop(0,-.35,.32,.75,1.5,.08,'vai','#f8f3e6',bo=.02); s.hop(0,.62,.42,.75,.85,.08,'vai',c,rx=.7,bo=.02)
        for y in(-1,.2):
            for x in(-.32,.32): s.ong((x,y,0),(x,y,.34),.03,.03,5,'go','#c9b08a')
        s.ra()
    return s.ra_vat(ten,0)
O+=[o_du('odu0','#c8402f'),o_du('odu1','#2f7fa8'),o_du('odu2','#e8a93a')]
def bar():
    s=Xay(); s.hop(0,0,0,5.2,3.2,.2,'go','#a87b50')
    for x in(-2.3,2.3):
        for y in(-1.3,1.3): s.ong((x,y,.1),(x*.98,y*.98,3),.11,.09,8,'go','#7a5232')
    s.hop(0,-.9,.2,4.2,.6,1.0,'la','#c9a064'); s.hop(0,-1.0,1.2,4.5,.95,.1,'go','#d8a56a',bo=.02)
    for lop in range(3):
        r0,r1=3.5-lop*.95,2.1-lop*.75; z0=2.55+lop*.62; g=[]
        for t in(0,.5,1):
            r=r0+(r1-r0)*t; g.append([(r*1.05*math.cos(a/20*math.tau)*(1+.02*((a*7)%3)),r*.78*math.sin(a/20*math.tau),z0+t*1.0-(0 if t else .12*((a*5)%3)/2)) for a in range(21)])
        s.luoi(g,'la',('#ffffff','#f3e2c0','#e6cfa0')[lop],True,lat=False)
    s.tien(0,0,4.7,[(.75,0),(.35,.45),(.03,.7)],12,'la','#e6cfa0')
    for x in(-1.6,0,1.6): s.tien(x,-2.0,0,[(.22,0),(.05,.08),(.05,.75),(.25,.8),(.25,.88),(.02,.9)],10,'go','#7a5232')
    for i in range(7): s.tien(-1.8+i*.6,-1.0,1.3,[(.07,0),(.07,.22),(.03,.3),(.03,.38)],7,'kinh',('#4c8a35','#c8402f','#e8a93a')[i%3])
    return s.ra_vat('bar',1.4)
O.append(bar())
def cau_tau():
    s=Xay(); rd=random.Random(2)
    for i in range(46): s.hop(rd.uniform(-.06,.06),-i*.55,1.0+rd.uniform(-.015,.015),5.4,.5,.12,'go',rd.choice(('#c9a478','#b8936a','#d3b189')),rz=rd.uniform(-.01,.01))
    for i in range(20): s.hop(-3.4+i*.36*1.0 if 0 else 0,0,0,.01,.01,.01,'go',GO)
    for i in range(8): s.hop(0,-24.2-i*.5,1.0,11,.46,.12,'go',rd.choice(('#c9a478','#b8936a','#d3b189')))
    for i in range(6):
        for e in(-1,1): s.ong((e*2.6,-.6-i*4.6,-4),(e*2.6,-.6-i*4.6,2.1 if i%2 else 1.25),.2,.17,9,'go','#7a5a3e')
    for e in(-1,1):
        s.ong((e*5.3,-27.4,-4),(e*5.3,-27.4,2.1),.2,.17,9,'go','#7a5a3e')
        for i in (1,3): s.day([(e*2.6,-.6-i*4.6-9.2*t,1.95-1.0*math.sin(t*3.14)) for t in(0,.2,.4,.6,.8,1)][:6 if i==1 else 4],.05,5,'la','#d8c08a')
    return s.ra_vat('cautau',2.5)
O.append(cau_tau())
def du_quay():
    s=Xay(); R=6.0; n=8
    for e in(-1,1):
        s.day([(R*math.cos(i/32*math.tau),e*.7,R*math.sin(i/32*math.tau)) for i in range(33)],.11,6,'son','#c8402f'); s.day([(R*.62*math.cos(i/32*math.tau),e*.7,R*.62*math.sin(i/32*math.tau)) for i in range(33)],.07,5,'son','#f6efe2')
        for i in range(16):
            a=i/16*math.tau; s.ong((.4*math.cos(a),e*.7,.4*math.sin(a)),(R*math.cos(a),e*.7,R*math.sin(a)),.05,.05,5,'son','#f6efe2',False); b=(i+.5)/16*math.tau; s.ong((R*.62*math.cos(a),e*.7,R*.62*math.sin(a)),(R*math.cos(b),e*.7,R*math.sin(b)),.035,.035,4,'son','#f6efe2',False)
            s.cau(R*math.cos(b),e*.82,R*math.sin(b),.12,'den','#fff2cc',(6,4))
    for i in range(n): a=i/n*math.tau; s.ong((R*math.cos(a),-.75,R*math.sin(a)),(R*math.cos(a),.75,R*math.sin(a)),.07,.07,6,'son',TH)
    s.vao(0,0,0,0,1,math.pi/2); s.tien(0,0,-1.1,[(.02,0),(.55,0),(.55,2.2),(.02,2.2)],14,'kim','#e8b13a'); s.ra()
    return s.ra_vat('duquay',0,ao=False)
def chan_quay():
    s=Xay(); s.hop(0,0,0,10,5,.5,'da','#cfc6b6',bo=.08)
    for e in(-1,1):
        for q in(-1,1): s.ong((q*3.2,e*1.8,.4),(0,e*1.05,8.0),.22,.14,8,'son','#2f5f8c')
        s.ong((-1.6,e*1.42,4.2),(1.6,e*1.42,4.2),.09,.09,6,'son','#2f5f8c')
    lan_can(s,-4.7,4.7,-2.35,.5,1.0,'#f6efe2'); s.hop(3.4,-1.2,.5,1.4,1.2,2.2,'son','#c8402f',bo=.05); s.hop(3.4,-1.2,2.7,1.8,1.6,.15,'son','#f6efe2')
    return s.ra_vat('chanquay',1.6)
def cabin():
    s=Xay(); s.tien(0,0,-1.55,[(.05,0),(.65,.08),(.8,.35),(.8,.65)],12,'xe','#ffffff'); s.tien(0,0,-.9,[(.78,0),(.78,.55)],12,'kinh','#ffffff'); s.tien(0,0,-.38,[(.95,0),(.7,.25),(.05,.42)],12,'xe','#ffffff')
    for i in range(6): a=i/6*math.tau; s.ong((.79*math.cos(a),.79*math.sin(a),-.95),(.79*math.cos(a),.79*math.sin(a),-.35),.035,.035,4,'son',TH,False)
    return s.ra_vat('cabin',0)
O+=[du_quay(),chan_quay(),cabin()]
def rap(ten,c,R=2.9):
    s=Xay(); n=16
    for i in range(n):
        a=[(i+k/2)/n*math.tau for k in(0,1,2)]; col=c if i%2 else '#f8f3e6'
        g=[[(r*math.cos(q),r*math.sin(q),z) for q in a] for r,z in((R*.96,0),(R,2.0))]; s.luoi(g,'vai',col,True,lat=True)
        g=[[(r*math.cos(q)*(1-.03*(k==1)),r*math.sin(q)*(1-.03*(k==1)),z) for k,q in enumerate(a)] for r,z in((R*1.12,1.95),(R*.8,2.55),(R*.45,3.3),(R*.18,4.1),(.05,5.0))]; s.luoi(g,'vai',col,True,lat=False)
        s.them([(R*1.12*math.cos(a[0]),R*1.12*math.sin(a[0]),1.95),(R*1.12*math.cos(a[2]),R*1.12*math.sin(a[2]),1.95),(R*1.13*math.cos(a[1]),R*1.13*math.sin(a[1]),1.5)],[(0,2,1),(0,1,2)],'vai',col)
    s.ong((0,0,4.9),(0,0,6.2),.05,.03,6,'kim','#e8b13a'); s.luoi([[(x,.1*math.sin(x*4),z) for x in(0,.4,.8,1.2)] for z in(5.5,6.1)],'vai',c,True); s.luoi([[(x,.1*math.sin(x*4),z) for x in(0,.4,.8,1.2)] for z in(5.5,6.1)],'vai',c,True,lat=True)
    return s.ra_vat(ten,0)
def ngua():
    s=Xay(); s.tien(0,0,0,[(5.0,0),(5.0,.5),(4.7,.7),(.1,.7)],28,'son','#a8323a'); s.tien(0,0,.7,[(.9,0),(.8,.5),(.8,4.6),(1.1,5)],14,'kim','#e8b13a'); n=16
    for i in range(n):
        a=[(i+k/2)/n*math.tau for k in(0,1,2)]; col='#a8323a' if i%2 else '#f8f3e6'
        s.luoi([[(r*math.cos(q),r*math.sin(q),z) for q in a] for r,z in((5.3,5.2),(3.6,6.0),(1.8,6.9),(.1,8.2))],'vai',col,True)
        s.luoi([[(5.3*math.cos(q),5.3*math.sin(q),z) for q in a] for z in(4.5,5.2)],'kim','#e8b13a' if i%2 else '#f8f3e6',True,lat=True); s.cau(5.35*math.cos(a[1]),5.35*math.sin(a[1]),4.85,.13,'den','#fff2cc',(6,4))
    s.cau(0,0,8.4,.35,'kim','#e8b13a',(10,7))
    for i in range(8):
        a=i/8*math.tau; s.vao(3.7*math.cos(a),3.7*math.sin(a),1.0+.45*(i%2),a+math.pi/2,1.0); c=('#f4ead2','#c98a5a','#e9e9ea','#8a5a44')[i%4]
        s.ong((0,0,-.6),(0,0,4),.05,.05,6,'kim','#e8b13a'); s.cau(0,0,1.15,.42,'xe',c,(10,7),(1.7,.8,.9)); s.day([(.5,0,1.3),(.85,0,1.75),(1.0,0,2.05)],(.27,.2,.16),7,'xe',c); s.cau(1.17,0,1.98,.17,'xe',c,(8,6),(1.7,.8,.9)); s.hop(0,0,1.45,.55,.55,.14,'xe','#c8402f',bo=.04)
        for x in(-.45,.5):
            for y in(-.2,.2): s.day([(x,y,.95),(x+.2,y,.5),(x-.05,y,.1)],(.13,.08,.06),6,'xe',c)
        s.day([(-.65,0,1.3),(-1.0,0,1.15),(-1.05,0,.6)],(.1,.12,.03),6,'vai','#5a3a28'); s.ra()
    return s.ra_vat('ngua',0)
def tu():
    s=Xay(); s.hop(0,0,0,11.6,7.8,.3,'betong','#aaa59a'); s.hop(-1.6,1.2,.3,7.2,4.4,4.6,'betong','#c4beb0'); s.hop(-1.6,1.2,4.9,7.7,4.9,.35,'betong','#8f8a80')
    for i in range(3):
        x=-3.9+i*2.3; s.hop(x,-1.05,.5,1.7,.2,3.2,'son','#15171a')
        for k in range(7): s.ong((x-.75+k*.25,-1.2,.4),(x-.75+k*.25,-1.2,3.8),.045,.045,6,'kim','#8d949a')
        for z in(1.3,2.7): s.hop(x,-1.2,z,1.75,.1,.12,'kim','#8d949a')
    for q,w in(((0,-3.8),11.6),): 
        for i in range(10): s.ong((-5.7+i*1.266,-3.7,.2),(-5.7+i*1.266,-3.7,2.0),.06,.06,6,'kim','#8d949a')
        for z in(.7,1.3,1.9): s.day([(-5.7+i*.633,-3.7,z+.06*(i%2)) for i in range(19)],.03,4,'kim','#8d949a')
    for x in(-.9,.9):
        for y in(-.9,.9): s.ong((4+x,.6+y,.3),(4+x*.85,.6+y*.85,5.5),.12,.1,7,'go','#7a5232')
    s.hop(4,.6,5.5,2.6,2.6,1.1,'go','#a87b50'); s.tien(4,.6,7.7,[(2.0,0),(1.0,.7),(.05,1.5)],4,'ton','#b0563f',False)
    for x in(-1,1):
        for y in(-1,1): s.ong((4+x*1.1,.6+y*1.1,6.5),(4+x*1.1,.6+y*1.1,7.8),.06,.06,5,'go','#7a5232')
    s.vao(4,-.8,6.9,0,1,math.pi/2+.35); s.tien(0,0,0,[(.1,-.4),(.35,-.3),(.42,.25),(.02,.2)],12,'den','#fff2cc'); s.ra()
    return s.ra_vat('tu',1.6)
def luong():
    s=Xay(); rd=random.Random(8); s.tien(0,0,0,[(5.6,0),(5.6,.25),(5.2,.4),(.05,.4)],32,'da','#d8cfc0')
    for x,y,n in((-2.4,.6,11),(0,1.6,16),(2.4,.8,8),(-1.0,-1.6,8),(1.4,-1.7,5),(3.6,-1.0,3),(-3.6,-1.2,4)):
        for i in range(n): s.tien(x+rd.uniform(-.09,.09),y+rd.uniform(-.09,.09),.4+i*.34,[(1.02,0),(1.08,.05),(1.08,.27),(1.0,.31),(.82,.31),(.8,.27)]+([(.05,.27)] if i==n-1 else []),14,'vang','#f0b63a')
    return s.ra_vat('luong',0)
O+=[rap('rap0','#c8402f'),rap('rap1','#2f7fa8',2.5),ngua(),tu(),luong()]
def den():
    s=Xay(); s.tien(0,0,0,[(.28,0),(.28,.2),(.12,.45),(.08,.6),(.065,3.4),(.1,3.5)],9,'son','#23302f'); s.day([(-.55,0,3.55),(0,0,3.75),(.55,0,3.55)],.05,6,'son','#23302f')
    for e in(-1,1): s.tien(e*.55,0,3.05,[(.05,0),(.2,.1),(.24,.45)],8,'den','#fff2cc'); s.tien(e*.55,0,3.5,[(.3,0),(.05,.22)],8,'son','#23302f')
    return s.ra_vat('den',0)
def cau_go():
    s=Xay()
    for i in range(16): s.hop(0,-i*.42,.35,3.0,.38,.1,'go',('#c9a478','#b8936a','#d3b189')[i%3])
    for e in(-1,1):
        for i in range(4): s.ong((e*1.4,-.2-i*2.0,-1.2),(e*1.4,-.2-i*2.0,1.4),.1,.09,7,'go','#7a5a3e')
        s.ong((e*1.4,0,1.3),(e*1.4,-6.3,1.3),.06,.06,6,'go','#8a6a4a')
    s.hop(0,-6.0,.35,4.4,1.8,.12,'go','#c9a478'); return s.ra_vat('caugo',0)
def sen():
    s=Xay(); rd=random.Random(6)
    for k in range(7):
        x,y,r=rd.uniform(-2.2,2.2),rd.uniform(-1.6,1.6),rd.uniform(.55,1.0); g=[[(x,y,.02)]*13,[(x+r*math.cos(.25+a/12*5.8),y+r*math.sin(.25+a/12*5.8),.06+.05*(a%2)) for a in range(13)]]; s.luoi(g,'cay',('#4c8a4a','#5f9c4e','#3f7a45')[k%3],True)
    for x,y in((0,.3),(1.6,-.7)):
        for lop,(n,r,h) in enumerate(((8,.55,.35),(6,.36,.55))):
            for i in range(n): a=(i+lop*.5)/n*math.tau; c,q=math.cos(a),math.sin(a); s.luoi([[(x+c*rr-q*w,y+q*rr+c*w,z) for w in(-ww,0,ww)] for rr,z,ww in((.05,.08,.03),(r*.6,h*.45,.15),(r,h,.02))],'hoa',('#f29ab8','#f7bcd0')[lop],True); s.luoi([[(x+c*rr-q*w,y+q*rr+c*w,z) for w in(-ww,0,ww)] for rr,z,ww in((.05,.08,.03),(r*.6,h*.45,.15),(r,h,.02))],'hoa',('#f29ab8','#f7bcd0')[lop],True,lat=True)
        s.tien(x,y,.05,[(.08,0),(.16,.3),(.02,.32)],8,'hoa','#f2c53a')
    return s.ra_vat('sen',0)
O+=[den(),cau_go(),sen()]
xuat(os.path.join(D,'..','web','a','pho.glb'),O)
for o in list(O): pass
x=0
for o in O: x+=o.dimensions.x/2+1.5; o.location.x=x; x+=o.dimensions.x/2
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(os.path.join(D,'..','out','pho.blend')))
