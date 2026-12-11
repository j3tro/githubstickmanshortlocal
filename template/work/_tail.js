const _fwd = new THREE.Vector3(), _right = new THREE.Vector3(), _up = new THREE.Vector3();
export async function build() {
  buildWorld(); buildSets(); make();
  for (const k of ["board"]) SETS[k].traverse((m) => { if (!m.isMesh || !m.geometry) return; m.geometry.computeBoundingBox(); const s = new THREE.Vector3(); m.geometry.boundingBox.getSize(s); if (Math.max(s.x, s.y, s.z) > 5.5) m.castShadow = false; });
}
const resetProps = () => { for (const q of SEA.floats) { q.sink = 0; q.tilt = 0; q.x = q.x0; q.z = q.z0; } for (const fr of FIRE.list) fr.on = 0; if (SPOTS.river) { SPOTS.river.scale.y = 0.01; } if (SPOTS.dung) SPOTS.dung.scale.set(1, 1, 1); };
let LAST = null;
export function update(f) {
  const fr = f; f = Math.max(0, Math.min(TOTAL - 1, Math.round(f)));
  const clearAll = () => { for (const c of ALL) c.hide(); for (const m of blobPool) m.visible = false; blobUsed = 0; for (const k in pools) used[k] = 0; resetProps(); };
  clearAll();
  let shotLight = null;
  const shot = PREV ? SHOTS.filter((s) => s.b < f).pop() : (SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1]);
  let sets = shot.sets;
  worldFrame(f, sets);
  let r = shot.fn(f);
  let cam = r.cam;
  if (MOVES_ON && !PREV) {
    const mv = MOVES.find(([t, d]) => fr >= t - d / 2 && fr < t + d / 2);
    if (mv) {
      const [t, d, kind] = mv, k = (fr - (t - d / 2)) / d, idx = SHOTS.findIndex((s) => s.a === t);
      const A = SHOTS[idx - 1], B2 = SHOTS[idx];
      const ca = A.fn(Math.round(t - d / 2)).cam; clearAll(); const cb = B2.fn(Math.round(t + d / 2)).cam; clearAll();
      const side = fr < t ? A : B2; sets = side.sets; worldFrame(f, sets); r = side.fn(Math.round(Math.min(Math.max(f, side.a), side.b))); shotLight = side.light;
      const S5 = (x) => (Math.tanh(5 * (x - 0.5)) / Math.tanh(2.5) + 1) / 2;
      const L3 = (p, q, e) => [lerp(p[0], q[0], e), lerp(p[1], q[1], e), lerp(p[2], q[2], e)];
      if (kind === "push") {
        const c0 = fr < t ? ca : cb, u = fr < t ? easeIn(k * 2) : 1 - easeOut(k * 2 - 1);
        cam = { pos: L3(c0.pos, c0.look, 0.92 * u), look: c0.look, fov: c0.fov + 14 * u, roll: (fr < t ? 1 : -1) * 8 * u };
      } else {
        const e = S5(k), dist = Math.hypot(cb.pos[0] - ca.pos[0], cb.pos[2] - ca.pos[2]);
        const pos = L3(ca.pos, cb.pos, e); pos[1] += Math.sin(Math.PI * k) * Math.min(8, dist * 0.12);
        cam = { pos, look: L3(ca.look, cb.look, e), fov: lerp(ca.fov, cb.fov, e) + Math.sin(Math.PI * k) * 10, roll: Math.sin(Math.PI * k) * 6 };
      }
    }
  }
  cam = handheld(cam, fr, THUMB ? 0 : (r.hand ?? 0.8));
  if (THUMB) { if (THUMB.cam) cam = THUMB.cam; if (THUMB.noCards) { for (const c of ALL) c.hide(); for (const m of blobPool) m.visible = false; } }
  seaFrame(f / 30, r.sea ?? 0.35); rainFrame(f / 30, r.rain || 0, r.wind ?? 0.6);
  if (SPOTS.wall) SPOTS.wall.visible = !!r.wall; if (SPOTS.landing) SPOTS.landing.visible = !!r.landing;
  for (const l of SPOTS.lanterns || []) l.visible = !!r.night; for (const l of SPOTS.beachFires || []) l.visible = !!r.night;
  camera.fov = cam.fov; camera.updateProjectionMatrix();
  camera.position.set(...cam.pos); camera.up.set(0, 1, 0); camera.lookAt(...cam.look);
  const sh = shakes(f, r.kicks || [], 0.022 * (r.kickAmp || 1));
  if (sh) { camera.getWorldDirection(_fwd); _right.crossVectors(_fwd, camera.up).normalize(); _up.crossVectors(_right, _fwd); camera.position.addScaledVector(_up, sh).addScaledVector(_right, sh * 0.5); }
  if (cam.roll) camera.rotateZ(cam.roll * D2R);
  camera.updateMatrixWorld();
  worldFrame(f, sets); // re-centre the sky dome on the NEW camera position (else a jump to a far set renders a black sky)
  fireFrame(f / 30, { wind: [r.wind ?? 1.0, 0], embers: (r.fx && r.fx.embers) || 0 });
  applyLight(shotLight || shot.light, cam.look, { shadowR: r.shadowR || (sets.includes("board") ? 12 : sets.includes("field") ? 24 : 14) });
  // softer, more natural shading than the usual toon two-tone
  TONE.uLambert.value = 0.85; TONE.uTerm.value = 0.6; TONE.uSideK.value = 0.78;
  view.focus = r.dof[0] || 1; view.coc = r.dof[1] || 0; view.flash = THUMB ? 0 : (r.flash || 0);
  // light fx kept subtle: tiny bloom, faint canopy shafts, no flares / leaks
  const fx = r.fx || {};
  view.bloom = fx.bloom ?? 0.15; view.rays = fx.rays || 0; view.flare = 0; view.leak = 0; view.time = f / 30;
  view.sunCol = fx.sunCol || [1.0, 0.92, 0.78]; view.ao = 0.55; view.grain = 0.022; view.split = 0.5; view.inkK = 0.6;
  if (fx.sunW) { const L = lightUV(fx.sunW); view.sun = L.uv; if (!L.front) view.rays = 0; }
  for (const c of ALL) c.sync(cardTint);
  keepInFrame(ALL); LAST = r;
}
export const overflowReport = (f) => OFR(ALL, f, { close: !!(LAST && LAST.qaClose) });
window.SHOTLIST = () => SHOTS.map((s) => ({ a: s.a, b: s.b }));
