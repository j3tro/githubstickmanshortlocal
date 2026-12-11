// World: sky dome, lights + presets, painted materials, and the five sets (FARM, TOWN, LAB, BUS, SKY props).
import * as THREE from "three";
import { scene, camera, renderer, view } from "./main.js";
import { twoTone, TONE, untone } from "./shade.js";
import { ctex, rep, grassHD, planksHD, stoneHD, roofHD, beamHD, facadeHD, rng } from "./paint.js";

// ---------------- light presets ----------------
export const PRESETS = {
  day: { az: 70, el: 46, lit: [1.58, 1.5, 1.33], shade: [0.34, 0.33, 0.42], lift: [0.05, 0.06, 0.11], term: 0.2, sat: 1.08,
    sky: ["#bcd4ee", "#9cc0ea", "#6aa0e0", "#4f8cdb", "#3373cc"], fog: "#bcd4ee", fogNear: 40, fogFar: 420, card: [1, 0.98, 0.96],
    grade: { sat: 1.06, contrast: 1.04, lift: [0, 0, 0.01], gain: [1, 1, 1], exposure: 1 } },
  cool: { az: 60, el: 40, lit: [1.42, 1.42, 1.38], shade: [0.3, 0.32, 0.46], lift: [0.04, 0.06, 0.13], term: 0.2, sat: 1.0,
    sky: ["#b4c9e6", "#94b5e2", "#6593d6", "#4a7dcc", "#2f62b8"], fog: "#b4c9e6", fogNear: 40, fogFar: 420, card: [0.97, 0.98, 1.0],
    grade: { sat: 1.02, contrast: 1.06, lift: [0, 0.005, 0.02], gain: [0.98, 1, 1.02], exposure: 1 } },
  golden: { az: 10, el: 9, lit: [1.55, 0.86, 0.42], shade: [0.2, 0.19, 0.38], lift: [0.05, 0.06, 0.16], term: 0.1, sat: 1.1,
    sky: ["#ffc98a", "#f7b07a", "#e8967c", "#c4848e", "#8a6f8a"], fog: "#f2b98c", fogNear: 50, fogFar: 380, card: [1, 0.86, 0.7],
    grade: { sat: 1.08, contrast: 1.05, lift: [0.01, 0, 0.03], gain: [1.03, 0.99, 0.95], exposure: 1.02 } },
  night: { az: 120, el: 35, lit: [0.62, 0.78, 1.25], shade: [0.1, 0.12, 0.3], lift: [0.04, 0.05, 0.14], term: 0.15, sat: 0.95,
    sky: ["#3b4f86", "#2f4278", "#24346a", "#1b2858", "#121c44"], fog: "#2f3f70", fogNear: 20, fogFar: 160, card: [0.72, 0.8, 1.0],
    grade: { sat: 1.0, contrast: 1.06, lift: [0, 0.01, 0.04], gain: [0.95, 1, 1.08], exposure: 1.05 } },
  dramatic: { az: 20, el: 14, lit: [1.6, 0.8, 0.45], shade: [0.2, 0.12, 0.3], lift: [0.06, 0.03, 0.1], term: 0.12, sat: 1.12,
    sky: ["#f08a4a", "#d8644a", "#a2445a", "#5e2f5c", "#2d1f3d"], fog: "#c86a52", fogNear: 40, fogFar: 300, card: [1, 0.82, 0.72],
    grade: { sat: 1.1, contrast: 1.1, lift: [0.01, 0, 0.02], gain: [1.04, 0.97, 0.95], exposure: 1 } },
};

