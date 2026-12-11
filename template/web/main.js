// Frame-by-frame renderer: three.js scene -> MSAA HDR target, aux pass (world normals + depth, character mask)
// -> composite (ink outlines, lens blur, Neutral tone map, grade, vignette) -> canvas. window.renderFrame(f) is
// called by render.mjs through Playwright; every frame is a pure function of f.
import * as THREE from "three";
import { TONE, untone } from "./shade.js";

const Q = new URLSearchParams(location.search);
const SCALE = parseFloat(Q.get("scale") || "1");
export const W = Math.round(1080 * SCALE), H = Math.round(1920 * SCALE);
export const PX = H / 1920;                       // pixel parameters scale with output height

const canvas = document.getElementById("c");
canvas.width = W; canvas.height = H;
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 2000);
export const LAYER_CARD = 2;                       // character / fx cards: no world ink, masked in aux pass
camera.layers.enable(LAYER_CARD);

// ---------------- render targets ----------------
const rtMain = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const auxDepth = new THREE.DepthTexture(W, H); auxDepth.type = THREE.UnsignedIntType;
const rtAux = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthTexture: auxDepth,
  minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });

const normalMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `varying vec3 vN; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*0.5+0.5, 1.0); }`,
  side: THREE.DoubleSide,
});

// ---------------- composite ----------------
const post = new THREE.ShaderMaterial({
  uniforms: {
    tCol: { value: rtMain.texture }, tAux: { value: rtAux.texture }, tDepth: { value: auxDepth },
    uRes: { value: new THREE.Vector2(W, H) }, uNear: { value: 0.1 }, uFar: { value: 2000 },
    uInk: { value: new THREE.Vector3(0.012, 0.012, 0.016) }, uInkW: { value: 4.6 * PX }, uInkFar: { value: 3.0 * PX },
    uFocus: { value: 6 }, uCoC: { value: 0 }, uPx: { value: PX },
    uSat: { value: 1.06 }, uContrast: { value: 1.04 }, uLift: { value: new THREE.Vector3(0, 0, 0) },
    uGain: { value: new THREE.Vector3(1, 1, 1) }, uVig: { value: 0.22 }, uFlash: { value: 0 }, uExposure: { value: 1 },
    uFogCol: { value: new THREE.Vector3(0.7, 0.8, 0.9) },
    // light fx: bloom, god rays from a screen-space light point, lens flare + streak, warm light leak, sparkle sheen
    uBloom: { value: 0.35 }, uRays: { value: 0 }, uFlare: { value: 0 }, uLeak: { value: 0 }, uSunUV: { value: new THREE.Vector2(0.5, 0.8) },
    uSunCol: { value: new THREE.Vector3(1.0, 0.85, 0.6) }, uTime: { value: 0 },
    // realism: screen-space ambient occlusion, film grain, split-tone grade, ink weight scale
    uAO: { value: 0.55 }, uGrain: { value: 0.022 }, uSplit: { value: 0.5 }, uInkK: { value: 0.6 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: /* glsl */ `
    precision highp float;
    uniform sampler2D tCol, tAux, tDepth; uniform vec2 uRes; uniform float uNear, uFar;
    uniform vec3 uInk; uniform float uInkW, uInkFar, uFocus, uCoC, uPx, uSat, uContrast, uVig, uFlash, uExposure;
    uniform vec3 uLift, uGain, uFogCol;
    uniform float uBloom, uRays, uFlare, uLeak, uTime; uniform vec2 uSunUV; uniform vec3 uSunCol;
    uniform float uAO, uGrain, uSplit, uInkK;
    float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    varying vec2 vUv;
    vec3 bright(vec2 uv, float thr){ vec3 c = texture2D(tCol, uv).rgb; float l = max(c.r, max(c.g, c.b)); return c * max(l - thr, 0.0) / max(l, 1e-3); }
    float skyAt(vec2 uv){ return texture2D(tDepth, uv).r >= 1.0 ? 1.0 : 0.0; }
    float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear)); }
    float D(vec2 uv){ return texture2D(tDepth, uv).r; }
    vec4 A(vec2 uv){ return texture2D(tAux, uv); }
    // ink: 1 where a world silhouette / depth jump / crease is
    float inkAt(vec2 uv){
      vec4 a0 = A(uv); float d0 = D(uv);
      bool card0 = a0.a < 0.5 && d0 < 1.0;
      if (card0) return 0.0;
      float z0 = d0 < 1.0 ? lin(d0) : 1e5;
      vec3 n0 = a0.rgb * 2.0 - 1.0;
      float w = mix(uInkW, uInkFar, clamp((z0 - 6.0) / 84.0, 0.0, 1.0)) * uInkK;
      float e = 0.0;
      for (int i = 0; i < 8; i++){
        float ang = float(i) * 0.785398;
        vec2 o = vec2(cos(ang), sin(ang)) * (w * 0.5) / uRes;
        vec2 uv1 = uv + o; vec4 a1 = A(uv1); float d1 = D(uv1);
        bool card1 = a1.a < 0.5 && d1 < 1.0;
        float z1 = d1 < 1.0 ? lin(d1) : 1e5;
        if (card1) continue;                                   // characters carry their own ink
        bool sky0 = d0 >= 1.0, sky1 = d1 >= 1.0;
        if (sky0 && sky1) continue;
        if (sky0 != sky1) { e = 1.0; break; }                  // silhouette against sky
        float zm = min(z0, z1);
        if (abs(z0 - z1) / zm > 0.035 + 0.002 * zm) { e = 1.0; break; }  // depth jump
        vec3 n1 = a1.rgb * 2.0 - 1.0;
        if (dot(n0, n1) < 0.8) e = max(e, 0.45);               // crease (lighter = more natural)
      }
      float fogK = clamp((z0 - 60.0) / 240.0, 0.0, 0.6);       // far lines fade into haze
      return e * (1.0 - fogK);
    }
    vec3 neutralTM(vec3 c){
      const float startC = 0.8 - 0.04; const float desat = 0.15;
      float x = min(c.r, min(c.g, c.b));
      float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
      c -= off;
      float peak = max(c.r, max(c.g, c.b));
      if (peak < startC) return c;
      float d = 1.0 - startC; float newPeak = 1.0 - d * d / (peak + d - startC);
      c *= newPeak / peak;
      float g = 1.0 - 1.0 / (desat * (peak - newPeak) + 1.0);
      return mix(c, vec3(newPeak), g);
    }
    vec3 toSRGB(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
    float cocAt(vec2 uv){ float d = D(uv); float z = d < 1.0 ? lin(d) : 1e4; return uCoC * uPx * abs(1.0 - uFocus / z); }
    void main(){
      vec2 px = 1.0 / uRes;
      vec3 col = texture2D(tCol, vUv).rgb;
      // ink is applied before the blur so outlines blur with what they outline
      float ink = inkAt(vUv);
      col = mix(col, uInk, ink);
      float c0 = min(cocAt(vUv), 18.0 * uPx);
      if (uCoC > 0.0 && c0 > 0.6) {
        vec3 acc = col; float wsum = 1.0;
        for (int i = 0; i < 24; i++){
          float fi = float(i);
          float r = sqrt((fi + 0.5) / 24.0) * c0;
          float ang = fi * 2.39996;
          vec2 uv1 = vUv + vec2(cos(ang), sin(ang)) * r * px;
          float c1 = min(cocAt(uv1), 18.0 * uPx);
          float wgt = clamp(c1 / max(r, 0.001), 0.0, 1.0);       // nearer sharp samples don't bleed
          vec3 s = texture2D(tCol, uv1).rgb; s = mix(s, uInk, inkAt(uv1));
          acc += s * wgt; wsum += wgt;
        }
        col = acc / wsum;
      }
      // ---- ambient occlusion: darken creases/contacts where nearby depth is closer than this pixel ----
      if (uAO > 0.0) {
        float d0 = D(vUv); vec4 a0 = A(vUv);
        if (d0 < 1.0 && a0.a > 0.5) {
          float z0 = lin(d0), occ = 0.0, rad = 26.0 * uPx / max(1.0, z0 * 0.35);
          float rot = hash12(gl_FragCoord.xy) * 6.2831;
          for (int i = 0; i < 12; i++) {
            float fi = float(i); float a = rot + fi * 2.39996; float r = rad * sqrt((fi + 0.5) / 12.0) * 2.2;
            vec2 uv1 = vUv + vec2(cos(a), sin(a)) * r * px; float d1 = D(uv1);
            if (d1 >= 1.0) continue; float z1 = lin(d1); float dz = z0 - z1;
            occ += clamp(dz / (0.25 + 0.04 * z0), 0.0, 1.0) * (1.0 - clamp((dz - 1.2) / 1.5, 0.0, 1.0));
          }
          col *= 1.0 - uAO * clamp(occ / 12.0 * 1.6, 0.0, 0.7);
        }
      }
      // ---- light fx (HDR, before tone mapping) ----
      vec2 asp = vec2(uRes.x / uRes.y, 1.0);
      if (uBloom > 0.0) {
        vec3 b = vec3(0.0);
        for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; vec2 d = vec2(cos(a), sin(a));
          b += bright(vUv + d * 9.0 * uPx * px, 1.15) * 0.6 + bright(vUv + d * 24.0 * uPx * px, 1.15) * 0.4 + bright(vUv + d * 52.0 * uPx * px, 1.15) * 0.25; }
        col += b / 12.0 * uBloom;
      }
      if (uRays > 0.0) {   // volumetric light shafts: march toward the light point, gather bright pixels + sky
        vec2 dlt = (uSunUV - vUv) / 40.0 * 0.92; vec2 uv1 = vUv; float dec = 1.0; vec3 acc = vec3(0.0);
        for (int i = 0; i < 40; i++) { uv1 += dlt; vec3 s = bright(uv1, 1.15) + skyAt(uv1) * 0.22 * uSunCol; acc += s * dec; dec *= 0.955; }
        col += acc / 40.0 * uRays * uSunCol * 1.3;
      }
      if (uFlare > 0.0) {
        vec2 dv = (vUv - uSunUV) * asp; float r = length(dv);
        col += uSunCol * (exp(-r * 12.0) * 1.0 + exp(-r * 3.5) * 0.18) * uFlare;                   // glow
        col += uSunCol * exp(-abs(dv.y) * 300.0) * exp(-abs(dv.x) * 2.6) * 0.6 * uFlare;         // anamorphic streak
        for (int k = 0; k < 4; k++) {                                                             // ghosts along the axis
          float fk = float(k); float t = -0.35 + fk * 0.55; vec2 gp = uSunUV + (vec2(0.5) - uSunUV) * (1.0 + t);
          float gr = length((vUv - gp) * asp); float rad = 0.03 + 0.03 * fk;
          vec3 tint = fk == 0.0 ? vec3(0.4, 0.7, 1.0) : fk == 1.0 ? vec3(1.0, 0.6, 0.3) : fk == 2.0 ? vec3(0.5, 1.0, 0.6) : vec3(0.9, 0.5, 1.0);
          col += tint * (smoothstep(rad, rad * 0.6, gr) * 0.10 + smoothstep(rad * 1.04, rad, gr) * smoothstep(rad * 0.9, rad, gr) * 0.12) * uFlare;
        }
      }
      if (uLeak > 0.0) {   // warm film light leak drifting across the top corner
        vec2 lp = vec2(-0.1 + 0.15 * sin(uTime * 0.7), 1.05);
        float lr = length((vUv - lp) * asp);
        col += vec3(1.0, 0.55, 0.25) * exp(-lr * 2.4) * uLeak;
      }
      col *= uExposure;
      col = neutralTM(col);
      col = toSRGB(col);
      // grade
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, uSat);
      col = (col - 0.5) * uContrast + 0.5;
      col = col * uGain + uLift * (1.0 - col);
      // filmic split-tone: cool shadows, warm highlights
      float lm = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col += uSplit * (mix(vec3(-0.012, 0.004, 0.022), vec3(0.018, 0.006, -0.016), smoothstep(0.2, 0.8, lm)));
      // fine film grain (luma-weighted)
      col += uGrain * (hash12(gl_FragCoord.xy + fract(uTime * 7.13) * 371.0) - 0.5) * (0.6 + 0.4 * (1.0 - lm));
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
      col *= 1.0 - uVig * smoothstep(0.25, 0.85, length(q) * 1.25);
      col = mix(col, vec3(1.0), uFlash);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`,
  depthTest: false, depthWrite: false,
});
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
quad.frustumCulled = false;
const postScene = new THREE.Scene(); postScene.add(quad);
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ---------------- aux pass material swap ----------------
const _swap = [];
function auxSwap(on) {
  if (on) {
    scene.traverseVisible((o) => {
      if (!o.isMesh && !o.isInstancedMesh) return;
      if (o.userData.noAux) { _swap.push([o, o.material, o.visible]); o.visible = false; return; }
      _swap.push([o, o.material, o.visible]);
      o.material = o.userData.maskMat || normalMat;
    });
  } else {
    for (const [o, m, v] of _swap) { o.material = m; o.visible = v; }
    _swap.length = 0;
  }
}

/** card mask material: writes alpha 0 (= "character, no world ink") but keeps depth with the card's alpha test */
export function maskMaterialFor(map) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.5,0.5,1.0,0.0); }`,
    side: THREE.DoubleSide,
  });
}

export const view = { ao: 0.55, grain: 0.022, split: 0.5, inkK: 0.6, bloom: 0.35, rays: 0, flare: 0, leak: 0, sun: [0.5, 0.8], sunCol: [1.0, 0.85, 0.6], time: 0, focus: 6, coc: 0, flash: 0, exposure: 1, sat: 1.06, contrast: 1.04, lift: [0, 0, 0], gain: [1, 1, 1], vig: 0.22 };

export function renderNow() {
  renderer.setRenderTarget(rtMain);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.render(scene, camera);

  const bg = scene.background, fog = scene.fog, sm = renderer.shadowMap.autoUpdate;
  scene.background = null; scene.fog = null; renderer.shadowMap.autoUpdate = false;
  auxSwap(true);
  renderer.setRenderTarget(rtAux);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, camera);
  auxSwap(false);
  scene.background = bg; scene.fog = fog; renderer.shadowMap.autoUpdate = sm;

  const u = post.uniforms;
  u.uNear.value = camera.near; u.uFar.value = camera.far;
  u.uFocus.value = view.focus; u.uCoC.value = view.coc; u.uFlash.value = view.flash; u.uExposure.value = view.exposure;
  u.uSat.value = view.sat; u.uContrast.value = view.contrast; u.uVig.value = view.vig;
  u.uLift.value.set(...view.lift); u.uGain.value.set(...view.gain);
  u.uBloom.value = view.bloom; u.uRays.value = view.rays; u.uFlare.value = view.flare; u.uLeak.value = view.leak; u.uTime.value = view.time;
  u.uSunUV.value.set(...view.sun); u.uSunCol.value.set(...view.sunCol);
  u.uAO.value = view.ao; u.uGrain.value = view.grain; u.uSplit.value = view.split; u.uInkK.value = view.inkK;
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
}

export { THREE, TONE, untone };
