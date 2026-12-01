import { randomUUID } from "node:crypto";
import { Prisma, type CallWorld } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "./leads";
import { ownHost, platformOf } from "./hosts";
import { fetchLeadfinderCandidates } from "./leadfinder";
import { fetchPlaceCandidates, fetchPrescannedCandidates, type PlaceCandidate, type Prescanned } from "./places";
import { isOutreachExcluded, loadOutreachExclusions, type OutreachExclusions } from "./outreachExclusions";
import { capPerPlzPrefix, compareRanked, dayHash, isExcludedName, prefilter, sortPrefiltered, type LfCandidate, type Prefiltered, type Tier } from "./ranking";
import { checkSite, reasonFromFindings, reasonFromSeo, type SiteFindings } from "./siteCheck";
import { berlinDay, CALLS_PER_DAY, claimKeys, dayToDbDate, endOfBerlinDay, MAX_PER_PLZ_PREFIX } from "./callGuide";
import { branchOfCategory, crossSellFor, type WorldId } from "./worlds";

// Tagesliste der Anrufe. Ablauf (siehe Vault projects/pagefoundry-sales-portal.md):
//  1. GET legt den Batch (owner, Berliner Tag) an oder uebernimmt einen verwaisten
//     (Lease abgelaufen / FAILED) mit neuem genToken und startet die Erzeugung im
//     Hintergrund. Der Client pollt.
//  2. Erzeugung ausserhalb jeder DB-Transaktion: Kandidaten, Ausschluesse, Live-Checks.
//     Heartbeat verlaengert die Lease, solange der Token noch gilt.
//  3. Finalisierung in EINER Transaktion: bedingtes Batch-Update (genToken = meins) zuerst,
//     dann Claims + Entries. Passt der Token nicht mehr, wird alles zurueckgerollt.
//
// Quelle (2026-12): ab dem Berliner Stichtag in SalesSetting "list_source_switch_day"
// kommen die Kontakte aus den Overture-Orten (SalesPlace) in drei Welten (Website / Wache /
// Sichtbarkeit), davor aus der Leadfinder-DB (Stufen A/B/C). Ohne Setting: Leadfinder.

export const GEN = {
  leaseMs: 3 * 60_000,
  heartbeatMs: 30_000,
  wallMs: 4 * 60_000,
  maxSiteChecks: 90, // Leadfinder-Pfad
  maxSiteChecksWorlds: 150, // Overture: Wache + Sichtbarkeit (Messung 2026-12-01: 90 Checks ~44 s, Sichtbarkeit seltener)
  concurrency: 6,
  poolPerTier: { A: 400, B: 600, C: 400 } as const,
  poolPerStage: { NOSITE: 600, SITE: 500 } as const,
};

export type ListSource = "leadfinder" | "overture";

// ── Abhaengigkeiten (in Tests ersetzbar) ────────────────────────────────────

export type GenDeps = {
  fetchCandidates: (opts: { excludeIds: string[]; day: string; limit: number; tier: "A" | "B" | "C" }) => Promise<LfCandidate[]>;
  fetchPlaces: (opts: { stage: "NOSITE" | "SITE"; excludeIds: string[]; day: string; limit: number; seed?: string }) => Promise<PlaceCandidate[]>;
  /** Orte mit frischem Vorab-Befund (naechtlicher Scan). */
  fetchPrescanned: (opts: { excludeIds: string[]; day: string; limit: number; seed?: string }) => Promise<Prescanned[]>;
  loadExclusions: () => OutreachExclusions;
  checkSite: (website: string) => Promise<SiteFindings>;
  /** Quelle fuer einen Tag. Mit tx: Setting-Zeile FOR SHARE gelesen -> mit dem Commit serialisiert. */
  listSource: (day: string, tx?: Prisma.TransactionClient) => Promise<ListSource>;
  now: () => Date;
};

function testDbActive() {
  try {
    return new URL(process.env.DATABASE_URL || "").pathname === "/pagefoundry_test";
  } catch {
    return false;
  }
}