// ---------------- sky ----------------
const skyU = {
  c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
  c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) },
};
const skyMat = new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
  fragmentShader: `uniform vec3 c0,c1,c2,c3,c4; varying vec3 vD;
    void main(){ float e = degrees(asin(clamp(vD.y,-1.0,1.0)));
      vec3 c = c0;
      c = mix(c, c1, smoothstep(0.0, 4.0, e)); c = mix(c, c2, smoothstep(4.0, 10.0, e));
      c = mix(c, c3, smoothstep(10.0, 22.0, e)); c = mix(c, c4, smoothstep(22.0, 60.0, e));
      if (e < 0.0) c = c0;
      gl_FragColor = vec4(c, 1.0); }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), skyMat);
sky.userData.noAux = true; sky.frustumCulled = false; sky.renderOrder = -10;

// ---------------- lights ----------------
export const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 260 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
const hemi = new THREE.HemisphereLight(0xdcecff, 0xb49a78, 0.5);
export let cardTint = [1, 1, 1];
let curPreset = null;

/** apply a light preset; the sun is camera-relative (az from the camera's forward axis) and aims at `target` */
export function applyLight(name, target, opts = {}) {
  const P = { ...PRESETS[name], ...opts };
  curPreset = name;
  TONE.uLitCol.value.set(...P.lit); TONE.uShadeCol.value.set(...P.shade); TONE.uShadeLift.value.set(...P.lift);
  TONE.uTerm.value = P.term; TONE.uSat.value = P.sat; TONE.uLambert.value = 0.35; TONE.uSideK.value = 0.84;
  ["c0", "c1", "c2", "c3", "c4"].forEach((k, i) => untone(P.sky[i], skyU[k].value));
  const fogC = untone(P.fog);
  scene.fog.color.copy(fogC); scene.fog.near = P.fogNear; scene.fog.far = P.fogFar;
  cardTint = P.card;
  Object.assign(view, { sat: P.grade.sat, contrast: P.grade.contrast, lift: P.grade.lift, gain: P.grade.gain, exposure: P.grade.exposure });
  // camera-relative sun
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  const az = THREE.MathUtils.degToRad(P.az), el = THREE.MathUtils.degToRad(P.el);
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const dir = new THREE.Vector3().addScaledVector(fwd, Math.cos(az)).addScaledVector(right, Math.sin(az)).multiplyScalar(Math.cos(el));
  dir.y = Math.sin(el); dir.normalize();
  const t = new THREE.Vector3(...target);
  sun.target.position.copy(t); sun.position.copy(t).addScaledVector(dir, 120);
  sun.target.updateMatrixWorld();
  const R = opts.shadowR ?? 30;
  Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R });
  sun.shadow.camera.updateProjectionMatrix();
}
export const presetName = () => curPreset;

// ---------------- materials ----------------
const mcache = new Map();
export const M = (col, map = null, key = null) => {
  const k = key || (col + "|" + (map ? map.uuid : ""));
  if (!mcache.has(k)) mcache.set(k, twoTone(new THREE.MeshLambertMaterial({ color: col, map })));
  return mcache.get(k);
};
export const basic = (col, map = null) => new THREE.MeshBasicMaterial({ color: col, map, fog: true });

export const U = (r, a, b) => a + (b - a) * r();
export const dirtTex = () => ctex("dirt", 1024, 1024, (g, r) => {
  g.fillStyle = "#b08a5e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "90,62,40" : "220,190,150"},${U(r, 0.05, 0.14)})`; g.beginPath(); g.ellipse(U(r, 0, 1024), U(r, 0, 1024), U(r, 10, 60), U(r, 6, 30), U(r, 0, 3), 0, 7); g.fill(); }
  for (let i = 0; i < 500; i++) { g.fillStyle = r() > 0.5 ? "rgba(80,60,45,0.55)" : "rgba(235,220,190,0.6)"; g.beginPath(); g.arc(U(r, 0, 1024), U(r, 0, 1024), U(r, 1.5, 4), 0, 7); g.fill(); }
});
const crackTex = () => ctex("cracked", 1024, 1024, (g, r) => {
  g.fillStyle = "#c9a06a"; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = "rgba(90,60,35,0.7)"; g.lineWidth = 3;
  for (let i = 0; i < 70; i++) { let x = U(r, 0, 1024), y = U(r, 0, 1024); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += U(r, -60, 60); y += U(r, -60, 60); g.lineTo(x, y); } g.stroke(); }
});
export const clapTex = (key, col, wm, hm, o = {}) => ctex("clap" + key, Math.round(wm * 100), Math.round(hm * 100), (g, r) => {
  const W = wm * 100, H = hm * 100;
  g.fillStyle = col; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 18) { g.fillStyle = "rgba(90,80,90,0.28)"; g.fillRect(0, y + 15, W, 3); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(0, y, W, 2); }
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(150,130,110,${U(r, 0.03, 0.08)})`; g.beginPath(); g.ellipse(U(r, 0, W), U(r, 0, H), U(r, 20, 80), U(r, 10, 40), 0, 0, 7); g.fill(); }
  const win = (x, y, w, h) => {
    g.fillStyle = o.shutter || "#3f6b4a"; g.fillRect(x - w * 0.42, y, w * 0.38, h); g.fillRect(x + w + w * 0.04, y, w * 0.38, h);
    g.fillStyle = "#f4f1ea"; g.fillRect(x - 8, y - 8, w + 16, h + 16);
    g.fillStyle = "#3a4d6a"; g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(190,220,255,0.35)"; g.beginPath(); g.moveTo(x, y + h * 0.7); g.lineTo(x + w * 0.5, y); g.lineTo(x + w * 0.75, y); g.lineTo(x, y + h); g.fill();
    g.fillStyle = "#f4f1ea"; g.fillRect(x + w / 2 - 4, y, 8, h); g.fillRect(x, y + h / 2 - 4, w, 8);
    g.strokeStyle = "#241a28"; g.lineWidth = 4; g.strokeRect(x - 8, y - 8, w + 16, h + 16);
  };
  for (const w of o.windows || []) win(w[0] * 100, H - w[1] * 100 - w[3] * 100, w[2] * 100, w[3] * 100);
  if (o.door) {
    const [dx, dw, dh] = o.door; const x = dx * 100, w = dw * 100, h = dh * 100;
    g.fillStyle = "#f4f1ea"; g.fillRect(x - 8, H - h - 8, w + 16, h + 8);
    g.fillStyle = o.doorCol || "#7a4a2c"; g.fillRect(x, H - h, w, h);
    g.strokeStyle = "rgba(40,25,20,0.6)"; g.lineWidth = 3; g.strokeRect(x + 12, H - h + 14, w - 24, h * 0.4); g.strokeRect(x + 12, H - h * 0.5, w - 24, h * 0.4);
    g.fillStyle = "#e8c45a"; g.beginPath(); g.arc(x + w - 16, H - h * 0.5, 6, 0, 7); g.fill();
    g.strokeStyle = "#241a28"; g.lineWidth = 4; g.strokeRect(x - 8, H - h - 8, w + 16, h + 8);
  }
});
/** sign texture (text drawn the right way round on a +Z facing plane) */
export const signTex = (text, bg = "#f1e3c0", fg = "#3a1f1a", w = 1024, h = 256) => ctex("sign" + text + bg, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#2a1a1a"; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = fg; g.font = `bold ${Math.round(h * 0.55)}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2 + 6);
});

