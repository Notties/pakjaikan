uniform int uG;uniform int uN;uniform float uP;uniform int uI;uniform vec4 uCat;uniform float uT;uniform int uK;uniform float uL;uniform int uAct,uW;uniform float uA,uYaw,uBl,uZ;uniform vec3 uHead;
// 1 when nobody sits on the bench.
uniform int uE;
bool all_=false;float slack=0.;float mark=0.;
#define TAU 6.2831853
float sphere(vec3 p,float r){return length(p)-r;}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 d=b-a,q=p-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
const vec3 FL[22]=vec3[22](vec3(-2.776,0.044,1.0),vec3(-2.430,0.076,1.0),vec3(-2.133,0.229,1.0),vec3(-1.718,0.476,1.0),vec3(-1.403,0.118,1.0),vec3(1.624,1.979,1.0),vec3(1.717,1.887,1.0),vec3(1.851,2.331,1.0),vec3(2.043,2.266,1.0),vec3(2.170,1.934,1.0),vec3(2.251,2.169,1.0),vec3(-1.350,1.750,1.0),vec3(0.350,2.620,1.0),vec3(-0.750,1.200,0.0),vec3(-0.200,1.550,0.0),vec3(0.550,1.350,0.0),vec3(0.950,1.750,0.0),vec3(-1.700,1.200,0.0),vec3(-0.550,2.350,0.0),vec3(0.900,2.550,0.0),vec3(2.550,1.050,0.0),vec3(-2.600,1.100,0.0));
vec2 best;
void put(float d,float m){if(d<best.x)best=vec2(d,m);}
bool on(int g){if(g==8)return !all_&&uG==8;if(all_&&uN==0&&uG==4)return g==4||g==0;if(all_&&uN==0&&g==4)return false;if(all_&&g==6)return false;return all_?((g==1||g==2)?uN==0:g==7?false:g==5?uN==0:true):g==uG;}
const vec3 TREE=vec3(-2.50,0.,-.90);const vec3 LAMP=vec3(-2.50,0.,-.90);
const vec3 BULB=vec3(-1.604,2.72,-.502);
const float SC=.76,UP=.5;const int NP=7;
vec4 puff(int i){
 if(uK==0){if(i==0)return vec4(.02,3.50,0.,.62);if(i==1)return vec4(-.60,3.12,.08,.50);if(i==2)return vec4(.60,3.14,-.08,.49);if(i==3)return vec4(-.02,2.98,.50,.53);if(i==4)return vec4(0.,3.02,-.5,.5);if(i==5)return vec4(-.92,2.72,.05,.36);return vec4(.90,2.74,.12,.35);}
 if(uK==1){if(i==0)return vec4(0.,3.02,0.,.88);return vec4(0.,3.02,0.,.05);}
 if(i==0)return vec4(.04,3.62,-.05,.74);if(i==1)return vec4(-.82,3.06,.1,.56);if(i==2)return vec4(.88,2.92,.1,.52);if(i==3)return vec4(.10,2.98,.62,.50);if(i==4)return vec4(-.1,3.2,-.65,.5);return vec4(.04,3.62,-.05,.05);}
float leaf(vec3 q,int i){vec4 b=puff(i);float y=uK==0?.94:uK==1?1.30-.16*clamp(q.y-b.y,-1.,1.):.50;vec3 d=q-b.xyz;if(uK==2)d.y+=.10*dot(d.xz,d.xz);return ell(d,vec3(b.w,b.w*y,b.w)-.045);}
// Leaves in small round bunches: how much a bunch stands out, and the line under some of them.
vec2 bunch(vec3 p){vec3 q=p/.33,i=floor(q),f=q-i;float a=9.,b=9.;vec3 ca,oa;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),o=g+.15+.7*h3(i+g+60.)-f;float d=dot(o,o);if(d<a){b=a;a=d;ca=i+g;oa=o;}else if(d<b)b=d;}
 float gap=sqrt(b)-sqrt(a);float r=h3(ca+17.).x;return vec2(1.-a,(r<.3&&oa.y>.55*sqrt(a))?smoothstep(.12,.05,gap):0.);}
