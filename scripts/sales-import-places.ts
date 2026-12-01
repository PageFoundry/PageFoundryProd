// Overture-Import fuer die Anrufliste, Schritt 2: Staging pruefen und atomar veroeffentlichen.
//
//   npx tsx scripts/sales-import-places.ts --staging <dir> --env-file <pfad> [--dry-run]
//
// Vertrag (Codex-Review Plan v3/v4):
//  - Manifest wird gegen den KANONISCHEN Kachelplan geprueft (nicht gegen sich selbst):
//    alle 135 Kachel-IDs mit gleicher Box, je Kachel ok, gleiches Release, Zeilenzahl = kept.
//  - Release-Format YYYY-MM-DD.N; nur neuer als das zuletzt veroeffentlichte (gleiches = No-op).
//  - Kachel-Einbruch: kept < 50 % der Vorversion (wenn Vorversion >= 200) -> Abbruch.
//  - Veroeffentlichung in EINER Transaktion unter pg_advisory_xact_lock, Release-Reihenfolge
//    darin erneut geprueft. Fehlende Orte -> active=false (nicht loeschen).
//  - Cleanup (jeder Lauf): inaktiv > 90 Tage und nirgends referenziert -> loeschen.
//  - Log nur Zaehlungen, keine Kontaktdaten.
import fs from "node:fs";
import path from "node:path";
import { Pool, type PoolClient } from "pg";
import { normalizePhoneDE, isMobileDE, splitPhoneField } from "../src/lib/sales/phone";
import { ownHost, platformOf, safeHref } from "../src/lib/sales/hosts";
import { normalizeEmail } from "../src/lib/sales/leads";
import { isExcludedName } from "../src/lib/sales/ranking";
import { isNrwPlz, nrwCity } from "../src/lib/sales/nrwPlz";

// ── Kanonischer Kachelplan (identisch zu scripts/overture/fetch_nrw.py) ──────
export const BBOX = [5.85, 50.3, 9.5, 52.55] as const;
export const STEP = 0.25;
export function tilePlan(): Array<{ id: string; box: [number, number, number, number] }> {
  const out: Array<{ id: string; box: [number, number, number, number] }> = [];
  const [minx, miny, maxx, maxy] = BBOX;
  const r = (v: number) => Math.round(v * 1e4) / 1e4;
  let i = 0;
  for (let y = miny; y < maxy - 1e-9; y += STEP) {
    for (let x = minx; x < maxx - 1e-9; x += STEP) {
      out.push({ id: `t${String(i).padStart(3, "0")}`, box: [r(x), r(y), r(Math.min(x + STEP, maxx)), r(Math.min(y + STEP, maxy))] });
      i++;
    }
  }
  return out;
}

const RELEASE_RE = /^(\d{4}-\d{2}-\d{2})\.(\d+)$/;
export function compareRelease(a: string, b: string): number {
  const ma = a.match(RELEASE_RE), mb = b.match(RELEASE_RE);
  if (!ma || !mb) throw new Error(`Ungueltiges Release-Format: ${a} / ${b}`);
  return ma[1] < mb[1] ? -1 : ma[1] > mb[1] ? 1 : Number(ma[2]) - Number(mb[2]);
}

type StageRow = {
  id: string; name: string; category: string; alt: string[]; websites: string[]; emails: string[]; phones: string[];
  plz: string; city: string; confidence: number; opStatus: string | null; sources: string[];
};

export type PlaceRow = {
  id: string; name: string; category: string; altCategories: string[]; website: string | null; websiteHost: string | null;
  platform: string | null; phoneNorm: string; phones: string[]; emails: string[]; isMobile: boolean; plz: string; city: string | null;
  confidence: number; sources: string[]; secondSource: boolean;
};

const PRIMARY_ONLY = new Set(["Overture", "BrightQuery"]);
const MIN_PUBLISH = Number(process.env.SALES_IMPORT_MIN_PUBLISH || 100_000); // NRW-Erstimport 2026-11: 450.230