// ---------------- geometry helpers ----------------
export function box(w, h, d, mat, x = 0, y = 0, z = 0, parent, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z); m.castShadow = shadow; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
/** box with UVs scaled so textures keep ~1 repeat per `tile` metres */
export function tbox(w, h, d, mat, tile, x, y, z, parent) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv, n = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const sx = ax > 0.5 ? d : w, sy = ay > 0.5 ? d : h;
    uv.setXY(i, (uv.getX(i) * sx) / tile, (uv.getY(i) * sy) / tile);
  }
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export function cyl(rt, rb, h, mat, x, y, z, parent, seg = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export function plane(w, h, mat, parent) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; if (parent) parent.add(m); return m; }
/** gable roof prism along X: width w (x), depth d (z), ridge height rh */
export function gable(w, d, rh, mat, x, y, z, parent, over = 0.4) {
  const D = d / 2 + over, W = w / 2 + over;
  const shape = new THREE.Shape(); shape.moveTo(-D, 0); shape.lineTo(D, 0); shape.lineTo(0, rh); shape.lineTo(-D, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 2 * W, bevelEnabled: false });
  geo.translate(0, 0, -W); geo.rotateY(Math.PI / 2);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.5, uv.getY(i) / 2.5);
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export function tree(parent, x, z, s = 1, seed = 1) {
  const r = rng(seed * 17 + 3);
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  cyl(0.28, 0.4, 3.2, M("#7a5536"), 0, 0, 0, g, 8);
  const leaf = M(["#4f8f3a", "#5a9c3f", "#467f34"][seed % 3]);
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(U(r, 1.3, 2.0), 1), leaf);
    b.position.set(U(r, -1.3, 1.3), 3.6 + U(r, 0, 1.8), U(r, -1.3, 1.3)); b.castShadow = true; b.receiveShadow = true; g.add(b);
  }
  parent.add(g); return g;
}
export function hill(parent, x, z, r, col, sy = 0.45) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12), M(col));
  m.scale.y = sy; m.position.set(x, -r * 0.08, z); m.receiveShadow = true; parent.add(m); return m;
}
function fenceRun(parent, x0, z0, x1, z1, seed = 1) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.4)), ang = Math.atan2(z1 - z0, x1 - x0);
  const wood = M("#9a7650", beamHD()), r = rng(seed);
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    const p = box(0.16, 1.35, 0.16, wood, x, 0, z, parent); p.rotation.y = -ang + U(r, -0.06, 0.06);
  }
  for (const h of [0.55, 1.0]) {
    const rail = box(L, 0.1, 0.09, wood, (x0 + x1) / 2, h, (z0 + z1) / 2, parent);
    rail.rotation.y = -ang;
  }
}

