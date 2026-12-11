// Stickman cast (shared) + "The Great Emu War" soldiers, farmers and the emu.
// Flat 2D canvas-drawn billboard cards: pure-white wobbly heads with uneven plum-black ink, round white eyes with dot
// pupils, bold brows, tiny mouths, NO nose, flat-colour outfit blobs, thin black stick limbs, ink-dot hands, no feet.
// Design space 600 x 1000 units, soles at y = 975 (the Card transform maps it into the world).
import * as THREE from "three";
import { Pen } from "./toonbase.js";
import { LAYER_CARD, maskMaterialFor, camera, W, H } from "./main.js";

export const INK = "#1d1424";
const WHITE = "#ffffff";
const rad = (d) => (d * Math.PI) / 180;
const rnd = (seed, k) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const mixc = (a, b, t) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
const dark = (c, k = 0.72) => mixc(c, "#1a1030", 1 - k);

// ---------------- outfits ----------------
export const OUTFITS = {
  troffea: { body: "dress", main: "#b5523a", trim: "#7a3424", apron: "#efe6d0", hat: "coif", hatCol: "#f6f2e8", seed: 101 },
  husband: { body: "tunic", main: "#6a7a3a", belt: "#4a3020", pants: "#5a4632", hat: "hood", hatCol: "#5a6a2e", seed: 103 },
  folkA: { body: "tunic", main: "#8a5a3a", belt: "#3a2418", pants: "#4a3a2a", hat: "hood", hatCol: "#7a4a2e", seed: 105 },
  folkB: { body: "dress", main: "#4a6a9a", trim: "#34507a", hat: "coif", hatCol: "#f1ece0", seed: 107 },
  folkC: { body: "tunic", main: "#9a3a3a", belt: "#3a2418", pants: "#3a3a4a", hat: "beret", hatCol: "#2f3a5a", seed: 109 },
  folkD: { body: "dress", main: "#7a8a4a", trim: "#5a6a34", apron: "#efe6d0", hat: "coif", hatCol: "#f3efe4", seed: 111 },
  folkE: { body: "tunic", main: "#4a6a6a", belt: "#2a2018", pants: "#5a4632", hat: null, seed: 113 },
  folkF: { body: "dress", main: "#9a6a8a", trim: "#7a4a6a", hat: "coif", hatCol: "#f6f2e8", seed: 115 },
  doctor1: { body: "frock", robe: true, main: "#2a2430", shirt: "#f3ede0", tie: "#f3ede0", hat: "beret", hatCol: "#1f1a24", seed: 117 },
  doctor2: { body: "frock", robe: true, main: "#7a2a30", shirt: "#f3ede0", tie: "#f3ede0", hat: "beret", hatCol: "#4a1a20", seed: 119 },
  mayor: { body: "frock", robe: true, stout: true, main: "#3a2a5a", shirt: "#f3ede0", tie: "#d9b45a", hat: "beret", hatCol: "#5a2a2a", seed: 121, chain: true },
  council1: { body: "frock", robe: true, main: "#4a3a2a", shirt: "#f3ede0", tie: "#f3ede0", hat: "beret", hatCol: "#2a2a2a", seed: 123 },
  council2: { body: "frock", robe: true, main: "#2a4a3a", shirt: "#f3ede0", tie: "#f3ede0", hat: "beret", hatCol: "#3a2020", seed: 125 },
  worker: { body: "tunic", main: "#a08a5a", belt: "#4a3020", pants: "#4a3a2a", hat: "hood", hatCol: "#8a7a4a", seed: 127 },
  drummer: { body: "tunic", main: "#c9a03a", belt: "#4a3020", pants: "#7a2a2a", hat: "beret", hatCol: "#7a2a2a", seed: 129 },
  piper: { body: "tunic", main: "#3a7a5a", belt: "#4a3020", pants: "#c9a03a", hat: "beret", hatCol: "#c9a03a", seed: 131 },
  crier: { body: "tunic", main: "#c03a3a", belt: "#d9b45a", pants: "#2a2a4a", hat: "beret", hatCol: "#2a2a4a", seed: 133 },
  historian: { body: "vest", main: "#6a5a4a", shirt: "#e8eef4", pants: "#3a3a4a", glasses: true, hat: null, seed: 135 },
  king: { body: "frock", stout: true, main: "#2f4a8a", shirt: "#f3ede0", tie: "#d9b45a", hat: "crown", hatCol: "#e2c25a", seed: 141, chain: true },
  captain: { body: "frock", main: "#3a3030", shirt: "#f3ede0", tie: "#f3ede0", hat: "felt", hatCol: "#2a2228", seed: 143 },
  shipwright: { body: "tunic", main: "#8a6a3a", belt: "#4a3020", pants: "#4a3a2a", apron: "#6a4a2a", hat: "beret", hatCol: "#4a3a2a", seed: 145 },
  sailor1: { body: "tunic", main: "#e8e2d4", belt: "#3a2a20", pants: "#3a4a6a", hat: "beret", hatCol: "#c0392f", seed: 147 },
  sailor2: { body: "tunic", main: "#4a6a8a", belt: "#3a2a20", pants: "#e8e2d4", hat: "hood", hatCol: "#3a5a7a", seed: 149 },
  judge1: { body: "frock", robe: true, main: "#1f1d26", shirt: "#f3ede0", tie: "#f3ede0", hat: "beret", hatCol: "#1a1820", seed: 151 },
  judge2: { body: "frock", robe: true, main: "#3a1f26", shirt: "#f3ede0", tie: "#f3ede0", hat: "beret", hatCol: "#2a1018", seed: 153 },
  lustig: { body: "frock", main: "#2a2c3a", shirt: "#f3ede0", tie: "#8a2a3a", hat: "fedora", hatCol: "#4a4a52", seed: 161, pinstripe: true },
  poisson: { body: "frock", stout: true, main: "#6a4a32", shirt: "#f3ede0", tie: "#2a4a6a", hat: "bowler", hatCol: "#2a2228", seed: 163 },
  dealer1: { body: "frock", main: "#4a4a42", shirt: "#f3ede0", tie: "#6a2a2a", hat: "bowler", hatCol: "#3a3030", seed: 165 },
  dealer2: { body: "frock", main: "#3a4a5a", shirt: "#f3ede0", tie: "#c9a03a", hat: "felt", hatCol: "#5a4a3a", seed: 167 },
  dealer3: { body: "frock", stout: true, main: "#5a3a3a", shirt: "#f3ede0", tie: "#2a2a2a", hat: "bowler", hatCol: "#2a2a2a", seed: 169 },
  dealer4: { body: "frock", main: "#4a5a3a", shirt: "#f3ede0", tie: "#3a3a6a", hat: "cap", hatCol: "#5a5a52", seed: 171 },
  official: { body: "frock", stout: true, main: "#2a2a30", shirt: "#f3ede0", tie: "#f3ede0", hat: "top", hatCol: "#1f1d24", seed: 173 },
  mp1: { body: "frock", main: "#1f1d26", shirt: "#f3ede0", tie: "#1f1d26", hat: "top", hatCol: "#1a1820", seed: 181, mustache: "#3a2a20" },
  mp2: { body: "frock", stout: true, main: "#3a2a24", shirt: "#f3ede0", tie: "#6a2a2a", hat: "top", hatCol: "#2a2228", seed: 183 },
  mp3: { body: "frock", main: "#2a3448", shirt: "#f3ede0", tie: "#f3ede0", hat: "top", hatCol: "#1f1d24", seed: 185, beard: "#8a8a88" },
  mp4: { body: "frock", stout: true, main: "#4a3a2e", shirt: "#f3ede0", tie: "#2a4a6a", hat: "bowler", hatCol: "#2a2228", seed: 187, mustache: "#6a4a30" },
  disraeli: { body: "frock", main: "#1c1a22", shirt: "#f3ede0", tie: "#6a1a2a", hat: "wig", hatCol: "#1a1418", seed: 189, goatee: "#1a1418" },
  bazalgette: { body: "frock", main: "#2e2a26", shirt: "#f3ede0", tie: "#1f1d24", hat: "top", hatCol: "#1f1d24", seed: 191, mustache: "#3a2a1e", bigStache: true },
  navvy1: { body: "vest", main: "#6a5a42", shirt: "#d9cdb4", pants: "#3a3a3a", hat: "cap", hatCol: "#4a4038", seed: 193 },
  navvy2: { body: "vest", main: "#4a4a52", shirt: "#e0d6c0", pants: "#4a3a2a", hat: "cap", hatCol: "#5a4a3a", seed: 195, mustache: "#5a3a24" },
  lady: { body: "dress", main: "#6a4a7a", trim: "#4a3060", hat: "bonnet", hatCol: "#e8dcc0", seed: 197 },
  boy: { body: "vest", kid: true, main: "#7a5a3a", shirt: "#e8e0d0", pants: "#4a4038", hat: "cap", hatCol: "#5a4a3a", seed: 199 },
  jobs: { body: "tshirt", turtle: true, main: "#1c1b22", pants: "#3d5a8a", glasses: true, hair: "#2a2026", stubble: true, seed: 211 },
  youngjobs: { body: "tshirt", main: "#e8e0cc", pants: "#3d5a8a", hair: "#2a2026", longHair: true, seed: 213 },
  woz: { body: "flannel", main: "#8a5a3a", pants: "#4a5a7a", strap: "#3a2a20", glasses: true, hair: "#5a3a24", beard: "#5a3a24", stout: true, seed: 215 },
  sculley: { body: "frock", main: "#2a3448", shirt: "#f3ede0", tie: "#8a2a30", hair: "#c8c4bc", seed: 217 },
  board1: { body: "frock", main: "#3a3a42", shirt: "#f3ede0", tie: "#2a4a6a", hair: "#9a9690", seed: 219 },
  board2: { body: "frock", stout: true, main: "#4a3a2e", shirt: "#f3ede0", tie: "#6a2a2a", hair: "#3a2a20", glasses: true, seed: 221 },
  board3: { body: "frock", main: "#2e3a30", shirt: "#f3ede0", tie: "#c9a03a", hair: "#7a5a3a", seed: 223 },
  coder1: { body: "tshirt", main: "#3a8a7a", pants: "#3c4a6a", hair: "#4a3020", glasses: true, seed: 225 },
  coder2: { body: "tshirt", main: "#d9823a", pants: "#3c4a6a", hair: "#1a1418", seed: 227, hat: "pony", hatCol: "#1a1418" },
  coder3: { body: "flannel", main: "#4a6a9a", pants: "#4a3a2a", strap: "#2a2018", hair: "#8a6a3a", beard: "#8a6a3a", seed: 229 },
  grad1: { body: "frock", robe: true, main: "#1e1a2a", shirt: "#f3ede0", tie: "#8a1a2a", hat: "beret", hatCol: "#1a1620", seed: 231 },
  grad2: { body: "frock", robe: true, main: "#1e1a2a", shirt: "#f3ede0", tie: "#8a1a2a", hat: "beret", hatCol: "#1a1620", seed: 233 },
  fan1: { body: "tshirt", main: "#c0392f", pants: "#2f3f5a", hair: "#5a3a24", seed: 235 },
  fan2: { body: "tshirt", main: "#2f6aa3", pants: "#3a3a3a", hat: "pony", hatCol: "#c9963a", seed: 237 },
  meredith: { body: "tunic", main: "#8a7a4a", belt: "#5a3a1e", pants: "#7a6a40", hat: "cap", hatCol: "#6a5a32", mustache: "#4a3020", seed: 301 },
  soldier1: { body: "tunic", main: "#9a8a58", belt: "#5a3a1e", pants: "#7a6a40", hat: "slouch", hatCol: "#8a7048", seed: 303 },
  soldier2: { body: "tunic", main: "#8e7e50", belt: "#5a3a1e", pants: "#6e6038", hat: "slouch", hatCol: "#7a6240", seed: 305, mustache: "#6a4a2a" },
  soldier3: { body: "tunic", main: "#a09060", belt: "#5a3a1e", pants: "#7a6a40", hat: "slouch", hatCol: "#846a44", seed: 307 },
  farmer1: { body: "flannel", main: "#a8443a", pants: "#4a4a5a", strap: "#3a2a20", hat: "felt", hatCol: "#7a5a3a", seed: 311 },
  farmer2: { body: "overalls", main: "#3d5a8a", shirt: "#d9cdb4", hat: "straw", hatCol: "#e2c47a", seed: 313, beard: "#8a6a4a" },
  farmer3: { body: "vest", main: "#5a4a3a", shirt: "#e8e0d0", pants: "#4a3a2a", hat: "felt", hatCol: "#5a4a3a", seed: 315, mustache: "#6a4a30" },
  wife: { body: "dress", main: "#5a7a9a", trim: "#3a5a7a", apron: "#efe6d0", hat: "bonnet", hatCol: "#efe2c4", seed: 317 },
  minister: { body: "frock", stout: true, main: "#2a2a34", shirt: "#f3ede0", tie: "#6a2a2a", hair: "#bdb8b0", glasses: true, seed: 321 },
  mpA: { body: "frock", main: "#3a3a46", shirt: "#f3ede0", tie: "#2a4a6a", hair: "#4a3a2a", seed: 323, mustache: "#3a2a20" },
  mpB: { body: "frock", stout: true, main: "#4a3a2e", shirt: "#f3ede0", tie: "#6a5a2a", hair: "#9a9690", seed: 325 },
  mpC: { body: "frock", main: "#2e3a30", shirt: "#f3ede0", tie: "#8a2a30", hair: "#2a2026", seed: 327, glasses: true },
  hussar1: { body: "frock", main: "#2a4a8a", shirt: "#e8c45a", tie: "#e8c45a", hat: "shako", hatCol: "#1e1c24", mustache: "#3a2a1e", seed: 501 },
  hussar2: { body: "frock", main: "#24427e", shirt: "#e8c45a", tie: "#e8c45a", hat: "shako", hatCol: "#1e1c24", mustache: "#6a4a2a", bigStache: true, seed: 503 },
  hussar3: { body: "frock", main: "#2e5090", shirt: "#e8c45a", tie: "#e8c45a", hat: "shako", hatCol: "#1e1c24", seed: 505 },
  inf1: { body: "frock", main: "#ecebe4", shirt: "#f3ede0", tie: "#c0392f", hat: "cap", hatCol: "#2a2a30", seed: 511 },
  inf2: { body: "frock", main: "#e6e4dc", shirt: "#f3ede0", tie: "#c0392f", hat: "cap", hatCol: "#2a2a30", mustache: "#4a3020", seed: 513 },
  inf3: { body: "frock", main: "#ecebe4", shirt: "#f3ede0", tie: "#c0392f", hat: "cap", hatCol: "#2a2a30", seed: 515, stout: true },
  inf4: { body: "frock", main: "#e2e0d8", shirt: "#f3ede0", tie: "#c0392f", hat: "cap", hatCol: "#2a2a30", mustache: "#2a2026", seed: 517 },
  officer: { body: "frock", main: "#ecebe4", shirt: "#f3ede0", tie: "#e8c45a", hat: "bicorne", hatCol: "#1e1c24", mustache: "#5a3a24", bigStache: true, seed: 521, chain: true },
  emperor: { body: "frock", robe: true, main: "#f2efe6", shirt: "#f3ede0", tie: "#c0392f", hat: "nightcap", hatCol: "#f6f3ea", seed: 523 },
  seller: { body: "vest", main: "#6a4a32", shirt: "#e8dcc4", pants: "#3a3a40", hat: "felt", hatCol: "#4a3a2a", beard: "#5a4a3a", seed: 525 },
  otto1: { body: "tunic", main: "#a83a2a", belt: "#e8c45a", pants: "#f3ede0", hat: "turban", hatCol: "#f3ede0", mustache: "#2a2026", seed: 531 },
  otto2: { body: "tunic", main: "#2a6a4a", belt: "#e8c45a", pants: "#f3ede0", hat: "turban", hatCol: "#f3ede0", mustache: "#3a2a20", seed: 533 },
  otto3: { body: "tunic", main: "#a83a2a", belt: "#e8c45a", pants: "#e8dcc4", hat: "turban", hatCol: "#efe6d0", seed: 535 },
  ottoCmd: { body: "frock", robe: true, main: "#2a5a7a", shirt: "#f3ede0", tie: "#e8c45a", hat: "turban", hatCol: "#f6f3ea", beard: "#2a2026", seed: 537, chain: true },
  formosus: { body: "frock", robe: true, main: "#f2ece0", shirt: "#e8c45a", tie: "#e8c45a", hat: "mitre", hatCol: "#f6f2e6", mustache: "#d8d2c4", goatee: "#d8d2c4", seed: 601, chain: true },
  formosusDead: { body: "frock", robe: true, main: "#f2ece0", shirt: "#e8c45a", tie: "#e8c45a", hat: "mitre", hatCol: "#f6f2e6", seed: 601, chain: true, skull: true },
  skeleton: { body: "frock", robe: true, main: "#d8d0c0", shirt: "#d8d0c0", tie: "#d8d0c0", seed: 601, skull: true, bones: true },
  stephen: { body: "frock", robe: true, main: "#a8302a", shirt: "#f3ede0", tie: "#e8c45a", hat: "mitre", hatCol: "#f2e6c8", mustache: "#2a2026", goatee: "#2a2026", seed: 603, chain: true },
  stephenPlain: { body: "frock", robe: true, main: "#6a6058", shirt: "#d8d0c0", tie: "#6a6058", hair: "#2a2026", mustache: "#2a2026", goatee: "#2a2026", seed: 603 },
  deacon: { body: "frock", robe: true, main: "#2a2a34", shirt: "#f3ede0", tie: "#f3ede0", hair: "#6a4a2a", seed: 605, kid: false },
  cardinal1: { body: "frock", robe: true, main: "#b8352c", shirt: "#f3ede0", tie: "#b8352c", hat: "beret", hatCol: "#b8352c", seed: 607 },
  cardinal2: { body: "frock", robe: true, stout: true, main: "#a8302a", shirt: "#f3ede0", tie: "#a8302a", hat: "beret", hatCol: "#a8302a", mustache: "#9a9690", seed: 609 },
  cardinal3: { body: "frock", robe: true, main: "#6a2a5a", shirt: "#f3ede0", tie: "#6a2a5a", hat: "beret", hatCol: "#6a2a5a", seed: 611, glasses: false },
  successor: { body: "frock", robe: true, main: "#f2ece0", shirt: "#e8c45a", tie: "#e8c45a", hat: "mitre", hatCol: "#f6f2e6", mustache: "#8a7a6a", goatee: "#8a7a6a", seed: 613, chain: true },
  roman1: { body: "tunic", main: "#8a5a3a", belt: "#3a2418", pants: "#4a3a2a", hat: "hood", hatCol: "#7a4a2e", seed: 615 },
  roman2: { body: "dress", main: "#4a6a9a", trim: "#34507a", hat: "coif", hatCol: "#f1ece0", seed: 617 },
  roman3: { body: "tunic", main: "#9a3a3a", belt: "#3a2418", pants: "#3a3a4a", hair: "#2a2026", mustache: "#2a2026", goatee: "#2a2026", seed: 619 },
  roman4: { body: "dress", main: "#7a8a4a", trim: "#5a6a34", hat: "coif", hatCol: "#f3efe4", seed: 621 },
  guard: { body: "tunic", main: "#6a6a72", belt: "#4a3020", pants: "#4a4038", hat: "helmet", hatCol: "#9aa0a8", seed: 623, mustache: "#3a2a1e" },
  digger: { body: "tunic", main: "#6a5a42", belt: "#3a2418", pants: "#4a3a2a", hat: "hood", hatCol: "#5a4a32", seed: 625, mustache: "#5a4a3a" },
  girl1: { body: "dress", kid: true, main: "#3a6ab0", trim: "#24467e", hat: "pony", hatCol: "#1a1418", seed: 701 },
  girl2: { body: "dress", kid: true, main: "#3a6ab0", trim: "#24467e", hat: "coif", hatCol: "#f2efe6", seed: 703 },
  girl3: { body: "dress", kid: true, main: "#3a6ab0", trim: "#24467e", hair: "#1a1418", seed: 705 },
  girl4: { body: "dress", kid: true, main: "#3a6ab0", trim: "#24467e", hat: "pony", hatCol: "#2a1e1a", seed: 707 },
  girl5: { body: "dress", kid: true, main: "#3a6ab0", trim: "#24467e", hat: "coif", hatCol: "#e8d88a", seed: 709 },
  girl6: { body: "dress", kid: true, main: "#3a6ab0", trim: "#24467e", hair: "#2a1e1a", seed: 711 },
  teacher: { body: "dress", main: "#e8e4dc", trim: "#9a9aa4", hat: "coif", hatCol: "#2a2a34", glasses: true, seed: 713 },
  headmaster: { body: "frock", main: "#4a4a52", shirt: "#f3ede0", tie: "#2a4a6a", hair: "#2a2026", glasses: true, mustache: "#2a2026", seed: 715 },
  doc1: { body: "frock", main: "#f4f2ec", shirt: "#cfe0ee", tie: "#2a4a8a", hair: "#3a2a20", glasses: true, seed: 717 },
  doc2: { body: "frock", stout: true, main: "#f4f2ec", shirt: "#e8eef4", tie: "#8a2a30", hair: "#9a9690", mustache: "#8a8680", seed: 719 },
  mother: { body: "dress", main: "#d9822a", trim: "#a8461e", apron: "#f2d45a", hat: "coif", hatCol: "#c0392f", seed: 721 },
  father: { body: "tunic", main: "#e8e0cc", belt: "#4a3020", pants: "#4a4a5a", hair: "#1a1418", mustache: "#1a1418", seed: 723 },
  vill1: { body: "dress", main: "#2a8a6a", trim: "#1a5a44", apron: "#f2d45a", hat: "coif", hatCol: "#f2d45a", seed: 725 },
  vill2: { body: "tunic", main: "#c0392f", belt: "#3a2418", pants: "#3a3a4a", hair: "#1a1418", seed: 727 },
  vill3: { body: "dress", main: "#8a3a8a", trim: "#5a2a5a", hat: "coif", hatCol: "#2a8a6a", seed: 729 },
  vill4: { body: "tunic", main: "#d9b45a", belt: "#4a3020", pants: "#4a3a2a", hair: "#1a1418", beard: "#2a2026", seed: 731 },
  froehlich: { body: "frock", main: "#3a3a46", shirt: "#f3ede0", tie: "#8a2a30", hair: "#5a3a24", glasses: true, seed: 801 },
  carson: { body: "frock", main: "#4a5a7a", shirt: "#f3ede0", tie: "#c9a03a", hair: "#8a7a6a", seed: 803 },
  aide: { body: "frock", main: "#5a4a3a", shirt: "#f3ede0", tie: "#2a4a6a", hair: "#2a2026", mustache: "#2a2026", seed: 805 },
  dad: { body: "flannel", main: "#b8763a", pants: "#5a4a3a", strap: "#3a2a20", hair: "#5a3a24", mustache: "#5a3a24", bigStache: true, seed: 807 },
  mom: { body: "dress", main: "#d9a03a", trim: "#a8702a", hair: "#7a4a2a", longHair: true, seed: 809 },
  kid: { body: "tshirt", kid: true, main: "#3a8a7a", pants: "#4a5a7a", hair: "#c9963a", seed: 811 },
  shop1: { body: "tshirt", main: "#c0392f", pants: "#3d5a8a", hair: "#2a2026", longHair: true, seed: 813 },
  shop2: { body: "flannel", main: "#4a7a3a", pants: "#4a4a5a", strap: "#3a2a20", hair: "#8a6a3a", beard: "#8a6a3a", stout: true, seed: 815 },
  shop3: { body: "dress", main: "#8a4a9a", trim: "#5a2a6a", hat: "bonnet", hatCol: "#f2e6c8", seed: 817 },
  shop4: { body: "vest", main: "#a87a3a", shirt: "#f2e8d0", pants: "#5a3a24", hair: "#1a1418", mustache: "#1a1418", seed: 819 },
  shop5: { body: "tshirt", main: "#e8b84a", pants: "#6a4a7a", hair: "#3a2a20", glasses: true, seed: 821 },
  shop6: { body: "dress", main: "#3a7ab0", trim: "#24508a", hair: "#c9963a", longHair: true, seed: 823 },
  clerk: { body: "vest", main: "#c0392f", shirt: "#f3ede0", pants: "#2a2a3a", hat: "cap", hatCol: "#c0392f", seed: 825 },
  worker1: { body: "overalls", main: "#3d5a8a", shirt: "#e8dcc4", hat: "cap", hatCol: "#e8b84a", seed: 827 },
  boss: { body: "frock", stout: true, main: "#2a2a30", shirt: "#f3ede0", tie: "#3a6ab0", hair: "#bdb8b0", glasses: true, seed: 829 },
  shopper20: { body: "tshirt", main: "#6a6a72", pants: "#3c4a6a", hair: "#2a2026", seed: 831, mask: true },
  lloyd: { body: "overalls", main: "#3d5a8a", shirt: "#e8dcc4", hat: "straw", hatCol: "#e2c47a", hair: "#5a3a24", seed: 901 },
  clara: { body: "dress", main: "#c86a8a", trim: "#9a4a6a", apron: "#f6f0e0", hair: "#7a4a2a", longHair: true, seed: 903 },
  mil: { body: "dress", main: "#6a5a8a", trim: "#4a3a6a", hat: "bonnet", hatCol: "#e8dcc0", glasses: true, seed: 905, stout: true },
  sci1: { body: "frock", main: "#f4f2ec", shirt: "#cfe0ee", tie: "#7a1e24", hair: "#3a2a20", glasses: true, seed: 907 },
  sci2: { body: "frock", stout: true, main: "#f4f2ec", shirt: "#e8eef4", tie: "#2a4a6a", hair: "#bdb8b0", mustache: "#9a9690", seed: 909 },
  manager: { body: "frock", main: "#5a3a2a", shirt: "#f3ede0", tie: "#c0392f", hat: "fedora", hatCol: "#3a2a20", mustache: "#2a2026", seed: 911, pinstripe: true },
  fan40a: { body: "dress", main: "#3a7ab0", trim: "#24508a", hat: "bonnet", hatCol: "#f2d45a", seed: 913 },
  fan40b: { body: "frock", main: "#4a4a52", shirt: "#f3ede0", tie: "#6a2a2a", hat: "fedora", hatCol: "#2a2228", seed: 915 },
  fan40c: { body: "vest", main: "#a87a3a", shirt: "#f2e8d0", pants: "#5a3a24", hat: "cap", hatCol: "#5a4a3a", seed: 917 },
  fan40d: { body: "dress", main: "#d9822a", trim: "#a8461e", hair: "#2a2026", longHair: true, seed: 919 },
  fan40e: { body: "tshirt", kid: true, main: "#c0392f", pants: "#3d5a8a", hat: "cap", hatCol: "#3d5a8a", seed: 921 },
  fan40f: { body: "flannel", main: "#4a7a3a", pants: "#4a4a5a", strap: "#3a2a20", hat: "felt", hatCol: "#6a4a2a", seed: 923 },
  festA: { body: "tshirt", main: "#f2d45a", pants: "#3d5a8a", hair: "#5a3a24", seed: 925, glasses: true },
  festB: { body: "tshirt", main: "#e8789a", pants: "#4a4a5a", hair: "#2a2026", longHair: true, seed: 927 },
  festC: { body: "tshirt", kid: true, main: "#4a9a5a", pants: "#3c4a6a", hair: "#c9963a", seed: 929 },
  onoda: { body: "tunic", main: "#6e6a42", belt: "#4a3a22", pants: "#5e5a38", hat: "cap", hatCol: "#5e5a36", seed: 1001 },
  onodaOld: { body: "tunic", main: "#5e5a3a", belt: "#3a2e1e", pants: "#4e4a30", hat: "cap", hatCol: "#4e4a2e", mustache: "#2a2026", seed: 1001 },
  kozuka: { body: "tunic", main: "#6a6640", belt: "#4a3a22", pants: "#5a5636", hat: "cap", hatCol: "#5a5634", seed: 1003 },
  akatsu: { body: "tunic", main: "#726e46", belt: "#4a3a22", pants: "#625e3c", hat: "cap", hatCol: "#625e3a", seed: 1005 },
  shimada: { body: "tunic", main: "#66623e", belt: "#4a3a22", pants: "#56522f", hat: "cap", hatCol: "#56522f", mustache: "#2a2026", seed: 1007 },
  taniY: { body: "frock", main: "#5e5a38", shirt: "#e8dcc4", tie: "#5e5a38", hat: "cap", hatCol: "#4e4a2e", mustache: "#2a2026", seed: 1009, chain: true },
  taniO: { body: "vest", main: "#5a5a62", shirt: "#e8e8e0", pants: "#3a3a42", hair: "#c8c4bc", glasses: true, mustache: "#bdb8b0", seed: 1011 },
  suzuki: { body: "tshirt", main: "#c86a3a", pants: "#3d5a8a", hair: "#1a1418", longHair: true, seed: 1013 },
  brother: { body: "frock", main: "#3a3a46", shirt: "#f3ede0", tie: "#2a4a6a", hair: "#2a2026", glasses: true, seed: 1015 },
  farmerF: { body: "tunic", main: "#e8dcc4", belt: "#6a4a2a", pants: "#4a4a5a", hat: "straw", hatCol: "#d8b878", seed: 1017 },
  farmerG: { body: "dress", main: "#8a4a5a", trim: "#5a2a3a", hat: "straw", hatCol: "#d8b878", seed: 1019 },
  police: { body: "tunic", main: "#8a7a5a", belt: "#3a2a1a", pants: "#4a4a52", hat: "cap", hatCol: "#3a3a42", seed: 1021 },
  officer2: { body: "frock", main: "#4a5a3a", shirt: "#e8dcc4", tie: "#3a2a1a", hat: "cap", hatCol: "#3a4a2a", seed: 1023 },
  malloy: { body: "frock", main: "#6a5a46", shirt: "#c8bca4", tie: "#6a3a2a", hat: "felt", hatCol: "#4a4038", mustache: "#7a7468", seed: 1101 },
  marino: { body: "vest", main: "#3a3a42", shirt: "#f2ece0", pants: "#2a2a30", apron: "#f2ece0", hair: "#1a1418", mustache: "#1a1418", bigStache: true, seed: 1103 },
  pasqua: { body: "frock", main: "#4a3a3a", shirt: "#f3ede0", tie: "#8a2a2a", hat: "fedora", hatCol: "#2a2228", seed: 1105, pinstripe: true },
  kriesberg: { body: "overalls", main: "#5a5a3a", shirt: "#d8ccb4", hat: "cap", hatCol: "#4a4a3a", mustache: "#5a3a24", seed: 1107 },
  murphy: { body: "vest", main: "#5a2a2a", shirt: "#f3ede0", pants: "#2a2a30", hair: "#c86a3a", seed: 1109 },
  driver: { body: "frock", main: "#3a3a30", shirt: "#d8ccb4", tie: "#3a3a30", hat: "cap", hatCol: "#2a2a24", seed: 1111 },
  clerk30: { body: "frock", main: "#4a4a52", shirt: "#f3ede0", tie: "#2a4a6a", hair: "#3a2a20", glasses: true, seed: 1113 },
  doc30: { body: "frock", main: "#f2f0ea", shirt: "#e8eef4", tie: "#3a3a42", hair: "#9a9690", glasses: true, seed: 1115 },
  cop30: { body: "frock", main: "#2a3448", shirt: "#2a3448", tie: "#1a1a22", hat: "cap", hatCol: "#1e2434", seed: 1117 },
  cop30b: { body: "frock", stout: true, main: "#2a3448", shirt: "#2a3448", tie: "#1a1a22", hat: "cap", hatCol: "#1e2434", mustache: "#3a2a20", seed: 1119 },
  barflyA: { body: "frock", main: "#5a4a3a", shirt: "#e8dcc4", tie: "#3a2a1a", hat: "bowler", hatCol: "#2a2228", seed: 1121 },
  barflyB: { body: "dress", main: "#6a2a3a", trim: "#4a1a2a", hat: "bonnet", hatCol: "#2a2228", seed: 1123 },
  lorz: { body: "tshirt", main: "#f2f0ea", pants: "#2a3a6a", hair: "#3a2a20", seed: 1201 },
  hicks: { body: "tshirt", main: "#e8e2d4", pants: "#6a2a2a", hair: "#7a5a3a", seed: 1203 },
  carvajal: { body: "vest", main: "#5a4a3a", shirt: "#f2ece0", pants: "#3a3a42", hat: "beret", hatCol: "#3a2a20", mustache: "#1a1418", seed: 1205 },
  garcia: { body: "tshirt", main: "#c8b48a", pants: "#3a3a42", hair: "#1a1418", seed: 1207 },
  taunyane: { body: "tshirt", main: "#e8d8b4", pants: "#2a2a30", hair: "#1a1418", seed: 1209 },
  runnerA: { body: "tshirt", main: "#d8d4c8", pants: "#3a4a3a", hair: "#5a3a24", seed: 1211 },
  runnerB: { body: "tshirt", main: "#c8d4e0", pants: "#4a3a2a", hair: "#2a2026", mustache: "#2a2026", seed: 1213 },
  official: { body: "frock", main: "#2a2a30", shirt: "#f3ede0", tie: "#8a2a2a", hat: "top", hatCol: "#1f1d24", mustache: "#5a4a3a", seed: 1215 },
  sullivan: { body: "frock", stout: true, main: "#3a3a42", shirt: "#f3ede0", tie: "#2a4a6a", hat: "bowler", hatCol: "#2a2228", mustache: "#4a3a2a", bigStache: true, seed: 1217 },
  trainer1: { body: "frock", main: "#5a4a3a", shirt: "#f3ede0", tie: "#3a2a1a", hat: "bowler", hatCol: "#3a3030", seed: 1219 },
  trainer2: { body: "vest", main: "#4a4a52", shirt: "#f2e8d0", pants: "#3a3a42", hat: "cap", hatCol: "#4a4a52", mustache: "#3a2a20", seed: 1221 },
  chauffeur: { body: "frock", main: "#4a3a2a", shirt: "#e8dcc4", tie: "#2a2020", hat: "cap", hatCol: "#2a2020", glasses: true, seed: 1223 },
  fanM: { body: "frock", main: "#4a4a42", shirt: "#f3ede0", tie: "#6a2a2a", hat: "straw", hatCol: "#e2c47a", seed: 1225 },
  fanW: { body: "dress", main: "#e8dcc8", trim: "#b8a888", hat: "bonnet", hatCol: "#f2e6c8", seed: 1227 },
  fanM2: { body: "frock", main: "#3a3a46", shirt: "#f3ede0", tie: "#2a4a6a", hat: "bowler", hatCol: "#2a2228", mustache: "#3a2a20", seed: 1229 },
  fanW2: { body: "dress", main: "#6a4a7a", trim: "#4a3060", hat: "bonnet", hatCol: "#e8dcc0", seed: 1231 },
  cutlar: { body: "flannel", main: "#8a4a2a", pants: "#4a4a3a", strap: "#3a2a1a", hat: "felt", hatCol: "#5a4030", mustache: "#5a3a24", bigStache: true, seed: 1301 },
  griffin: { body: "frock", main: "#3a3a2a", shirt: "#f3ede0", tie: "#6a2a2a", hat: "top", hatCol: "#2a2228", mustache: "#7a5a3a", seed: 1303 },
  polsol: { body: "tunic", main: "#7a7048", belt: "#4a3a22", pants: "#6a6040", hat: "beret", hatCol: "#4a4a2e", seed: 1401 },
  polsol2: { body: "tunic", main: "#726a44", belt: "#4a3a22", pants: "#625a3a", hat: "cap", hatCol: "#5a5a36", mustache: "#4a3020", seed: 1403 },
  polsol3: { body: "tunic", main: "#7e7450", belt: "#4a3a22", pants: "#6a6040", hat: "brodie", hatCol: "#5a5a3a", seed: 1405 },
  polsol4: { body: "tunic", main: "#76704a", belt: "#4a3a22", pants: "#666040", hat: "brodie", hatCol: "#5e5e3e", mustache: "#6a4a2a", seed: 1407 },
  ragsol: { body: "tunic", main: "#6a6250", belt: "#3a2e20", pants: "#5a5040", hat: "cap", hatCol: "#4a4434", seed: 1409 },
  ragsol2: { body: "tunic", main: "#625a4a", belt: "#3a2e20", pants: "#52483a", hair: "#3a2a20", mustache: "#3a2a20", seed: 1411 },
  officer: { body: "frock", main: "#6a6440", shirt: "#e8e0c8", tie: "#4a4430", hat: "cap", hatCol: "#4a4a2e", mustache: "#5a3a24", seed: 1413 },
  persboy: { body: "tunic", kid: true, main: "#d8ccb0", belt: "#8a6a3a", pants: "#6a5a44", hat: "cap", hatCol: "#3a3a3a", seed: 1415 },
  thief: { body: "tunic", main: "#2a2a32", belt: "#1a1a1e", pants: "#222228", hat: "beret", hatCol: "#1a1a20", seed: 1417 },
  veteran: { body: "frock", main: "#4a4a52", shirt: "#e8e4dc", tie: "#c0392f", hat: "cap", hatCol: "#3a3a40", mustache: "#d8d4cc", seed: 1419 },
  veteran2: { body: "frock", main: "#5a4a3a", shirt: "#e8e4dc", tie: "#2a4a6a", hat: "felt", hatCol: "#4a3a2a", mustache: "#c8c4bc", seed: 1421 },
  keeper: { body: "overalls", main: "#3a5a3a", shirt: "#e8e0d0", hat: "cap", hatCol: "#2a3a2a", seed: 1423 },
  kublai: { body: "frock", robe: true, stout: true, main: "#c8902a", shirt: "#f3e6c0", tie: "#8a2a24", hat: "mongol", hatCol: "#7a1e1e", mustache: "#2a2026", seed: 1501, chain: true },
  mongol1: { body: "tunic", main: "#5a3a2a", belt: "#2a1a10", pants: "#3a2a20", hat: "mhelm", hatCol: "#6a6a72", seed: 1503 },
  mongol2: { body: "tunic", main: "#6a2a24", belt: "#2a1a10", pants: "#3a2a20", hat: "mhelm", hatCol: "#5e5e66", mustache: "#2a2026", seed: 1505 },
  mongol3: { body: "tunic", main: "#3a4a5a", belt: "#2a1a10", pants: "#2a2a30", hat: "mhelm", hatCol: "#707078", seed: 1507 },
  samurai1: { body: "tunic", main: "#8a1e1e", belt: "#1a1418", pants: "#2a2228", hat: "kabuto", hatCol: "#1e1a20", seed: 1511 },
  samurai2: { body: "tunic", main: "#1e2a4a", belt: "#c8a040", pants: "#1a1a22", hat: "kabuto", hatCol: "#2a2228", mustache: "#1a1418", seed: 1513 },
  samurai3: { body: "tunic", main: "#2a2a2e", belt: "#8a1e1e", pants: "#1a1a20", hat: "kabuto", hatCol: "#3a2a20", seed: 1515 },
  regent: { body: "frock", robe: true, main: "#2a2a3a", shirt: "#f3ede0", tie: "#8a1e1e", hat: "eboshi", hatCol: "#141218", seed: 1517 },
  envoy1: { body: "frock", robe: true, main: "#3a5a4a", shirt: "#f3ede0", tie: "#c8a040", hat: "mongol", hatCol: "#2a3a2a", mustache: "#2a2026", seed: 1519 },
  envoy2: { body: "frock", robe: true, main: "#5a3a5a", shirt: "#f3ede0", tie: "#c8a040", hat: "mongol", hatCol: "#3a2a3a", seed: 1521 },
  monk: { body: "frock", robe: true, main: "#e8e0d0", shirt: "#f3ede0", tie: "#c8a040", seed: 1523 },
  diver: { body: "tshirt", main: "#1e2a34", pants: "#1e2a34", glasses: true, hat: "cap", hatCol: "#1e2a34", seed: 1525 },
  diver2: { body: "tshirt", main: "#2a2a30", pants: "#2a2a30", glasses: true, hat: "cap", hatCol: "#c84a2a", seed: 1527 },
  rower: { body: "tunic", main: "#6a5a3a", belt: "#2a1a10", pants: "#3a3020", hat: "straw", hatCol: "#c8a868", seed: 1529 },
  gi1: { body: "tunic", main: "#6a6a44", belt: "#4a3a22", pants: "#5a5a3a", hat: "m1", hatCol: "#55583a", seed: 1601 },
  gi2: { body: "tunic", main: "#64643f", belt: "#4a3a22", pants: "#56563a", hat: "m1", hatCol: "#5a5e3e", mustache: "#4a3020", seed: 1603 },
  gi3: { body: "tunic", main: "#6e6c48", belt: "#4a3a22", pants: "#5c5a3c", hat: "cap", hatCol: "#5a5a36", seed: 1605 },
  gi4: { body: "tunic", main: "#686640", belt: "#4a3a22", pants: "#585838", hat: "m1", hatCol: "#4e5236", seed: 1607 },
  artist1: { body: "tunic", main: "#6a6a44", belt: "#4a3a22", pants: "#5a5a3a", hat: "beret", hatCol: "#2a2a30", apron: "#d8d0bc", seed: 1609 },
  artist2: { body: "tunic", main: "#64643f", belt: "#4a3a22", pants: "#56563a", hat: "beret", hatCol: "#8a2a2a", apron: "#d8d0bc", glasses: true, seed: 1611 },
  sgt: { body: "frock", main: "#6a6440", shirt: "#e8e0c8", tie: "#4a4430", hat: "cap", hatCol: "#4a4a2e", mustache: "#5a3a24", seed: 1613 },
  cyclistM: { body: "vest", main: "#3a4a6a", shirt: "#f0ece0", pants: "#4a4038", hat: "beret", hatCol: "#1e1e26", mustache: "#3a2a20", seed: 1615 },
  cyclistW: { body: "dress", main: "#b8483a", trim: "#8a3428", hat: "pony", hatCol: "#4a3020", seed: 1617 },
  german1: { body: "frock", main: "#5a6058", shirt: "#e0dcd0", tie: "#3a3e38", hat: "stahl", hatCol: "#4a5048", seed: 1619 },
  german2: { body: "frock", main: "#565c54", shirt: "#e0dcd0", tie: "#3a3e38", hat: "stahl", hatCol: "#464c44", mustache: "#3a2a20", seed: 1621 },
  gofficer: { body: "frock", main: "#5a6058", shirt: "#e0dcd0", tie: "#2a2e28", hat: "cap", hatCol: "#3e443c", mustache: "#2a2026", seed: 1623 },
  spy: { body: "frock", main: "#8a7a5a", shirt: "#e8e0d0", tie: "#2a2a2a", hat: "fedora", hatCol: "#3a342a", seed: 1625 },
  waiter: { body: "vest", main: "#1e1e24", shirt: "#f4f0e8", pants: "#1e1e24", apron: "#f4f0e8", mustache: "#2a2026", seed: 1627 },
  vetold: { body: "vest", main: "#7a6a5a", shirt: "#e8e4dc", pants: "#4a4a52", hair: "#d8d4cc", glasses: true, seed: 1629 },
  wife: { body: "dress", main: "#6a8aaa", trim: "#4a6a8a", hat: "pony", hatCol: "#a89070", seed: 1631 },
  son: { body: "tshirt", kid: true, main: "#c8483a", pants: "#3a4a6a", hair: "#6a4a2a", seed: 1633 },
  friend1: { body: "frock", main: "#5a4a3a", shirt: "#e8e4dc", tie: "#8a2a2a", hat: "fedora", hatCol: "#4a3a2a", seed: 1635 },
  bludworth: { body: "frock", robe: true, stout: true, main: "#7a2a3a", shirt: "#f3ede0", tie: "#f3ede0", hat: "nightcap", hatCol: "#f2ece0", mustache: "#5a3a24", seed: 1701 },
  servant: { body: "vest", main: "#4a4a3a", shirt: "#e8e0d0", pants: "#3a3a30", hat: "felt", hatCol: "#3a3028", seed: 1703 },
  farriner: { body: "tunic", main: "#e8e0d0", belt: "#8a6a3a", pants: "#5a4a3a", apron: "#f4f0e8", hat: "nightcap", hatCol: "#f4f0e8", mustache: "#5a3a24", seed: 1705 },
  bakerwife: { body: "dress", main: "#6a5a7a", trim: "#4a3a5a", apron: "#efe6d0", hat: "coif", hatCol: "#f6f2e8", seed: 1707 },
  bakerkid: { body: "dress", kid: true, main: "#8a6a4a", trim: "#6a4a2a", hat: "coif", hatCol: "#f6f2e8", seed: 1709 },
  lond1: { body: "frock", main: "#5a4a3a", shirt: "#e8e0d0", tie: "#e8e0d0", hat: "felt", hatCol: "#2a2228", seed: 1711 },
  lond2: { body: "dress", main: "#8a3a2a", trim: "#6a2a1e", apron: "#efe6d0", hat: "coif", hatCol: "#f1ece0", seed: 1713 },
  lond3: { body: "tunic", main: "#4a5a3a", belt: "#3a2418", pants: "#4a3a2a", hat: "cap", hatCol: "#4a3a2a", seed: 1715 },
  lond4: { body: "dress", main: "#3a4a6a", trim: "#2a3a5a", hat: "bonnet", hatCol: "#e8e0cc", seed: 1717 },
  pepys: { body: "frock", main: "#6a3a2a", shirt: "#f3ede0", tie: "#f3ede0", hat: "wig", hatCol: "#4a3020", seed: 1719 },
  sailor1666: { body: "tunic", main: "#3a4a6a", belt: "#2a2018", pants: "#e8e2d4", hat: "cap", hatCol: "#2a2a3a", seed: 1721 },
  hubert: { body: "frock", main: "#3a3a4a", shirt: "#f3ede0", tie: "#f3ede0", hat: "felt", hatCol: "#2a2228", seed: 1723 },
  judge1666: { body: "frock", robe: true, main: "#9a1e1e", shirt: "#f3ede0", tie: "#f3ede0", hat: "wig", hatCol: "#e8e4dc", seed: 1725 },
  juror: { body: "frock", main: "#4a3a2a", shirt: "#e8e0d0", tie: "#e8e0d0", hat: "felt", hatCol: "#3a2a20", seed: 1727 },
  thornton: { body: "vest", main: "#4a5a7a", shirt: "#e8e0d0", pants: "#3a3a42", hat: "hardhat", hatCol: "#e8c84a", glasses: true, seed: 1801 },
  worker70a: { body: "overalls", main: "#e87a2a", shirt: "#e8e0d0", hat: "hardhat", hatCol: "#e8c84a", seed: 1803 },
  worker70b: { body: "overalls", main: "#3a5a8a", shirt: "#d8d0c0", hat: "hardhat", hatCol: "#e8e4dc", mustache: "#4a3020", seed: 1805 },
  reporter70: { body: "frock", main: "#7a5a3a", shirt: "#e8e0c8", tie: "#c84a2a", hair: "#3a2a20", seed: 1807 },
  camman: { body: "flannel", main: "#8a3a2a", pants: "#3a3a4a", hat: "cap", hatCol: "#2a2a3a", mustache: "#3a2a20", seed: 1809 },
  fam70a: { body: "tshirt", main: "#d8a83a", pants: "#4a5a8a", hair: "#6a4a2a", seed: 1811 },
  fam70b: { body: "dress", main: "#c84a6a", trim: "#9a2a4a", hair: "#2a1e1a", seed: 1813 },
  fam70c: { body: "tshirt", kid: true, main: "#3a8a7a", pants: "#4a4a5a", hair: "#c9963a", seed: 1815 },
  fam70d: { body: "flannel", main: "#4a6a3a", pants: "#3a3a42", hat: "cap", hatCol: "#b8302a", seed: 1817 },
  carowner: { body: "frock", main: "#4a4a52", shirt: "#e8e4dc", tie: "#2a4a8a", hair: "#2a2026", glasses: true, seed: 1819 },
  park20a: { body: "tshirt", main: "#3a6ab0", pants: "#3a3a42", hair: "#d8d4cc", glasses: true, seed: 1821 },
  park20b: { body: "tshirt", main: "#e85a3a", pants: "#4a4a5a", hat: "cap", hatCol: "#2a4a2a", seed: 1823 },
  joya: { body: "dress", main: "#3a4a6a", trim: "#2a3a5a", hair: "#2a1e1a", glasses: true, seed: 1901 },
  dimson: { body: "tshirt", main: "#4a4a52", pants: "#2a3a5a", hat: "cap", hatCol: "#1e1e24", seed: 1903 },
  pepsiexec: { body: "frock", main: "#1e3a7a", shirt: "#f2f4f8", tie: "#3a6ac8", hair: "#3a2a20", seed: 1905 },
  cokeexec: { body: "frock", main: "#2a2a30", shirt: "#f2f4f8", tie: "#c8141e", hair: "#8a8a88", glasses: true, seed: 1907 },
  fbi1: { body: "frock", main: "#1e1e24", shirt: "#f2f4f8", tie: "#1e1e24", hair: "#2a2026", glasses: true, seed: 1909 },
  fbi2: { body: "frock", main: "#24242a", shirt: "#f2f4f8", tie: "#2a2a4a", hair: "#6a4a2a", mustache: "#5a3a24", seed: 1911 },
  judge2006: { body: "frock", robe: true, main: "#1a1a20", shirt: "#f3ede0", tie: "#f3ede0", hair: "#d8d4cc", glasses: true, seed: 1913 },
  officeA: { body: "frock", main: "#5a5a62", shirt: "#e8e8ec", tie: "#8a2a2a", hair: "#4a3020", seed: 1915 },
  officeB: { body: "dress", main: "#8a4a5a", trim: "#6a2a3a", hair: "#c9963a", seed: 1917 },
  robber1: { body: "tunic", main: "#2a2a30", belt: "#1a1a1e", pants: "#2a2a34", hat: "beret", hatCol: "#1a1a20", seed: 2001 },
  robber2: { body: "flannel", main: "#3a3a4a", pants: "#2a2a30", hat: "cap", hatCol: "#2a2a30", mustache: "#3a2a20", seed: 2003 },
  robber3: { body: "tunic", main: "#4a3a2a", belt: "#1a1a1e", pants: "#2a2a30", hat: "beret", hatCol: "#3a2a1e", seed: 2005 },
  reynolds: { body: "frock", main: "#3a3a42", shirt: "#e8e4dc", tie: "#2a2a30", hair: "#2a2026", glasses: true, seed: 2007 },
  driver: { body: "overalls", main: "#2a3a5a", shirt: "#d8d0c0", hat: "cap", hatCol: "#1e2a44", mustache: "#c8c4bc", seed: 2009 },
  bobby: { body: "frock", main: "#1a1e2e", shirt: "#e8e8ec", tie: "#1a1a1e", hat: "bobbyhat", hatCol: "#1a1e2e", seed: 2011 },
  detective: { body: "frock", main: "#5a5048", shirt: "#e8e4dc", tie: "#6a2a2a", hat: "fedora", hatCol: "#3a342a", mustache: "#4a3020", seed: 2013 },
  judge63: { body: "frock", robe: true, main: "#9a1e1e", shirt: "#f3ede0", tie: "#f3ede0", hat: "wig", hatCol: "#e8e4dc", seed: 2015 },
  candA: { body: "frock", main: "#4a5a7a", shirt: "#e8e4dc", tie: "#c8141e", hair: "#6a4a2a", seed: 2101 },
  candB: { body: "frock", main: "#6a5a3a", shirt: "#e8e4dc", tie: "#2a4a8a", hat: "felt", hatCol: "#3a3028", mustache: "#4a3020", seed: 2103 },
  leber: { body: "flannel", main: "#8a3a2a", pants: "#3a4a6a", hat: "cap", hatCol: "#2a3a2a", mustache: "#5a3a24", seed: 2105 },
  townA: { body: "tshirt", main: "#d8a83a", pants: "#4a5a8a", hair: "#6a4a2a", seed: 2107 },
  townB: { body: "dress", main: "#c84a6a", trim: "#9a2a4a", hair: "#2a1e1a", seed: 2109 },
  townC: { body: "flannel", main: "#3a6a4a", pants: "#3a3a42", hat: "cap", hatCol: "#b8302a", seed: 2111 },
  townD: { body: "vest", main: "#7a6a5a", shirt: "#e8e4dc", pants: "#4a4a52", hair: "#d8d4cc", glasses: true, seed: 2113 },
  firechief: { body: "frock", main: "#1e1e2a", shirt: "#e8e4dc", tie: "#1e1e22", hat: "helmet", hatCol: "#c8a040", mustache: "#5a3a24", seed: 2201 },
  fireman: { body: "tunic", main: "#2a2a3a", belt: "#8a6a3a", pants: "#2a2a30", hat: "helmet", hatCol: "#b8902a", seed: 2203 },
  dub1: { body: "vest", main: "#5a4a3a", shirt: "#d8d0c0", pants: "#3a3a32", hat: "cap", hatCol: "#3a3028", seed: 2205 },
  dub2: { body: "dress", main: "#6a3a3a", trim: "#4a2a2a", apron: "#d8d0bc", hat: "coif", hatCol: "#e8e0d0", seed: 2207 },
  dub3: { body: "tunic", main: "#4a5a4a", belt: "#2a2018", pants: "#3a3a30", hat: "felt", hatCol: "#2a2228", mustache: "#4a3020", seed: 2209 },
  dub4: { body: "tunic", kid: true, main: "#6a5a3a", belt: "#2a2018", pants: "#4a3a2a", hat: "cap", hatCol: "#4a3a2a", seed: 2211 },
  napoleon: { body: "frock", main: "#707078", shirt: "#f2ece0", tie: "#2a5a3a", hat: "bicorne", hatCol: "#16161e", seed: 3301 },
  berthier: { body: "frock", main: "#24346a", shirt: "#f3ede0", tie: "#e8c45a", hat: "bicorne", hatCol: "#1a1a24", mustache: "#4a3020", seed: 3303 },
  hunter: { body: "tunic", main: "#2e4a2e", belt: "#6a4a2a", pants: "#e8e0d0", hat: "felt", hatCol: "#2a2a22", seed: 3305 },
  coachman: { body: "frock", main: "#6a2a2a", shirt: "#e8e0d0", tie: "#2a1a1a", hat: "top", hatCol: "#1a1a1e", mustache: "#5a3a24", seed: 3307 },
  farmerr: { body: "vest", main: "#6a5a3a", shirt: "#e0d6c0", pants: "#4a4030", hat: "straw", hatCol: "#d8b860", seed: 3309 },
  bluecoat: { body: "frock", main: "#2a3a6a", shirt: "#2a3a6a", tie: "#d8c070", hat: "cap", hatCol: "#1e2a4e", seed: 1305 },
  bluecoat2: { body: "frock", main: "#28386a", shirt: "#28386a", tie: "#d8c070", hat: "cap", hatCol: "#1e2a4e", mustache: "#3a2a20", seed: 1307 },
  pickett: { body: "frock", main: "#2a3a6a", shirt: "#f3ede0", tie: "#d8c070", hat: "felt", hatCol: "#1e2434", mustache: "#6a4a2a", bigStache: true, seed: 1309, chain: true },
  redcoat: { body: "frock", main: "#b8302a", shirt: "#f3ede0", tie: "#f3ede0", hat: "shako", hatCol: "#1e1c24", seed: 1311 },
  redcoat2: { body: "frock", main: "#b02c26", shirt: "#f3ede0", tie: "#f3ede0", hat: "shako", hatCol: "#1e1c24", mustache: "#5a3a24", seed: 1313 },
  douglas: { body: "frock", stout: true, main: "#2a2a30", shirt: "#f3ede0", tie: "#2a2a30", hair: "#9a9690", seed: 1315, chain: true },
  baynes: { body: "frock", main: "#1e2440", shirt: "#f3ede0", tie: "#d8c070", hat: "bicorne", hatCol: "#1a1a24", mustache: "#c8c4bc", seed: 1317, chain: true },
  kaiser: { body: "frock", stout: true, main: "#2a3a4a", shirt: "#f3ede0", tie: "#c0392f", hat: "helmet", hatCol: "#3a3a42", mustache: "#e8e4dc", bigStache: true, seed: 1319, chain: true },
  settlerW: { body: "dress", main: "#6a5a8a", trim: "#4a3a6a", apron: "#efe6d0", hat: "bonnet", hatCol: "#efe2c4", seed: 1321 },
  settlerM: { body: "overalls", main: "#5a4a3a", shirt: "#d8ccb4", hat: "straw", hatCol: "#d8b878", seed: 1323 },
  porter: { body: "vest", main: "#3a4a7a", shirt: "#f3ede0", pants: "#2a2a3a", hat: "cap", hatCol: "#3a4a7a", seed: 175 },
};

