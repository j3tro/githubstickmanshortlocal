// Reusable "living water + weather + camera" engine pieces (kamikaze short, Nov 2026):
//  - makeOcean(): CPU-animated wave mesh (sum of directional swells) with vertex-colour foam on the crests
//  - waveH()/waveN(): height + slope at any point -> floating objects bob, pitch and roll on the real waves
//  - float(): register a group (ship/boat) to ride the waves each frame
//  - makeRain()/rainFrame(): wind-driven rain streaks around the camera (LineSegments, no aux/outline)
//  - handheld(): subtle noise-driven camera drift (breathing operator), stronger for storms
//  - orbitCam()/craneCam(): smooth orbit and crane moves for shots
import * as THREE from "three";
import { scene, camera } from "./main.js";
import { twoTone } from "./shade.js";
import { noise1, lerp, smoother } from "./motion.js";

export const SEA = { oceans: [], floats: [], amp: 0.3, rain: null, t: 0 };
// swells: [dirX, dirZ, wavelength m, relative amplitude, speed factor]
const SW = [[1, 0.25, 34, 1.0, 1.0], [0.7, -0.7, 17, 0.55, 1.15], [-0.2, 1, 9.5, 0.3, 1.3], [0.9, 0.5, 5.2, 0.16, 1.5], [-0.6, 0.3, 2.9, 0.07, 1.8]];
const W = SW.map(([dx, dz, L, a, sp]) => { const n = Math.hypot(dx, dz), k = (2 * Math.PI) / L; return { dx: dx / n, dz: dz / n, k, a, w: Math.sqrt(9.8 * k) * sp }; });
export function waveH(x, z, t = SEA.t, amp = SEA.amp) {
  let h = 0; for (const s of W) h += s.a * Math.sin(s.k * (s.dx * x + s.dz * z) - s.w * t); return h * amp;
}
export function waveN(x, z, t = SEA.t, amp = SEA.amp) { const e = 0.6; return [(waveH(x + e, z, t, amp) - waveH(x - e, z, t, amp)) / (2 * e), (waveH(x, z + e, t, amp) - waveH(x, z - e, t, amp)) / (2 * e)]; }

export function makeOcean(G, { w = 300, h = 300, seg = 180, cx = 0, cz = 0, deep = "#1e4a5e", crest = "#4a8a9a", foam = "#e8f0ee" } = {}) {
  const geo = new THREE.PlaneGeometry(w, h, seg, seg); geo.rotateX(-Math.PI / 2); geo.translate(cx, 0, cz);
  const n = geo.attributes.position.count; geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const mat = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", vertexColors: true }));
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; G.add(m);
  // far flat plane to the horizon, same deep colour
  const far = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), twoTone(new THREE.MeshLambertMaterial({ color: deep }))); far.rotation.x = -Math.PI / 2; far.position.set(cx, -0.35, cz); G.add(far);
  const o = { m, G, base: geo.attributes.position.array.slice(), cols: [new THREE.Color(deep), new THREE.Color(crest), new THREE.Color(foam)] };
  SEA.oceans.push(o); return o;
}
/** register an object to float. opts: {x, z, ph (phase), heave, pitchK, rollK, sink(0..1), drift:[vx,vz]} */
export function float(obj, opts) { const f = { obj, x: opts.x, z: opts.z, x0: opts.x, z0: opts.z, y0: opts.y0 || 0, ph: opts.ph || 0, k: opts.k ?? 1, rollK: opts.rollK ?? 1, yaw: opts.yaw ?? obj.rotation.y, sink: 0, tilt: 0 }; SEA.floats.push(f); return f; }

/** per frame: t seconds, amp metres (0.15 calm .. 2.2 typhoon). Only oceans whose set group is visible get updated. */
export function seaFrame(t, amp) {
  SEA.t = t; SEA.amp = amp;
  const c = new THREE.Color();
  for (const o of SEA.oceans) {
    if (!o.G.visible) continue;
    const pos = o.m.geometry.attributes.position, col = o.m.geometry.attributes.color, b = o.base;
    const gx = o.G.position.x, gz = o.G.position.z;
    for (let i = 0; i < pos.count; i++) {
      const x = b[i * 3], z = b[i * 3 + 2], hh = waveH(x + gx, z + gz, t, amp);
      pos.array[i * 3 + 1] = hh;
      const k = Math.max(0, Math.min(1, hh / (amp * 1.25) * 0.5 + 0.5));
      c.copy(o.cols[0]).lerp(o.cols[1], k); const fo = Math.max(0, (k - 0.88) / 0.12) * Math.min(0.85, 0.25 + amp * 0.35); c.lerp(o.cols[2], fo);
      col.array[i * 3] = c.r; col.array[i * 3 + 1] = c.g; col.array[i * 3 + 2] = c.b;
    }
    pos.needsUpdate = true; col.needsUpdate = true; o.m.geometry.computeVertexNormals();
  }
  for (const f of SEA.floats) {
    const G = f.obj.parent; if (G && !G.visible) continue;
    const gx = G ? G.position.x : 0, gz = G ? G.position.z : 0, x = f.x + gx, z = f.z + gz;
    const [sx, sz] = waveN(x, z, t, amp), hh = waveH(x, z, t, amp);
    f.obj.position.set(f.x, f.y0 + hh * f.k - f.sink * 4, f.z);
    f.obj.rotation.set(0, f.yaw, 0); f.obj.rotateX(Math.atan(sz) * 0.7 * f.k); f.obj.rotateZ((-Math.atan(sx) * 0.9 + Math.sin(t * 0.9 + f.ph) * 0.03 * amp) * f.rollK * f.k + f.tilt);
  }
}

