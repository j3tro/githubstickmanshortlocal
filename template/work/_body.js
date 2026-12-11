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
