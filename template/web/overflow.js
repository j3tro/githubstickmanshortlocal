// Overflow / clipping QA for card shots (added Nov 2026, Ghost Army short).
// overflowReport(ALL, f) -> list of problems for the current frame (call right after update(f)):
//   edge   : a card's content box crosses the frame edge while partly on screen (labels: any side; characters: top/left/right only)
//   hidden : the card's content is mostly behind scenery (raycast camera -> sample points hits a mesh first)
//   clip   : part of the card is inside / behind scenery (1-2 of 5 sample points blocked)
//   overlap: a label card covers another label or a character's head
// Card fields used: c.box = [x0, y0, x1, y1] content rectangle in design units (default = stickman body), c.label = true for
// title/name/number cards, c.decor = true to skip effects (rings, flashes, puffs, masks), c.sole, c.h, c.name.  Cards drawn in 600x1000 design units, x centred on 300.
import * as THREE from "three";
import { scene, camera } from "./main.js";

const ray = new THREE.Raycaster(), _v = new THREE.Vector3(), _d = new THREE.Vector3();
const visibleChain = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
const blocking = (o) => o.isMesh && !o.userData.card && !o.userData.noAux && o.material && o.material.side !== THREE.BackSide && !o.material.transparent && visibleChain(o);
const STICK = [150, 60, 450, 985];

function corners(c) {
  const b = c.box || STICK, h = c.h, so = c.sole ?? 0.975;
  const L = (x, y) => new THREE.Vector3(((x - 300) / 1000) * h, ((500 - y) / 1000) * h + h * (so - 0.5), 0).applyMatrix4(c.mesh.matrixWorld);
  return { pts: [L(b[0], b[1]), L(b[2], b[1]), L(b[2], b[3]), L(b[0], b[3])], L, b };
}
function screenRect(pts) {
  let x0 = 9, y0 = 9, x1 = -9, y1 = -9, front = true;
  for (const p of pts) { _v.copy(p).project(camera); if (_v.z > 1) front = false; x0 = Math.min(x0, _v.x); x1 = Math.max(x1, _v.x); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y); }
  return { x0, y0, x1, y1, front };
}
export function overflowReport(ALL, f, opts = {}) {
  camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  const out = [], rects = [];
  const meshes = []; scene.traverse((o) => { if (blocking(o)) meshes.push(o); });
  // camera inside an object: rays from the lens in 6 directions all hit the same mesh's back faces within 6 m
  for (const o of meshes) { if (!o.geometry) continue; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); const s = new THREE.Vector3(); bb.getSize(s); if (Math.max(s.x, s.y, s.z) > 40) continue; if (bb.containsPoint(camera.position) && bb.distanceToPoint(camera.position) === 0) { const inset = bb.clone().expandByScalar(-0.05); if (inset.containsPoint(camera.position) && !(s.y < 0.3)) { out.push({ f, card: "CAMERA", kind: "inside", over: o.name || o.geometry.type, label: true }); break; } } }
  // lens blocked: something big within 2.5 m covers the centre of the frame
  if (!opts.close) { ray.setFromCamera(new THREE.Vector2(0, 0), camera); ray.far = 2.5; const hit = ray.intersectObjects(meshes, false)[0]; if (hit) out.push({ f, card: "CAMERA", kind: "blocked", over: hit.object.geometry.type, amount: +hit.distance.toFixed(2), label: true }); ray.far = Infinity; }
  for (const c of ALL) {
    if (!c.root.visible || !c.mesh || c.decor) continue;
    const { pts, L, b } = corners(c), r = screenRect(pts), nm = c.name || (c.draw && c.draw.name) || "card";
    if (!r.front) continue;
    const onScreen = r.x1 > -1 && r.x0 < 1 && r.y1 > -1 && r.y0 < 1; if (!onScreen) continue;
    rects.push({ c, r, nm });
    const M = 0.985, w = r.x1 - r.x0, hgt = r.y1 - r.y0;
    const cut = { left: Math.max(0, -M - r.x0) / w, right: Math.max(0, r.x1 - M) / w, top: Math.max(0, r.y1 - M) / hgt, bottom: Math.max(0, -M - r.y0) / hgt };
    for (const [side, k] of Object.entries(cut)) {
      if (k <= 0.02) continue;
      if (!c.label && (side === "bottom" || k < 0.12)) continue; // characters may be cut at the feet / slightly at the sides
      out.push({ f, card: nm, kind: "edge", side, amount: +k.toFixed(2), label: !!c.label });
    }
    // occlusion: centre + 4 inset points of the content box
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, ix = (b[2] - b[0]) * 0.3, iy = (b[3] - b[1]) * 0.3;
    const sample = [[cx, cy], [cx - ix, cy - iy], [cx + ix, cy - iy], [cx + ix, cy + iy], [cx - ix, cy + iy]];
    let blocked = 0;
    for (const [x, y] of sample) {
      const p = L(x, y); _d.copy(p).sub(camera.position); const dist = _d.length(); _d.normalize();
      ray.set(camera.position, _d); ray.far = dist - 0.06;
      if (ray.intersectObjects(meshes, false).length) blocked++;
    }
    if (blocked >= 3) out.push({ f, card: nm, kind: "hidden", blocked, label: !!c.label });
    else if (blocked > 0 && (c.label || blocked >= 2)) out.push({ f, card: nm, kind: "clip", blocked, label: !!c.label });
  }
  // labels covering labels / heads
  for (const a of rects) if (a.c.label) for (const q of rects) {
    if (q === a) continue;
    const r = q.c.label ? q.r : { x0: q.r.x0 + (q.r.x1 - q.r.x0) * 0.2, x1: q.r.x1 - (q.r.x1 - q.r.x0) * 0.2, y0: q.r.y1 - (q.r.y1 - q.r.y0) * 0.3, y1: q.r.y1 };
    const ox = Math.max(0, Math.min(a.r.x1, r.x1) - Math.max(a.r.x0, r.x0)), oy = Math.max(0, Math.min(a.r.y1, r.y1) - Math.max(a.r.y0, r.y0));
    const area = (r.x1 - r.x0) * (r.y1 - r.y0); if (area > 0 && (ox * oy) / area > 0.35 && a.c.mesh.position && a !== q) out.push({ f, card: a.nm, kind: "overlap", over: q.nm, amount: +((ox * oy) / area).toFixed(2), label: true });
  }
  return out;
}

