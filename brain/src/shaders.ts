/** Points of light on a faint shell of clear glass. The far wall is drawn first, so light can be bent on its way in and again on its way out. */
export const U = {
  time: { value: 0 }, gather: { value: 1 }, dots: { value: 900 }, shell: { value: .1 }, gain: { value: 1 },   // gain: phones have fewer points, so each is bigger and brighter
  beat: { value: 0 }, fold: { value: 1 }, open: { value: 0 },
  back: { value: null as THREE.Texture | null }, screen: { value: new THREE.Vector2(1, 1) },
  src: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, 0, 0, -99)) },
};

export const vertex = `
attribute vec3 flat0,nflat;attribute float height,shade;uniform float fold,time,beat;uniform vec4 src[5];
varying vec3 vN,vF,vP,vR;varying float vH;
void main(){vec3 p=mix(flat0,position,fold);vR=p;
  // a calm breath and beat; a tapped signal gently lifts the folds it passes
  float lift=0.;for(int i=0;i<5;i++){float t=time-src[i].w,q=t*.55-distance(p,src[i].xyz);lift+=step(0.,t)*exp(-q*q*40.)*smoothstep(3.2,.8,t);}
  p+=nflat*(beat*.012+lift*.03);
  mat3 m=mat3(modelMatrix);vN=m*mix(nflat,normal,fold);vF=m*nflat;
  vH=mix(1.,height,fold);vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

/** Far wall: stores which way it faces, and how far away it is. */
export const backFragment = `precision highp float;varying vec3 vN,vF,vP;
void main(){gl_FragColor=vec4(normalize(mix(vF,vN,.35))*.5+.5,clamp((vP.z+1.6)/3.2,0.,1.));}`;

export const fragment = `
precision highp float;
uniform float time,shell,gather;uniform vec4 src[5];uniform sampler2D back;uniform vec2 screen;varying vec3 vN,vF,vP,vR;varying float vH;
float box(vec2 p,vec2 s,float soft){vec2 d=abs(p)-s;return smoothstep(soft,-soft,max(d.x,d.y));}
// a dark photo studio: one big light overhead, a white panel on the left, a blue one on the right
vec3 studio(vec3 d){
  vec3 c=mix(vec3(.002,.003,.006),vec3(.03,.036,.045),smoothstep(-.6,1.,d.y));
  if(d.y>0.)c+=vec3(.95,.98,1.)*box(d.xz/(d.y+.25)-vec2(-.15,.25),vec2(.62,.42),.28)*1.25;
  if(d.x<0.)c+=vec3(.92,.96,1.)*box(d.yz/(-d.x+.2)-vec2(.1,.35),vec2(.75,.2),.16)*.9;
  if(d.x>0.)c+=vec3(.10,.36,1.)*box(d.yz/(d.x+.2)-vec2(0.,-.1),vec2(.9,.34),.25)*.75;
  return c;}
