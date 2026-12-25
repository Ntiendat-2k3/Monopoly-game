"""Bộ dựng theo mét: Z lên, mặt tiền -Y. UV tính bằng mét, màu đỉnh = màu sơn, sau nhân bóng khe."""
import bpy,bmesh,numpy as np,math,random
from mathutils import Vector,Matrix
def hx(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
class Xay:
    def __init__(s): s.v=[];s.f=[];s.m=[];s.c=[];s.sm=[];s.M=[Matrix()]
    def vao(s,x=0,y=0,z=0,rz=0,k=1,rx=0,ry=0): s.M.append(s.M[-1]@Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(rx,4,'X')@Matrix.Rotation(ry,4,'Y')@Matrix.Scale(k,4))
    def ra(s): s.M.pop()
    def them(s,vs,fs,mat,c,smooth=False):
        b=len(s.v); M=s.M[-1]; s.v+=[tuple(M@Vector(v)) for v in vs]
        c=hx(c) if isinstance(c,str) else c
        for i,f in enumerate(fs): s.f.append(tuple(b+k for k in f)); s.m.append(mat); s.c.append(c); s.sm.append(smooth)
    def hop(s,x,y,z,w,d,h,mat,c,rz=0,bo=0,rx=0,ry=0):
        """Hộp, (x,y) là tâm, z là đáy. bo: vát cạnh."""
        a,b=w/2,d/2; s.vao(x,y,z+h/2,rz,1,rx,ry); q=h/2
        if bo<=0:
            v=[(i*a,j*b,k*q) for k in(-1,1) for j in(-1,1) for i in(-1,1)]
            s.them(v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],mat,c)
        else:
            bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); 
            for vv in bm.verts: vv.co=Vector((vv.co.x*w,vv.co.y*d,vv.co.z*h))
            bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bo,segments=1,affect='EDGES'); bm.verts.index_update()
            s.them([tuple(p.co) for p in bm.verts],[tuple(p.index for p in f.verts) for f in bm.faces],mat,c); bm.free()
        s.ra()
    def ong(s,p,q,r0,r1,n,mat,c,nap=True,smooth=True):
        p,q=Vector(p),Vector(q); t=(q-p).normalized(); u=t.orthogonal().normalized(); w=t.cross(u); v=[];f=[]
        for e,r in((p,r0),(q,r1)):
            for i in range(n):
                a=i/n*math.tau; v.append(e+(u*math.cos(a)+w*math.sin(a))*r)
        f=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]; s.them(v,f,mat,c,smooth)
        if nap: s.them(v,[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))],mat,c)
    def day(s,pts,rs,n,mat,c):
        """Ống theo đường gấp khúc."""
        P=[Vector(p) for p in pts]; v=[];f=[]; u=None
        for i,p in enumerate(P):
            t=((P[min(i+1,len(P)-1)]-P[max(i-1,0)])).normalized(); u=(t.orthogonal() if u is None else u-t*u.dot(t)).normalized(); w=t.cross(u); r=rs[i] if hasattr(rs,'__len__') else rs
            v+=[p+(u*math.cos(a/n*math.tau)+w*math.sin(a/n*math.tau))*r for a in range(n)]
        for i in range(len(P)-1): f+=[(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k) for k in range(n)]
        s.them(v,f,mat,c,True)
    def tien(s,x,y,z,prof,n,mat,c,smooth=True,mau=None):
        """Tiện tròn quanh trục Z: prof là [(r,z)]."""
        for i in range(len(prof)-1):
            v=[];
            for r,h in prof[i:i+2]: v+=[(x+r*math.cos(a/n*math.tau),y+r*math.sin(a/n*math.tau),z+h) for a in range(n)]
            s.them(v,[(k,(k+1)%n,n+(k+1)%n,n+k) for k in range(n)],mat if mau is None or len(mau[i])<2 else mau[i][1],c if mau is None else mau[i][0],smooth)
    def luoi(s,g,mat,c,smooth=True,lat=False):
        """Mặt cong từ lưới điểm."""
        R,K=len(g),len(g[0]); v=[p for r in g for p in r]
        f=[(i*K+j,i*K+j+1,(i+1)*K+j+1,(i+1)*K+j) for i in range(R-1) for j in range(K-1)]
        s.them(v,[t[::-1] for t in f] if lat else f,mat,c,smooth)
    def cau(s,x,y,z,r,mat,c,seg=(8,6),k=(1,1,1),nhieu=0,seed=0):
        rd=random.Random(seed); n,m=seg; v=[(0,0,1)];
        for i in range(1,m):
            for j in range(n): a=i/m*math.pi; b=(j+.5*(i%2))/n*math.tau; v.append((math.sin(a)*math.cos(b),math.sin(a)*math.sin(b),math.cos(a)))
        v.append((0,0,-1)); v=[tuple((x,y,z)[t]+p[t]*r*k[t]*(1+nhieu*(rd.random()-.5)) for t in range(3)) for p in v]
        f=[(0,1+j,1+(j+1)%n) for j in range(n)]; L=len(v)-1
        for i in range(m-2):
            for j in range(n): a=1+i*n+j; b=1+i*n+(j+1)%n; f.append((a,a+n,b+n,b))
        f+=[(L,1+(m-2)*n+(j+1)%n,1+(m-2)*n+j) for j in range(n)]; s.them(v,f,mat,c,True)
    def ra_vat(s,ten,chia=1.3,ao=True):
        me=bpy.data.meshes.new(ten); me.from_pydata(s.v,[],s.f); names=[]
        for n in s.m:
            if n not in names: names.append(n)
        for n in names: me.materials.append(bpy.data.materials.get(n) or bpy.data.materials.new(n))
        me.polygons.foreach_set('material_index',[names.index(n) for n in s.m]); me.polygons.foreach_set('use_smooth',s.sm)
        col=me.color_attributes.new('Mau','FLOAT_COLOR','CORNER'); cc=[]
        for p,c in zip(me.polygons,s.c): cc+=[*c,1]*p.loop_total
        col.data.foreach_set('color',cc)
        o=bpy.data.objects.new(ten,me); bpy.context.scene.collection.objects.link(o)
        bm=bmesh.new(); bm.from_mesh(me)
        if chia:
            for _ in range(3):
                e=[e for e in bm.edges if e.calc_length()>chia]
                if not e: break
                bmesh.ops.subdivide_edges(bm,edges=e,cuts=1,use_grid_fill=True)
        bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
        uv=bm.loops.layers.uv.new('UV')
        for f in bm.faces:
            n=f.normal
            if abs(n.z)>.96 or n.length<.5: t,b=Vector((1,0,0)),Vector((0,1,0))
            else: t=Vector((0,0,1)).cross(n).normalized(); b=n.cross(t)
            for l in f.loops: l[uv].uv=(l.vert.co.dot(t),l.vert.co.dot(b))
        bm.to_mesh(me); bm.free()
        if ao: s_ao(o)
        return o
