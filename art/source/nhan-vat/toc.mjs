// tóc: mảng lớn mềm, ngọn cong
const f=n=>+n.toFixed(1)
const bz=(p,t)=>[0,1].map(k=>p[0][k]*(1-t)**3+3*p[1][k]*t*(1-t)**2+3*p[2][k]*t*t*(1-t)+p[3][k]*t**3)
const sm=P=>{let d='M'+f(P[0][0])+' '+f(P[0][1]);for(let i=1;i<P.length-1;i++){const a=P[i],b=P[i+1];d+='Q'+f(a[0])+' '+f(a[1])+' '+f((a[0]+b[0])/2)+' '+f((a[1]+b[1])/2)}const z=P.at(-1);return d+'L'+f(z[0])+' '+f(z[1])}
export function rb(p,w,o={}){const{root=.3,off=0,k=1,a=0,b=1,pk=.45,wv=[0,1,0]}=o,n=34,L=[],Q=[]
 const at=t=>{const[x,y]=bz(p,t);return[x+wv[0]*Math.sin(Math.PI*2*(wv[1]*t+wv[2]))*Math.min(1,t*2.2),y]}
 for(let i=0;i<=n;i++){const u=i/n,t=a+(b-a)*u,[x,y]=at(t),[c,d]=at(Math.min(1,t+.02)),[e,g]=at(Math.max(0,t-.02)),l=Math.hypot(c-e,d-g)||1,nx=-(d-g)/l,ny=(c-e)/l
  const s=t<pk?root+(1-root)*Math.sin(t/pk*Math.PI/2):Math.cos((t-pk)/(1-pk)*Math.PI/2)**.75;let h=w*s/2*k;if(a>0||b<1)h*=Math.sin(Math.PI*u)**.8;const m=off*w*s/2
  L.push([x+nx*(h+m),y+ny*(h+m)]);Q.push([x-nx*(h-m),y-ny*(h-m)])}
 return sm(L)+sm(Q.reverse()).replace('M','L')+'Z'}
export const lock=(c,p,w,o={})=>{const s=o.s||1,g=(q)=>rb(p,w,{...o,...q});return`<path d="${g({})}" fill="${o.fill||'url(#hg)'}" stroke="${c.ln}" stroke-width="2.2" stroke-opacity=".7" stroke-linejoin="round"/>`+(o.tint?`<path d="${g({})}" fill="${c.sh}" opacity="${o.tint}"/>`:'')
 +`<path d="${g({off:.56*s,k:.44})}" fill="${c.sh}" opacity=".34"/><path d="${g({off:-.42*s,k:.2,a:.06,b:.86})}" fill="${c.hi}" opacity=".3"/><path d="${g({off:.02,k:.035,a:.12,b:.93})}" fill="${c.ln}" opacity=".45"/>`}
// mảng tóc có nhiều ngọn. tips [x,y,uốn], val [x,y]
export function mass(L,R,top,tips,val,{bulge=0}={}){const V=[L,...val,R],n=tips.length,E=(v,t,side,w,sh=0,end)=>{const h=t[1]-v[1],bu=end?side*bulge:0;return[[v[0]+(t[0]-v[0])*.08+bu-sh*.6,v[1]+h*.42],[t[0]-(t[2]||0)+side*w*.3+bu*.7-sh,t[1]-h*.3]]}
 const q=a=>f(a[0])+' '+f(a[1]);let d=`M${q(L)}${top}`,sh='',li=''
 for(let i=n-1;i>=0;i--){const t=tips[i],a=V[i+1],b=V[i],w=a[0]-b[0],r=E(a,t,1,w,0,i==n-1),l=E(b,t,-1,w,0,i==0);d+=`C${q(r[0])} ${q(r[1])} ${q(t)}C${q(l[1])} ${q(l[0])} ${q(b)}`
  const r2=E(a,t,1,w,w*.3,i==n-1),l2=E(b,t,-1,w,-w*.2,i==0);sh+=`M${q(a)}C${q(r[0])} ${q(r[1])} ${q(t)}C${q(r2[1])} ${q(r2[0])} ${q(a)}Z`;li+=`M${q(b)}C${q(l[0])} ${q(l[1])} ${q(t)}C${q(l2[1])} ${q(l2[0])} ${q(b)}Z`}
 return{d:d+'Z',sh,li}}