void main(){
  vec3 I=normalize(vP-cameraPosition),N=normalize(mix(normalize(vF),normalize(vN),.8));
  if(dot(N,I)>0.)N=normalize(N-I*dot(N,I)*1.02);
  float nv=clamp(-dot(N,I),0.,1.),fresnel=.04+.96*pow(1.-nv,4.);
  vec2 uv=gl_FragCoord.xy/screen;vec3 r=refract(I,N,1./1.18);
  vec4 b=texture2D(back,uv+r.xy*.05);vec3 nb=normalize(b.xyz*2.-1.);
  float thick=clamp(vP.z-(b.w*3.2-1.6),0.,2.);
  vec3 o=refract(r,-nb,1.18);if(dot(o,o)<.01)o=reflect(r,-nb);            // out the far side, or bounced back in
  vec3 through=studio(normalize(o))*mix(vec3(1.),vec3(.66,.82,1.),min(1.,thick*.65));   // thick glass turns blue
  float edge=pow(1.-nv,2.1),farEdge=pow(1.-abs(dot(nb,r)),2.4);           // glass is brightest where it curves away
  vec3 c=through*.42*(1.-fresnel)+studio(reflect(I,N))*(fresnel+.16);
  c+=vec3(.90,.95,1.)*edge*.72;                                             // near wall
  c+=vec3(.50,.68,1.)*farEdge*.20*(1.-edge);                                // far wall, seen through the glass
  float key=pow(max(dot(N,normalize(normalize(vec3(-.45,.8,.6))-I)),0.),110.),fill=pow(max(dot(N,normalize(normalize(vec3(.75,.35,.5))-I)),0.),50.);
  c+=vec3(1.)*key*.85+vec3(.45,.66,1.)*fill*.28;                            // two small, crisp highlights
  c*=1.75*mix(.62,1.,smoothstep(.05,.75,vH));                                    // depth in the grooves
  float e=0.;for(int i=0;i<5;i++){float t=time-src[i].w,q=t*.55-distance(vR,src[i].xyz);e+=step(0.,t)*exp(-q*q*40.)*smoothstep(3.2,.8,t);}
  c+=vec3(.08,.36,1.)*e*.55;
  c=c/(1.+max(vec3(0.),c-.75)*.8);
  gl_FragColor=vec4(pow(c,vec3(1./1.5))*shell*smoothstep(.55,1.,gather),1.);
}`;

/** The brain itself: fine white points sitting on the folds. They fly in, breathe, and light up as waves pass. */
export const pointVertex = `
attribute vec3 flat0,nflat;attribute float height,seed;uniform float fold,time,beat,gather,dots,open,gain;uniform vec4 src[5];varying float vC;varying float vB;
void main(){vec3 p=mix(flat0,position,fold),n=normalize(mix(nflat,normal,fold));
  float s1=fract(seed*13.7),s2=fract(seed*57.3),e=0.,h=mix(1.,height,fold);
  for(int i=0;i<5;i++){float t=time-src[i].w,q=t*.55-distance(p,src[i].xyz);e+=step(0.,t)*exp(-q*q*60.)*smoothstep(3.2,.6,t);}
  float w=p.z*.8+p.y*.35-(fract(time*.14)*4.4-2.2),wave=exp(-w*w*22.);      // one slow wave from back to front
  vec3 at=p+nflat*(.004+beat*.014+wave*.022*s1+e*.05*(.4+s2)+.006*sin(time*1.1+seed*40.));
  // opening: each point spirals in from its own place in the dark
  float g=clamp(gather*1.35-s1*.35,0.,1.);g=1.-pow(1.-g,3.);
  float a=(1.-g)*(2.6+s2*2.),ca=cos(a),sa=sin(a);vec3 off=at*(1.+(1.-g)*(1.6+2.4*s2));off.xz=mat2(ca,-sa,sa,ca)*off.xz;
  vec4 m=modelMatrix*vec4(off,1.);vec3 N=normalize(mat3(modelMatrix)*n),V=normalize(cameraPosition-m.xyz);
  float face=dot(N,V),front=smoothstep(-.25,.35,face),rim=pow(1.-abs(face),2.);
  float ridge=smoothstep(.62,.97,h),inner=mix(smoothstep(.07,.24,abs(flat0.x)),1.,open);     // the walls between the halves show only when opened
  vC=(mix(.035,.60,front)*mix(.03,1.,ridge)+rim*.42*front*mix(.15,1.,ridge)+wave*.35*front*ridge+e*.9*mix(.25,1.,ridge))*inner*mix(.5,1.1,smoothstep(-.9,.9,m.z))*(.75+.35*s2);
  vC*=gain*mix(.5,1.,g);vB=clamp(e*1.2,0.,1.);
  gl_Position=projectionMatrix*viewMatrix*m;gl_PointSize=max(1.,dots*mix(1.,gain,.6)*(.0060+.0022*s2+.004*e)/gl_Position.w);}`;
export const pointFragment = `precision highp float;varying float vC,vB;
void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.35,d);gl_FragColor=vec4(mix(vec3(.93,.96,1.),vec3(.22,.52,1.),vB)*vC*a,1.);}`;