def s_ao(o,n=22,xa=1.6,nen=True):
    """Bóng khe từng góc mặt: bắn tia theo nửa cầu quanh pháp tuyến."""
    from mathutils.bvhtree import BVHTree
    me=o.data; vs=[v.co.copy() for v in me.vertices]; fs=[tuple(p.vertices) for p in me.polygons]; k=len(vs)
    if nen:
        z=min(v.z for v in vs); vs+=[Vector(p) for p in((-60,-60,z-.01),(60,-60,z-.01),(60,60,z-.01),(-60,60,z-.01))]; fs.append((k,k+1,k+2,k+3))
    t=BVHTree.FromPolygons(vs,fs); rd=random.Random(3); D=[]
    for i in range(n):
        u=(i+.5)/n; r=math.sqrt(u); a=i*2.399963; D.append((r*math.cos(a),r*math.sin(a),math.sqrt(1-u)))
    col=me.color_attributes['Mau'].data; nho={}
    for p in me.polygons:
        nn=p.normal; u=nn.orthogonal().normalized(); w=nn.cross(u)
        for li in p.loop_indices:
            vi=me.loops[li].vertex_index; key=(vi,round(nn.x,1),round(nn.y,1),round(nn.z,1)); a=nho.get(key)
            if a is None:
                q=me.vertices[vi].co.lerp(p.center,.06)+nn*.02; h=0
                for d in D:
                    _,_,_,dist=t.ray_cast(q,u*d[0]+w*d[1]+nn*d[2],xa)
                    if dist is not None: h+=1-(dist/xa)**1.5
                a=nho[key]=max(.16,1-.95*h/n)
            c=col[li].color; col[li].color=(c[0]*a,c[1]*a,c[2]*a,1)
def xuat(path,obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path,use_selection=True,export_yup=True,export_materials='EXPORT',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_apply=False,export_image_format='NONE')
    for o in obs: print('%-12s %6d tam giac'%(o.name,sum(len(p.vertices)-2 for p in o.data.polygons)))
