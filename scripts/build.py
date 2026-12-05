"""Join the exported CSVs into the site's data files.

Reads build/csv/*.csv (from export.sh) and writes:
  site/data/index.json   one row per member (search, filters, ranking)
  site/data/s/<n>.json   per-member contributions, sharded into 40 files
  build/photos.txt       "<member id> <photo url>" lines for photos.sh
  build/items.json       bill and topic summaries, which layout.mjs shards by item
"""

import collections
import csv
import json
import os
import re

CSV = "build/csv/"
OUT = "site/data/"
SHARDS = 40
# Items more than this many members spoke on are procedural and would make
# everyone everyone's peer, so they are left out of the peer counts.
PEER_CAP = 60

csv.field_size_limit(10**9)


def rows(name):
    with open(CSV + name + ".csv", newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def clean(s):
    return re.sub(r"\s+", " ", s or "").strip()


def para(s):
    """Like clean() but keeps paragraph and line breaks (summaries are Markdown)."""
    out = []
    for block in re.split(r"\n\s*\n", s or ""):
        lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in block.split("\n")]
        block = "\n".join(ln for ln in lines if ln)
        if block:
            out.append(block)
    return "\n\n".join(out)


def jl(s):
    try:
        return json.loads(s) if s else []
    except ValueError:
        return []


CAT = {
    "statements": "S",
    "statement": "S",
    "questions and statements": "Q",
    "communication from the chair": "C",
    "communications from the chair": "C",
}  # notices of motion(s), adjournment and anything else -> "M"


def cat(section):
    return CAT.get(section.lower().strip(), "M")


def shard(member_id):
    return int(member_id[:8], 16) % SHARDS


members = rows("members")
spk = {r["id"]: r["member_id"] for r in rows("speakers")}
sit = {r["id"]: r for r in rows("sittings")}
top = {r["id"]: r for r in rows("topics")}
bills = {r["id"]: r for r in rows("bills")}
bm = {r["id"]: r for r in rows("bill_mentions")}


def collect(name, key, lookup):
    """member id -> item id -> [speech count, longest summary]"""
    out = collections.defaultdict(dict)
    for r in rows(name):
        m = spk.get(r["speaker_id"])
        if not m or r[key] not in lookup:
            continue
        e = out[m].setdefault(r[key], [0, ""])
        e[0] += int(r["speech_count"] or 0)
        if len(r["summary"] or "") > len(e[1]):
            e[1] = r["summary"]
    return out


mt = collect("topic_speakers", "topic_id", top)
mb = collect("bms", "bill_mention_id", bm)

part = collections.defaultdict(set)
for m, d in mt.items():
    for t in d:
        part["t" + t].add(m)
for m, d in mb.items():
    for x in d:
        part["b" + x].add(m)
co = collections.defaultdict(collections.Counter)
for ms in part.values():
    if len(ms) > PEER_CAP:
        continue
    for a in ms:
        for b in ms:
            if a != b:
                co[a][b] += 1

byid = {m["id"]: m for m in members}
index, shards, photos = [], collections.defaultdict(dict), []

