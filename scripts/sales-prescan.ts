// Naechtlicher Vorab-Scan fuer die Anrufliste (Wache + Sichtbarkeit).
//
//   npx tsx scripts/sales-prescan.ts --env-file <pfad> [--limit 3000] [--minutes 25]
//
// Hintergrund (Messung 2026-12-01): harte Sichtbarkeits-Befunde gibt es nur bei ~1,7 % der
// Websites. Live-Checks bei der Listenerzeugung (150 je Verkaeufer) finden davon 1–4. Der Scan
// prueft nachts zufaellige Orte mit eigener Website, die > 30 Tage nicht geprueft wurden, und
// speichert Treffer als SiteFinding. Der Generator nimmt zuerst frische Vorab-Befunde (<= 7 Tage).
//
// Regeln (Codex-Review 6):
//  - Gesperrte Betriebe (CallBlock, Leads, outreach-demo) werden gar nicht erst gescannt
//    (Art. 21 Abs. 3 DSGVO: keine weitere Verarbeitung fuer Direktwerbung nach Widerspruch).
//  - Ergebnis gilt nur fuer den Ortsstand beim Abruf: siteCheckedAt und Befund werden nur
//    geschrieben, wenn URL und updatedAt noch gleich sind; Befund speichert placeUpdatedAt.
//  - siteCheckedAt wird auch OHNE Befund gesetzt; aeltere Treffer gelten dann als ueberholt.
//  - Env-Datei MUSS DATABASE_URL und OUTREACH_DB_PATH liefern, sonst Abbruch (kein Fallback).
// Gleicher SSRF-geschuetzter Check wie im Portal (siteCheck). Log nur Zaehlungen.
import fs from "node:fs";
import type { Prisma as PrismaTypes } from "@prisma/client";

