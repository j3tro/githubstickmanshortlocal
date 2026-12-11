// "The Soldier Who Fought 29 Years Too Long" — Hiroo Onoda on Lubang, 1944-1974. 36 shots, 2929 frames @ 30 fps.
// Look: more realistic — soft (low-contrast) shading, AO, film grain, split-tone grade, thin world ink, very light bloom, no flares.
import * as THREE from "three";
import { scene, camera, view } from "./main.js";
import * as C from "./cast.js";
import { Card, stickCard } from "./cast.js";
import { buildWorld, worldFrame, applyLight, SPOTS, SETS, cardTint, PRESETS } from "./world.js";
import { buildSets } from "./sets.js";
import { TONE } from "./shade.js";
import { clamp, lerp, inv, smooth, easeOut, easeIn, backOut, hash, walk, idle, blinkAt, shakes, glide } from "./motion.js";

export const TOTAL = 2929;
const D2R = Math.PI / 180;
const _Q = new URLSearchParams(location.search);
const THUMB = _Q.get("thumb") ? JSON.parse(_Q.get("thumb")) : null;
const MOVES_ON = _Q.get("moves") === "1", PREV = _Q.get("prev") === "1";
let MOVES = [[237, 14, "push"], [452, 14, "push"], [561, 12], [884, 14, "push"], [1047, 12], [1132, 12], [1191, 14, "push"], [1245, 12], [1451, 14, "push"], [1584, 12], [1688, 12], [1861, 12], [1943, 12], [2096, 12], [2251, 14, "push"], [2349, 14, "push"], [2464, 12], [2711, 14, "push"]];
export const setMoves = (m) => { MOVES = m; };
export const blurAt = (f) => MOVES_ON && MOVES.some(([t, d]) => f >= t - d / 2 - 1 && f < t + d / 2 + 1);

const G0 = { sat: 0.96, contrast: 1.06, lift: [0.01, 0.012, 0.012], gain: [1, 1, 1], exposure: 1 };
PRESETS.jungle = { ...PRESETS.day, az: 40, el: 58, lit: [1.5, 1.42, 1.18], shade: [0.34, 0.4, 0.34], lift: [0.03, 0.05, 0.03], card: [0.96, 0.98, 0.9], sky: ["#c8d8d0", "#b0c8c8", "#8ab0c4", "#6a98bc", "#4a80b0"], fog: "#8aa088", fogNear: 12, fogFar: 80, grade: { ...G0 } };
PRESETS.jungleDusk = { ...PRESETS.jungle, az: 10, el: 14, lit: [1.45, 1.0, 0.66], shade: [0.26, 0.26, 0.32], card: [0.98, 0.86, 0.74], sky: ["#e8b088", "#c8907a", "#8a7088", "#5a5a7a", "#3a4060"], fog: "#8a7a6a", grade: { ...G0, exposure: 0.98 } };
PRESETS.jungleNight = { ...PRESETS.night, lit: [0.55, 0.62, 0.85], shade: [0.1, 0.12, 0.2], lift: [0.02, 0.03, 0.05], card: [0.72, 0.78, 0.92], fog: "#1a2228", fogNear: 6, fogFar: 40, grade: { ...G0, exposure: 1.15, sat: 0.85 } };
PRESETS.rain = { ...PRESETS.jungle, el: 60, lit: [1.0, 1.05, 1.08], shade: [0.3, 0.34, 0.36], card: [0.86, 0.9, 0.92], sky: ["#9aa4a8", "#8a949a", "#7a868e", "#6a7880", "#5a6870"], fog: "#7a868a", fogNear: 6, fogFar: 45, grade: { ...G0, sat: 0.78, exposure: 0.95 } };
PRESETS.beachDusk = { ...PRESETS.jungleDusk, fogNear: 60, fogFar: 600 };
PRESETS.hq = { ...PRESETS.day, az: 200, el: 40, lit: [1.3, 1.15, 0.92], shade: [0.34, 0.3, 0.3], lift: [0.04, 0.035, 0.03], card: [0.98, 0.92, 0.84], fog: "#3a3028", fogNear: 30, fogFar: 90, grade: { ...G0, sat: 0.88 } };
PRESETS.shop = { ...PRESETS.hq, lit: [1.35, 1.25, 1.05], card: [1, 0.95, 0.88] };
PRESETS.aerial = { ...PRESETS.day, az: 60, el: 40, lit: [1.55, 1.5, 1.35], shade: [0.42, 0.46, 0.38], card: [1, 1, 0.96], fog: "#b0bcae", fogNear: 300, fogFar: 2200, grade: { ...G0 } };
PRESETS.farmNight = { ...PRESETS.jungleNight, fogNear: 10, fogFar: 80 };
PRESETS.board = { ...PRESETS.hq, lit: [1.3, 1.2, 1.0], card: [1, 0.96, 0.9] };

const ALL = [];
const add = (c) => { scene.add(c.root); c.hide(); ALL.push(c); return c; };
const P = {}, blobPool = [], pools = {}, used = {};
const pool = (k, n, mk) => { pools[k] = []; for (let i = 0; i < n; i++) pools[k].push(add(mk(i))); };
const DUMMY = { set() { return DUMMY; }, mesh: { rotation: {} }, root: { position: {} } };
const take = (k) => pools[k][used[k]++] || DUMMY;