// ---------------- sets ----------------
export const SETS = {};
export const SPOTS = {};           // named positions used by story.js

function buildFarm() {
  const G = new THREE.Group(); SETS.farm = G; scene.add(G);
  const ground = plane(900, 900, M("#86b84f", rep(grassHD(), 160, 160)), G); ground.rotation.x = -Math.PI / 2;
  const yard = new THREE.Mesh(new THREE.CircleGeometry(10, 40), M("#c7a072", rep(dirtTex(), 4, 4)));
  yard.rotation.x = -Math.PI / 2; yard.position.set(1, 0.012, -3); yard.receiveShadow = true; G.add(yard);
  const road = plane(140, 4.2, M("#c7a072", rep(dirtTex(), 40, 1.2)), G); road.rotation.x = -Math.PI / 2; road.position.set(40, 0.01, 9);
  // farmhouse
  const H = new THREE.Group(); H.position.set(-3, 0, -13); G.add(H);
  const wall = M("#ffffff", clapTex("front", "#f4f0e6", 10, 4.4, { windows: [[1.2, 1.2, 1.1, 1.5], [7.7, 1.2, 1.1, 1.5]], door: [4.4, 1.2, 2.4] }), "clapfront");
  const wallS = M("#ffffff", clapTex("side", "#f0ece2", 7, 4.4, { windows: [[2.9, 1.2, 1.1, 1.5]] }), "clapside");
  const front = plane(10, 4.4, wall, H); front.position.set(0, 2.2, 3.5);
  const back = plane(10, 4.4, wallS, H); back.position.set(0, 2.2, -3.5); back.rotation.y = Math.PI;
  const sL = plane(7, 4.4, wallS, H); sL.position.set(-5, 2.2, 0); sL.rotation.y = -Math.PI / 2;
  const sR = plane(7, 4.4, wallS, H); sR.position.set(5, 2.2, 0); sR.rotation.y = Math.PI / 2;
  for (const m of [front, back, sL, sR]) m.castShadow = true;
  // gable ends
  const tri = new THREE.Shape(); tri.moveTo(-3.5, 0); tri.lineTo(3.5, 0); tri.lineTo(0, 2.6);
  for (const sx of [-1, 1]) { const tg = new THREE.Mesh(new THREE.ShapeGeometry(tri), M("#f0ece2")); tg.position.set(5 * sx, 4.4, 0); tg.rotation.y = sx * Math.PI / 2; tg.castShadow = true; H.add(tg); const tg2 = tg.clone(); tg2.rotation.y += Math.PI; H.add(tg2); }
  gable(10, 7, 2.6, M("#7d4a3a", roofHD("#8a4f3c")), 0, 4.4, 0, H, 0.5);
  box(0.9, 2.6, 0.9, M("#9a4a3a", stoneHD("chim", ["#a24c3c", "#8f4434", "#b05a46", "#93473a"], "#5a3028")), 3, 4.6, -1.2, H);
  // porch
  tbox(10.6, 0.45, 2.6, M("#b48a5a", planksHD()), 2.5, 0, 0, 4.85, H);
  for (const x of [-5, -1.7, 1.7, 5]) box(0.2, 2.75, 0.2, M("#f4f0e6"), x, 0.45, 6, H);
  const pr = box(10.8, 0.16, 3.0, M("#8a5040", roofHD("#8a4f3c")), 0, 3.2, 4.9, H); pr.rotation.x = 0.12;
  box(10.4, 0.1, 0.1, M("#f4f0e6"), 0, 1.25, 6, H); // porch rail
  tbox(1.6, 0.22, 0.6, M("#b48a5a", planksHD()), 1.5, 0, 0, 6.3, H); // step
  SPOTS.porchStep = [-3, 0.22, -6.4];
  // soap kettle + fire
  const K = new THREE.Group(); K.position.set(3.2, 0, -1.5); G.add(K); SPOTS.kettle = [3.2, 0, -1.5];
  const pts = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 0.62; pts.push(new THREE.Vector2(Math.sin(a) * 0.62 + 0.02, -Math.cos(a) * 0.55)); }
  pts.push(new THREE.Vector2(0.66, 0.08));
  const pot = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), M("#2c2a30")); pot.position.y = 0.85; pot.castShadow = true; K.add(pot);
  const soap = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), M("#e8dcae")); soap.rotation.x = -Math.PI / 2; soap.position.y = 0.88; K.add(soap); SPOTS.soap = soap;
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const l = cyl(0.04, 0.04, 0.6, M("#2c2a30"), Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45, K, 6); l.rotation.z = Math.cos(a) * 0.25; }
  for (let i = 0; i < 4; i++) { const lg = cyl(0.08, 0.08, 0.9, M("#6e4a30"), 0, 0.05, 0, K, 7); lg.rotation.z = Math.PI / 2; lg.rotation.y = (i / 4) * Math.PI; lg.position.y = 0.1; }
  // fence along the front of the yard + side
  fenceRun(G, -14, 5.2, 13, 5.2, 4); fenceRun(G, 13, 5.2, 13, -16, 5); fenceRun(G, -14, 5.2, -14, -16, 6);
  SPOTS.fenceZ = 5.2;
  // wagon
  const Wg = new THREE.Group(); Wg.position.set(8.5, 0, -6); Wg.rotation.y = -0.5; G.add(Wg); SPOTS.wagon = Wg;
  tbox(3.2, 0.7, 1.5, M("#a2683e", planksHD()), 1.5, 0, 0.75, 0, Wg);
  tbox(0.5, 0.12, 1.4, M("#8a5634", planksHD()), 1, -0.9, 1.75, 0, Wg); // seat
  box(0.08, 0.5, 1.4, M("#8a5634"), -1.2, 1.4, 0, Wg);
  for (const [x, z] of [[-1.1, 0.8], [1.1, 0.8], [-1.1, -0.8], [1.1, -0.8]]) {
    const wh = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 20), M("#5a3a24")); wh.position.set(x, 0.55, z); wh.castShadow = true; Wg.add(wh);
    for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 0.04), M("#7a5636")); sp.position.copy(wh.position); sp.rotation.z = (k / 6) * Math.PI; Wg.add(sp); }
  }
  box(2.6, 0.08, 0.1, M("#7a5636"), -2.6, 0.55, 0, Wg); // tongue
  SPOTS.wagonSeat = [8.5 + Math.cos(0.5) * -0.9, 1.87, -6 + Math.sin(0.5) * -0.9];
  // well
  const Wl = new THREE.Group(); Wl.position.set(-10, 0, -2); G.add(Wl);
  cyl(1.0, 1.05, 0.95, M("#bdb197", stoneHD()), 0, 0, 0, Wl, 18);
  box(0.12, 2.1, 0.12, M("#8a6a48"), -0.9, 0.9, 0, Wl); box(0.12, 2.1, 0.12, M("#8a6a48"), 0.9, 0.9, 0, Wl);
  gable(2.2, 1.6, 0.7, M("#7d4a3a", roofHD("#8a4f3c")), 0, 2.95, 0, Wl, 0.15);
  // bench + bucket by the porch, chopping block
  tbox(1.8, 0.08, 0.4, M("#a07848", planksHD()), 1, 0.6, 0.45, -5.5, G); box(0.1, 0.45, 0.35, M("#8a6a48"), -0.2, 0, -5.5, G); box(0.1, 0.45, 0.35, M("#8a6a48"), 1.4, 0, -5.5, G);
  SPOTS.bench = [0.6, 0.53, -5.5];
  cyl(0.25, 0.2, 0.4, M("#9a7650", beamHD()), 2.0, 0, -5.2, G); SPOTS.bucket = [2.0, 0.42, -5.2];
  cyl(0.38, 0.42, 0.55, M("#9a7650", beamHD()), -6, 0, 1.5, G);
  // puddle
  const pud = new THREE.Mesh(new THREE.CircleGeometry(1.1, 28), new THREE.MeshBasicMaterial({ color: untone("#6f9fcf") }));
  pud.rotation.x = -Math.PI / 2; pud.scale.set(1, 0.7, 1); pud.position.set(6, 0.02, 2.5); G.add(pud); SPOTS.puddle = [6, 0.02, 2.5];
  // barn
  const B = new THREE.Group(); B.position.set(26, 0, -30); B.rotation.y = -0.4; G.add(B);
  box(9, 5, 7, M("#a8382e", planksHD()), 0, 0, 0, B); gable(9, 7, 3, M("#5a3a34", roofHD("#5d4038")), 0, 5, 0, B, 0.4);
  box(3, 3.6, 0.1, M("#f4f0e6"), 0, 0, 3.52, B);
  // trees, hills, mountains
  [[-22, -18, 1.3], [-18, 8, 1.1], [18, -10, 1.2], [-30, -40, 1.5], [12, -42, 1.4], [40, -20, 1.3], [-45, -5, 1.4], [32, 20, 1.2], [-8, -34, 1.3], [55, -45, 1.6], [-60, -50, 1.7], [24, 32, 1.1]]
    .forEach(([x, z, s], i) => tree(G, x, z, s, i + 1));
  [[-120, -160, 70, "#6fa84a"], [60, -200, 90, "#78b050"], [200, -150, 80, "#6aa046"], [-240, -120, 90, "#73aa4c"], [150, 120, 70, "#6fa84a"], [-150, 150, 80, "#78b050"], [260, 40, 90, "#6aa046"], [-280, 30, 80, "#73aa4c"], [0, 220, 90, "#6fa84a"]]
    .forEach(([x, z, r, c]) => hill(G, x, z, r, c));
  for (const [x, z, r, h] of [[-200, -420, 120, 140], [80, -460, 150, 170], [320, -380, 130, 130], [-420, -300, 140, 120]]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), M("#7d95b8")); m.position.set(x, h / 2 - 5, z); G.add(m);
  }
  SPOTS.farmLook = [1, 1, -3];
}