async function main() {
  const arg = (k: string, d?: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
  const envFile = arg("--env-file");
  const limit = Math.min(Number(arg("--limit", "3000")), 20_000);
  const minutes = Math.min(Number(arg("--minutes", "25")), 120);
  if (!envFile) throw new Error("Aufruf: --env-file <pfad> [--limit N] [--minutes M]");
  const env: Record<string, string> = {};
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*(DATABASE_URL|OUTREACH_DB_PATH)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m) env[m[1]] = m[2];
  }
  if (!env.DATABASE_URL || !/^postgres(ql)?:\/\//.test(env.DATABASE_URL)) throw new Error(`DATABASE_URL fehlt/ungueltig in ${envFile}`);
  if (!env.OUTREACH_DB_PATH) throw new Error(`OUTREACH_DB_PATH fehlt in ${envFile}`);
  process.env.DATABASE_URL = env.DATABASE_URL;
  process.env.OUTREACH_DB_PATH = env.OUTREACH_DB_PATH;
  // Erst nach dem Setzen der Env laden (Prisma liest DATABASE_URL beim Import)
  const { prisma } = await import("../src/lib/prisma");
  const { checkSite } = await import("../src/lib/sales/siteCheck");
  const { worldFromFindings } = await import("../src/lib/sales/callList");
  const { loadOutreachExclusions, isOutreachExcluded } = await import("../src/lib/sales/outreachExclusions");
  const { ownHost } = await import("../src/lib/sales/hosts");
  let ex = loadOutreachExclusions(); // wirft -> kein Scan (fail-closed)
  let exAt = Date.now();
  /** Sperren UNMITTELBAR vor jedem Abruf: CallBlock/Leads (DB) und outreach-demo (alle 2 min neu gelesen). */
  const blockedNow = async (r: { id: string; website: string; legacyLfIds: string[]; emails: string[]; phones: string[] }) => {
    if (Date.now() - exAt > 120_000) { ex = loadOutreachExclusions(); exAt = Date.now(); }
    const host = ownHost(r.website);
    const ids = [r.id, ...r.legacyLfIds];
    if (ids.some((id) => isOutreachExcluded(ex, { leadfinderId: id })) || isOutreachExcluded(ex, { website: r.website }) || r.emails.some((e) => isOutreachExcluded(ex, { email: e }))) return true;
    const hit = await prisma.$queryRaw<Array<{ x: number }>>`
      SELECT 1 AS x FROM "CallBlock" b WHERE b."leadfinderId" = ANY(${ids}::text[]) OR b."phoneNorm" = ANY(${r.phones}::text[])
        OR (${host}::text IS NOT NULL AND b."websiteHost" = ${host}) OR b."emailNorm" = ANY(${r.emails}::text[])
      UNION ALL
      SELECT 1 FROM "SalesLead" l WHERE l."placeId" = ${r.id} OR l."leadfinderId" = ANY(${ids}::text[]) OR l."phoneNorm" = ANY(${r.phones}::text[])
        OR (${host}::text IS NOT NULL AND l."websiteHost" = ${host}) OR l."emailNorm" = ANY(${r.emails}::text[])
      LIMIT 1`;
    return hit.length > 0;
  };

  const deadline = Date.now() + minutes * 60_000;
  const rows = await prisma.$queryRaw<Array<{ id: string; website: string; updatedAt: Date; legacyLfIds: string[]; emails: string[]; phones: string[] }>>`
    SELECT p.id, COALESCE(p."websiteOverride", p.website) AS website, p."updatedAt", p."legacyLfIds", p.emails, p.phones
    FROM "SalesPlace" p
    LEFT JOIN "PlaceVerdict" v ON v."placeId" = p.id
    WHERE p.active
      AND (p."websiteHost" IS NOT NULL OR p."websiteOverride" IS NOT NULL)
      -- nie geprueft, > 30 Tage her, oder Ortsdaten seit der Pruefung geaendert (z. B. neue URL)
      AND (p."siteCheckedAt" IS NULL OR p."siteCheckedAt" < now() - interval '30 days' OR p."siteCheckedAt" < p."updatedAt")
      AND (v."placeId" IS NULL OR v.verdict = 'HAS_WEBSITE'
           OR (v.verdict = 'DATA_CHANGED' AND v."dataSeen" IS NOT NULL AND p."updatedAt" > v."dataSeen")
           OR (v.verdict = 'NO_FINDING' AND (v.at < now() - interval '30 days' OR v.website IS DISTINCT FROM COALESCE(p."websiteOverride", p.website))))
      -- Sperren und vorhandene Leads (gleiche Schluessel wie bei der Vergabe)
      AND NOT EXISTS (
        SELECT 1 FROM "CallBlock" b
        WHERE b."leadfinderId" = p.id OR b."leadfinderId" = ANY(p."legacyLfIds") OR b."phoneNorm" = ANY(p.phones)
           OR (p."websiteHost" IS NOT NULL AND b."websiteHost" = p."websiteHost") OR b."emailNorm" = ANY(p.emails))
      AND NOT EXISTS (
        SELECT 1 FROM "SalesLead" l
        WHERE l."placeId" = p.id OR l."leadfinderId" = p.id OR l."leadfinderId" = ANY(p."legacyLfIds") OR l."phoneNorm" = ANY(p.phones)
           OR (p."websiteHost" IS NOT NULL AND l."websiteHost" = p."websiteHost") OR l."emailNorm" = ANY(p.emails))
    ORDER BY random()
    LIMIT ${limit}`;
  const todo = rows;
  const counts: Record<string, number> = {};
  let i = 0;
  let done = 0;
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (i < todo.length && Date.now() < deadline) {
        const q = todo[i++];
        // Ort direkt vor dem Abruf neu lesen: Sperrschluessel und URL vom aktuellen Stand
        const cur = await prisma.salesPlace.findUnique({ where: { id: q.id }, select: { id: true, active: true, website: true, websiteOverride: true, updatedAt: true, legacyLfIds: true, emails: true, phones: true } });
        if (!cur || !cur.active || cur.updatedAt.getTime() !== q.updatedAt.getTime()) { counts.changed_meanwhile = (counts.changed_meanwhile || 0) + 1; continue; }
        const r = { id: cur.id, website: (cur.websiteOverride || cur.website)!, updatedAt: cur.updatedAt, legacyLfIds: cur.legacyLfIds, emails: cur.emails, phones: cur.phones };
        if (!r.website) continue;
        if (await blockedNow(r)) { counts.blocked = (counts.blocked || 0) + 1; continue; }
        const f = await checkSite(r.website).catch(() => null);
        done++;
        // Unklare Ergebnisse stempeln NICHT (sie duerfen keinen brauchbaren Befund verdraengen)
        if (!f || f.verdict === "UNKNOWN" || (f.verdict === "OK" && f.seo?.status === "UNKNOWN")) { counts.unclear = (counts.unclear || 0) + 1; continue; }
        // Stempel = Pruefzeitpunkt des Befunds (gleiche Referenz), nur fuer den abgerufenen Ortsstand,
        // per SQL, damit "updatedAt" NICHT wandert.
        const at = new Date(f.checkedAt);
        const stamped = await prisma.$executeRaw`
          UPDATE "SalesPlace" SET "siteCheckedAt" = GREATEST(COALESCE("siteCheckedAt", ${at}), ${at})
          WHERE id = ${r.id} AND "updatedAt" = ${r.updatedAt} AND COALESCE("websiteOverride", website) = ${r.website}`;
        if (!stamped) { counts.changed_meanwhile = (counts.changed_meanwhile || 0) + 1; continue; }
        const w = worldFromFindings(f);
        const key = w ? w.world : f.verdict;
        counts[key] = (counts[key] || 0) + 1;
        if (!w) continue;
        await prisma.siteFinding.create({
          data: {
            placeId: r.id, url: r.website.slice(0, 512), world: w.world, reason: w.reason.slice(0, 500),
            data: f as unknown as PrismaTypes.InputJsonValue, checkedAt: at, placeUpdatedAt: r.updatedAt,
          },
        });
      }
    })
  );
  console.log(`${new Date().toISOString()} Vorab-Scan: ${done}/${todo.length} geprueft`, JSON.stringify(counts));
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error("VORAB-SCAN FEHLGESCHLAGEN:", e instanceof Error ? e.message : e);
  process.exit(1);
});