// ---------------- rain ----------------
export function makeRain(n = 2600) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3));
  const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(0.75, 0.82, 0.9), transparent: true, opacity: 0.32, fog: true, depthWrite: false });
  const ln = new THREE.LineSegments(geo, mat); ln.frustumCulled = false; ln.userData.noAux = true; ln.visible = false; scene.add(ln);
  const seed = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) seed[i] = Math.random();
  SEA.rain = { ln, n, seed }; return SEA.rain;
}
/** heavy wind-driven rain in a box around the camera. k = density 0..1, wind = sideways slant */
export function rainFrame(t, k = 0, wind = 0.5) {
  const R = SEA.rain; if (!R) return; R.ln.visible = k > 0; if (!(k > 0)) return;
  const p = R.ln.geometry.attributes.position.array, cp = camera.position, m = Math.floor(R.n * k), BOX = 22, H = 16, L = 0.9;
  for (let i = 0; i < R.n; i++) {
    const o = i * 6; if (i >= m) { p.fill(0, o, o + 6); continue; }
    const sx = R.seed[i * 3], sy = R.seed[i * 3 + 1], sz = R.seed[i * 3 + 2];
    const y = H - ((sy * H + t * 18) % H); let x = cp.x + (sx - 0.5) * BOX + wind * (y - H / 2) * 0.4, z = cp.z + (sz - 0.5) * BOX; if (Math.hypot(x - cp.x, z - cp.z) < 4) { x += Math.sign(x - cp.x || 1) * 4; z += Math.sign(z - cp.z || 1) * 4; }
    p[o] = x; p[o + 1] = cp.y - 6 + y; p[o + 2] = z; p[o + 3] = x - wind * L * 0.5; p[o + 4] = cp.y - 6 + y - L; p[o + 5] = z;
  }
  R.ln.geometry.attributes.position.needsUpdate = true;
}

// ---------------- camera helpers ----------------
/** subtle handheld drift: amt 0 (locked) .. 1 (normal operator) .. 4 (storm). Returns a new cam. */
export function handheld(cam, f, amt = 0.7) {
  if (!amt) return cam; const t = f / 30, a = amt;
  const n = (s, sp) => noise1(t * sp, s) + 0.5 * noise1(t * sp * 2.3, s + 7);
  const dp = [n(1, 0.45) * 0.022 * a, n(2, 0.5) * 0.016 * a, n(3, 0.4) * 0.018 * a], dl = [n(4, 0.6) * 0.03 * a, n(5, 0.55) * 0.024 * a, 0];
  return { ...cam, pos: [cam.pos[0] + dp[0], cam.pos[1] + dp[1], cam.pos[2] + dp[2]], look: [cam.look[0] + dl[0], cam.look[1] + dl[1], cam.look[2]], roll: (cam.roll || 0) + n(6, 0.35) * 0.5 * a };
}
/** orbit around target from azimuth a0 to a1 (deg), radius r0->r1, height y0->y1 */
export function orbitCam(f, A, B, target, { r0, r1 = r0, a0, a1, y0, y1 = y0, fov = 50, fov1 = fov, look1 = target }) {
  const e = smoother(Math.max(0, Math.min(1, (f - A) / (B - A)))), a = lerp(a0, a1, e) * Math.PI / 180, r = lerp(r0, r1, e);
  const tg = [lerp(target[0], look1[0], e), lerp(target[1], look1[1], e), lerp(target[2], look1[2], e)];
  return { pos: [tg[0] + Math.sin(a) * r, lerp(y0, y1, e), tg[2] + Math.cos(a) * r], look: tg, fov: lerp(fov, fov1, e) };
}
