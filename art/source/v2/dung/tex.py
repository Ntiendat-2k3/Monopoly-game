import bpy,numpy as np,os,sys
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); W=os.path.join(R,'web','a')
def load(p,size=None):
    i=bpy.data.images.load(os.path.abspath(p)); i.colorspace_settings.name='Non-Color'
    if size: i.scale(size,size)
    a=np.empty(i.size[0]*i.size[1]*4,np.float32); i.pixels.foreach_get(a); return a.reshape(i.size[1],i.size[0],4)
def save(a,name,q=82):
    h,w=a.shape[:2]
    if a.shape[2]==3: a=np.concatenate([a,np.ones((h,w,1),np.float32)],2)
    i=bpy.data.images.new(name,w,h,alpha=True); i.colorspace_settings.name='Non-Color'; i.pixels.foreach_set(a.astype(np.float32).ravel())
    s=bpy.context.scene.render.image_settings; i.filepath_raw=os.path.join(W,name+'.webp'); i.file_format='WEBP'; i.save(quality=q)
which=sys.argv[sys.argv.index('--')+1:]
if 'rong' in which:
    n=load(R+'/out/rong_n.png'); save(n[...,:3],'rong_n',88)
    ao=load(R+'/out/rong_ao.png'); c=load(R+'/out/rong_c.png'); save(np.stack([ao[...,0],c[...,1],c[...,2]],2),'rong_m',80)
    # Vảy: hàng so le, vảy sau đè vảy trước; ô lặp 4 x 4 vảy
    N=512; y,x=np.mgrid[0:N,0:N].astype(np.float32)/N; K=4
    hgt=np.zeros((N,N),np.float32); edge=np.zeros_like(hgt); top=np.full((N,N),-9.,np.float32)
    for row in range(-2,2*K+3):
        for col in range(-1,K+2):
            cx=(col+(0.5 if row%2 else 0))/K; cy=row/(2*K)
            u=(x-cx)*K; v=(y-cy)*K                 # vảy hướng +v (về đuôi)
            tip=np.where(v>0,1.0,0.8); r=np.sqrt((u/0.62)**2+(v/0.72)**2)
            m=(r<1)&(v>-0.45)
            z=0.62-0.5*v*0+0.55*(v)*0.7 - 0.55*np.clip(r,0,1)**5 - 0.18*u*u
            ridge=0.03*np.cos(np.arctan2(u,v+0.9)*42)*np.clip(r-0.25,0,1)
            order=-row
            better=m&(order>top)
            hgt=np.where(better,z+ridge,hgt); edge=np.where(better,np.clip((r-0.72)/0.28,0,1),edge); top=np.where(better,order,top)
    def blur(a,k):
        for _ in range(k): a=(a+np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1))/5
        return a
    hb=blur(hgt,2); dx=(np.roll(hb,-1,1)-np.roll(hb,1,1))*N/2/K*0.55; dy=(np.roll(hb,-1,0)-np.roll(hb,1,0))*N/2/K*0.55
    nn=np.stack([-dx,-dy,np.ones_like(dx)],2); nn/=np.linalg.norm(nn,axis=2,keepdims=True)
    occ=np.clip(1-(blur(hgt,14)-hgt)*2.6,0.15,1)
    save(nn*0.5+0.5,'vay_n',86); save(np.stack([occ,blur(edge,1),np.clip(hgt,0,1)],2),'vay_m',80)
if 'nen' in which:
    # Vật liệu quét: màu và pháp tuyến 512
    for src,name in dict(aerial_beach_01='cat',leafy_grass='co',painted_plaster_wall='vua',clay_roof_tiles_02='ngoi',weathered_planks='go',corrugated_iron_02='ton',asphalt_04='nhua',floor_pavement='gach',concrete_wall_008='betong',palm_tree_bark='dua',reed_roof_04='la',cobblestone_floor_08='da').items():
        save(load(f'{R}/src/tex/{src}_diff.jpg',512)[...,:3],name+'_d',78); save(load(f'{R}/src/tex/{src}_nor.jpg',512)[...,:3],name+'_n',78)
    for n in ('kloofendal_48d_partly_cloudy_puresky','qwantani_sunset_puresky','belfast_sunset_puresky'):
        i=bpy.data.images.load(f'{R}/src/hdr/{n}.hdr'); w,h=i.size; a=np.empty(w*h*4,np.float32); i.pixels.foreach_get(a); a=a.reshape(h,w,4)[...,:3]
        k=np.unravel_index(a.sum(2).argmax(),a.shape[:2]); print(n,a.shape,'max',a.max(),'mean',a.mean((0,1)),'sun v,u',k[0]/h,k[1]/w)
        a=np.maximum(a,0); save(np.sqrt(a/(a+1)),dict(k='ngay',q='chieu',b='toi')[n[0]],90)   # nén dải sáng: t = sqrt(c/(1+c))
