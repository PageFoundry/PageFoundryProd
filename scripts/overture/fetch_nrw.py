"""Overture-Places fuer NRW laden und auf Sales-Kandidaten filtern (Anrufliste, Import Schritt 1).

Schritt 2 ist scripts/sales-import-places.ts (Pruefung + Veroeffentlichung in der DB).
Aufruf ueber scripts/overture/run-import.sh (flock, Cron).

Import-Vertrag (Codex v2, Blocker 4):
  - Release wird EINMAL pro Lauf aufgeloest und fuer alle Kacheln verwendet.
  - Feste Kachelmenge (0,25 Grad) mit IDs; jede Kachel wird im Manifest mit Status gefuehrt.
  - Kachelraender deterministisch: ein Ort gehoert zur Kachel, wenn minx <= lng < maxx und
    miny <= lat < maxy. Doppelte IDs ueber Kacheln werden gezaehlt und verworfen.
  - Rohdaten jeder Kachel werden nach dem Filtern sofort geloescht.
  - Exit 1, wenn eine Kachel fehlt/scheitert/nicht parsebar ist.

Aufruf: fetch_nrw.py --out DIR [--release ID] [--jobs N]
"""

import argparse
import re
import fcntl
import json
import os
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
CLI = os.environ.get("OVERTUREMAPS_BIN") or str(HERE / ".venv" / "bin" / "overturemaps")
PLZ = set(json.load(open(HERE.parent.parent / "src" / "lib" / "sales" / "nrw-plz.json"))["plz"].keys())

# Kanonischer Kachelplan. MUSS mit TILE_PLAN in scripts/sales-import-places.ts uebereinstimmen.
BBOX = (5.85, 50.30, 9.50, 52.55)
STEP = 0.25
RELEASE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}\.\d+$")

KEEP_TOP = {"services_and_business", "shopping", "health_care", "lifestyle_services", "food_and_drink",
            "lodging", "sports_and_recreation", "travel_and_transportation", "arts_and_entertainment"}
DROP_CAT = {"auto_dealer", "used_car_dealer", "gas_station", "ev_charging_station", "bank", "atm", "credit_union",
            "supermarket", "grocery_store", "convenience_store", "discount_store", "department_store",
            "parking", "parking_lot", "bus_station", "train_station", "airport", "taxi_service", "public_transportation",
            "post_office", "shipping_center", "car_rental", "hospital", "pharmacy", "drugstore",
            "corporate_or_business_office", "holiday_rental_home", "vacation_rental_agents", "insurance_agency",
            "fast_food_restaurant", "vending_machine", "atv_rentals_and_tours", "lottery_ticket"}
OK_REGION = {"", "DE-NW", "NORDRHEIN-WESTFALEN", "NRW"}


def tiles():
    out = []
    minx, miny, maxx, maxy = BBOX
    i = 0
    y = miny
    while y < maxy - 1e-9:
        x = minx
        while x < maxx - 1e-9:
            out.append({"id": f"t{i:03d}", "box": (round(x, 4), round(y, 4), round(min(x + STEP, maxx), 4), round(min(y + STEP, maxy), 4))})
            i += 1
            x += STEP
        y += STEP
    return out


def slim(feat, box):
    p = feat.get("properties") or {}
    g = (feat.get("geometry") or {}).get("coordinates") or [None, None]
    lng, lat = g[0], g[1]
    if lng is None or not (box[0] <= lng < box[2] and box[1] <= lat < box[3]):
        return None, "outside_tile"
    if p.get("operating_status") in ("permanently_closed", "temporarily_closed"):
        return None, "closed"
    if (p.get("confidence") or 0) < 0.5:
        return None, "low_confidence"
    if (p.get("brand") or {}).get("names"):
        return None, "brand"
    addr = (p.get("addresses") or [{}])[0] or {}
    if (addr.get("country") or "").upper() != "DE":
        return None, "not_de"
    if (addr.get("region") or "").strip().upper() not in OK_REGION:
        return None, "region"
    pc = (addr.get("postcode") or "").strip()
    if pc not in PLZ:
        return None, "not_nrw_plz"
    phones = [x for x in (p.get("phones") or []) if x and x.strip()]
    if not phones:
        return None, "no_phone"
    tax = p.get("taxonomy") or {}
    hier = tax.get("hierarchy") or []
    prim = tax.get("primary") or p.get("basic_category")
    if not prim or not hier:
        return None, "no_category"
    if hier[0] not in KEEP_TOP:
        return None, "top_category"
    if prim in DROP_CAT:
        return None, "drop_category"
    name = ((p.get("names") or {}).get("primary") or "").strip()
    if not name:
        return None, "no_name"
    sites = [w.strip() for w in (p.get("websites") or []) if w and w.strip()]
    emails = [e.strip() for e in (p.get("emails") or []) if e and e.strip()]
    pid = str(feat.get("id") or p.get("id") or "")
    if not re.fullmatch(r"[0-9a-fA-F-]{8,37}", pid):
        return None, "bad_id"
    return {
        "id": "ov:" + pid,
        "name": name[:200],
        "category": prim,
        "alt": (tax.get("alternates") or [])[:5],
        "websites": sites[:3],
        "emails": emails[:3],
        "phones": phones[:20],  # alle Rohwerte (hart begrenzt); Normalisierung/Dedupe erst im Import
        "plz": pc,
        "city": (addr.get("locality") or "").strip()[:120],
        "confidence": round(float(p.get("confidence") or 0), 3),
        "opStatus": p.get("operating_status"),
        "sources": sorted({f"{s.get('dataset')}:{s.get('license')}" for s in (p.get("sources") or []) if s.get("dataset")}),
    }, None