function buildTown() {
  const G = new THREE.Group(); G.position.set(400, 0, 0); SETS.town = G; scene.add(G);
  const ground = plane(400, 400, M("#86b84f", rep(grassHD(), 70, 70)), G); ground.rotation.x = -Math.PI / 2;
  const street = plane(10, 120, M("#c7a072", rep(dirtTex(), 3, 30)), G); street.rotation.x = -Math.PI / 2; street.position.y = 0.01;
  const shops = [
    { x: -9, z: -6, w: 7, h: 6.5, col: "#d9b98a", sign: "NEWS", door: true },
    { x: -9, z: 2, w: 7, h: 5.5, col: "#b6cbd6", sign: "GENERAL STORE" },
    { x: -9, z: 10, w: 7, h: 6, col: "#e4d2b0", sign: "HOTEL" },
    { x: 9, z: -6, w: 7, h: 6, col: "#e9c9b0", sign: "BUTCHER", butcher: true },
    { x: 9, z: 2, w: 7, h: 7, col: "#cfd7b8", sign: "BANK" },
    { x: 9, z: 10, w: 7, h: 5.5, col: "#d8c0d0", sign: "SALOON" },
  ];
  for (const s of shops) {
    const sx = Math.sign(s.x), S = new THREE.Group(); S.position.set(s.x, 0, s.z); S.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2; G.add(S);
    tbox(s.w, s.h, 6, M(s.col, planksHD()), 2.5, 0, 0, -3, S);
    const f = plane(s.w, s.h, M("#ffffff", facadeHD("town" + s.sign, s.w, s.h, { wall: s.col, shutter: "#4a6a8a", door: true })), S); f.position.set(0, s.h / 2, 0.02);
    const sg = plane(s.w * 0.8, s.w * 0.2, new THREE.MeshBasicMaterial({ map: signTex(s.sign), fog: true }), S); sg.position.set(0, s.h - 0.9, 0.08);
    const aw = box(s.w, 0.12, 1.8, M("#8a5a3a", planksHD()), 0, 3.0, 0.9, S); aw.rotation.x = 0.15;
    for (const px of [-s.w / 2 + 0.2, s.w / 2 - 0.2]) box(0.15, 3.0, 0.15, M("#7a5636"), px, 0, 1.7, S);
    tbox(s.w, 0.25, 2.0, M("#a2784e", planksHD()), 2, 0, 0, 1.0, S);
    if (s.butcher) SPOTS.butcher = S;
    if (s.sign === "NEWS") SPOTS.newsShop = S;
  }
  [[-25, -30, 1.3], [22, -34, 1.4], [-20, 30, 1.2], [26, 28, 1.3]].forEach(([x, z, s], i) => tree(G, x, z, s, i + 5));
  [[-100, -160, 70, "#6fa84a"], [90, -180, 80, "#78b050"], [0, -260, 100, "#6aa046"]].forEach(([x, z, r, c]) => hill(G, x, z, r, c));
}