const CAP='C308 336 384 228 500 228C616 228 692 336 672 500'
const FR={
 kinh:{K:[486,250],t:[[350,618,16],[398,528,18],[452,512,16],[516,540,20],[566,508,-10],[608,526,-16],[652,614,-18]],v:[[372,476],[424,446],[482,440],[540,440],[588,444],[632,474]]},
 muc:{K:[500,250],t:[[350,640,14],[390,534,14],[440,516,12],[484,528,8],[530,520,-8],[566,514,-12],[612,534,-14],[652,640,-14]],v:[[370,484],[416,450],[464,440],[507,428],[548,440],[588,450],[632,484]]},
 song:{K:[566,248],t:[[344,650,-16],[380,552,-26],[436,512,-34],[500,494,-40],[628,524,34],[660,640,18]],v:[[362,520],[404,472],[462,438],[572,378],[642,476]]},
 lua:{K:[500,248],t:[[346,700,12],[374,566,-14],[414,512,-22],[464,480,-22],[538,480,22],[588,512,22],[628,566,14],[656,700,-12]],v:[[362,540],[394,480],[440,436],[502,372],[562,436],[608,480],[640,540]]}}
export const fringe=id=>mass([328,500],[672,500],CAP,FR[id].t,FR[id].v)
export function hair(id,c){let back='',fr='';const L=(p,w,o)=>lock(c,p,w,o),base=(d)=>`<path d="${d}" fill="url(#hb)" stroke="${c.ln}" stroke-width="2.2" stroke-opacity=".7"/>`
 const capB=(y)=>`C300 300 390 226 500 226C610 226 700 300 ${y}`
 if(id==='kinh'){const m=mass([326,420],[674,420],capB('674 420'),[[340,738,36],[392,752,26],[448,742,14],[552,742,-14],[608,752,-26],[660,738,-36]],[[366,690],[420,694],[500,690],[580,694],[634,690]],{bulge:44});back=base(m.d)+`<path d="${m.li}" fill="${c.hi}" opacity=".18"/>`
  for(const s of[-1,1]){back+=L([[500+s*46,250],[500+s*232,262],[500+s*232,640],[500+s*150,764]],84,{s,tint:.12});back+=L([[500+s*46,250],[500+s*210,270],[500+s*204,620],[500+s*118,742]],66,{s,tint:.3})
   fr+=L([[500+s*46,250],[500+s*204,262],[500+s*200,590],[500+s*146,712]],58,{s})}}
 if(id==='muc'){const m=mass([328,430],[672,430],capB('672 430'),[[420,570,20],[500,570,0],[580,570,-20]],[[460,540],[540,540]],{bulge:0});back=base(m.d)
  for(const s of[-1,1]){const T=(dx,y,w,o)=>L([[500+s*172,372],[500+s*(282+o.u),296+o.u],[500+s*(326+o.u*.6),690],[500+s*dx,y]],w,{s,root:.3,pk:.5,wv:[s*16,1,.1],...o})
   back+=T(322,1120,96,{u:26,tint:.2})+T(206,1010,84,{u:-46,tint:.32})+T(286,1190,104,{u:6,tint:.08})+T(236,1100,92,{u:-24})+T(344,1010,70,{u:34})
   fr+=L([[500+s*46,250],[500+s*196,268],[500+s*184,640],[500+s*150,842]],50,{s,wv:[s*8,1,0]})}}
 if(id==='song'){const m=mass([326,430],[674,430],capB('674 430'),[[330,950,20],[420,980,10],[500,960,0],[580,980,-10],[670,950,-20]],[[376,880],[460,890],[540,890],[624,880]],{bulge:60});back=base(m.d)
  for(const s of[-1,1]){const W=(x,y,w,o)=>L([[500+s*40,252],[500+s*(236+(o.u||0)*.6),270],[500+s*(236+(o.u||0)),760],[500+s*x,y]],w,{s,pk:.6,wv:[s*24,1.6,.05],...o})
   back+=W(250,1070,112,{tint:.22,u:16})+W(130,1030,104,{tint:.34,u:-60})+W(196,1110,116,{tint:.06,u:-14})
   fr+=L([[500+s*46,250],[500+s*214,262],[500+s*206,700],[500+s*172,960]],66,{s,pk:.55,wv:[s*20,1.5,.05]})+L([[500+s*140,440],[500+s*188,540],[500+s*170,700],[500+s*142,820]],34,{s,wv:[s*14,1.4,.1]})}}
 if(id==='lua'){const m=mass([326,430],[674,430],capB('674 430'),[[300,1300,10],[420,1320,0],[580,1320,0],[700,1300,-10]],[[360,1230],[500,1230],[640,1230]],{bulge:40});back=base(m.d)
  for(const s of[-1,1]){const W=(x,y,w,o)=>L([[500+s*40,252],[500+s*(226+(o.u||0)*.6),270],[500+s*(214+(o.u||0)),900],[500+s*x,y]],w,{s,pk:.62,wv:[s*13,1.1,.1],...o})
   back+=W(306,1330,118,{tint:.16,u:26})+W(150,1330,110,{tint:.3,u:-50})+W(232,1360,124,{tint:.04})
   fr+=L([[500+s*46,250],[500+s*204,268],[500+s*186,760],[500+s*176,1090]],62,{s,pk:.5,wv:[s*10,1.2,.05]})}}
 // mái
 const F=FR[id],m=fringe(id);fr+=`<path d="${m.d}" fill="url(#hg)" stroke="${c.ln}" stroke-width="2.4" stroke-opacity=".8" stroke-linejoin="round"/><clipPath id="hc"><path d="${m.d}"/></clipPath><g clip-path="url(#hc)">`
 fr+=`<ellipse cx="420" cy="300" rx="150" ry="110" fill="${c.hg[2][1]}" opacity=".3" filter="url(#b16)"/><path d="M328 520C318 380 350 300 400 250L300 220V540ZM672 520C682 380 650 300 600 250L700 220V540Z" fill="${c.sh}" opacity=".34" filter="url(#b8)"/>`
 fr+=`<path d="${m.sh}" fill="${c.sh}" opacity=".4"/><path d="${m.li}" fill="${c.hi}" opacity=".26"/>`
 // rãnh tóc chạy từ kẽ mái lên xoáy, mảnh dần
 const[kx,ky]=F.K,ray=(x,y,e,w,o)=>{const dx=x-kx,h=y-ky,l=(a,b)=>[a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e],p=[[x,y],[x+dx*.1,y-h*.5],[kx+dx*.72,ky+h*.1],[kx+dx*.08,ky]],a=l(p[0],p[1]),b=l(p[1],p[2]),g=l(p[2],p[3]),m=l(a,b),q=l(b,g);return`<path d="${rb([p[0],a,m,l(m,q)],w,{root:1,pk:.01})}" fill="${c.ln}" opacity="${o}"/>`}
 F.v.forEach(([x,y],i)=>{fr+=ray(x,y+6,i%2?.55:.86,5.5,.42)})
 F.t.forEach(([x,y],i)=>{fr+=ray(x,Math.min(y-46,470),i%2?.42:.3,3,.26)})
 fr+='</g>'
 // vệt bóng: dải cong, mép dưới nhọn không đều
 let hi='';for(const[a,h,w]of[[2.66,18,5.5],[2.599,31,5.5],[2.537,22,5.5],[2.476,32,5.5],[2.414,48,5.5],[2.353,30,5.5],[2.291,39,5.5],[2.23,54,5.5],[2.169,32,5.5],[2.107,38,5.5],[2.046,48,5.5],[1.984,25,5.5],[1.923,28,5.5],[1.861,31,5.5],[1.8,14,5.5],[1.42,18,5.5],[1.358,33,5.5],[1.296,25,5.5],[1.234,36,5.5],[1.172,53,5.5],[1.11,32,5.5],[1.048,39,5.5],[0.986,48,5.5],[0.924,25,5.5],[0.862,25,5.5],[0.8,24,5.5]]){const x=500+Math.cos(a)*150,y=448-Math.sin(a)*122,dx=(x-F.K[0])*.16*h/40;hi+=`<path d="M${f(x-dx)} ${f(y-h*.55)}C${f(x-dx*.4+w)} ${f(y-h*.3)} ${f(x+w)} ${f(y+h*.2)} ${f(x+dx)} ${f(y+h*.75)}C${f(x-w)} ${f(y+h*.2)} ${f(x-dx*.4-w)} ${f(y-h*.3)} ${f(x-dx)} ${f(y-h*.55)}Z"/>`}
 fr+=`<g fill="${c.hi}" opacity=".3" filter="url(#b8)">${hi}</g><g fill="${c.hi}" opacity="${id==='lua'?.85:.5}" filter="url(#b1)">${hi}</g>`
 return{back,fr}}