if 'bien' in which:
    N=512; rng=np.random.default_rng(7); L=60.0
    k=np.fft.fftfreq(N,1/N)*2*np.pi/L; kx,ky=np.meshgrid(k,k); kk=np.hypot(kx,ky); kk[0,0]=1
    V=6.5; Lw=V*V/9.81; cosf=(kx*.8+ky*.6)/kk
    P=np.exp(-1/(kk*Lw)**2)/kk**4*(0.25+0.75*cosf**2)*np.exp(-(kk*0.12)**2); P[0,0]=0
    F=np.sqrt(P)*(rng.normal(size=(N,N))+1j*rng.normal(size=(N,N)))
    h=np.fft.ifft2(F).real; h/=h.std()
    dx=np.fft.ifft2(np.fft.fft2(h)*1j*kx).real; dy=np.fft.ifft2(np.fft.fft2(h)*1j*ky).real; s=np.hypot(dx,dy).std()*3.2; 
    # Vệt nắng đáy nước: ánh sáng tụ theo độ cong mặt sóng, chỉ lấy sóng vừa
    F2=np.fft.fft2(h)*np.exp(-(kk*.55)**2)*(kk>.35); sx=np.fft.ifft2(F2*1j*kx).real; sy=np.fft.ifft2(F2*1j*ky).real; m=np.hypot(sx,sy).std()
    acc=np.zeros((N,N)); gy,gx=np.mgrid[0:N,0:N]; D=11.0
    for ox in(0,.5):
        for oy in(0,.5):
            px=(gx+ox+sx/m*D).round().astype(int)%N; py=(gy+oy+sy/m*D).round().astype(int)%N; np.add.at(acc,(py,px),.25)
    for _ in range(2): acc=(acc*2+np.roll(acc,1,0)+np.roll(acc,-1,0)+np.roll(acc,1,1)+np.roll(acc,-1,1))/6
    ca=np.clip((acc-.55)/2.6,0,1)
    save(np.stack([np.clip(.5-dx/s*.5,0,1),np.clip(.5-dy/s*.5,0,1),ca],2),'song',88)
    # Bọt: bong bóng Worley hai cỡ, lặp được
    def wor(n,seed):
        r=np.random.default_rng(seed); p=r.random((n,n,2)); y,x=np.mgrid[0:N,0:N]/N*n; a=np.full((N,N),9.);b=np.full((N,N),9.); ix,iy=x.astype(int),y.astype(int)
        for i in(-1,0,1):
            for j in(-1,0,1):
                q=p[(iy+j)%n,(ix+i)%n]; d=np.hypot(ix+i+q[...,0]-x,iy+j+q[...,1]-y); b=np.where(d<a,a,np.minimum(b,d)); a=np.minimum(a,d)
        return a,b
    a1,b1=wor(9,1);a2,b2=wor(26,2);a3,b3=wor(60,3); f=np.clip(1-(b1-a1)*2.0,0,1)**1.5*.6+np.clip(1-(b2-a2)*2.2,0,1)**1.6*.45+np.clip(1-(b3-a3)*2,0,1)*.2
    n1=np.fft.ifft2(np.fft.fft2(rng.normal(size=(N,N)))*np.exp(-(np.fft.fftfreq(N,1/N)[None]**2+np.fft.fftfreq(N,1/N)[:,None]**2)/60)).real; n1=(n1-n1.min())/(n1.max()-n1.min())
    save(np.stack([np.clip(f,0,1),n1,np.clip(1-a2*1.3,0,1)],2),'bot',80)
if 'cay' in which:
    M=R+'/src/mod/'
    for p,n,s in (('jacaranda_tree/textures/jacaranda_tree_leaves_diff_1k.jpg','lacay_d',256),('jacaranda_tree/textures/jacaranda_tree_trunk_diff_1k.jpg','thancay_d',256),('namaqualand_boulder_04/textures/namaqualand_boulder_04_diff_1k.jpg','da0_d',512),('namaqualand_boulder_04/textures/namaqualand_boulder_04_nor_gl_1k.jpg','da0_n',512),('namaqualand_boulder_05/textures/namaqualand_boulder_05_diff_1k.jpg','da1_d',512),('namaqualand_boulder_05/textures/namaqualand_boulder_05_nor_gl_1k.jpg','da1_n',512),('lifebuoy/textures/lifebuoy_diff_1k.jpg','phao_d',256),('dutch_ship_medium/textures/dutch_ship_medium_hull_diff_1k.jpg','tau_hull_d',512),('dutch_ship_medium/textures/dutch_ship_medium_sails_diff_1k.jpg','tau_sails_d',256),('dutch_ship_medium/textures/dutch_ship_medium_rigging_diff_1k.jpg','tau_rigging_d',256)): save(load(M+p,s)[...,:3],n,78)
    for f in sorted(os.listdir(W)):
        if f.endswith('_d.webp'): a=load(W+'/'+f)[...,:3]; print('TB',f,[round(float(x),3) for x in (a**2.2).mean((0,1))])
