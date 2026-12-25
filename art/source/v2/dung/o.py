"""Mô hình đứng trên các ô: khách sạn ít tam giác, xe buýt, xe cảnh sát và các ô không phải đất.
Chạy: blender -b --python art/source/v2/dung/o.py -- art/export/v2/o.glb"""
import sys, os, re
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from dung import *
TR = '#f3ece0'; GO = '#8a5a38'; TH = '#3b3f45'; THEP = '#8d949a'
O = []

# Dùng lại hàm dựng xe của nha.py (tệp đó chạy cả thị trấn khi nạp nên chỉ lấy đúng hàm cần).
nguon = open(os.path.join(D, 'nha.py'), encoding='utf-8').read()
xe_py = re.search(r"^def xe\(.*?(?=^\S)", nguon, re.S | re.M).group(0)
# Thân xe buýt để trắng cho game nhuộm màu từng bến; nẹp kem sang vật liệu sơn để không bị nhuộm theo.
exec(xe_py.replace("'xe','#f6efe2'", "'son','#f6efe2'"))
O.append(xe('buyt', '#ffffff', buyt=True))
# Nhà nhỏ trên ô: có thể tới 88 căn nên bỏ gân mái, vân ngói để ảnh pháp tuyến lo.
def lay(ten): return re.search(r"^def %s\(.*?(?=^\S)" % ten, nguon, re.S | re.M).group(0)
exec(lay('mai').replace('for i in range(9)', 'for i in range(5)').replace('2*i/8', '2*i/4')); exec(lay('hoi'))
exec(lay('nha_con').replace("dua=.28,chia=3", "dua=.28,chia=2,gan=False").replace("range(9)", "range(5)").replace("/8,", "/4,"))
O += [nha_con('con0', '#e8b04a', 'ngoi', '#2f6f63'), nha_con('con1', '#8cc0cc', 'bang', '#e9e2d2'), nha_con('con2', '#df9484', 'ngoi', '#7a3f2a')]
exec(lay('luong').replace("14,'vang'", "9,'vang'")); O.append(luong())

def khach_san():
    s = Xay(); w, d = 8.4, 6.2; f = -d/2; H = 3.0; n = 7; rd = random.Random(9)
    s.hop(0, 0, 0, w+.8, d+.9, 3.85, 'vua', '#e9ddc6'); s.hop(0, 0, 3.85, w+1.1, d+1.1, .25, 'son', '#f7f2e8')
    s.hop(0, f-.47, .25, 5.6, .06, 2.9, 'den', '#ffffff')
    for x in (-2.8, 0, 2.8): s.hop(x, f-.55, .25, .14, .14, 3.0, 'son', '#c9a24a')
    s.hop(0, f-1.3, 3.3, 5.2, 1.7, .22, 'son', '#8e2430')
    for x in (-2.3, 2.3): s.hop(x, f-2.0, 0, .16, .16, 3.3, 'son', '#c9a24a')
    s.hop(0, 0, 4.1, w, d, n*H, 'vua', '#f4eee2')
    for e in (-1, 1): s.hop(e*(w/2-.35), f-.1, 4.1, .75, .35, n*H+.6, 'vua', '#d9a566')
    for t in range(n):
        z = 4.1+t*H; s.hop(0, f-.6, z-.06, w-1.5, 1.2, .18, 'son', '#ffffff')
        s.hop(0, f-1.16, z+.12, w-1.55, .05, .95, 'kinh', '#cfe6ea')
        for i in range(3): s.hop(-2.3+i*2.3, f-.03, z+.1, 1.75, .08, 2.4, 'den' if rd.random() < .45 else 'kinh', '#ffffff')
        for e in (-1, 1): s.hop(e*(w/2+.02), 0, z+.7, .08, 4.4, 1.4, 'den' if rd.random() < .3 else 'kinh', '#ffffff')
        s.hop(0, d/2+.02, z+.7, 6.6, .08, 1.4, 'den' if rd.random() < .3 else 'kinh', '#ffffff')
    for x in (-1.4, 1.4):
        for e in (-1, 1): s.hop(e*(w/2+.05), x*.55, 4.1, .06, .35, n*H, 'vua', '#f4eee2')
        s.hop(x, d/2+.05, 4.1, .5, .06, n*H, 'vua', '#f4eee2')
    top = 4.1+n*H
    s.hop(0, 0, top, w+.5, d+.5, .3, 'son', '#ffffff'); s.hop(.6, .9, top+.3, 4.2, 2.8, 2.2, 'vua', '#d9a566'); s.hop(.6, .9, top+2.5, 4.8, 3.4, .2, 'son', '#ffffff')
    s.hop(-1.2, f+1.1, top+.3, 4.6, 1.7, .35, 'son', '#ffffff'); s.hop(-1.2, f+1.1, top+.55, 4.3, 1.45, .12, 'nuocxanh', '#38c6d8')
    s.hop(w/2+.45, f+.6, top-9, .25, 1.1, 8.6, 'son', '#8e2430')
    for i in range(6): s.hop(w/2+.59, f+.6, top-8.6+i*1.4, .05, .75, .95, 'den', '#fff2cc')
    for x in (-3.6, 3.6): s.cau(x, f-1.1, .75, .7, 'cay', '#4c8a3e', (7, 5), (1, 1, 1.1), .25, 3)
    return s.ra_vat('khachsan', 5)
