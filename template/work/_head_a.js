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