/** Fixture-Check NUR gegen die Test-DB: kein echter Netzverkehr in Tests. */
async function fixtureCheckSite(website: string): Promise<SiteFindings> {
  const host = website.replace(/^https?:\/\//, "").split("/")[0];
  const base = { host, checkedAt: new Date().toISOString(), hops: [host], flags: {} };
  if (host.includes("dead")) return { ...base, verdict: "DEAD", deadReason: "dns" };
  if (host.includes("weak")) return { ...base, verdict: "WEAK", flags: { noViewport: true }, seo: { status: "NONE", robots: "ok" } };
  if (host.includes("noindex")) return { ...base, verdict: "OK", seo: { status: "FINDING", noindex: true, robots: "ok" } };
  if (host.includes("unknown")) return { ...base, verdict: "UNKNOWN", unknownReason: "timeout" };
  return { ...base, verdict: "OK", seo: { status: "NONE", robots: "ok" } };
}

export function siteChecker(): (website: string) => Promise<SiteFindings> {
  return (w) => (process.env.SALES_SITECHECK_MODE === "fixture" && testDbActive() ? fixtureCheckSite(w) : checkSite(w));
}

/** Quelle fuer einen Berliner Tag: ab Stichtag Overture. Fehlt/ungueltig -> Leadfinder. */
export async function sourceForDay(day: string, tx?: Prisma.TransactionClient): Promise<ListSource> {
  const rows = tx
    ? await tx.$queryRaw<Array<{ value: string }>>`SELECT value FROM "SalesSetting" WHERE key = 'list_source_switch_day' FOR SHARE`
    : await prisma.$queryRaw<Array<{ value: string }>>`SELECT value FROM "SalesSetting" WHERE key = 'list_source_switch_day'`;
  const v = rows[0]?.value || "";
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && day >= v ? "overture" : "leadfinder";
}

export const defaultDeps: GenDeps = {
  fetchCandidates: fetchLeadfinderCandidates,
  fetchPlaces: fetchPlaceCandidates,
  fetchPrescanned: fetchPrescannedCandidates,
  loadExclusions: () => loadOutreachExclusions(),
  checkSite: siteChecker(),
  listSource: (day, tx) => sourceForDay(day, tx),
  now: () => new Date(),
};

// ── Batch holen / starten ───────────────────────────────────────────────────

const running = new Set<string>(); // Batch-IDs, die dieser Prozess gerade erzeugt

/** Festgehaltene Liste eines Vortags, solange sie offene Eintraege hat und ihr pinnedUntil nicht erreicht ist. */
export function retainedBatchWhere(dbDay: Date): Prisma.CallListBatchWhereInput {
  return {
    keepUntilDone: true, day: { lt: dbDay }, state: "READY", entries: { some: { status: "OPEN" } },
    OR: [{ pinnedUntil: null }, { pinnedUntil: { gt: dbDay } }],
  };
}

export async function getOrStartBatch(ownerId: string, deps: GenDeps = defaultDeps) {
  const now = deps.now();
  const day = berlinDay(now);
  const dbDay = dayToDbDate(day);

  const retained = await prisma.callListBatch.findFirst({
    where: { ownerId, ...retainedBatchWhere(dbDay) },
    orderBy: { day: "asc" },
  });
  if (retained) return retained;

  // Nicht angerufene Eintraege frueherer Tage verfallen. Normale Listen: Claims laufen am
  // Tagesende ab. Festgehaltene Listen nach pinnedUntil: deren unbefristete Claims enden jetzt.
  const expiredBatches = { ownerId, day: { lt: dbDay }, OR: [{ keepUntilDone: false }, { pinnedUntil: { lte: dbDay } }] };
  await prisma.callListEntry.updateMany({ where: { status: "OPEN", batch: expiredBatches }, data: { status: "EXPIRED" } });
  await prisma.$executeRaw`
    UPDATE "CompanyClaim" c SET "expiresAt" = ${now}
    FROM "CallListEntry" e JOIN "CallListBatch" b ON b.id = e."batchId"
    WHERE c."entryId" = e.id AND c."expiresAt" IS NULL AND b."ownerId" = ${ownerId}
      AND b.day < ${dbDay} AND b."pinnedUntil" IS NOT NULL AND b."pinnedUntil" <= ${dbDay}`;

  let batch = await prisma.callListBatch.findUnique({ where: { ownerId_day: { ownerId, day: dbDay } } });
  if (!batch) {
    const token = randomUUID();
    try {
      batch = await prisma.callListBatch.create({
        data: { ownerId, day: dbDay, state: "GENERATING", genToken: token, leaseUntil: new Date(now.getTime() + GEN.leaseMs), targetCount: CALLS_PER_DAY },
      });
      startGeneration(batch.id, token, ownerId, day, deps);
    } catch (err) {
      if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")) throw err;
      batch = await prisma.callListBatch.findUniqueOrThrow({ where: { ownerId_day: { ownerId, day: dbDay } } });
    }
  } else if (batch.state === "FAILED" || (batch.state === "GENERATING" && (!batch.leaseUntil || batch.leaseUntil < now))) {
    // Verwaister oder fehlgeschlagener Batch: atomar uebernehmen.
    const token = randomUUID();
    const taken = await prisma.callListBatch.updateMany({
      where: {
        id: batch.id,
        OR: [{ state: "FAILED" }, { state: "GENERATING", OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }] }],
      },
      data: { state: "GENERATING", genToken: token, leaseUntil: new Date(now.getTime() + GEN.leaseMs), note: null },
    });
    if (taken.count === 1) startGeneration(batch.id, token, ownerId, day, deps);
    batch = await prisma.callListBatch.findUniqueOrThrow({ where: { id: batch.id } });
  }
  return batch;
}