// ---------------- faces ----------------
// brows [inner, outer] offsets (u, + = down); eye kind; mouth kind; eye size
const FACES = {
  neutral: { brow: [0, -1], eye: "round", mouth: "smile", es: 1 },
  happy: { brow: [-3, -3], eye: "round", mouth: "smileWide", es: 1 },
  joy: { brow: [-4, -3], eye: "arc", mouth: "grin", es: 1 },
  curious: { brow: [-5, -2], eye: "round", mouth: "o", es: 1.05, oneUp: true },
  shock: { brow: [-8, -6], eye: "round", mouth: "O", es: 1.28, pupil: 0.75 },
  worried: { brow: [-4, 3], eye: "round", mouth: "wave", es: 1 },
  horrified: { brow: [-6, 2], eye: "round", mouth: "teethO", es: 1.25, pupil: 0.7 },
  stern: { brow: [4, -2], eye: "round", mouth: "frown", es: 0.95 },
  disgust: { brow: [3, -1], eye: "squint", mouth: "teeth", es: 1 },
  smug: { brow: [1, -2], eye: "lid", mouth: "smirk", es: 1 },
  think: { brow: [-2, -4], eye: "round", mouth: "flat", es: 1, oneUp: true, lookUp: 1 },
  chew: { brow: [-1, -3], eye: "round", mouth: "chew", es: 1, oneUp: true },
  sick: { brow: [-3, 3], eye: "squeeze", mouth: "puff", es: 1 },
  ew: { brow: [-3, 3], eye: "squint", mouth: "wavyTeeth", es: 1 },
  pray: { brow: [-2, 1], eye: "arc", mouth: "smile", es: 1 },
  facepalm: { brow: [-2, 3], eye: "closed", mouth: "frown", es: 1 },
  shrug: { brow: [-5, -3], eye: "round", mouth: "flatSide", es: 1 },
  nod: { brow: [-1, -2], eye: "lid", mouth: "smile", es: 1 },
  laugh: { brow: [-4, -3], eye: "arc", mouth: "grin", es: 1 },
  laughcry: { brow: [-6, 3], eye: "squeeze", mouth: "grin", es: 1, tears: true },
  cry: { brow: [-6, 4], eye: "closed", mouth: "frown", es: 1, tears: true },
  faint: { brow: [-2, 1], eye: "closed", mouth: "wave", es: 1 },
};