O.append(khach_san())

def chan_de(s, w, d, mau, vl='betong'):
    s.hop(0, 0, 0, w, d, .22, vl, mau, bo=.05)

def phat_nguoi():
    """04 Phạt Nguội: cột tay vươn có hai camera, đèn giao thông, vạch sang đường."""
    s = Xay(); chan_de(s, 9.4, 4.6, '#8f8f8d')
    s.hop(0, .1, .22, 9.0, 4.0, .04, 'son', '#3a3c40')
    for i in range(7): s.hop(-3.9+i*1.3, .1, .26, .62, 3.6, .02, 'son', '#f3f1ea')
    s.ong((-3.4, 1.5, .2), (-3.4, 1.5, 6.6), .17, .12, 10, 'son', '#c9ced2'); s.tien(-3.4, 1.5, .22, [(.4, 0), (.4, .12), (.2, .3)], 10, 'son', '#9aa0a5')
    s.day([(-3.4, 1.5, 5.6), (-2.6, 1.4, 6.1), (.9, 1.1, 6.25)], (.11, .1, .07), 8, 'son', '#c9ced2')
    for x, r in ((-1.6, .25), (.5, -.2)):
        s.vao(x, 1.1, 5.75, r, 1, .35)
        s.hop(0, 0, -.3, .62, 1.5, .6, 'son', '#f4f5f5', bo=.07); s.hop(0, -.2, .3, .74, 1.75, .07, 'son', '#dfe3e5')
        s.vao(0, -.75, 0, 0, 1, math.pi/2); s.tien(0, 0, 0, [(.27, 0), (.27, .14), (.2, .16)], 12, 'son', '#17181b'); s.tien(0, 0, .1, [(.2, 0), (.02, .03)], 12, 'kinh', '#ffffff'); s.ra()
        s.cau(.2, -.78, -.18, .06, 'dendo', '#ff2a1a', (6, 4)); s.ra()
    # Chớp đèn chiếu biển số
    s.hop(-3.4, 1.15, 4.1, .8, .35, .55, 'son', TH, bo=.04); s.hop(-3.4, .96, 4.18, .62, .04, .4, 'den', '#ffffff')
    s.ong((3.3, .8, .2), (3.3, .8, 3.3), .1, .09, 8, 'son', '#9aa0a5'); s.hop(3.3, .72, 2.9, .85, .5, 2.4, 'son', '#1c1f23', bo=.08)
    for z, m, c in ((4.8, 'dendo', '#ff2a1a'), (4.05, 'den', '#ffb52e'), (3.35, 'son', '#1f7a45')):
        s.vao(3.3, .44, z, 0, 1, math.pi/2); s.tien(0, 0, 0, [(.27, -.02), (.24, .05), (.02, .1)], 12, m, c); s.ra()
        s.luoi([[(3.3+r*math.cos(a), y, z+r*math.sin(a)) for a in (0, .8, 1.57, 2.34, 3.14)] for r, y in ((.3, .46), (.33, .14))], 'son', '#1c1f23', True); s.luoi([[(3.3+r*math.cos(a), y, z+r*math.sin(a)) for a in (0, .8, 1.57, 2.34, 3.14)] for r, y in ((.3, .46), (.33, .14))], 'son', '#1c1f23', True, lat=True)
    return s.ra_vat('phatnguoi', 0)

