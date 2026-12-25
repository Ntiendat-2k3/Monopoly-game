import sys,os; D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D); R=os.path.join(D,'..')
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from dung import *
import numpy as np
def nhap(id):
    a=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{R}/src/mod/{id}/{id}.gltf'); return [o for o in bpy.data.objects if o not in a and o.type=='MESH']
O=[]
def gon(o,n,ten):
    c=o; c.name=ten; me=c.data; M=c.matrix_world.copy(); c.parent=None; me.transform(M); c.matrix_world=Matrix()
    t=sum(len(p.vertices)-2 for p in me.polygons)
    if t>n:
        m=c.modifiers.new('d','DECIMATE'); m.ratio=n/t; dg=bpy.context.evaluated_depsgraph_get(); nm=bpy.data.meshes.new_from_object(c.evaluated_get(dg)); c.modifiers.clear(); c.data=nm
    return c
def ve_goc(o,cao=None,rong=None):
    me=o.data; v=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); lo,hi=v.min(0),v.max(0); k=(cao/(hi[2]-lo[2])) if cao else rong/max(hi[0]-lo[0],hi[1]-lo[1])
    v=(v-[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]])*k; me.vertices.foreach_set('co',v.ravel()); me.update()
for i,(id,n) in enumerate((('namaqualand_boulder_04',900),('namaqualand_boulder_05',900))):
    o=max(nhap(id),key=lambda o:len(o.data.polygons)); gon(o,n,f'da{i}'); ve_goc(o,rong=1); o.data.materials[0].name=f'da{i}'; O.append(o)