/** wobbly hand-drawn circle (closed polyline, clockwise on screen) */
const wobble = (cx, cy, rx, ry, seed, amt = 0.022, n = 64) => {
  const ph = [rnd(seed, 1), rnd(seed, 2), rnd(seed, 3)].map((v) => v * Math.PI * 2);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const r = 1 + amt * (Math.cos(2 * t + ph[0]) + 0.6 * Math.cos(3 * t + ph[1]) + 0.4 * Math.cos(5 * t + ph[2]));
    pts.push([cx + rx * Math.cos(t) * r, cy + ry * Math.sin(t) * r]);
  }
  return pts;
};
/** pen-like line: slightly varying width polyline drawn as overlapping round segments */
const penLine = (p, pts, w, col = INK, seed = 0) => {
  const g = p.g;
  g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = col;
  for (let i = 1; i < pts.length; i++) {
    g.lineWidth = w * (0.88 + 0.24 * rnd(seed, i));
    g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); g.stroke();
  }
};
const quadPts = (a, k, b, n = 10) => {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * k[0] + t * t * b[0], s * s * a[1] + 2 * s * t * k[1] + t * t * b[1]]);
  }
  return out;
};
const taper = (p, a, b, wa, wb, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};
/** filled shape + uneven ink rim */
const blob = (p, pts, fill, w = 9, seed = 1) => {
  p.poly(pts, fill, 0);
  p.inkRing(pts, w, rad(70 + 40 * rnd(seed, 9)), 0.4, INK);
};

function drawEye(p, kind, x, y, u, look, lid, es, pupil, side) {
  const r = 10.2 * u * es, lw = 2.8 * u;
  if (kind === "closed" || lid >= 0.85) { p.arc(x, y + 1.5 * u, r * 0.95, r * 0.55, 20, 160, lw * 1.2); return; }
  if (kind === "arc") { p.arc(x, y + 3 * u, r, r * 0.8, 200, 340, lw * 1.3); return; }
  if (kind === "squeeze") { p.stroke([[x + 6 * u * side, y - 5 * u], [x - 6 * u * side, y], [x + 6 * u * side, y + 5 * u]], lw * 1.3); return; }
  // round white eye with dot pupil
  p.ell(x, y, r, r * 1.05, WHITE, lw);
  const px = x + look[0] * 3.2 * u * es, py = y + look[1] * 3.2 * u * es + 0.6 * u;
  p.dot(px, py, 4.2 * u * (pupil ?? 1), INK);
  let lidK = lid;
  if (kind === "lid") lidK = Math.max(lidK, 0.45);
  if (kind === "squint") lidK = Math.max(lidK, 0.55);
  if (lidK > 0.05) {
    const yy = y - r * 1.05 + 2 * r * 1.05 * lidK;
    p.clip([[x - r - 2 * u, y - r * 1.2], [x + r + 2 * u, y - r * 1.2], [x + r + 2 * u, yy], [x - r - 2 * u, yy]], () => p.ell(x, y, r, r * 1.05, WHITE, 0));
    p.stroke([[x - r * 1.05, yy], [x + r * 1.05, yy]], lw);
  }
}
function drawMouth(p, kind, mx, my, u, chewAmt, k = 1) {
  const mw = 3.4 * u;
  switch (kind) {
    case "smile": p.arc(mx, my - 3 * u, 7 * u * k, 4 * u, 25, 155, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6.5 * u, 15, 165, mw); break;
    case "smirk": p.arc(mx + 2 * u, my - 3 * u, 7 * u * k, 3.5 * u, 10, 120, mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 205, 335, mw); break;
    case "flat": p.stroke([[mx - 5 * u * k, my], [mx + 5 * u * k, my]], mw); break;
    case "flatSide": p.stroke([[mx - 6 * u * k, my + u], [mx + 5 * u * k, my - 1.5 * u]], mw); break;
    case "o": p.ell(mx, my + u, 3.4 * u, 4 * u, "#3a1420", 2.6 * u); break;
    case "O": p.ell(mx, my + 3 * u, 7.5 * u * k, 10 * u, "#3a1420", 3 * u); break;
    case "wave": { const s = []; for (let i = 0; i <= 12; i++) s.push([mx - 8 * u * k + i * 1.35 * u * k, my + 1.5 * u * Math.sin(i * 1.35)]); p.stroke(s, 3 * u); break; }
    case "grin":
      p.ell(mx, my - u, 11 * u * k, 8 * u, "#3a1420", 0, 0, 180);
      p.clip([[mx - 12 * u, my - u], [mx + 12 * u, my - u], [mx + 12 * u, my + 2.5 * u], [mx - 12 * u, my + 2.5 * u]], () => p.ell(mx, my - u, 11 * u * k, 8 * u, WHITE, 0, 0, 180));
      p.ell(mx, my - u, 11 * u * k, 8 * u, null, 3 * u, 0, 180); break;
    case "teeth": case "wavyTeeth": {
      const wv = kind === "wavyTeeth" ? 1.6 : 0;
      p.poly([[mx - 10 * u * k, my - 3 * u - wv * u], [mx + 10 * u * k, my - 3 * u + wv * u], [mx + 9 * u * k, my + 4 * u], [mx - 9 * u * k, my + 4 * u]], WHITE, 2.8 * u);
      p.stroke([[mx - 9 * u * k, my + 0.5 * u], [mx + 9 * u * k, my + 0.5 * u]], 1.6 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 4.5 * u * k, my - 3 * u], [mx + j * 4.5 * u * k, my + 4 * u]], 1.4 * u);
      break;
    }
    case "teethO":
      p.ell(mx, my + 3 * u, 9 * u * k, 9 * u, "#3a1420", 3 * u);
      p.clip(wobble(mx, my + 3 * u, 9 * u * k, 9 * u, 4, 0), () => p.poly([[mx - 10 * u, my - 7 * u], [mx + 10 * u, my - 7 * u], [mx + 10 * u, my - 2 * u], [mx - 10 * u, my - 2 * u]], WHITE, 0));
      p.ell(mx, my + 3 * u, 9 * u * k, 9 * u, null, 3 * u); break;
    case "chew": {
      const o = chewAmt;
      if (o < 0.15) p.stroke([[mx - 6 * u, my], [mx + 6 * u, my - u]], mw);
      else p.ell(mx, my, 5.5 * u * k, (1 + 4.5 * o) * u, "#3a1420", 2.6 * u);
      break;
    }
    case "puff":
      p.stroke([[mx - 4 * u, my], [mx + 4 * u, my]], mw);
      p.ell(mx - 13 * u, my - 3 * u, 6 * u, 5 * u, "#a9d97a", 2 * u); p.ell(mx + 13 * u, my - 3 * u, 6 * u, 5 * u, "#a9d97a", 2 * u);
      break;
  }
}