def hoa_cum(s, x, y, z, r, rd, n, mau):
    for i in range(n):
        a, b = rd.random()*math.tau, rd.uniform(-.6, 1.4); q = r*(.55+.45*rd.random())
        s.cau(x+q*math.cos(a)*math.cos(b), y+q*math.sin(a)*math.cos(b)*.7, z+q*math.sin(b), r*rd.uniform(.34, .5), 'hoa', mau[i % len(mau)], (6, 4), (1, 1, .8), .3, i)

def dam_cuoi():
    """38 Mùa Cưới: cổng hoa, thảm đỏ, ghế khách, bánh cưới."""
    s = Xay(); rd = random.Random(12); s.hop(0, 0, 0, 9.4, 4.8, .2, 'go', '#c9a478')
    s.hop(0, -.2, .2, 1.9, 4.4, .05, 'vai', '#a81d2c')
    R = 1.75; pts = [(-R, 1.2, .2), (-R, 1.2, 2.4)]+[(-R*math.cos(i/8*math.pi), 1.2, 2.6+R*.95*math.sin(i/8*math.pi)) for i in range(1, 8)]+[(R, 1.2, 2.4), (R, 1.2, .2)]
    s.day(pts, .1, 7, 'son', '#f4efe4')
    HOA = ('#f3a6b8', '#fff4ec', '#d9486a', '#f7cdd5')
    for i, p in enumerate(pts):
        if i in (0, len(pts)-1): continue
        hoa_cum(s, p[0], p[1]-.05, p[2], .5, rd, 7, HOA)
        for k in range(3): a = rd.random()*6; s.luoi([[(p[0]+math.cos(a)*r-math.sin(a)*w, p[1]-.1+.1*r, p[2]+math.sin(a)*r+math.cos(a)*w) for w in (-q, 0, q)] for r, q in ((.2, .03), (.55, .16), (.85, .02))], 'cay', '#4c8a4a')
    for e in (-1, 1): # rèm voan
        for lat in (False, True): s.luoi([[(e*(R-.05-.5*math.sin(t*3.1)*(1-t)-.22*k/4), 1.2+.07*math.sin(k*1.9), 4.0-3.75*t) for k in range(5)] for t in (0, .2, .45, .7, 1)], 'vai', '#fdf6f0', True, lat=lat)
        hoa_cum(s, e*1.45, -1.9, .75, .42, rd, 9, HOA); s.tien(e*1.45, -1.9, .2, [(.2, 0), (.28, .4), (.2, .5)], 9, 'son', '#f4efe4')
    for e in (-1, 1): # ghế tiệc
        for j in range(3):
            for i in range(2):
                x, y = e*(2.35+i*.95), -1.75+j*1.15
                if e > 0 and j == 2: continue
                s.vao(x, y, .2)
                for a in (-.27, .27):
                    s.ong((a, -.27, 0), (a, -.27, .75), .035, .035, 5, 'son', '#d9b45a', False); s.ong((a, .27, 0), (a, .3, 1.75), .035, .035, 5, 'son', '#d9b45a', False)
                s.hop(0, 0, .72, .66, .66, .1, 'vai', '#fdf6f0'); s.hop(0, .29, 1.2, .6, .05, .5, 'son', '#d9b45a'); s.ra()
    s.tien(3.3, 1.05, .2, [(.85, 0), (.8, 1.25), (.86, 1.3), (.02, 1.32)], 14, 'vai', '#fdf6f0')
    for r, z in ((.62, 1.52), (.45, 1.95), (.28, 2.35)):
        s.tien(3.3, 1.05, z, [(r, 0), (r, .36), (r-.05, .4), (.01, .4)], 16, 'son', '#fff8f0'); s.tien(3.3, 1.05, z, [(r+.03, 0), (r+.05, .05), (r, .09)], 16, 'son', '#f0a9b8')
    hoa_cum(s, 3.3, 1.05, 2.85, .2, rd, 6, HOA)
    return s.ra_vat('damcuoi', 0)

