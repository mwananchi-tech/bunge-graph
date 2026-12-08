// Pack every member photo into one sprite (site/faces.jpg, 21 x 21 cells of
// 96px) and write build/faces_map.json (member id -> cell). Deceased members
// are drawn in greyscale, as Bunge Hub does. Uses headless Chromium's canvas.
import fs from "node:fs";
import { chromium } from "playwright";

const index = JSON.parse(fs.readFileSync("site/data/index.json", "utf8"));
const ids = index.map((m) => m.id);
const dead = index.filter((m) => m.end === "deceased").map((m) => m.id);
const imgs = {};
for (const id of ids) {
  const p = `build/photos/${id}.img`;
  if (!fs.existsSync(p)) continue;
  const b = fs.readFileSync(p);
  const type = b[0] === 0xff ? "jpeg" : b[0] === 0x89 ? "png" : null; // skip SVG and anything else
  if (type) imgs[id] = `data:image/${type};base64,${b.toString("base64")}`;
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage();
const out = await page.evaluate(
  async ({ ids, imgs, dead }) => {
    const C = 96, cols = 21, cv = document.createElement("canvas");
    cv.width = cv.height = C * cols;
    const x = cv.getContext("2d", { willReadFrequently: true }); // CPU canvas: a GPU one can be reset mid-draw
    x.fillStyle = "#888";
    x.fillRect(0, 0, cv.width, cv.height);
    const map = {};
    let i = 0;
    for (const id of ids) {
      if (!imgs[id]) continue;
      const im = new Image();
      im.src = imgs[id];
      try { await im.decode(); } catch { continue; }
      const s = Math.min(im.width, im.height), sx = (im.width - s) / 2, sy = Math.max(0, (im.height - s) * 0.2);
      x.filter = dead.includes(id) ? "grayscale(1)" : "none";
      x.drawImage(im, sx, sy, s, s, (i % cols) * C, Math.floor(i / cols) * C, C, C);
      map[id] = i++;
    }
    return { map, url: cv.toDataURL("image/jpeg", 0.82), n: i };
  },
  { ids, imgs, dead },
);
await browser.close();
fs.writeFileSync("site/faces.jpg", Buffer.from(out.url.split(",")[1], "base64"));
fs.writeFileSync("build/faces_map.json", JSON.stringify(out.map));
console.log(`faces: ${out.n}`);