function drawFace(p, cx, cy, R, s) {
  const u = (2 * R) / 100, F = FACES[s.expr] || FACES.neutral;
  const side = s.view === "side";
  const fx = cx + (side ? 16 * u : 0) + (s.turn || 0) * 8 * u;
  const look = [s.look?.[0] ?? 0, (s.look?.[1] ?? 0) - (F.lookUp || 0)];
  const ex = side ? 12 * u : 19.5 * u, ey = cy - 3 * u;
  const lid = s.lid || 0;
  for (const sd of [-1, 1]) {
    const x = fx + sd * ex;
    const es = side && sd < 0 ? F.es * 0.88 : F.es;
    drawEye(p, F.eye, x, ey, u, side ? [0.7 + 0.3 * look[0], look[1]] : look, lid, es, F.pupil, sd);
    let [dI, dO] = F.brow;
    if (F.oneUp && sd > 0) { dI -= 5; dO -= 6; }
    if (s.browUp) { dI -= s.browUp; dO -= s.browUp; }
    const by = ey - 19 * u * F.es;
    taper(p, [x - sd * 8 * u, by + dI * u], [x + sd * 9.5 * u, by + dO * u], 5.4 * u, 2.8 * u);
  }
  const mx = fx + (side ? 6 * u : 0), my = cy + 21 * u;
  drawMouth(p, s.mouth || F.mouth, mx, my, u, s.chew || 0, side ? 0.8 : 1);
  if (s.sweat) p.ell(cx + 40 * u, cy - 20 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
  if (s.mask || s.o?.mask) { p.poly([[fx - 34 * u, cy + 8 * u], [fx + 34 * u, cy + 8 * u], [fx + 28 * u, cy + 34 * u], [fx - 28 * u, cy + 34 * u]], "#9fd0e8", 2.6 * u); p.stroke([[fx - 34 * u, cy + 10 * u], [fx - 46 * u, cy - 2 * u]], 2 * u); p.stroke([[fx + 34 * u, cy + 10 * u], [fx + 46 * u, cy - 2 * u]], 2 * u); }
  if (F.tears || s.tears) for (const sd of [-1, 1]) { const tx = fx + sd * (ex + 4 * u), k = ((s.tk ?? 0) + (sd > 0 ? 0.5 : 0)) % 1; p.stroke([[tx, ey + 9 * u], [tx + sd * 2 * u, ey + 24 * u]], 3.4 * u, "#7cc4f2"); p.ell(tx + sd * 3 * u, ey + 14 * u + k * 26 * u, 3.4 * u, 5 * u, "#9fd4ff", 1.8 * u); }
}

// ---------------- hats ----------------
function hatBack(p, o, cx, cy, R) {
  if (o.hat === "bonnet") {
    // sun bonnet: big brim framing the face, drawn behind the head
    blob(p, wobble(cx, cy - 0.08 * R, R * 1.32, R * 1.26, o.seed + 5, 0.02), o.hatCol, 9, o.seed);
    p.poly([[cx - R * 0.9, cy + R * 0.7], [cx - R * 0.4, cy + R * 1.25], [cx - R * 0.25, cy + R * 1.15], [cx - R * 0.6, cy + R * 0.65]], o.hatCol, 6);
  }
  if (o.hat === "hood") blob(p, [[cx - R * 1.2, cy + R * 0.2], [cx + R * 1.2, cy + R * 0.2], [cx + R * 1.0, cy + R * 1.35], [cx - R * 1.0, cy + R * 1.35]], o.hatCol, 8, o.seed + 9);
  if (o.hat === "wig") for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) p.ell(cx + sd * R * 1.02, cy - R * 0.1 + i * R * 0.32, R * 0.2, R * 0.17, o.hatCol, 6);
  if (o.hat === "pony") blob(p, wobble(cx - R * 0.95, cy + R * 0.1, R * 0.32, R * 0.55, 3, 0.04), o.hatCol, 7, 3);
}
function hatFront(p, o, cx, cy, R, side) {
  const c = o.hatCol;
  switch (o.hat) {
    case "brodie": {
      blob(p, wobble(cx, cy - R * 0.62, R * 1.4, R * 0.16, o.seed + 2, 0.02), c, 8, o.seed);
      const pts = []; for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); pts.push([cx + R * 0.9 * Math.cos(t), cy - R * 0.62 + R * 0.6 * Math.sin(t)]); }
      blob(p, pts, c, 8, o.seed + 1); break;
    }
    case "kabuto": {
      // samurai helmet: flared neck guard, bowl, golden horn crest
      blob(p, [[cx - R * 1.35, cy - R * 0.05], [cx - R * 0.9, cy - R * 0.55], [cx + R * 0.9, cy - R * 0.55], [cx + R * 1.35, cy - R * 0.05], [cx + R * 1.1, cy + R * 0.12], [cx - R * 1.1, cy + R * 0.12]], c, 8, o.seed + 3);
      const pts = []; for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); pts.push([cx + R * 0.95 * Math.cos(t), cy - R * 0.5 + R * 0.62 * Math.sin(t)]); }
      blob(p, pts, c, 8, o.seed + 1);
      for (const sd of [-1, 1]) p.stroke([[cx + sd * R * 0.12, cy - R * 0.95], [cx + sd * R * 0.55, cy - R * 1.75]], 9, "#d9b45a");
      p.dot(cx, cy - R * 0.95, R * 0.14, "#d9b45a"); break;
    }
    case "eboshi": {
      blob(p, [[cx - R * 0.6, cy - R * 0.55], [cx - R * 0.45, cy - R * 1.9], [cx + R * 0.35, cy - R * 1.75], [cx + R * 0.62, cy - R * 0.55]], c, 7, o.seed + 1); break;
    }
    case "mongol": {
      // fur-rimmed pointed cap
      const pts = []; for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); pts.push([cx + R * 0.95 * Math.cos(t), cy - R * 0.55 + R * 0.9 * Math.sin(t)]); }
      blob(p, pts, c, 8, o.seed + 1); p.poly([[cx - R * 0.25, cy - R * 1.35], [cx, cy - R * 1.8], [cx + R * 0.25, cy - R * 1.35]], c, 6);
      blob(p, wobble(cx, cy - R * 0.52, R * 1.12, R * 0.2, o.seed + 4, 0.06), "#8a6a48", 7, o.seed + 4); p.dot(cx, cy - R * 1.82, R * 0.1, "#d9b45a"); break;
    }
    case "mhelm": {
      // Mongol iron helmet: pointed dome, spike, plume, leather flaps
      for (const sd of [-1, 1]) blob(p, [[cx + sd * R * 0.95, cy - R * 0.5], [cx + sd * R * 1.15, cy + R * 0.45], [cx + sd * R * 0.75, cy + R * 0.4]], "#5a3a24", 6, o.seed + 6);
      const pts = []; for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); pts.push([cx + R * 1.0 * Math.cos(t), cy - R * 0.45 + R * 0.95 * Math.sin(t) * (1 + 0.25 * Math.abs(Math.cos(t)) * 0)]); }
      pts.splice(10, 1, [cx, cy - R * 1.65]);
      blob(p, pts, c, 8, o.seed + 1); p.stroke([[cx, cy - R * 1.6], [cx, cy - R * 2.0]], 6, "#3a3a40");
      blob(p, wobble(cx + R * 0.05, cy - R * 2.1, R * 0.16, R * 0.22, o.seed + 7, 0.08), "#b8302a", 5, o.seed + 7); break;
    }
    case "m1": {
      // US M1 helmet: smooth dome + narrow rim, net strap
      blob(p, wobble(cx, cy - R * 0.5, R * 1.18, R * 0.12, o.seed + 2, 0.02), c, 7, o.seed);
      const pts = []; for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); pts.push([cx + R * 1.04 * Math.cos(t), cy - R * 0.5 + R * 0.78 * Math.sin(t)]); }
      blob(p, pts, c, 8, o.seed + 1); p.stroke([[cx - R * 0.6, cy - R * 0.9], [cx + R * 0.5, cy - R * 1.05]], 4, dark(c, 0.7)); break;
    }
    case "stahl": {
      // German helmet: deep dome with flared skirt at the back
      const pts = []; for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); pts.push([cx + R * 1.02 * Math.cos(t), cy - R * 0.35 + R * 0.85 * Math.sin(t)]); }
      pts.push([cx + R * 1.12, cy + R * 0.05], [cx - R * 1.18, cy + R * 0.12]);
      blob(p, pts, c, 8, o.seed + 1); break;
    }
    case "hardhat": {
      blob(p, wobble(cx, cy - R * 0.5, R * 1.25, R * 0.13, o.seed + 2, 0.02), c, 7, o.seed);
      const pts = []; for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); pts.push([cx + R * 0.98 * Math.cos(t), cy - R * 0.5 + R * 0.75 * Math.sin(t)]); }
      blob(p, pts, c, 8, o.seed + 1); p.stroke([[cx, cy - R * 1.22], [cx, cy - R * 0.55]], 6, dark(c, 0.8)); break;
    }
    case "bobbyhat": {
      const pts = []; for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); pts.push([cx + R * 0.9 * Math.cos(t), cy - R * 0.5 + R * 1.25 * Math.sin(t)]); }
      blob(p, pts, c, 8, o.seed + 1); blob(p, wobble(cx, cy - R * 0.5, R * 1.1, R * 0.12, o.seed + 2, 0.02), c, 7, o.seed); p.dot(cx, cy - R * 1.0, R * 0.18, "#c8c8cc"); p.dot(cx, cy - R * 1.75, R * 0.1, "#c8c8cc"); break;
    }
    case "bonnet": {
      const pts = [];
      for (let i = 0; i <= 24; i++) { const t = rad(180 + (180 * i) / 24); pts.push([cx + R * 1.12 * Math.cos(t), cy - R * 0.28 + R * 0.92 * Math.sin(t)]); }
      pts.push([cx + R * 1.05, cy - R * 0.2], [cx - R * 1.05, cy - R * 0.2]);
      blob(p, pts, c, 9, o.seed + 1);
      for (let k = -2; k <= 2; k++) p.stroke(quadPts([cx + k * R * 0.32, cy - R * 0.25], [cx + k * R * 0.36, cy - R * 0.8], [cx + k * R * 0.18, cy - R * 1.12], 6), 3, dark(c, 0.6));
      // ribbon bow under chin
      p.ell(cx - R * 0.18, cy + R * 0.98, R * 0.14, R * 0.08, c, 4); p.ell(cx + R * 0.18, cy + R * 0.98, R * 0.14, R * 0.08, c, 4);
      break;
    }
    case "straw": {
      blob(p, wobble(cx + (side ? R * 0.1 : 0), cy - R * 0.72, R * 1.55, R * 0.24, o.seed + 2, 0.02), c, 8, o.seed);
      const cr = [[cx - R * 0.68, cy - R * 0.74], [cx - R * 0.6, cy - R * 1.22], [cx + R * 0.6, cy - R * 1.24], [cx + R * 0.7, cy - R * 0.74]];
      blob(p, cr, mixc(c, "#ffffff", 0.08), 8, o.seed + 3);
      p.poly([[cx - R * 0.68, cy - R * 0.88], [cx + R * 0.7, cy - R * 0.88], [cx + R * 0.7, cy - R * 0.76], [cx - R * 0.68, cy - R * 0.76]], "#b5432f", 0);
      for (let k = 0; k < 9; k++) p.stroke([[cx - R * 1.4 + k * R * 0.35, cy - R * 0.74], [cx - R * 1.3 + k * R * 0.35, cy - R * 0.66]], 2.5, dark(c, 0.7));
      break;
    }
    case "felt": {
      blob(p, wobble(cx, cy - R * 0.74, R * 1.25, R * 0.17, o.seed + 2, 0.02), c, 8, o.seed);
      blob(p, [[cx - R * 0.66, cy - R * 0.76], [cx - R * 0.55, cy - R * 1.3], [cx, cy - R * 1.22], [cx + R * 0.55, cy - R * 1.32], [cx + R * 0.67, cy - R * 0.76]], c, 8, o.seed + 4);
      p.poly([[cx - R * 0.65, cy - R * 0.9], [cx + R * 0.66, cy - R * 0.9], [cx + R * 0.66, cy - R * 0.78], [cx - R * 0.65, cy - R * 0.78]], dark(c, 0.55), 0);
      break;
    }
    case "top": {
      blob(p, wobble(cx, cy - R * 0.78, R * 1.1, R * 0.15, o.seed + 2, 0.02), c, 8, o.seed);
      blob(p, [[cx - R * 0.6, cy - R * 0.8], [cx - R * 0.62, cy - R * 1.75], [cx + R * 0.62, cy - R * 1.75], [cx + R * 0.6, cy - R * 0.8]], c, 8, o.seed + 4);
      p.poly([[cx - R * 0.6, cy - R * 0.95], [cx + R * 0.6, cy - R * 0.95], [cx + R * 0.6, cy - R * 0.84], [cx - R * 0.6, cy - R * 0.84]], "#6a2a3a", 0);
      break;
    }
    case "cap": {
      const pts = [];
      for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); pts.push([cx + R * 1.02 * Math.cos(t), cy - R * 0.45 + R * 0.68 * Math.sin(t)]); }
      blob(p, pts, c, 8, o.seed + 1);
      const d = side ? 1 : 0.4;
      blob(p, [[cx + R * 0.1, cy - R * 0.48], [cx + R * (0.6 + 0.7 * d), cy - R * 0.5], [cx + R * (0.55 + 0.7 * d), cy - R * 0.36], [cx + R * 0.05, cy - R * 0.38]], dark(c, 0.8), 7, o.seed + 6);
      break;
    }
    case "fedora": {
      blob(p, wobble(cx + (side ? R * 0.15 : 0), cy - R * 0.74, R * 1.32, R * 0.2, o.seed + 2, 0.02), c, 8, o.seed);
      blob(p, [[cx - R * 0.66, cy - R * 0.76], [cx - R * 0.58, cy - R * 1.25], [cx - R * 0.15, cy - R * 1.12], [cx + R * 0.15, cy - R * 1.12], [cx + R * 0.58, cy - R * 1.27], [cx + R * 0.67, cy - R * 0.76]], c, 8, o.seed + 4);
      p.poly([[cx - R * 0.65, cy - R * 0.9], [cx + R * 0.66, cy - R * 0.9], [cx + R * 0.66, cy - R * 0.79], [cx - R * 0.65, cy - R * 0.79]], "#1a1820", 0);
      break;
    }
    case "bowler": {
      blob(p, wobble(cx, cy - R * 0.74, R * 1.18, R * 0.15, o.seed + 2, 0.02), c, 8, o.seed);
      const pts = []; for (let k = 0; k <= 20; k++) { const t = rad(180 + (180 * k) / 20); pts.push([cx + R * 0.68 * Math.cos(t), cy - R * 0.76 + R * 0.62 * Math.sin(t)]); }
      blob(p, pts, c, 8, o.seed + 4);
      break;
    }
    case "crown": {
      const pts = [[cx - R * 0.72, cy - R * 0.62]];
      for (let k = 0; k <= 4; k++) { pts.push([cx - R * 0.72 + k * R * 0.36 - R * 0.09, cy - R * (k % 2 ? 1.05 : 1.25)]); pts.push([cx - R * 0.72 + k * R * 0.36 + R * 0.09, cy - R * 0.9]); }
      pts.push([cx + R * 0.72, cy - R * 0.62]);
      blob(p, pts, c, 7, o.seed);
      for (let k = 0; k < 3; k++) p.dot(cx - R * 0.36 + k * R * 0.36, cy - R * 0.74, R * 0.07, ["#c0392f", "#2f6ac0", "#c0392f"][k]);
      break;
    }
    case "coif": {
      const pts = [];
      for (let i = 0; i <= 24; i++) { const t = rad(180 + (180 * i) / 24); pts.push([cx + R * 1.1 * Math.cos(t), cy - R * 0.18 + R * 0.95 * Math.sin(t)]); }
      pts.push([cx + R * 1.08, cy + R * 0.2], [cx + R * 0.92, cy + R * 0.32], [cx + R * 0.92, cy - R * 0.25], [cx - R * 0.92, cy - R * 0.25], [cx - R * 0.92, cy + R * 0.32], [cx - R * 1.08, cy + R * 0.2]);
      blob(p, pts, c, 8, o.seed + 1);
      break;
    }
    case "hood": {
      const pts = [];
      for (let i = 0; i <= 24; i++) { const t = rad(180 + (180 * i) / 24); pts.push([cx + R * 1.12 * Math.cos(t), cy - R * 0.05 + R * 1.05 * Math.sin(t)]); }
      pts.push([cx + R * 1.12, cy + R * 0.7], [cx + R * 0.95, cy + R * 0.75], [cx + R * 0.95, cy - R * 0.2], [cx - R * 0.95, cy - R * 0.2], [cx - R * 0.95, cy + R * 0.75], [cx - R * 1.12, cy + R * 0.7]);
      blob(p, pts, c, 8, o.seed + 1);
      break;
    }
    case "beret": {
      blob(p, wobble(cx + R * 0.15, cy - R * 0.78, R * 0.95, R * 0.32, o.seed + 3, 0.04), c, 8, o.seed);
      p.poly([[cx - R * 0.72, cy - R * 0.72], [cx + R * 0.74, cy - R * 0.72], [cx + R * 0.74, cy - R * 0.6], [cx - R * 0.72, cy - R * 0.6]], dark(c, 0.7), 0);
      break;
    }
    case "wig": {
      const pts = [];
      for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); pts.push([cx + R * 1.04 * Math.cos(t), cy - R * 0.32 + R * 0.78 * Math.sin(t)]); }
      blob(p, pts, c, 8, o.seed + 1);
      for (let k = 0; k < 5; k++) p.arc(cx - R * 0.7 + k * R * 0.35, cy - R * 0.62, R * 0.16, R * 0.1, 200, 340, 3, "#bdb8ac");
      break;
    }
    case "slouch": {
      // Australian slouch hat: wide brim, left side pinned up with a rising-sun badge
      blob(p, wobble(cx + R * 0.15, cy - R * 0.72, R * 1.45, R * 0.19, o.seed + 2, 0.02), c, 8, o.seed);
      blob(p, [[cx - R * 0.64, cy - R * 0.74], [cx - R * 0.54, cy - R * 1.3], [cx, cy - R * 1.16], [cx + R * 0.54, cy - R * 1.32], [cx + R * 0.66, cy - R * 0.74]], c, 8, o.seed + 4);
      p.poly([[cx - R * 0.64, cy - R * 0.9], [cx + R * 0.66, cy - R * 0.9], [cx + R * 0.66, cy - R * 0.77], [cx - R * 0.64, cy - R * 0.77]], "#4a3a26", 0);
      if (!side) { blob(p, [[cx - R * 1.32, cy - R * 0.74], [cx - R * 1.22, cy - R * 1.42], [cx - R * 0.66, cy - R * 1.08], [cx - R * 0.6, cy - R * 0.76]], dark(c, 0.9), 7, o.seed + 6); p.dot(cx - R * 0.98, cy - R * 0.98, R * 0.1, "#d9b45a"); }
      break;
    }
    case "shako": {
      blob(p, [[cx - R * 0.62, cy - R * 0.7], [cx - R * 0.56, cy - R * 1.85], [cx + R * 0.56, cy - R * 1.85], [cx + R * 0.62, cy - R * 0.7]], c, 8, o.seed + 4);
      p.poly([[cx - R * 0.62, cy - R * 0.84], [cx + R * 0.62, cy - R * 0.84], [cx + R * 0.62, cy - R * 0.7], [cx - R * 0.62, cy - R * 0.7]], "#e8c45a", 0);
      blob(p, wobble(cx, cy - R * 0.66, R * 0.8, R * 0.1, o.seed + 2, 0.02), c, 6, o.seed);
      blob(p, wobble(cx + R * 0.1, cy - R * 2.05, R * 0.16, R * 0.3, o.seed + 7, 0.05), "#c0392f", 5, o.seed + 7);
      p.dot(cx, cy - R * 1.3, R * 0.12, "#e8c45a");
      break;
    }
    case "bicorne": {
      blob(p, [[cx - R * 1.35, cy - R * 0.68], [cx - R * 0.6, cy - R * 1.35], [cx, cy - R * 1.45], [cx + R * 0.6, cy - R * 1.35], [cx + R * 1.35, cy - R * 0.68], [cx, cy - R * 0.82]], c, 8, o.seed + 3);
      p.stroke([[cx - R * 1.2, cy - R * 0.74], [cx, cy - R * 0.9], [cx + R * 1.2, cy - R * 0.74]], 5, "#e8c45a");
      p.dot(cx + R * 0.3, cy - R * 1.05, R * 0.12, "#e8c45a");
      break;
    }
    case "turban": {
      blob(p, wobble(cx, cy - R * 0.88, R * 1.12, R * 0.62, o.seed + 3, 0.04), c, 8, o.seed);
      for (let k = 0; k < 3; k++) p.arc(cx, cy - R * (0.72 + k * 0.22), R * 1.0, R * 0.25, 190, 350, 4, "#cfc4a8");
      p.ell(cx, cy - R * 1.45, R * 0.28, R * 0.22, "#c0392f", 5);
      break;
    }
    case "nightcap": {
      blob(p, [[cx - R * 1.0, cy - R * 0.55], [cx - R * 0.6, cy - R * 1.2], [cx + R * 0.4, cy - R * 1.5], [cx + R * 1.3, cy - R * 1.1], [cx + R * 1.0, cy - R * 0.55]], c, 8, o.seed + 3);
      p.dot(cx + R * 1.35, cy - R * 1.05, R * 0.18, "#c0392f");
      p.poly([[cx - R * 1.0, cy - R * 0.7], [cx + R * 1.0, cy - R * 0.7], [cx + R * 1.0, cy - R * 0.55], [cx - R * 1.0, cy - R * 0.55]], "#d9d2c0", 0);
      break;
    }
    case "mitre": {
      blob(p, [[cx - R * 0.7, cy - R * 0.62], [cx - R * 0.55, cy - R * 1.55], [cx, cy - R * 2.15], [cx + R * 0.55, cy - R * 1.55], [cx + R * 0.7, cy - R * 0.62]], c, 8, o.seed + 4);
      p.poly([[cx - R * 0.7, cy - R * 0.82], [cx + R * 0.7, cy - R * 0.82], [cx + R * 0.7, cy - R * 0.64], [cx - R * 0.7, cy - R * 0.64]], "#e8c45a", 0);
      p.stroke([[cx, cy - R * 0.82], [cx, cy - R * 2.0]], 7, "#e8c45a");
      p.stroke([[cx - R * 0.3, cy - R * 1.35], [cx + R * 0.3, cy - R * 1.35]], 7, "#e8c45a");
      break;
    }
    case "helmet": {
      const pts = []; for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); pts.push([cx + R * 1.06 * Math.cos(t), cy - R * 0.35 + R * 0.85 * Math.sin(t)]); }
      blob(p, pts, c, 8, o.seed + 1); p.stroke([[cx, cy - R * 1.2], [cx, cy - R * 0.4]], 5, dark(c, 0.6));
      blob(p, wobble(cx, cy - R * 1.3, R * 0.2, R * 0.28, o.seed + 7, 0.05), "#c0392f", 5, o.seed + 7);
      break;
    }
    case "pony": {
      const pts = [];
      for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); pts.push([cx + R * 1.03 * Math.cos(t), cy - R * 0.3 + R * 0.75 * Math.sin(t)]); }
      blob(p, pts, c, 8, 9);
      break;
    }
  }
  if (o.glasses) {
    const u = (2 * R) / 100, fx = cx + (side ? 16 * u : 0), ey = cy - 3 * u;
    for (const sd of [-1, 1]) p.ell(fx + sd * (side ? 11 : 18) * u, ey, 12 * u, 12 * u, null, 2.6 * u);
    p.stroke([[fx - (side ? 0 : 6) * u, ey - u], [fx + (side ? 0 : 6) * u, ey - u]], 2.4 * u);
  }
}

