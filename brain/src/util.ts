/** Small helpers shared by every part of the brain. */
export type Vec3 = [number, number, number];
export const small = Math.min(screen.width, screen.height) < 600;   // phones get a lighter mesh
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const byId = <E extends HTMLElement>(id: string): E => document.getElementById(id) as E;
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const gauss = (d: number, w: number): number => Math.exp(-d * d / (w * w));
export const step = (a: number, b: number, x: number): number => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const random = (s: number) => (): number => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const rest = (): Promise<void> => new Promise(r => setTimeout(r));
