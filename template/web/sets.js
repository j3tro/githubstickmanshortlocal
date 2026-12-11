// Napoleon's rabbit hunt 1807: FIELD (meadow at x=0 — cages in a row at z=-4, Napoleon's mark at z=+2, carriage at x=+5 z=+9,
// chateau backdrop at z=-70, woods around), BOARD (map / treaty wall, x=1200).
import * as THREE from "three";
import { scene } from "./main.js";
import { M, box, tbox, cyl, plane, SETS, SPOTS, U, signTex } from "./world.js";
import { ctex, rep, rng, planksHD, stoneHD, roofHD } from "./paint.js";
import { makeRain } from "./sea.js";

const meadow = () => ctex("meadow", 512, 512, (g, r) => { g.fillStyle = "#6a8a48"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5000; i++) { g.strokeStyle = r() > 0.5 ? "rgba(140,170,90,0.5)" : "rgba(60,90,40,0.45)"; g.lineWidth = 2; const x = U(r, 0, 512), y = U(r, 0, 512); g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -3, 3), y - U(r, 5, 13)); g.stroke(); } for (let i = 0; i < 60; i++) { g.fillStyle = r() > 0.5 ? "#e8e0a0" : "#c8a0d0"; g.fillRect(U(r, 0, 512), U(r, 0, 512), 3, 3); } });
function tree(G, x, z, s = 1, seed = 1) { const r = rng(seed); cyl(0.18 * s, 0.26 * s, 2.6 * s, M("#5a4030"), x, 0, z, G, 8); const cols = ["#3e6a36", "#4a7a3a", "#36602e"]; for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(U(r, 1.2, 1.7) * s, 10, 8), M(cols[(k + seed) % 3])); c.position.set(x + U(r, -0.9, 0.9) * s, (3.0 + U(r, 0, 1.4)) * s, z + U(r, -0.9, 0.9) * s); c.castShadow = c.receiveShadow = true; G.add(c); } }
function cage(G, x, z, i) {
  const C = new THREE.Group(); C.position.set(x, 0, z); G.add(C);
  const wood = M("#8a6a44", planksHD(), "cagewood");
  tbox(1.2, 0.08, 0.9, wood, 1, 0, 0, 0, C); tbox(1.2, 0.06, 0.9, wood, 1, 0, 0.7, 0, C);
  for (const sx of [-0.58, 0.58]) for (const sz of [-0.42, 0.42]) box(0.06, 0.72, 0.06, wood, sx, 0, sz, C);
  for (let k = -4; k <= 4; k++) { box(0.025, 0.66, 0.025, M("#5a4a3a"), k * 0.13, 0.06, -0.42, C); }
  // front door (hinged at the top, story swings it up)
  const D = new THREE.Group(); D.position.set(0, 0.74, 0.44); C.add(D);
  for (let k = -4; k <= 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.66, 0.025), M("#5a4a3a")); b.position.set(k * 0.13, -0.36, 0); D.add(b); }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 0.04), wood); bar.position.y = -0.68; D.add(bar);
  return D;
}
function carriage(G, x, z, rot) {
  const C = new THREE.Group(); C.position.set(x, 0, z); C.rotation.y = rot; G.add(C);
  const body = M("#2a3a2a", null, "carbody"), gold = M("#c8a040");
  tbox(1.8, 1.5, 2.6, body, 1, 0, 0.7, 0, C); tbox(1.9, 0.12, 2.7, gold, 1, 0, 2.2, 0, C);
  for (const sx of [-0.91, 0.91]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.6), M("#d8e0e4")); w.position.set(sx, 1.65, 0.3); w.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; C.add(w); }
  for (const [wx, wz, r] of [[-1, -0.9, 0.55], [1, -0.9, 0.55], [-1, 1.0, 0.45], [1, 1.0, 0.45]]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 6, 18), M("#3a2a1e")); wh.rotation.y = Math.PI / 2; wh.position.set(wx, r, wz); wh.castShadow = true; C.add(wh); cyl(0.05, 0.05, r * 2, M("#3a2a1e"), wx, 0, wz, C, 6); }
  tbox(1.4, 0.12, 0.7, body, 1, 0, 1.3, 1.65, C);
  return C;
}
function chateau(G, x, z) {
  const H = new THREE.Group(); H.position.set(x, 0, z); G.add(H);
  const st = M("#d8cdb4", stoneHD("chat", ["#d8cdb4", "#cfc2a8", "#e2d8c2"], "#9a8e78"), "chatm");
  tbox(34, 12, 10, st, 3, 0, 0, 0, H); const rf = new THREE.Mesh(new THREE.BoxGeometry(35, 5, 10.5), M("#4a5468", roofHD("#4a5468"))); rf.position.y = 14.4; rf.scale.z = 1; H.add(rf);
  for (const sx of [-19, 19]) { tbox(7, 16, 9, st, 2, sx, 0, 0.5, H); const c = new THREE.Mesh(new THREE.ConeGeometry(5.4, 6, 4), M("#4a5468")); c.rotation.y = Math.PI / 4; c.position.set(sx, 19, 0.5); H.add(c); }
  for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.6), M("#3a4658")); w.position.set(-14 + i * 3.5, 3 + k * 5, 5.02); w.userData.noAux = true; H.add(w); }
}
function buildField() {
  const G = new THREE.Group(); SETS.field = G; scene.add(G);
  const ground = plane(600, 600, M("#6a8a48", rep(meadow(), 100, 100), "meadowm"), G); ground.rotation.x = -Math.PI / 2;
  chateau(G, 0, -75);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, r = 30 + (i % 3) * 6; tree(G, Math.cos(a) * r * 1.2, Math.sin(a) * r - 10, 1.3 + (i % 3) * 0.2, i + 3); }
  for (const [x, z, s] of [[-14, -18, 1.3], [-17, -10, 1.5], [15, -16, 1.4], [18, -6, 1.2], [-16, 4, 1.4], [16, 16, 1.5]]) tree(G, x, z, s, Math.abs(Math.round(x * z)));
  SPOTS.doors = []; for (let i = 0; i < 6; i++) SPOTS.doors.push(cage(G, -4.5 + i * 1.8, -4, i));
  SPOTS.carriage = carriage(G, 5.5, 9, -0.5);
  // hunting party tent + flag
  const tent = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.2, 8), M("#e8dcc0")); tent.position.set(-9, 1.6, 6); tent.castShadow = true; G.add(tent);
  cyl(0.05, 0.05, 6, M("#e8e2d4"), -9, 0, 3, G, 6); const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), new THREE.MeshBasicMaterial({ map: ctex("tricolore", 180, 110, (g) => { for (const [i, c] of [[0, "#2a3a8a"], [1, "#f2f0ea"], [2, "#c82a2a"]]) { g.fillStyle = c; g.fillRect(i * 60, 0, 60, 110); } }), side: THREE.DoubleSide })); fl.position.set(-8.1, 5.4, 3); G.add(fl);
}
function buildBoard() {
  const G = new THREE.Group(); G.position.set(1200, 0, 0); SETS.board = G; scene.add(G);
  tbox(10, 0.1, 10, M("#3a3028", rep(planksHD(), 3, 3), "boardfloor"), 2, 0, -0.1, 0, G);
  tbox(10, 5, 0.3, M("#4a3a2c", planksHD(), "boardwall"), 3, 0, 0, -4, G);
  const pl = new THREE.PointLight(0xffe8c8, 8, 10, 1.4); pl.position.set(0, 4, -1); G.add(pl);
}
export function buildSets() { buildField(); buildBoard(); makeRain(); }
