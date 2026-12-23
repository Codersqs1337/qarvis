/** 3D title: stacked copies make the depth, the front copy is polished metal. */
export function buildTitle(): void {
const h=document.querySelector('h1')!,w=h.textContent??'';h.setAttribute('aria-label',w);h.textContent='';
for(let z=9;z>=0;z--){const l=document.createElement('span');l.setAttribute('aria-hidden','true');l.style.setProperty('--z',String(z));l.style.setProperty('--c',`hsl(205 6% ${z?z===1?40:27-z*1.6:100}%)`);if(!z)l.className='face';
  [...w].forEach((c,n)=>{const i=document.createElement('i');i.textContent=c;i.style.setProperty('--n',String(n));l.append(i)});h.append(l)}
}
