/** Core brain: builds the scene, plays the opening, and handles touch. */
import { Bloom } from './bloom.js';
import { bridge, fan } from './fibres.js';
import { U, vertex, fragment, fibreVertex, fibreFragment, sparkVertex, sparkFragment, inflowVertex } from './shaders.js';
import { SIM, cortex, half, neighbours, sphere } from './shape.js';
import { buildTitle } from './title.js';
import { byId, calm, gauss, mix, random, rest, small } from './util.js';

const canvas = byId<HTMLCanvasElement>('view');
const LEVEL = small ? 6 : 7;          // 7 = 163,842 points in each half
const say = async (text: string, done: number): Promise<void> => { byId('say').textContent = text; byId<HTMLProgressElement>('bar').value = done; await rest(); };
buildTitle();

async function start(){
  await say('Shaping the brain',.05);
  const S=sphere(LEVEL);await say('Growing the folds',.2);
  const N=neighbours(S.levels[SIM]),NL=LEVEL>SIM?neighbours(S.levels[LEVEL]):N,index=Uint32Array.from(S.levels[LEVEL].f);
  const right=await cortex(S,N,NL,11,d=>say('Growing the folds',.25+d*.25)),left=await cortex(S,N,NL,29,d=>say('Growing the folds',.5+d*.25));
  await say('Polishing',.8);
  const flipped=index.slice();for(let i=0;i<flipped.length;i+=3){const t=flipped[i];flipped[i]=flipped[i+1];flipped[i+1]=t}

  const gl=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.1,50),brain=new THREE.Group();scene.add(brain);
  scene.background=new THREE.Color(0x000000);
  // three passes: faint inner layers, then find the nearest surface, then draw it as bright glass
  const pass=(front:number,o:THREE.ShaderMaterialParameters)=>new THREE.ShaderMaterial({uniforms:{...U,front:{value:front}},vertexShader:vertex,fragmentShader:fragment,side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,...o});
  const inner=pass(0,{}),depth=pass(0,{blending:THREE.NoBlending,colorWrite:false,depthWrite:true}),outer=pass(1,{});
  const strands=new THREE.ShaderMaterial({uniforms:U,vertexShader:fibreVertex,fragmentShader:fibreFragment,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
  const add=(g:THREE.BufferGeometry)=>{const m=new THREE.Mesh(g,inner);brain.add(m);[depth,outer].forEach((k,i)=>{const l=new THREE.Mesh(g,k);l.renderOrder=2+i;m.add(l)});return m};
  const glow=new THREE.ShaderMaterial({uniforms:{...U,dots:U.dots},vertexShader:sparkVertex,fragmentShader:sparkFragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  const nerves=(m:THREE.Object3D,[a,b]:[THREE.BufferGeometry,THREE.BufferGeometry])=>{const l=new THREE.LineSegments(a,strands),k=new THREE.Points(b,glow);l.renderOrder=k.renderOrder=1;m.add(l,k);return l};
  const A=add(half(S,index,right,1));await rest();
  const B=add(half(S,flipped,left,-1));await rest();
  nerves(A,fan(A.geometry,1,3));nerves(B,fan(B.geometry,-1,8));const link=nerves(brain,bridge(17));

  // drifting dust gives the space depth
  const r=random(5),dust=new Float32Array(240*3).map(()=>(r()-.5)*7),dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dust,3));
  const motes=new THREE.Points(dg,new THREE.PointsMaterial({color:0xffffff,size:.012,transparent:true,opacity:.35,depthWrite:false}));scene.add(motes);

  // thoughts drifting in from the dark
  const count=small?260:620,way=new Float32Array(count*4);for(let i=0;i<count;i++)way.set([r()*6.283,(r()-.5)*2,r(),.05+.06*r()],i*4);
  const flow=new THREE.BufferGeometry();flow.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3));flow.setAttribute('path',new THREE.BufferAttribute(way,4));
  const inflow=new THREE.Points(flow,new THREE.ShaderMaterial({uniforms:U,vertexShader:inflowVertex,fragmentShader:sparkFragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));inflow.frustumCulled=false;scene.add(inflow);

  let ratio=1,W=0,Hh=0,fit=5;
  const bloom=new Bloom(gl);const size=()=>{W=innerWidth;Hh=innerHeight;gl.setPixelRatio(ratio);gl.setSize(W,Hh,false);camera.aspect=W/Hh;
    fit=Math.max(5.5,4.7/Math.min(1.25,camera.aspect));camera.updateProjectionMatrix();U.dots.value=Hh*ratio*1.87;bloom.resize()};
  const best=()=>Math.min(3840/Math.max(innerWidth,innerHeight),Math.max(devicePixelRatio||1,small?1:2),3);   // up to 4K
  ratio=best();size();addEventListener('resize',size);

  let lookX=0,lookY=0,aimX=0,aimY=0;if(!calm)addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){aimX=e.clientX/W*2-1;aimY=e.clientY/Hh*2-1}});
  let yaw=.95,pitch=.2,vy=0,vp=0,zoom=1,spin=!calm,open=0,fold=1,shown=1;
  // opening: two fast turns, then the line rises from the core, then the name appears
  const SPIN=1.7,RISE=1.1,line=byId('line'),spark=line.firstElementChild as HTMLElement,head=document.querySelector('header')!,core=new THREE.Vector3();let launched=false,startAt=calm?-99:0;
  const settle=(x:number)=>x<0?0:x>1?1:x<.35?x*x/(.35):1-Math.pow(1-x,2)/.65;
  const fingers=new Map<number,[number,number]>();let moved=0,gap=0;
  const turn=(dx:number,dy:number)=>{yaw+=dx;pitch=Math.max(-1.3,Math.min(1.4,pitch+dy))};
  const near=(z:number)=>zoom=Math.max(.5,Math.min(1.7,z));
  let slot=0;const fire=(p:{x:number,y:number,z:number},t:number)=>{U.src.value[slot++%5].set(p.x,p.y,p.z,t)};
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);if(fingers.size===1)moved=0;gap=0;vy=vp=0});
  canvas.addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f)return;
    const dx=e.clientX-f[0],dy=e.clientY-f[1];f[0]=e.clientX;f[1]=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
    if(fingers.size===1){vy=dx*.006;vp=dy*.006;turn(vy,vp)}
    else{const[a,b]=[...fingers.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)near(zoom*gap/g);gap=g}});
  const up=(e:PointerEvent)=>{if(!fingers.delete(e.pointerId))return;gap=0;
    if(e.type==='pointerup'&&moved<6&&!fingers.size){
      const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(e.clientX/W*2-1,1-e.clientY/Hh*2),camera);
      const hit=ray.intersectObjects([A,B])[0];if(hit)fire(hit.object.worldToLocal(hit.point),U.time.value)}};
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('wheel',e=>{e.preventDefault();near(zoom*Math.exp(e.deltaY*.001))},{passive:false});
  canvas.addEventListener('keydown',e=>{const k=({ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]} as Record<string,[number,number]>)[e.key];if(k){e.preventDefault();turn(k[0],k[1])}
    if(e.key==='+'||e.key==='=')near(zoom*.9);if(e.key==='-')near(zoom*1.1)});
  const toggle=(b:HTMLElement,v:boolean)=>b.setAttribute('aria-pressed',String(v));
  byId('open').onclick=()=>{open=1-open;toggle(byId('open'),!!open)};
  toggle(byId('spin'),spin);byId('spin').onclick=()=>{spin=!spin;toggle(byId('spin'),spin)};
  byId<HTMLInputElement>('fold').oninput=e=>{fold=+(e.target as HTMLInputElement).value};

  let last=performance.now(),next=calm?1e9:SPIN+RISE+1.2,frames=0,slow=0;
  function draw(now:number){
    const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;const t=U.time.value+=dt;
    if(++frames>20&&!document.hidden){slow=mix(slow,raw,.06);if(slow>.034&&ratio>1){ratio=Math.max(1,ratio*.8);slow=0;frames=0;size()}}   // keep it smooth on slower machines
    shown+=(fold-shown)*Math.min(1,dt*6);
    const it=t-startAt,turned=settle(it/SPIN),rise=1-Math.pow(1-Math.min(1,Math.max(0,(it-SPIN+.1)/RISE)),3);
    U.fold.value=shown;
    const bt=(t*.95)%1;U.beat.value=calm?0:gauss(bt-.12,.07)+.6*gauss(bt-.34,.09);   // a double beat, like a heartU.open.value+=(open-U.open.value)*Math.min(1,dt*(calm?60:3.5));
    const o=U.open.value,b=calm?0:Math.sin(t*1.3)*.012;
    A.position.x=o*.42;B.position.x=-o*.42;A.rotation.y=o*.3;B.rotation.y=-o*.3;link.scale.x=1+o*.95;
    if(!fingers.size){turn(vy,vp);vy*=.94;vp*=.94;if(spin&&turned===1)yaw+=dt*.22}
    lookX+=(aimX-lookX)*Math.min(1,dt*4);lookY+=(aimY-lookY)*Math.min(1,dt*4);brain.rotation.set(pitch+lookY*.16+(calm?0:Math.sin(t*.6)*.05),yaw+lookX*.22-(1-turned)*Math.PI*4,calm?0:Math.sin(t*.45)*.035,'XYZ');brain.scale.setScalar(1+b);brain.position.y=-.2+(calm?0:Math.sin(t*.8)*.02);
    motes.rotation.y=t*.02;
    if(t>next){next=t+1.3;const p=(Math.random()>.5?A:B).geometry.attributes.position,i=Math.random()*p.count|0;fire({x:p.getX(i),y:p.getY(i),z:p.getZ(i)},t)}
    camera.position.set(0,0,fit*zoom*(1+o*.16));gl.setRenderTarget(null);gl.render(scene,camera);bloom.draw();
    if(rise>0){
      if(!launched){launched=true;if(!calm)for(const k of[-.12,.12])fire({x:k,y:.1,z:0},t)}
      core.set(0,.02,0).applyMatrix4(brain.matrixWorld).project(camera);
      const y=(1-core.y)/2*Hh,top=head.offsetTop+head.offsetHeight+16,full=Math.max(0,y-top);
      line.style.visibility='visible';line.style.left=(core.x+1)/2*W+'px';line.style.top=y-full*rise+'px';line.style.height=full*rise+'px';
      if(rise>.93)document.body.classList.add('named');
      if(rise===1&&!calm){const q=(t*.55)%1;spark.style.opacity=String(Math.sin(q*Math.PI));spark.style.transform=`translateY(${-q*Math.max(0,full-34)}px)`}   // signals keep climbing
    }requestAnimationFrame(draw);
  }
  byId('wait').style.opacity='0';requestAnimationFrame(t=>{last=t;draw(t)});
}
const fail=(m:string)=>{byId('say').textContent=m;byId('bar').hidden=true};
if(!('THREE' in window))fail('The 3D library did not load. Reload to try again.');
else start().catch(e=>{console.error(e);fail('This browser could not draw the 3D brain. Try one with WebGL turned on.')});
