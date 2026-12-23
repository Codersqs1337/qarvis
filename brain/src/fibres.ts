/** Nerve strands: a few smooth, evenly spaced tubes from the core to the folds, and the bridge that joins the halves. */
import { mix, random, small, type Vec3 } from './util.js';
type Colour = [r: number, g: number, b: number, black: number];
interface Strand { start: Vec3; bend: Vec3; end: Vec3; seed: number; colour: Colour }

const BLACK: Colour = [.012, .016, .03, 1];
/** Colour follows position, front to back, so neighbours always match: violet-blue, electric blue, ice blue. */
function shade(z: number): Colour {
  const stops: Vec3[] = [[.05, .62, 1], [.02, .24, 1], [.27, .12, 1]], t = Math.min(1.999, Math.max(0, z + 1)), i = t | 0, f = t - i;
  return [0, 1, 2].map(k => mix(stops[i][k], stops[i + 1][k], f)).concat(0) as Colour;
}

/** Tubes for the strands, plus one bead at the tip of each. */
function build(list: Strand[], rings = 44, sides = small ? 6 : 9): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const P: number[] = [], N: number[] = [], A: number[] = [], K: number[] = [], C: number[] = [], index: number[] = [];
  const E: number[] = [], EA: number[] = [], EK: number[] = [], EC: number[] = [];
  const v = (a: Vec3) => new THREE.Vector3(...a);
  for (const s of list) {
    const curve = new THREE.QuadraticBezierCurve3(v(s.start), v(s.bend), v(s.end)), frames = curve.computeFrenetFrames(rings, false), base = P.length / 3;
    for (let r = 0; r <= rings; r++) {
      const t = r / rings, p = curve.getPoint(t), width = mix(.0085, .0048, t);
      for (let k = 0; k < sides; k++) {
        const a = k / sides * Math.PI * 2, n = frames.normals[r].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[r], Math.sin(a));
        P.push(p.x + n.x * width, p.y + n.y * width, p.z + n.z * width); N.push(n.x, n.y, n.z); A.push(t); K.push(s.seed); C.push(...s.colour);
        if (r < rings) { const b = base + r * sides, q = (k + 1) % sides; index.push(b + k, b + q, b + k + sides, b + q, b + q + sides, b + k + sides); }
      }
    }
    E.push(...s.end); EA.push(1); EK.push(s.seed); EC.push(...s.colour);
  }
  const make = (p: number[], a: number[], k: number[], c: number[]) => {
    const g = new THREE.BufferGeometry(), set = (name: string, d: number[], n: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(d, n));
    set('position', p, 3); set('along', a, 1); set('seed', k, 1); set('tone', c, 4); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
    return g;
  };
  const tubes = make(P, A, K, C); tubes.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); tubes.setIndex(index);
  return [tubes, make(E, EA, EK, EC)];
}

/** Strands from the core out to one half. Each new tip is the point farthest from all earlier ones, so spacing stays even. */
export function fan(geo: THREE.BufferGeometry, sign: number, seed: number) {
  const q = geo.attributes.position, rnd = random(seed), spots: Vec3[] = [], out: Strand[] = [];
  while (spots.length < 1600) { const v = rnd() * q.count | 0, x = q.getX(v); if (Math.abs(x) > .2) spots.push([x, q.getY(v), q.getZ(v)]); }
  const gap = spots.map(() => 9);
  for (let i = 0, pick = 0; i < 44; i++) {
    const [x, y, z] = spots[pick], r = Math.hypot(x, y, z);
    out.push({ start: [sign * .05 + x / r * .05, .04 + y / r * .05, z / r * .09], bend: [x * .38, y * .3 + .16 * (1 - Math.abs(z)), z * .55], end: [x * .93, y * .93, z * .93], seed: rnd(), colour: i % 4 === 1 ? BLACK : shade(z) });
    let far = 0;
    spots.forEach((p, k) => { gap[k] = Math.min(gap[k], Math.hypot(p[0] - x, p[1] - y, p[2] - z)); if (gap[k] > far) { far = gap[k]; pick = k; } });
  }
  return build(out);
}

/** Corpus callosum: a tidy row of arches between the halves. */
export function bridge(seed: number) {
  const rnd = random(seed), out: Strand[] = [], n = 18;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), z = mix(-.4, .4, t), y = .1 + .12 * Math.sin(t * Math.PI), s = i % 2 ? 1 : -1;
    out.push({ start: [-s * .36, y + .24, z * 1.4], bend: [0, y - .2, z], end: [s * .36, y + .24, z * 1.4], seed: rnd(), colour: i % 4 === 1 ? BLACK : shade(z * 2) });
  }
  return build(out);
}