def tram_dien():
    """12 Điện Chập Chờn: máy biến áp, cột thép lưới, dây điện."""
    s = Xay(); chan_de(s, 9.4, 4.8, '#b7b1a4')
    s.hop(0, 0, .22, 9.0, 4.4, .05, 'betong', '#8f8b80')
    s.hop(-2.2, .2, .27, 2.6, 1.9, .3, 'betong', '#c9c3b6'); s.hop(-2.2, .2, .57, 2.3, 1.5, 2.0, 'son', '#6f8a86', bo=.08); s.hop(-2.2, .2, 2.57, 2.45, 1.65, .12, 'son', '#8aa39f')
    for i in range(8):
        for e in (-1, 1): s.hop(-3.15+i*.27, .2+e*1.02, .8, .07, .5, 1.5, 'son', '#5d7672')
    s.ong((-3.4, .2, 3.05), (-1.9, .2, 3.05), .26, .26, 12, 'son', '#8aa39f'); s.ong((-3.0, .2, 2.6), (-3.0, .2, 3.0), .08, .08, 6, 'son', '#8aa39f')
    SU = [(.1, 0)]+[(q, .1+k*.13+(.05 if j else 0)) for k in range(5) for j, q in enumerate((.2, .1))]+[(.05, .8)]
    for x in (-2.0, -1.55, -1.1): s.tien(x, -.3, 2.69, SU, 10, 'son', '#8a3b22'); s.ong((x, -.3, 3.45), (x, -.3, 3.7), .04, .04, 5, 'kim', '#c98a4a')
    s.hop(-2.2, -.58, 1.3, .75, .05, .75, 'son', '#f2c53a'); s.them([(-2.42, -.62, 1.42), (-1.98, -.62, 1.42), (-2.2, -.62, 1.9)], [(0, 1, 2)], 'son', '#1c1f23')
    # Cột thép lưới
    X, Y, h = 2.2, .5, 7.6; b = lambda z: 1.05-.86*(z/h)**.8
    for a in (-1, 1):
        for c in (-1, 1): s.day([(X+a*b(z), Y+c*b(z), .27+z) for z in (0, 2, 4, 6, h)], .07, 4, 'son', '#a9b0b4')
    for z0, z1 in ((0, 1.6), (1.6, 3), (3, 4.2), (4.2, 5.3), (5.3, 6.3), (6.3, 7.1)):
        for u, v in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
            p = lambda q, z: (X+q[0]*b(z), Y+q[1]*b(z), .27+z)
            s.ong(p(u, z0), p(v, z1), .035, .035, 4, 'son', '#a9b0b4', False); s.ong(p(v, z0), p(u, z1), .035, .035, 4, 'son', '#a9b0b4', False); s.ong(p(u, z1), p(v, z1), .035, .035, 4, 'son', '#a9b0b4', False)
    for z, L in ((5.4, 1.9), (6.9, 1.5)):
        for e in (-1, 1):
            for q in (-.2, .2): s.ong((X, Y+q, .27+z), (X+e*L, Y, .27+z+.12), .045, .04, 4, 'son', '#a9b0b4', False)
            s.ong((X, Y, .27+z+.55), (X+e*L, Y, .27+z+.12), .035, .035, 4, 'son', '#a9b0b4', False)
            s.tien(X+e*L, Y, z-.42, [(.05, 0), (.16, .08), (.06, .16), (.16, .26), (.06, .34), (.16, .44), (.04, .55)], 8, 'son', '#8a3b22')
    for x, z0 in ((-1.1, 5.0), (-2.0, 6.5)):
        A, B = Vector((x, -.3, 3.7)), Vector((X-1.9+(.4 if z0 > 6 else 0), Y, z0)); s.day([A.lerp(B, t)-Vector((0, 0, .55*math.sin(t*math.pi))) for t in (0, .25, .5, .75, 1)], .03, 4, 'son', '#1c1f23')
    for i in range(9): s.ong((-4.4+i*1.1, -2.1, .27), (-4.4+i*1.1, -2.1, 1.35), .04, .04, 5, 'son', '#c9ced2')
    for z in (.7, 1.25): s.ong((-4.4, -2.1, z), (4.4, -2.1, z), .03, .03, 4, 'son', '#c9ced2')
    # Tia chớp nhảy giữa hai sứ
    s.day([(-1.1, -.3, 3.75), (-.75, -.35, 4.25), (-.5, -.3, 3.95), (-.1, -.35, 4.6), (.15, -.3, 4.3)], (.04, .1, .09, .1, .03), 4, 'son', '#ffc21a')
    return s.ra_vat('tramdien', 0)