for m in members:
    mid = m["id"]
    groups = {}
    for tid, (n, s) in mt.get(mid, {}).items():
        t = top[tid]
        title = clean(t["title"]) or "Untitled"
        c = cat(t["section_type"])
        g = groups.setdefault((c, title.lower()), {"c": c, "t": title, "o": []})
        g["o"].append({"d": sit.get(t["sitting_id"], {}).get("date", ""), "n": n, "s": clean(s), "tid": tid, "sid": t["sitting_id"]})
    topics = sorted(groups.values(), key=lambda g: -sum(o["n"] for o in g["o"]))
    for g in topics:
        g["o"].sort(key=lambda o: o["d"])

    bl = {}
    for xid, (n, s) in mb.get(mid, {}).items():
        x = bm[xid]
        b = bills[x["bill_id"]]
        e = bl.setdefault(b["id"], {"id": b["id"], "t": clean(b["name"]), "num": b["bill_number"], "y": b["year"], "stage": b["stage"], "sp": b["sponsor_id"] == mid, "o": []})
        e["o"].append({"d": x["date"], "st": x["stage"], "n": n, "s": clean(s), "sid": x["sitting_id"]})
    for b in bills.values():
        if b["sponsor_id"] == mid and b["id"] not in bl:
            bl[b["id"]] = {"id": b["id"], "t": clean(b["name"]), "num": b["bill_number"], "y": b["year"], "stage": b["stage"], "sp": True, "o": []}
    bl = sorted(bl.values(), key=lambda b: (not b["sp"], -sum(o["n"] for o in b["o"])))
    for b in bl:
        b["o"].sort(key=lambda o: o["d"])

    peers = [{"id": p, "k": k} for p, k in co[mid].most_common(16) if p in byid]
    com = jl(m["committees"])
    prof = {"id": mid, "name": m["name"], "house": m["house"], "party": m["party"], "con": m["constituency"], "county": m["county"],
            "status": m["status"], "role": m["role"], "url": m["url"], "com": com, "pos": jl(m["positions"]),
            "sp_total": m["speeches_total"], "bills_total": m["bills_total"]}
    shards[shard(mid)][mid] = {"p": prof, "topics": topics, "bills": bl, "peers": peers}

    dates = [o["d"] for g in topics for o in g["o"] if o["d"]] + [o["d"] for b in bl for o in b["o"] if o["d"]]
    index.append({
        "id": mid, "name": m["name"], "h": "NA" if m["house"].startswith("National") else "S",
        "party": m["party"], "county": m["county"], "con": m["constituency"],
        "nt": len(topics), "nb": len(bl), "ns": sum(1 for b in bl if b["sp"]),
        "sp": sum(o["n"] for g in topics for o in g["o"]) + sum(o["n"] for b in bl for o in b["o"]),
        "com": [re.sub(r"\s*committee\.?$", "", re.sub(r"^Member of the\s+", "", str(c), flags=re.I), flags=re.I) for c in com],
        "f": min(dates) if dates else "", "l": max(dates) if dates else "",
        "st": m["status"], "end": m["standing_end"], "endon": m["standing_ended_on"],
    })
    if m["photo_url"]:
        photos.append(f"{mid} {m['photo_url']}")

index.sort(key=lambda r: -r["sp"])
os.makedirs(OUT + "s", exist_ok=True)
for name in os.listdir(OUT + "s"):
    os.remove(OUT + "s/" + name)
for k, v in shards.items():
    with open(f"{OUT}s/{k}.json", "w", encoding="utf-8") as f:
        json.dump(v, f, ensure_ascii=False, separators=(",", ":"))
with open(OUT + "index.json", "w", encoding="utf-8") as f:
    json.dump(index, f, ensure_ascii=False, separators=(",", ":"))
os.makedirs("build", exist_ok=True)

# Item-level detail for the bill/topic panel. Topics are keyed the way the
# graph merges them: category + lower-cased title, across every sitting.
items = {"b": {}, "t": collections.defaultdict(list)}
for b in bills.values():
    items["b"][b["id"]] = {"s": para(b["summary"]), "num": b["bill_number"], "y": b["year"], "stage": b["stage"], "by": clean(b["sponsor"])}
spoken = {t for d in mt.values() for t in d}
for tid, t in top.items():
    if tid not in spoken:
        continue
    title = clean(t["title"]) or "Untitled"
    s = sit.get(t["sitting_id"], {})
    items["t"][cat(t["section_type"]) + title.lower()].append(
        {"d": s.get("date", ""), "h": "S" if s.get("house", "").lower().startswith("senate") else "NA", "s": para(t["summary"]), "sid": t["sitting_id"], "tid": tid})
for v in items["t"].values():
    v.sort(key=lambda o: o["d"], reverse=True)
with open("build/items.json", "w", encoding="utf-8") as f:
    json.dump(items, f, ensure_ascii=False, separators=(",", ":"))

with open("build/photos.txt", "w") as f:
    f.write("\n".join(photos) + "\n")
print(f"{len(index)} members, {sum(1 for r in index if r['sp'] == 0)} without contributions, {len(shards)} shards")
