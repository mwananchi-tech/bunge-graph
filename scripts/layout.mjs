// Precompute the all-members force layout so the page opens settled.
// Writes site/data/all.json:
//   m:  [id, name, house, party, sprite cell, speeches] per member (index order)
//   i:  [category, label, members who spoke on it, bill id or ""] per item
//   e:  flat [member index, item index, speeches, ...] per contribution
//   xy: flat [x, y, ...] for members then items
import fs from "node:fs";
import * as d3 from "d3-force";

const D = "site/data/";
const index = JSON.parse(fs.readFileSync(D + "index.json", "utf8"));
const faces = JSON.parse(fs.readFileSync("build/faces_map.json", "utf8"));
const data = {};
for (const f of fs.readdirSync(D + "s")) Object.assign(data, JSON.parse(fs.readFileSync(D + "s/" + f, "utf8")));

const items = [], keyIdx = new Map(), E = [];
const item = (key, kind, label, billId) => {
  if (!keyIdx.has(key)) { keyIdx.set(key, items.length); items.push([kind, label, 0, billId]); }
  return keyIdx.get(key);
};
const speeches = (o) => o.reduce((s, x) => s + (+x.n || 0), 0) || 1;
index.forEach((m, a) => {
  const d = data[m.id];
  for (const t of d.topics) { const j = item("t" + t.c + t.t.toLowerCase(), t.c, t.t, ""); items[j][2]++; E.push(a, j, speeches(t.o)); }
  for (const b of d.bills) { const j = item("b" + b.id, "B", b.t, b.id); items[j][2]++; E.push(a, j, speeches(b.o)); }
});

const nM = index.length;
const nodes = [...index.map(() => ({ m: 1 })), ...items.map(() => ({}))];
const links = [];
for (let k = 0; k < E.length; k += 3) links.push({ source: E[k], target: nM + E[k + 1] });
const deg = new Array(nodes.length).fill(0);
for (const l of links) { deg[l.source]++; deg[l.target]++; }

const sim = d3.forceSimulation(nodes)
  .force("link", d3.forceLink(links)
    .distance((l) => (items[l.target.index - nM][2] === 1 ? 14 : 40))
    .strength((l) => 1 / Math.min(deg[l.source.index], deg[l.target.index])))
  .force("charge", d3.forceManyBody().strength((n) => (n.m ? -260 : -6)).theta(1.1).distanceMax(900))
  .force("collide", d3.forceCollide((n) => (n.m ? 15 : 2.2)).iterations(1))
  .force("x", d3.forceX(0).strength(0.012))
  .force("y", d3.forceY(0).strength(0.012))
  .stop();
for (let k = 0; k < 400; k++) sim.tick();

// Bill and topic detail, sharded by item index (data/i/<j % 40>.json), loaded when an item is selected.
const detail = JSON.parse(fs.readFileSync("build/items.json", "utf8"));
fs.rmSync(D + "i", { recursive: true, force: true });
fs.mkdirSync(D + "i");
const ish = {};
items.forEach(([kind, label, , billId], j) => {
  const v = kind === "B" ? detail.b[billId] : detail.t[kind + label.toLowerCase()];
  if (v) (ish[j % 40] ??= {})[j] = v;
});
for (const [k, v] of Object.entries(ish)) fs.writeFileSync(`${D}i/${k}.json`, JSON.stringify(v));

const m = index.map((r) => [r.id, r.name, r.h, r.party, faces[r.id] ?? -1, r.sp]);
const xy = nodes.flatMap((n) => [Math.round(n.x), Math.round(n.y)]);
fs.writeFileSync(D + "all.json", JSON.stringify({ m, i: items, e: E, xy }));
console.log(`layout: ${nodes.length} nodes, ${links.length} links`);