function buildLab() {
  const G = new THREE.Group(); G.position.set(-400, 0, 0); SETS.lab = G; scene.add(G);
  const wallM = M("#7a8fb0", planksHD(), "labwall");
  // room 7 (x) x 6 (z) x 3.6 (y); window in the back wall (z = -3)
  tbox(7, 0.1, 6, M("#8a6a4a", planksHD()), 2, 0, -0.1, 0, G);
  const backParts = [[7, 1.0, 0, 0], [7, 1.0, 0, 2.6], [2.25, 1.6, -2.375, 1.0], [2.25, 1.6, 2.375, 1.0]];
  for (const [w, h, x, y] of backParts) tbox(w, h, 0.2, wallM, 2, x, y, -3, G);
  tbox(0.2, 3.6, 6, wallM, 2, -3.5, 0, 0, G); tbox(0.2, 3.6, 6, wallM, 2, 3.5, 0, 0, G);
  tbox(7, 0.2, 6, M("#5a6a88"), 2, 0, 3.6, 0, G);
  // window frame + panes cross
  for (const [w, h, x, y] of [[2.5, 0.12, 0, 1.0], [2.5, 0.12, 0, 2.55], [0.12, 1.6, -1.25, 1.0], [0.12, 1.6, 1.25, 1.0], [0.08, 1.6, 0, 1.0], [2.5, 0.08, 0, 1.78]]) box(w, h, 0.25, M("#e8e2d4"), x, y, -3, G);
  // outside: a bright dry street backdrop (self-lit so it reads as hot daylight through the window)
  const bd = ctex("drystreet", 1024, 512, (g, r) => {
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#9cc4ef"); gr.addColorStop(0.5, "#e9eef2"); gr.addColorStop(0.52, "#d9b27a"); gr.addColorStop(1, "#c79a5e");
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = "rgba(110,70,40,0.7)"; g.lineWidth = 3;
    for (let i = 0; i < 40; i++) { let x = U(r, 0, 1024), y = U(r, 280, 512); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += U(r, -40, 40); y += U(r, -12, 20); g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = "#e3c896"; g.fillRect(80, 150, 220, 120); g.fillStyle = "#c9a16a"; g.fillRect(700, 130, 260, 140);
    g.strokeStyle = "#2a1a1a"; g.lineWidth = 5; g.strokeRect(80, 150, 220, 120); g.strokeRect(700, 130, 260, 140);
    g.fillStyle = "#fff3c4"; g.beginPath(); g.arc(520, 70, 40, 0, 7); g.fill();
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ map: bd, fog: false }));
  back.position.set(0, 2.2, -7); G.add(back);
  // desk, microscope, jars, lamp, shelves
  tbox(2.6, 0.12, 1.2, M("#7a4e30", planksHD()), 1.5, -0.6, 0.9, -1.6, G);
  for (const [x, z] of [[-1.8, -2.1], [0.6, -2.1], [-1.8, -1.1], [0.6, -1.1]]) box(0.1, 0.9, 0.1, M("#5a3a24"), x, 0, z, G);
  const brass = M("#c9a24a");
  cyl(0.22, 0.26, 0.08, brass, 0.1, 1.02, -1.5, G); cyl(0.05, 0.05, 0.45, brass, 0.1, 1.1, -1.5, G);
  const tube = cyl(0.07, 0.09, 0.42, brass, 0.0, 1.45, -1.5, G); tube.rotation.z = 0.35;
  for (let i = 0; i < 4; i++) {
    cyl(0.12, 0.12, 0.3, new THREE.MeshLambertMaterial({ color: ["#9fd4c4", "#d4c49f", "#b4d49f", "#c4a4d4"][i], transparent: true, opacity: 0.8 }), -1.6 + i * 0.32, 1.02, -1.9, G);
  }
  cyl(0.1, 0.14, 0.3, M("#c9a24a"), -1.9, 1.02, -1.3, G);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.6, 1.0) }));
  flame.position.set(-1.9, 1.45, -1.3); G.add(flame);
  const lamp = new THREE.PointLight(0xffb060, 6, 6, 1.5); lamp.position.set(-1.9, 1.6, -1.2); G.add(lamp); SPOTS.lamp = lamp;
  for (let i = 0; i < 3; i++) tbox(0.3, 0.06, 2.5, M("#6a4428", planksHD()), 1, -3.2, 1.2 + i * 0.6, 0.5, G);
  for (let i = 0; i < 9; i++) box(0.2, 0.32, 0.12, M(["#7a2a30", "#2a4a7a", "#3a6a3a", "#6a5a2a"][i % 4]), -3.25, 1.26 + Math.floor(i / 3) * 0.6, -0.5 + (i % 3) * 0.6, G);
}