// ---------------- bodies ----------------
function body(p, o, s, cx) {
  const side = s.view === "side", k = side ? 0.74 : 1, X = (x) => cx + (x - 300) * k;
  const top = 368;
  switch (o.body) {
    case "dress": {
      const hem = [];
      for (let i = 0; i <= 10; i++) hem.push([X(450 - i * 30), 728 + 9 * Math.sin(i * 1.7 + (s.sway || 0) * 30)]);
      const pts = [[X(258), top], [X(342), top], [X(372), 470], [X(420), 610], ...hem, [X(180), 610], [X(228), 470]];
      blob(p, pts, o.main, 10, o.seed);
      if (o.regency) p.poly([[X(250), 410], [X(350), 410], [X(356), 428], [X(244), 428]], o.trim, 0);
      else p.poly([[X(232), 468], [X(368), 468], [X(371), 486], [X(229), 486]], o.trim, 0);
      if (o.apron) blob(p, [[X(240), 486], [X(360), 486], [X(385), 690], [X(215), 690]], o.apron, 7, o.seed + 2);
      // collar
      p.poly([[X(270), top - 2], [X(300), top + 26], [X(330), top - 2]], WHITE, 5);
      // calico dots
      for (let i = 0; i < 14; i++) { const x = X(200 + rnd(o.seed, i) * 200), y = 500 + rnd(o.seed, i + 30) * 210; if (!o.apron || Math.abs(x - cx) > 80 * k) p.dot(x, y, 4, mixc(o.main, "#ffffff", 0.45)); }
      return 640;
    }
    case "overalls": {
      blob(p, [[X(232), top], [X(368), top], [X(378), 600], [X(222), 600]], o.shirt, 9, o.seed);
      const bib = [[X(250), 445], [X(350), 445], [X(368), 560], [X(380), 712], [X(306), 712], [X(300), 660], [X(294), 712], [X(220), 712], [X(232), 560]];
      blob(p, bib, o.main, 10, o.seed + 1);
      p.band([[X(254), 448], [X(244), top + 4]], o.main, 14, 4); p.band([[X(346), 448], [X(356), top + 4]], o.main, 14, 4);
      p.dot(X(262), 456, 7, "#e8c45a"); p.dot(X(338), 456, 7, "#e8c45a");
      blob(p, [[X(278), 480], [X(322), 480], [X(320), 520], [X(280), 520]], dark(o.main, 0.85), 4, o.seed + 2);
      p.stroke([[X(300), 600], [X(300), 660]], 3, dark(o.main, 0.6));
      return 650;
    }
    case "flannel": {
      blob(p, [[X(228), 590], [X(372), 590], [X(376), 705], [X(306), 708], [X(300), 670], [X(294), 708], [X(224), 705]], o.pants, 9, o.seed + 1);
      const tor = wobble(cx, 485, 82 * k, 128, o.seed, 0.02);
      blob(p, tor, o.main, 10, o.seed);
      p.clip(tor, () => {
        for (let i = -4; i <= 4; i++) p.stroke([[cx + i * 30 * k, 340], [cx + i * 30 * k, 640]], 7, dark(o.main, 0.7));
        for (let j = 0; j < 7; j++) p.stroke([[cx - 100, 390 + j * 36], [cx + 100, 390 + j * 36]], 6, dark(o.main, 0.78));
      });
      p.band([[X(262), top + 6], [X(270), 610]], o.strap, 10, 3); p.band([[X(338), top + 6], [X(330), 610]], o.strap, 10, 3);
      p.poly([[X(275), top], [X(300), top + 24], [X(325), top]], dark(o.main, 0.85), 5);
      return 650;
    }
    case "frock": {
      const wide = o.stout ? 1.18 : 1, Xw = (x) => cx + (x - 300) * k * wide, hemY = o.robe ? 860 : 770;
      blob(p, [[Xw(232), top], [Xw(368), top], [Xw(386), 640], [Xw(392), hemY], [Xw(312), hemY - 10], [Xw(300), o.robe ? hemY - 5 : 690], [Xw(288), hemY - 10], [Xw(208), hemY], [Xw(214), 640]], o.main, 10, o.seed);
      p.poly([[X(270), top], [X(330), top], [X(310), 520], [X(290), 520]], o.shirt, 5);
      p.poly([[X(285), top + 6], [X(300), top + 18], [X(315), top + 6], [X(315), top + 30], [X(300), top + 18], [X(285), top + 30]], o.tie, 3);
      p.stroke([[X(268), top + 2], [X(292), 520]], 5, mixc(o.main, "#ffffff", 0.25)); p.stroke([[X(332), top + 2], [X(308), 520]], 5, mixc(o.main, "#ffffff", 0.25));
      if (o.pinstripe) for (let i = -3; i <= 3; i++) if (Math.abs(i) > 0) p.stroke([[X(300 + i * 26), top + 20], [X(300 + i * 28), 750]], 2.5, "#5a5c6e");
      for (let i = 0; i < 3; i++) p.dot(X(322), 545 + i * 34, 5, "#c9b27a");
      if (o.chain) { p.arc(X(300), top + 10, 60 * k, 90, 20, 160, 9, "#e2c25a"); p.dot(X(300), top + 102, 14, "#e2c25a"); }
      return 660;
    }
    case "vest": {
      blob(p, [[X(234), 590], [X(366), 590], [X(370), 700], [X(304), 702], [X(300), 668], [X(296), 702], [X(230), 700]], o.pants, 9, o.seed + 1);
      blob(p, [[X(236), top], [X(364), top], [X(372), 610], [X(228), 610]], o.shirt, 9, o.seed);
      blob(p, [[X(240), top + 6], [X(292), top + 6], [X(300), 520], [X(300), 612], [X(232), 612]], o.main, 8, o.seed + 2);
      blob(p, [[X(360), top + 6], [X(308), top + 6], [X(300), 520], [X(300), 612], [X(368), 612]], o.main, 8, o.seed + 3);
      for (let i = 0; i < 3; i++) p.dot(X(312), 535 + i * 26, 4.5, "#3a3a44");
      return 650;
    }
    case "tunic": {
      blob(p, [[X(236), top], [X(364), top], [X(392), 600], [X(398), 712], [X(202), 712], [X(208), 600]], o.main, 10, o.seed);
      p.poly([[X(214), 560], [X(386), 560], [X(388), 584], [X(212), 584]], o.belt || "#3a2418", 0);
      p.dot(X(300), 572, 10, "#c9a24a");
      p.poly([[X(278), top], [X(300), top + 30], [X(322), top]], dark(o.main, 0.8), 5);
      return 660;
    }
    case "tshirt": default: {
      blob(p, [[X(240), 580], [X(360), 580], [X(366), 680], [X(304), 684], [X(300), 650], [X(296), 684], [X(234), 680]], o.pants, 9, o.seed + 1);
      blob(p, wobble(cx, 480, 76 * k, 118, o.seed, 0.025), o.main, 10, o.seed);
      if (o.turtle) blob(p, [[cx - 30 * k, top - 22], [cx + 30 * k, top - 22], [cx + 34 * k, top + 18], [cx - 34 * k, top + 18]], o.main, 7, o.seed + 5);
      else p.arc(cx, top + 4, 22 * k, 14, 10, 170, 5, dark(o.main, 0.6));
      return 640;
    }
  }
}

/** arm: from shoulder sh, angle a (deg from straight down, + = outward for side sd), elbow bend b (deg) */
function armPts(sh, a, b, sd, L1 = 118, L2 = 112) {
  const t1 = rad(a), t2 = rad(a + b);
  const el = [sh[0] + sd * Math.sin(t1) * L1, sh[1] + Math.cos(t1) * L1];
  const hd = [el[0] + sd * Math.sin(t2) * L2, el[1] + Math.cos(t2) * L2];
  return [sh, el, hd];
}
const LIMB = 12.5;
function drawArm(p, pts, seed, hand = true) {
  const [s, e, h] = pts;
  penLine(p, quadPts(s, [(s[0] + e[0]) / 2 + 2, (s[1] + e[1]) / 2], e, 6), LIMB, INK, seed);
  penLine(p, quadPts(e, [(e[0] + h[0]) / 2 - 2, (e[1] + h[1]) / 2], h, 6), LIMB, INK, seed + 3);
  if (hand) p.dot(h[0], h[1], 12.5, INK);
}