/** Ein Staging-Datensatz -> Ort, oder Grund fuers Verwerfen. Rein (unit-testbar). */
export function toPlace(r: StageRow): { ok: true; place: PlaceRow } | { ok: false; why: string } {
  if (!/^ov:[0-9a-fA-F-]{8,37}$/.test(r.id)) return { ok: false, why: "bad_id" };
  if (!isNrwPlz(r.plz)) return { ok: false, why: "not_nrw" };
  const name = (r.name || "").trim();
  if (!name) return { ok: false, why: "no_name" };
  const ex = isExcludedName(name);
  if (ex) return { ok: false, why: ex };
  // Alle Nummern normalisieren, DANN deduplizieren, DANN begrenzen
  const phones = [...new Set(r.phones.map((p) => normalizePhoneDE(p, { assumeDE: true })).filter((p): p is string => Boolean(p)))];
  if (phones.length > 5) return { ok: false, why: "too_many_phones" }; // Callcenter/Verzeichnis, kein Einzelbetrieb
  if (!phones.length) return { ok: false, why: "phone_invalid" };
  // Eigene Website vor Plattformprofil (sonst landet ein Betrieb mit Website in der Website-Welt)
  const urls = r.websites.map((w) => safeHref(w)).filter((w): w is string => typeof w === "string" && w.length <= 512);
  const site = urls.find((w) => !platformOf(w)) ?? urls[0] ?? null;
  // Gleiche Normalisierung wie SalesLead/CallBlock.emailNorm und outreach-demo callBlocks (trim + klein).
  // Der Outreach-Abgleich rechnet zur Pruefzeit mit outreachEmailKey um.
  const emails = [...new Set(r.emails.map((e) => normalizeEmail(e)).filter((e): e is string => Boolean(e && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))))].slice(0, 2);
  const datasets = r.sources.map((s) => s.split(":")[0]);
  return {
    ok: true,
    place: {
      id: r.id, name: name.slice(0, 200), category: (r.category || "").slice(0, 80), altCategories: (r.alt || []).slice(0, 5).map((x) => String(x).slice(0, 80)),
      website: site ? site.slice(0, 512) : null, websiteHost: ownHost(site), platform: platformOf(site),
      phoneNorm: phones[0], phones, emails, isMobile: isMobileDE(phones[0]), plz: r.plz, city: nrwCity(r.plz) || (r.city || "").slice(0, 120) || null,
      confidence: Number(r.confidence) || 0, sources: r.sources.slice(0, 10).map((s) => s.slice(0, 60)),
      secondSource: datasets.some((d) => !PRIMARY_ONLY.has(d)),
    },
  };
}

// ── Staging lesen + Vertrag pruefen ──────────────────────────────────────────

const strArr = (v: unknown, max: number) => Array.isArray(v) && v.length <= max && v.every((x) => typeof x === "string");
function validRow(r: StageRow): boolean {
  return (
    typeof r.id === "string" && typeof r.name === "string" && typeof r.category === "string" && typeof r.plz === "string" &&
    typeof r.city === "string" && typeof r.confidence === "number" && strArr(r.alt, 10) && strArr(r.websites, 5) &&
    strArr(r.emails, 5) && strArr(r.phones, 20) && strArr(r.sources, 20)
  );
}

function readJson(p: string) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

export function loadStaging(dir: string, prevTiles: Map<string, number>) {
  const man = readJson(path.join(dir, "manifest.json"));
  const release: string = man.release;
  if (!RELEASE_RE.test(release || "")) throw new Error(`Manifest: Release-Format ungueltig (${release})`);
  if (!man.complete || (man.failed || []).length) throw new Error("Manifest: unvollstaendig oder Kachelfehler");
  const plan = tilePlan();
  if (plan.length !== 135) throw new Error(`Kachelplan erwartet 135, hat ${plan.length}`);
  const expected = JSON.stringify(plan.map((t) => t.id));
  if (JSON.stringify(man.expectedTiles) !== expected) throw new Error("Manifest: Kachel-IDs weichen vom kanonischen Plan ab");
  const rows: StageRow[] = [];
  const tileOf = new Map<string, string>();
  const seen = new Set<string>();
  const tileCounts = new Map<string, number>();
  let rawRows = 0;
  for (const t of plan) {
    const meta = readJson(path.join(dir, "tiles", `${t.id}.meta.json`));
    if (!meta.ok || meta.release !== release) throw new Error(`Kachel ${t.id}: nicht ok oder falsches Release`);
    if (JSON.stringify(meta.box.map(Number)) !== JSON.stringify(t.box)) throw new Error(`Kachel ${t.id}: Box weicht ab`);
    const lines = fs.readFileSync(path.join(dir, "tiles", `${t.id}.jsonl`), "utf8").split("\n").filter((l) => l.trim());
    if (lines.length !== meta.kept) throw new Error(`Kachel ${t.id}: ${lines.length} Zeilen statt ${meta.kept}`);
    tileCounts.set(t.id, meta.kept);
    rawRows += Number(meta.rawRows) || 0;
    for (const l of lines) {
      const r = JSON.parse(l) as StageRow;
      if (!validRow(r)) throw new Error(`Kachel ${t.id}: Datensatz mit unerwartetem Schema`);
      if (seen.has(r.id)) throw new Error(`Doppelte ID ${r.id}`);
      seen.add(r.id);
      tileOf.set(r.id, t.id);
      rows.push(r);
    }
  }
  if (!rows.length) throw new Error("Staging leer");
  return { release, rows, tileCounts, rawRows, tileOf };
}