def run_tile(t, release, out):
    raw = out / "raw" / f"{t['id']}.geojsonseq"
    kept_path = out / "tiles" / f"{t['id']}.jsonl"
    if kept_path.exists():
        return json.loads((out / "tiles" / f"{t['id']}.meta.json").read_text())
    raw.parent.mkdir(parents=True, exist_ok=True)
    kept_path.parent.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    err = ""
    for attempt in range(3):
        try:
            r = subprocess.run([CLI, "download", "--bbox=" + ",".join(map(str, t["box"])), "-f", "geojsonseq",
                                "--type=place", "--release", release, "-o", str(raw)], capture_output=True, text=True, timeout=1800)
            ok = r.returncode == 0 and raw.exists()
            err = ((r.stderr or "").strip().splitlines() or [""])[-1][:200]
        except subprocess.TimeoutExpired:
            ok, err = False, "timeout"
        Path(str(raw) + ".state").unlink(missing_ok=True)
        if ok:
            break
        raw.unlink(missing_ok=True)
    else:
        return {"id": t["id"], "ok": False, "error": err}
    rows, why, kept = 0, {}, []
    try:
        with open(raw, encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if not line:
                    continue
                rows += 1
                s, w = slim(json.loads(line), t["box"])
                if s:
                    kept.append(s)
                else:
                    why[w] = why.get(w, 0) + 1
    except Exception as e:  # abgeschnittene Datei, Parserfehler
        raw.unlink(missing_ok=True)
        return {"id": t["id"], "ok": False, "error": f"parse: {e}"[:200]}
    raw.unlink(missing_ok=True)
    tmp = kept_path.with_suffix(".part")
    with open(tmp, "w", encoding="utf-8") as fh:
        for k in kept:
            fh.write(json.dumps(k, ensure_ascii=False) + "\n")
    meta = {"id": t["id"], "ok": True, "box": t["box"], "release": release, "rawRows": rows, "kept": len(kept), "dropped": why, "seconds": round(time.time() - t0, 1)}
    (out / "tiles" / f"{t['id']}.meta.json").write_text(json.dumps(meta))
    os.replace(tmp, kept_path)
    return meta


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--release")
    ap.add_argument("--jobs", type=int, default=3)
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    lock = open(out / ".lock", "w")
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    release = a.release or subprocess.run([CLI, "releases", "latest"], capture_output=True, text=True, check=True).stdout.strip().split()[-1]
    if not RELEASE_RE.match(release):
        sys.exit(f"Unerwartetes Release-Format: {release!r}")
    man_path = out / "manifest.json"
    if man_path.exists() and json.loads(man_path.read_text()).get("release") != release:
        sys.exit(f"Staging {out} gehoert zu anderem Release")
    ts = tiles()
    print(f"release {release}, {len(ts)} Kacheln", flush=True)
    results = []
    with ThreadPoolExecutor(a.jobs) as ex:
        for m in ex.map(lambda t: run_tile(t, release, out), ts):
            results.append(m)
            print(f"{m['id']} ok={m['ok']} kept={m.get('kept')} raw={m.get('rawRows')} s={m.get('seconds')} {m.get('error', '')}", flush=True)
    ids, dup = set(), 0
    for t in ts:
        p = out / "tiles" / f"{t['id']}.jsonl"
        if p.exists():
            for line in open(p, encoding="utf-8"):
                i = json.loads(line)["id"]
                dup += i in ids
                ids.add(i)
    failed = [m["id"] for m in results if not m["ok"]]
    manifest = {"release": release, "expectedTiles": [t["id"] for t in ts], "failed": failed, "uniqueIds": len(ids), "duplicateIds": dup,
                "complete": not failed and len(results) == len(ts) and len(ids) > 0}
    man_path.write_text(json.dumps(manifest, indent=1))
    print(json.dumps({k: v for k, v in manifest.items() if k != "expectedTiles"}), flush=True)
    sys.exit(0 if manifest["complete"] else 1)


if __name__ == "__main__":
    main()
