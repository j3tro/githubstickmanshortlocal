// "The Day Rabbits Beat Napoleon" — 1807. 1719 frames @ 30 fps.
// Realistic look (AO, grain, split-tone, soft shading) with subtle light fx — see the skill's "Enhanced graphics".
import * as THREE from "three";
import { scene, camera, view } from "./main.js";
import * as C from "./cast.js";
import { Card, stickCard } from "./cast.js";
import { buildWorld, worldFrame, applyLight, SPOTS, SETS, cardTint, PRESETS } from "./world.js";
import { buildSets } from "./sets.js";
import { TONE } from "./shade.js";
import { FIRE, fireFrame } from "./fire.js";
import { overflowReport as OFR, keepInFrame } from "./overflow.js";
import { SEA, seaFrame, rainFrame, handheld, orbitCam, waveH } from "./sea.js";
import { clamp, lerp, inv, smooth, smoother, easeOut, easeIn, backOut, hash, walk, idle, blinkAt, shakes, glide } from "./motion.js";

export const TOTAL = 1719;
const D2R = Math.PI / 180;
const _Q = new URLSearchParams(location.search);
const THUMB = _Q.get("thumb") ? JSON.parse(_Q.get("thumb")) : null;
const MOVES_ON = _Q.get("moves") === "1", PREV = _Q.get("prev") === "1";
let MOVES = [];
export const setMoves = (m) => { MOVES = m; };
export const blurAt = (f) => MOVES_ON && MOVES.some(([t, d]) => f >= t - d / 2 - 1 && f < t + d / 2 + 1);

MOVES = [[245, 14, "push"], [343, 12], [519, 14, "push"], [686, 12], [733, 12], [849, 12], [908, 12], [1037, 12], [1149, 12], [1187, 12], [1252, 12], [1502, 14, "push"]];

const G0 = { sat: 0.95, contrast: 1.07, lift: [0.012, 0.012, 0.014], gain: [1, 1, 1], exposure: 1 };
PRESETS.meadow = { ...PRESETS.day, az: 40, el: 42, lit: [1.6, 1.5, 1.28], shade: [0.42, 0.46, 0.56], card: [1, 0.98, 0.94], fog: "#b8c8c8", fogNear: 60, fogFar: 380, grade: { ...G0, sat: 0.96 } };
PRESETS.meadowLate = { ...PRESETS.golden, az: 20, el: 18, lit: [1.6, 1.25, 0.9], shade: [0.4, 0.38, 0.5], card: [1, 0.94, 0.86], fog: "#c8b8a0", fogNear: 60, fogFar: 380, grade: { ...G0 } };
PRESETS.board = { ...PRESETS.day, az: 200, el: 45, lit: [1.3, 1.2, 1.0], shade: [0.34, 0.3, 0.3], lift: [0.04, 0.035, 0.03], card: [1, 0.96, 0.9], fog: "#3a3028", fogNear: 20, fogFar: 60, grade: { ...G0 } };

const ALL = [];
const add = (c) => { scene.add(c.root); c.hide(); ALL.push(c); return c; };
const decor = (c) => { c.decor = true; return c; };
const label = (c, box) => { c.label = true; c.box = box; return add(c); };
const lab = (c, box) => Object.assign(c, { label: true, box });
const P = {}, blobPool = [], pools = {}, used = {};
const pool = (k, n, mk) => { pools[k] = []; for (let i = 0; i < n; i++) pools[k].push(add(mk(i))); };
const DUMMY = { set() { return DUMMY; }, mesh: { rotation: {} }, root: { position: {} } };
const take = (k) => pools[k][used[k]++] || DUMMY;