o=nhap('lifebuoy')[0]; gon(o,900,'phao'); ve_goc(o,rong=1); o.data.materials[0].name='phao'; O.append(o)
sh=nhap('dutch_ship_medium'); print([ (o.name,len(o.data.polygons),[m.name for m in o.data.materials]) for o in sh])
bpy.ops.object.select_all(action='DESELECT')
for o in sh:o.select_set(True)
bpy.context.view_layer.objects.active=sh[0]
if len(sh)>1: bpy.ops.object.join()
o=bpy.context.view_layer.objects.active; gon(o,16000,'tauco'); ve_goc(o,rong=1); print([m.name for m in o.data.materials]); O.append(o)
def cay(id,ten,so_la,to,n_than):
    """Giữ thân cành (rút lưới), giữ một phần lá và phóng to phần giữ lại."""
    ob=nhap(id); print(id,[(o.name,len(o.data.polygons),[m.name for m in o.data.materials]) for o in ob])
    ob=[o for o in ob if 'LOD' not in o.name or o.name.endswith('LOD0')][:1] if len(ob)>1 and id=='pachira_aquatica_01' else ob
    bpy.ops.object.select_all(action='DESELECT')
    for o in ob:o.select_set(True)
    bpy.context.view_layer.objects.active=ob[0]
    if len(ob)>1: bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active; me=o.data; me.transform(o.matrix_world); o.parent=None; o.matrix_world=Matrix()
    names=[m.name for m in me.materials]; la=[i for i,n in enumerate(names) if 'lea' in n.lower() or 'twig' in n.lower()]
    nv=len(me.vertices); co=np.empty(nv*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    np_=len(me.polygons); mi=np.empty(np_,np.int32); me.polygons.foreach_get('material_index',mi); ls=np.empty(np_,np.int32); me.polygons.foreach_get('loop_start',ls); lt=np.empty(np_,np.int32); me.polygons.foreach_get('loop_total',lt)
    lv=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',lv); uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
    isla=np.isin(mi,la); P=np.where(isla)[0]
    # Gom mảnh lá theo đỉnh chung
    par=np.arange(nv)
    ed=np.concatenate([np.stack([lv[ls[P]],lv[ls[P]+k]],1) for k in(1,2)])
    for _ in range(40):
        m=np.minimum(par[ed[:,0]],par[ed[:,1]]); old=par.copy(); np.minimum.at(par,ed[:,0],m); np.minimum.at(par,ed[:,1],m); par=par[par]
        if (par==old).all(): break
    root=par[lv[ls[P]]]; ids,inv=np.unique(root,return_inverse=True); print('manh la',len(ids),'tam giac/manh',len(P)/max(1,len(ids)))
    rng=np.random.default_rng(4); per=len(P)/len(ids); giu=rng.permutation(len(ids))[:int(so_la/per)]; keep=np.zeros(len(ids),bool); keep[giu]=True; K=P[keep[inv]]; kid=inv[keep[inv]]
    cen=np.zeros((len(ids),3)); cnt=np.zeros(len(ids)); 
    for k in range(3): np.add.at(cen,kid,co[lv[ls[K]+k]]); np.add.at(cnt,kid,1)
    cen/=np.maximum(cnt,1)[:,None]
    V=np.stack([co[lv[ls[K]+k]] for k in range(3)],1); V=cen[kid][:,None]+(V-cen[kid][:,None])*to; U=np.stack([uv[ls[K]+k] for k in range(3)],1)
    lm=bpy.data.meshes.new(ten+'_la'); lm.vertices.add(len(K)*3); lm.vertices.foreach_set('co',V.astype(np.float32).ravel()); lm.loops.add(len(K)*3); lm.loops.foreach_set('vertex_index',np.arange(len(K)*3,dtype=np.int32)); lm.polygons.add(len(K)); lm.polygons.foreach_set('loop_start',np.arange(0,len(K)*3,3,dtype=np.int32)); lm.update(calc_edges=True)
    lm.uv_layers.new(name='UV').data.foreach_set('uv',U.astype(np.float32).ravel())
    # Pháp tuyến hướng ra từ giữa tán: tán sáng tối như một khối
    c0=V.reshape(-1,3).mean(0); c0[2]-=.15*(V[...,2].max()-V[...,2].min()); nn=V.reshape(-1,3)-c0; nn/=np.linalg.norm(nn,axis=1,keepdims=True); lm.normals_split_custom_set([tuple(x) for x in nn])
    lm.materials.append(bpy.data.materials.new(ten+'_la')); lo_=bpy.data.objects.new(ten+'_la',lm); bpy.context.scene.collection.objects.link(lo_)
    bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index in la or 'branch' in names[f.material_index]],context='FACES'); loose=[v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm,geom=loose,context='VERTS'); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.004); bm.to_mesh(me); bm.free()
    gon(o,n_than,ten+'_than'); me=o.data
    h=max(v.co.z for v in lm.vertices); k=1/h; print(ten,'cao goc',h)
    for m in(me,lm): m.transform(Matrix.Scale(k,4))
    while len(me.materials)>1: me.materials.pop()
    me.polygons.foreach_set('material_index',[0]*len(me.polygons)); me.materials[0]=bpy.data.materials.new(ten+'_than'); O.extend([o,lo_])
