"""Nặn hình bằng hàm khoảng cách rồi lấy mặt (surface nets), thuần numpy."""
import numpy as np, bpy
class Field:
    def __init__(s, lo, hi, h):
        s.lo=np.array(lo,np.float32); s.h=h
        n=[int(np.ceil((b-a)/h))+1 for a,b in zip(lo,hi)]
        ax=[np.arange(k,dtype=np.float32)*h+a for k,a in zip(n,lo)]
        s.X,s.Y,s.Z=np.meshgrid(*ax,indexing='ij'); s.AZ=np.abs(s.Z)
    def seg(s,a,b,ra,rb,mirror=True,zs=1.0,ys=1.0):
        Z=(s.AZ if mirror else s.Z)
        a=np.array(a,np.float32); b=np.array(b,np.float32); d=b-a; L=float(d@d)+1e-9
        px,py,pz=s.X-a[0],s.Y-a[1],Z-a[2]
        t=np.clip((px*d[0]+py*d[1]+pz*d[2])/L,0,1)
        q=np.sqrt((px-t*d[0])**2+((py-t*d[1])/ys)**2+((pz-t*d[2])/zs)**2)
        return q-(ra+(rb-ra)*t)
    def chain(s,pts,rs,k=0.03,**kw):
        o=None
        for i in range(len(pts)-1):
            d=s.seg(pts[i],pts[i+1],rs[i],rs[i+1],**kw); o=d if o is None else np.minimum(o,d) if k==0 else smin(o,d,k*0.5)
        return o
    def ell(s,c,r,mirror=True):
        Z=(s.AZ if mirror else s.Z)
        k=np.sqrt(((s.X-c[0])/r[0])**2+((s.Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2)
        return (k-1)*min(r)*(1+0.35*(max(r)/min(r)-1))
    def ring(s,c,n,R,t):
        n=np.array(n,np.float32); n/=np.linalg.norm(n)
        px,py,pz=s.X-c[0],s.Y-c[1],s.AZ-c[2]
        h=px*n[0]+py*n[1]+pz*n[2]
        q=np.sqrt(np.maximum(px*px+py*py+pz*pz-h*h,0))
        return np.sqrt((q-R)**2+h*h)-t
    def sample(s,V,F):
        p=(V-s.lo)/s.h; i=np.clip(p.astype(int),0,np.array(F.shape)-2); f=p-i
        o=0
        for a in (0,1):
            for b in (0,1):
                for c in (0,1):
                    w=(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2])
                    o=o+w*F[i[:,0]+a,i[:,1]+b,i[:,2]+c]
        return o
def smin(a,b,k):
    h=np.clip(0.5+0.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def nets(F,lo,h):
    inside=F<0; n=F.shape
    c=np.zeros([m-1 for m in n],np.int32)
    acc=np.zeros([m-1 for m in n]+[3],np.float32); cnt=np.zeros([m-1 for m in n],np.float32)
    sl=lambda o,ax:tuple(slice(o[i],n[i]-1+o[i]) for i in range(3))
    for ax in range(3):
        for u in (0,1):
            for v in (0,1):
                o=[0,0,0]; oth=[i for i in range(3) if i!=ax]; o[oth[0]]=u;o[oth[1]]=v
                p=list(o);p[ax]=1
                A=F[sl(o,ax)];B=F[sl(p,ax)]; m=(A<0)!=(B<0)
                t=np.where(m,A/np.where(m,A-B,1),0)
                cnt+=m; acc[...,ax]+=t*m
                acc[...,oth[0]]+=u*m; acc[...,oth[1]]+=v*m
    act=cnt>0; idx=-np.ones(act.shape,np.int64); idx[act]=np.arange(act.sum())
    g=np.argwhere(act).astype(np.float32)
    V=(g+acc[act]/cnt[act][:,None])*h+np.array(lo,np.float32)
    Q=[]
    for ax in range(3):
        a=[slice(None)]*3;b=[slice(None)]*3;a[ax]=slice(0,-1);b[ax]=slice(1,None)
        A=inside[tuple(a)];B=inside[tuple(b)]; oth=[(ax+1)%3,(ax+2)%3]
        for s,m in ((1,A&~B),(0,~A&B)):
            e=np.argwhere(m); ok=(e[:,oth[0]]>0)&(e[:,oth[1]]>0)&(e[:,oth[0]]<n[oth[0]]-1)&(e[:,oth[1]]<n[oth[1]]-1); e=e[ok]
            def at(u,v):
                q=e.copy(); q[:,oth[0]]-=u; q[:,oth[1]]-=v; return idx[q[:,0],q[:,1],q[:,2]]
            q=np.stack([at(1,1),at(0,1),at(0,0),at(1,0)],1)
            Q.append(q if s else q[:,::-1])
    return V,np.concatenate(Q)
def mesh(name,V,Q,col=None):
    m=bpy.data.meshes.new(name); m.vertices.add(len(V)); m.vertices.foreach_set('co',np.asarray(V,np.float32).ravel())
    k=Q.shape[1]; m.loops.add(Q.size); m.loops.foreach_set('vertex_index',np.asarray(Q,np.int32).ravel())
    m.polygons.add(len(Q)); m.polygons.foreach_set('loop_start',np.arange(0,Q.size,k,dtype=np.int32))
    m.update(calc_edges=True); m.validate()
    if col is not None:
        a=m.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([col,np.ones((len(col),1))],1).astype(np.float32).ravel())
    m.shade_smooth()
    o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); return o