function startGeneration(batchId: string, token: string, ownerId: string, day: string, deps: GenDeps) {
  if (running.has(batchId)) return;
  running.add(batchId);
  void generate(batchId, token, ownerId, day, deps)
    .catch(async (err) => {
      console.error("[sales/callList] generation failed", batchId, err);
      await prisma.callListBatch
        .updateMany({
          where: { id: batchId, genToken: token, state: "GENERATING" },
          data: { state: "FAILED", genToken: null, leaseUntil: null, note: String(err?.publicMessage || "Liste konnte nicht erstellt werden").slice(0, 500), finishedAt: new Date() },
        })
        .catch(() => {});
    })
    .finally(() => running.delete(batchId));
}

class PublicError extends Error {
  constructor(public publicMessage: string) {
    super(publicMessage);
  }
}

// ── Identitaeten (Lead, Sperre, aktive Reservierung) ────────────────────────

type Identity = { lf: Set<string>; phones: Set<string>; hosts: Set<string>; emails: Set<string> };

async function loadIdentities(now: Date): Promise<Identity> {
  const [leads, blocks, claims] = await Promise.all([
    prisma.salesLead.findMany({ select: { leadfinderId: true, placeId: true, phoneNorm: true, websiteHost: true, emailNorm: true } }),
    prisma.callBlock.findMany({ select: { leadfinderId: true, phoneNorm: true, websiteHost: true, emailNorm: true } }),
    prisma.companyClaim.findMany({ where: { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }, select: { key: true } }),
  ]);
  const id: Identity = { lf: new Set(), phones: new Set(), hosts: new Set(), emails: new Set() };
  for (const l of leads) if (l.placeId) id.lf.add(l.placeId);
  for (const r of [...leads, ...blocks]) {
    if (r.leadfinderId) id.lf.add(r.leadfinderId);
    if (r.phoneNorm) id.phones.add(r.phoneNorm);
    if (r.websiteHost) id.hosts.add(r.websiteHost);
    if (r.emailNorm) id.emails.add(r.emailNorm);
  }
  for (const { key } of claims) {
    const [kind, ...rest] = key.split(":");
    const v = rest.join(":");
    if (kind === "lf") id.lf.add(v);
    else if (kind === "ph") id.phones.add(v);
    else if (kind === "host") id.hosts.add(v);
    else if (kind === "mail") id.emails.add(v);
  }
  return id;
}

/** Gemeinsames Endformat beider Quellen fuer Auswahl und Finalisierung. */
export type Pick = {
  id: string; // Leadfinder-ID oder "ov:<uuid>"
  legacyIds: string[];
  name: string;
  phoneNorm: string;
  phones: string[];
  website: string | null;
  email: string | null;
  emails: string[];
  plz: string | null;
  city: string | null;
  isMobile: boolean;
  scanAt: Date | null;
  tier: Tier;
  world: CallWorld | null;
  branch: string | null;
  crossSell: string[];
  reasonText: string;
  findings: SiteFindings | null;
  findingId: string | null;
  sourceRelease: string | null;
  placeUpdatedAt: Date | null;
};

function identOf(p: Pick) {
  return { ids: [p.id, ...p.legacyIds], phones: p.phones, website: p.website, emails: p.emails };
}

function takenBy(id: Identity, p: Pick): boolean {
  const host = ownHost(p.website);
  return (
    [p.id, ...p.legacyIds].some((x) => id.lf.has(x)) ||
    p.phones.some((x) => id.phones.has(x)) ||
    Boolean(host && id.hosts.has(host)) ||
    p.emails.some((x) => id.emails.has(x))
  );
}

function outreachBlocked(ex: OutreachExclusions, p: Pick): boolean {
  if ([p.id, ...p.legacyIds].some((x) => ex.leadfinderIds.has(x))) return true;
  if (ownHost(p.website) && isOutreachExcluded(ex, { website: p.website })) return true;
  return p.emails.some((e) => isOutreachExcluded(ex, { email: e }));
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    })
  );
  return out;
}

// ── Erzeugung ───────────────────────────────────────────────────────────────

type Ctx = { batchId: string; token: string; ownerId: string; day: string; deps: GenDeps; targetCount: number; started: number; isLost: () => boolean };

