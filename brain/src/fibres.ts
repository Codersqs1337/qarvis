/** Nerve fibres: a fan from the core to every fold, and the bridge that joins the halves. */
import { mix, random, small, type Vec3 } from './util.js';
type Strand = [start: Vec3, bend: Vec3, end: Vec3, seed: number];

function strandsOf(list:Strand[],M=28):[THREE.BufferGeometry,THREE.BufferGeometry]{            // each item: start, bend, end, seed
  const P:number[]=[],A:number[]=[],K:number[]=[],E:number[]=[],EA:number[]=[],EK:number[]=[],make=(p:number[],a:number[],k:number[])=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('along',new THREE.Float32BufferAttribute(a,1));g.setAttribute('seed',new THREE.Float32BufferAttribute(k,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),2);return g};
  for(const[s,c,e,k]of list){
    const at=(t:number)=>[0,1,2].map(j=>(1-t)*(1-t)*s[j]+2*t*(1-t)*c[j]+t*t*e[j]);
    for(let m=0;m<M;m++)for(const t of[m/M,(m+1)/M]){P.push(...at(t));A.push(t);K.push(k)}
    E.push(...e);EA.push(1);EK.push(k);
  }
  return[make(P,A,K),make(E,EA,EK)];
}
export function fan(geo:THREE.BufferGeometry,sign:number,seed:number){              // from the core out to every fold
  const q=geo.attributes.position,rnd=random(seed),out:Strand[]=[],want=small?260:560;
  while(out.length<want){const v=rnd()*q.count|0,x=q.getX(v),y=q.getY(v),z=q.getZ(v);if(Math.abs(x)<.1)continue;
    out.push([[sign*(.03+.06*rnd()),-.12+.05*rnd(),-.06+.1*rnd()],[sign*(.12+.12*rnd()),.12+.2*rnd(),z*.35],[x*.96,y*.96,z*.96],rnd()])}
  return strandsOf(out);
}
export function bridge(seed:number){                    // corpus callosum: the arch that joins the two halves
  const rnd=random(seed),out:Strand[]=[];
  for(let i=0;i<(small?110:220);i++){const t=rnd(),z=mix(-.42,.42,t),y=.13+.13*Math.sin(t*Math.PI)+.02*rnd(),s=i%2?1:-1,w=.3+.14*rnd(),l=.14+.2*rnd();
    out.push([[-s*w,y+l,z*1.45],[0,y-l*.95,z],[s*w,y+l,z*1.45],rnd()])}
  return strandsOf(out,34);
}