const IMPACT = "Impact, 'Arial Black', sans-serif";
const txt = (p, s, x, y, size, col = "#231a28", font = "Georgia, serif", outline = 0) => { const g = p.g; g.save(); g.textAlign = "center"; g.font = `bold ${size}px ${font}`; let sz = size; while (sz > 16 && g.measureText(s).width > 540) { sz -= 4; g.font = `bold ${sz}px ${font}`; } if (outline) { g.lineJoin = "round"; g.lineWidth = outline; g.strokeStyle = "#1d1424"; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); g.restore(); };
const paper = (p, x0 = 60, y0 = 120, x1 = 540, y1 = 900, col = "#efe6cc") => { p.poly([[x0, y0], [x1, y0 + 8], [x1 - 6, y1], [x0 + 4, y1 - 6]], col, 8); };
const drawCal = (p, s) => { paper(p, 80, 160, 520, 800, "#f2ecdc"); p.poly([[80, 160], [520, 168], [520, 330], [80, 330]], s.bar || "#2a5a8a", 8); txt(p, s.top || "YEAR", 300, 280, s.tsize || 76, "#f2ecdc"); txt(p, String(s.y ?? "1970"), 300, 620, s.size || 170, "#2a2420"); if (s.sub) txt(p, s.sub, 300, 740, s.ssize || 50, "#8a2a24"); };
const drawName = (p, s) => { p.poly([[20, 400], [580, 400], [580, 620], [20, 620]], "#efe9dc", 8); p.poly([[20, 400], [70, 400], [70, 620], [20, 620]], s.bar || "#2a5a8a", 0); txt(p, s.a, 320, 500, s.asize || 78, "#2a2420", IMPACT); txt(p, s.b || "", 320, 585, s.bsize || 42, "#5a5048"); };
const drawBig = (p, s) => { p.poly([[30, 340], [570, 340], [570, 660], [30, 660]], s.bg || "#8a2a24", 8); txt(p, s.n, 300, 530, s.size || 150, "#f2ecdc", IMPACT, 10); txt(p, s.l || "", 300, 625, s.lsize || 52, "#e8c870", IMPACT, 6); };
const drawBubble = (p, s) => { p.ell(300, 400, 270, 200, "#f6f2ea", 9); p.poly([[200, 570], [150, 730], [290, 600]], "#f6f2ea", 7); (s.lines || []).forEach((l, i) => txt(p, l, 300, 430 + i * 100 - ((s.lines.length - 1) * 50), s.size || 100, s.col || "#231a28", s.font || IMPACT)); };
const drawFlash = (p, s) => { const k = s.k || 0; const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k); const r = 120 + 300 * k; const gr = g.createRadialGradient(300, 600, 10, 300, 600, r); gr.addColorStop(0, "#fff6c0"); gr.addColorStop(0.35, "#ffb040"); gr.addColorStop(0.7, "rgba(200,70,20,0.7)"); gr.addColorStop(1, "rgba(80,40,30,0)"); g.fillStyle = gr; g.beginPath(); g.arc(300, 600, r, 0, 7); g.fill(); g.restore(); };
const RCOL = ["#e8e2d6", "#a8865e", "#8a7a6a", "#d8c8b0", "#5a4a3e"];
const drawRabbit = (p, s) => { const g = p.g, ph = s.ph || 0, hop = s.hop ? Math.abs(Math.sin(ph)) : 0, col = RCOL[(s.c || 0) % 5]; g.save(); g.translate(0, -hop * 70);
  p.ell(330, 945, 46, 18, col, 6); p.ell(300, 875, 110, 82, col, 9); p.ell(195, 850, 30, 28, "#f6f2ea", 6);
  p.poly([[372, 790], [352, 640], [376, 600], [400, 640], [398, 790]], col, 7); p.poly([[404, 790], [410, 650], [440, 616], [452, 660], [426, 795]], col, 7);
  p.poly([[366, 760], [362, 660], [380, 632], [390, 760]], "#f0b8b8", 0);
  p.ell(405, 800, 66, 56, col, 9); p.dot(428, 788, 11); p.ell(466, 810, 10, 8, "#e88a9a", 3); if (s.chew) p.ell(470, 840, 10, 6 + 5 * Math.abs(Math.sin(ph * 3)), "#5a3a2a", 2);
  g.restore(); };
const drawMap = (p, s) => { paper(p, 20, 140, 580, 900, "#e8dcbc"); txt(p, "EUROPE 1807", 300, 230, 64, "#3a2a1e", IMPACT);
  const C = [["AUSTRIA", 380, 560], ["PRUSSIA", 330, 380], ["RUSSIA", 460, 760]]; p.ell(170, 520, 70, 90, "#3a5a9a", 6); txt(p, "FRANCE", 170, 530, 36, "#f2ecdc", IMPACT);
  C.forEach(([n, x, y], i) => { p.ell(x, y, 110, 70, "#b8a888", 5); txt(p, n, x, y + 14, 40, "#3a2a1e", IMPACT); const k = (s.k || 0) - i; if (k > 0) { const sc = lerp(1.6, 1, Math.min(1, k)); const g = p.g; g.save(); g.translate(x, y + 62); g.rotate(-0.12); g.scale(sc, sc); txt(p, "BEATEN", 0, 18, 44, "#c82a2a", IMPACT, 0); g.restore(); } }); };
