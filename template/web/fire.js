// Reusable fire engine (Great Fire short, Nov 2026):
//  - addFire(G, x, y, z, {w, h, seed, light}) -> registers a flame billboard (HDR additive, flickering texture rows)
//  - FIRE.level / per-fire `on` -> story decides which fires burn each frame (e.g. by distance from the start point)
//  - fireFrame(t, opts) animates flames (flicker, sway with wind), embers (Points rising + drifting), smoke columns,
//    and flickering point lights; call every frame after the shot fn.
import * as THREE from "three";
import { scene, camera } from "./main.js";

export const FIRE = { list: [], embers: null, smoke: [], lights: [] };
let flameTex = null;
function makeFlameTex() {
  // 4 frames side by side of a soft teardrop flame (white core -> yellow -> orange -> transparent red)
  const W = 128, H = 256, cv = document.createElement("canvas"); cv.width = W * 4; cv.height = H; const g = cv.getContext("2d");
  for (let k = 0; k < 4; k++) {
    const ox = k * W;
    // 5 pointed tongues of different heights, each with an orange rim and a yellow-white core, fading at the top
    const tongues = [[-34, 0.55], [-14, 0.85], [6, 1.0], [24, 0.7], [40, 0.45]];
    for (let layer = 0; layer < 2; layer++) for (const [tx, th] of tongues) {
      const hh = H * 0.86 * th * (0.85 + 0.15 * Math.sin(k * 2.1 + tx)), bw = layer ? 9 : 16, lean = Math.sin(k * 1.3 + tx * 0.2) * 10;
      const gr = g.createLinearGradient(0, H, 0, H - hh);
      if (layer) { gr.addColorStop(0, "rgba(255,250,215,0.95)"); gr.addColorStop(0.5, "rgba(255,210,90,0.75)"); gr.addColorStop(1, "rgba(255,160,40,0)"); }
      else { gr.addColorStop(0, "rgba(255,120,30,0.9)"); gr.addColorStop(0.6, "rgba(230,70,20,0.6)"); gr.addColorStop(1, "rgba(160,30,10,0)"); }
      g.fillStyle = gr; g.beginPath(); const cx = ox + W / 2 + tx * 0.9;
      g.moveTo(cx - bw * 1.6, H); g.quadraticCurveTo(cx - bw, H - hh * 0.5, cx + lean, H - hh); g.quadraticCurveTo(cx + bw, H - hh * 0.5, cx + bw * 1.6, H); g.closePath(); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function addFire(G, x, y, z, { w = 2, h = 3, seed = 1, light = false, tag = 0 } = {}) {
  if (!flameTex) flameTex = makeFlameTex();
  const tex = flameTex.clone(); tex.needsUpdate = true; tex.repeat.set(0.25, 1);
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.45, 1.1, 0.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(w, h, 1); m.userData.noAux = true; m.renderOrder = 5; m.visible = false; G.add(m);
  const f = { m, G, tex, w, h, seed, on: 0, tag, base: [x, y, z] };
  if (light) { const pl = new THREE.PointLight(0xff8a3a, 0, 14, 1.6); pl.position.set(x, y + h * 0.4, z); G.add(pl); f.light = pl; FIRE.lights.push(f); }
  FIRE.list.push(f); return f;
}
export function makeEmbers(n = 900) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const mat = new THREE.PointsMaterial({ color: new THREE.Color(2.0, 1.1, 0.4), size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.userData.noAux = true; p.visible = false; scene.add(p);
  const seed = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) seed[i] = Math.random();
  FIRE.embers = { p, n, seed }; return FIRE.embers;
}
/** t seconds; opts.wind [x,z] m/s sideways drift; opts.embers 0..1 density; opts.k global intensity multiplier */
export function fireFrame(t, { wind = [1.2, 0], embers = 0, k = 1 } = {}) {
  for (const f of FIRE.list) {
    const vis = f.on > 0 && f.G.visible; f.m.visible = vis; if (f.light) f.light.intensity = 0;
    if (!vis) continue;
    const ph = t * (7 + f.seed % 3) + f.seed * 13, fr = Math.floor(ph) % 4;
    f.tex.offset.x = fr * 0.25;
    const fl = 0.85 + 0.15 * Math.sin(ph * 2.1) + 0.08 * Math.sin(ph * 5.3);
    const s = f.on * k;
    f.m.scale.set(f.w * s * (0.92 + 0.08 * Math.sin(ph * 1.3)), f.h * s * fl, 1);
    // billboard around Y toward the camera, lean with the wind
    f.m.lookAt(camera.position.x, f.m.getWorldPosition(new THREE.Vector3()).y, camera.position.z);
    f.m.rotateZ(-wind[0] * 0.05);
    if (f.light) f.light.intensity = 9 * s * fl;
  }
  const E = FIRE.embers; if (!E) return; E.p.visible = embers > 0; if (!(embers > 0)) return;
  const a = E.p.geometry.attributes.position.array, cp = camera.position, m = Math.floor(E.n * embers);
  for (let i = 0; i < E.n; i++) {
    if (i >= m) { a[i * 3 + 1] = -999; continue; }
    const sx = E.seed[i * 3], sy = E.seed[i * 3 + 1], sz = E.seed[i * 3 + 2], H = 14, y = (sy * H + t * (1.2 + sx)) % H;
    a[i * 3] = cp.x + (sx - 0.5) * 30 + wind[0] * y * 0.6 + Math.sin(t * 2 + i) * 0.3;
    a[i * 3 + 1] = cp.y - 3 + y;
    a[i * 3 + 2] = cp.z - 4 - sz * 26 + wind[1] * y * 0.6;
  }
  E.p.geometry.attributes.position.needsUpdate = true;
}