/** Auto-fix at render time: every visible LABEL card that crosses the frame edge is shrunk to fit and slid back inside
 *  (along the camera's right/up axes). Call after the cards' sync(). Characters are never moved. */
const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3();
export function keepInFrame(ALL, margin = 0.94) {
  camera.updateMatrixWorld(); camera.matrixWorld.extractBasis(_r, _u, _f);
  const t = Math.tan((camera.fov * Math.PI) / 360);
  for (const c of ALL) {
    if (!c.label || !c.root.visible || !c.mesh) continue;
    for (let it = 0; it < 6; it++) {
      c.root.updateMatrixWorld(true);
      const r = screenRect(corners(c).pts); if (!r.front) break;
      const w = r.x1 - r.x0, hh = r.y1 - r.y0;
      if (w > 2 * margin || hh > 2 * margin) { c.root.scale.multiplyScalar(Math.min((2 * margin) / w, (2 * margin) / hh) * 0.98); continue; }
      let dx = 0, dy = 0;
      if (r.x1 > margin) dx = margin - r.x1; else if (r.x0 < -margin) dx = -margin - r.x0;
      if (r.y1 > margin) dy = margin - r.y1; else if (r.y0 < -margin) dy = -margin - r.y0;
      if (!dx && !dy) break;
      c.root.getWorldPosition(_v); const d = _v.sub(camera.position).dot(_f.clone().negate());
      c.root.position.addScaledVector(_r, dx * d * t * camera.aspect).addScaledVector(_u, dy * d * t);
    }
  }
}
