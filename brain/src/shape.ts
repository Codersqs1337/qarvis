/** Grows the brain's shape: a sphere mesh, simulated cortical folds, and the lobes. */
import { gauss, mix, random, rest, step, type Vec3 } from './util.js';
export interface Level { f: number[]; n: number }
export interface Sphere { p: Float32Array; levels: Level[]; parents: number[] }
export const SIM = 6;                 // the fold simulation runs at this level

/* ---------- sphere mesh: old points keep their index at each level ---------- */
export function sphere(level:number):Sphere{
  const g=(1+Math.sqrt(5))/2;
  let p:number[]=[-1,g,0,1,g,0,-1,-g,0,1,-g,0,0,-1,g,0,1,g,0,-1,-g,0,1,-g,g,0,-1,g,0,1,-g,0,-1,-g,0,1];
  for(let i=0;i<p.length;i++)p[i]/=Math.hypot(1,g);
  let f:number[]=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];
  const levels=[{f,n:12}], parents:number[]=[];
  for(let l=0;l<level;l++){
    const seen=new Map<number,number>(), out:number[]=[], n0=p.length/3;
    const mid=(a:number,b:number):number=>{const k=a<b?a*n0+b:b*n0+a;let m=seen.get(k);if(m!==undefined)return m;
      const x=p[a*3]+p[b*3],y=p[a*3+1]+p[b*3+1],z=p[a*3+2]+p[b*3+2],r=Math.hypot(x,y,z);
      m=p.length/3;p.push(x/r,y/r,z/r);parents.push(a,b);seen.set(k,m);return m};
    for(let i=0;i<f.length;i+=3){const a=f[i],b=f[i+1],c=f[i+2],d=mid(a,b),e=mid(b,c),h=mid(c,a);out.push(a,d,h,b,e,d,c,h,e,d,e,h)}
    f=out;levels.push({f,n:p.length/3});
  }
  return{p:Float32Array.from(p),levels,parents};
}
export function neighbours({f,n}:Level):Int32Array{
  const N=new Int32Array(n*6).fill(-1),c=new Uint8Array(n);
  for(let i=0;i<f.length;i+=3)for(let k=0;k<3;k++){const a=f[i+k];N[a*6+c[a]++]=f[i+(k+1)%3]}
  for(let v=0;v<n;v++)for(let k=c[v];k<6;k++)N[v*6+k]=v;
  return N;
}
function smooth(u:Float32Array,N:Int32Array,times:number):Float32Array{
  let a:Float32Array=u,b:Float32Array=new Float32Array(u.length);
  for(let t=0;t<times;t++){for(let v=0,j=0;v<a.length;v++,j+=6)b[v]=(a[v]+a[N[j]]+a[N[j+1]]+a[N[j+2]]+a[N[j+3]]+a[N[j+4]]+a[N[j+5]])/7;[a,b]=[b,a]}
  return a;
}