cay('jacaranda_tree','cay0',2900,3.4,700)
def dua():
    s=Xay(); rd=random.Random(5); P=[(.9*(t/9)**1.8,0,t*7.2/9) for t in range(10)]
    s.day(P,[.3,.23,.2,.18,.17,.165,.16,.155,.15,.17],8,'dua','#d8c8b0'); tx,_,tz=P[-1]
    for i in range(17):
        a=i*2.4; nghieng=.95-1.25*(i/16); L=3.1+rd.random()*.5; ca,sa=math.cos(a),math.sin(a); pts=[]
        for k in range(9): t=k/8; pts.append(Vector((t*L*math.cos(nghieng*.7)*(1-.18*t),0,math.sin(nghieng)*L*t-1.9*t*t*(1-.25*nghieng))))
        W=lambda p:(tx+p.x*ca-p.y*sa,p.x*sa+p.y*ca,tz+.1+p.z); s.day([W(p) for p in pts],[.05-.005*k for k in range(9)],3,'cay','#7f9a3f')
        mau=('#3f7a2c','#4f8c30','#6a9a38')[i%3] if i<13 else '#a89a4a'
        for k in range(1,17):
            t=k/16.5; j=min(7,int(t*8)); f=t*8-j; p=pts[j].lerp(pts[j+1],f); d=(pts[j+1]-pts[j]).normalized(); l=1.0*math.sin(min(1,t*1.15+.12)*2.75)**.7
            for e in(-1,1):
                q=p+d*l*.45+Vector((0,e*l*.8,-.2*l)); r=p+d*l*.75+Vector((0,e*l*1.05,-.62*l)); w=d*.085
                s.them([W(p-w),W(p+w),W(q+w*.9),W(q-w*.9),W(r)],[(0,1,2,3),(3,2,4)] if e>0 else [(3,2,1,0),(4,2,3)],'cay',mau)
    for i in range(6): a=i*1.05; s.cau(tx+.26*math.cos(a),.26*math.sin(a),tz-.12,.17,'son',('#6f8f3a','#a87b3f')[i%2],(8,6),(1,1,1.2))
    return s.ra_vat('dua',0,ao=False)
O.append(dua())
def bui(ten,cs,n=26,seed=1):
    s=Xay(); rd=random.Random(seed)
    for i in range(n):
        a,q=rd.random()*6.28,rd.random()**.5; h=.55+.5*rd.random(); x,y=.25*q*math.cos(a),.25*q*math.sin(a); dx,dy=math.cos(a)*.45*q+.08*rd.random(),math.sin(a)*.45*q; w=.05+.03*rd.random(); c=rd.choice(cs)
        s.luoi([[(x-w*math.sin(a),y+w*math.cos(a),0),(x+w*math.sin(a),y-w*math.cos(a),0)],[(x+dx*.5-w*.8*math.sin(a),y+dy*.5+w*.8*math.cos(a),h*.62),(x+dx*.5+w*.8*math.sin(a),y+dy*.5-w*.8*math.cos(a),h*.62)],[(x+dx-.004,y+dy,h*.8),(x+dx+.004,y+dy,h*.8)]],'cay',c,True)
    return s
s=bui('co',('#5f8f34','#74a040','#4f7f30')); O.append(s.ra_vat('co',0,ao=False))
s=bui('hoa',('#4f7f30','#5f8f34'),16,3); rd=random.Random(2)
for i in range(9): a=i*.7; s.cau(.3*math.cos(a)*rd.random(),.3*math.sin(a)*rd.random(),.55+.35*rd.random(),.09,'hoa',('#ffffff','#f6d9e2')[i%2],(6,4),(1,1,.6))
O.append(s.ra_vat('hoa',0,ao=False))
s=Xay(); rd=random.Random(12)
for i in range(130):
    u=rd.random(); a=rd.random()*6.28; z=u*.95; r=math.sqrt(max(0,1-u*u)); p=Vector((r*math.cos(a),r*math.sin(a),z)); t=p.orthogonal().normalized(); b=p.cross(t); g=rd.random()*6.28; t2=t*math.cos(g)+b*math.sin(g); b2=p.cross(t2); c=(p*.5).to_tuple(); q=p*(.46+.1*rd.random())
    s.them([q-t2*.03,q+b2*.055+t2*.07+p*.03,q+t2*.2+p*.05,q-b2*.055+t2*.07+p*.03],[(0,1,2,3)],'cay',rd.choice(('#3f7a2c','#4f8c30','#5f9a3a','#6fa844')))
s.cau(0,0,.18,.42,'cay','#274d1f',(8,5),(1,1,.95)); O.append(s.ra_vat('bui',0,ao=False))
xuat(os.path.join(R,'web','a','cay.glb'),O)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(R+'/out/cay.blend'))
