// Boot: build the story world, expose renderFrame(f) for render.mjs.
import { renderNow, renderer } from "./main.js";
const Q = new URLSearchParams(location.search);
const mod = await import(Q.get("story") || "./story.js");
await mod.build();
window.TOTAL = mod.TOTAL;
window.renderFrame = (f) => { mod.update(f); renderNow(); return true; };
const acc = document.createElement("canvas"); const actx = acc.getContext("2d");
window.grab = (f, q = 0.94) => {
  if (!(mod.blurAt && mod.blurAt(f))) { window.renderFrame(f); return renderer.domElement.toDataURL("image/jpeg", q); }
  const src = renderer.domElement, N = 7; acc.width = src.width; acc.height = src.height;
  for (let i = 0; i < N; i++) { window.renderFrame(f + (i / (N - 1) - 0.5) * 0.9); actx.globalAlpha = 1 / (i + 1); actx.drawImage(src, 0, 0); }
  return acc.toDataURL("image/jpeg", q);
};
window.overflow = (f) => { mod.update(f); return mod.overflowReport ? mod.overflowReport(f) : []; };
window.READY = true;
if (!navigator.webdriver) {           // interactive preview: ?f=123 or scrub with arrow keys
  let f = parseInt(Q.get("f") || "0");
  const go = () => { window.renderFrame(f); document.title = "f " + f; };
  addEventListener("keydown", (e) => { if (e.key === "ArrowRight") f += e.shiftKey ? 10 : 1; if (e.key === "ArrowLeft") f -= e.shiftKey ? 10 : 1; f = Math.max(0, f); go(); });
  go();
}