/** Orte vorbereiten: verwerfen, geteilte Nummern und Mehrfach-Hosts (Ketten) entfernen. */
export function preparePlaces(rows: StageRow[]) {
  const why = new Map<string, number>();
  const bump = (k: string) => why.set(k, (why.get(k) || 0) + 1);
  const places: PlaceRow[] = [];
  for (const r of rows) {
    const t = toPlace(r);
    if (t.ok) places.push(t.place);
    else bump(t.why);
  }
  const phoneCount = new Map<string, number>();
  const hostCount = new Map<string, number>();
  for (const p of places) {
    for (const ph of p.phones) phoneCount.set(ph, (phoneCount.get(ph) || 0) + 1);
    if (p.websiteHost) hostCount.set(p.websiteHost, (hostCount.get(p.websiteHost) || 0) + 1);
  }
  const out = places.filter((p) => {
    if (p.phones.some((ph) => (phoneCount.get(ph) || 0) > 1)) { bump("phone_shared"); return false; }
    if (p.websiteHost && (hostCount.get(p.websiteHost) || 0) > 2) { bump("host_shared"); return false; }
    return true;
  });
  return { places: out, dropped: Object.fromEntries(why) };
}

// ── Leadfinder-Altbezug (read-only) ─────────────────────────────────────────

async function legacyIndex(url: string) {
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    const c = await pool.connect();
    try {
      await c.query("BEGIN READ ONLY");
      await c.query("SET LOCAL statement_timeout = '120s'");
      const r = await c.query<{ id: string; phone: string | null; website: string | null; lat: number | null; lng: number | null }>(
        `SELECT id, phone, website, lat, lng FROM "Company"`
      );
      await c.query("COMMIT");
      const byPhone = new Map<string, string[]>(), byHost = new Map<string, string[]>();
      for (const x of r.rows) {
        const inNrw = x.lat != null && x.lng != null && x.lat >= 50.3 && x.lat <= 52.6 && x.lng >= 5.85 && x.lng <= 9.47;
        for (const part of splitPhoneField(x.phone)) {
          const p = normalizePhoneDE(part, { assumeDE: inNrw });
          if (p && !(byPhone.get(p) || []).includes(x.id)) byPhone.set(p, [...(byPhone.get(p) || []), x.id]);
        }
        const h = ownHost(x.website);
        if (h) byHost.set(h, [...(byHost.get(h) || []), x.id]);
      }
      return { byPhone, byHost };
    } finally {
      c.release();
    }
  } finally {
    await pool.end();
  }
}

// ── Veroeffentlichen ─────────────────────────────────────────────────────────

const COLS = ["id", "name", "category", "altCategories", "website", "websiteHost", "platform", "phoneNorm", "phones", "emails", "isMobile",
  "plz", "city", "confidence", "sources", "secondSource", "legacyLfIds", "firstSeenRelease", "lastSeenRelease"] as const;
const DATA_COLS = ["name", "category", "altCategories", "website", "websiteHost", "platform", "phoneNorm", "phones", "emails", "isMobile",
  "plz", "city", "confidence", "sources", "secondSource", "legacyLfIds"] as const;

