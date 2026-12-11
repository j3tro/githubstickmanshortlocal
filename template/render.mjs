// usage:
//   node render.mjs frames "0-2581"          -> work/frames/f_00000.jpg ... (full 1080x1920)
//   node render.mjs stills/check "5,40,90"   -> stills/check/f_0005.jpg ... (SCALE default 0.5)
// env: SCALE (1 for frames, .5 for stills), RESUME=1 (skip existing), WORKERS (pages in parallel), STORY (module path)
import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const [mode = "stills/check", spec = "0"] = process.argv.slice(2);
const isFrames = mode === "frames";
const outDir = isFrames ? "work/frames" : mode;
const scale = parseFloat(process.env.SCALE || (isFrames ? "1" : "0.5"));
const workers = parseInt(process.env.WORKERS || (isFrames ? "2" : "1"));
const resume = process.env.RESUME === "1";
fs.mkdirSync(outDir, { recursive: true });

const frames = [];
for (const part of spec.split(",")) {
  const m = part.trim().match(/^(\d+)(?:-(\d+))?$/);
  if (!m) continue;
  const a = +m[1], b = m[2] ? +m[2] : a;
  for (let f = a; f <= b; f++) frames.push(f);
}
const name = (f) => path.join(outDir, isFrames ? `f_${String(f).padStart(5, "0")}.jpg` : `f_${String(f).padStart(4, "0")}.jpg`);
const todo = frames.filter((f) => !(resume && fs.existsSync(name(f)) && fs.statSync(name(f)).size > 1000));

const root = path.resolve(".");
const types = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg" };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": types[path.extname(p)] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined),
  headless: true,
  args: [...(process.platform === "win32" ? ["--use-angle=d3d11", "--enable-gpu"] : ["--use-angle=swiftshader", "--use-gl=angle"]), "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader", "--disable-gpu-sandbox"],
});
const story = process.env.STORY ? `&story=${encodeURIComponent(process.env.STORY)}` : "";
const t0 = Date.now();
let done = 0;
async function worker(list) {
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("[page]", m.text()); });
  page.on("pageerror", (e) => console.log("[pageerror]", e.message));
  await page.goto(`http://localhost:${port}/web/index.html?scale=${scale}${story}${process.env.QS || ""}`);
  await page.waitForFunction(() => window.READY === true, null, { timeout: 300000 });
  for (const f of list) {
    const url = await page.evaluate((f) => window.grab(f), f);
    fs.writeFileSync(name(f), Buffer.from(url.split(",")[1], "base64"));
    done++;
    if (done % 25 === 0 || done === todo.length) {
      const el = (Date.now() - t0) / 1000;
      console.log(`${done}/${todo.length}  ${(el / done).toFixed(2)} s/frame  eta ${((todo.length - done) * el / done / 60).toFixed(1)} min`);
    }
  }
  await page.close();
}
if (todo.length) {
  const n = Math.min(workers, todo.length), chunks = Array.from({ length: n }, () => []);
  todo.forEach((f, i) => chunks[i % n].push(f));
  await Promise.all(chunks.map(worker));
}
console.log(`rendered ${todo.length} frames to ${outDir} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
await browser.close();
server.close();