def nuoc():
    """28 Nước Nhỏ Giọt: tháp nước thép, máy bơm tay, chậu hứng từng giọt."""
    s = Xay(); chan_de(s, 9.4, 4.8, '#b7b1a4'); X, Y = -2.0, .3
    for a in (-1, 1):
        for c in (-1, 1): s.ong((X+a*1.35, Y+c*1.35, .2), (X+a*1.05, Y+c*1.05, 3.6), .12, .11, 7, 'son', '#7d868b')
    for z in (1.4, 2.6):
        q = 1.35-.3*(z-.2)/3.4
        for u, v in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))): s.ong((X+u[0]*q, Y+u[1]*q, z), (X+v[0]*q, Y+v[1]*q, z), .05, .05, 5, 'son', '#7d868b', False)
    s.hop(X, Y, 3.55, 3.1, 3.1, .16, 'go', '#a87b50')
    s.tien(X, Y, 3.7, [(1.42, 0), (1.45, .05), (1.45, 2.5), (1.42, 2.55)], 22, 'son', '#4f93b8')
    for z in (3.95, 4.95, 5.95): s.tien(X, Y, z, [(1.45, 0), (1.5, .04), (1.5, .14), (1.45, .18)], 22, 'son', '#d8dde0')
    s.tien(X, Y, 6.2, [(1.62, 0), (1.55, .1), (.8, .62), (.12, .92), (.1, 1.1), (.02, 1.15)], 22, 'ton', '#b0563f')
    s.ong((X+1.62, Y-.3, .2), (X+1.62, Y-.3, 6.2), .04, .04, 5, 'son', '#c9ced2'); s.ong((X+1.62, Y+.2, .2), (X+1.62, Y+.2, 6.2), .04, .04, 5, 'son', '#c9ced2')
    for i in range(14): s.ong((X+1.62, Y-.3, .55+i*.42), (X+1.62, Y+.2, .55+i*.42), .025, .025, 4, 'son', '#c9ced2', False)
    # Ống xuống và vòi khoá đồng nhỏ giọt vào chậu
    s.day([(X, Y, 3.6), (X, Y, .9), (X+.4, Y-.3, .7), (1.2, 0, .7), (2.0, 0, .9), (2.0, 0, 2.9), (2.0, -.25, 3.15), (2.0, -1.1, 3.15), (2.0, -1.3, 2.85), (2.0, -1.3, 2.6)], .14, 9, 'son', '#5d8fa3')
    s.tien(2.0, -1.3, 2.4, [(.14, 0), (.22, .02), (.22, .22), (.14, .26)], 10, 'kim', '#d8a24a'); s.tien(2.0, -.7, 3.28, [(.07, 0), (.07, .3), (.02, .32)], 8, 'kim', '#d8a24a')
    for i in range(4): a = i*math.pi/2+.4; s.ong((2.0, -.7, 3.58), (2.0+.38*math.cos(a), -.7+.38*math.sin(a), 3.58), .05, .05, 5, 'son', '#c8372c')
    s.tien(2.0, -.7, 3.53, [(.36, 0), (.42, .05), (.36, .1)], 14, 'son', '#c8372c')
    s.cau(2.0, -1.3, 2.05, .15, 'nuocxanh', '#8fe0f0', (8, 6), (1, 1, 1.35)); s.cau(2.0, -1.3, 1.45, .1, 'nuocxanh', '#8fe0f0', (7, 5), (1, 1, 1.3))
    s.tien(2.0, -1.3, .22, [(.75, 0), (1.05, .7), (1.1, .74), (1.02, .74), (.95, .6)], 18, 'kim', '#b9c2c7'); s.tien(2.0, -1.3, .72, [(.98, 0), (.01, .01)], 18, 'nuocxanh', '#38c6d8', False)
    s.hop(3.6, .9, .22, 1.3, 1.1, 1.0, 'betong', '#c9c3b6'); s.tien(3.6, .9, 1.22, [(.4, 0), (.42, .7), (.3, .95), (.05, 1.0)], 12, 'son', '#2f7a5a'); s.ong((3.2, .9, 1.6), (2.0, .3, 1.6), .1, .1, 7, 'son', '#5d8fa3')
    return s.ra_vat('thapnuoc', 0)