// ---------------- props held in a hand ----------------
const txt2 = (q, t, x, y) => { const g = q.g; g.save(); g.fillStyle = "#b8302a"; g.font = "bold 26px Impact"; g.textAlign = "center"; g.fillText(t, x, y); g.restore(); };
function drawProp(p, kind, h, ang = 0, s = {}) {
  const g = p.g;
  g.save(); g.translate(h[0], h[1]); g.rotate(rad(ang));
  const q = new Pen(g); q.ol = 6;
  switch (kind) {
    case "paddle": q.poly([[-7, -160], [7, -160], [7, 120], [-7, 120]], "#b98a52", 5); q.poly([[-22, 120], [22, 120], [18, 240], [-18, 240]], "#c79a5e", 6); break;
    case "umbrella": {
      q.poly([[-5, 90], [5, 90], [5, -150], [-5, -150]], "#3a2a22", 4);
      const c = []; for (let i = 0; i <= 20; i++) { const t = rad(180 + (180 * i) / 20); c.push([190 * Math.cos(t), -150 + 85 * Math.sin(t)]); }
      for (let i = 4; i >= 0; i--) c.push([-190 + i * 95 + 47, -150 + 14 * Math.sin(i * 3.1)]);
      q.poly(c, "#2b2b40", 8); for (let k = -1; k <= 1; k++) q.stroke([[0, -235], [k * 95, -150]], 4, "#4a4a66");
      q.arc(-14, 90, 14, 14, 0, 180, 7, "#3a2a22");
      break;
    }
    case "paper": {
      q.poly([[-110, -150], [100, -160], [110, 40], [-100, 50]], "#f4efe0", 6);
      g.save(); g.fillStyle = "#2a2230"; g.font = "bold 38px Georgia, serif"; g.textAlign = "center";
      g.fillText(s.paperA || "LE", 0, -95); g.fillText(s.paperB || "MONDE", 0, -55); g.restore();
      for (let i = 0; i < 4; i++) q.stroke([[-85, -20 + i * 15], [85, -22 + i * 15]], 4, "#9a9488");
      break;
    }
    case "jar": {
      q.poly([[-40, -100], [40, -100], [48, 40], [-48, 40]], "rgba(200,235,240,0.75)", 6);
      q.ell(0, 0, 34, 30, "#5fae3a", 4); q.ell(-10, -6, 9, 7, "#8fd65a", 0);
      q.poly([[-44, -118], [44, -118], [44, -100], [-44, -100]], "#9a7a4a", 5);
      break;
    }
    case "meat": drawMeat(q, 7, 0, 0, 70, 0); break;
    case "tea": q.poly([[-34, -40], [34, -40], [28, 10], [-28, 10]], "#f7f5ef", 5); q.arc(40, -18, 14, 16, -90, 90, 6); q.ell(0, 16, 50, 9, "#f7f5ef", 5); q.ell(0, -40, 32, 7, "#6a3a1a", 3); for (let i = 0; i < 2; i++) q.stroke([[-10 + i * 18, -60], [-4 + i * 18, -90], [-12 + i * 18, -120]], 4, "#d9d6cf"); break;
    case "tankard": q.poly([[-36, -70], [36, -70], [34, 30], [-34, 30]], "#9aa0a8", 6); q.arc(44, -20, 18, 28, -90, 90, 9, "#7a8088"); q.ell(0, -72, 40, 16, "#f4ead2", 5); break;
    case "pot": q.poly([[-70, -30], [70, -30], [60, 40], [-60, 40]], "#5a5a62", 6); q.stroke([[70, -20], [150, -40]], 10, "#3a3a40"); q.ell(0, -30, 70, 14, "#3b2214", 4); break;
    case "bag": q.ell(0, 30, 80, 70, "#c9a46a", 7); q.poly([[-26, -40], [26, -40], [36, -10], [-36, -10]], "#b8935a", 6); q.stroke([[-30, -36], [30, -36]], 6, "#6a4a2a"); { const g2 = q.g; g2.save(); g2.fillStyle = "#3a2a1a"; g2.font = "bold 70px Georgia, serif"; g2.textAlign = "center"; g2.fillText("\u00a3", 0, 58); g2.restore(); } break;
    case "gavel": q.poly([[-6, -10], [6, -10], [6, 140], [-6, 140]], "#7a4a2a", 4); q.poly([[-50, -40], [50, -40], [50, 0], [-50, 0]], "#6a3a1a", 6); break;
    case "envelope": q.poly([[-90, -55], [90, -55], [90, 55], [-90, 55]], "#efe2c2", 6); q.stroke([[-90, -55], [0, 10], [90, -55]], 5, "#9a8a6a"); q.poly([[-70, -80], [70, -80], [70, -50], [-70, -50]], "#7fae6a", 4); break;
    case "glass": q.poly([[-22, -50], [22, -50], [16, 40], [-16, 40]], "#e8f2f6", 5); q.poly([[-20, -20], [20, -20], [16, 40], [-16, 40]], "#a83a3a", 0); break;
    case "flagUS": q.poly([[-4, -200], [4, -200], [4, 120], [-4, 120]], "#5a4430", 3); for (let k = 0; k < 7; k++) q.poly([[4, -200 + k * 14], [150, -200 + k * 14], [150, -186 + k * 14], [4, -186 + k * 14]], k % 2 ? "#ffffff" : "#b22234", 0); q.poly([[4, -200], [64, -200], [64, -150], [4, -150]], "#3c3b6e", 0); break;
    case "apple": q.ell(0, 0, 46, 44, s.rot ? "#8a9a3a" : "#c0392f", 6); q.stroke([[0, -40], [6, -62]], 6, "#5a3a24"); if (s.rot) { q.dot(-12, 6, 8, "#4a3a20"); q.dot(14, -10, 6, "#4a3a20"); } break;
    case "cup": q.poly([[-34, -46], [34, -46], [26, 50], [-26, 50]], "#d8dce4", 6); q.ell(0, -46, 34, 10, "#e8dcb4", 4); break;
    case "pistol": q.poly([[-10, -10], [80, -10], [80, 12], [-10, 12]], "#3a3a40", 4); q.poly([[-12, 0], [10, 0], [6, 60], [-16, 60]], "#5a3a24", 5); break;
    case "medal": q.stroke([[-20, -120], [0, -20], [20, -120]], 10, "#c0392f"); q.ell(0, 10, 44, 44, "#e8c040", 7); q.ell(0, 10, 24, 24, null, 4); break;
    case "shot": q.poly([[-30, -40], [30, -40], [24, 50], [-24, 50]], "#e8f2f6", 5); q.poly([[-27, -10], [27, -10], [24, 50], [-24, 50]], "#c88a3a", 0); break;
    case "beer": q.poly([[-22, -50], [22, -50], [22, 90], [-22, 90]], "#6a4a1a", 5); q.poly([[-22, 0], [22, 0], [22, 40], [-22, 40]], "#efe6c8", 3); q.poly([[-9, -100], [9, -100], [10, -50], [-10, -50]], "#6a4a1a", 4); break;
    case "milk": q.poly([[-22, -50], [22, -50], [22, 90], [-22, 90]], "#cfe4ea", 5); q.poly([[-20, 10], [20, 10], [20, 86], [-20, 86]], "#f6f2e4", 0); q.poly([[-9, -100], [9, -100], [10, -50], [-10, -50]], "#cfe4ea", 4); break;
    case "cig": q.poly([[-6, -40], [6, -40], [6, 40], [-6, 40]], "#f6f2ea", 3); q.dot(0, -44, 8, "#ff7a2a"); break;
    case "choc": q.poly([[-50, -30], [50, -30], [50, 30], [-50, 30]], "#5a3020", 5); q.poly([[-50, -30], [10, -30], [10, 30], [-50, 30]], "#c0392f", 4); break;
    case "towel": q.poly([[-40, -60], [40, -60], [44, 90], [-36, 90]], "#e8e0f0", 5); q.stroke([[-40, 60], [44, 60]], 6, "#3a6ab0"); break;
    case "katana": q.poly([[-5, -260], [5, -250], [7, 40], [-7, 40]], "#d8dce4", 4); q.poly([[-26, 40], [26, 40], [26, 54], [-26, 54]], "#c8a040", 4); q.poly([[-8, 54], [8, 54], [8, 140], [-8, 140]], "#2a1a1a", 4); break;
    case "bow": q.arc(0, 0, 40, 220, -80, 80, 9, "#6a4426"); q.stroke([[14, -216], [14, 216]], 3, "#e8e0d0"); break;
    case "scroll": q.poly([[-70, -90], [70, -90], [70, 90], [-70, 90]], "#efe2c0", 5); for (let i = 0; i < 4; i++) q.stroke([[40 - i * 26, -70], [40 - i * 26, 70]], 6, "#2a2020"); q.ell(0, -92, 78, 12, "#8a2a24", 4); q.ell(0, 92, 78, 12, "#8a2a24", 4); break;
    case "spear": q.poly([[-5, -300], [5, -300], [5, 160], [-5, 160]], "#6a4a2a", 4); q.poly([[-14, -300], [14, -300], [0, -380]], "#c8ccd4", 4); q.poly([[-12, -290], [12, -290], [12, -270], [-12, -270]], "#b8302a", 0); break;
    case "oar": q.poly([[-6, -200], [6, -200], [6, 140], [-6, 140]], "#8a6a3a", 4); q.poly([[-20, 140], [20, 140], [16, 260], [-16, 260]], "#9a7a4a", 5); break;
    case "torch2": q.poly([[-8, -40], [8, -40], [10, 160], [-10, 160]], "#6a4426", 5); q.ell(0, -70, 30, 46, "#f2a03a", 5); q.ell(0, -60, 16, 26, "#ffe08a", 0); break;
    case "brush": q.poly([[-5, -150], [5, -150], [5, 60], [-5, 60]], "#8a6a3a", 4); q.poly([[-12, -150], [12, -150], [8, -210], [-8, -210]], "#c84a2a", 4); break;
    case "headset": q.arc(0, -40, 60, 50, 200, 340, 8, "#2a2a2e"); q.ell(-58, -20, 18, 24, "#2a2a2e", 4); q.ell(58, -20, 18, 24, "#2a2a2e", 4); break;
    case "binoc": q.poly([[-40, -30], [-4, -30], [-4, 40], [-40, 40]], "#2a2a2e", 5); q.poly([[4, -30], [40, -30], [40, 40], [4, 40]], "#2a2a2e", 5); q.ell(-22, -34, 16, 8, "#8ab0c8", 3); q.ell(22, -34, 16, 8, "#8ab0c8", 3); break;
    case "key": q.poly([[-60, 20], [60, 20], [60, 50], [-60, 50]], "#3a3a3e", 5); q.poly([[-10, -10], [40, -10], [40, 20], [-10, 20]], "#c8a040", 4); break;
    case "pump": q.poly([[-20, -120], [20, -120], [20, 80], [-20, 80]], "#5a6a5a", 5); q.poly([[-60, -140], [60, -140], [60, -120], [-60, -120]], "#2a2a2a", 4); break;
    case "cheese": q.ell(0, 0, 80, 34, "#e8c060", 6); q.poly([[-80, 0], [80, 0], [80, 40], [-80, 40]], "#e8c060", 0); q.ell(0, 40, 80, 34, "#d8a840", 6); q.stroke([[-80, 0], [-80, 40]], 6); q.stroke([[80, 0], [80, 40]], 6); break;
    case "bucket": q.poly([[-40, -40], [40, -40], [30, 50], [-30, 50]], "#7a5a3a", 6); q.arc(0, -40, 40, 40, 180, 360, 5); q.poly([[-36, -36], [36, -36], [34, -20], [-34, -20]], "#6a9ab8", 0); break;
    case "spade": q.poly([[-5, -200], [5, -200], [5, 60], [-5, 60]], "#7a5a3a", 4); q.poly([[-30, 60], [30, 60], [24, 140], [-24, 140]], "#8a8a90", 5); break;
    case "lantern": q.poly([[-26, -40], [26, -40], [22, 40], [-22, 40]], "#ffd890", 6); q.poly([[-30, -52], [30, -52], [26, -40], [-26, -40]], "#2a2a2a", 4); q.stroke([[0, -52], [0, -90]], 5); break;
    case "bundle": q.ell(0, 0, 60, 46, "#a8906a", 6); q.stroke([[-50, -10], [50, 10]], 5, "#5a4020"); break;
    case "plunger": q.poly([[-50, 20], [50, 20], [50, 90], [-50, 90]], "#b8302a", 6); q.stroke([[0, 20], [0, -60]], 8, "#3a3a3a"); q.poly([[-40, -70], [40, -70], [40, -55], [-40, -55]], "#2a2a2a", 4); break;
    case "nose": q.ell(0, -10, 22, 16, "#f6d8c0", 4); break;
    case "ballot": q.poly([[-40, -50], [40, -50], [40, 50], [-40, 50]], "#f6f2ea", 5); q.stroke([[-20, 0], [-5, 18], [24, -20]], 7, "#2a6a2a"); break;
    case "colabottle": q.poly([[-16, -110], [16, -110], [18, -50], [30, -10], [30, 100], [-30, 100], [-30, -10], [-18, -50]], "#3a1a10", 5); q.poly([[-30, 10], [30, 10], [30, 50], [-30, 50]], "#c8141e", 0); q.poly([[-14, -120], [14, -120], [14, -108], [-14, -108]], "#c8c8cc", 3); break;
    case "cookiebox": q.poly([[-70, -50], [70, -50], [70, 60], [-70, 60]], "#3a8a3a", 6); q.poly([[-50, -30], [50, -30], [50, 10], [-50, 10]], "#f2ece0", 0); q.dot(0, -10, 10, "#c8902a"); break;
    case "envelope2": q.poly([[-70, -45], [70, -45], [70, 45], [-70, 45]], "#f2ece0", 5); q.stroke([[-70, -45], [0, 5], [70, -45]], 5); break;
    case "folder": q.poly([[-60, -70], [60, -70], [60, 70], [-60, 70]], "#c8a868", 5); q.poly([[-60, -70], [-10, -70], [0, -82], [-60, -82]], "#c8a868", 4); txt2(q, "SECRET", 0, 10); break;
    case "mailbag": q.ell(0, 10, 60, 80, "#a89a78", 6); q.stroke([[-30, -60], [30, -60]], 8, "#5a4a30"); break;
    case "cosh": q.poly([[-8, -110], [8, -110], [10, 60], [-10, 60]], "#3a2a1e", 5); break;
    case "dice": q.poly([[-26, -26], [26, -26], [26, 26], [-26, 26]], "#f6f2ea", 5); q.dot(-10, -10, 6); q.dot(10, 10, 6); break;
    case "notes": q.poly([[-60, -30], [60, -30], [60, 30], [-60, 30]], "#8aa070", 5); q.poly([[-50, -40], [70, -40], [70, 20], [-50, 20]], "#9ab080", 4); break;
    case "boot": q.poly([[-30, -60], [20, -60], [24, 40], [70, 50], [70, 80], [-30, 80]], "#3a2a1e", 6); q.poly([[-26, -50], [16, -50], [16, -30], [-26, -30]], "#c08a2a", 0); break;
    case "hatcup": q.ell(0, 0, 60, 26, "#2a2228", 6); q.ell(0, -8, 42, 16, "#c08a2a", 0); break;
    case "can": q.poly([[-40, -70], [40, -70], [40, 80], [-40, 80]], "#3a8a4a", 6); q.poly([[-40, -20], [40, -20], [40, 30], [-40, 30]], "#f2ece0", 3); q.dot(0, 5, 10, "#c0392f"); q.poly([[-10, -95], [10, -95], [10, -70], [-10, -70]], "#9a9aa4", 4); break;
    case "oyster": q.ell(0, 0, 70, 40, "#b8b4a8", 6); q.ell(0, -4, 46, 24, "#e8dcc8", 4); q.ell(0, -4, 22, 12, "#c8b49a", 3); break;
    case "sandwich": q.poly([[-80, -10], [80, -10], [70, 30], [-70, 30]], "#d8b070", 6); q.poly([[-76, -20], [76, -20], [80, -10], [-80, -10]], "#8a9a9a", 3); for (let k = 0; k < 4; k++) q.stroke([[-50 + k * 32, -26], [-46 + k * 32, -40]], 4, "#5a5a62"); q.poly([[-80, -46], [80, -46], [76, -24], [-76, -24]], "#e8c88a", 6); break;
    case "rifle": q.poly([[-6, -230], [6, -230], [6, 60], [-6, 60]], "#3a3a3e", 4); q.poly([[-14, 40], [14, 40], [22, 200], [-10, 200]], "#6a4a2a", 6); break;
    case "sword": q.poly([[-5, -300], [5, -300], [5, 60], [-5, 60]], "#d8dce4", 4); q.poly([[-30, 60], [30, 60], [30, 76], [-30, 76]], "#3a2a1a", 4); q.poly([[-8, 76], [8, 76], [8, 170], [-8, 170]], "#2a2230", 5); break;
    case "banana": q.poly([[-40, -20], [0, -70], [60, -50], [20, -10]], "#f2d45a", 6); break;
    case "megaphone": q.poly([[-10, -20], [70, -60], [70, 60], [-10, 20]], "#e8e8e0", 6); q.poly([[-30, -14], [-10, -14], [-10, 14], [-30, 14]], "#3a3a40", 4); break;
    case "leaflet": q.poly([[-50, -70], [50, -70], [50, 70], [-50, 70]], "#f6f0dc", 6); for (let k = 0; k < 5; k++) q.stroke([[-34, -40 + k * 20], [34, -40 + k * 20]], 4, "#8a8070"); break;
    case "axe": q.poly([[-7, -170], [7, -170], [7, 120], [-7, 120]], "#9a6a3a", 5); q.poly([[-8, -170], [70, -200], [86, -120], [-8, -110]], "#c8ccd4", 6); q.stroke([[70, -196], [84, -124]], 6, "#f6f8ff"); break;
    case "tp": q.ell(0, 0, 46, 54, "#ffffff", 6); q.ell(0, 0, 16, 18, "#c8b89a", 4); break;
    case "tpstack": for (let r = 0; r < 3; r++) for (let c = 0; c <= 2 - r; c++) { const x = (c - (2 - r) / 2) * 84, y = 60 - r * 80; q.poly([[x - 40, y - 40], [x + 40, y - 40], [x + 40, y + 40], [x - 40, y + 40]], "#ffffff", 6); q.ell(x, y - 40, 40, 12, "#f2f2f6", 4); q.ell(x, y - 40, 12, 5, "#c8b89a", 2); } break;
    case "mic": q.poly([[-6, 0], [6, 0], [6, 140], [-6, 140]], "#3a3a40", 4); q.ell(0, -10, 22, 30, "#5a5a62", 5); break;
    case "suitcase": q.poly([[-90, -10], [90, -10], [90, 110], [-90, 110]], "#7a4a2a", 7); q.poly([[-30, -40], [30, -40], [30, -10], [-30, -10]], null, 7); q.stroke([[-90, 50], [90, 50]], 4, "#5a3a20"); break;
    case "stamp": q.poly([[-10, -80], [10, -80], [10, 0], [-10, 0]], "#6a3a1a", 4); q.ell(0, -90, 26, 18, "#6a3a1a", 5); q.poly([[-45, 0], [45, 0], [45, 26], [-45, 26]], "#3a3a3a", 5); break;
    case "deed": q.poly([[-80, -110], [80, -110], [80, 100], [-80, 100]], "#f6efd8", 6); for (let k = 0; k < 6; k++) q.stroke([[-55, -75 + k * 26], [55, -77 + k * 26]], 4, "#9a8a6a"); q.ell(40, 70, 22, 22, "#c0392f", 4); break;
    case "boat": q.poly([[-90, 0], [90, 0], [60, 40], [-60, 40]], "#8a5a34", 6); q.poly([[-4, 0], [4, 0], [4, -150], [-4, -150]], "#5a3a24", 3); q.poly([[6, -140], [70, -90], [6, -40]], "#f3ede0", 4); break;
    case "drum": q.ell(0, 0, 90, 30, "#efe2c2", 6); q.poly([[-90, 0], [90, 0], [90, 110], [-90, 110]], "#b5523a", 7); q.ell(0, 110, 90, 30, "#8a3a2a", 6); for (let i = 0; i < 5; i++) q.stroke([[-90 + i * 45, 8], [-67 + i * 45, 102]], 4, "#efe2c2"); break;
    case "stick": q.stroke([[0, 0], [60, -90]], 9, "#7a4a2a"); q.dot(60, -90, 12, "#efe2c2"); break;
    case "pipe": q.poly([[-8, -10], [8, -10], [6, 190], [-6, 190]], "#c9a46a", 5); for (let i = 0; i < 4; i++) q.dot(0, 30 + i * 35, 5, "#3a2a1a"); break;
    case "hammer": q.poly([[-6, -10], [6, -10], [6, 150], [-6, 150]], "#8a5a34", 4); q.poly([[-40, -40], [40, -40], [40, -5], [-40, -5]], "#5a5a62", 6); break;
    case "flask": q.ell(0, 20, 50, 50, "rgba(220,240,250,0.85)", 6); q.ell(0, 30, 40, 30, "#c0392f", 0); q.poly([[-14, -60], [14, -60], [14, -25], [-14, -25]], "rgba(220,240,250,0.85)", 5); break;
    case "scroll": q.poly([[-90, -120], [90, -120], [90, 100], [-90, 100]], "#f1e4c4", 6); q.ell(0, -120, 95, 16, "#d9c79a", 5); q.ell(0, 100, 95, 16, "#d9c79a", 5); for (let i = 0; i < 6; i++) q.stroke([[-60, -80 + i * 28], [60, -82 + i * 28]], 4, "#8a7a5a"); break;
    case "basket": q.ell(0, 0, 110, 30, "#a07a4a", 6); q.poly([[-110, 0], [110, 0], [80, 90], [-80, 90]], "#b88a54", 7); for (let i = 0; i < 5; i++) q.stroke([[-100 + i * 50, 10], [-75 + i * 40, 85]], 4, "#7a5a34"); break;
    case "musket": q.poly([[-6, -330], [6, -330], [8, 140], [-8, 140]], "#3a3a42", 4); q.poly([[-14, 40], [14, 40], [22, 200], [-18, 200]], "#7a4a2a", 5); q.poly([[-3, -420], [3, -420], [5, -330], [-5, -330]], "#c8ccd0", 3); break;
    case "scope": q.poly([[-12, -10], [150, -26], [150, 6], [-12, 14]], "#c9a24a", 5); q.poly([[140, -32], [190, -36], [190, 14], [140, 10]], "#8a6a2a", 5); break;
    case "mug": q.poly([[-36, -60], [36, -60], [32, 40], [-32, 40]], "#9a7a4a", 6); q.arc(44, -10, 16, 24, -90, 90, 9, "#7a5a34"); q.ell(0, -62, 38, 12, "#f4ead2", 5); break;
    case "torch": q.poly([[-8, -60], [8, -60], [10, 160], [-10, 160]], "#6a4426", 5); q.ell(0, -90, 34, 50, "#f2a03a", 5); q.ell(0, -80, 18, 28, "#ffe08a", 0); break;
    case "shovel": q.poly([[-6, -200], [6, -200], [6, 120], [-6, 120]], "#8a5a34", 4); q.poly([[-40, 120], [40, 120], [30, 230], [-30, 230]], "#7a7e86", 6); break;
    case "crozier": q.poly([[-7, -260], [7, -260], [8, 200], [-8, 200]], "#e8c45a", 4); q.arc(30, -260, 34, 40, 180, 360, 12, "#e8c45a"); break;
    case "spear": q.poly([[-5, -320], [5, -320], [6, 160], [-6, 160]], "#7a5232", 4); q.poly([[-16, -320], [16, -320], [0, -400]], "#b8bcc4", 4); break;
    case "book": q.poly([[-70, -90], [70, -90], [70, 70], [-70, 70]], "#6a2a2a", 6); q.poly([[-60, -80], [60, -80], [60, 60], [-60, 60]], "#f3ead6", 0); break;
    case "ledger": q.poly([[-60, -80], [50, -90], [60, 40], [-50, 50]], "#6a2a2a", 6); q.poly([[-50, -70], [40, -78], [48, 30], [-42, 38]], "#f3ead6", 0); for (let i = 0; i < 5; i++) q.stroke([[-36, -55 + i * 18], [36, -62 + i * 18]], 3, "#9a9488"); break;
  }
  g.restore();
}

/** the full stickman. s: {view, expr, lid, look, step, run, lean, bob, armL, armR, chew, green, prop, propAng, turn, mouth} */
export function drawStick(p, o, s) {
  const g = p.g, side = s.view === "side";
  const seed = o.seed || 1;
  g.save();
  // lean pivots around the soles
  g.translate(300, 975); g.rotate(rad(s.lean || 0)); g.translate(-300, -975);
  const bob = (s.bob || 0) * 1000;
  // ---- legs ----
  const step = s.step || 0, run = s.run || 0;
  const hipY = 640;
  let legs;
  if (side) {
    const A = rad(26 + 16 * run), B = rad(40 + 40 * run);
    const one = (ph) => {
      const th = A * Math.sin(ph), kn = Math.max(0, Math.cos(ph)) * B;
      const kx = 300 + Math.sin(th) * 172, ky = hipY + Math.cos(th) * 172;
      const fx = kx + Math.sin(th - kn) * 165, fy = ky + Math.cos(th - kn) * 165;
      return [[300, hipY], [kx, ky], [fx, fy]];
    };
    legs = [one(step), one(step + Math.PI)];
    const low = Math.max(legs[0][2][1], legs[1][2][1]);
    const dy = 975 - low;                    // keep the lowest foot planted
    legs = legs.map((L) => L.map(([x, y]) => [x, y + dy]));
  } else {
    const sp = s.stance ?? 44;
    const lift = (ph) => (step ? Math.max(0, Math.sin(ph)) * 55 * (1 + run) : 0);
    legs = [-1, 1].map((sd, i) => {
      const l = lift(step + i * Math.PI);
      return [[300 + sd * 26, hipY], [300 + sd * (sp * 0.75), 810 - l * 0.6], [300 + sd * sp, 975 - l]];
    });
  }
  for (const [i, L] of legs.entries()) {
    penLine(p, quadPts(L[0], L[1], L[2], 8), LIMB + 0.5, INK, seed + 20 + i);
    p.dot(L[2][0], L[2][1], 7, INK);   // rounded stick end (no feet)
  }
  g.translate(0, -bob);
  // ---- head geometry ----
  const R = o.kid ? 128 : 118;
  const hx = 300 + (side ? 10 : 0), hy = o.kid ? 248 : 250;
  // ---- arms (behind-body arm first in side view) ----
  const shY = 405, shX = side ? 0 : 58;
  const aL = s.armL || { a: 20, b: 8 }, aR = s.armR || { a: 20, b: 8 };
  const sideSwing = side ? (s.armSwing ?? 1) : 0;
  const armA = (arm, sd) => (side ? arm.a + sideSwing * 26 * (1 + run) * Math.sin(step + (sd > 0 ? 0 : Math.PI)) * -1 : arm.a);
  const ptsL = armPts([300 - shX, shY], armA(aL, -1), aL.b, side ? 1 : -1);
  const ptsR = armPts([300 + shX, shY], armA(aR, 1), aR.b, 1);
  hatBack(p, o, hx, hy, R);
  if (side) drawArm(p, ptsL, seed + 40);
  // ---- body ----
  body(p, o, s, 300);
  if (o.apron && o.body !== "dress") { const k = side ? 0.74 : 1; blob(p, [[300 - 62 * k, 450], [300 + 62 * k, 450], [300 + 78 * k, 700], [300 - 78 * k, 700]], o.apron, 7, seed + 8); p.stroke([[300 - 60 * k, 452], [300 - 70 * k, 395]], 5, "#4a3020"); p.stroke([[300 + 60 * k, 452], [300 + 70 * k, 395]], 5, "#4a3020"); }
  // ---- head ----
  const head = wobble(hx, hy, R, R * 0.95, seed, 0.022);
  const headFill = o.skull ? "#efe8d8" : s.green ? mixc(WHITE, "#a9df7e", s.green) : WHITE;
  p.poly(head, headFill, 0);
  p.inkRing(head, 10.5, rad(65), 0.38, INK);
  if (o.hair && o.longHair) for (const sd of [-1, 1]) blob(p, [[hx + sd * R * 0.7, hy - R * 0.6], [hx + sd * R * 1.12, hy - R * 0.1], [hx + sd * R * 1.08, hy + R * 0.75], [hx + sd * R * 0.82, hy + R * 0.6]], o.hair, 6, seed + 11 + sd);
  if (o.hair && s.view !== "back") blob(p, [[hx - R * 1.0, hy - R * 0.2], [hx - R * 0.85, hy - R * 0.82], [hx, hy - R * 1.1], [hx + R * 0.85, hy - R * 0.82], [hx + R * 1.0, hy - R * 0.2], [hx + R * 0.72, hy - R * 0.58], [hx, hy - R * 0.66], [hx - R * 0.72, hy - R * 0.58]], o.hair, 6, seed + 13);
  if (o.hair && s.view === "back") p.poly(wobble(hx, hy - R * 0.1, R * 0.98, R * 0.85, seed, 0.02), o.hair, 6);
  if (o.stubble && s.view !== "back") for (let i = 0; i < 26; i++) { const a = Math.PI * (0.15 + 0.7 * (i / 25)); p.dot(hx + Math.cos(a) * R * 0.62 * (0.9 + (i % 3) * 0.05), hy + Math.sin(a) * R * 0.62, 3.2, "#5a4a50"); }
  if (o.skull && s.view !== "back") {
    const u = (2 * R) / 100, fx = hx + (side ? 14 * u : 0);
    for (const sd of [-1, 1]) { p.ell(fx + sd * 17 * u, hy - 4 * u, 12 * u, 13 * u, "#2a2026", 0); if (s.alarm) p.dot(fx + sd * 17 * u, hy - 4 * u, 3 * u, "#ffffff"); }
    p.poly([[fx - 4 * u, hy + 14 * u], [fx + 4 * u, hy + 14 * u], [fx, hy + 6 * u]], "#2a2026", 0);
    const jaw = (s.jaw || 0) * 8 * u;
    p.stroke([[fx - 18 * u, hy + 24 * u + jaw * 0.3], [fx + 18 * u, hy + 24 * u + jaw * 0.3]], 3, "#2a2026");
    for (let k = -3; k <= 3; k++) p.stroke([[fx + k * 5 * u, hy + 20 * u], [fx + k * 5 * u, hy + 28 * u + jaw]], 2.4, "#2a2026");
    p.stroke([[hx + 30 * u, hy - 30 * u], [hx + 38 * u, hy - 18 * u], [hx + 34 * u, hy - 10 * u]], 2.4, "#6a6058");
  } else if (s.view !== "back") drawFace(p, hx, hy, R, s);
  if (s.view !== "back") { const u = (2 * R) / 100, fx = hx + (side ? 16 * u : 0) + (s.turn || 0) * 8 * u, my = hy + 21 * u;
    if (o.mustache && !s.hanky) { const w = o.bigStache ? 34 : 20, k = side ? 0.7 : 1;
      for (const sd of [-1, 1]) blob(p, [[fx, my - 7 * u], [fx + sd * w * u * k, my - 9 * u], [fx + sd * (w + 8) * u * k, my - 2 * u - (o.bigStache ? 6 * u : 0)], [fx + sd * w * 0.6 * u * k, my - 1 * u]], o.mustache, 5, seed + sd); }
    if (o.beard) blob(p, [[fx - 34 * u, hy + 10 * u], [fx + 34 * u, hy + 10 * u], [fx + 20 * u, hy + 52 * u], [fx, hy + 60 * u], [fx - 20 * u, hy + 52 * u]], o.beard, 6, seed + 3);
    if (o.goatee) blob(p, [[fx - 8 * u, my + 9 * u], [fx + 8 * u, my + 9 * u], [fx + 2 * u, my + 30 * u], [fx - 3 * u, my + 30 * u]], o.goatee, 5, seed + 4);
  }
  hatFront(p, s.view === "back" ? { ...o, glasses: false } : o, hx, hy, R, side);
  // ---- front arms ----
  if (!side) drawArm(p, ptsL, seed + 40);
  drawArm(p, ptsR, seed + 50);
  if (s.prop) drawProp(p, s.prop, s.propHand === "L" ? ptsL[2] : ptsR[2], s.propAng || 0, s);
  if (s.hanky) { const u = (2 * R) / 100, fx = hx + (side ? 16 * u : 0), my = hy + 16 * u; blob(p, [[fx - 30 * u, my - 14 * u], [fx + 30 * u, my - 16 * u], [fx + 36 * u, my + 18 * u], [fx, my + 30 * u], [fx - 34 * u, my + 18 * u]], "#f6f3ea", 6, seed + 7); p.stroke([[fx - 18 * u, my + 4 * u], [fx + 18 * u, my + 2 * u]], 3, "#cfc6b4"); }
  if (s.facepalm) p.dot(hx + 10, hy - 10, 12.5, INK);
  if (s.shush) { p.stroke([[hx + 4, hy + 32], [hx + 4, hy + 62]], 9); p.dot(hx + 4, hy + 76, 15); }
  g.restore();
}