export async function generate(batchId: string, token: string, ownerId: string, day: string, deps: GenDeps) {
  const batch = await prisma.callListBatch.findFirst({
    where: { id: batchId, ownerId, genToken: token, state: "GENERATING" },
    select: { targetCount: true },
  });
  if (!batch) return;
  const targetCount = batch.targetCount;
  if (!Number.isInteger(targetCount) || targetCount < 1 || targetCount > CALLS_PER_DAY) throw new PublicError("Ungültige Anzahl für die Anrufliste.");
  const source = await deps.listSource(day);
  await prisma.callListBatch.updateMany({ where: { id: batchId, genToken: token, state: "GENERATING" }, data: { source } });
  let lost = false;
  const heartbeat = setInterval(async () => {
    const r = await prisma.callListBatch
      .updateMany({ where: { id: batchId, genToken: token, state: "GENERATING" }, data: { leaseUntil: new Date(Date.now() + GEN.leaseMs) } })
      .catch(() => ({ count: 0 }));
    if (r.count !== 1) lost = true;
  }, GEN.heartbeatMs);
  heartbeat.unref?.();

  try {
    // Sicherheitsquellen zuerst: ohne lesbare outreach-demo-DB keine Liste (fail-closed).
    let outreach: OutreachExclusions;
    try {
      outreach = deps.loadExclusions();
    } catch (err) {
      console.error("[sales/callList] outreach exclusions unreadable", err);
      throw new PublicError("Sperrliste aus outreach-demo nicht lesbar – keine Liste erstellt. Bitte Admin informieren.");
    }
    const ctx: Ctx = { batchId, token, ownerId, day, deps, targetCount, started: deps.now().getTime(), isLost: () => lost };
    const ident = await loadIdentities(deps.now());
    const picked = source === "overture" ? await pickOverture(ctx, ident, outreach) : await pickLeadfinder(ctx, ident, outreach);
    if (lost) throw new PublicError("Erzeugung wurde von einem anderen Prozess übernommen.");
    const candidates = picked;
    await finalize(batchId, token, ownerId, day, source, candidates, deps.now(), deps);
  } finally {
    clearInterval(heartbeat);
  }
}

// ── Quelle Leadfinder (bis zum Stichtag, Rueckweg) ──────────────────────────

async function pickLeadfinder(ctx: Ctx, ident: Identity, outreach: OutreachExclusions): Promise<Pick[]> {
  const { deps, day, targetCount } = ctx;
  const excludeIds = [...new Set([...ident.lf, ...outreach.leadfinderIds])];
  const toPick = (p: Prefiltered, tier: Tier, reasonText: string, findings: SiteFindings | null): Pick => ({
    id: p.c.id, legacyIds: [], name: p.c.name, phoneNorm: p.phoneNorm, phones: [p.phoneNorm], website: p.c.website,
    email: p.c.email, emails: normalizeEmail(p.c.email) ? [normalizeEmail(p.c.email)!] : [], plz: p.c.plz, city: p.city,
    isMobile: p.isMobile, scanAt: p.c.scanAt, tier, world: null, branch: p.branch, crossSell: [], reasonText, findings,
    findingId: null, sourceRelease: null, placeUpdatedAt: null,
  });

  const pre: Prefiltered[] = [];
  for (const tier of ["A", "B", "C"] as const) {
    const rows = await deps.fetchCandidates({ excludeIds, day, limit: GEN.poolPerTier[tier], tier });
    for (const c of rows) {
      const f = prefilter(c);
      if (!f.ok) continue;
      if (takenBy(ident, toPick(f.v, f.v.preTier, "", null))) continue;
      if (isOutreachExcluded(outreach, { leadfinderId: c.id, website: c.website, email: c.email })) continue;
      pre.push(f.v);
    }
  }
  const sorted = sortPrefiltered(pre, day);

  // Live-Checks fuer A/B in Reihenfolge, bis genug bestaetigt sind oder Budget aus.
  const checkQueue = sorted.filter((p) => p.preTier !== "C" && p.c.website && !p.platform);
  const verified: Array<Prefiltered & { tier: Tier; reasonText: string; findings: SiteFindings | null }> = [];
  let checks = 0;
  for (let off = 0; off < checkQueue.length && verified.length < targetCount && checks < GEN.maxSiteChecks; ) {
    if (ctx.isLost()) throw new PublicError("Erzeugung wurde von einem anderen Prozess übernommen.");
    if (deps.now().getTime() - ctx.started > GEN.wallMs) break;
    const n = Math.min(GEN.concurrency * 2, GEN.maxSiteChecks - checks, checkQueue.length - off);
    const slice = checkQueue.slice(off, off + n);
    off += n;
    checks += n;
    const results = await mapLimit(slice, GEN.concurrency, async (p) => ({ p, f: await safeCheck(deps, p.c.website!) }));
    for (const { p, f } of results) {
      const reason = reasonFromFindings(f);
      if (!reason) continue;
      verified.push({ ...p, tier: f.verdict === "DEAD" ? "A" : "B", reasonText: reason, findings: f });
    }
  }
  const cRows = sorted
    .filter((p) => p.preTier === "C")
    .map((p) => ({
      ...p,
      tier: "C" as Tier,
      findings: null,
      reasonText: p.platform
        ? `Im Datenbestand ist nur ein Profil auf ${p.platform} hinterlegt, keine eigene Website. Vor dem Anruf kurz suchen – evtl. gibt es inzwischen eine.`
        : `Im Datenbestand (Stand ${p.c.scanAt ? p.c.scanAt.toISOString().slice(0, 10) : "unbekannt"}) ist keine Website hinterlegt. Vor dem Anruf kurz suchen – evtl. gibt es inzwischen eine.`,
    }));

  const cmp = compareRanked(day);
  const all = [...verified, ...cRows].sort(cmp).map((p) => toPick(p, p.tier, p.reasonText, p.findings));
  return capPerPlzPrefix(dedupe(all).map((p) => ({ ...p, c: { plz: p.plz } })), MAX_PER_PLZ_PREFIX).slice(0, targetCount + 15);
}

