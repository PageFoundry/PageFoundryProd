import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Kandidaten fuer die Anrufliste aus den Overture-Orten (SalesPlace, Import woechentlich).
// Zwei Vorstufen:
//   NOSITE – keine eigene Website (auch keine recherchierte) und mind. eine Zweitquelle
//            (88 % der website-losen Orte stammen sonst nur aus Registerdaten, Messung 2026-12-01)
//   SITE   – eigene Website (importiert oder vom Verkaeufer recherchiert) -> Live-Check
// Reihenfolge: stabiler Zufall je Tag und Verkaeufer (seed).

export type PlaceCandidate = {
  id: string;
  name: string;
  category: string;
  altCategories: string[];
  website: string | null; // wirksame Website (Recherche vor Import)
  platform: string | null;
  phoneNorm: string;
  phones: string[];
  emails: string[];
  isMobile: boolean;
  plz: string;
  city: string | null;
  legacyLfIds: string[];
  lastSeenRelease: string;
  updatedAt: Date;
};

type Row = PlaceCandidate & { websiteOverride: string | null };

export async function fetchPlaceCandidates(opts: { stage: "NOSITE" | "SITE"; excludeIds: string[]; day: string; limit: number; onlyIds?: string[]; seed?: string }): Promise<PlaceCandidate[]> {
  const site = opts.stage === "SITE";
  const rows = await prisma.$queryRaw<Row[]>`
    SELECT p.id, p.name, p.category, p."altCategories", COALESCE(p."websiteOverride", p.website) AS website, p."websiteOverride",
           CASE WHEN p."websiteOverride" IS NULL THEN p.platform ELSE NULL END AS platform,
           p."phoneNorm", p.phones, p.emails, p."isMobile", p.plz, p.city, p."legacyLfIds", p."lastSeenRelease", p."updatedAt"
    FROM "SalesPlace" p
    LEFT JOIN "PlaceVerdict" v ON v."placeId" = p.id
    WHERE p.active
      AND NOT (p.id = ANY(${opts.excludeIds}::text[]))
      AND (${opts.onlyIds ?? null}::text[] IS NULL OR p.id = ANY(${opts.onlyIds ?? null}::text[]))
      AND (
        v."placeId" IS NULL
        OR v.verdict = 'HAS_WEBSITE'
        OR (v.verdict = 'DATA_CHANGED' AND v."dataSeen" IS NOT NULL AND p."updatedAt" > v."dataSeen")
        -- Kein Befund mehr (Neucheck ergab weder Wache noch Sichtbarkeit): gilt nur fuer DIESELBE
        -- Website und 30 Tage, danach wird neu geprueft (eine Seite kann inzwischen kaputt sein).
        OR (v.verdict = 'NO_FINDING' AND (v.at < now() - interval '30 days' OR v.website IS DISTINCT FROM COALESCE(p."websiteOverride", p.website)))
      )
      AND ${site ? siteSql() : noSiteSql()}
    -- Zufall je Tag UND Verkaeufer: sonst pruefen alle Verkaeufer dieselben Websites und spaetere
    -- bekommen nur die Reste ohne Befund (Realtest 2026-12-01: 0 Wache-Treffer beim 3. Verkaeufer).
    ORDER BY md5(${opts.day} || ${opts.seed ?? ""} || p.id)
    LIMIT ${opts.limit}`;
  return rows.map(({ websiteOverride: _w, ...r }) => r);
}

// Kleine Helfer, damit die beiden Vorstufen lesbar bleiben (statisches SQL, keine Nutzereingaben).
function siteSql(): Prisma.Sql {
  return Prisma.sql`(p."websiteHost" IS NOT NULL OR p."websiteOverride" IS NOT NULL)`;
}
function noSiteSql(): Prisma.Sql {
  return Prisma.sql`(p."websiteHost" IS NULL AND p."websiteOverride" IS NULL AND p."secondSource")`;
}

/** Aktueller Stand eines Orts (fuer Finalisierung und Freigabe). */
export async function loadPlace(id: string, db: Prisma.TransactionClient | typeof prisma = prisma) {
  return db.salesPlace.findUnique({
    where: { id },
    select: { id: true, active: true, phones: true, phoneNorm: true, website: true, websiteOverride: true, updatedAt: true, emails: true, legacyLfIds: true },
  });
}

/** Wirksame Website eines Orts. */
export function effectiveWebsite(p: { website: string | null; websiteOverride: string | null }): string | null {
  return p.websiteOverride || p.website;
}

export type Prescanned = PlaceCandidate & { finding: { id: string; world: "WACHE" | "SICHTBAR"; reason: string; data: unknown; checkedAt: Date } };

/**
 * Orte mit frischem Vorab-Befund (naechtlicher Scan, <= 7 Tage), juengster Befund je Ort,
 * nur wenn er zur wirksamen Website passt. Gleiche Ausschluesse wie fetchPlaceCandidates.
 */
export async function fetchPrescannedCandidates(opts: { excludeIds: string[]; day: string; limit: number; seed?: string; onlyIds?: string[] }): Promise<Prescanned[]> {
  const rows = await prisma.$queryRaw<Array<Row & { fid: string; fworld: "WACHE" | "SICHTBAR"; freason: string; fdata: unknown; fchecked: Date }>>`
    SELECT p.id, p.name, p.category, p."altCategories", COALESCE(p."websiteOverride", p.website) AS website, p."websiteOverride",
           NULL::text AS platform, p."phoneNorm", p.phones, p.emails, p."isMobile", p.plz, p.city, p."legacyLfIds", p."lastSeenRelease", p."updatedAt",
           f.id AS fid, f.world::text AS fworld, f.reason AS freason, f.data AS fdata, f."checkedAt" AS fchecked
    FROM (
      SELECT DISTINCT ON ("placeId") * FROM "SiteFinding"
      WHERE "checkedAt" > now() - interval '7 days' AND "placeId" IS NOT NULL
      ORDER BY "placeId", "checkedAt" DESC
    ) f
    JOIN "SalesPlace" p ON p.id = f."placeId"
    LEFT JOIN "PlaceVerdict" v ON v."placeId" = p.id
    WHERE p.active
      AND f.url = COALESCE(p."websiteOverride", p.website)
      -- Befund gilt nur fuer den geprueften Ortsstand und nur, wenn kein spaeterer Scan ihn ueberholt hat
      AND f."placeUpdatedAt" = p."updatedAt"
      AND (p."siteCheckedAt" IS NULL OR p."siteCheckedAt" <= f."checkedAt")
      AND NOT (p.id = ANY(${opts.excludeIds}::text[]))
      AND (${opts.onlyIds ?? null}::text[] IS NULL OR p.id = ANY(${opts.onlyIds ?? null}::text[]))
      AND (v."placeId" IS NULL OR v.verdict = 'HAS_WEBSITE'
           OR (v.verdict = 'DATA_CHANGED' AND v."dataSeen" IS NOT NULL AND p."updatedAt" > v."dataSeen"))
      -- kein Befund in einer offenen Liste (anderer Verkaeufer) und kein juengerer "kein Befund"
      AND NOT EXISTS (SELECT 1 FROM "CallListEntry" e WHERE e."findingId" = f.id AND e.status = 'OPEN')
    ORDER BY md5(${opts.day} || ${opts.seed ?? ""} || p.id)
    LIMIT ${opts.limit}`;
  return rows.map(({ websiteOverride: _w, fid, fworld, freason, fdata, fchecked, ...r }) => ({
    ...r,
    finding: { id: fid, world: fworld, reason: freason, data: fdata, checkedAt: fchecked },
  }));
}