function buildBus() {
  const G = new THREE.Group(); G.position.set(800, 0, 0); SETS.bus = G; scene.add(G);
  // interior along -z: 2.6 wide, 2.3 high, 10 long
  const cream = M("#efe6cf"), seatM = M("#3f7a4a"), yellow = M("#f3b72a");
  tbox(2.6, 0.1, 10, M("#5a5a62"), 1, 0, -0.1, -5, G);
  tbox(2.6, 0.1, 10, cream, 2, 0, 2.3, -5, G);
  for (const sx of [-1, 1]) {
    tbox(0.1, 0.9, 10, yellow, 2, sx * 1.3, 0, -5, G);
    tbox(0.1, 0.35, 10, cream, 2, sx * 1.3, 1.95, -5, G);
    for (let i = 0; i < 6; i++) box(0.1, 1.05, 0.14, cream, sx * 1.3, 0.9, -0.6 - i * 1.6, G); // window posts
    // scrolling window landscape (self-lit), one long strip per side
    const strip = ctex("busview", 2048, 256, (g, r) => {
      g.fillStyle = "#9cc8f0"; g.fillRect(0, 0, 2048, 256); g.fillStyle = "#7fbf55"; g.fillRect(0, 150, 2048, 106);
      for (let i = 0; i < 24; i++) { const x = U(r, 0, 2048); g.fillStyle = "#4f8f3a"; g.beginPath(); g.arc(x, 140, U(r, 20, 40), 0, 7); g.fill(); g.fillStyle = "#6e4a30"; g.fillRect(x - 4, 140, 8, 20); }
      for (let i = 0; i < 8; i++) { const x = U(r, 0, 2048); g.fillStyle = "#fbf8f1"; g.beginPath(); g.ellipse(x, U(r, 30, 70), 60, 20, 0, 0, 7); g.fill(); }
    });
    strip.wrapS = THREE.RepeatWrapping;
    const t = strip.clone(); t.needsUpdate = true; t.repeat.set(2, 1);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.05), new THREE.MeshBasicMaterial({ map: t, fog: false }));
    win.position.set(sx * 1.36, 1.42, -5); win.rotation.y = -sx * Math.PI / 2; G.add(win);
    (SPOTS.busWins ||= []).push(t);
  }
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) {
    tbox(0.95, 0.12, 0.6, seatM, 1, sx * 0.75, 0.45, -1 - i * 1.6, G);
    tbox(0.95, 0.75, 0.14, seatM, 1, sx * 0.75, 0.45, -1.3 - i * 1.6, G);
  }
  tbox(2.6, 2.3, 0.1, cream, 2, 0, 0, -10, G);
  // flying bus exterior (separate group, posed in the sky by story.js)
  const F = new THREE.Group(); SETS.busFly = F; scene.add(F);
  tbox(2.6, 2.4, 9, yellow, 3, 0, 0.6, 0, F);
  tbox(2.62, 0.18, 9.02, M("#1f1f24"), 3, 0, 1.25, 0, F);
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { const w = box(0.04, 0.8, 1.0, M("#3a4d6a"), sx * 1.31, 1.75, -3.4 + i * 1.3, F, false); }
  box(2.2, 0.8, 0.04, M("#3a4d6a"), 0, 1.85, 4.51, F, false);
  box(2.62, 0.35, 0.3, M("#1f1f24"), 0, 0.45, 4.6, F);
  for (const [x, z] of [[-1.2, 3], [1.2, 3], [-1.2, -3], [1.2, -3]]) { const wh = cyl(0.5, 0.5, 0.35, M("#1f1f24"), x, 0.05, z, F, 16); wh.rotation.z = Math.PI / 2; wh.position.y = 0.55; }
  const stop = new THREE.Mesh(new THREE.CircleGeometry(0.35, 8), M("#d9342b")); stop.position.set(-1.4, 1.6, 2.6); stop.rotation.y = -Math.PI / 2; F.add(stop);
}

export function buildWorld() {
  scene.add(sky); scene.add(sun); scene.add(sun.target); scene.add(hemi);
  scene.fog = new THREE.Fog(0xbcd4ee, 40, 420);
  
}

/** keep the sky centred on the camera; show only the sets a shot needs */
export function worldFrame(f, sets) {
  sky.position.copy(camera.position);
  for (const [k, g] of Object.entries(SETS)) g.visible = sets.includes(k);
  
}