async function upsertBatch(c: PoolClient, rows: Array<PlaceRow & { legacyLfIds: string[] }>, release: string) {
  const vals: unknown[] = [];
  const tuples = rows.map((r, i) => {
    const base = i * COLS.length;
    vals.push(r.id, r.name, r.category, r.altCategories, r.website, r.websiteHost, r.platform, r.phoneNorm, r.phones, r.emails, r.isMobile,
      r.plz, r.city, r.confidence, r.sources, r.secondSource, r.legacyLfIds, release, release);
    return `(${COLS.map((_, k) => `$${base + k + 1}`).join(",")}, true, NULL, now())`;
  });
  const q = (c2: string) => `"${c2}"`;
  const changed = DATA_COLS.map((k) => `"SalesPlace".${q(k)} IS DISTINCT FROM EXCLUDED.${q(k)}`).join(" OR ");
  await c.query(
    `INSERT INTO "SalesPlace" (${COLS.map(q).join(",")}, "active", "inactiveSince", "updatedAt")
     VALUES ${tuples.join(",")}
     ON CONFLICT ("id") DO UPDATE SET
       ${DATA_COLS.map((k) => `${q(k)} = EXCLUDED.${q(k)}`).join(", ")},
       "lastSeenRelease" = EXCLUDED."lastSeenRelease", "active" = true, "inactiveSince" = NULL,
       "updatedAt" = CASE WHEN (${changed}) OR NOT "SalesPlace"."active" THEN now() ELSE "SalesPlace"."updatedAt" END`,
    vals
  );
}