def hop_qua():
    """Hên Xui: hộp quà nơ lụa, hộp nhỏ, tiền xu vàng."""
    s = Xay(); s.hop(0, 0, 0, 8.6, 4.6, .18, 'da', '#d8cfc0', bo=.05)
    def hop(x, y, z, w, h, c, n, r):
        s.vao(x, y, z, r); s.hop(0, 0, 0, w, w, h, 'son', c, bo=.05); s.hop(0, 0, h-.02, w+.22, w+.22, h*.24, 'son', c, bo=.05)
        for a in (0, math.pi/2): s.hop(0, 0, -.0, w*.17, w+.28, h*1.24+.02, 'vai', n, rz=a)
        for a in (.5, .5+math.pi): # nơ
            for lat in (False, True):
                k = w*.34; s.vao(0, 0, h*1.24, a); s.luoi([[(k*1.5*math.sin(t*math.pi)*(.35+.65*t if t < .6 else 1.0-.2*t), y*k*.42*(.35+.9*math.sin(t*math.pi)), k*.95*math.sin(t*math.tau*.5)*math.sin(t*math.pi)*1.1+k*.12) for y in (-1, 0, 1)] for t in [i/8 for i in range(9)]], 'vai', n, True, lat=lat)
                s.luoi([[(k*(1.3*t), (-.25+t*.5)*k+y*k*.2, k*.18*math.sin(t*3)+.03) for y in (-1, 1)] for t in (0, .35, .7, 1)], 'vai', n, True, lat=lat); s.ra()
        s.cau(0, 0, h*1.24+w*.06, w*.1, 'vai', n, (8, 6), (1, 1, .8)); s.ra()
    hop(-.3, .5, .18, 2.7, 2.3, '#b81f34', '#f0c04a', .22); hop(2.1, -.6, .18, 1.35, 1.1, '#1f5f8f', '#f6efe2', -.35)
    rd = random.Random(5)
    for x, y, n in ((-2.4, -.7, 5), (-1.75, -1.6, 3), (-2.75, .35, 2)):
        for i in range(n): s.tien(x+rd.uniform(-.05, .05), y+rd.uniform(-.05, .05), .18+i*.17, [(.46, 0), (.5, .03), (.5, .13), (.46, .16), (.36, .15), (.01, .15)], 14, 'vang', '#f0b63a')
    s.vao(.6, -1.75, .22, .3, 1, .25); s.hop(0, 0, 0, .8, 1.3, .06, 'son', '#c8202c'); s.hop(0, 0, .06, .3, .3, .02, 'vang', '#f0b63a', rz=.78); s.ra()
    return s.ra_vat('hopqua', 0)