vec3 tailAt(float s){float sw=.42*sin(TAU*uP-s*1.7);float a=.55+sw*s;float r=.56*sin(1.85*s);return vec3(.08+r*cos(a),.065+.46*s*s*s+.03*s*sin(TAU*uP),.16+r*sin(a));}
vec3 tailSit(float s){float sw=.42*sin(TAU*uT-s*1.7),a=.55+sw*s,r=.56*sin(1.85*s);return vec3(-.08-r*cos(a),.065+.46*s*s*s+.03*s*sin(TAU*uT),.16+r*sin(a));}
vec3 seat(vec3 p){float b=.27;p-=vec3(.25,0.,0.);return vec3(dot(p.xz,vec2(cos(b),sin(b)))+.25,p.y,dot(p.xz,vec2(-sin(b),cos(b))));}
vec2 map(vec3 p){
 best=vec2(1e3,0.);
 if(on(0))put(p.y,1.);
 if(on(3)||on(6)){vec3 w=p;p=seat(p);
 if(on(3)){
 float bb=box(p-vec3(.25,.6,.05),vec3(1.8,.75,.65),0.);
 if(bb<.25){
  put(box(p-vec3(.25,.5,-.27),vec3(1.45,.032,.105),.02),2.);put(box(p-vec3(.25,.5,-.03),vec3(1.45,.032,.105),.02),2.);put(box(p-vec3(.25,.5,.21),vec3(1.45,.032,.1),.02),2.);
  put(box(p-vec3(.25,.80,.375),vec3(1.45,.085,.028),.02),2.);
  for(int i=0;i<2;i++){float x=i==0?-1.05:1.55;vec3 q=p-vec3(x,0.,0.);put(cap(q,vec3(0.,.0,.36),vec3(0.,.95,.335),.03,.026),3.);put(cap(q,vec3(0.,.0,-.31),vec3(0.,.46,-.3),.03,.026),3.);put(cap(q,vec3(0.,.44,-.3),vec3(0.,.44,.34),.024,.024),3.);}
 }else put(bb+slack,2.);
 float br=.012*sin(TAU*uP),br2=.012*sin(TAU*uP-.9);
 float bf=uE==1?90.:box(p-vec3(.2,1.1,-.2),vec3(1.05,1.2,.8),0.);
 if(bf<.25){
  // him
  vec3 q=(p-vec3(-.27,0.,0.))/1.14;
  float t=smin(ell(q-vec3(0.,.83,.03),vec3(.335,.44,.25+br)),ell(q-vec3(0.,1.08+br,.03),vec3(.31,.2,.205)),.14);
  t=smin(t,cap(q,vec3(-.29,1.1+br,.02),vec3(-.37,.74,-.08),.105,.085),.05);t=smin(t,cap(q,vec3(.29,1.1+br,.02),vec3(.34,.74,-.08),.105,.085),.05);put(t,4.);
  put(cap(q,vec3(0.,1.16+br,.02),vec3(0.,1.38+br,0.),.1,.095),8.);
  vec3 h=q-vec3(0.02,1.58+br*1.3,-.02);h.xy=rot(mix(.015,.12,uL)+.012*sin(TAU*uP-.5))*h.xy;
  put(ell(h-vec3(0.,-.01,-.05),vec3(.262,.285,.25)),8.);
  put(max(ell(h-vec3(0.,.035,.02),vec3(.30,.30,.285)),-(h.y+.175+h.z*.22-.012*sin(h.x*42.))),6.);
  put(ell(h-vec3(-.295,-.055,-.02),vec3(.05,.075,.05)),8.);put(ell(h-vec3(.295,-.055,-.02),vec3(.05,.075,.05)),8.);
  put(cap(h,vec3(.0,.31,.02),vec3(.03,.41,.03),.018,.014),6.);put(cap(h,vec3(.03,.41,.03),vec3(.10,.43,.04),.014,.009),6.);
  for(int i=0;i<2;i++){float x=i==0?-.15:.15;put(cap(q,vec3(x,.58,-.05),vec3(x,.56,-.5),.13,.11),19.);put(cap(q,vec3(x,.54,-.52),vec3(x,.1,-.54),.1,.08),19.);put(ell(q-vec3(x,.06,-.62),vec3(.09,.07,.16)),3.);}
  // her, with her head on his shoulder
  q=(p-vec3(.55,0.,0.))/1.12;
  float w=smin(ell(q-vec3(0.,.76,.03),vec3(.315,.40,.24+br2)),ell(q-vec3(mix(.0,-.03,uL),.99+br2,.03),vec3(.275,.19,.19)),.14);
  w=smin(w,cap(q,vec3(.2,.99+br2,.02),vec3(.325,.66,-.06),.09,.078),.12);w=smin(w,ell(q-vec3(0.,.6,-.2),vec3(.35,.17,.4)),.1);put(w,5.);
  for(int i=0;i<2;i++){float x=i==0?-.12:.12;put(cap(q,vec3(x,.48,-.54),vec3(x,.1,-.54),.07,.055),8.);put(ell(q-vec3(x,.06,-.6),vec3(.08,.06,.14)),9.);}
  float ha=-.50*uL-.014*sin(TAU*uP-.7);vec3 hc=vec3(mix(.01,-.195,uL),mix(1.462,1.385,uL)+br2*1.2,.0);float hx=mix(.01,-.15,uL*uL);h=q-hc;h.xy=rot(ha)*h.xy;
  put(ell(h-vec3(0.,.0,-.08),vec3(.245,.275,.22)),8.);
  float hair=ell(h-vec3(0.,.025,.01),vec3(.29,.30,.275));
  float sw=.010*sin(TAU*uP-1.3);
  for(int i=0;i<7;i++){float t=(float(i)-3.)/3.,a=t*1.75-.46,o=hash(float(i)+5.);vec3 st=vec3(sin(a)*.20,-.02,cos(a)*.18);st.xy=st.xy*rot(ha);st+=hc;
   vec3 md=vec3(mix(hc.x,hx,.5)+sin(a)*.232+sw*.4,1.16+br2,.02+cos(a)*.20),en=vec3(hx+sin(a)*.262+sw,.985+br2+.03*(o-.5)+.085*sin(a+.46)*sin(a+.46),.03+cos(a)*.245),tp=en+vec3(sin(a)*.03-.035*sign(t)*step(.1,abs(t))*cos(a)+sw*.5,-.055,cos(a)*.02);
   float lk=smin(cap(q,st,md,.105,.095),cap(q,md,en,.10,.085),.05);lk=smin(lk,cap(q,en,tp,.084,.034),.04);hair=smin(hair,lk,.085);}
  put(hair,7.);
  // a bow clip, on the side of her hair that we see
  {vec3 rt=vec3(.876,0.,.482),ou=normalize(vec3(-.482,0.,.876)*.74+rt*.40+vec3(0.,.50,0.));vec3 ax=normalize(rt-ou*dot(rt,ou)),ay=cross(ou,ax);
   vec3 b=h-vec3(0.,.025,.01)-ou*.300;b=vec3(dot(b,ax),dot(b,ay),dot(b,ou));b.xy=rot(.20)*b.xy;b/=.98;
   if(length(b)<.3){vec3 e=vec3(abs(b.x),b.y,b.z);float lp=cap(e,vec3(.022,0.,.012),vec3(.105,.022,.022),.022,.056);lp=max(lp,abs(b.z-.016)-.030);
    float tl=min(cap(b,vec3(-.008,-.01,.008),vec3(-.055,-.125,.012),.016,.026),cap(b,vec3(.008,-.01,.008),vec3(.050,-.13,.012),.016,.026));
    put(tl*.8,9.);put(lp*.8,9.);put(ell(b-vec3(0.,0.,.026),vec3(.030,.034,.026))*.8,9.5);}else put(length(b)*.98-.2,9.);}
 }else put(bf+slack,4.);}
 if(on(6)){vec3 q=p-vec3(1.36,.955,.375);float d=length(q)-.3;if(d<.1){float a=uP*1.1;put(ell(q-vec3(0.,.035,0.),vec3(.125,.09,.08)),17.);vec3 h=q-vec3(-.09,.115+.015*uP,0.);h.xz=rot(a)*h.xz;put(sphere(h,.066),17.);put(cap(h,vec3(-.055,-.005,0.),vec3(-.105,-.012,0.),.018,.004),15.);put(cap(q,vec3(.08,.045,0.),vec3(.26,.08,0.),.032,.018),17.);put(cap(q,vec3(-.02,0.,.02),vec3(-.02,-.06,.02),.008,.008),3.);}else put(d+slack,17.);}
 p=w;}
 if(on(8)){float b=.27;vec3 q=vec3(dot(p.xz,vec2(cos(b),sin(b))),p.y,dot(p.xz,vec2(-sin(b),cos(b))));float fl=sin(TAU*uP)*.95+.12;
  put(ell(q,vec3(.135,.08,.078)),17.);vec3 h=q-vec3(-.105,.055,0.);put(sphere(h,.065),17.);put(cap(h,vec3(-.055,-.005,0.),vec3(-.105,-.012,0.),.018,.004),15.);put(cap(q,vec3(.09,.01,0.),vec3(.27,.02,0.),.034,.03),17.);
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec3 w=q-vec3(-.01,.045,s*.04);w.z*=s;w.yz=rot(-fl)*w.yz;put(ell(w-vec3(.015+.12*max(w.z,0.),0.,.15),vec3(.078,.014,.165))*.7,17.);}}
 if(uN==0&&on(4)){vec3 w=p-vec3(1.86,0.,1.02);float d=length(w-vec3(0.,.55,0.))-1.15;if(d<.1){
  float S=uCat.x,M=uCat.y,J=uCat.z,ps=uCat.w,ph=TAU*uP;
  vec3 f=cos(ps)*vec3(-.70711,0.,.70711)+sin(ps)*vec3(.70711,0.,.70711);vec3 q=vec3(dot(w,vec3(-f.z,0.,f.x)),w.y,-dot(w,f));
  float u=clamp((J-.25)/.5,0.,1.),air=sin(u*3.14159),cr=(J<.25?sin(J*12.566):J>.75?sin((J-.75)*12.566):0.)*.09;
  q.y-=.40*air;vec3 pv=vec3(0.,.33,0.);q-=pv;q.yz=rot((J>.25&&J<.75)?-.48*cos(u*3.14159)*smoothstep(0.,.15,u)*smoothstep(1.,.85,u):0.)*q.yz;q+=pv;
  bool RL=uAct==5;float V=uAct==6?uA:0.,wr=RL?M:0.;if(RL)M=0.;vec3 q0=q;
  if(RL){float ro=3.14159*uA+wr*.26*sin(ph);q.x-=.06*sin(uA*3.14159);q.y-=.20;q.xy=rot(ro)*q.xy;q.y+=.20;q.x+=wr*.10*sin(ph)*q.z;}
  float bob=M*.02*cos(2.*ph)-cr;
  vec3 a=mix(vec3(0.,.33,.19),vec3(0.,.25,.06),S),b=mix(vec3(0.,.35,-.17),vec3(0.,.55,-.04),S);a.y+=bob;b.y+=bob;
  float c=cap(q,a,b,mix(.165,.25,S),mix(.158,.168,S));
  vec3 hd=mix(vec3(0.,.555,-.33),vec3(0.,.86,-.07),S);hd.y+=bob*1.2+.05*air;float pit=0.,G=uAct==1?uA:0.,Q=uAct==2?uA:0.,X=uAct==3?uA:0.,O=uAct==4?uA:0.;
  // stretching, and lying with the paws tucked in
  a.y+=.05*X-.13*O;b+=vec3(0.,-.15*X-.15*O,-.05*X);hd+=vec3(0.,-.15*X-.15*O+.02*G*sin(ph),-.07*X-.0*O);c=cap(q,a,b,mix(mix(.165,.185,O),.25,S),mix(mix(.158,.175,O),.168,S));
  pit=G*(.42+.13*sin(ph))-.30*Q-.22*X;float up5=smoothstep(.2,.6,uA);
  if(RL){a=vec3(0.,.20,.20);b=vec3(0.,.20,-.16);c=cap(q,a,b,.185,.172);hd=vec3(0.,.215,-.37);pit=-.18*up5;}
  vec3 h=q-hd;if(RL){h=q0-vec3(-.03*up5,.215,-.37);h.xz=rot(uYaw*up5)*h.xz;h.xy=rot(3.14159*uA*(1.-.17*up5)+wr*.24*sin(ph+.8))*h.xy;}if(uAct==6){h.xy=rot(.38*V)*h.xy;pit=.12*V;}h.y-=uHead.x;h.z+=uHead.z*.0;if(!RL)h.xz=rot(uYaw)*h.xz;h.xy=rot(uHead.z)*h.xy;h.yz=rot(pit+uHead.y)*h.yz;
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;
   c=smin(c,ell(q-vec3(s*mix(.085,.17,S),mix(.27-.10*O+.03*X,.14,S)+bob,mix(.21,.0,S)),mix(vec3(.09,.135,.125),vec3(.115,.135,.19),S))+(RL?.05:0.),.06);
   for(int k=0;k<2;k++){bool fr=k==0;float th=ph+((fr==(s>0.))?0.:3.14159),z0=fr?-.19:.22;
    vec3 tp=vec3(s*.088,.27+bob,z0),pw=vec3(s*.092,.047+M*.085*max(0.,sin(th))+(fr?.12:.03)*air,z0+M*.135*cos(th)+(fr?-.17:.17)*air);
    if(fr){tp=mix(tp,vec3(s*.075,.42,-.12),S);pw=mix(pw,vec3(s*.075,.045,-.21),S);}else{tp=mix(tp,vec3(s*.17,.12,-.04),S);pw=mix(pw,vec3(s*.175,.045,-.2),S);}
    if(fr){tp+=vec3(0.,-.13*X,-.05*X);pw.z-=.21*X;}
    tp=mix(tp,vec3(s*.10,.13,fr?-.18:.12),O);pw=mix(pw,vec3(s*.085,.065,fr?-.27:.16),O);
    if(RL){float w=ph+(fr?0.:1.9)+(s>0.?1.6:0.),st=1.-smoothstep(.55,.95,uA);
     tp=vec3(s*.085,.12,fr?-.17:.20);pw=mix(vec3(s*.085,.065,fr?-.27:.16),mix(vec3(s*(fr?.085:.12),fr?-.03:-.05,fr?-.235:.27),vec3(s*.05+.0,-.13,fr?-.30:.34),st),up5);
     pw+=wr*vec3(.02*cos(w),.045*sin(w),.04*cos(w+.7));}
    if(!fr&&s>0.&&V>0.){tp=mix(tp,vec3(.19,.20,-.05),V);pw=mix(pw,hd+vec3(.215+.012*sin(ph),-.055+.045*sin(ph),-.045+.03*cos(ph)),V);}
    if(fr&&s>0.){tp=mix(tp,vec3(.10,.47,-.16),max(G,Q));pw=mix(pw,hd+vec3(.035,-.075+.035*sin(ph),-.235),G);if(Q>0.)pw=vec3(.075,.045+.80*sin(Q*1.5708),-.21-.25*Q);}
    c=smin(c,cap(q,tp,pw,.066,.05),.05);}}
  c=smin(c,ell(h,vec3(.23,.195,.203)),mix(.09,.05,S));
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;c=smin(c,cap(h,vec3(s*.125,.09,.0),vec3(s*.175,.28,.01),.085,.012),.035);}
  float tl=1e3;vec3 o;int TN=uZ>1.5?30:11;for(int i=0;i<=TN;i++){float s=float(i)/float(TN);float w2=sin(TAU*uT-s*2.2);vec3 up=vec3(.10*s*w2,.40+.44*s+bob,.32+.13*sin(s*2.7)+.10*air*s);vec3 e=tailSit(s);vec3 n=mix(up,e,S);float th=2.5*s;n=mix(n,vec3(.31*sin(th),.065+.10*(1.-s)*(1.-s),.05+.35*cos(th)),O);if(RL){float a5=mix(2.5*s,-.5*s+.55*s*sin(TAU*uT-s*2.),smoothstep(0.,.45,uA));n=mix(vec3(.31*sin(a5),.065+.10*(1.-s)*(1.-s),.05+.35*cos(a5)),vec3(.38*s*sin(a5*1.6),.065+.10*(1.-s)*(1.-s),.33+.42*s),smoothstep(0.,.45,uA));}if(i>0)tl=smin(tl,cap(RL?q0:q,o,n,.057-.012*s,.056-.012*s),uZ>1.5?.0005:.02);o=n;}if(uW==0)c=smin(c,tl,.02);
  float hh=clamp(dot(q-a,b-a)/dot(b-a,b-a),0.,1.);vec3 ax=normalize(b-a);bool st=dot(q-a-hh*(b-a),vec3(0.,-ax.z,ax.y))>.07&&abs(q.x)<.115&&abs(fract(hh*3.6+.25)-.5)<.115&&length(h)>.24;
  bool hs=h.z>-.09&&h.y>.0&&length(h)<.25&&(abs(abs(h.x)-.07)<.0125||abs(h.x)<.0125)&&(h.z>.02?h.y<.15:h.y>.1);
  if(uW==2)put(tl,25.);bool cl=uBl>.5&&h.z<-.08&&abs(abs(h.x)-.088)<.042&&abs(h.y-.002-.02*(1.-pow(abs(abs(h.x)-.088)*23.7,2.)))<.0088;
  bool be=RL&&length(vec2(q.x*1.5,(q.z-.03)*.72))<.155&&q.y<.13&&q.y>-.03&&length(h)>.2;
  put(c,be?24.:cl?23.:(st||hs)?20.:(uZ>1.5&&h.z<-.1&&abs(length(vec2(abs(h.x)-.019,h.y+.054))-.019)<.0042&&h.y<-.054)?23.:(uZ>1.5&&h.z<-.05&&length(vec2((abs(h.x)-.138)*.8,h.y+.045))<.026)?8.5:(length((h-vec3(0.,-.085,-.165))*vec3(.92,1.12,1.))<.092)?24.:10.);
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;if(uBl<.5){float ey=1.-uBl*1.5;put(ell(h-vec3(s*.088,.012,-.178),vec3(.023,.032*ey,.016)),23.);if(uZ>1.5&&ey>.6)put(sphere(h-vec3(s*.088-.008,.024,-.1935),.0065),24.);}}put(ell(h-vec3(0.,-.034,-.2),vec3(.022,.015,.014)),9.);
 }else put(d+slack,10.);}
 if(uN==1&&on(4)){vec3 q=p-vec3(1.86,0.,1.02);float d=length(q-vec3(.12,.42,.12))-.9;if(d<.1){
  {
   float b=.014*sin(TAU*uP);q-=vec3(-.05,0.,.05);
   float c=smin(ell(q-vec3(.08,.17,0.),vec3(.40,.205+b,.30)),ell(q-vec3(.26,.17,.02),vec3(.24,.21+b,.26)),.12);
   vec3 h=q-vec3(-.3,.16,.17);h.xz=rot(.62)*h.xz;h.yz=rot(-.5)*h.yz;c=smin(c,ell(h,vec3(.2,.155,.185)),.04);
   for(int i=0;i<2;i++){float s=i==0?-1.:1.;float fk=(i==0&&uAct==7)?uA:0.;c=smin(c,cap(h,vec3(s*.1,.09,-.02),vec3(s*(.14+.085*fk),.235-.075*fk,-.03-.05*fk),.07,.012),.03);}
   int TM=uZ>1.5?30:10;for(int i=0;i<TM;i++){float s=float(i)/float(TM),s2=s+1./float(TM);vec3 a=vec3(.42*cos(-.3+s*2.3)+.05,.065,.37*sin(-.3+s*2.3)+.03),e=vec3(.42*cos(-.3+s2*2.3)+.05,.065,.37*sin(-.3+s2*2.3)+.03);c=min(c,cap(q,a,e,.062,uZ>1.5?.062:.058));}
   bool st=q.y>.2&&q.x>-.1&&abs(fract(q.x*6.5)-.5)<.11&&abs(q.z)<.17;vec2 e=vec2(abs(h.x)-.085,h.y);bool eye=h.z>.08&&abs(e.x)<.042&&abs(e.y-.012+.02*(1.-e.x*e.x*560.))<.0085;bool no=h.z>.08&&length(vec2(h.x,(h.y+.035)*1.4))<.019;bool mo=uZ>1.5&&h.z>.08&&abs(length(vec2(abs(h.x)-.017,h.y+.056))-.017)<.004&&h.y<-.056;bool ch=uZ>1.5&&h.z>.03&&length(vec2((abs(h.x)-.128)*.8,h.y+.04))<.024;put(c,eye||mo?23.:no?9.:ch?8.5:st?20.:10.);
  }}else put(d+slack,10.);}
 if(on(1)){vec3 q=(p-TREE)/SC;q.y-=UP*clamp((q.y-.25)/(.95+UP),0.,1.);float d=length(q.xz)-(uK==2?1.05:.85);if(d<.2&&q.y<3.6){
  float t=cap(q,vec3(.02,-.05,0.),vec3(-.03,1.3,0.),.215,.14);
  if(uK==2){t=smin(t,cap(q,vec3(-.03,1.2,0.),vec3(.10,2.2,.02),.14,.10),.1);t=smin(t,cap(q,vec3(.10,2.15,.02),vec3(.03,3.4,-.05),.10,.05),.1);t=smin(t,cap(q,vec3(-.01,1.55,0.),vec3(-.76,2.95,.1),.095,.05),.12);t=smin(t,cap(q,vec3(.08,1.95,0.),vec3(.82,2.82,.1),.085,.045),.12);t=smin(t,cap(q,vec3(.08,2.2,.02),vec3(.10,2.9,.55),.07,.045),.1);}
  else{t=smin(t,cap(q,vec3(-.03,1.2,0.),vec3(-.52,2.5,.1),.12,.07),.14);t=smin(t,cap(q,vec3(-.03,1.2,0.),vec3(.52,2.5,.15),.12,.07),.14);t=smin(t,cap(q,vec3(-.03,1.2,0.),vec3(.0,2.9,.2),.13,.08),.1);}
  for(int i=0;i<5;i++){float a=float(i)*1.257+.35;t=smin(t,cap(q,vec3(0.,.16,0.),vec3(cos(a)*.40,-.03,sin(a)*.40),.1,.03),.13);}put(max(t,-q.y)*SC,12.);}else put(max(d,q.y-3.4)*SC+slack,12.);}
 if(on(2)){vec3 q=(p-TREE)/SC;q.y-=UP;float d=length((q-vec3(0.,3.05,.05))*vec3(1.,1.05,1.))-1.6;if(d<.2){
  float l=1e3;for(int i=0;i<NP;i++){if(!all_&&uI>=0&&i!=uI)continue;l=min(l,leaf(q,i));}
  float k=0.;if(l<.14){vec2 v=bunch(q);k=(uK==2?.075:.10)*clamp(v.x,0.,1.);}put((l-k)*.62*SC,11.);
  int nb=uK==1?1:uK==2?5:7;if(!all_)for(int i=0;i<18;i++){int pi=i%nb;if(uI>=0&&pi!=uI)continue;float n=float(i);vec4 b=puff(pi);float fy=uK==0?.94:uK==1?1.28:.5;float a=.785+(hash(n+3.)-.5)*(uK==1?2.9:2.4),e=uK==1?hash(n+9.)*2.1-.95:hash(n+9.)*1.05;vec3 o=vec3(-sin(a)*cos(e),sin(e),cos(a)*cos(e));vec3 c=q-b.xyz-o*(b.w+.05)*vec3(1.,fy,1.);float f=length(c);if(f<.2){float an=atan(dot(c,vec3(.707,0.,.707)),dot(c,vec3(-.41,-.82,.41))*-1.);put(ell(c,vec3(.068+.0085*cos(an*5.)))*.8*SC,dot(c,o)>.052?15.:13.);}}
 }else put(d*SC+slack,11.);}
 if(on(5)){for(int i=0;i<22;i++){if(!all_&&uI>=0&&i!=uI)continue;float n=float(i);vec2 c=FL[i].xy;bool fl=FL[i].z>.5;
  vec3 q=p-vec3(c.x,0.,c.y);float d=length(q-vec3(0.,.15,0.))-.26;if(d<.05){float k=.15+.13*hash(n+5.);
   if(fl){vec3 top=vec3(.03*(hash(n)-.5)+.016*sin(TAU*uP+n*1.3),k+.04,0.);put(cap(q,vec3(0.),top,.011,.009),14.);vec3 e=q-top;float a=hash(n+1.),an=atan(e.x,e.z);put(ell(e,vec3(.064+.010*cos(an*5.),.036,.064+.010*cos(an*5.)))*.7,length(e.xz)<.027?(a>.68?13.:15.):a<.42?13.:a<.68?16.:15.);put(ell(q-vec3(.045,.06,0.),vec3(.05,.014,.022)),14.);}
   else{put(cap(q,vec3(0.),vec3(.01,.15,0.),.014,.003),14.);}
   put(cap(q,vec3(.03,0.,0.),vec3(.085,.115,.02),.013,.003),14.);put(cap(q,vec3(-.03,0.,.02),vec3(-.09,.105,.03),.013,.003),14.);}else put(d+slack,14.);}}
 if(on(7)){vec3 q=p-LAMP;float d=min(length(q.xz)-.35,length(q-vec3(.45,3.1,.2))-.85);if(d<.2){
  vec3 u=normalize(vec3(.9,0.,.4));float s=dot(q,u),o=length(q-u*s-vec3(0.,q.y,0.));
  put(cap(q,vec3(0.),vec3(0.,2.95,0.),.05,.04),21.);put(max(cap(q,vec3(0.),vec3(0.,.24,0.),.13,.055),-q.y),21.);put(cap(q,vec3(0.,1.05,0.),vec3(0.,1.09,0.),.068,.068),21.);put(cap(q,vec3(0.,2.1,0.),vec3(0.,2.14,0.),.064,.064),21.);
  if(q.y>2.9){vec2 c=vec2(s-.49,q.y-2.95);put(length(vec2(length(c)-.49,o))-.036,21.);}
  vec3 b=p-BULB;b.y-=.0;float hd=max(sphere(b-vec3(0.,-.04,0.),.235),-(b.y+.03));put(max(hd,-sphere(b-vec3(0.,-.06,0.),.2)),21.);put(sphere(b-vec3(0.,.0,0.),.115),22.);put(cap(b,vec3(0.,.15,0.),vec3(0.,.24,0.),.05,.035),21.);
 }else put(d+slack,21.);}
 return best;}