const drawTreaty = (p, s) => { paper(p, 60, 100, 540, 940, "#f2ead4"); txt(p, "TREATY", 300, 240, 80, "#2a2420", "Georgia, serif"); txt(p, "OF TILSIT", 300, 330, 60, "#2a2420", "Georgia, serif"); for (let i = 0; i < 7; i++) p.stroke([[120, 420 + i * 50], [480 - (i % 3) * 40, 420 + i * 50]], 5, "#8a8070"); txt(p, "July 1807", 300, 820, 48, "#6a2a2a", "Georgia, serif"); const k = s.k || 0; if (k > 0) { const g = p.g; g.save(); g.globalAlpha = Math.min(1, k); txt(p, "Napoleon", 300, 900, 54, "#1a2a6a", "Brush Script MT, cursive"); g.restore(); } };
const drawWild = (p, s) => { paper(p, 40, 160, 560, 860, "#efe8d4"); txt(p, "WILD", 300, 330, 120, "#2a2420", IMPACT); txt(p, "RABBITS", 300, 470, 100, "#2a2420", IMPACT); if ((s.k || 0) > 0) { p.stroke([[80, 250], [520, 520]], 22, "#c82a2a"); p.stroke([[520, 250], [80, 520]], 22, "#c82a2a"); } if ((s.t || 0) > 0) { txt(p, "TAME ONES", 300, 670, 90, "#2a6a3a", IMPACT); txt(p, "from farmers", 300, 780, 56, "#2a6a3a", "Georgia, serif"); } };
const drawThought = (p, s) => { p.ell(300, 420, 260, 190, "#f6f2ea", 9); p.ell(170, 650, 40, 30, "#f6f2ea", 6); p.ell(120, 730, 22, 18, "#f6f2ea", 5); p.poly([[250, 330], [300, 320], [380, 520], [350, 540]], "#f08a2a", 6); p.poly([[290, 320], [270, 250], [300, 300], [320, 240], [315, 318]], "#4a9a3a", 5); txt(p, "DINNER!", 300, 600 - 40, 70, "#231a28", IMPACT); };

function make() {
  for (const n of ["napoleon", "berthier", "coachman", "farmerr"]) P[n] = add(stickCard(n));
  P.cal = label(new Card(drawCal, { h: 1.0, sole: 0.5 }), [80, 160, 520, 800]);
  P.name = label(new Card(drawName, { h: 1.0, sole: 0.5 }), [20, 400, 580, 620]);
  P.big = label(new Card(drawBig, { h: 1.0, sole: 0.5 }), [30, 340, 570, 660]);
  P.map = label(new Card(drawMap, { h: 2.4, sole: 0.5 }), [20, 140, 580, 900]);
  P.treaty = label(new Card(drawTreaty, { h: 2.4, sole: 0.5 }), [60, 100, 540, 940]);
  P.wild = label(new Card(drawWild, { h: 2.4, sole: 0.5 }), [40, 160, 560, 860]);
  P.thought = label(new Card(drawThought, { h: 1.0, sole: 0.5 }), [40, 230, 560, 750]);
  pool("bub", 3, () => lab(new Card(drawBubble, { h: 1.0, sole: 0.5 }), [30, 200, 570, 730]));
  pool("hunt", 5, () => stickCard("hunter"));
  pool("rab", 70, () => decor(new Card(drawRabbit, { h: 0.62, aspect: 1, sole: 0.97 })));
  pool("puff", 10, () => decor(new Card((p, s) => C.drawPuff(p, s.k || 0, s.c || "#e8e4dc"), { h: 1.0, sole: 0.6 })));
  const blobTex = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d"); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(20,18,16,0.55)"); gr.addColorStop(0.55, "rgba(20,18,16,0.28)"); gr.addColorStop(1, "rgba(20,18,16,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -4 })); m.rotation.x = -Math.PI / 2; m.userData.noAux = true; m.renderOrder = 2; m.visible = false; scene.add(m); blobPool.push(m); }
}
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

