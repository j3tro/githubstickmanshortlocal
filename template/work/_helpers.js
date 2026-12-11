let blobUsed = 0;
const life = (f, seed, extra = {}) => { const i = idle(f, seed); const lid = Math.max(blinkAt(f, seed), extra.lid || 0); return { bob: i.bob, look: [i.look, 0], ...extra, lean: i.sway * 40 + (extra.lean || 0), lid }; };
const blob = (pos, r = 0.45) => { const m = blobPool[blobUsed++]; if (!m) return; m.visible = true; m.position.set(pos[0], (pos[1] || 0) + 0.025, pos[2]); m.scale.set(r * 1.6, r, 1); };
const actor = (name, pos, state, facing = 1, shadow = 0.45) => { P[name].set(pos, state, facing); if (shadow) blob(pos, shadow); return P[name]; };
const crowdA = (k, pos, state, facing = 1, shadow = 0.4) => { const c = take(k); c.set(pos, state, facing); if (shadow) blob(pos, shadow); return c; };
const bub = (pos, lines, f, f0, sc = 0.7, x = {}) => { if (f < f0) return; take("bub").set(pos, { lines, ...x }, 1, lerp(0.2, sc, backOut(inv(f0, f0 + 10, f)))); };
const pop = (f, f0, a = 0.2, b = 1) => lerp(a, b, backOut(inv(f0, f0 + 12, f)));
const snowfall = (c, ext, f, n = 80) => { for (let i = 0; i < n; i++) { const y = c[1] + ext[1] * (0.5 - (((hash(i * 3.7) + f * 0.006 * (0.6 + hash(i))) % 1))); take("snow").set([c[0] + (hash(i * 1.3) - 0.5) * ext[0] + Math.sin(f / 30 + i) * 0.2, y, c[2] + (hash(i * 5.1) - 0.5) * ext[2]], {}, 1, 0.6 + hash(i * 9) * 0.8); } };
const dizzy = (c, f) => { for (let i = 0; i < 3; i++) { const a = f / 8 + i * 2.09; take("star").set([c[0] + Math.cos(a) * 0.3, c[1] + Math.sin(a * 2) * 0.05, c[2] + Math.sin(a) * 0.3], {}, 1, 1); } };
const _pv = new THREE.Vector3();
const lightUV = (w) => { _pv.set(...w).project(camera); return { uv: [(_pv.x + 1) / 2, (_pv.y + 1) / 2], front: _pv.z < 1 }; };

