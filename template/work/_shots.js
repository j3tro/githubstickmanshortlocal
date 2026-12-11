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