def dong_bao():
    """Trời Ơi: cụm mây giông, tia sét, vũng nước mưa."""
    s = Xay(); rd = random.Random(21); s.hop(0, 0, 0, 8.6, 4.6, .18, 'da', '#d8cfc0', bo=.05)
    s.tien(0, -.2, .18, [(1.95, 0), (1.85, .03), (.01, .035)], 22, 'nuocxanh', '#2f86a8', False)
    for x, y, z, r in ((0, 0, 5.3, 1.45), (-1.5, .1, 4.95, 1.1), (1.55, 0, 5.0, 1.15), (-.75, -.45, 4.7, 1.0), (.8, -.5, 4.75, 1.0), (.6, .5, 5.7, 1.05), (-.8, .45, 5.6, 1.0), (2.4, .1, 4.7, .7), (-2.35, 0, 4.65, .7)):
        t = .5+.45*(z-4.6)/1.4; s.cau(x*1.12, y, z-.5, r*1.12, 'vai', (t*.62, t*.66, t*.78), (12, 8), (1.05, .85, .82), .13, int(x*10)+50)
    for q in (0, .02):
        s.them([(.25, -.35+q, 4.3), (-.75, -.35+q, 2.55), (-.1, -.35+q, 2.6), (-.6, -.35+q, .7), (.85, -.35+q, 3.05), (.2, -.35+q, 3.0), (.95, -.35+q, 4.3)], [(0, 1, 2, 5, 6), (2, 3, 4, 5)] if not q else [(6, 5, 2, 1, 0), (5, 4, 3, 2)], 'son', '#ffc21a')
    s.day([(-1.7, .2, 4.2), (-1.4, .15, 3.5), (-1.75, .2, 3.0), (-1.35, .1, 2.2)], (.09, .08, .07, .01), 4, 'son', '#ffc21a')
    for i in range(16):
        x, y, z = rd.uniform(-2.3, 2.3), rd.uniform(-.9, .9), rd.uniform(.9, 3.7); s.ong((x, y, z), (x-.09, y, z-.5), .012, .035, 5, 'nuocxanh', '#bfe9f2', False)
    return s.ra_vat('dongbao', 0)

def bien_ben():
    """Biển và mái chờ bến xe."""
    s = Xay(); s.hop(0, 0, 0, 2.6, 1.3, .16, 'betong', '#c9c3b6')
    for x in (-1.15, 1.15): s.ong((x, .5, .1), (x, .5, 2.55), .06, .06, 6, 'son', TH)
    s.hop(0, .5, .5, 2.2, .05, 1.7, 'kinh', '#ffffff'); s.hop(0, .1, 2.5, 2.8, 1.5, .1, 'son', '#f4f5f5'); s.hop(0, .2, .55, 1.8, .45, .08, 'go', '#a87b50')
    s.ong((1.55, -.35, 0), (1.55, -.35, 3.1), .05, .05, 6, 'son', '#c9ced2'); s.vao(1.55, -.35, 3.1, 0, 1, math.pi/2); s.tien(0, 0, -.04, [(.01, 0), (.48, 0), (.48, .08), (.01, .08)], 16, 'son', '#1f5fae'); s.ra(); s.hop(1.55, -.41, 2.93, .5, .02, .32, 'son', '#ffffff')
    return s.ra_vat('benxe', 0)