// ---------------- animals ----------------
export function drawVulture(p, s) {
  const g = p.g, fl = s.flap ?? 0; // flap -1..1
  g.save(); g.translate(320, 560); g.rotate(rad(s.tilt || 0)); g.scale(0.92, 0.92);
  const q = new Pen(g); q.ol = 7;
  const wing = (k, col) => {
    // wing-local frame: x along the wing (shoulder -> tip), y across (leading edge negative)
    const ang = rad(180 + 48 * fl * k + (k < 1 ? 8 : 0)), c = Math.cos(ang), sn = Math.sin(ang);
    const T = ([x, y]) => [20 + x * c - y * sn, -30 + x * sn + y * c];
    const loc = [[0, -22], [90, -30], [190, -26], [262, -14], [282, 4], [262, 12], [276, 26], [250, 30], [262, 44], [232, 46], [240, 60], [205, 58], [150, 62], [70, 52], [0, 34]];
    q.poly(loc.map(T), col, 7);
    for (let i = 0; i < 4; i++) q.stroke([T([150 + i * 22, 50 - i * 4]), T([200 + i * 18, 52 - i * 10])], 4, "#6b6470");
    q.stroke([T([30, 8]), T([170, 10])], 4, "#6b6470");
  };
  wing(0.8, "#2a2230");
  const bodyP = wobble(0, 0, 120, 70, 5, 0.03);
  q.poly([[-100, -10], [-200, 40], [-190, 70], [-90, 40]], "#241d2a", 7);    // tail
  q.poly(bodyP, "#2f2836", 0); q.inkRing(bodyP, 9, rad(70), 0.4, INK);
  wing(1, "#3a3242");
  // neck + bald red head
  q.poly([[80, -30], [120, -70], [140, -55], [110, -10]], "#cfc6c0", 6);
  const hx = 150 + (s.heave || 0) * 25, hy = -80 + (s.heave || 0) * 20;
  const hd = wobble(hx, hy, 46, 40, 9, 0.04);
  q.poly(hd, s.green ? mixc("#d2443c", "#7fbf4a", s.green) : "#d2443c", 0); q.inkRing(hd, 7, rad(60), 0.4, INK);
  // beak
  q.poly([[hx + 36, hy - 8], [hx + 82, hy + 2], [hx + 74, hy + 22], [hx + 38, hy + 14]], "#efe6d0", 5);
  const lid = s.lid || 0, ex = hx + 6, ey = hy - 12;
  if (lid > 0.85) q.arc(ex, ey + 2, 12, 6, 20, 160, 4.5);
  else { q.ell(ex, ey, 13 * (s.eyeK || 1), 14 * (s.eyeK || 1), WHITE, 4); q.dot(ex + 4, ey + 1, 5, INK);
    const lk = Math.max(lid, s.smug ? 0.45 : 0); if (lk > 0.05) { const yy = ey - 14 + 28 * lk; q.clip([[ex - 16, ey - 18], [ex + 16, ey - 18], [ex + 16, yy], [ex - 16, yy]], () => q.ell(ex, ey, 13, 14, "#d2443c", 0)); q.stroke([[ex - 14, yy], [ex + 14, yy]], 4); } }
  taper(q, [ex - 14, ey - 22 + (s.brow || 0)], [ex + 14, ey - 26 - (s.brow || 0)], 6, 3);
  if (s.heave > 0.5) q.ell(hx + 70, hy + 20, 14, 18, "#3a1420", 4);
  // feet tucked
  q.stroke([[10, 60], [0, 95]], 7); q.stroke([[40, 60], [36, 95]], 7);
  g.restore();
}
export function drawChicken(p, s) {
  const g = p.g; g.save(); g.translate(300, 820); g.rotate(rad(s.peck || 0) * 0.5);
  const q = new Pen(g); q.ol = 7;
  q.stroke([[-20, 60], [-26, 150]], 9); q.stroke([[20, 60], [26, 150]], 9);
  const b = wobble(0, 0, 110, 85, 4, 0.03); q.poly(b, "#fbfaf4", 0); q.inkRing(b, 8, rad(70), 0.4, INK);
  q.poly([[-90, -20], [-150, -80], [-120, 10]], "#f2efe4", 7);
  const pk = rad(s.peck || 0), hx = 80 + Math.sin(pk) * 30, hy = -70 + Math.sin(pk) * 70;
  q.ell(hx, hy, 50, 46, "#fbfaf4", 7);
  q.poly([[hx - 20, hy - 40], [hx - 8, hy - 70], [hx + 6, hy - 48], [hx + 18, hy - 72], [hx + 26, hy - 40]], "#d93a30", 5);
  q.poly([[hx + 44, hy - 6], [hx + 74, hy + 4], [hx + 44, hy + 14]], "#f2b636", 5);
  q.ell(hx + 40, hy + 26, 9, 14, "#d93a30", 4);
  q.ell(hx + 14, hy - 8, 10, 11, WHITE, 4); q.dot(hx + 17, hy - 7, 4.5, INK);
  g.restore();
}
export function drawFrog(p, s) {
  const g = p.g; g.save(); g.translate(300, 880);
  const q = new Pen(g); q.ol = 7;
  const b = wobble(0, 0, 120, 70, 6, 0.04); q.poly(b, "#5fb04a", 0); q.inkRing(b, 8, rad(70), 0.4, INK);
  for (const sd of [-1, 1]) { q.ell(sd * 50, -70, 34, 34, "#5fb04a", 7); q.ell(sd * 50, -72, 20, 21, WHITE, 5); q.dot(sd * 50 + (s.look || 0) * 6, -70, 8, INK); }
  q.arc(0, -10, 40, 14, 20, 160, 6);
  if (s.q) { g.font = "bold 90px Georgia"; g.fillStyle = INK; g.fillText("?", 110, -110); }
  g.restore();
}

/** the emu (aspect-1 card, design x -200..800, faces +x). s: {ph, run, peck, expr, look, sit, hat, cap, lid, tilt, bob, alarm, seed} */
export function drawEmu(p, s) {
  const g = p.g, seed = s.seed || 7, run = s.run || 0, ph = s.ph || 0, pk = s.peck || 0;
  g.save();
  g.translate(300, 975); g.rotate(rad(s.tilt || 0)); g.translate(-300, -975);
  const bob = s.sit ? 0 : (run ? Math.abs(Math.sin(ph)) * 26 * run : (s.bob || 0) * 1000);
  const cx = 250, cy = (s.sit ? 820 : 540) - bob;
  const BODY = "#6e5846", DARKB = "#4c3c30", LEG = "#6a6470", NECK = "#8ea6bc", HEAD = "#3c3238";
  // ---- legs ----
  if (!s.sit) for (const i of [1, 0]) {
    const q = ph + i * Math.PI, sw = Math.sin(q) * 120 * run, lift = run ? Math.max(0, Math.cos(q)) * 90 * run : 0;
    const hip = [cx + 30, cy + 70], foot = [cx + 50 + sw, 975 - lift];
    const ank = [(hip[0] + foot[0]) / 2 - 50 - lift * 0.4, (hip[1] + foot[1]) / 2 + 20 - lift * 0.2];
    const col = i ? dark(LEG, 0.8) : LEG;
    p.stroke([hip, ank], 40, INK); p.stroke([ank, foot], 26, INK);
    p.stroke([hip, ank], 28, col); p.stroke([ank, foot], 15, col);
    p.dot(ank[0], ank[1], 16, col);
    for (const [dx, dy] of [[62, 4], [48, -12], [-26, 2]]) p.stroke([foot, [foot[0] + dx, foot[1] + dy]], 9, INK);
  }
  // ---- body: shaggy, rump low at the back ----
  const bp = wobble(cx, cy, 205, 128, seed, 0.07, 48);
  const rump = wobble(cx - 140, cy + 36, 96, 92, seed + 3, 0.08, 32);
  p.poly(rump, DARKB, 0); p.inkRing(rump, 9, rad(70), 0.4, INK);
  p.poly(bp, BODY, 0);
  p.clip(bp, () => { for (let i = 0; i < 22; i++) { const x = cx - 190 + rnd(seed, i) * 380, y = cy - 100 + rnd(seed, i + 40) * 190; p.stroke([[x, y], [x - 26, y + 34]], 6, i % 2 ? DARKB : "#8a725c"); } });
  p.inkRing(bp, 10, rad(70), 0.4, INK);
  for (let i = 0; i < 15; i++) { const x = cx - 185 + i * 26; p.stroke([[x, cy + 96 - Math.abs(i - 7) * 4], [x - 8 + rnd(seed, i + 90) * 10, cy + 150 + rnd(seed, i + 70) * 34 - Math.abs(i - 7) * 4]], 12, i % 2 ? DARKB : BODY); }
  // ---- neck + head ----
  const base = [cx + 160, cy - 60];
  const up = [cx + 250 + (s.look || 0) * 30, (s.sit ? 560 : 170) - bob * 0.5], down = [cx + 360, 905];
  const hd = [up[0] + (down[0] - up[0]) * pk, up[1] + (down[1] - up[1]) * pk];
  const ctl = [base[0] + 110 - 60 * pk, (base[1] + hd[1]) / 2 + 30 * (1 - pk)];
  const npts = quadPts(base, ctl, hd, 12);
  p.stroke(npts, 66, INK); p.stroke(npts, 50, NECK);
  for (let i = 2; i < 11; i += 2) { const [x, y] = npts[i]; p.stroke([[x - 12, y], [x - 26, y + 14]], 6, "#5a5260"); }
  const ang = Math.atan2(down[1] - up[1], down[0] - up[0]) * pk * 0.6;
  g.save(); g.translate(hd[0], hd[1]); g.rotate(ang);
  const head = wobble(0, 0, 50, 42, seed + 9, 0.05);
  p.poly(head, HEAD, 0); p.inkRing(head, 8, rad(60), 0.4, INK);
  for (let k = 0; k < 4; k++) p.stroke([[-30 + k * 14, -34], [-40 + k * 14, -60 - (k % 2) * 10]], 7, HEAD);
  p.ell(12, 4, 26, 20, "#7f9fc4", 0);
  p.poly([[40, -6], [96, 6], [92, 18], [40, 18]], "#3a3436", 5);
  // eye
  const ex = 14, ey = -6, es = s.alarm ? 1.35 : 1, lid = Math.max(s.lid || 0, s.expr === "smug" ? 0.45 : 0);
  if (lid > 0.85) p.arc(ex, ey + 2, 14, 7, 20, 160, 5);
  else {
    p.ell(ex, ey, 15 * es, 16 * es, WHITE, 4.5); p.dot(ex + 5 + (s.look || 0) * 4, ey + 1, 6.5 * (s.alarm ? 0.8 : 1), INK);
    if (lid > 0.05) { const yy = ey - 16 * es + 32 * es * lid; p.clip([[ex - 18, ey - 20], [ex + 18, ey - 20], [ex + 18, yy], [ex - 18, yy]], () => p.ell(ex, ey, 15 * es, 16 * es, HEAD, 0)); p.stroke([[ex - 15, yy], [ex + 15, yy]], 4.5); }
  }
  if (s.expr === "angry" || s.expr === "smug") taper(p, [ex - 18, ey - 28], [ex + 18, ey - 20 + (s.expr === "smug" ? -8 : 0)], 7, 4);
  if (s.alarm) taper(p, [ex - 16, ey - 34], [ex + 16, ey - 38], 6, 3);
  if (s.hat === "slouch") {
    const c = "#8a7048";
    p.poly(wobble(0, -42, 72, 12, 3, 0.02), c, 6);
    p.poly([[-38, -44], [-32, -82], [0, -76], [32, -84], [38, -44]], c, 6);
    p.poly([[-70, -44], [-62, -88], [-36, -62], [-36, -46]], dark(c, 0.9), 5); p.dot(-52, -64, 6, "#d9b45a");
  }
  if (s.cap) {
    p.poly([[-46, -36], [-44, -78], [44, -82], [48, -36]], "#6a5a32", 6);
    p.poly([[20, -40], [86, -36], [80, -24], [20, -28]], "#2a2228", 5);
    p.stroke([[-46, -44], [48, -44]], 6, "#8a2a2a"); p.dot(0, -60, 7, "#d9b45a");
  }
  g.restore();
  g.restore();
}
export function drawCasing(p, s) { p.g.save(); p.g.translate(300, 500); p.g.rotate(rad(s.r || 0)); p.poly([[-40, -110], [40, -110], [40, 110], [-40, 110]], "#d9a94a", 7); p.poly([[-40, -110], [40, -110], [26, -170], [-26, -170]], "#c98a3a", 6); p.g.restore(); }

/** a horse (aspect-1 card, design x -200..800, feet at 975, faces +x). s: {ph, run, seed, col, rear} */
export function drawHorse(p, s) {
  const g = p.g, run = s.run || 0, ph = s.ph || 0, col = s.col || "#8a5a34", dk = dark(col, 0.75), seed = s.seed || 3;
  g.save();
  g.translate(300, 975); g.rotate(rad(s.tilt || 0)); g.translate(-300, -975);
  const bob = run ? Math.abs(Math.sin(ph)) * 22 * run : 0, cy = 560 - bob;
  const leg = (hx, phase, far) => {
    const sw = Math.sin(phase) * 70 * run, lift = run ? Math.max(0, Math.cos(phase)) * 70 * run : 0;
    const hip = [hx, cy + 60], knee = [hx + sw * 0.6, cy + 220 - lift * 0.5], hoof = [hx + sw, 975 - lift];
    const c = far ? dk : col;
    p.stroke([hip, knee, hoof], 46, INK); p.stroke([hip, knee, hoof], 32, c); p.ell(hoof[0] + 6, hoof[1] - 6, 22, 12, "#2a2228", 4);
  };
  leg(150, ph + 0.4, true); leg(450, ph + Math.PI + 0.4, true);
  // tail
  for (let i = 0; i < 5; i++) p.stroke(quadPts([90, cy - 30], [20 - run * 40, cy + 30 + i * 10], [40 - run * 90, cy + 180 + i * 14], 8), 12, dark(col, 0.45));
  const body = wobble(300, cy, 230, 105, seed, 0.02, 48);
  p.poly(body, col, 0); p.inkRing(body, 10, rad(70), 0.4, INK);
  // saddle blanket
  p.poly([[230, cy - 100], [380, cy - 100], [390, cy + 10], [220, cy + 10]], s.blanket || "#c0392f", 6);
  p.stroke([[226, cy + 2], [386, cy + 2]], 6, "#e8c45a");
  leg(190, ph, false); leg(490, ph + Math.PI, false);
  // neck + head
  const nk = [[440, cy - 60], [520, cy - 40], [600, cy - 210], [540, cy - 250]];
  p.poly(nk, col, 8);
  for (let i = 0; i < 6; i++) p.stroke([[470 + i * 14, cy - 70 - i * 32], [450 + i * 14, cy - 50 - i * 32]], 10, dark(col, 0.45));
  const hd = wobble(640, cy - 240, 95, 46, seed + 5, 0.03); g.save(); g.translate(640, cy - 240); g.rotate(0.35); g.translate(-640, -(cy - 240));
  p.poly(hd, col, 0); p.inkRing(hd, 8, rad(60), 0.4, INK);
  p.poly([[590, cy - 300], [606, cy - 350], [622, cy - 296]], col, 5);
  p.ell(610, cy - 254, 12, 13, WHITE, 4); p.dot(614, cy - 253, 5.5, INK);
  p.dot(712, cy - 228, 7, dark(col, 0.4));
  g.restore();
  g.restore();
}

