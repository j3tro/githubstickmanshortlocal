// Lubang island, 1944-1974: JUNGLE (dense rainforest, hideout, clearing, x=0), HQ (1944 army briefing room, x=400),
// ISLAND (aerial: island in the sea, plane, x=800), FARM (rice paddies + nipa huts, x=1200), SHOP (Tokyo bookshop 1974, x=-400),
// BOARD (cards wall, x=1600). Vegetation uses alpha-cut leaf textures with proper shadow + aux (ink/AO) masks.
import * as THREE from "three";
import { scene } from "./main.js";
import { M, box, tbox, cyl, plane, hill, SETS, SPOTS, U, signTex } from "./world.js";
import { ctex, rep, rng, planksHD, stoneHD, roofHD } from "./paint.js";
import { untone, twoTone } from "./shade.js";

const basicTex = (tex, col = "#ffffff") => new THREE.MeshBasicMaterial({ map: tex, color: untone(col), fog: true });
const winMat = (c = "#fff4d0", k = 1.0) => new THREE.MeshBasicMaterial({ color: untone(c).multiplyScalar(k) });

// ---------- textures ----------
const soil = () => ctex("jungleSoil", 1024, 1024, (g, r) => {
  g.fillStyle = "#5a4a30"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9000; i++) { const c = r(); g.fillStyle = c < 0.35 ? "rgba(70,95,40,0.5)" : c < 0.6 ? "rgba(110,85,50,0.45)" : c < 0.8 ? "rgba(40,30,20,0.45)" : "rgba(140,120,70,0.35)"; g.beginPath(); g.ellipse(U(r, 0, 1024), U(r, 0, 1024), U(r, 2, 9), U(r, 1, 5), U(r, 0, 3), 0, 7); g.fill(); }
  for (let i = 0; i < 1800; i++) { g.strokeStyle = r() > 0.5 ? "rgba(90,130,50,0.55)" : "rgba(60,95,35,0.55)"; g.lineWidth = 2; const x = U(r, 0, 1024), y = U(r, 0, 1024); g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -4, 4), y - U(r, 6, 16)); g.stroke(); }
});
const sand = () => ctex("beachSand", 512, 512, (g, r) => { g.fillStyle = "#d8c49a"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "240,225,190" : "170,150,110"},0.35)`; g.fillRect(U(r, 0, 512), U(r, 0, 512), 2, 2); } });
const bark = () => ctex("palmBark", 128, 512, (g, r) => { g.fillStyle = "#7a6248"; g.fillRect(0, 0, 128, 512); for (let y = 0; y < 512; y += 18) { g.fillStyle = "rgba(50,38,28,0.55)"; g.fillRect(0, y, 128, 4); g.fillStyle = "rgba(160,135,100,0.25)"; g.fillRect(0, y + 5, 128, 3); } for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(40,30,20,0.25)"; g.fillRect(U(r, 0, 128), U(r, 0, 512), 2, U(r, 4, 14)); } });
// alpha textures (transparent background)
const frondTex = () => ctex("palmFrond", 256, 1024, (g, r) => {
  g.clearRect(0, 0, 256, 1024); g.strokeStyle = "#4a5a22"; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 1024); g.quadraticCurveTo(140, 500, 128, 0); g.stroke();
  for (let i = 0; i < 46; i++) { const y = 1000 - i * 21, w = 118 * Math.sin(Math.PI * (i / 46) * 0.95 + 0.1); for (const s of [-1, 1]) { const c = ["#3d6b2a", "#4a7a30", "#35602a", "#56873a"][(i + (s > 0 ? 1 : 0)) % 4]; g.fillStyle = c; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * w * 0.6, y - 6, 128 + s * w, y - 34); g.quadraticCurveTo(128 + s * w * 0.5, y - 10, 128, y - 9); g.fill(); } }
});
const leafClusterTex = (key, cols) => ctex("leafCluster" + key, 512, 512, (g, r) => {
  g.clearRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { const a = U(r, 0, 6.283), d = Math.sqrt(r()) * 200, x = 256 + Math.cos(a) * d, y = 280 + Math.sin(a) * d * 0.8; const L = U(r, 50, 95), W = L * U(r, 0.35, 0.5), rot = a + U(r, -0.6, 0.6);
    g.save(); g.translate(x, y); g.rotate(rot); const c = cols[Math.floor(r() * cols.length)]; const gr = g.createLinearGradient(0, -W, 0, W); gr.addColorStop(0, c); gr.addColorStop(1, "rgba(20,40,15,1)"); g.fillStyle = gr;
    g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -W, L / 2, 0); g.quadraticCurveTo(0, W, -L / 2, 0); g.fill(); g.strokeStyle = "rgba(170,200,110,0.4)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke(); g.restore(); }
});
const fernTex = () => ctex("fern", 512, 512, (g, r) => {
  g.clearRect(0, 0, 512, 512);
  for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.32; g.save(); g.translate(256, 500); g.rotate(a + Math.PI / 2);
    g.strokeStyle = "#3a5a22"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(30, -220, 0, -440); g.stroke();
    for (let i = 4; i < 40; i++) { const t = i / 40, y = -t * 440, x = 30 * Math.sin(t * Math.PI) * (1 - t), w = 46 * Math.sin(t * Math.PI); for (const s of [-1, 1]) { g.fillStyle = ["#4a7a30", "#5a8a38", "#3d6b2a"][(i + k) % 3]; g.beginPath(); g.ellipse(x + s * w * 0.55, y, w * 0.55, 6, s * 0.4, 0, 7); g.fill(); } }
    g.restore(); }
});
const hutWall = () => ctex("nipaWall", 256, 256, (g, r) => { g.fillStyle = "#b8955a"; g.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 8) { g.fillStyle = r() > 0.5 ? "rgba(90,65,35,0.35)" : "rgba(220,195,140,0.3)"; g.fillRect(x, 0, 3, 256); } for (let y = 0; y < 256; y += 32) { g.fillStyle = "rgba(70,50,25,0.5)"; g.fillRect(0, y, 256, 3); } });
const thatch = () => ctex("nipaThatch", 512, 256, (g, r) => { g.fillStyle = "#9a8048"; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 2000; i++) { const x = U(r, 0, 512), y = U(r, 0, 256); g.strokeStyle = r() > 0.5 ? "rgba(200,170,100,0.55)" : "rgba(80,60,30,0.45)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -3, 3), y + U(r, 10, 28)); g.stroke(); } });

// alpha-cut foliage material: lit + shadows + aux pass that respects the alpha (no quad-shaped ink / AO)
const leafAuxCache = new Map();
function leafAux(map) {
  if (leafAuxCache.has(map)) return leafAuxCache.get(map);
  const m = new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; mat4 im = mat4(1.0);
      #ifdef USE_INSTANCING
      im = instanceMatrix;
      #endif
      vN = normalize(normalMatrix * mat3(im) * normal); gl_Position = projectionMatrix * modelViewMatrix * im * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec3 vN; void main(){ if (texture2D(map, vUv).a < 0.5) discard; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); }` });
  leafAuxCache.set(map, m); return m;
}
const leafMats = new Map();
function leafMat(map, tint = "#ffffff") {
  const k = map.uuid + tint; if (leafMats.has(k)) return leafMats.get(k);
  const m = twoTone(new THREE.MeshLambertMaterial({ map, color: tint, alphaTest: 0.5, side: THREE.DoubleSide }), 0.6);
  const depth = new THREE.MeshDepthMaterial({ map, alphaTest: 0.5, depthPacking: THREE.RGBADepthPacking });
  const r = { m, depth, aux: leafAux(map) }; leafMats.set(k, r); return r;
}
function foliageMesh(geo, map, tint, count) {
  const L = leafMat(map, tint); const im = new THREE.InstancedMesh(geo, L.m, count);
  im.castShadow = true; im.receiveShadow = true; im.customDepthMaterial = L.depth; im.userData.maskMat = L.aux; return im;
}
const _o = new THREE.Object3D();
// scatter instanced quads (bushes / ferns) over an area, skipping a keep-clear list of [x,z,r]
function scatter(G, map, tint, n, area, size, clear = [], seed = 1, tilt = 0.25) {
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
  const im = foliageMesh(geo, map, tint, n * 2); const r = rng(seed); let k = 0;
  for (let i = 0; i < n; i++) {
    let x, z, tries = 0; do { x = U(r, area[0], area[1]); z = U(r, area[2], area[3]); tries++; } while (tries < 20 && clear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr));
    const s = U(r, size[0], size[1]), ry = U(r, 0, Math.PI);
    for (let j = 0; j < 2; j++) { _o.position.set(x, -0.05, z); _o.rotation.set(U(r, -tilt, tilt), ry + j * Math.PI / 2, 0); _o.scale.set(s * U(r, 0.9, 1.3), s, s); _o.updateMatrix(); im.setMatrixAt(k++, _o.matrix); }
  }
  im.count = k; G.add(im); return im;
}
// a curved coconut palm
function palm(G, x, z, h = 8, seed = 1, fronds) {
  const r = rng(seed * 7 + 3), T = new THREE.Group(); T.position.set(x, 0, z); G.add(T);
  const lean = U(r, -0.25, 0.25), dir = U(r, 0, 6.283); let px = 0, py = 0, pz = 0;
  const seg = 7, bm = M("#7a6248", rep(bark(), 1, 2), "barkm");
  for (let i = 0; i < seg; i++) { const t = (i + 1) / seg, nx = Math.cos(dir) * lean * h * t * t, nz = Math.sin(dir) * lean * h * t * t, ny = h * t;
    const len = Math.hypot(nx - px, ny - py, nz - pz), c = new THREE.Mesh(new THREE.CylinderGeometry(0.17 - 0.06 * t, 0.2 - 0.06 * t, len, 10), bm);
    c.position.set((px + nx) / 2, (py + ny) / 2, (pz + nz) / 2); c.lookAt(nx, ny, nz); c.rotateX(Math.PI / 2); c.castShadow = c.receiveShadow = true; T.add(c); px = nx; py = ny; pz = nz; }
  const crown = new THREE.Group(); crown.position.set(px, py, pz); T.add(crown);
  for (let i = 0; i < 3; i++) { const cn = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), M("#5a4a28")); cn.position.set(Math.cos(i * 2.1) * 0.18, -0.2, Math.sin(i * 2.1) * 0.18); crown.add(cn); }
  const geo = new THREE.PlaneGeometry(1.1, 3.6, 1, 6); geo.translate(0, 1.8, 0); const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const yy = pos.getY(i); pos.setZ(i, -0.09 * yy * yy); } geo.computeVertexNormals();
  const L = leafMat(fronds); const n = 11;
  for (let i = 0; i < n; i++) { const f = new THREE.Mesh(geo, L.m); f.customDepthMaterial = L.depth; f.userData.maskMat = L.aux; f.castShadow = true; f.receiveShadow = true; f.rotation.set(0, (i / n) * 6.283 + U(r, -0.2, 0.2), 0); f.rotateX(-U(r, 0.55, 1.05)); crown.add(f); }
  return T;
}
function nipaHut(G, x, z, rot = 0) {
  const H = new THREE.Group(); H.position.set(x, 0, z); H.rotation.y = rot; G.add(H);
  for (const [px, pz] of [[-1.3, -1.1], [1.3, -1.1], [-1.3, 1.1], [1.3, 1.1]]) cyl(0.07, 0.08, 1.0, M("#6a5232"), px, 0, pz, H, 6);
  tbox(2.8, 0.1, 2.4, M("#8a6a40", planksHD()), 1, 0, 1.0, 0, H); tbox(2.8, 1.6, 2.4, M("#b8955a", rep(hutWall(), 2, 1), "nipawallm"), 2, 0, 1.1, 0, H);
  const rf = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.8, 4), M("#9a8048", rep(thatch(), 2, 1), "nipathatchm")); rf.rotation.y = Math.PI / 4; rf.position.set(0, 3.6, 0); rf.castShadow = rf.receiveShadow = true; H.add(rf);
  const dr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.2), winMat("#2a2018")); dr.position.set(0, 1.7, 1.21); H.add(dr);
  return H;
}