def ban_tai():
    """Xe bán tải cảnh sát chở người ra đảo, đầu xe +X: buồng lái trước, thùng hở phía sau cho quân đứng."""
    s = Xay(); W = 1.0; c = '#f2f4f5'
    s.hop(0, 0, .45, 5.2, 2.0, .62, 'xe', c, bo=.1); s.hop(1.95, 0, .98, 1.25, 1.9, .28, 'xe', c, bo=.1)
    def sec(x, b, z0, z1): return [(x, y, z) for y, z in ((-b, z0), (-b*.98, z1-.14), (-b*.86, z1), (b*.86, z1), (b*.98, z1-.14), (b, z0))]
    s.luoi([sec(x, b, 1.0, z) for x, b, z in ((-.35, .9, 1.95), (-.2, .88, 2.02), (.85, .86, 2.0), (1.6, .93, 1.15))], 'kinh', '#ffffff', False); s.them(sec(-.36, .9, 1.0, 1.95), [(5, 4, 3, 2, 1, 0)], 'kinh', '#ffffff')
    s.hop(.32, 0, 1.96, 1.15, 1.6, .1, 'xe', c, bo=.03)
    for e in (-1, 1):
        s.hop(.28, e*.9, 1.0, .1, .08, .95, 'xe', c); s.hop(-.32, e*.88, 1.0, .1, .1, .95, 'xe', c); s.hop(0, e*1.005, .72, 5.0, .03, .2, 'son', '#1f4fae')
        s.hop(-1.5, e*.94, 1.05, 2.15, .1, .42, 'xe', c); s.hop(-1.5, e*.94, 1.47, 2.2, .14, .06, 'son', '#1f4fae'); s.hop(2.6, e*.68, .72, .06, .4, .2, 'den', '#fff2cc'); s.hop(-2.61, e*.8, .74, .05, .22, .3, 'dendo', '#d8261c')
        s.hop(.3, e*.34, 2.12, .3, .5, .17, 'dendo' if e > 0 else 'denxanh', '#ff2a2a' if e > 0 else '#2a5aff', bo=.03)
        for x in (-1.6, 1.65):
            s.vao(x, e*.98, .42, 0, 1.15, math.pi/2); s.tien(0, 0, -.13, [(.05, 0), (.22, .01), (.24, .02), (.36, .02), (.38, .07), (.38, .2), (.36, .25), (.24, .25), (.22, .26), (.05, .27)], 14, 'son', '#17181b', mau=[('#c9ced2', 'kim'), ('#8b9196', 'kim')]+[('#17181b', 'son')]*5+[('#8b9196', 'kim'), ('#c9ced2', 'kim')]); s.ra()
    s.hop(-2.55, 0, 1.05, .1, 1.95, .42, 'xe', c); s.hop(2.62, 0, .5, .1, 1.7, .18, 'son', TH); s.hop(2.6, 0, .74, .05, .9, .16, 'son', TH); s.hop(-1.5, 0, 1.03, 2.1, 1.8, .05, 'son', '#5b6066')
    return s.ra_vat('bantai', 0)

O += [phat_nguoi(), dam_cuoi(), tram_dien(), nuoc(), hop_qua(), dong_bao(), bien_ben(), ban_tai()]
xuat(os.path.abspath(sys.argv[-1]), O)
if os.environ.get('ANH'):
    x = 0
    for i, o in enumerate(O): o.location = ((i % 5)*12, -(i//5)*12, 0)
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['ANH'])