// ---------- drawn cards ----------
const IMPACT = "Impact, 'Arial Black', sans-serif";
const txt = (p, s, x, y, size, col = "#231a28", font = "Georgia, serif", outline = 0) => { const g = p.g; g.save(); g.textAlign = "center"; g.font = `bold ${size}px ${font}`; if (outline) { g.lineJoin = "round"; g.lineWidth = outline; g.strokeStyle = "#1d1424"; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); g.restore(); };
const stamp = (p, s, x, y, st, col = "#b8302a", size = 96, w = 470) => { if (!(st > 0)) return; const g = p.g; g.save(); g.translate(x, y); g.rotate(-0.2); const sc = lerp(1.8, 1, Math.min(1, st)); g.scale(sc, sc); g.globalAlpha = Math.min(1, st * 1.5); g.strokeStyle = col; g.lineWidth = 12; g.strokeRect(-w / 2, -76, w, 140); txt(p, s, 0, 30, size, col, IMPACT); g.restore(); };
const paper = (p, x0 = 60, y0 = 120, x1 = 540, y1 = 900, col = "#efe6cc") => { p.poly([[x0, y0], [x1, y0 + 8], [x1 - 6, y1], [x0 + 4, y1 - 6]], col, 8); };
const drawCal = (p, s) => { paper(p, 80, 160, 520, 800, "#f2ecdc"); p.poly([[80, 160], [520, 168], [520, 330], [80, 330]], s.bar || "#8a2a24", 8); txt(p, s.top || "YEAR", 300, 280, s.tsize || 76, "#f2ecdc"); txt(p, String(s.y ?? "1974"), 300, 620, s.size || 170, "#2a2420"); if (s.sub) txt(p, s.sub, 300, 740, 56, "#8a2a24"); };
const drawName = (p, s) => { p.poly([[20, 400], [580, 400], [580, 620], [20, 620]], "#efe9dc", 8); p.poly([[20, 400], [70, 400], [70, 620], [20, 620]], s.bar || "#8a2a24", 0); txt(p, s.a, 320, 500, s.asize || 78, "#2a2420", IMPACT); txt(p, s.b || "", 320, 585, s.bsize || 42, "#5a5048"); };
const drawBig = (p, s) => { p.poly([[30, 340], [570, 340], [570, 660], [30, 660]], s.bg || "#8a2a24", 8); txt(p, s.n, 300, 530, s.size || 150, "#f2ecdc", IMPACT, 10); txt(p, s.l || "", 300, 625, s.lsize || 52, "#e8c870", IMPACT, 6); };
const drawBubble = (p, s) => { p.ell(300, 400, 270, 200, "#f6f2ea", 9); p.poly([[200, 570], [150, 730], [290, 600]], "#f6f2ea", 7); (s.lines || []).forEach((l, i) => txt(p, l, 300, 430 + i * 100 - ((s.lines.length - 1) * 50), s.size || 100, s.col || "#231a28")); };
const drawOrder = (p, s) => { paper(p); txt(p, "ORDERS", 300, 230, 80, "#2a2420", IMPACT); txt(p, "Lt. H. Onoda", 300, 300, 44, "#5a5048"); for (let i = 0; i < 7; i++) p.stroke([[110, 380 + i * 50], [490, 382 + i * 50]], 5, "#a8a090"); stamp(p, s.t || "NEVER SURRENDER", 300, 560, s.st, "#b8302a", s.size || 70, 480); };
const drawLeaflet = (p, s) => { paper(p, 70, 110, 530, 910, "#f4eedc"); txt(p, "NOTICE", 300, 220, 84, "#8a2a24", IMPACT); txt(p, "THE WAR", 300, 360, 96, "#2a2420", IMPACT); txt(p, "IS OVER", 300, 470, 96, "#2a2420", IMPACT); txt(p, "COME OUT", 300, 600, 70, "#8a2a24", IMPACT); for (let i = 0; i < 4; i++) p.stroke([[120, 690 + i * 44], [480, 692 + i * 44]], 5, "#a8a090"); if (s.fake) stamp(p, "FAKE?", 300, 780, s.fake, "#b8302a", 110, 360); };
const drawFlutter = (p, s) => { const g = p.g; g.save(); g.translate(300, 500); g.scale(1, Math.max(0.15, Math.abs(Math.cos(s.ph || 0)))); g.rotate(s.r || 0); p.poly([[-150, -200], [150, -200], [150, 200], [-150, 200]], "#f4eedc", 8); for (let i = 0; i < 5; i++) p.stroke([[-100, -120 + i * 60], [100, -120 + i * 60]], 10, "#a8a090"); g.restore(); };
const drawCandles = (p, s) => { p.poly([[30, 260], [570, 260], [570, 740], [30, 740]], "#1e1a1c", 8); txt(p, "AROUND 30", 300, 420, 92, "#e8dcc4", IMPACT); txt(p, "PEOPLE KILLED", 300, 510, 62, "#c8b8a0", IMPACT); for (let i = 0; i < 5; i++) { const x = 130 + i * 85; p.poly([[x - 14, 690], [x + 14, 690], [x + 14, 610], [x - 14, 610]], "#efe6cc", 4); p.ell(x, 590 + Math.sin((s.f || 0) / 4 + i) * 3, 9, 18, "#f2c060", 0); } };
const drawGrave = (p) => { p.stroke([[300, 960], [300, 420]], 26, "#5a4a32"); p.stroke([[220, 560], [380, 560]], 22, "#5a4a32"); p.ell(300, 380, 120, 60, "#5e5a36", 8); p.poly([[180, 380], [420, 380], [400, 410], [200, 410]], "#4e4a2e", 6); };
const drawPanda = (p) => { p.ell(300, 680, 200, 220, "#f6f4ee", 9); p.ell(300, 360, 160, 150, "#f6f4ee", 9); for (const sx of [-1, 1]) { p.ell(300 + sx * 120, 240, 50, 46, "#1d1a1e", 6); p.ell(300 + sx * 60, 350, 40, 52, "#1d1a1e", 0); p.ell(300 + sx * 60, 352, 12, 14, "#ffffff", 0); p.ell(300 + sx * 170, 640, 60, 110, "#1d1a1e", 6); p.ell(300 + sx * 110, 900, 70, 50, "#1d1a1e", 6); } p.ell(300, 420, 26, 18, "#1d1a1e", 0); p.arc(300, 440, 30, 18, 20, 160, 6); };
const drawYeti = (p) => { const g = p.g; g.save(); g.fillStyle = "#e8eef4"; g.strokeStyle = "#1d1424"; g.lineWidth = 9; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.283, r = 300 + (i % 2 ? 22 : -10); g.lineTo(300 + Math.cos(a) * r * 0.62, 560 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.restore(); p.ell(300, 360, 120, 90, "#9aa4b8", 7); for (const sx of [-1, 1]) { p.ell(300 + sx * 45, 340, 18, 20, "#ffffff", 5); p.dot(300 + sx * 45, 344, 8); } p.arc(300, 400, 40, 22, 20, 160, 7); };
const drawList = (p, s) => { paper(p, 60, 100, 540, 920, "#f6f2e6"); txt(p, "LOOKING FOR:", 300, 210, 66, "#2a2420", IMPACT); const items = ["ONODA", "A PANDA", "THE YETI"]; items.forEach((t, i) => { const y = 360 + i * 170; p.poly([[100, y - 60], [170, y - 60], [170, y + 10], [100, y + 10]], "#ffffff", 6); txt(p, t, 360, y, 64, "#2a2420", IMPACT); if ((s.k || 0) > i) p.stroke([[110, y - 30], [132, y], [176, y - 80]], 14, "#2a8a4a"); }); };
const drawIcons = (p, s) => { p.poly([[30, 200], [570, 200], [570, 800], [30, 800]], "#efe9dc", 8); const labels = ["SEARCH PARTIES", "LEAFLETS", "FAMILY"]; labels.forEach((l, i) => { const y = 320 + i * 170; txt(p, l, 300, y + 20, 60, "#2a2420", IMPACT); if ((s.k || 0) > i) { p.stroke([[80, y - 30], [520, y + 40]], 14, "#b8302a"); } }); };
const drawQ = (p, s) => txt(p, s.t || "?", 300, 700, s.size || 520, s.col || "#e8c870", IMPACT, 24);
const drawRain = (p) => { p.stroke([[300, 60], [292, 940]], 10, "rgba(220,230,240,0.8)"); };
const drawTear = (p) => { p.ell(300, 500, 70, 100, "#9fd0ee", 8); };

function make() {
  for (const n of ["onoda", "onodaOld", "kozuka", "akatsu", "shimada", "taniY", "taniO", "suzuki", "brother", "officer2"]) P[n] = add(stickCard(n));
  P.cal = add(new Card(drawCal, { h: 1.0, sole: 0.5 }));
  P.name = add(new Card(drawName, { h: 1.0, sole: 0.5 }));
  P.big = add(new Card(drawBig, { h: 1.0, sole: 0.5 }));
  P.order = add(new Card(drawOrder, { h: 1.4, sole: 0.5 }));
  P.leaflet = add(new Card(drawLeaflet, { h: 1.4, sole: 0.5 }));
  P.candles = add(new Card(drawCandles, { h: 1.4, sole: 0.5 }));
  P.list = add(new Card(drawList, { h: 1.2, sole: 0.5 }));
  P.icons = add(new Card(drawIcons, { h: 2.2, sole: 0.5 }));
  P.panda = add(new Card(drawPanda, { h: 1.3, sole: 0.97 }));
  P.yeti = add(new Card(drawYeti, { h: 2.2, sole: 0.97 }));
  P.q = add(new Card(drawQ, { h: 0.6, sole: 0.5 }));
  P.tear = add(new Card(drawTear, { h: 0.05, sole: 0.5 }));
  pool("bub", 3, () => new Card(drawBubble, { h: 1.0, sole: 0.5 }));
  pool("graves", 2, () => new Card(drawGrave, { h: 1.0, sole: 0.97 }));
  pool("vill", 6, (i) => stickCard(["farmerF", "farmerG", "police", "farmerF", "police", "brother"][i]));
  pool("search", 5, (i) => stickCard(["police", "officer2", "police", "brother", "officer2"][i]));
  pool("flut", 26, () => new Card(drawFlutter, { h: 0.22, sole: 0.5 }));
  pool("rain", 70, () => new Card(drawRain, { h: 0.5, sole: 0.5 }));
  pool("puff", 10, () => new Card((p, s) => C.drawPuff(p, s.k || 0, s.c || "#e8e4dc"), { h: 1.0, sole: 0.6 }));
  const blobTex = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d"); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(20,18,16,0.55)"); gr.addColorStop(0.55, "rgba(20,18,16,0.28)"); gr.addColorStop(1, "rgba(20,18,16,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -4 })); m.rotation.x = -Math.PI / 2; m.userData.noAux = true; m.renderOrder = 2; m.visible = false; scene.add(m); blobPool.push(m); }
}

let blobUsed = 0;
const life = (f, seed, extra = {}) => { const i = idle(f, seed); const lid = Math.max(blinkAt(f, seed), extra.lid || 0); return { bob: i.bob, look: [i.look, 0], ...extra, lean: i.sway * 40 + (extra.lean || 0), lid }; };
const blob = (pos, r = 0.45) => { const m = blobPool[blobUsed++]; if (!m) return; m.visible = true; m.position.set(pos[0], (pos[1] || 0) + 0.025, pos[2]); m.scale.set(r * 1.6, r, 1); };
const actor = (name, pos, state, facing = 1, shadow = 0.45) => { P[name].set(pos, state, facing); if (shadow) blob(pos, shadow); return P[name]; };
const crowdA = (k, pos, state, facing = 1, shadow = 0.4) => { const c = take(k); c.set(pos, state, facing); if (shadow) blob(pos, shadow); return c; };
const bub = (pos, lines, f, f0, sc = 0.7, x = {}) => { if (f < f0) return; take("bub").set(pos, { lines, ...x }, 1, lerp(0.2, sc, backOut(inv(f0, f0 + 10, f)))); };
const pop = (f, f0, a = 0.2, b = 1) => lerp(a, b, backOut(inv(f0, f0 + 12, f)));
const rain = (c, ext, f, n = 60) => { for (let i = 0; i < n; i++) { const y = c[1] + ext[1] * (0.5 - (((hash(i * 3.7) + f * 0.09) % 1))); take("rain").set([c[0] + (hash(i * 1.3) - 0.5) * ext[0], y, c[2] + (hash(i * 5.1) - 0.5) * ext[2]], {}, 1, 1); } };
const leaves = (c, ext, f, f0, n = 26) => { if (f < f0) return; for (let i = 0; i < n; i++) { const t = (f - f0) / 30 + hash(i * 2.1) * 3; const y = c[1] - ((t * 0.9) % ext[1]); take("flut").set([c[0] + (hash(i * 4.4) - 0.5) * ext[0] + Math.sin(t * 2 + i) * 0.4, y, c[2] + (hash(i * 7.3) - 0.5) * ext[2]], { ph: t * 3 + i, r: Math.sin(t + i) * 0.6 }, 1, 1); } };
const fire = (on, f) => { SPOTS.fire.visible = on; SPOTS.fireLight.intensity = on ? 6 + Math.sin(f / 2) * 1.2 : 0; SPOTS.flame.scale.set(1, 1 + 0.2 * Math.sin(f / 1.7), 1); };
const _pv = new THREE.Vector3();
const lightUV = (w) => { _pv.set(...w).project(camera); return { uv: [(_pv.x + 1) / 2, (_pv.y + 1) / 2], front: _pv.z < 1 }; };

const SHOTS = [];
const S = (a, b, light, sets, fn) => SHOTS.push({ a, b, light, sets, fn });
const JG = ["jungle"], HQ = ["hq"], IS = ["island"], FM = ["farm"], SP = ["shop"], BD = ["board"];
const HX = 400, IX = 800, FX = 1200, SX = -400, BX = 1600;
const HIDE = [-1.2, 0, -1.6];          // lean-to hideout
const MEET = [0, 0, -14];             // clearing where Suzuki finds him / Taniguchi reads the order
const RITE = [6, 0, 10];              // sword-surrender clearing
const CANOPY = [12, 30, -30];         // sun high behind the canopy (light shafts)

// ================= SHOTS =================
// 1  In 1974, a Japanese soldier was still fighting World War Two. (rifle, peering through leaves)
S(0, 145, "jungle", JG, (f) => {
  actor("onodaOld", [0.4, 0, 0.6], life(f, 1, { expr: "stern", prop: "rifle", armR: { a: 70, b: 60 }, armL: { a: 60, b: 70 }, look: [0.8, 0] }), 1);
  P.cal.set([1.25, 2.15, 0.2], { top: "YEAR", y: "1974" }, 1, pop(f, 8, 0.2, 0.62));
  return { cam: glide(f, 0, 145, { pos: [0.9, 1.55, 4.2], look: [0.6, 1.4, 0], fov: 48 }, { pos: [0.85, 1.55, 3.3], look: [0.6, 1.42, 0], fov: 46 }), dof: [3.6, 6], fx: { rays: 0.25, sunW: CANOPY } };
});
// 2  The war had ended twenty-nine years earlier.
S(146, 236, "jungle", JG, (f) => {
  actor("onodaOld", [0.4, 0, 0.6], life(f, 1, { expr: "stern", prop: "rifle", armR: { a: 70, b: 60 }, look: [-0.6, 0] }), 1);
  P.big.set([-0.5, 2.1, 0.8], { n: "29 YEARS", l: "AFTER THE WAR ENDED", size: 130, lsize: 46 }, 1, pop(f, 152, 0.2, 0.85));
  return { cam: glide(f, 146, 236, { pos: [-0.2, 1.6, 3.6], look: [0, 1.6, 0.4], fov: 50 }, { pos: [-0.2, 1.6, 3.3], look: [0, 1.6, 0.4], fov: 50 }), dof: [0, 0], fx: { rays: 0.2, sunW: CANOPY } };
});
// 3  His name was Hiroo Onoda. (1944: young lieutenant in the HQ)
S(237, 306, "hq", HQ, (f) => {
  actor("onoda", [HX - 0.3, 0, -1.6], life(f, 1, { expr: "neutral", armR: f > 260 ? { a: 140, b: 130 } : undefined }), 1);
  P.name.set([HX + 0.55, 2.1, -1.2], { a: "HIROO ONODA", b: "Lieutenant, 1944", bar: "#5e5a36" }, 1, pop(f, 244, 0.2, 0.8));
  return { cam: glide(f, 237, 306, { pos: [HX, 1.6, 1.4], look: [HX, 1.55, -1.6], fov: 46 }, { pos: [HX, 1.6, 1.1], look: [HX, 1.55, -1.6], fov: 46 }), dof: [0, 0], fx: {} };
});
// 4  In December 1944, he was sent to Lubang, a small island in the Philippines. (aerial, slow descent)
S(307, 451, "aerial", IS, (f) => {
  SPOTS.plane.position.set(IX + lerp(-120, -20, inv(307, 451, f)), 70, lerp(80, 50, inv(307, 451, f))); SPOTS.plane.rotation.y = -0.4;
  P.name.set([IX - 10, 40, 30], { a: "LUBANG", b: "Philippines, Dec 1944", bar: "#2a6a3a" }, 1, pop(f, 330, 0.2, 18));
  return { cam: glide(f, 307, 451, { pos: [IX - 60, 140, 260], look: [IX, 0, 0], fov: 46 }, { pos: [IX - 30, 95, 190], look: [IX, 4, 0], fov: 46 }), dof: [0, 0], fx: { bloom: 0.1 } };
});
// 5  His orders were simple. (Major Taniguchi faces him)
S(452, 495, "hq", HQ, (f) => {
  actor("taniY", [HX + 0.5, 0, -2.0], life(f, 3, { expr: "stern", armR: { a: 90, b: 10 } }), -1); actor("onoda", [HX - 0.5, 0, -1.7], life(f, 1, { expr: "neutral", armR: { a: 150, b: 140 } }), 1);
  return { cam: glide(f, 452, 495, { pos: [HX + 0.1, 1.6, 1.0], look: [HX, 1.5, -1.9], fov: 46 }, { pos: [HX + 0.1, 1.6, 0.8], look: [HX, 1.5, -1.9], fov: 46 }), dof: [0, 0], fx: {} };
});
// 6-7  Never surrender. Never give up. (stamped orders)
S(496, 532, "hq", HQ, (f) => { P.order.set([HX + 0.6, 1.45, -2.2], { t: "NEVER SURRENDER", st: smooth(inv(500, 505, f)) }, 1, 1); return { cam: glide(f, 496, 532, { pos: [HX + 0.6, 1.45, -0.6], look: [HX + 0.6, 1.45, -2.2], fov: 46 }, { pos: [HX + 0.6, 1.45, -0.7], look: [HX + 0.6, 1.45, -2.2], fov: 46 }), dof: [0, 0], kicks: [505], kickAmp: 0.4, fx: {} }; });
S(533, 560, "hq", HQ, (f) => { P.order.set([HX + 0.6, 1.45, -2.2], { t: "NEVER GIVE UP", st: smooth(inv(536, 541, f)) }, 1, 1); return { cam: glide(f, 533, 560, { pos: [HX + 0.55, 1.5, -0.65], look: [HX + 0.6, 1.45, -2.2], fov: 44 }, { pos: [HX + 0.55, 1.5, -0.75], look: [HX + 0.6, 1.45, -2.2], fov: 44 }), dof: [0, 0], kicks: [541], kickAmp: 0.4, fx: {} }; });
// 8  Keep fighting until we come back for you.
S(561, 639, "hq", HQ, (f) => {
  actor("taniY", [HX + 0.35, 0, -2.0], life(f, 3, { expr: "neutral", armL: { a: 100, b: 20 } }), -1); actor("onoda", [HX - 0.4, 0, -1.8], life(f, 1, { expr: "stern" }), 1);
  bub([HX + 0.6, 2.55, -1.9], ["WE'LL COME", "BACK FOR YOU"], f, 572, 0.62, { size: 74 });
  return { cam: glide(f, 561, 639, { pos: [HX - 1.0, 1.65, 0.6], look: [HX, 1.6, -1.9], fov: 46 }, { pos: [HX - 0.9, 1.65, 0.3], look: [HX, 1.6, -1.9], fov: 46 }), dof: [0, 0], fx: {} };
});
// 9  Nobody came back. (alone on the beach at dusk, the empty sea)
S(640, 697, "beachDusk", JG, (f) => {
  actor("onoda", [0, 0, 40], life(f, 1, { expr: "neutral", view: "back" }), 1);
  return { cam: glide(f, 640, 697, { pos: [-2.4, 1.3, 34.5], look: [0.4, 1.6, 48], fov: 50 }, { pos: [-2.2, 1.3, 33.8], look: [0.4, 1.6, 48], fov: 50 }), dof: [0, 0], fx: { bloom: 0.25 } };
});
// 10  In 1945, planes dropped leaflets over the jungle.
S(698, 801, "aerial", IS, (f) => {
  const t = inv(698, 801, f); SPOTS.plane.position.set(IX + lerp(-40, 30, t), 26, lerp(20, -10, t)); SPOTS.plane.rotation.y = -0.9;
  for (let i = 0; i < 26; i++) { const tt = ((f - 698) / 40 + hash(i * 1.7) * 2.5); const y = 25 - tt * 4.5; if (y < 9) continue; take("flut").set([IX + lerp(-40, 30, clamp(t - hash(i) * 0.3, 0, 1)) + Math.sin(tt * 2 + i) * 1.5, y, lerp(20, -10, t) + (hash(i * 3) - 0.5) * 6], { ph: tt * 4 + i, r: Math.sin(tt + i) }, 1, 12); }
  P.cal.set([IX - 6, 32, 36], { top: "YEAR", y: "1945" }, 1, pop(f, 704, 0.2, 12));
  return { cam: glide(f, 698, 801, { pos: [IX - 30, 22, 58], look: [IX, 18, 0], fov: 46 }, { pos: [IX - 22, 20, 52], look: [IX + 6, 16, 0], fov: 46 }), dof: [0, 0], fx: { bloom: 0.1 } };
});
// 11  The war is over, they said. (the leaflet)
S(802, 849, "jungle", JG, (f) => { P.leaflet.set([0.9, 1.5, 0.6], {}, 1, 1); return { cam: glide(f, 802, 849, { pos: [0.9, 1.5, 2.25], look: [0.9, 1.5, 0.6], fov: 46 }, { pos: [0.9, 1.5, 2.12], look: [0.9, 1.5, 0.6], fov: 46 }), dof: [0, 0], fx: {} }; });
// 12  Come out. (a leaflet caught in the ferns, more drifting down)
S(850, 883, "jungle", JG, (f) => {
  leaves([0.4, 3.2, -0.5], [3, 3.2, 2], f, 850, 12);
  P.leaflet.set([0.3, 0.35, -0.6], {}, 1, 0.38);
  return { cam: glide(f, 850, 883, { pos: [0.6, 0.9, 1.4], look: [0.3, 0.6, -0.6], fov: 48 }, { pos: [0.6, 0.85, 1.25], look: [0.3, 0.55, -0.6], fov: 48 }), dof: [0, 0], fx: { rays: 0.2, sunW: CANOPY } };
});
// 13  Onoda read them carefully, and decided they were a trick. (four soldiers huddle; "FAKE?")
S(884, 1007, "jungle", JG, (f) => {
  [["onoda", -0.7, 1], ["kozuka", -0.2, 1], ["akatsu", 0.35, -1], ["shimada", 0.9, -1]].forEach(([n, x, fc], i) => actor(n, [HIDE[0] + 1.3 + x, 0, HIDE[2] + 2.0 + (i % 2) * 0.2], life(f, 1 + i, { expr: i === 0 && f > 950 ? "stern" : "curious", prop: i === 0 ? "leaflet" : undefined, armR: i === 0 ? { a: 80, b: 60 } : undefined }), fc));
  if (f > 950) P.leaflet.set([HIDE[0] + 0.7, 2.25, HIDE[2] + 2.1], { fake: smooth(inv(955, 962, f)) }, 1, 0.55);
  return { cam: glide(f, 884, 1007, { pos: [HIDE[0] + 1.4, 1.5, HIDE[2] + 5.4], look: [HIDE[0] + 1.3, 1.4, HIDE[2] + 2], fov: 50 }, { pos: [HIDE[0] + 1.4, 1.5, HIDE[2] + 4.8], look: [HIDE[0] + 1.3, 1.4, HIDE[2] + 2], fov: 50 }), dof: [0, 0], fx: { rays: 0.2, sunW: CANOPY } };
});
// 14  So he stayed. (sits under the lean-to)
S(1008, 1046, "jungleDusk", JG, (f) => {
  actor("onoda", [HIDE[0], -0.35, HIDE[2] + 0.2], life(f, 1, { expr: "stern", prop: "rifle" }), 1, 0);
  return { cam: glide(f, 1008, 1046, { pos: [HIDE[0] + 0.4, 1.2, HIDE[2] + 3.2], look: [HIDE[0], 1.0, HIDE[2]], fov: 46 }, { pos: [HIDE[0] + 0.4, 1.2, HIDE[2] + 3.0], look: [HIDE[0], 1.0, HIDE[2]], fov: 46 }), dof: [0, 0], fx: {} };
});
// 15  He lived in the jungle with three other soldiers. (single file along the trail)
S(1047, 1131, "jungle", JG, (f) => {
  const w = walk(f, 1047, 0.7, 0.6);
  ["onoda", "kozuka", "akatsu", "shimada"].forEach((n, i) => actor(n, [1.8 - w.dist * 0.8 - i * 0.95, 0, 5.6 + (i % 2) * 0.15], life(f, 1 + i, { view: "side", step: w.phase + i, prop: "rifle", armR: { a: 40, b: 30 } }), -1));
  return { cam: glide(f, 1047, 1131, { pos: [-0.2, 1.4, 9.8], look: [-0.8, 1.2, 5.6], fov: 50 }, { pos: [-0.8, 1.4, 9.6], look: [-1.4, 1.2, 5.6], fov: 50 }), dof: [0, 0], fx: { rays: 0.25, sunW: CANOPY } };
});
// 16  They ate bananas and coconuts, (at the hideout)
S(1132, 1190, "jungle", JG, (f) => {
  actor("onoda", [HIDE[0] + 0.8, 0, HIDE[2] + 1.6], life(f, 1, { expr: "neutral", prop: "banana", armR: { a: 120 + 10 * Math.sin(f / 4), b: 100 } }), 1);
  actor("kozuka", [HIDE[0] + 1.7, 0, HIDE[2] + 1.4], life(f, 2, { expr: "happy", prop: "banana", armR: { a: 110, b: 100 } }), -1);
  return { cam: glide(f, 1132, 1190, { pos: [HIDE[0] + 1.2, 1.5, HIDE[2] + 4.4], look: [HIDE[0] + 1.2, 1.4, HIDE[2] + 1.4], fov: 46 }, { pos: [HIDE[0] + 1.2, 1.5, HIDE[2] + 4.2], look: [HIDE[0] + 1.2, 1.4, HIDE[2] + 1.4], fov: 46 }), dof: [0, 0], fx: { rays: 0.2, sunW: CANOPY } };
});
// 17  and stole rice from farmers. (night, the sack at the hut)
S(1191, 1244, "farmNight", FM, (f) => {
  const k = smooth(inv(1200, 1235, f));
  actor("onoda", [FX + 4.2 - k * 2.0, 0, -0.6], life(f, 1, { expr: "stern", view: "side", step: f / 3, armL: { a: 150, b: 20 } }), -1);
  return { cam: glide(f, 1191, 1244, { pos: [FX + 2.6, 1.4, 3.6], look: [FX + 4.4, 1.2, -1.6], fov: 50 }, { pos: [FX + 2.2, 1.4, 3.4], look: [FX + 3.6, 1.2, -1.6], fov: 50 }), dof: [0, 0], fx: { bloom: 0.12 } };
});
// 18  Over the years, they clashed with locals and police, (tense dusk patrol)
S(1245, 1310, "jungleDusk", FM, (f) => {
  for (let i = 0; i < 3; i++) crowdA("vill", [FX + 1 + i * 1.1, 0, -1.2 + i * 0.3], life(f, 30 + i, { expr: "worried", look: [-1, 0], prop: i === 2 ? "rifle" : undefined }), -1);
  return { cam: glide(f, 1245, 1310, { pos: [FX - 1.4, 1.5, 3.4], look: [FX + 2.2, 1.4, -1.2], fov: 50 }, { pos: [FX - 1.2, 1.5, 3.0], look: [FX + 2.2, 1.4, -1.2], fov: 50 }), dof: [0, 0], fx: {} };
});
// 18b  ...and around thirty people were killed. (a quiet memorial card)
S(1311, 1377, "board", BD, (f) => { P.candles.set([BX, 2.0, -3.6], { f }, 1, 1.25); return { cam: glide(f, 1311, 1377, { pos: [BX, 2.0, -1.1], look: [BX, 2.0, -3.6], fov: 46 }, { pos: [BX, 2.0, -1.3], look: [BX, 2.0, -3.6], fov: 46 }), dof: [0, 0], fx: { bloom: 0.3 } }; });
// 19  One soldier gave up. (Akatsu walks off toward the village, back turned)
S(1378, 1413, "jungle", JG, (f) => {
  const w = walk(f, 1378, 0.6, 0.55);
  actor("akatsu", [0.2, 0, 4.0 + w.dist], life(f, 3, { view: "back", step: w.phase, armL: { a: 160, b: 10 }, armR: { a: 160, b: 10 } }), 1);
  return { cam: glide(f, 1378, 1413, { pos: [0.4, 1.5, 1.2], look: [0.2, 1.3, 7], fov: 46 }, { pos: [0.4, 1.5, 1.4], look: [0.2, 1.3, 7], fov: 46 }), dof: [0, 0], fx: { rays: 0.25, sunW: [0, 25, 40] } };
});
// 20  Two were shot. (two field caps on simple markers)
S(1414, 1450, "jungleDusk", JG, (f) => {
  take("graves").set([-0.45, 0, -0.2], {}, 1, 1); take("graves").set([0.5, 0, -0.5], {}, 1, 1);
  return { cam: glide(f, 1414, 1450, { pos: [0.1, 0.9, 2.4], look: [0, 0.6, -0.3], fov: 46 }, { pos: [0.1, 0.9, 2.25], look: [0, 0.6, -0.3], fov: 46 }), dof: [0, 0], fx: {} };
});
// 21  By 1972, Onoda was alone. (rain)
S(1451, 1533, "rain", JG, (f) => {
  actor("onodaOld", [0, 0, 0.4], life(f, 1, { expr: "neutral", prop: "rifle", lid: 0.3 }), 1);
  rain([0, 1.6, 1.0], [4, 3.6, 3], f, 70);
  P.cal.set([0.9, 2.15, 0.0], { top: "YEAR", y: "1972" }, 1, pop(f, 1458, 0.2, 0.6));
  return { cam: glide(f, 1451, 1533, { pos: [0.3, 1.5, 3.4], look: [0.2, 1.4, 0.3], fov: 48 }, { pos: [0.3, 1.5, 3.0], look: [0.2, 1.4, 0.3], fov: 48 }), dof: [0, 0], fx: {} };
});
// 22  Search parties came.
S(1534, 1583, "jungle", JG, (f) => {
  const w = walk(f, 1534, 0.7, 0.6);
  for (let i = 0; i < 4; i++) crowdA("search", [-2.2 + i * 1.2, 0, -8.0 + w.dist * 0.6 - (i % 2) * 0.6], life(f, 40 + i, { expr: "curious", step: w.phase + i, look: [i % 2 ? 0.8 : -0.8, 0] }), i % 2 ? -1 : 1);
  return { cam: glide(f, 1534, 1583, { pos: [-0.4, 1.6, -2.4], look: [-0.4, 1.4, -8], fov: 54 }, { pos: [-0.4, 1.6, -2.8], look: [-0.4, 1.4, -8], fov: 54 }), dof: [0, 0], fx: { rays: 0.2, sunW: CANOPY } };
});
// 23  His own family flew in and called his name through loudspeakers.
S(1584, 1687, "jungle", JG, (f) => {
  actor("brother", [-0.6, 0, -6.6], life(f, 50, { expr: "worried", prop: "megaphone", armR: { a: 110, b: 60 } }), 1);
  crowdA("search", [0.5, 0, -7.2], life(f, 41, { expr: "worried" }), -1);
  bub([0.1, 2.45, -6.4], ["HIROO!"], f, 1600, 0.6, { size: 120 }); if (f > 1640) bub([-0.9, 2.9, -6.5], ["COME HOME!"], f, 1640, 0.5, { size: 90 });
  return { cam: glide(f, 1584, 1687, { pos: [-0.1, 1.6, -3.4], look: [-0.1, 1.6, -6.8], fov: 50 }, { pos: [-0.1, 1.6, -3.7], look: [-0.1, 1.6, -6.8], fov: 50 }), dof: [0, 0], fx: {} };
});
// 24  He watched from the trees, and stayed hidden. (eyes between leaves, the party blurred far off)
S(1688, 1783, "jungle", JG, (f) => {
  actor("onodaOld", [2.6, 0, -3.4], life(f, 1, { expr: "stern", look: [-1, 0] }), -1);
  actor("brother", [-1.0, 0, -7.6], life(f, 50, { prop: "megaphone", armR: { a: 110, b: 60 } }), 1, 0);
  return { cam: glide(f, 1688, 1783, { pos: [3.3, 1.62, -2.3], look: [2.5, 1.55, -3.6], fov: 42 }, { pos: [3.2, 1.62, -2.45], look: [2.5, 1.55, -3.6], fov: 40 }), dof: [1.6, 9], fx: {} };
});
// 25  Then, in 1974, a young traveller named Norio Suzuki walked into the jungle. (wide trail)
S(1784, 1860, "jungle", JG, (f) => {
  const w = walk(f, 1784, 0.75, 0.6);
  actor("suzuki", [0.1, 0, 7.0 - w.dist], life(f, 60, { expr: "happy", step: w.phase }), 1);
  P.cal.set([1.0, 2.3, 6.0], { top: "YEAR", y: "1974", bar: "#2a4a6a" }, 1, pop(f, 1792, 0.2, 0.6));
  return { cam: glide(f, 1784, 1860, { pos: [0.6, 1.5, -0.2], look: [0.1, 1.4, 6], fov: 48 }, { pos: [0.6, 1.5, 0.6], look: [0.1, 1.4, 5], fov: 48 }), dof: [0, 0], fx: { rays: 0.25, sunW: [0, 25, 40] } };
});
// 25b  ...Norio Suzuki... (name card)
S(1861, 1942, "jungle", JG, (f) => {
  actor("suzuki", [0.1, 0, 3.4], life(f, 60, { expr: "curious", armR: { a: 140, b: 30 } }), 1);
  P.name.set([0.75, 2.05, 3.6], { a: "NORIO SUZUKI", b: "traveller, 24", bar: "#c86a3a" }, 1, pop(f, 1866, 0.2, 0.7));
  return { cam: glide(f, 1861, 1942, { pos: [0.35, 1.55, 1.0], look: [0.3, 1.5, 3.6], fov: 46 }, { pos: [0.35, 1.55, 1.25], look: [0.3, 1.5, 3.6], fov: 46 }), dof: [0, 0], fx: {} };
});
// 26  Somehow, he found Onoda. (face to face in the clearing)
S(1943, 2017, "jungle", JG, (f) => {
  actor("onodaOld", [MEET[0] - 0.55, 0, MEET[2]], life(f, 1, { expr: f > 1965 ? "curious" : "stern", prop: "rifle", armR: { a: 80, b: 60 } }), 1);
  actor("suzuki", [MEET[0] + 0.6, 0, MEET[2] + 0.1], life(f, 60, { expr: f > 1960 ? "happy" : "shock", armR: { a: 150 + 15 * Math.sin(f / 3), b: 20 } }), -1);
  return { cam: glide(f, 1943, 2017, { pos: [MEET[0] + 0.1, 1.6, MEET[2] + 3.4], look: [MEET[0], 1.5, MEET[2]], fov: 46 }, { pos: [MEET[0] + 0.1, 1.6, MEET[2] + 3.0], look: [MEET[0], 1.5, MEET[2]], fov: 46 }), dof: [0, 0], fx: { rays: 0.25, sunW: CANOPY } };
});
// 27  Onoda told him he would only surrender if his commanding officer ordered it in person. (campfire talk)
S(2018, 2095, "jungleNight", JG, (f) => {
  fire(true, f);
  actor("onodaOld", [0.25, -0.3, 0.2], life(f, 1, { expr: "stern", armR: { a: 100, b: 20 } }), 1, 0); actor("suzuki", [1.6, -0.3, 0.5], life(f, 60, { expr: "curious" }), -1, 0);
  bub([0.4, 2.15, 0.3], ["ONLY MY", "COMMANDER"], f, 2030, 0.55, { size: 82 });
  return { cam: glide(f, 2018, 2095, { pos: [0.85, 1.25, 3.6], look: [0.85, 1.05, 0.3], fov: 56 }, { pos: [0.85, 1.25, 3.3], look: [0.85, 1.05, 0.3], fov: 56 }), dof: [0, 0], fx: { bloom: 0.3 } };
});
S(2096, 2174, "jungleNight", JG, (f) => {
  fire(true, f);
  actor("onodaOld", [0.25, -0.3, 0.2], life(f, 1, { expr: "stern", armR: { a: 150, b: 10 } }), 1, 0);
  bub([0.55, 2.0, 0.3], ["IN", "PERSON."], f, 2104, 0.5, { size: 96 });
  return { cam: glide(f, 2096, 2174, { pos: [0.6, 1.15, 1.9], look: [0.35, 1.05, 0.2], fov: 46 }, { pos: [0.6, 1.15, 1.75], look: [0.35, 1.05, 0.2], fov: 46 }), dof: [0, 0], fx: { bloom: 0.3 } };
});
// 28  So Japan found his old commander, now an old man selling books,
S(2175, 2250, "shop", SP, (f) => {
  actor("taniO", [SX + 0.1, 0, -1.3], life(f, 3, { expr: "neutral", armR: { a: 80, b: 40 } }), 1, 0);
  P.name.set([SX + 0.9, 2.0, -1.0], { a: "YOSHIMI TANIGUCHI", asize: 54, b: "former major, bookseller", bar: "#5e5a36" }, 1, pop(f, 2190, 0.2, 0.7));
  return { cam: glide(f, 2175, 2250, { pos: [SX + 0.3, 1.55, 2.0], look: [SX + 0.2, 1.45, -1.3], fov: 48 }, { pos: [SX + 0.3, 1.55, 1.7], look: [SX + 0.2, 1.45, -1.3], fov: 48 }), dof: [0, 0], fx: {} };
});
// 28b  and flew him to the island.
S(2251, 2348, "aerial", IS, (f) => {
  const t = inv(2251, 2348, f); SPOTS.plane.position.set(IX + lerp(-160, -60, t), 40, lerp(120, 60, t)); SPOTS.plane.rotation.y = -0.6;
  return { cam: glide(f, 2251, 2348, { pos: [IX - 150, 46, 150], look: [IX - 150 + 30, 40, 100], fov: 46 }, { pos: [IX - 80, 50, 110], look: [IX - 20, 30, 40], fov: 46 }), dof: [0, 0], fx: { bloom: 0.1 } };
});
// 29  He read Onoda the order. (clearing, attention)
S(2349, 2406, "jungle", JG, (f) => {
  actor("taniO", [MEET[0] + 0.6, 0, MEET[2]], life(f, 3, { expr: "neutral", prop: "leaflet", armR: { a: 70, b: 70 } }), -1);
  actor("onodaOld", [MEET[0] - 0.55, 0, MEET[2] + 0.1], life(f, 1, { expr: "neutral", prop: "rifle", lean: -2 }), 1);
  return { cam: glide(f, 2349, 2406, { pos: [MEET[0] - 0.1, 1.6, MEET[2] + 3.2], look: [MEET[0], 1.5, MEET[2]], fov: 46 }, { pos: [MEET[0] - 0.1, 1.6, MEET[2] + 2.9], look: [MEET[0], 1.5, MEET[2]], fov: 46 }), dof: [0, 0], fx: { rays: 0.25, sunW: CANOPY } };
});
// 30  The war is over. (close-up, a single tear)
S(2407, 2463, "jungle", JG, (f) => {
  actor("onodaOld", [MEET[0] - 0.55, 0, MEET[2] + 0.1], life(f, 1, { expr: "worried", lid: 0.35 }), 1);
  if (f > 2425) P.tear.set([MEET[0] - 0.47, 1.52 - (f - 2425) * 0.004, MEET[2] + 0.25], {}, 1, 1);
  return { cam: glide(f, 2407, 2463, { pos: [MEET[0] - 0.5, 1.65, MEET[2] + 1.6], look: [MEET[0] - 0.55, 1.62, MEET[2]], fov: 40 }, { pos: [MEET[0] - 0.5, 1.65, MEET[2] + 1.45], look: [MEET[0] - 0.55, 1.62, MEET[2]], fov: 38 }), dof: [1.5, 8], fx: {} };
});
// 31  After twenty-nine years, Onoda handed over his sword.
S(2464, 2578, "jungle", JG, (f) => {
  const k = smooth(inv(2470, 2510, f));
  actor("onodaOld", [RITE[0] - 0.55, 0, RITE[2]], life(f, 1, { expr: "neutral", prop: "sword", armR: { a: lerp(40, 92, k), b: 0 }, armL: { a: lerp(40, 92, k), b: 0 }, lean: 6 * k }), 1);
  actor("officer2", [RITE[0] + 0.55, 0, RITE[2] - 0.1], life(f, 4, { expr: "neutral", armR: { a: f > 2530 ? 92 : 40, b: 0 } }), -1);
  return { cam: glide(f, 2464, 2578, { pos: [RITE[0] + 0.2, 1.4, RITE[2] + 3.0], look: [RITE[0], 1.3, RITE[2]], fov: 46 }, { pos: [RITE[0] + 0.2, 1.45, RITE[2] + 2.6], look: [RITE[0], 1.35, RITE[2]], fov: 46 }), dof: [0, 0], fx: { rays: 0.3, sunW: [RITE[0] + 10, 26, RITE[2] - 30] } };
});
// 32  You see, search parties, leaflets and his own family could not bring him out.
S(2579, 2710, "board", BD, (f) => { P.icons.set([BX, 2.1, -3.6], { k: inv(2585, 2680, f) * 3.2 }, 1, 1); return { cam: glide(f, 2579, 2710, { pos: [BX, 2.1, -0.6], look: [BX, 2.1, -3.6], fov: 46 }, { pos: [BX, 2.1, -0.85], look: [BX, 2.1, -3.6], fov: 46 }), dof: [0, 0], fx: {} }; });
// 33  And the man who found him had come to the jungle looking for three things. (Suzuki with his list)
S(2711, 2805, "jungle", JG, (f) => {
  actor("suzuki", [0.5, 0, 3.0], life(f, 60, { expr: "happy", armR: { a: 80, b: 70 } }), 1);
  P.list.set([-0.2, 1.7, 3.3], { k: 0 }, 1, pop(f, 2725, 0.2, 0.75));
  return { cam: glide(f, 2711, 2805, { pos: [0.1, 1.55, 5.6], look: [0.1, 1.5, 3.0], fov: 48 }, { pos: [0.1, 1.55, 5.3], look: [0.1, 1.5, 3.0], fov: 48 }), dof: [0, 0], fx: { rays: 0.2, sunW: [0, 25, 40] } };
});
// 34  Onoda, a panda, and the Abominable Snowman. (HARD CUT: ticks, a panda and a yeti appear)
S(2806, 2928, "jungle", JG, (f) => {
  const k = f < 2812 ? 0 : f < 2840 ? 1 : f < 2870 ? 2 : 3;
  actor("suzuki", [0.5, 0, 3.0], life(f, 60, { expr: k >= 2 ? "shock" : "happy", armR: { a: 80, b: 70 } }), 1);
  P.list.set([-0.2, 2.2, 3.3], { k }, 1, 0.75);
  if (f >= 2840) P.panda.set([1.05, 0, 2.7], {}, -1, pop(f, 2840, 0.2, 0.9));
  if (f >= 2870) P.yeti.set([-1.0, 0, 2.3], {}, 1, pop(f, 2870, 0.2, 0.85));
  return { cam: glide(f, 2806, 2928, { pos: [0.1, 1.6, 6.6], look: [0.1, 1.5, 2.8], fov: 58 }, { pos: [0.1, 1.7, 7.4], look: [0.1, 1.55, 2.8], fov: 60 }), dof: [0, 0], kicks: [2840, 2870], kickAmp: 0.5, fx: { rays: 0.2, sunW: [0, 25, 40] } };
});

const _fwd = new THREE.Vector3(), _right = new THREE.Vector3(), _up = new THREE.Vector3();
export async function build() {
  buildWorld(); buildSets(); make();
  for (const k of ["hq", "shop", "board"]) SETS[k].traverse((m) => { if (!m.isMesh || !m.geometry) return; m.geometry.computeBoundingBox(); const s = new THREE.Vector3(); m.geometry.boundingBox.getSize(s); if (Math.max(s.x, s.y, s.z) > 5.5) m.castShadow = false; });
}
const resetProps = () => { if (SPOTS.fire) fire(false, 0); };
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
  if (THUMB) { if (THUMB.cam) cam = THUMB.cam; if (THUMB.noCards) { for (const c of ALL) c.hide(); for (const m of blobPool) m.visible = false; } }
  camera.fov = cam.fov; camera.updateProjectionMatrix();
  camera.position.set(...cam.pos); camera.up.set(0, 1, 0); camera.lookAt(...cam.look);
  const sh = shakes(f, r.kicks || [], 0.022 * (r.kickAmp || 1));
  if (sh) { camera.getWorldDirection(_fwd); _right.crossVectors(_fwd, camera.up).normalize(); _up.crossVectors(_right, _fwd); camera.position.addScaledVector(_up, sh).addScaledVector(_right, sh * 0.5); }
  if (cam.roll) camera.rotateZ(cam.roll * D2R);
  camera.updateMatrixWorld();
  applyLight(shotLight || shot.light, cam.look, { shadowR: sets.includes("island") ? 140 : sets.includes("jungle") || sets.includes("farm") ? 28 : 20 });
  // softer, more natural shading than the usual toon two-tone
  TONE.uLambert.value = 0.85; TONE.uTerm.value = 0.6; TONE.uSideK.value = 0.78;
  view.focus = r.dof[0] || 1; view.coc = r.dof[1] || 0; view.flash = THUMB ? 0 : (r.flash || 0);
  // light fx kept subtle: tiny bloom, faint canopy shafts, no flares / leaks
  const fx = r.fx || {};
  view.bloom = fx.bloom ?? 0.15; view.rays = fx.rays || 0; view.flare = 0; view.leak = 0; view.time = f / 30;
  view.sunCol = fx.sunCol || [1.0, 0.92, 0.78]; view.ao = 0.55; view.grain = 0.022; view.split = 0.5; view.inkK = 0.6;
  if (fx.sunW) { const L = lightUV(fx.sunW); view.sun = L.uv; if (!L.front) view.rays = 0; }
  for (const c of ALL) c.sync(cardTint);
}