const SHOTS = [];
const S = (a, b, light, sets, fn) => SHOTS.push({ a, b, light, sets, fn });
const FD = ["field"], BD = ["board"];
const BX = 1200;
const cam = (f, a, b, p0, l0, p1, l1, fov = 50, fov1 = fov) => glide(f, a, b, { pos: p0, look: l0, fov }, { pos: p1, look: l1, fov: fov1 });
const NP = [0, 0, 2], CAR = [5.5, 9];
const hunt = (pos, st, facing = 1) => crowdA("hunt", pos, st, facing, 0.4);
/** cage doors: open from frame 690 on (staggered) */
const doorsAt = (f) => SPOTS.doors.forEach((d, i) => { d.rotation.x = -1.9 * smoother(inv(688 + i * 2, 702 + i * 2, f)); });
const rab = (x, z, f, i, o = {}) => { take("rab").set([x, o.y || 0, z], { ph: f / 2.2 + i * 1.7, hop: o.hop ?? 1, c: i, chew: o.chew }, o.fc ?? (i % 2 ? 1 : -1), o.s || 1); };
const startOf = (i) => [-4.5 + (i % 6) * 1.8 + (((i / 6) | 0) % 3 - 1) * 0.3, -4.0 + (((i / 18) | 0) % 2) * 0.12];
/** n rabbits leave their cage spots and gather in a ring around P (x,z) between f0 and f0+dur */
function swarm(f, f0, dur, n, P, { r0 = 0.55, dr = 0.26, from = null, squash = 0.7, jitter = 1 } = {}) {
  for (let i = 0; i < n; i++) {
    const s = from ? from(i) : startOf(i), a = i * 2.399, r = r0 + (i % 6) * dr;
    const t = [P[0] + Math.cos(a) * r, P[1] + Math.sin(a) * r * squash];
    const d0 = f0 + (i % 10) * 2, e = smoother(inv(d0, d0 + dur, f));
    const wob = jitter * 0.08 * Math.sin(f / 5 + i);
    rab(lerp(s[0], t[0], e) + wob, lerp(s[1], t[1], e), f, i, { fc: t[0] >= s[0] ? 1 : -1 });
  }
}

// In 1807, Napoleon Bonaparte was the most feared man in Europe.
S(0, 154, "meadow", FD, (f) => { doorsAt(0);
  actor("napoleon", NP, life(f, 1, { expr: "smug", armR: { a: 40, b: 120 } }), 1);
  for (let i = 0; i < 3; i++) hunt([-2.2 + i * 0.8, 0, -0.6], life(f, 5 + i, { expr: "stern", prop: "musket" }), 1);
  P.cal.set([1.1, 2.4, 3.2], { top: "FRANCE", y: "1807", bar: "#2a3a8a" }, 1, pop(f, 14, 0.2, 0.75));
  return { cam: cam(f, 0, 154, [0.5, 0.9, 7.6], [0, 1.5, 2], [0.35, 1.1, 5.4], [0, 1.45, 2], 50), dof: [0, 0], fx: { bloom: 0.15 } };
});
// He had crushed Austria, Prussia and Russia.
S(155, 244, "board", BD, (f) => { P.map.set([BX, 2.1, -3.6], { k: Math.max(0, (f - 162) / 22) }, 1, 1);
  return { cam: cam(f, 155, 244, [BX, 2.1, -0.6], [BX, 2.1, -3.6], [BX, 2.1, -0.9], [BX, 2.1, -3.6], 46), dof: [0, 0], hand: 0.4, kicks: [166, 188, 210], kickAmp: 0.3, fx: {} }; });
// But one summer afternoon, he was forced to retreat.
S(245, 342, "meadow", FD, (f) => { doorsAt(0);
  const x = lerp(3, -2.4, inv(245, 342, f));
  actor("napoleon", [x, 0, 4], life(f, 2, { expr: "horrified", view: "side", run: 1, step: f / 1.6, armR: { a: 150, b: 30 } }), -1);
  for (let i = 0; i < 12; i++) rab(x + 1.6 + (i % 4) * 0.5 + Math.sin(i) * 0.3, 4 + ((i / 4) | 0) * 0.5 - 0.4, f, i, { fc: -1 });
  return { cam: { pos: [x + 1.1, 1.3, 9.8], look: [x + 1.1, 0.8, 4], fov: 50 }, dof: [0, 0], hand: 1.0, fx: {} };
});
// By rabbits.
S(343, 380, "meadow", FD, (f) => { doorsAt(0);
  rab(0, 3, f, 0, { hop: 0, chew: true, fc: 1 }); rab(-0.5, 2.2, f, 1, { hop: 0, fc: 1 }); rab(0.6, 2.0, f, 3, { hop: 0, chew: true, fc: -1 });
  return { cam: cam(f, 343, 380, [0.35, 0.28, 4.3], [0, 0.26, 3], [0.3, 0.27, 4.1], [0, 0.26, 3], 48), dof: [0, 0], kicks: [345], kickAmp: 0.5, fx: {} };
});
// After signing a peace treaty, Napoleon wanted to celebrate with a rabbit hunt.
S(381, 518, "board", BD, (f) => { P.treaty.set([BX, 2.1, -3.6], { k: inv(395, 430, f) }, 1, 1);
  return { cam: cam(f, 381, 518, [BX, 2.1, -0.7], [BX, 2.1, -3.6], [BX + 0.1, 2.0, -1.1], [BX, 2.0, -3.6], 46), dof: [0, 0], hand: 0.4, fx: {} }; });