function buildJungle() {
  const G = new THREE.Group(); SETS.jungle = G; scene.add(G);
  const ground = plane(400, 400, M("#5a4a30", rep(soil(), 70, 70), "soilm"), G); ground.rotation.x = -Math.PI / 2;
  const fronds = frondTex(), bushA = leafClusterTex("A", ["#3d6b2a", "#4a7a30", "#2f5a22", "#5a8a38"]), bushB = leafClusterTex("B", ["#56873a", "#6a9a40", "#3d6b2a"]), fern = fernTex();
  SPOTS.fronds = fronds;
  // keep the shooting areas clear: hideout clearing (0,0), path (x=0 strip), meeting clearing (0,-14), ceremony (6,10)
  const clear = [[0, 0, 3.2], [0, -14, 3.8], [6, 10, 3.4], [0, -10.5, 3.0], [-0.6, -7, 3.4], [0, -3.4, 2.6], [0, 2.6, 2.8], [0, 5, 3.2], [0, 7.5, 3.2], [0.5, 9.5, 2.8], [3, 9, 2.6], [-1, 4.5, 3.0]];
  const r = rng(11);
  for (let i = 0; i < 70; i++) { let x, z, t = 0; do { x = U(r, -40, 40); z = U(r, -60, 30); t++; } while (t < 30 && clear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + 1.5)); palm(G, x, z, U(r, 6, 11), i + 1, fronds); }
  scatter(G, bushA, "#ffffff", 520, [-40, 40, -60, 30], [1.4, 3.2], clear, 21);
  scatter(G, bushB, "#e8ffe0", 360, [-40, 40, -60, 30], [0.9, 2.0], clear, 22);
  scatter(G, fern, "#ffffff", 600, [-30, 30, -50, 25], [0.6, 1.3], clear.map(([a, b, c]) => [a, b, c * 0.7]), 23, 0.1);
  // banana plants at the clearing edge
  const banL = leafMat(leafClusterTex("Ban", ["#5a9a3a", "#6aaa40", "#4a8a30"]));
  [[3.4, -1.5], [-3.6, 1.2], [3.8, -15.5], [-3.2, -12]].forEach(([x, z], i) => { cyl(0.12, 0.18, 2.2, M("#7a8a4a"), x, 0, z, G, 8); for (let k = 0; k < 6; k++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.4), banL.m); q.customDepthMaterial = banL.depth; q.userData.maskMat = banL.aux; q.castShadow = true; q.position.set(x, 2.6, z); q.rotation.set(0, k * 1.05 + i, 0); q.rotateX(-0.9); q.translateY(0.9); G.add(q); } });
  // hideout: lean-to of poles + palm thatch
  const Hd = new THREE.Group(); Hd.position.set(-1.2, 0, -1.6); G.add(Hd);
  for (const x of [-1.2, 1.2]) { cyl(0.05, 0.06, 1.9, M("#6a5232"), x, 0, 0.9, Hd, 6); }
  const roofL = leafMat(fronds); for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 2.6), roofL.m); q.customDepthMaterial = roofL.depth; q.userData.maskMat = roofL.aux; q.castShadow = true; q.position.set(-1.1 + i * 0.44, 1.35, 0.0); q.rotation.x = -1.0; Hd.add(q); }
  tbox(1.6, 0.12, 0.8, M("#6a5232", planksHD()), 1, 0, 0.0, -0.1, Hd);
  // campfire (flame meshes toggled by story)
  const fire = new THREE.Group(); fire.position.set(0.9, 0, 0.6); G.add(fire); SPOTS.fire = fire;
  for (let i = 0; i < 5; i++) { const s = cyl(0.04, 0.05, 0.6, M("#4a3420"), 0, 0.05, 0, fire, 6); s.rotation.set(Math.PI / 2, i * 1.26, 0); s.position.y = 0.08; }
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.62, 0.16) })); fl.position.y = 0.22; fl.userData.noAux = true; fire.add(fl); SPOTS.flame = fl;
  const fpl = new THREE.PointLight(0xff9a50, 0, 7, 1.6); fpl.position.set(0, 0.6, 0); fire.add(fpl); SPOTS.fireLight = fpl;
  // a beach strip far south (z=+40) for the lonely sea shots
  const beach = plane(400, 30, M("#d8c49a", rep(sand(), 60, 6), "sandm"), G); beach.rotation.x = -Math.PI / 2; beach.position.set(0, 0.02, 45);
  const sea = plane(600, 300, new THREE.MeshBasicMaterial({ color: untone("#3a6a8a"), fog: true }), G); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.04, 200);
  [[-60, -160, 90, "#2f5a2a"], [80, -180, 110, "#355f2c"], [0, -220, 140, "#2a5226"]].forEach(([x, z, rr, c]) => hill(G, x, z, rr, c, 0.4));
}
function buildHQ() {
  const G = new THREE.Group(); G.position.set(400, 0, 0); SETS.hq = G; scene.add(G);
  const wall = M("#b8a888", stoneHD("hqwall", ["#b8a888", "#ac9c7c", "#c4b494"], "#8a7a5a"), "hqwallm");
  tbox(9, 0.1, 9, M("#6a5232", rep(planksHD(), 3, 3), "hqfloor"), 2, 0, -0.1, 0, G);
  tbox(9, 3.4, 0.3, wall, 3, 0, 0, -4.5, G); tbox(0.3, 3.4, 9, wall, 3, -4.5, 0, 0, G); tbox(0.3, 3.4, 9, wall, 3, 4.5, 0, 0, G); tbox(9, 3.4, 0.3, wall, 3, 0, 0, 4.5, G); tbox(9, 0.2, 9, M("#d8ccb0"), 3, 0, 3.4, 0, G);
  // wall map of the Philippines
  const map = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.7), new THREE.MeshBasicMaterial({ color: untone("#bdb8aa"), fog: true, map: ctex("phMap", 512, 360, (g, r) => { g.fillStyle = "#c8d8e0"; g.fillRect(0, 0, 512, 360); g.fillStyle = "#c8b888"; for (const [x, y, w, h] of [[200, 30, 70, 120], [230, 150, 50, 60], [260, 210, 90, 60], [300, 270, 110, 70], [160, 180, 30, 30]]) { g.beginPath(); g.ellipse(x, y + h / 2, w / 2, h / 2, 0.3, 0, 7); g.fill(); } g.fillStyle = "#c0392f"; g.beginPath(); g.arc(178, 196, 7, 0, 7); g.fill(); g.fillStyle = "#2a2230"; g.font = "bold 22px Georgia"; g.fillText("LUBANG", 108, 230); g.strokeStyle = "#6a5232"; g.lineWidth = 14; g.strokeRect(0, 0, 512, 360); }) })); map.position.set(-0.8, 2.0, -4.33); G.add(map);
  tbox(2.2, 0.8, 1.2, M("#5a4028", planksHD()), 1, 0.6, 0, -2.4, G);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.3, 0.9) })); lamp.position.set(0.6, 2.9, -2.4); lamp.userData.noAux = true; G.add(lamp);
  const pl = new THREE.PointLight(0xffd9a0, 5, 8, 1.6); pl.position.set(0.6, 2.7, -2.0); G.add(pl);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), winMat("#c8d0d4", 0.9)); win.position.set(2.6, 2.0, -4.33); G.add(win);
}
function buildIsland() {
  const G = new THREE.Group(); G.position.set(800, 0, 0); SETS.island = G; scene.add(G);
  const sea = plane(3000, 3000, M("#2f5f82", ctex("seaTex", 512, 512, (g, r) => { g.fillStyle = "#2f5f82"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { g.strokeStyle = r() > 0.5 ? "rgba(140,190,220,0.35)" : "rgba(20,50,80,0.35)"; g.lineWidth = 2; const x = U(r, 0, 512), y = U(r, 0, 512); g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, 6, 20), y); g.stroke(); } }), "seam"), G); sea.rotation.x = -Math.PI / 2; sea.material.map.repeat.set(120, 120); sea.material.map.wrapS = sea.material.map.wrapT = THREE.RepeatWrapping;
  // Lubang: lumpy green island with a sand ring
  const isl = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24), M("#2f5a2a", rep(soil(), 8, 8), "islandm")); isl.scale.set(1.6, 0.22, 1.0); isl.position.set(0, -3, 0);
  const p = isl.geometry.attributes.position, rr = rng(3); for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(p.getX(i) * 0.15) * Math.cos(p.getZ(i) * 0.11) + (rr() - 0.5) * 0.15) * 0.18; p.setY(i, p.getY(i) * k); } isl.geometry.computeVertexNormals(); isl.receiveShadow = true; G.add(isl);
  const ring = new THREE.Mesh(new THREE.RingGeometry(58, 64, 64), M("#d8c49a")); ring.rotation.x = -Math.PI / 2; ring.scale.set(1.6, 1.0, 1); ring.position.y = 0.05; G.add(ring);
  const tree = leafMat(leafClusterTex("Isl", ["#3d6b2a", "#4a7a30", "#35602a"]), "#c8e8a0");
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0); const im = new THREE.InstancedMesh(geo, tree.m, 1600); im.userData.maskMat = tree.aux; im.castShadow = true; im.customDepthMaterial = tree.depth;
  const r = rng(5); let k = 0; for (let i = 0; i < 800; i++) { const a = U(r, 0, 6.283), d = Math.sqrt(r()) * 52, x = Math.cos(a) * d * 1.6, z = Math.sin(a) * d, y = 10 * (1 - (d / 60) ** 2) - 0.5; const s = U(r, 4, 8); for (let j = 0; j < 2; j++) { _o.position.set(x, y, z); _o.rotation.set(0, U(r, 0, 3) + j * 1.57, 0); _o.scale.set(s, s, s); _o.updateMatrix(); im.setMatrixAt(k++, _o.matrix); } } im.count = k; G.add(im);
  // the plane (WW2 / later a small aircraft) — posed by story
  const P0 = new THREE.Group(); G.add(P0); SPOTS.plane = P0; const pm = M("#7a7e78");
  const body = cyl(0.6, 0.35, 7, pm, 0, 0, 0, P0, 12); body.rotation.x = Math.PI / 2; body.position.set(0, 0, 0);
  tbox(14, 0.18, 1.8, pm, 2, 0, 0.1, -0.5, P0); tbox(4, 0.12, 1.0, pm, 2, 0, 0.2, 3.0, P0); tbox(0.12, 1.4, 1.0, pm, 2, 0, 0.2, 3.2, P0);
  for (const x of [-3.5, 3.5]) { const e = cyl(0.35, 0.35, 1.2, M("#4a4e48"), x, -0.2, -1.4, P0, 10); e.rotation.x = Math.PI / 2; }
}
function buildFarm() {
  const G = new THREE.Group(); G.position.set(1200, 0, 0); SETS.farm = G; scene.add(G);
  const ground = plane(400, 400, M("#5a4a30", rep(soil(), 60, 60)), G); ground.rotation.x = -Math.PI / 2;
  // rice paddies: shallow water + rows of seedlings
  const water = M("#6a8a7a", ctex("paddyWater", 256, 256, (g, r) => { g.fillStyle = "#6a8a8a"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(200,220,230,0.25)"; g.fillRect(U(r, 0, 256), U(r, 0, 256), U(r, 6, 20), 2); } }), "paddym");
  const seed = leafMat(fernTex(), "#c8ffb0");
  for (let p = 0; p < 6; p++) { const px = -10 + (p % 3) * 7, pz = -6 - Math.floor(p / 3) * 7; const w = plane(6.4, 6.4, water, G); w.rotation.x = -Math.PI / 2; w.position.set(px, 0.03, pz); tbox(6.8, 0.25, 0.3, M("#6a5232"), 1, px, 0, pz - 3.3, G); tbox(0.3, 0.25, 6.8, M("#6a5232"), 1, px - 3.3, 0, pz, G);
    const geo = new THREE.PlaneGeometry(0.4, 0.5); geo.translate(0, 0.25, 0); const im = new THREE.InstancedMesh(geo, seed.m, 200); im.userData.maskMat = seed.aux; let k = 0; for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) for (let j = 0; j < 2; j++) { _o.position.set(px - 2.8 + a * 0.62, 0.02, pz - 2.8 + b * 0.62); _o.rotation.set(0, j * 1.57, 0); _o.scale.setScalar(1); _o.updateMatrix(); im.setMatrixAt(k++, _o.matrix); } im.count = k; G.add(im); }
  nipaHut(G, 6, -3, -0.5); nipaHut(G, 9, -10, 0.3); SPOTS.ricehut = [1206, 0, -3];
  tbox(0.6, 0.5, 0.5, M("#c8b088"), 1, 4.6, 0, -1.2, G); SPOTS.riceSack = [1204.6, 0, -1.2];
  const fronds = SPOTS.fronds || frondTex(); [[14, -2], [-16, 0], [12, -18], [-4, -22], [18, -12]].forEach(([x, z], i) => palm(G, x, z, 8 + i % 3, 40 + i, fronds));
  [[-90, -140, 80, "#2f5a2a"], [100, -150, 90, "#355f2c"]].forEach(([x, z, rr, c]) => hill(G, x, z, rr, c, 0.4));
}
function buildShop() {
  const G = new THREE.Group(); G.position.set(-400, 0, 0); SETS.shop = G; scene.add(G);
  const wall = M("#d8ccb0", null, "shopwall");
  tbox(8, 0.1, 8, M("#7a5a3a", rep(planksHD(), 3, 3), "shopfloor"), 2, 0, -0.1, 0, G);
  tbox(8, 3.2, 0.3, wall, 3, 0, 0, -4, G); tbox(0.3, 3.2, 8, wall, 3, -4, 0, 0, G); tbox(0.3, 3.2, 8, wall, 3, 4, 0, 0, G); tbox(8, 3.2, 0.3, wall, 3, 0, 0, 4, G); tbox(8, 0.2, 8, M("#e8e2d4"), 3, 0, 3.2, 0, G);
  const r = rng(77); const cols = ["#8a3a2a", "#2a4a6a", "#3a6a3a", "#c8a050", "#5a3a5a", "#d8d0c0", "#6a4a2a"];
  for (const sx of [-1, 1]) for (let s = 0; s < 5; s++) { tbox(0.4, 0.04, 6, M("#5a4028"), 1, sx * 3.6, 0.3 + s * 0.55, 0, G); let z = -2.9; while (z < 2.9) { const w = U(r, 0.05, 0.1), h = U(r, 0.3, 0.46); box(0.28, h, w, M(cols[Math.floor(r() * cols.length)]), sx * 3.62, 0.34 + s * 0.55, z, G, false); z += w + 0.01; } }
  for (let s = 0; s < 5; s++) { tbox(6, 0.04, 0.4, M("#5a4028"), 1, 0, 0.3 + s * 0.55, -3.6, G); let x = -2.9; while (x < 2.9) { const w = U(r, 0.05, 0.1), h = U(r, 0.3, 0.46); box(w, h, 0.28, M(cols[Math.floor(r() * cols.length)]), x, 0.34 + s * 0.55, -3.62, G, false); x += w + 0.01; } }
  tbox(2.0, 0.9, 0.7, M("#6a4a2a", planksHD()), 1, 0, 0, -0.6, G);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.3, 1.0) })); lamp.position.set(0, 2.9, -0.6); lamp.userData.noAux = true; G.add(lamp);
  const pl = new THREE.PointLight(0xffe0b0, 5, 8, 1.6); pl.position.set(0, 2.6, -0.4); G.add(pl);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), basicTex(signTex("TANIGUCHI BOOKS", "#2a3a5a", "#f2e6c8", 1024, 230))); sg.position.set(0, 2.75, -3.82); G.add(sg);
}
function buildBoard() {
  const G = new THREE.Group(); G.position.set(1600, 0, 0); SETS.board = G; scene.add(G);
  tbox(10, 0.1, 10, M("#6a5a46", rep(planksHD(), 3, 3), "boardfloor"), 2, 0, -0.1, 0, G);
  tbox(10, 5, 0.3, M("#4a4038", planksHD(), "boardwall"), 3, 0, 0, -4, G);
  const pl = new THREE.PointLight(0xffe8c8, 8, 10, 1.4); pl.position.set(0, 4, -1); G.add(pl);
}

export function buildSets() { buildJungle(); buildHQ(); buildIsland(); buildFarm(); buildShop(); buildBoard(); }
