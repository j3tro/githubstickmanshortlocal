// Overflow QA: node overflow.mjs [step=6] [from-to]
// Samples frames (every `step`, plus the middle of every shot) and lists cards cut off by the frame edge, hidden or clipped
// by scenery, or labels covering heads. Exit code 1 if any LABEL problem or any hidden character is found.
import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const step = parseInt(process.argv[2] || "6");
const range = (process.argv[3] || "").match(/^(\d+)-(\d+)$/);
const root = path.resolve(".");
const types = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": types[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(res);
}).listen(0);
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined), headless: true, args: [...(process.platform === "win32" ? ["--use-angle=d3d11", "--enable-gpu"] : ["--use-angle=swiftshader", "--use-gl=angle"]), "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 270, height: 480 } });
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
await page.goto(`http://localhost:${server.address().port}/web/index.html?scale=0.25`);
await page.waitForFunction(() => window.READY === true, null, { timeout: 300000 });
const total = await page.evaluate(() => window.TOTAL);
const shots = await page.evaluate(() => window.SHOTLIST ? window.SHOTLIST() : []);
const a = range ? +range[1] : 0, b = range ? +range[2] : total - 1;
const frames = new Set(); for (let f = a; f <= b; f += step) frames.add(f); for (const s of shots) { const m = Math.round((s.a + s.b) / 2); if (m >= a && m <= b) frames.add(m); }
const probs = [];
for (const f of [...frames].sort((x, y) => x - y)) probs.push(...await page.evaluate((f) => window.overflow(f), f));
await browser.close(); server.close();
// group by shot + card + kind
const shotOf = (f) => shots.find((s) => f >= s.a && f <= s.b) || { a: "?", b: "?" };
const groups = new Map();
for (const p of probs) { const s = shotOf(p.f), k = `${s.a}-${s.b} | ${p.card} | ${p.kind}${p.side ? ":" + p.side : ""}${p.over ? " over " + p.over : ""}`; const g = groups.get(k) || { n: 0, f: [], max: 0, label: p.label, kind: p.kind }; g.n++; g.f.push(p.f); g.max = Math.max(g.max, p.amount || p.blocked || 0); groups.set(k, g); }
let bad = 0;
for (const [k, g] of groups) { const sev = g.label || g.kind === "hidden" ? "FIX " : "warn"; if (sev === "FIX ") bad++; console.log(`${sev} ${k}  x${g.n}  max ${g.max}  frames ${g.f.slice(0, 6).join(",")}${g.f.length > 6 ? "…" : ""}`); }
console.log(groups.size ? `${bad} to fix, ${groups.size - bad} warnings (${frames.size} frames sampled)` : `clean (${frames.size} frames sampled)`);
process.exit(bad ? 1 : 0);
