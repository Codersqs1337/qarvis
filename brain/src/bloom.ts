/** Soft glow: copies the finished frame, blurs its bright parts and adds them back. */
const full = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const bright = `uniform sampler2D map;uniform vec2 px;varying vec2 v;void main(){vec3 c=vec3(0.);
for(int x=0;x<2;x++)for(int y=0;y<2;y++)c+=texture2D(map,v+px*(vec2(float(x),float(y))*2.-1.)).rgb;c*=.25;gl_FragColor=vec4(c*smoothstep(.28,.95,max(c.r,max(c.g,c.b))),1.);}`;
const blur = `uniform sampler2D map;uniform vec2 px;varying vec2 v;void main(){vec3 c=texture2D(map,v).rgb*.2;
for(int i=1;i<6;i++){float f=float(i),w=.16*exp(-f*f*.09);c+=(texture2D(map,v+px*f).rgb+texture2D(map,v-px*f).rgb)*w*.78;}gl_FragColor=vec4(c,1.);}`;
const add = `uniform sampler2D map,wide;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(map,v).rgb*.34+texture2D(wide,v).rgb*.36,1.);}`;

export class Bloom {
  private scene = new THREE.Scene();
  private camera = new THREE.Camera();
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private frame = new THREE.DataTexture(new Uint8Array(3), 1, 1, THREE.RGBFormat);
  private targets: THREE.WebGLRenderTarget[] = [];
  private origin = new THREE.Vector2();
  private make = (fragmentShader: string, blending: THREE.Blending = THREE.NoBlending) => new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, wide: { value: null }, px: { value: new THREE.Vector2() } },
    vertexShader: full, fragmentShader, blending, transparent: blending !== THREE.NoBlending, depthTest: false, depthWrite: false });
  private bright = this.make(bright);
  private blur = this.make(blur);
  private add = this.make(add, THREE.AdditiveBlending);

  constructor(private gl: THREE.WebGLRenderer) { this.quad.frustumCulled = false; this.scene.add(this.quad); }

  resize(): void {
    const s = this.gl.getDrawingBufferSize(new THREE.Vector2());
    this.frame.dispose();
    this.frame = new THREE.DataTexture(null as unknown as Uint8Array<ArrayBuffer>, s.x, s.y, THREE.RGBFormat);
    this.frame.minFilter = this.frame.magFilter = THREE.LinearFilter; this.frame.generateMipmaps = false;
    this.targets.forEach(t => t.dispose());
    const h = Math.min(360, s.y / 3);                       // the glow never needs more than this
    this.targets = [1, 1, .4, .4].map(k => new THREE.WebGLRenderTarget(Math.max(2, h * k * s.x / s.y | 0), Math.max(2, h * k | 0), { depthBuffer: false }));
  }
  private pass(m: THREE.ShaderMaterial, map: THREE.Texture, to: THREE.WebGLRenderTarget | null, dx = 0, dy = 0): void {
    m.uniforms.map.value = map; m.uniforms.px.value.set(dx, dy); this.quad.material = m;
    this.gl.setRenderTarget(to); this.gl.render(this.scene, this.camera);
  }
  draw(): void {
    const [a, b, c, d] = this.targets, gl = this.gl;
    gl.copyFramebufferToTexture(this.origin, this.frame);
    this.pass(this.bright, this.frame, a, .25 / a.width, .25 / a.height);
    this.pass(this.blur, a.texture, b, 1 / a.width); this.pass(this.blur, b.texture, a, 0, 1 / a.height);
    this.pass(this.blur, a.texture, c, 1.5 / c.width); this.pass(this.blur, c.texture, d, 0, 1.5 / c.height);
    this.add.uniforms.wide.value = d.texture;
    gl.autoClear = false; this.pass(this.add, a.texture, null); gl.autoClear = true;
  }
}