// ---------------- fx ----------------
export function drawMeat(p, seed, cx = 300, cy = 500, r = 230, squash = 0) {
  const g = p.g;
  const pts = wobble(cx, cy, r, r * (0.7 - squash * 0.25), seed, 0.14, 40);
  p.poly(pts, "#c8434a", 0);
  p.clip(pts, () => {
    p.poly(wobble(cx + r * 0.1, cy + r * 0.12, r * 0.75, r * 0.45, seed + 1, 0.12, 30), "#a8303c", 0);
    const fat = quadPts([cx - r * 0.8, cy - r * 0.2], [cx - r * 0.1, cy - r * 0.55 + rnd(seed, 4) * r * 0.3], [cx + r * 0.8, cy - r * 0.05], 12);
    p.stroke(fat, r * 0.16, "#f5dccf");
    p.stroke(quadPts([cx - r * 0.5, cy + r * 0.3], [cx, cy + r * 0.15], [cx + r * 0.6, cy + r * 0.38], 8), r * 0.07, "#e9a7a2");
    p.ell(cx - r * 0.35, cy - r * 0.32, r * 0.18, r * 0.08, "#ef7c7c", 0);
  });
  p.inkRing(pts, Math.max(5, r * 0.06), rad(70), 0.45, INK);
  g.lineWidth = 1;
}
export function drawSplat(p, seed) {
  const pts = [];
  for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2, rr = 180 * (0.6 + 0.5 * rnd(seed, i) * (i % 2 ? 1 : 0.4)); pts.push([300 + Math.cos(t) * rr, 500 + Math.sin(t) * rr * 0.9]); }
  p.poly(pts, "#8e2a32", 0);
  for (let i = 0; i < 6; i++) { const t = rnd(seed, i + 50) * 6.28; p.dot(300 + Math.cos(t) * 230, 500 + Math.sin(t) * 210, 14 + rnd(seed, i) * 14, "#8e2a32"); }
}
export function drawPuff(p, t, col = "#e7dcc4") {
  for (let i = 0; i < 7; i++) {
    const a = rad(i * 51 + 10), d = 60 + 190 * t, r = (70 - 30 * t) * (1 - t * 0.6);
    if (r <= 2) continue;
    p.ell(300 + Math.cos(a) * d, 760 - Math.abs(Math.sin(a)) * d * 0.6, r, r * 0.85, mixc(col, "#ffffff", t * 0.4), 6 * (1 - t));
  }
}
export function drawBubble(p, kind, t = 1) {
  const g = p.g; g.save(); g.globalAlpha = 1;
  const k = Math.min(1, t);
  p.ell(170, 880, 26 * k, 22 * k, WHITE, 6); p.ell(220, 800, 40 * k, 34 * k, WHITE, 7);
  const pts = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; for (let j = 0; j <= 6; j++) { const b = a + (j / 6) * (Math.PI * 2 / 12); const rr = 200 + 30 * Math.sin((j / 6) * Math.PI); pts.push([300 + Math.cos(b) * rr * 1.25 * k, 430 + Math.sin(b) * rr * k]); } }
  p.poly(pts, WHITE, 0); p.inkRing(pts, 9, rad(70), 0.3, INK);
  if (k > 0.6) {
    const q = new Pen(g); q.ol = 7;
    g.translate(300, 440); g.scale(k, k);
    if (kind === "sheep") {
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; q.ell(Math.cos(a) * 95, Math.sin(a) * 55, 48, 44, WHITE, 6); }
      q.ell(0, 0, 100, 60, WHITE, 0);
      q.ell(125, -30, 42, 34, "#3a3040", 6); q.dot(135, -38, 7, WHITE);
      for (const x of [-50, -15, 30, 60]) q.stroke([[x, 50], [x, 120]], 12);
    } else {
      q.poly(wobble(0, 0, 120, 60, 3, 0.03), "#b5784a", 7);
      q.ell(130, -60, 40, 34, "#b5784a", 6); q.dot(140, -66, 7, INK);
      q.stroke([[120, -92], [100, -170], [70, -200]], 8); q.stroke([[105, -150], [140, -185]], 8);
      q.stroke([[145, -92], [170, -160], [200, -185]], 8); q.stroke([[165, -140], [195, -150]], 8);
      for (const x of [-70, -35, 40, 75]) q.stroke([[x, 50], [x, 140]], 12);
      q.ell(-115, -20, 18, 22, WHITE, 5);
    }
  }
  g.restore();
}
export function drawNewspaper(p) {
  const g = p.g;
  p.poly([[60, 120], [540, 100], [550, 900], [50, 920]], "#f3eddc", 10);
  g.save(); g.fillStyle = "#231a28"; g.textAlign = "center";
  g.font = "bold 40px Georgia, serif"; g.fillText("BATH COUNTY NEWS", 300, 190);
  p.stroke([[90, 215], [510, 205]], 5); p.stroke([[90, 230], [510, 220]], 2.5);
  g.font = "bold 84px Georgia, serif"; g.fillText("MEAT", 300, 330); g.fillText("SHOWER!", 300, 425);
  g.restore();
  p.poly([[100, 470], [500, 462], [505, 700], [104, 708]], "#dfe8f2", 6);
  for (let i = 0; i < 7; i++) drawMeat(p, 70 + i, 150 + i * 55, 520 + (i % 3) * 50, 22, 0);
  p.poly([[230, 600], [370, 600], [400, 690], [200, 690]], "#e9e4d4", 5);
  for (let c = 0; c < 2; c++) for (let i = 0; i < 9; i++) p.stroke([[100 + c * 210, 740 + i * 18], [290 + c * 210, 738 + i * 18]], 5, "#a39c8e");
}
export function drawMeteor(p, t) {
  const g = p.g;
  for (let i = 0; i < 9; i++) {
    const x = 300 - 60 - i * 26, y = 500 + i * 30, r = 120 - i * 10;
    p.ell(x, y, r, r * 0.8, i % 2 ? "#ffb33b" : "#ff6a2a", 0);
  }
  p.ell(300, 470, 100, 80, "#ffe27a", 0);
  drawMeat(p, 3 + Math.floor(t * 3) % 2, 330, 440, 120, 0);
  g.lineWidth = 1;
}
export function drawTornado(p, t) {
  const g = p.g;
  const pts = [];
  for (let i = 0; i <= 20; i++) { const y = 80 + i * 44, w = 260 - i * 11 + 20 * Math.sin(i * 0.9 + t * 8); pts.push([300 + w + 30 * Math.sin(i * 0.5 + t * 4), y]); }
  for (let i = 20; i >= 0; i--) { const y = 80 + i * 44, w = 260 - i * 11 + 20 * Math.sin(i * 0.9 + t * 8 + 1); pts.push([300 - w + 30 * Math.sin(i * 0.5 + t * 4), y]); }
  p.poly(pts, "#8d8a99", 0); p.inkRing(pts, 9, rad(70), 0.3, INK);
  for (let i = 0; i < 14; i++) {
    const y = 120 + i * 60, w = 250 - i * 14, ph = t * 9 + i;
    p.arc(300 + 30 * Math.sin(i * 0.5 + t * 4), y, w * 0.9, 18, 10 + (ph * 40) % 60, 150 + (ph * 40) % 60, 6, "#5c596a");
  }
}
export function drawRays(p) {
  const g = p.g; g.save();
  for (let i = 0; i < 9; i++) {
    const a = rad(-60 + i * 15), x0 = 300 + Math.sin(a) * 40;
    const gr = g.createLinearGradient(300, 0, 300, 1000);
    gr.addColorStop(0, "rgba(255,240,190,0.55)"); gr.addColorStop(1, "rgba(255,240,190,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - 8, 0); g.lineTo(x0 + 8, 0); g.lineTo(300 + Math.sin(a) * 600 + 40, 1000); g.lineTo(300 + Math.sin(a) * 600 - 40, 1000); g.fill();
  }
  g.restore();
}
export function drawWing(p, flap) {
  const g = p.g; g.save(); g.translate(80, 700); g.rotate(rad(-25 - flap * 35));
  const q = new Pen(g); q.ol = 7;
  for (let i = 4; i >= 0; i--) q.poly(wobble(170 + i * 60, -20 - i * 40, 150 - i * 12, 46, 20 + i, 0.03), i % 2 ? "#f4f2ec" : "#ffffff", 7);
  g.restore();
}
export function drawFeather(p, seed) {
  p.poly(quadPts([300, 200], [380, 500], [300, 800], 12).concat(quadPts([300, 800], [230, 500], [300, 200], 12)), seed % 2 ? "#2f2836" : "#4a4250", 6);
  p.stroke([[300, 220], [302, 900]], 5, "#cfc6c0");
}
export function drawHail(p) { p.ell(300, 500, 170, 165, "#e8f3ff", 10); p.ell(250, 440, 50, 34, "#ffffff", 0); }
export function drawCross(p) { p.stroke([[120, 320], [480, 680]], 40, "#d9342b"); p.stroke([[480, 320], [120, 680]], 40, "#d9342b"); }
export function drawSpeed(p, seed) { for (let i = 0; i < 7; i++) { const y = 150 + i * 110 + rnd(seed, i) * 40; p.stroke([[60 + rnd(seed, i + 9) * 120, y], [540, y]], 10, "rgba(255,255,255,0.85)"); } }
export function drawStink(p, t, col = "#8fbf4a") { for (let i = 0; i < 3; i++) { const pts = []; const x0 = 180 + i * 120, ph = t * 6 + i * 2; for (let k = 0; k <= 16; k++) { const y = 900 - k * 50; pts.push([x0 + Math.sin(ph + k * 0.6) * 38, y]); } const a = Math.min(1, Math.sin(Math.PI * ((t * 0.7 + i * 0.33) % 1)) * 1.6); p.g.globalAlpha = Math.max(0, a); p.stroke(pts, 22, col); p.g.globalAlpha = 1; } }
export function drawFlies(p, t) { for (let i = 0; i < 5; i++) { const a = t * (3 + i) + i * 2; p.dot(300 + Math.cos(a) * (120 + i * 25), 400 + Math.sin(a * 1.3) * 90, 9, INK); p.ell(300 + Math.cos(a) * (120 + i * 25) - 6, 390 + Math.sin(a * 1.3) * 90, 7, 4, "rgba(255,255,255,0.8)", 2); } }
export function drawCloudCard(p, seed, lit = "#fbf8f1", shade = "#d6dcf0") {
  const pts = [];
  const n = 7;
  for (let i = 0; i < n; i++) p.ell(110 + i * 64 + rnd(seed, i) * 20, 560 - Math.sin((i / (n - 1)) * Math.PI) * 140 - rnd(seed, i + 7) * 40, 80 + rnd(seed, i + 3) * 40, 70 + rnd(seed, i + 5) * 30, lit, 0);
  p.poly([[60, 600], [540, 600], [520, 660], [80, 660]], shade, 0);
  p.ell(300, 620, 240, 50, shade, 0);
}

// ---------------- cards ----------------
const RES = [0.35, 0.6, 1.0, 1.6, 2.2];
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
/** Wojtek the bear (aspect-1 card, design x -200..800, faces +x, ground y=975).
 * s: {pose: "stand"|"sit"|"walk", ph, cub, expr: happy|neutral|shock|sleepy|angry|proud|roar, mouth, lid, look,
 *     prop: bottle|beer|cig|crate|shell|choc, propK (0..1 raise to mouth), lift, cap, stripes, bronze, wet, sleep, tilt, wave, salute, up} */
const lerpN = (a, b, t) => a + (b - a) * t;
export function drawBear(p, s) {
  const g = p.g, ph = s.ph || 0, cub = !!s.cub, pose = s.pose || "stand";
  const FUR = s.bronze ? "#8a6a3a" : "#7a5030", DK = s.bronze ? "#5a4224" : "#553620", MZ = s.bronze ? "#b08a50" : "#c9a074", BL = s.bronze ? "#9a7844" : "#8f6240";
  g.save(); g.translate(300, 975); g.rotate(rad(s.tilt || 0)); g.translate(-300, -975);
  const hs = cub ? 1.35 : 1;
  let head, body, legs = [], shoulder;
  const bob = pose === "walk" ? Math.abs(Math.sin(ph)) * 14 : 0;
  if (pose === "walk") {
    body = { x: 250, y: 700 - bob, rx: 270, ry: 150 };
    head = { x: 560, y: 610 - bob };
    for (const [hx, o] of [[90, 0], [410, Math.PI], [140, Math.PI], [380, 0]]) { const sw = Math.sin(ph + o) * 50, lift = Math.max(0, Math.cos(ph + o)) * 40; legs.push([[hx, 760 - bob], [hx + sw, 975 - lift]]); }
  } else if (pose === "sit") {
    body = { x: 280, y: 760, rx: 205, ry: 190 };
    head = { x: 330, y: 480 };
    legs.push([[200, 880], [130, 950]], [[350, 880], [470, 950]]);
    shoulder = [[210, 640], [390, 640]];
  } else {
    body = { x: 290, y: 640, rx: 175, ry: 245 };
    head = { x: 320, y: 300 };
    const st = s.step ? Math.sin(ph) * 40 : 0;
    legs.push([[220, 830], [210 - st, 970 - Math.max(0, Math.sin(ph)) * (s.step ? 20 : 0)]], [[360, 830], [370 + st, 970 - Math.max(0, -Math.sin(ph)) * (s.step ? 20 : 0)]]);
    shoulder = [[190, 520], [400, 520]];
  }
  const fill = (pts, c, w = 9) => { p.poly(pts, c, 0); p.inkRing(pts, w, rad(70), 0.4, INK); };
  const leg = (a, b, w) => { p.stroke([a, b], w + 16, INK); p.stroke([a, b], w, FUR); p.ell(b[0] + 12, b[1] - 10, w * 0.62, w * 0.42, DK, 7); };
  if (pose === "walk") { leg(...legs[2], 74); leg(...legs[3], 74); }
  const bp = wobble(body.x, body.y, body.rx, body.ry, 21, 0.035, 56);
  fill(bp, FUR, 10);
  p.clip(bp, () => { if (pose !== "walk") p.ell(body.x + 30, body.y + 40, body.rx * 0.6, body.ry * 0.62, BL, 0); for (let i = 0; i < 26; i++) { const x = body.x - body.rx + rnd(5, i) * body.rx * 2, y = body.y - body.ry + rnd(9, i) * body.ry * 2; p.stroke([[x, y], [x - 10, y + 22]], 5, i % 2 ? DK : "#8e6440"); } });
  if (pose === "walk") { leg(...legs[0], 80); leg(...legs[1], 80); }
  else for (const [a, b] of legs) leg(a, b, 86);
  const prop = s.prop, k = s.propK || 0;
  const paw = (x, y) => p.ell(x, y, 38, 34, DK, 7);
  const arm = (a, b, w = 70) => { p.stroke([a, b], w + 16, INK); p.stroke([a, b], w, FUR); };
  const mouth = [head.x + 92 * hs, head.y + 70 * hs];
  const drawP = (kind, x, y, ang = 0) => {
    g.save(); g.translate(x, y); g.rotate(rad(ang)); const q = p;
    if (kind === "bottle" || kind === "beer") { const glass = kind === "beer" ? "#6a4a1a" : "#cfe4ea", liq = kind === "beer" ? "#c08a2a" : "#f6f2e4"; q.poly([[-30, -60], [30, -60], [30, 110], [-30, 110]], glass, 6); q.poly([[-26, 0], [26, 0], [26, 106], [-26, 106]], liq, 0); q.poly([[-12, -120], [12, -120], [14, -60], [-14, -60]], glass, 5); if (kind === "beer") q.poly([[-30, 10], [30, 10], [30, 60], [-30, 60]], "#efe6c8", 3); }
    else if (kind === "cig") { q.poly([[-9, -60], [9, -60], [9, 60], [-9, 60]], "#f6f2ea", 4); q.poly([[-9, 36], [9, 36], [9, 60], [-9, 60]], "#d88a3a", 0); q.dot(0, -64, 11, "#ff7a2a"); }
    else if (kind === "choc") { q.poly([[-60, -34], [60, -34], [60, 34], [-60, 34]], "#5a3020", 5); q.poly([[-60, -34], [10, -34], [10, 34], [-60, 34]], "#c0392f", 4); }
    else if (kind === "crate") { q.poly([[-150, -110], [150, -110], [150, 110], [-150, 110]], "#8a6a3a", 9); for (const yy of [-55, 0, 55]) q.stroke([[-150, yy], [150, yy]], 5, "#5a4024"); g.save(); g.fillStyle = "#1e1a14"; g.font = "bold 64px Impact, sans-serif"; g.textAlign = "center"; g.fillText("AMMO", 0, 24); g.restore(); }
    else if (kind === "shell") { q.poly([[-40, -70], [40, -70], [40, 130], [-40, 130]], "#c8a040", 6); q.poly([[-40, -70], [40, -70], [0, -170]], "#8a8a8e", 6); q.stroke([[-40, 100], [40, 100]], 6, "#8a6a20"); }
    g.restore();
  };
  if (pose !== "walk") {
    const [sl, sr] = shoulder;
    if (prop === "crate" || prop === "shell") {
      const up = s.lift ?? 1, cy = lerpN(body.y + 40, head.y + 230, up);
      arm(sl, [body.x - 70, cy + 40]); arm(sr, [body.x + 170, cy + 40]);
      drawP(prop, body.x + 50, cy, prop === "shell" ? -10 : 0);
      paw(body.x - 70, cy + 40); paw(body.x + 170, cy + 40);
    } else {
      const la = s.wave ? [sl[0] - 80, sl[1] - 220 + Math.sin(ph * 1.5) * 30] : s.up ? [sl[0] - 60, sl[1] - 260] : [sl[0] - 20, sl[1] + 200];
      arm(sl, la); paw(...la);
      let ra;
      if (s.salute) ra = [head.x + 30 * hs, head.y - 60 * hs];
      else if (s.up) ra = [sr[0] + 80, sr[1] - 260];
      else if (prop) ra = [lerpN(sr[0] + 110, mouth[0] - 10, k), lerpN(sr[1] + 120, mouth[1] + 60, k)];
      else ra = [sr[0] + 40, sr[1] + 200];
      arm(sr, ra);
      if (prop && !s.salute) drawP(prop, ra[0] + 10, ra[1] - 40, prop === "cig" ? 70 : lerpN(0, -120, k));
      paw(...ra);
    }
  }
  if (s.stripes) for (let kk = 0; kk < 2; kk++) { const yy = body.y - 60 + kk * 48; p.stroke([[body.x - 20, yy], [body.x + 40, yy + 40], [body.x + 100, yy]], 30, INK); p.stroke([[body.x - 20, yy], [body.x + 40, yy + 40], [body.x + 100, yy]], 18, "#e8c84a"); }
  g.save(); g.translate(head.x, head.y); g.scale(hs, hs); g.rotate(rad(s.headTilt || 0));
  for (const ex of [-80, 70]) { p.ell(ex, -110, 46, 44, FUR, 9); p.ell(ex, -106, 24, 22, DK, 0); }
  const hp = wobble(0, 0, 135, 125, 33, 0.03, 48); fill(hp, FUR, 10);
  const mz = wobble(78, 45, 82, 60, 41, 0.03, 32); p.poly(mz, MZ, 0); p.inkRing(mz, 7, rad(70), 0.4, INK);
  p.ell(128, 22, 30, 22, INK, 0); p.ell(120, 15, 8, 5, "#5a4a5a", 0);
  const ex = s.expr || "neutral", mo = s.mouth ?? (ex === "shock" || ex === "roar" ? 1 : 0);
  if (mo > 0.1) { p.ell(92, 78, 30, 14 + 24 * mo, "#5a1a20", 6); p.ell(92, 88 + 10 * mo, 16, 8 * mo, "#e86a7a", 0); if (ex === "roar") for (const tx of [72, 112]) p.poly([[tx - 6, 62], [tx + 6, 62], [tx, 80]], WHITE, 3); }
  else if (ex === "happy" || ex === "proud") p.arc(92, 64, 36, 26, 20, 160, 7);
  else if (ex === "angry") p.arc(92, 96, 30, 18, 200, 340, 7);
  else p.stroke([[72, 80], [112, 78]], 7);
  const lid = Math.max(s.lid || 0, ex === "sleepy" || s.sleep ? 1 : 0, ex === "proud" ? 0.4 : 0), es = ex === "shock" ? 1.25 : 1;
  for (const [x, sz] of [[0, 1], [60, 0.9]]) {
    if (lid > 0.85) { p.arc(x, -18, 20 * sz, 10, 20, 160, 6); continue; }
    p.ell(x, -20, 22 * sz * es, 24 * sz * es, WHITE, 5); p.dot(x + 6 + (s.look || 0) * 6, -16, 10 * sz, INK);
    if (lid > 0.05) { const yy = -44 * es + 48 * es * lid; p.clip([[x - 26, -50], [x + 26, -50], [x + 26, yy], [x - 26, yy]], () => p.ell(x, -20, 22 * sz * es, 24 * sz * es, FUR, 0)); p.stroke([[x - 22, yy], [x + 22, yy]], 5); }
  }
  if (ex === "angry") { taper(p, [-24, -56], [22, -44], 8, 5); taper(p, [40, -44], [84, -54], 5, 8); }
  if (ex === "worried" || ex === "shock") { taper(p, [-24, -54], [22, -60], 6, 4); taper(p, [40, -60], [84, -54], 4, 6); }
  if (s.cap) { p.poly([[-90, -98], [-80, -150], [70, -158], [96, -104]], "#6a6a3a", 7); p.poly([[60, -104], [150, -96], [140, -82], [56, -88]], "#3a3a22", 6); p.dot(0, -128, 10, "#d9b45a"); }
  g.restore();
  if (s.sleep) { g.save(); g.fillStyle = "#f2ecdc"; g.strokeStyle = INK; g.lineWidth = 8; g.font = "bold 80px Impact"; const t = (ph * 0.3) % 1; g.globalAlpha = 1 - t; for (const [ch, x, y] of [["z", 130, 160], ["Z", 190, 240]]) { g.strokeText(ch, head.x + x, head.y - y - t * 80); g.fillText(ch, head.x + x, head.y - y - t * 80); } g.restore(); }
  if (s.wet) for (let i = 0; i < 30; i++) { const x = 40 + rnd(3, i) * 520, y = ((rnd(7, i) * 900 + ph * 160) % 900) + 20; p.stroke([[x, y], [x - 4, y + 40]], 8, "rgba(200,230,255,0.95)"); }
  g.restore();
}

export class Card {
  /** draw(p, state) paints in 600x1000 design units. h = world height of the 1000-unit card. */
  constructor(draw, { h = 1.8, aspect = 0.6, sole = 0.975, upright = false, name = "" } = {}) {
    this.draw = draw; this.h = h; this.aspect = aspect; this.upright = upright; this.name = name; this.sole = sole;
    this.cv = document.createElement("canvas");
    this.res = 0; this.key = "";
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, alphaToCoverage: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    const geo = new THREE.PlaneGeometry(h * aspect, h);
    geo.translate(0, h * (sole - 0.5), 0);
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.layers.set(LAYER_CARD);
    this.mesh.userData.maskMat = maskMaterialFor(this.tex);
    this.mesh.userData.card = this;
    this.mesh.castShadow = false;
    this.mesh.frustumCulled = false;
    this.state = {}; this.facing = 1; this.tint = [1, 1, 1];
    this.root = new THREE.Group(); this.root.add(this.mesh);
  }
  set(pos, state = {}, facing = 1, scale = 1) {
    this.root.visible = true;
    this.root.position.set(pos[0], pos[1], pos[2]);
    this.state = state; this.facing = facing; this.root.scale.setScalar(scale);
    return this;
  }
  hide() { this.root.visible = false; }
  /** called each frame after posing: billboard + texture res + redraw if needed */
  sync(tint) {
    if (!this.root.visible) return;
    const m = this.mesh;
    this.root.getWorldPosition(_v);
    // face the camera; pivot at the soles
    if (this.upright) { _v2.set(camera.position.x, _v.y, camera.position.z); m.lookAt(_v2); }
    else {
      // stay upright for normal angles (so heads don't lean away from the lens); tilt toward the camera only for
      // steep top-down views, otherwise the cards would be seen edge-on
      const dx = camera.position.x - _v.x, dz = camera.position.z - _v.z, dy = camera.position.y - _v.y;
      const pitch = Math.atan2(Math.abs(dy), Math.hypot(dx, dz));
      const t = Math.min(1, Math.max(0, (pitch - 0.75) / 0.55));
      _v2.set(camera.position.x, _v.y + dy * t * t * (3 - 2 * t), camera.position.z);
      m.lookAt(_v2);
    }
    // undo the parent's rotation influence (root has none) and mirror for facing
    m.scale.x = this.facing < 0 ? -1 : 1;
    // projected height -> texture resolution tier
    const dist = Math.max(0.3, _v.distanceTo(camera.position));
    const hpx = (this.h * this.root.scale.x / (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))) * H;
    let res = RES[RES.length - 1];
    for (const r of RES) if (r * 1000 >= hpx * 1.15) { res = r; break; }
    const key = res + "|" + JSON.stringify(this.state, (k, v) => (typeof v === "number" ? Math.round(v * 200) / 200 : v));
    if (key !== this.key) {
      this.key = key;
      if (res !== this.res) {
        this.res = res;
        this.cv.width = Math.round(1000 * this.aspect * res); this.cv.height = Math.round(1000 * res);
        this.tex.dispose();
      }
      const g = this.cv.getContext("2d");
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, this.cv.width, this.cv.height);
      g.setTransform(res, 0, 0, res, (this.cv.width - 600 * res) / 2, 0);
      const p = new Pen(g); p.ol = 8;
      this.draw(p, this.state);
      this.tex.needsUpdate = true;
    }
    if (tint) { const k = this.glow || 1; this.mat.color.setRGB(tint[0] * k, tint[1] * k, tint[2] * k); }
  }
}

/** stickman card */
export const stickCard = (outfitName, opts = {}) => {
  const o = OUTFITS[outfitName];
  return new Card((p, s) => drawStick(p, o, s), { h: o.kid ? 1.35 : 1.85, ...opts, name: outfitName });
};
