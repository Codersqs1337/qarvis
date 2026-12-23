/** All the GPU code: glass, nerve fibres, and the sparks where pulses land. */
/* ---------- clear glass: bright where it curves away, see-through where it faces you ---------- */
export const U={time:{value:0},dots:{value:900},beat:{value:0},fold:{value:1},open:{value:0},src:{value:[0,1,2,3,4].map(()=>new THREE.Vector4(0,0,0,-99))}};
export const vertex=`
attribute vec3 flat0,nflat;attribute float height,shade;uniform float fold,time,beat;uniform vec4 src[5];
varying vec3 vN,vP,vR;varying float vH,vS;
void main(){vec3 p=mix(flat0,position,fold);vR=p;
// living tissue: slow waves roll through it, each beat swells it, and signals lift the folds they pass
float live=sin(p.x*5.+time*1.5)*sin(p.y*4.6-time*1.2)*sin(p.z*4.2+time*1.7)*.026+beat*(.018+.014*height),lift=0.;
for(int i=0;i<5;i++){float t=time-src[i].w,q=t*.62-distance(p,src[i].xyz);lift+=step(0.,t)*exp(-q*q*90.)*smoothstep(3.,.8,t);}
p+=nflat*(live+lift*.05);vN=normalize(mat3(modelMatrix)*mix(nflat,normal,fold));
vH=mix(.93,height,fold);vS=shade;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const fragment=`
precision highp float;
uniform float time,fold,front;uniform vec4 src[5];varying vec3 vN,vP,vR;varying float vH,vS;
void main(){
  vec3 N=normalize(vN),V=normalize(cameraPosition-vP);if(dot(N,V)<0.)N=-N;
  float nv=max(dot(N,V),0.),rim=pow(1.-nv,2.6),groove=1.-vH;
  float a=time*.7,b=time*-.45+2.;
  vec3 L1=normalize(vec3(sin(a)*1.1,.75+.25*sin(time*.5),.75+.35*cos(a))),L2=normalize(vec3(cos(b)*1.2,.15+.5*sin(b*1.3),.55));
  float h1=max(dot(N,normalize(L1+V)),0.),h2=max(dot(N,normalize(L2+V)),0.);
  vec3 Q=reflect(-V,N);                                                    // reflections of two gliding strip lights
  float strip=smoothstep(.12,.0,abs(Q.x*.8+Q.y*.35-sin(time*.55)*.95))*smoothstep(-.1,.5,Q.y)
             +smoothstep(.07,.0,abs(Q.x-Q.y*.5+sin(time*.4+1.)*.9))*smoothstep(.2,.7,Q.z)*.6;
  float shine=pow(h1,140.)*.7+pow(h1,16.)*.09+pow(h2,80.)*.35+strip*.09*(.3+vH);
  float w=vP.x*.75+vP.y*.5-(fract(time*.17)*5.-2.5),sweep=exp(-w*w*60.);   // gleam that crosses the whole brain
  shine+=sweep*(.07+rim*.8);
  float far=mix(.45,1.25,smoothstep(-1.,1.,vP.z));                         // farther parts are dimmer
  float e=0.;
  for(int i=0;i<5;i++){float t=time-src[i].w,d=distance(vR,src[i].xyz),q=t*.62-d;
    e+=step(0.,t)*(exp(-q*q*170.)+.3*step(0.,q)*exp(-q*4.5))*exp(-d)*smoothstep(4.,1.5,t);}
  e*=smoothstep(.12,.8,groove)*.9+.08;
  vec3 c3=vR*7.+time*vec3(.5,-.35,.4);for(int i=0;i<3;i++)c3+=sin(c3.yzx*1.3+time*.35)*.7;
  float caustic=pow(1.-abs(sin(c3.x+c3.y*.7)),9.)*.05;
  float glass=(.02+rim*.7)*far+shine+caustic*far*(.4+.6*nv);                                        // nearest surface
  float inside=(.003+rim*.045+shine*.03)*far;                                            // everything seen through it
  float c=mix(inside,glass,front)*mix(.75,1.,vS)+e*mix(.15,.8,front);
  gl_FragColor=vec4(mix(vec3(.90,.95,1.),vec3(1.),min(1.,c))*c,1.);
}`;
/* ---------- nerve fibres: fan out from the core to the folds, carrying pulses ---------- */
const pulse=`float pulse(float along,float k){float q=fract(time*(.17+.05*k)+k)*1.9-along;return step(0.,q)*exp(-q*9.)+exp(-q*q*900.)*.6;}`;
const sway=`vec3 sway(vec3 p,float along,float k){float m=sin(along*3.1416);return p+m*.012*vec3(sin(time*1.1+k*6.+along*4.),cos(time*.9+k*5.+along*3.),sin(time*1.2+k*4.));}`;
export const fibreVertex=`attribute float along,seed;attribute vec4 tone;uniform float time;varying float vA,vK;varying vec3 vN,vP;varying vec4 vT;`+sway+`
void main(){vA=along;vK=seed;vT=tone;vec4 w=modelMatrix*vec4(sway(position,along,seed),1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const fibreFragment=`precision highp float;uniform float time,fold;varying float vA,vK;varying vec3 vN,vP;varying vec4 vT;`+pulse+`
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP),L=normalize(vec3(-.4,.9,.6)),L2=normalize(vec3(.8,.1,.7));
float shine=pow(max(dot(N,normalize(L+V)),0.),60.),soft=pow(max(dot(N,normalize(L2+V)),0.),18.),rim=pow(1.-max(dot(N,V),0.),2.5);
float p=pulse(vA,vK),gleam=pow(.5+.5*sin(vA*5.-time*1.6+vK*6.28),14.),far=mix(.4,1.1,smoothstep(-.9,.9,vP.z));
vec3 blue=vec3(.10,.42,1.);
vec3 c=vT.rgb*(.22+.5*max(dot(N,L),0.))+vec3(.9,.96,1.)*(shine*.9+soft*.12);     // polished surface
c+=vT.a>.5?blue*(rim*.45+gleam*.25+p*.5):vT.rgb*(rim*.6+gleam*.7+p*1.5)+vec3(1.)*p*p*.35;
gl_FragColor=vec4(c*far*smoothstep(.2,1.,fold),1.);}`;
export const sparkVertex=`attribute float along,seed;attribute vec4 tone;uniform float time,fold,dots;varying float vC;varying vec3 vT;`+pulse+`
void main(){vT=mix(tone.rgb,vec3(.10,.42,1.),tone.a);float c=pulse(1.,seed);vec4 w=modelMatrix*vec4(position,1.);vC=(c+.25)*smoothstep(.35,1.,fold)*mix(.35,1.1,smoothstep(-.9,.9,w.z));
gl_Position=projectionMatrix*viewMatrix*w;gl_PointSize=dots*(.03+.04*min(c,1.2))/gl_Position.w;}`;
export const sparkFragment=`precision highp float;varying float vC;varying vec3 vT;void main(){float d=length(gl_PointCoord-.5)*2.;
gl_FragColor=vec4(vC*(mix(vT,vec3(1.),.45)*exp(-d*d*22.)+vT*.9*max(0.,1.-d)*(1.-d)),1.);}`;

/* ---------- thoughts: motes that spiral in from the dark and are absorbed ---------- */
export const inflowVertex=`attribute vec4 path;uniform float time,dots;varying float vC;varying vec3 vT;
void main(){vT=vec3(.35,.62,1.);float t=fract(time*path.w+path.z),r=mix(3.1,.75,t*t*(3.-2.*t)),a=path.x+t*4.5+time*.05,h=path.y*mix(1.6,.45,t);
vec4 w=vec4(cos(a)*r,h-.15,sin(a)*r,1.);vC=smoothstep(0.,.25,t)*smoothstep(1.,.86,t)*mix(.25,1.,t);gl_Position=projectionMatrix*viewMatrix*w;gl_PointSize=dots*.022/gl_Position.w;}`;