async function main() {
  const arg = (k: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
  const staging = arg("--staging");
  const envFile = arg("--env-file");
  const dry = process.argv.includes("--dry-run");
  if (!staging || !envFile) throw new Error("Aufruf: --staging <dir> --env-file <pfad> [--dry-run]");
  // Nur Werte aus der angegebenen Datei (kein Fallback auf geerbte Env oder Projekt-.env)
  delete process.env.DATABASE_URL;
  delete process.env.LEADFINDER_DATABASE_URL;
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*(DATABASE_URL|LEADFINDER_DATABASE_URL)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m) process.env[m[1]] = m[2];
  }
  const dbUrl = (process.env.DATABASE_URL || "").split("?")[0];
  if (!/^postgres(ql)?:\/\//.test(dbUrl)) throw new Error(`DATABASE_URL fehlt/ungueltig in ${envFile}`);
  const pool = new Pool({ connectionString: dbUrl, max: 1 });
  try {
    const last = (await pool.query<{ release: string }>(`SELECT release FROM "SalesPlaceImport" ORDER BY "publishedAt" DESC LIMIT 1`)).rows[0]?.release;
    const prevTiles = new Map<string, number>();
    if (last) for (const t of (await pool.query<{ tileId: string; kept: number }>(`SELECT "tileId", kept FROM "SalesPlaceImportTile" WHERE release = $1`, [last])).rows) prevTiles.set(t.tileId, t.kept);
    const st = loadStaging(staging, prevTiles);
    if (last && compareRelease(st.release, last) <= 0) {
      console.log(`Release ${st.release} ist nicht neuer als ${last} -> nichts zu tun`);
    } else {
      const { places, dropped } = preparePlaces(st.rows);
      // Publizierbare Orte je Kachel (nach Normalisierung) gegen die Vorversion pruefen
      const pubTiles = new Map<string, number>(tilePlan().map((t) => [t.id, 0]));
      for (const p of places) { const t = st.tileOf.get(p.id)!; pubTiles.set(t, (pubTiles.get(t) || 0) + 1); }
      for (const [t, n] of pubTiles) {
        const prev = prevTiles.get(t);
        if (prev !== undefined && prev >= 200 && n < prev * 0.5) throw new Error(`Kachel ${t}: Einbruch ${prev} -> ${n} publizierbare Orte`);
      }
      const prevTotal = last ? (await pool.query<{ kept: number }>(`SELECT kept FROM "SalesPlaceImport" WHERE release = $1`, [last])).rows[0]?.kept : undefined;
      if (places.length < MIN_PUBLISH || (prevTotal !== undefined && places.length < prevTotal * 0.7)) {
        throw new Error(`Zu wenige publizierbare Orte: ${places.length} (Vorversion ${prevTotal ?? "-"}, Minimum ${MIN_PUBLISH})`);
      }
      console.log(`Release ${st.release}: ${st.rows.length} Staging-Orte, ${places.length} uebernommen, verworfen ${JSON.stringify(dropped)}`);
      // Altbezuege sind Teil des Sperrabgleichs (outreach-demo kennt Leadfinder-IDs) -> Pflicht
      if (!process.env.LEADFINDER_DATABASE_URL) throw new Error("LEADFINDER_DATABASE_URL fehlt – ohne Altbezuege keine Veroeffentlichung");
      const legacy = await legacyIndex(process.env.LEADFINDER_DATABASE_URL);
      const rows = places.map((p) => ({
        ...p,
        legacyLfIds: [...new Set([...p.phones.flatMap((ph) => legacy.byPhone.get(ph) || []), ...(p.websiteHost ? legacy.byHost.get(p.websiteHost) || [] : [])])],
      }));
      if (dry) {
        console.log(`Dry-Run: ${rows.length} Orte, davon mit Altbezug ${rows.filter((r) => r.legacyLfIds.length).length}`);
      } else {
        const c = await pool.connect();
        try {
          await c.query("BEGIN");
          await c.query("SET LOCAL statement_timeout = '30min'");
          await c.query("SELECT pg_advisory_xact_lock(hashtext('sales-places-import'))");
          const again = (await c.query<{ release: string; kept: number }>(`SELECT release, kept FROM "SalesPlaceImport" ORDER BY "publishedAt" DESC LIMIT 1`)).rows[0];
          if (again && compareRelease(st.release, again.release) <= 0) throw new Error(`Inzwischen ist ${again.release} veroeffentlicht`);
          if (again && again.release !== last) throw new Error("Vorversion hat sich waehrend des Laufs geaendert – bitte neu starten");
          // Publizierbare Menge: nie den Bestand entleeren (erste Veroeffentlichung: Mindestmenge)
          if (rows.length < MIN_PUBLISH || (again && rows.length < again.kept * 0.7)) {
            throw new Error(`Zu wenige publizierbare Orte: ${rows.length} (Vorversion ${again?.kept ?? "-"}, Minimum ${MIN_PUBLISH})`);
          }
          for (let i = 0; i < rows.length; i += 500) await upsertBatch(c, rows.slice(i, i + 500), st.release);
          const deact = await c.query(`UPDATE "SalesPlace" SET "active" = false, "inactiveSince" = now(), "updatedAt" = now() WHERE "active" AND "lastSeenRelease" <> $1`, [st.release]);
          await c.query(`INSERT INTO "SalesPlaceImport" (id, release, tiles, "rawRows", kept, deactivated) VALUES (gen_random_uuid()::text, $1, $2, $3, $4, $5)`,
            [st.release, st.tileCounts.size, st.rawRows, rows.length, deact.rowCount ?? 0]);
          for (const [tileId, kept] of pubTiles) await c.query(`INSERT INTO "SalesPlaceImportTile" (release, "tileId", kept) VALUES ($1, $2, $3)`, [st.release, tileId, kept]);
          await c.query("COMMIT");
          console.log(`Veroeffentlicht: ${rows.length} Orte aktiv, ${deact.rowCount ?? 0} deaktiviert`);
        } catch (e) {
          await c.query("ROLLBACK").catch(() => {});
          throw e;
        } finally {
          c.release();
        }
      }
    }
    if (!dry) {
      // Cleanup: inaktiv > 90 Tage und nirgends referenziert (Liste, Lead). Sperrvermerke (PlaceVerdict) bleiben eigenstaendig.
      const del = await pool.query(
        `DELETE FROM "SalesPlace" p WHERE NOT p."active" AND p."inactiveSince" < now() - interval '90 days'
           AND NOT EXISTS (SELECT 1 FROM "CallListEntry" e JOIN "CallListBatch" b ON b.id = e."batchId"
                           WHERE e."leadfinderId" = p.id AND e.status = 'OPEN'
                             AND (b.day >= current_date OR (b."keepUntilDone" AND (b."pinnedUntil" IS NULL OR b."pinnedUntil" > current_date))))
           AND NOT EXISTS (SELECT 1 FROM "SalesLead" l WHERE l."placeId" = p.id OR l."leadfinderId" = p.id)`
      );
      console.log(`Cleanup: ${del.rowCount ?? 0} alte Orte geloescht`);
    }
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && /sales-import-places\.ts$/.test(process.argv[1])) {
  main().catch((e) => {
    console.error("IMPORT FEHLGESCHLAGEN:", e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