/* ---------- cortex: near points excite, far points inhibit, so folds grow ---------- */
const segment=(z:number,y:number,z0:number,y0:number,z1:number,y1:number):number=>{const a=z1-z0,b=y1-y0,t=Math.max(0,Math.min(1,((z-z0)*a+(y-y0)*b)/(a*a+b*b)));return Math.hypot(z-z0-a*t,y-y0-b*t)};
function fissures(x:number,y:number,z:number):[number,number]{              // the two big landmark grooves on the outer side
  if(x<.1)return[0,0];const side=step(.1,.35,x);
  return[side*gauss(segment(z,y,.72,-.36,-.3,.12),.045),side*gauss(segment(z,y,.24,.02,-.08,.93)+.02*Math.sin(y*14),.03)];
}
export async function cortex(S:Sphere,N:Int32Array,NL:Int32Array,seed:number,say:(done:number)=>Promise<void>):Promise<Float32Array>{
  const n=S.levels[SIM].n,rnd=random(seed),P=S.p;
  let u:Float32Array=new Float32Array(n);const cut=new Float32Array(n);
  for(let v=0;v<n;v++){u[v]=rnd()*2-1;const c=fissures(P[v*3],P[v*3+1],P[v*3+2]);cut[v]=Math.max(c[0],c[1])}
  for(let i=0;i<30;i++){
    const a=smooth(u.slice(),N,3).slice(),b=smooth(a.slice(),N,8),o=new Float32Array(n);
    for(let v=0;v<n;v++)o[v]=Math.tanh(7*(a[v]-b[v])+.03-2.2*cut[v]);
    u=o;if(i%6===5)await say(i/30);
  }
  u=smooth(u,N,2);
  const total=P.length/3,U=new Float32Array(total);U.set(u);
  for(let v=n;v<total;v++){const k=(v-12)*2;U[v]=(U[S.parents[k]]+U[S.parents[k+1]])/2}
  return total>n?smooth(U,NL,3).slice():U;
}
function lobe(x:number,y:number,z:number,o:Vec3):void{                // unit sphere -> right half of the cerebrum
  const temporal=step(-.05,.55,x)*step(-1.05,-.25,z)*step(.8,.36,z);
  const f=mix(.76,.44+.24*temporal,step(.25,-.4,y));
  let X=.41*x+.30*Math.sqrt(x*x+.02);
  X*=1-.2*step(.1,1,z)-.12*step(-.45,-1,z);
  X+=.05*temporal*step(.1,-.45,y);
  o[0]=X+.108;o[1]=y*f+.07-.05*z*z;o[2]=z*.98+.07*temporal*step(-.05,-.6,y);
}
function normals(p:Float32Array,f:Uint32Array):Float32Array{
  const n=new Float32Array(p.length);
  for(let i=0;i<f.length;i+=3){
    const a=f[i]*3,b=f[i+1]*3,c=f[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    for(const k of[a,b,c]){n[k]+=x;n[k+1]+=y;n[k+2]+=z}
  }
  for(let i=0;i<n.length;i+=3){const r=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=r;n[i+1]/=r;n[i+2]/=r}
  return n;
}
function geometry(base:Float32Array,index:Uint32Array,depth:Float32Array,height:Float32Array,shade:Float32Array):THREE.BufferGeometry{
  const n0=normals(base,index),p=new Float32Array(base.length);
  for(let v=0,i=0;v<height.length;v++,i+=3)for(let k=0;k<3;k++)p[i+k]=base[i+k]-n0[i+k]*depth[v];
  const g=new THREE.BufferGeometry(),set=(k:string,a:Float32Array,s:number)=>g.setAttribute(k,new THREE.BufferAttribute(a,s));
  set('position',p,3);set('normal',normals(p,index),3);set('flat0',base,3);set('nflat',n0,3);set('height',height,1);set('shade',shade,1);
  g.setIndex(new THREE.BufferAttribute(index,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),2);
  return g;
}
export function half(S:Sphere,index:Uint32Array,U:Float32Array,sign:number):THREE.BufferGeometry{
  const P=S.p,n=U.length,b=new Float32Array(n*3),d=new Float32Array(n),h=new Float32Array(n),s=new Float32Array(n),o:Vec3=[0,0,0];
  for(let v=0,i=0;v<n;v++,i+=3){
    const x=P[i],y=P[i+1],z=P[i+2];lobe(x,y,z,o);
    b[i]=o[0]*sign;b[i+1]=o[1];b[i+2]=o[2];
    const c=fissures(x,y,z);
    h[v]=Math.pow(step(-1.04,.25,U[v]),.6);
    d[v]=(1-h[v])*.085+c[0]*.07+c[1]*.02;h[v]*=1-.45*c[0];
    s[v]=mix(1,.55,step(-.35,-.95,y)*step(.1,-.4,z));
  }
  return geometry(b,index,d,h,s);
}


/** Picks evenly scattered spots on a surface for the points of light. */
export function scatter(surface:THREE.BufferGeometry,count:number,seed:number):THREE.BufferGeometry{
  const rnd=random(seed),total=surface.attributes.position.count,g=new THREE.BufferGeometry(),order=new Uint32Array(total).map((_,i)=>i);
  count=Math.min(count,total);
  for(let i=0;i<count;i++){const j=i+(rnd()*(total-i)|0),t=order[i];order[i]=order[j];order[j]=t}   // no spot is used twice
  for(const name of['position','normal','flat0','nflat','height']){
    const from=surface.attributes[name] as THREE.BufferAttribute,k=from.itemSize,data=new Float32Array(count*k);
    for(let i=0;i<count;i++)for(let c=0;c<k;c++)data[i*k+c]=from.array[order[i]*k+c];
    g.setAttribute(name,new THREE.BufferAttribute(data,k));
  }
  g.setAttribute('seed',new THREE.BufferAttribute(new Float32Array(count).map(()=>rnd()),1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),9);
  return g;
}