async function safeCheck(deps: GenDeps, website: string): Promise<SiteFindings> {
  // Ein einzelner Fehler (z. B. kaputter Redirect) darf nie den ganzen Lauf kippen.
  return deps.checkSite(website).catch(
    (): SiteFindings => ({ verdict: "UNKNOWN", host: website, checkedAt: new Date().toISOString(), flags: {}, hops: [], unknownReason: "check_error" })
  );
}

function dedupe(list: Pick[]): Pick[] {
  const seen = new Set<string>();
  return list.filter((p) => {
    const keys = claimKeys(identOf(p));
    if (keys.some((k) => seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  });
}

// ── Quelle Overture (Welten) ────────────────────────────────────────────────

/** Welt eines gepruefen Orts mit eigener Website. null = kein Anlass. */
export function worldFromFindings(f: SiteFindings): { world: "WACHE" | "SICHTBAR"; tier: Tier; reason: string } | null {
  const wache = reasonFromFindings(f);
  if (wache && (f.verdict === "DEAD" || f.verdict === "WEAK")) return { world: "WACHE", tier: f.verdict === "DEAD" ? "A" : "B", reason: wache };
  const seo = reasonFromSeo(f);
  if (seo && f.verdict === "OK") return { world: "SICHTBAR", tier: "C", reason: seo };
  return null;
}

/** Anteile je Welt, skaliert auf targetCount (Rest geht an Website). */
export function worldQuota(targetCount: number): Record<WorldId, number> {
  const third = Math.floor(targetCount / 3);
  return { WACHE: third, SICHTBAR: third, WEBSITE: targetCount - 2 * third };
}

/** Auswahl nach Quote mit Auffuellen aus den anderen Welten; Reihenfolge der Eingaben bleibt erhalten. */
export function mixWorlds(byWorld: Record<WorldId, Pick[]>, targetCount: number, reserve: number): Pick[] {
  const quota = worldQuota(targetCount);
  const order: WorldId[] = ["WACHE", "SICHTBAR", "WEBSITE"];
  const taken: Pick[] = [];
  const rest: Pick[] = [];
  for (const w of order) {
    taken.push(...byWorld[w].slice(0, quota[w]));
    rest.push(...byWorld[w].slice(quota[w]));
  }
  // Auffuellen (Unterfuellung einer Welt) + Reserve fuer Konflikte bei der Finalisierung
  return [...taken, ...rest].slice(0, targetCount + reserve);
}

async function pickOverture(ctx: Ctx, ident: Identity, outreach: OutreachExclusions): Promise<Pick[]> {
  const { deps, day, targetCount } = ctx;
  // Bereits bearbeitete Orte (Anruffreigabe) und Leads/Sperren/Claims sind ausgeschlossen.
  const worked = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT DISTINCT e."leadfinderId" AS id FROM "CallListEntry" e JOIN "CallAttempt" a ON a."entryId" = e.id WHERE e."leadfinderId" LIKE 'ov:%'`;
  const excludeIds = [...new Set([...[...ident.lf].filter((x) => x.startsWith("ov:")), ...worked.map((w) => w.id)])];

  const toPick = (c: PlaceCandidate): Pick => {
    const branch = branchOfCategory(c.category, c.altCategories);
    return {
      id: c.id, legacyIds: c.legacyLfIds, name: c.name, phoneNorm: c.phoneNorm, phones: c.phones.length ? c.phones : [c.phoneNorm],
      website: c.website, email: c.emails[0] ?? null, emails: c.emails, plz: c.plz, city: c.city, isMobile: c.isMobile, scanAt: null,
      tier: "C", world: null, branch, crossSell: [], reasonText: "", findings: null, findingId: null,
      sourceRelease: c.lastSeenRelease, placeUpdatedAt: c.updatedAt,
    };
  };
  const usable = (p: Pick) => !isExcludedName(p.name) && !takenBy(ident, p) && !outreachBlocked(outreach, p);
  // Festnetz vor Mobil, sonst Zufall je Tag und Verkaeufer (Mobilnummern abwerten, nicht ausschliessen)

  const seed = ctx.ownerId;
  const order2 = (a: Pick, b: Pick) => Number(a.isMobile) - Number(b.isMobile) || dayHash(`${day}:${seed}`, a.id) - dayHash(`${day}:${seed}`, b.id);
  const noSite = (await deps.fetchPlaces({ stage: "NOSITE", excludeIds, day, limit: GEN.poolPerStage.NOSITE, seed })).map(toPick).filter(usable).sort(order2);
  const siteAll = (await deps.fetchPlaces({ stage: "SITE", excludeIds, day, limit: GEN.poolPerStage.SITE, seed })).map(toPick).filter(usable).sort(order2);

  const websiteWorld: Pick[] = noSite.map((p) => {
    const plat = platformOf(p.website);
    const platform = plat ? `nur ein Profil auf ${plat}` : null;
    return {
      ...p, world: "WEBSITE", tier: "C", crossSell: crossSellFor("WEBSITE", p.branch as never),
      reasonText: `In den Quellen (Stand ${p.sourceRelease}) ist ${platform ? `${platform}, ` : ""}keine eigene Website hinterlegt. Vor dem Anruf suchen (Google/Maps) – gibt es doch eine, „Hat Website“ wählen.`,
    };
  });

  // 1) Vorab-Befunde aus dem naechtlichen Scan (vor allem fuer die seltene Sichtbarkeit)
  const quota = worldQuota(targetCount);
  const prescanned = (await deps.fetchPrescanned({ excludeIds, day, limit: 300, seed }))
    .map((c): Pick => {
      const data = c.finding.data as SiteFindings;
      return {
        ...toPick(c), world: c.finding.world, tier: c.finding.world === "WACHE" ? (data?.verdict === "DEAD" ? "A" : "B") : "C",
        reasonText: c.finding.reason, findings: data, findingId: c.finding.id,
        crossSell: crossSellFor(c.finding.world, branchOfCategory(c.category, c.altCategories), { seoFinding: data?.seo?.status === "FINDING" }),
      };
    })
    .filter(usable)
    .sort(order2);
  const preIds = new Set(prescanned.map((p) => p.id));
  // 2) Live-Checks nur fuer die Luecke, bis Wache + Sichtbarkeit (+ Reserve) gefuellt sind.
  const checked: Pick[] = [...prescanned];
  const enough = () =>
    checked.filter((p) => p.world === "WACHE").length >= quota.WACHE + 5 && checked.filter((p) => p.world === "SICHTBAR").length >= quota.SICHTBAR + 5;
  let checks = 0;
  const site = siteAll.filter((p) => !preIds.has(p.id));
  for (let off = 0; off < site.length && !enough() && checks < GEN.maxSiteChecksWorlds; ) {
    if (ctx.isLost()) throw new PublicError("Erzeugung wurde von einem anderen Prozess übernommen.");
    if (deps.now().getTime() - ctx.started > GEN.wallMs) break;
    const n = Math.min(GEN.concurrency * 2, GEN.maxSiteChecksWorlds - checks, site.length - off);
    const slice = site.slice(off, off + n);
    off += n;
    checks += n;
    const results = await mapLimit(slice, GEN.concurrency, async (p) => ({ p, f: await safeCheck(deps, p.website!) }));
    // Pruefzeitpunkt festhalten (auch ohne Befund: ueberholt aeltere Treffer). Nur bei eindeutigem
    // Ergebnis und unveraendertem Ort; per SQL ohne updatedAt.
    for (const { p, f } of results) {
      if (f.verdict === "UNKNOWN" || (f.verdict === "OK" && f.seo?.status === "UNKNOWN") || !p.placeUpdatedAt) continue;
      await prisma.$executeRaw`UPDATE "SalesPlace" SET "siteCheckedAt" = GREATEST(COALESCE("siteCheckedAt", ${new Date(f.checkedAt)}), ${new Date(f.checkedAt)}) WHERE id = ${p.id} AND "updatedAt" = ${p.placeUpdatedAt} AND COALESCE("websiteOverride", website) = ${p.website}`;
    }
    for (const { p, f } of results) {
      const w = worldFromFindings(f);
      if (!w) continue;
      checked.push({
        ...p, world: w.world, tier: w.tier, reasonText: w.reason, findings: f,
        crossSell: crossSellFor(w.world, p.branch as never, { seoFinding: f.seo?.status === "FINDING" }),
      });
    }
  }
  const byWorld: Record<WorldId, Pick[]> = {
    WACHE: dedupe(checked.filter((p) => p.world === "WACHE")),
    SICHTBAR: dedupe(checked.filter((p) => p.world === "SICHTBAR")),
    WEBSITE: dedupe(websiteWorld),
  };
  const capped = (l: Pick[]) => capPerPlzPrefix(l.map((p) => ({ ...p, c: { plz: p.plz } })), MAX_PER_PLZ_PREFIX);
  const mixed = dedupe(mixWorlds({ WACHE: capped(byWorld.WACHE), SICHTBAR: capped(byWorld.SICHTBAR), WEBSITE: capped(byWorld.WEBSITE) }, targetCount, 15));

  // Befunde speichern (ausserhalb der Finalisierung); Entry verweist darauf.
  for (const p of mixed) {
    if (!p.findings || !p.world || p.world === "WEBSITE" || p.findingId) continue; // Vorab-Befunde existieren schon
    const f = await prisma.siteFinding.create({
      data: { placeId: p.id, url: (p.website || "").slice(0, 512), world: p.world, reason: p.reasonText.slice(0, 500), data: p.findings as unknown as Prisma.InputJsonValue, checkedAt: new Date(p.findings.checkedAt), placeUpdatedAt: p.placeUpdatedAt },
      select: { id: true },
    });
    p.findingId = f.id;
  }
  return mixed;
}

// ── Finalisierung ───────────────────────────────────────────────────────────

class StaleGenerationError extends Error {}
class SourceChangedError extends Error {}

async function finalize(batchId: string, token: string, ownerId: string, day: string, source: ListSource, candidates: Pick[], now: Date, deps: GenDeps) {
  try {
    await prisma.$transaction(
      async (tx) => {
        // 0) Quelle muss zur Regel fuer diesen Tag passen (Umschaltung/Rueckweg waehrend der Erzeugung).
        //    FOR SHARE auf die Setting-Zeile: das Umschalt-Skript wartet bis zu unserem Commit.
        if ((await deps.listSource(day, tx)) !== source) throw new SourceChangedError();
        // Outreach-Sperren IN der Finalisierung erneut lesen (Live-Checks dauern Minuten). Fail-closed.
        let fresh: OutreachExclusions;
        try {
          fresh = deps.loadExclusions();
        } catch (err) {
          console.error("[sales/callList] outreach exclusions unreadable (final)", err);
          throw new PublicError("Sperrliste aus outreach-demo nicht lesbar – keine Liste erstellt. Bitte Admin informieren.");
        }
        // 1) Token-gebundene Statusaenderung ZUERST: ist der Token weg, rollt alles zurueck.
        const mine = await tx.callListBatch.updateMany({
          where: { id: batchId, genToken: token, state: "GENERATING" },
          data: { state: "READY", genToken: null, leaseUntil: null, finishedAt: now },
        });
        if (mine.count !== 1) throw new StaleGenerationError();
        const batch = await tx.callListBatch.findUniqueOrThrow({ where: { id: batchId }, select: { targetCount: true, keepUntilDone: true } });
        const expiresAt = batch.keepUntilDone ? null : endOfBerlinDay(day);

        let rank = 0;
        const counts: Record<string, number> = {};
        for (const p of candidates) {
          if (rank >= batch.targetCount) break;
          if (outreachBlocked(fresh, p)) continue;
          const host = ownHost(p.website);
          // 2) Erneute Pruefung gegen dauerhafte Identitaeten (koennen seit dem Laden entstanden sein).
          const or: Prisma.SalesLeadWhereInput[] = [
            { leadfinderId: { in: [p.id, ...p.legacyIds] } },
            { placeId: p.id },
            { phoneNorm: { in: p.phones } },
          ];
          if (host) or.push({ websiteHost: host });
          if (p.emails.length) or.push({ emailNorm: { in: p.emails } });
          if (await tx.salesLead.findFirst({ where: { OR: or }, select: { id: true } })) continue;
          const blockOr: Prisma.CallBlockWhereInput[] = [{ leadfinderId: { in: [p.id, ...p.legacyIds] } }, { phoneNorm: { in: p.phones } }];
          if (host) blockOr.push({ websiteHost: host });
          if (p.emails.length) blockOr.push({ emailNorm: { in: p.emails } });
          if (await tx.callBlock.findFirst({ where: { OR: blockOr }, select: { id: true } })) continue;
          // Ort seit dem Lesen deaktiviert oder geaendert -> ueberspringen
          if (p.placeUpdatedAt) {
            const cur = await tx.salesPlace.findUnique({ where: { id: p.id }, select: { active: true, updatedAt: true } });
            if (!cur || !cur.active || cur.updatedAt.getTime() !== p.placeUpdatedAt.getTime()) continue;
          }

          // 3) Claims atomar: neu anlegen oder abgelaufene uebernehmen.
          const entryId = randomUUID();
          const keys = claimKeys(identOf(p));
          let got = 0;
          for (const key of keys) {
            const rows = await tx.$queryRaw<Array<{ key: string }>>`
              INSERT INTO "CompanyClaim" ("key", "leadfinderId", "ownerId", "entryId", "expiresAt", "createdAt")
              VALUES (${key}, ${p.id}, ${ownerId}, ${entryId}, ${expiresAt}, ${now})
              ON CONFLICT ("key") DO UPDATE
                SET "leadfinderId" = EXCLUDED."leadfinderId", "ownerId" = EXCLUDED."ownerId",
                    "entryId" = EXCLUDED."entryId", "expiresAt" = EXCLUDED."expiresAt", "createdAt" = EXCLUDED."createdAt"
                WHERE "CompanyClaim"."expiresAt" <= ${now}
              RETURNING "key"`;
            if (rows.length !== 1) break;
            got++;
          }
          if (got !== keys.length) {
            await tx.companyClaim.deleteMany({ where: { entryId } });
            continue;
          }
          rank++;
          if (p.world) counts[p.world] = (counts[p.world] || 0) + 1;
          await tx.callListEntry.create({
            data: {
              id: entryId,
              batchId,
              leadfinderId: p.id,
              rank,
              tier: p.tier,
              reasonText: p.reasonText.slice(0, 500),
              siteCheck: (p.findings ?? undefined) as Prisma.InputJsonValue | undefined,
              companyName: p.name.slice(0, 200),
              phoneNorm: p.phoneNorm,
              website: p.website?.slice(0, 512) ?? null,
              email: p.email?.slice(0, 320) ?? null,
              plz: p.plz,
              city: p.city,
              isMobile: p.isMobile,
              sourceScanAt: p.scanAt,
              world: p.world,
              branch: p.branch,
              crossSell: p.crossSell,
              findingId: p.findingId,
              sourceRelease: p.sourceRelease,
            },
          });
        }
        const missing = Object.entries(worldQuotaIf(source, batch.targetCount))
          .filter(([w, q]) => (counts[w] || 0) < q)
          .map(([w, q]) => `${w === "WACHE" ? "Wache" : w === "SICHTBAR" ? "Sichtbarkeit" : "Website"} ${counts[w] || 0}/${q}`);
        await tx.callListBatch.update({
          where: { id: batchId },
          data: {
            actualCount: rank,
            note:
              rank < batch.targetCount
                ? `Nur ${rank} von ${batch.targetCount} passenden Kontakten gefunden.`
                : missing.length
                  ? `Unterfüllt, aus anderen Welten aufgefüllt: ${missing.join(", ")}.`
                  : null,
          },
        });
      },
      { timeout: 60_000, maxWait: 10_000 }
    );
  } catch (err) {
    if (err instanceof StaleGenerationError) return; // anderer Erzeuger ist zustaendig
    if (err instanceof SourceChangedError) {
      // Lease freigeben -> naechster GET startet neu mit der gueltigen Quelle
      await prisma.callListBatch.updateMany({
        where: { id: batchId, genToken: token, state: "GENERATING" },
        data: { state: "FAILED", genToken: null, leaseUntil: null, note: "Datenquelle wurde umgestellt – Liste wird neu erstellt. Bitte Seite neu laden.", finishedAt: now },
      });
      return;
    }
    throw err;
  }
}

function worldQuotaIf(source: ListSource, targetCount: number): Partial<Record<WorldId, number>> {
  return source === "overture" ? worldQuota(targetCount) : {};
}

// ── Anzeige ─────────────────────────────────────────────────────────────────

export async function loadCallView(ownerId: string, now: Date = new Date()) {
  const day = berlinDay(now);
  const batch = await prisma.callListBatch.findFirst({
    where: { ownerId, OR: [{ day: dayToDbDate(day) }, retainedBatchWhere(dayToDbDate(day))] },
    orderBy: { day: "asc" },
    include: { entries: { orderBy: { rank: "asc" } } },
  });
  const tasks = await prisma.callTask.findMany({
    where: { ownerId, state: "OPEN", nextAttemptAt: { lte: endOfBerlinDay(day) }, salesLead: { status: { notIn: ["WON", "LOST"] } } },
    orderBy: { nextAttemptAt: "asc" },
    include: {
      salesLead: {
        select: {
          id: true, companyName: true, contactName: true, phone: true, phoneNorm: true, website: true, status: true, world: true,
          callLogs: { orderBy: { createdAt: "desc" }, take: 1, select: { reached: true, outcome: true, notes: true, contactName: true, createdAt: true } },
        },
      },
    },
  });
  return { day, batch, tasks };
}