// So his chief of staff, Berthier, had hundreds of rabbits rounded up and caged.
S(519, 685, "meadow", FD, (f) => { doorsAt(0);
  actor("berthier", [-1.0, 0, -2.3], life(f, 3, { expr: "smug", armR: { a: 120, b: 30 } }), 1);
  for (let i = 0; i < 18; i++) { const s = startOf(i); rab(s[0], s[1], f, i, { hop: 0, chew: i % 3 === 0, s: 0.9 }); }
  P.name.set([-1.0, 0.55, -1.9], { a: "BERTHIER", asize: 76, b: "Chief of staff" }, 1, pop(f, 545, 0.2, 0.9));
  return { cam: orbitCam(f, 519, 685, [-1.0, 1.0, -3.0], { r0: 6.4, r1: 5.4, a0: -22, a1: 12, y0: 1.9, y1: 1.6, fov: 50 }), dof: [0, 0], fx: {} };
});
// The cages opened.
S(686, 732, "meadow", FD, (f) => { doorsAt(f);
  for (let i = 0; i < 18; i++) { const s = startOf(i); rab(s[0], s[1], f, i, { hop: 0, s: 0.9 }); }
  return { cam: cam(f, 686, 732, [1.9, 1.1, 1.4], [-0.6, 0.4, -4], [1.7, 1.0, 1.0], [-0.6, 0.4, -4], 50), dof: [0, 0], kicks: [690], kickAmp: 0.3, fx: {} };
});
// The hunters raised their guns.
S(733, 787, "meadow", FD, (f) => { doorsAt(f);
  const up = smoother(inv(740, 760, f));
  for (let i = 0; i < 4; i++) hunt([-3 + i * 1.3, 0, 5 + (i % 2) * 0.4], life(f, 10 + i, { expr: "stern", prop: "musket", armR: { a: lerp(40, 150, up), b: lerp(20, 80, up) } }), -1);
  actor("napoleon", [2.4, 0, 5.6], life(f, 1, { expr: "smug", prop: "musket", armR: { a: lerp(40, 150, up), b: lerp(20, 80, up) } }), -1);
  return { cam: cam(f, 733, 787, [6.6, 1.5, 3.6], [0, 1.3, 5.2], [6.2, 1.5, 3.9], [0, 1.3, 5.2], 50), dof: [0, 0], fx: {} };
});
// But the rabbits didn't run away.
S(788, 848, "meadow", FD, (f) => { doorsAt(f);
  for (let i = 0; i < 18; i++) { const s = startOf(i); rab(s[0], s[1] + 1.2 + (i % 3) * 0.35, f, i, { hop: 0, chew: i % 2 === 0, fc: i % 2 ? 1 : -1 }); }
  return { cam: cam(f, 788, 848, [0.4, 0.55, 0.9], [0, 0.3, -3], [0.3, 0.5, 0.6], [0, 0.3, -3], 50), dof: [0, 0], fx: {} };
});
// They ran straight at Napoleon.
S(849, 907, "meadow", FD, (f) => { doorsAt(f);
  actor("napoleon", NP, life(f, 1, { expr: "worried", prop: "musket", armR: { a: 120, b: 60 } }), 1);
  swarm(f, 849, 50, 24, [NP[0], NP[2]], { r0: 0.7, from: (i) => { const s = startOf(i); return [s[0], s[1] + 1.2 + (i % 3) * 0.35]; } });
  return { cam: cam(f, 849, 907, [1.4, 0.45, -2.2], [0, 0.9, 2], [1.2, 0.5, -1.6], [0, 0.9, 2], 52), dof: [0, 0], fx: {} };
});
// Hundreds of them. Swarming his legs.
S(908, 991, "meadow", FD, (f) => { doorsAt(f);
  actor("napoleon", NP, life(f, 1, { expr: "horrified", armR: { a: 165, b: 20 }, armL: { a: 165, b: 20 } }), 1);
  swarm(f, 880, 30, 60, [NP[0], NP[2]], { r0: 0.55, dr: 0.32, jitter: 1.5 });
  return { cam: cam(f, 908, 991, [2.8, 1.9, 7.0], [0, 0.6, 2], [2.4, 1.6, 6.2], [0, 0.6, 2], 50), dof: [0, 0], kicks: [910, 945], kickAmp: 0.25, fx: {} };
});
// Climbing his boots.
S(992, 1036, "meadow", FD, (f) => { doorsAt(f);
  actor("napoleon", NP, life(f, 1, { expr: "horrified", armR: { a: 165, b: 20 } }), 1);
  for (let i = 0; i < 6; i++) { const cl = (Math.sin(f / 6 + i * 1.3) + 1) * 0.5; rab(-0.45 + i * 0.18, NP[2] + 0.12 + (i % 2) * 0.05, f, i, { y: i % 2 ? cl * 0.35 : 0, hop: i % 2 ? 0 : 1, fc: i < 3 ? 1 : -1 }); }
  return { qaClose: true, cam: cam(f, 992, 1036, [0.5, 0.75, 4.0], [0, 0.6, 2], [0.45, 0.7, 3.7], [0, 0.6, 2], 50), dof: [0, 0], hand: 1.2, fx: {} };
});
// His men swung sticks.
S(1037, 1091, "meadow", FD, (f) => { doorsAt(f);
  for (let i = 0; i < 3; i++) hunt([-2.4 + i * 2.2, 0, 3.4 + (i % 2) * 0.6], life(f, 10 + i, { expr: "worried", prop: "stick", armR: { a: 90 + 70 * Math.sin(f / 3 + i), b: 20 } }), i === 2 ? -1 : 1);
  swarm(f, 880, 30, 40, [0, 3.4], { r0: 0.9, dr: 0.4, jitter: 2 });
  return { cam: cam(f, 1037, 1091, [0.4, 1.8, 9.2], [0, 1.0, 3.5], [0.2, 1.7, 8.6], [0, 1.0, 3.5], 52), dof: [0, 0], fx: {} };
});
// The coachmen cracked their whips.
S(1092, 1148, "meadow", FD, (f) => { doorsAt(f);
  const ca = [3.6, 0, 7.6], sw = Math.sin(f / 4);
  actor("coachman", ca, life(f, 6, { expr: "stern", prop: "stick", armR: { a: 110 + 60 * sw, b: 30 } }), -1);
  for (const fc of [1102, 1120, 1138]) if (f >= fc && f < fc + 10) take("puff").set([2.9, 2.0, 7.7], { k: inv(fc, fc + 10, f), c: "#f2ecdc" }, 1, 0.5);
  swarm(f, 1040, 30, 14, [3.2, 7.4], { r0: 0.7, dr: 0.3, jitter: 2 });
  return { cam: cam(f, 1092, 1148, [1.4, 1.6, 11.4], [3.6, 1.3, 7.6], [1.6, 1.6, 11.0], [3.6, 1.3, 7.6], 50), dof: [0, 0], kicks: [1102, 1120, 1138], kickAmp: 0.25, fx: {} };
});
// Nothing worked.
S(1149, 1186, "meadow", FD, (f) => { doorsAt(f);
  actor("napoleon", NP, life(f, 1, { expr: "horrified", armR: { a: 165, b: 20 } }), 1);
  swarm(f, 880, 30, 70, [NP[0], NP[2]], { r0: 0.6, dr: 0.36, jitter: 2 });
  return { cam: cam(f, 1149, 1186, [0.6, 6.5, 9.5], [0, 0.4, 2], [0.5, 6.8, 9.9], [0, 0.4, 2], 50), dof: [0, 0], fx: {} };
});
// The emperor ran for his carriage.
S(1187, 1251, "meadow", FD, (f) => { doorsAt(f);
  const e = inv(1187, 1251, f), x = lerp(0, 3.8, e), z = lerp(2, 7.4, e);
  actor("napoleon", [x, 0, z], life(f, 2, { expr: "horrified", view: "side", run: 1, step: f / 1.5, armR: { a: 150, b: 30 } }), 1);
  for (let i = 0; i < 30; i++) { const lag = 0.8 + (i % 6) * 0.35, a = i * 2.399; rab(x - lag * 0.6 + Math.cos(a) * 0.5, z - lag + Math.sin(a) * 0.4, f, i, { fc: 1 }); }
  return { cam: { pos: [x - 3.4, 1.6, z + 4.6], look: [x, 1.0, z], fov: 52 }, dof: [0, 0], hand: 1.0, fx: {} };
});
// But the rabbits split in two, surrounded it, and some even jumped inside.
S(1252, 1393, "meadow", FD, (f) => { doorsAt(f);
  const n = 56;
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, d0 = 1252 + (i % 14) * 3, e = smoother(inv(d0, d0 + 60, f));
    const a0 = -2.6, a1 = a0 + side * (0.6 + (i % 7) * 0.5), a = lerp(a0, a1, e), r = lerp(4.5 + (i % 5) * 0.5, 2.0 + (i % 4) * 0.35, e);
    let x = CAR[0] + Math.cos(a) * r, z = CAR[1] + Math.sin(a) * r, y = 0;
    if (i % 9 === 0) { const j = smoother(inv(1330 + (i % 4) * 6, 1350 + (i % 4) * 6, f)); y = Math.sin(j * Math.PI) * 0.9 + j * 1.25; const tx = CAR[0] - 0.4, tz = CAR[1] + 0.2; x = lerp(x, tx, j); z = lerp(z, tz, j); }
    rab(x, z, f, i, { y, fc: side });
  }
  return { cam: cam(f, 1252, 1393, [-0.6, 3.4, 15.0], [CAR[0] - 0.6, 0.4, CAR[1]], [-0.2, 3.8, 15.6], [CAR[0], 0.2, CAR[1]], 50), dof: [0, 0], fx: {} };
});
// You see, Berthier's men never caught wild rabbits.
S(1394, 1501, "board", BD, (f) => { P.wild.set([BX, 2.1, -3.6], { k: f >= 1440 ? 1 : 0 }, 1, 1);
  return { cam: cam(f, 1394, 1501, [BX, 2.1, -0.6], [BX, 2.1, -3.6], [BX, 2.1, -1.0], [BX, 2.1, -3.6], 46), dof: [0, 0], hand: 0.4, kicks: [1440], kickAmp: 0.4, fx: {} }; });
