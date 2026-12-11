// Deterministic motion helpers. Everything is a pure function of the frame number f (30 fps).
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const easeOut = (t) => 1 - (1 - clamp(t)) ** 3;
export const easeIn = (t) => clamp(t) ** 3;
/** overshoot then settle (back-out) */
export const backOut = (t, s = 1.70158) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
/** damped spring 0 -> 1 */
export const spring = (t, k = 7, d = 4.5) => (t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(k * t));
/** wind-up: dips negative first (anticipation), then goes to 1 with overshoot */
export const anticip = (t, dip = 0.18) => {
  t = clamp(t);
  if (t < 0.3) return -dip * Math.sin((t / 0.3) * Math.PI * 0.5);
  return lerp(-dip, 1, backOut((t - 0.3) / 0.7, 2.2));
};
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const noise1 = (x, seed = 0) => {
  const i = Math.floor(x), fr = x - i, u = fr * fr * (3 - 2 * fr);
  return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1;
};

/** walk from frame f0: returns distance travelled (m), leg phase (radians, feeds the character's `step`) and bob 0..1 */
export function walk(f, f0, speed = 1.3, stride = 0.8) {
  const t = Math.max(0, f - f0) / 30;
  const dist = t * speed;
  const phase = (dist / stride) * Math.PI;           // one stride = half a leg cycle
  return { dist, phase, bob: Math.abs(Math.sin(phase)) };
}
/** idle life: breathing bob + tiny sway (seeded so characters never sync) */
export function idle(f, seed = 0) {
  const t = f / 30;
  return {
    bob: 0.012 * Math.sin(t * 2.4 + seed * 1.7) + 0.004 * Math.sin(t * 5.1 + seed),
    sway: 0.025 * Math.sin(t * 1.3 + seed * 2.3) + 0.012 * noise1(t * 0.9, seed),
    look: 0.35 * noise1(t * 0.35, seed + 9),
  };
}
/** blink: returns lid 0 (open) .. 1 (closed). Blinks every 0.6-2.3 s, 4 frames long. */
export function blinkAt(f, seed = 0) {
  let t = 0, k = 0;
  while (t < f + 8 && k < 400) {
    const gap = 18 + Math.floor(hash(seed * 31 + k) * 52);
    t += gap; k++;
    const d = f - t;
    if (d >= 0 && d < 4) return [0.6, 1, 1, 0.5][d];
  }
  return 0;
}
/** talking / chewing mouth open amount 0..1 */
export const chew = (f, seed = 0, rate = 5) => Math.max(0, Math.sin((f / 30) * rate * Math.PI * 2 + seed)) * 0.9;

/** impact shake: sign flips every frame, decays over n frames. returns screen-space offset scale */
export function shake(f, f0, amp = 1, n = 7) {
  const d = f - f0;
  if (d < 0 || d >= n) return 0;
  return amp * (d % 2 ? -1 : 1) * (1 - d / n);
}
/** sum of several shake events */
export const shakes = (f, list, amp = 1) => list.reduce((s, f0) => s + shake(f, f0, amp), 0);

/** fall with gravity from y0 starting at frame f0, landing on surface y1. returns {y, landed, squash, tLand} */
export function fall(f, f0, y0, y1, g = 9.8) {
  const t = (f - f0) / 30;
  if (t < 0) return { y: y0, landed: false, before: true, squash: 0, since: -1 };
  const tl = Math.sqrt((2 * (y0 - y1)) / g);
  if (t < tl) return { y: y0 - 0.5 * g * t * t, landed: false, before: false, squash: 0, since: -1 };
  const since = (t - tl) * 30;          // frames since landing
  const squash = since < 6 ? [1, 0.8, 0.45, 0.2, 0.08, 0.02][Math.floor(since)] : 0;
  return { y: y1, landed: true, before: false, squash, since };
}

/** Camera from keys. keys: [{f, pos, look, fov?, roll?, dur?, cut?}] sorted by f.
 *  Between keys the camera glides with smootherstep over `dur` frames (default: full gap) ending at the key.
 *  cut:true = hard cut at f. Returns {pos, look, fov, roll}. */
export function camFromKeys(keys, f) {
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].f <= f) i++;
  const k0 = keys[i];
  const st = (k) => ({ pos: k.pos, look: k.look, fov: k.fov ?? 40, roll: k.roll ?? 0 });
  if (i + 1 >= keys.length || f < k0.f) return st(k0);
  const k1 = keys[i + 1];
  if (k1.cut) return st(k0);
  const dur = k1.dur ?? (k1.f - k0.f), s = k1.f - dur;
  const t = smoother((f - s) / dur);
  const a = st(k0), b = st(k1);
  return { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll, b.roll, t) };
}
/** simple 2-key glide over a shot with smootherstep: from A to B between frames a..b */
export function glide(f, a, b, A, B, ease = smoother) {
  const t = ease(inv(a, b, f));
  return {
    pos: lerp3(A.pos, B.pos, t), look: lerp3(A.look, B.look, t),
    fov: lerp(A.fov ?? 40, B.fov ?? 40, t), roll: lerp(A.roll ?? 0, B.roll ?? 0, t),
  };
}
/** orbit helper: camera on a circle around target */
export const orbit = (target, r, azDeg, elDeg) => {
  const az = (azDeg * Math.PI) / 180, el = (elDeg * Math.PI) / 180;
  return [target[0] + r * Math.cos(el) * Math.sin(az), target[1] + r * Math.sin(el), target[2] + r * Math.cos(el) * Math.cos(az)];
};