// They bought tame ones from local farmers.
S(1502, 1578, "meadowLate", FD, (f) => { doorsAt(f);
  actor("farmerr", [-6.6, 0, 11], life(f, 8, { expr: "joy", prop: "basket", armR: { a: 70, b: 20 } }), 1);
  hunt([-5.7, 0, 11.4], life(f, 9, { expr: "smug", armR: { a: 100, b: 40 } }), -1);
  for (let i = 0; i < 4; i++) rab(-6.9 + i * 0.5, 11.8 + (i % 2) * 0.2, f, i + 3, { hop: 0, chew: true });
  P.name.set([-6.4, 0.5, 11.6], { a: "TAME RABBITS", asize: 70, b: "bought from local farms" }, 1, pop(f, 1515, 0.2, 0.9));
  return { cam: cam(f, 1502, 1578, [-5.4, 1.5, 15.0], [-6.0, 1.1, 11], [-5.6, 1.45, 14.4], [-6.0, 1.1, 11], 50), dof: [0, 0], fx: {} };
});
// And when the rabbits saw Napoleon, they thought he was bringing their dinner. (hard cut)
S(1579, 1718, "meadowLate", FD, (f) => { doorsAt(f);
  actor("napoleon", [4.5, 0, 7.6], life(f, 1, { expr: "horrified", armR: { a: 160, b: 30 } }), -1);
  for (let i = 0; i < 9; i++) rab(3.2 + (i % 3) * 0.45, 5.4 + ((i / 3) | 0) * 0.55, f, i, { hop: 0, chew: i % 2 === 0, fc: 1 });
  P.thought.set([2.95, 0.95, 5.0], {}, 1, pop(f, 1640, 0.2, 0.8));
  return { cam: cam(f, 1579, 1718, [3.0, 0.45, 2.6], [4.2, 0.9, 7.4], [3.1, 0.5, 3.2], [4.2, 1.0, 7.4], 50), dof: [0, 0], fx: {} };
});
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
