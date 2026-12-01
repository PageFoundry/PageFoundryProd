import { Prisma, type CallWorld } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { JwtPayload } from "@/lib/auth";
import { sendMail } from "@/lib/email";
import { normalizeEmail } from "./leads";
import { ownHost, safeHref } from "./hosts";
import { formatPhoneDE } from "./phone";
import { isOutreachExcluded, loadOutreachExclusions, outreachEmailKey } from "./outreachExclusions";
import { ATTEMPT_TTL_MS, berlinDay, CONFIRM_TEXT, endOfBerlinDay, planLogEffects, type CallLogInput, type TaskState } from "./callGuide";
import { createDemoRequestTx, notifyDemoRequested } from "./demoService";
import { effectiveWebsite } from "./places";
import { siteChecker, worldFromFindings } from "./callList";
import { APPOINTMENT_LABEL, APPOINTMENTS_BY_WORLD, FINDING_MAX_AGE_MS, type AppointmentType } from "./worlds";
import type { SiteFindings } from "./siteCheck";

// Schreibwege der Anrufliste. Jede Funktion:
//  - nur Rolle SALES (ADMIN schreibt hier nicht, er sieht nur)
//  - Owner/Lead/Entry/Task/Attempt serverseitig gebunden
//  - kurze Transaktion, Lead-Zeile per SELECT ... FOR UPDATE serialisiert
//  - Sperrliste (CallBlock) und abgeschlossene Leads dominieren
//
// Welt-Liste (2026-12): Jede Anruffreigabe ist an den Anlass gebunden:
//  - WEBSITE: Verkaeufer bestaetigt die Website-Suche (wo gesucht) – Erstanruf und jede Wiederholung.
//  - WACHE/SICHTBAR: gespeicherter Live-Befund (SiteFinding). Aelter als 24 h -> Neucheck
//    AUSSERHALB der Transaktion; geaendert -> 409 FINDING_CHANGED (neuer Befund gespeichert,
//    Verkaeufer bestaetigt per findingAck); weg -> Eintrag/Wiedervorlage beendet; unklar -> 503.
//  - Ort (SalesPlace) muss aktiv sein und die Nummer/Website noch fuehren.
//  - CALLBACK: Anlass ist die im Gespraech vereinbarte Rueckrufzusage (Log + Nummer am Task).

export class CallError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

function requireSeller(actor: JwtPayload) {
  if (actor.role !== "SALES") throw new CallError(403, "SELLER_ONLY", "Nur Vertriebs-Konten protokollieren Anrufe.");
}

type Ident = { ids?: Array<string | null | undefined>; phones?: Array<string | null | undefined>; websiteHost?: string | null; emails?: Array<string | null | undefined> };

function identOr(i: Ident) {
  const or: Array<Record<string, unknown>> = [];
  const ids = (i.ids || []).filter((x): x is string => Boolean(x));
  const phones = (i.phones || []).filter((x): x is string => Boolean(x));
  const emails = (i.emails || []).filter((x): x is string => Boolean(x));
  if (ids.length) or.push({ leadfinderId: { in: ids } });
  if (phones.length) or.push({ phoneNorm: { in: phones } });
  if (i.websiteHost) or.push({ websiteHost: i.websiteHost });
  if (emails.length) or.push({ emailNorm: { in: emails } });
  return or;
}

async function isBlocked(tx: Prisma.TransactionClient, i: Ident) {
  const or = identOr(i);
  if (!or.length) return false;
  return Boolean(await tx.callBlock.findFirst({ where: { OR: or as Prisma.CallBlockWhereInput[] }, select: { id: true } }));
}

/** Sperrquellen ausserhalb der DB (outreach-demo). Fehler -> keine Freigabe (fail-closed). */
function assertNotOutreachExcluded(i: { ids: Array<string | null | undefined>; website?: string | null; emails: Array<string | null | undefined> }) {
  let ex;
  try {
    ex = loadOutreachExclusions();
  } catch (err) {
    console.error("[sales/call] outreach exclusions unreadable", err);
    throw new CallError(503, "SAFETY_SOURCE_DOWN", "Sperrliste aus outreach-demo nicht lesbar – Anruf gerade nicht freigegeben.");
  }
  const hit =
    i.ids.some((id) => id && isOutreachExcluded(ex, { leadfinderId: id })) ||
    Boolean(ownHost(i.website) && isOutreachExcluded(ex, { website: i.website })) ||
    i.emails.some((e) => e && isOutreachExcluded(ex, { email: e }));
  if (hit) throw new CallError(409, "OUTREACH_EXCLUDED", "Dieser Kontakt ist gesperrt (Werbewiderspruch/Bedenken aus dem E-Mail-Outreach).");
}

async function lockLead(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM "SalesLead" WHERE id = ${id} FOR UPDATE`;
}

function attemptView(a: { id: string; phoneNorm: string; expiresAt: Date; salesLeadId: string; reasonText: string; world?: CallWorld | null }) {
  return { attemptId: a.id, phone: a.phoneNorm, phoneDisplay: formatPhoneDE(a.phoneNorm), expiresAt: a.expiresAt.toISOString(), salesLeadId: a.salesLeadId, reasonText: a.reasonText, world: a.world ?? null };
}

export type ConfirmInput = { entryId?: string; taskId?: string; searchedWhere?: "google" | "maps" | "beides"; findingAck?: string };

// ── Befund-Neucheck (ausserhalb jeder Transaktion) ──────────────────────────

/** Pruefzeitpunkt am Ort setzen: nur fuer geprueften Stand + URL, nur vorwaerts (nie zurueck). Ohne updatedAt-Aenderung. */
export async function stampChecked(placeId: string, placeUpdatedAt: Date, url: string, at: Date) {
  await prisma.$executeRaw`
    UPDATE "SalesPlace" SET "siteCheckedAt" = GREATEST(COALESCE("siteCheckedAt", ${at}), ${at})
    WHERE id = ${placeId} AND "updatedAt" = ${placeUpdatedAt} AND COALESCE("websiteOverride", website) = ${url}`;
}

type Recheck =
  | { kind: "fresh" }
  | { kind: "changed"; finding: { id: string; world: CallWorld; reason: string } }
  | { kind: "same"; finding: { id: string; world: CallWorld; reason: string } }
  | { kind: "gone" }
  | { kind: "unknown" };

export type RecheckDeps = { checkSite: (w: string) => Promise<SiteFindings>; now: () => Date };
const defaultRecheck: RecheckDeps = { checkSite: siteChecker(), now: () => new Date() };

async function recheckFinding(findingId: string | null, website: string | null, placeId: string | null, deps: RecheckDeps): Promise<Recheck> {
  const cur = findingId ? await prisma.siteFinding.findUnique({ where: { id: findingId } }) : null;
  const pl = placeId ? await prisma.salesPlace.findUnique({ where: { id: placeId }, select: { updatedAt: true, siteCheckedAt: true } }) : null;
  // "frisch" nur, wenn <= 24 h, gleiche URL, gleicher Ortsstand und kein spaeterer Scan ihn ueberholt hat
  const overtaken = Boolean(pl?.siteCheckedAt && cur && pl.siteCheckedAt.getTime() > cur.checkedAt.getTime());
  // Unbekannter Ortsstand am Befund zaehlt NICHT als passend (dann Neucheck)
  const sameState = !pl || Boolean(cur?.placeUpdatedAt && cur.placeUpdatedAt.getTime() === pl.updatedAt.getTime());
  if (cur && cur.url === (website || "") && deps.now().getTime() - cur.checkedAt.getTime() <= FINDING_MAX_AGE_MS && !overtaken && sameState) return { kind: "fresh" };
  if (!website) return { kind: "gone" };
  const f = await deps.checkSite(website).catch(() => null);
  if (!f || f.verdict === "UNKNOWN") return { kind: "unknown" };
  const w = worldFromFindings(f);
  if (!w) {
    // SEO-Teil unklar (robots nicht lesbar) ist kein Beleg fuer "kein Befund"
    if (f.verdict === "OK" && f.seo?.status === "UNKNOWN") return { kind: "unknown" };
    // Eindeutig ohne Befund: Pruefzeitpunkt festhalten (ueberholt aeltere Treffer)
    if (placeId && pl) await stampChecked(placeId, pl.updatedAt, website, new Date(f.checkedAt));
    return { kind: "gone" };
  }
  // Eindeutiges Ergebnis: Pruefzeitpunkt am Ort festhalten (gleiche Referenz wie der Befund)
  if (placeId && pl) await stampChecked(placeId, pl.updatedAt, website, new Date(f.checkedAt));
  const saved = await prisma.siteFinding.create({
    data: { placeId, url: website.slice(0, 512), world: w.world, reason: w.reason.slice(0, 500), data: f as unknown as Prisma.InputJsonValue, checkedAt: new Date(f.checkedAt), placeUpdatedAt: pl?.updatedAt ?? null },
    select: { id: true, world: true, reason: true },
  });
  const prev = (cur?.data || {}) as { finalUrl?: string; verdict?: string };
  const same = cur && cur.world === w.world && cur.reason === w.reason && cur.url === website && prev.finalUrl === f.finalUrl && prev.verdict === f.verdict;
  return same ? { kind: "same", finding: saved } : { kind: "changed", finding: saved };
}

/** Fachliche Bindung eines Belegs (Vergleich ohne JSON-Reihenfolge, ohne Zeitstempel). */
function bindingKey(e: unknown): string {
  const o = (e || {}) as Record<string, unknown>;
  return [o.kind, o.findingId, o.callbackLogId, o.demoRequestId, o.searchedWhere].map((x) => (x == null ? "" : String(x))).join("|");
}

/** Sperren und Outreach gegen den AKTUELLEN Ort und Lead (unter Sperre gelesen). */
async function blockedNow(
  tx: Prisma.TransactionClient,
  k: { ids: Array<string | null | undefined>; phones: Array<string | null | undefined>; hosts: Array<string | null | undefined>; emails: Array<string | null | undefined> }
) {
  const hosts = [...new Set(k.hosts.filter((x): x is string => Boolean(x)))];
  for (const h of hosts.length ? hosts : [null]) {
    if (await isBlocked(tx, { ids: k.ids, phones: k.phones, websiteHost: h, emails: k.emails })) return true;
  }
  return false;
}

// ── Freigabe ────────────────────────────────────────────────────────────────

/**
 * Bestaetigung "Anlass geprueft, Unternehmen" -> Anrufversuch. Erst danach zeigt das UI den
 * tel:-Link. Pro Eintrag/Wiedervorlage gibt es hoechstens EINEN offenen Versuch mit gleicher
 * Bindung; ein paralleler zweiter Klick bekommt denselben Versuch zurueck.
 */
class RetryConfirm extends Error {}

export async function confirmCall(actor: JwtPayload, input: ConfirmInput, now = new Date(), deps: RecheckDeps = defaultRecheck) {
  for (let i = 0; ; i++) {
    try {
      return await confirmCallOnce(actor, input, now, deps);
    } catch (err) {
      if (err instanceof RetryConfirm && i < 2) continue;
      if (err instanceof RetryConfirm) throw new CallError(409, "BUSY", "Gerade parallel bearbeitet – bitte noch einmal klicken.");
      throw err;
    }
  }
}

type Deferred = { deferred: CallError };
type AttemptRes = { attempt: ReturnType<typeof attemptView> };

function requireSearch(input: ConfirmInput) {
  if (!input.searchedWhere) throw new CallError(400, "SEARCH_REQUIRED", "Bitte bestätigen, wo Sie nach einer Website gesucht haben.");
}

async function confirmCallOnce(actor: JwtPayload, input: ConfirmInput, now: Date, deps: RecheckDeps) {
  requireSeller(actor);
  if (Boolean(input.entryId) === Boolean(input.taskId)) throw new CallError(400, "BAD_INPUT", "Genau ein Eintrag oder eine Wiedervorlage.");
  return input.entryId ? confirmEntry(actor, input, now, deps) : confirmTask(actor, input, now, deps);
}

async function confirmEntry(actor: JwtPayload, input: ConfirmInput, now: Date, deps: RecheckDeps) {
  const pre = await prisma.callListEntry.findUnique({ where: { id: input.entryId! }, include: { batch: { select: { ownerId: true, day: true } } } });
  if (!pre || pre.batch.ownerId !== actor.sub) throw new CallError(404, "NOT_FOUND", "Eintrag nicht gefunden.");
  if (pre.status !== "OPEN") throw new CallError(409, "ENTRY_CLOSED", "Dieser Eintrag ist nicht mehr offen.");
  const isPlace = pre.leadfinderId.startsWith("ov:");
  const place = isPlace ? await prisma.salesPlace.findUnique({ where: { id: pre.leadfinderId } }) : null;
  const legacy = place?.legacyLfIds ?? [];
  const phones = [...new Set([pre.phoneNorm, ...(place?.phones ?? [])])];
  const emails = [...new Set([normalizeEmail(pre.email), ...(place?.emails ?? [])].filter((x): x is string => Boolean(x)))];
  assertNotOutreachExcluded({ ids: [pre.leadfinderId, ...legacy], website: pre.website, emails });

  // Anlass pruefen (vor jeder Transaktion; Netzwerk nie unter Lock)
  if (pre.world === "WEBSITE") requireSearch(input);
  let recheck: Recheck = { kind: "fresh" };
  if (pre.world === "WACHE" || pre.world === "SICHTBAR") {
    recheck = await recheckFinding(pre.findingId, pre.website, place?.id ?? null, deps);
    if (recheck.kind === "unknown") throw new CallError(503, "CHECK_UNCLEAR", "Die Website ließ sich gerade nicht sicher prüfen. Bitte später erneut versuchen.");
    // Sperrquellen nach dem (ggf. langen) Netzwerkabruf erneut lesen
    assertNotOutreachExcluded({ ids: [pre.leadfinderId, ...legacy], website: pre.website, emails });
  }
  const shownAck = input.findingAck;

  const ident: Ident = { ids: [pre.leadfinderId, ...legacy], phones, websiteHost: ownHost(pre.website), emails };
  // Vorhandenen Lead VOR der Transaktion bestimmen, damit sein Lock vor dem Eintrag geholt wird.
  // Lock-Reihenfolge ueberall: Lead -> Eintrag -> Versuch.
  const knownLeadId =
    pre.salesLeadId ??
    (await prisma.salesLead.findFirst({ where: { OR: [...identOr(ident), ...(place ? [{ placeId: place.id }] : [])] as Prisma.SalesLeadWhereInput[] }, select: { id: true } }))?.id ??
    null;

  const res = await prisma.$transaction(async (tx): Promise<AttemptRes | Deferred> => {
    if (knownLeadId) await lockLead(tx, knownLeadId);
    await tx.$queryRaw`SELECT id FROM "CallListEntry" WHERE id = ${pre.id} FOR UPDATE`;
    const entry = await tx.callListEntry.findUniqueOrThrow({ where: { id: pre.id }, include: { batch: { select: { ownerId: true, day: true } } } });
    if (entry.salesLeadId !== pre.salesLeadId || entry.findingId !== pre.findingId) throw new RetryConfirm();
    if (entry.batch.ownerId !== actor.sub) throw new CallError(404, "NOT_FOUND", "Eintrag nicht gefunden.");
    if (entry.status !== "OPEN") throw new CallError(409, "ENTRY_CLOSED", "Dieser Eintrag ist nicht mehr offen.");
    const claim = await tx.companyClaim.findUnique({ where: { key: `lf:${entry.leadfinderId}` } });
    if (!claim || claim.entryId !== entry.id || (claim.expiresAt && claim.expiresAt <= now)) throw new CallError(409, "CLAIM_EXPIRED", "Die Reservierung ist abgelaufen (neuer Tag).");

    // Ort noch aktuell? (Import kann deaktivieren oder Nummer/Website aendern). Zeile bis zum Commit gesperrt.
    let curPhones: string[] = phones;
    if (isPlace) {
      await tx.$queryRaw`SELECT id FROM "SalesPlace" WHERE id = ${entry.leadfinderId} FOR SHARE`;
      const cur = await tx.salesPlace.findUnique({ where: { id: entry.leadfinderId } });
      if (!cur || !cur.active || !cur.phones.includes(entry.phoneNorm) || (effectiveWebsite(cur) || null) !== (entry.website || null) || cur.updatedAt > entry.createdAt) {
        await tx.callListEntry.update({ where: { id: entry.id }, data: { status: "RESEARCHED" } });
        await tx.companyClaim.updateMany({ where: { entryId: entry.id, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }, data: { expiresAt: now } });
        if (cur) {
          // Gesperrt wird nur der veraltete Stand (Entry-Erzeugung); der aktuelle Ort darf wieder in die Auswahl.
          await tx.placeVerdict.upsert({
            where: { placeId: cur.id },
            create: { placeId: cur.id, verdict: "DATA_CHANGED", world: entry.world, byId: actor.sub, dataSeen: entry.createdAt },
            update: { verdict: "DATA_CHANGED", world: entry.world, byId: actor.sub, at: now, dataSeen: entry.createdAt },
          });
        }
        return { deferred: new CallError(409, "PLACE_CHANGED", "Die Daten dieses Betriebs haben sich geändert. Der Eintrag wurde geschlossen; er kommt mit den neuen Daten wieder in die Auswahl.") };
      }
      curPhones = [...new Set([entry.phoneNorm, ...cur.phones])];
      // Neue Schluessel des aktuellen Orts (Zweitnummer, E-Mail, Alt-ID) gegen beide Sperrquellen
      if (await blockedNow(tx, { ids: [cur.id, ...cur.legacyLfIds], phones: cur.phones, hosts: [ownHost(effectiveWebsite(cur))], emails: cur.emails })) {
        await tx.callListEntry.update({ where: { id: entry.id }, data: { status: "BLOCKED" } });
        return { deferred: new CallError(409, "BLOCKED", "Dieser Betrieb steht auf der Sperrliste.") };
      }
      assertNotOutreachExcluded({ ids: [cur.id, ...cur.legacyLfIds], website: effectiveWebsite(cur), emails: cur.emails });
    }

    // Befund: weg / geaendert / Bestaetigung
    if (entry.world === "WACHE" || entry.world === "SICHTBAR") {
      if (recheck.kind === "gone") {
        await tx.callListEntry.update({ where: { id: entry.id }, data: { status: "RESEARCHED" } });
        if (place) {
          await tx.placeVerdict.upsert({
            where: { placeId: place.id },
            create: { placeId: place.id, verdict: "NO_FINDING", world: entry.world, website: entry.website, byId: actor.sub },
            update: { verdict: "NO_FINDING", world: entry.world, website: entry.website, byId: actor.sub, at: now },
          });
        }
        return { deferred: new CallError(409, "FINDING_GONE", "Der Befund ist nicht mehr vorhanden – kein Anlass für einen Anruf. Eintrag geschlossen.") };
      }
      if (recheck.kind === "changed" || recheck.kind === "same") {
        const oldId = entry.findingId;
        await tx.callListEntry.update({
          where: { id: entry.id },
          data: { findingId: recheck.finding.id, world: recheck.finding.world, reasonText: recheck.finding.reason, tier: recheck.finding.world === "SICHTBAR" ? "C" : entry.tier },
        });
        // Nur ein unveraenderter Befund, dessen bisherige ID der Verkaeufer bestaetigt hat, gilt als bestaetigt.
        if (recheck.kind === "changed" || !shownAck || shownAck !== oldId) {
          return { deferred: new CallError(409, recheck.kind === "changed" ? "FINDING_CHANGED" : "FINDING_ACK_REQUIRED", recheck.kind === "changed" ? "Der Befund hat sich geändert. Bitte den neuen Anlass lesen und erneut bestätigen." : "Bitte den aktuellen Befund bestätigen.", { finding: recheck.finding }) };
        }
        entry.findingId = recheck.finding.id;
        entry.world = recheck.finding.world;
        entry.reasonText = recheck.finding.reason;
        input = { ...input, findingAck: recheck.finding.id };
      }
      if (!input.findingAck || input.findingAck !== entry.findingId) {
        const f = entry.findingId ? await tx.siteFinding.findUnique({ where: { id: entry.findingId }, select: { id: true, world: true, reason: true } }) : null;
        return { deferred: new CallError(409, "FINDING_ACK_REQUIRED", "Bitte den aktuellen Befund bestätigen.", { finding: f }) };
      }
    }

    if (await isBlocked(tx, ident)) {
      // Markierung muss committen -> Fehler erst nach der Transaktion werfen.
      await tx.callListEntry.update({ where: { id: entry.id }, data: { status: "BLOCKED" } });
      return { deferred: new CallError(409, "BLOCKED", "Diese Nummer steht auf der Sperrliste.") };
    }

    const evidence: Prisma.InputJsonValue =
      entry.world === "WEBSITE"
        ? { kind: "website_search", searchedWhere: input.searchedWhere!, searchedAt: now.toISOString() }
        : entry.world
          ? { kind: "finding", findingId: entry.findingId, reason: entry.reasonText }
          : { kind: "legacy", tier: entry.tier };

    // Lead anlegen bzw. verknuepfen – VOR dem Anruf, damit kein Doppelanruf entsteht.
    let leadId = entry.salesLeadId;
    if (!leadId) {
      const existing = await tx.salesLead.findFirst({
        where: { OR: [...identOr(ident), ...(place ? [{ placeId: place.id }] : [])] as Prisma.SalesLeadWhereInput[] },
        select: { id: true, ownerId: true, status: true },
      });
      if (existing && existing.id !== knownLeadId) throw new RetryConfirm();
      if (existing) {
        if (existing.ownerId !== actor.sub || existing.status === "WON" || existing.status === "LOST") {
          await tx.callListEntry.update({ where: { id: entry.id }, data: { status: "BLOCKED" } });
          return { deferred: new CallError(409, "LEAD_TAKEN", "Dieser Kontakt ist bereits vergeben oder abgeschlossen.") };
        }
        const ex = await tx.salesLead.findUniqueOrThrow({ where: { id: existing.id }, select: { placeId: true, websiteHost: true } });
        if (isPlace && ((ex.placeId && ex.placeId !== entry.leadfinderId) || (entry.world !== "WEBSITE" && ex.websiteHost && ex.websiteHost !== ownHost(entry.website)))) {
          return { deferred: new CallError(409, "LEAD_CONFLICT", "Unter „Meine Leads“ gibt es schon einen Lead mit dieser Nummer, aber anderem Betrieb oder anderer Website. Bitte dort prüfen.") };
        }
        leadId = existing.id;
        if (isPlace) {
          await tx.salesLead.updateMany({
            where: { id: existing.id, placeId: null },
            data: { placeId: entry.leadfinderId, world: entry.world, originEvidence: entry.world ? ({ ...(evidence as object), entryId: entry.id } as Prisma.InputJsonValue) : undefined },
          });
        }
      } else {
        const emailNorm = normalizeEmail(entry.email);
        const lead = await tx.salesLead.create({
          data: {
            ownerId: actor.sub,
            companyName: entry.companyName,
            phone: formatPhoneDE(entry.phoneNorm),
            phoneNorm: entry.phoneNorm,
            website: entry.website,
            websiteHost: ownHost(entry.website),
            email: entry.email,
            emailNorm,
            leadfinderId: entry.leadfinderId,
            placeId: isPlace ? entry.leadfinderId : null,
            world: entry.world,
            originEvidence: entry.world ? ({ ...(evidence as object), entryId: entry.id } as Prisma.InputJsonValue) : undefined,
            notes: `Aus Anrufliste (${entry.world ?? entry.tier}): ${entry.reasonText}`,
          },
          select: { id: true },
        });
        leadId = lead.id;
      }
      await tx.callListEntry.update({ where: { id: entry.id }, data: { salesLeadId: leadId } });
    }
    await lockLead(tx, leadId);
    const lead = await tx.salesLead.findUniqueOrThrow({ where: { id: leadId }, select: { status: true, ownerId: true, phoneNorm: true, websiteHost: true, emailNorm: true, leadfinderId: true } });
    if (lead.ownerId !== actor.sub || lead.status === "WON" || lead.status === "LOST") {
      await tx.callListEntry.update({ where: { id: entry.id }, data: { status: "BLOCKED" } });
      return { deferred: new CallError(409, "LEAD_TAKEN", "Dieser Kontakt ist bereits vergeben oder abgeschlossen.") };
    }
    // Anlass gegen die Website am Lead pruefen (der Verkaeufer kann sie unter „Meine Leads“ ergaenzt haben)
    const leadSite = await tx.salesLead.findUniqueOrThrow({ where: { id: leadId }, select: { website: true } });
    if (entry.world === "WEBSITE" && ownHost(leadSite.website)) {
      await tx.callListEntry.update({ where: { id: entry.id }, data: { status: "RESEARCHED" } });
      return { deferred: new CallError(409, "HAS_WEBSITE_NOW", "Am Lead ist eine eigene Website eingetragen – kein Anlass „keine Website“. Eintrag geschlossen.") };
    }
    if ((entry.world === "WACHE" || entry.world === "SICHTBAR") && leadSite.website && (safeHref(leadSite.website) || null) !== (safeHref(entry.website) || null)) {
      return { deferred: new CallError(409, "LEAD_CONFLICT", "Am Lead steht eine andere Website als im Befund. Bitte unter „Meine Leads“ prüfen.") };
    }
    // Gewaehlt wird die aktuelle Lead-Nummer; sie muss (bei Overture-Orten) noch zum Ort gehoeren.
    if (!lead.phoneNorm) return { deferred: new CallError(409, "NO_PHONE", "Am Lead steht keine gültige Telefonnummer. Bitte unter „Meine Leads“ korrigieren.") };
    const callPhone = lead.phoneNorm;
    if (isPlace && !curPhones.includes(callPhone)) {
      return { deferred: new CallError(409, "PHONE_MISMATCH", "Die Nummer am Lead gehört laut Datenbestand nicht zu diesem Betrieb. Bitte unter „Meine Leads“ prüfen.") };
    }
    // Schluessel des verknuepften Leads immer pruefen (Host/E-Mail koennen inzwischen gesperrt sein)
    if (await isBlocked(tx, { phones: [callPhone], ids: [lead.leadfinderId], websiteHost: lead.websiteHost, emails: [lead.emailNorm] })) {
      await tx.callListEntry.update({ where: { id: entry.id }, data: { status: "BLOCKED" } });
      return { deferred: new CallError(409, "BLOCKED", "Diese Nummer steht auf der Sperrliste.") };
    }
    assertNotOutreachExcluded({ ids: [lead.leadfinderId], website: lead.websiteHost, emails: [lead.emailNorm] });
    // Offener Versuch nur mit identischer Bindung wiederverwenden
    const open = await tx.callAttempt.findFirst({
      where: { entryId: entry.id, log: null, expiresAt: { gt: now }, phoneNorm: callPhone, world: entry.world, findingId: entry.findingId, website: entry.website },
      orderBy: { confirmedAt: "desc" },
    });
    if (open && bindingKey(open.evidence) === bindingKey(evidence)) return { attempt: attemptView(open) };

    const attempt = await tx.callAttempt.create({
      data: {
        ownerId: actor.sub,
        salesLeadId: leadId,
        entryId: entry.id,
        phoneNorm: callPhone,
        reasonText: entry.reasonText,
        world: entry.world,
        placeId: isPlace ? entry.leadfinderId : null,
        website: entry.website,
        findingId: entry.findingId,
        evidence,
        confirmedText: CONFIRM_TEXT,
        confirmedAt: now,
        expiresAt: new Date(now.getTime() + ATTEMPT_TTL_MS),
      },
    });
    return { attempt: attemptView(attempt) };
  }).catch((err) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new CallError(409, "LEAD_TAKEN", "Dieser Kontakt wurde gerade von jemand anderem übernommen.");
    }
    throw err;
  });
  if ("deferred" in res) throw res.deferred;
  return res.attempt;
}

async function confirmTask(actor: JwtPayload, input: ConfirmInput, now: Date, deps: RecheckDeps) {
  const preTask = await prisma.callTask.findUnique({ where: { id: input.taskId! }, include: { salesLead: true } });
  if (!preTask || preTask.ownerId !== actor.sub) throw new CallError(404, "NOT_FOUND", "Wiedervorlage nicht gefunden.");
  const L = preTask.salesLead;
  const place = L.placeId ? await prisma.salesPlace.findUnique({ where: { id: L.placeId } }) : null;
  const legacy = place?.legacyLfIds ?? [];
  const emails = [...new Set([L.emailNorm, ...(place?.emails ?? [])].filter((x): x is string => Boolean(x)))];
  assertNotOutreachExcluded({ ids: [L.leadfinderId, L.placeId, ...legacy], website: L.website, emails });

  const origin = (L.originEvidence || {}) as { kind?: string; findingId?: string | null };
  const isCallback = preTask.kind === "CALLBACK" && Boolean(preTask.callbackLogId);
  // Altleads ohne Welt: bisheriges Verhalten. Welt-Leads: Rueckruf nur mit gebundener Zusage, sonst Anlass neu belegen.
  const worldRule = L.world && !isCallback ? L.world : null;
  if (worldRule === "WEBSITE") requireSearch(input);
  let recheck: Recheck = { kind: "fresh" };
  if (worldRule === "WACHE" || worldRule === "SICHTBAR") {
    recheck = await recheckFinding(origin.findingId ?? null, L.website, L.placeId, deps);
    if (recheck.kind === "unknown") throw new CallError(503, "CHECK_UNCLEAR", "Die Website ließ sich gerade nicht sicher prüfen. Bitte später erneut versuchen.");
    assertNotOutreachExcluded({ ids: [L.leadfinderId, L.placeId, ...legacy], website: L.website, emails });
  }
  const shownAck = input.findingAck;

  const res = await prisma.$transaction(async (tx): Promise<AttemptRes | Deferred> => {
    await lockLead(tx, preTask.salesLeadId);
    const task = await tx.callTask.findUniqueOrThrow({ where: { id: preTask.id } });
    const lead = await tx.salesLead.findUniqueOrThrow({ where: { id: task.salesLeadId } });
    if (task.ownerId !== actor.sub || lead.ownerId !== actor.sub) throw new CallError(404, "NOT_FOUND", "Wiedervorlage nicht gefunden.");
    if (task.state !== "OPEN") throw new CallError(409, "TASK_CLOSED", "Diese Wiedervorlage ist erledigt.");
    if (task.nextAttemptAt.getTime() > now.getTime() + 15 * 60_000) throw new CallError(409, "TASK_NOT_DUE", "Diese Wiedervorlage ist noch nicht fällig.");
    if (lead.status === "WON" || lead.status === "LOST") throw new CallError(409, "LEAD_CLOSED", "Lead ist abgeschlossen.");
    if (!lead.phoneNorm) throw new CallError(409, "NO_PHONE", "Keine gültige Telefonnummer am Lead.");
    // Bindung seit dem Vorab-Lesen unveraendert?
    if (lead.website !== L.website || lead.phoneNorm !== L.phoneNorm || JSON.stringify(lead.originEvidence) !== JSON.stringify(L.originEvidence) || task.kind !== preTask.kind || task.callbackLogId !== preTask.callbackLogId) {
      throw new RetryConfirm();
    }
    if (await isBlocked(tx, { ids: [lead.leadfinderId, lead.placeId, ...legacy], phones: [lead.phoneNorm, ...(place?.phones ?? [])], websiteHost: lead.websiteHost, emails })) {
      await tx.callTask.update({ where: { id: task.id }, data: { state: "CANCELLED" } });
      return { deferred: new CallError(409, "BLOCKED", "Diese Nummer steht auf der Sperrliste.") };
    }

    // Sperren gegen den AKTUELLEN Ort fuer jeden Zweig (Rueckruf/Demo ersetzen nur den Anlass, nicht die Sperre)
    if (lead.placeId) {
      await tx.$queryRaw`SELECT id FROM "SalesPlace" WHERE id = ${lead.placeId} FOR SHARE`;
      const cp = await tx.salesPlace.findUnique({ where: { id: lead.placeId } });
      if (cp) {
        const cs = effectiveWebsite(cp);
        if (await blockedNow(tx, { ids: [cp.id, ...cp.legacyLfIds, lead.leadfinderId], phones: [...cp.phones, lead.phoneNorm], hosts: [ownHost(cs), lead.websiteHost], emails: [...cp.emails, lead.emailNorm] })) {
          await tx.callTask.update({ where: { id: task.id }, data: { state: "CANCELLED" } });
          return { deferred: new CallError(409, "BLOCKED", "Dieser Betrieb steht auf der Sperrliste.") };
        }
        assertNotOutreachExcluded({ ids: [cp.id, ...cp.legacyLfIds, lead.leadfinderId], website: cs, emails: [...cp.emails, lead.emailNorm] });
      }
    }
    let evidence: Prisma.InputJsonValue = { kind: "legacy_task", taskKind: task.kind };
    let findingId: string | null = null;
    let reasonText = task.kind === "CALLBACK" ? (task.callbackLogId?.startsWith("demo:") ? "Nachfassen nach Demo-Versand" : "Vereinbarter Rückruf") : `Erneuter Versuch (${task.failedAttempts + 1}. Anlauf)`;
    if (isCallback) {
      const ref = task.callbackLogId!;
      let okRef = false;
      if (ref.startsWith("demo:")) {
        const d = await tx.demoRequest.findUnique({ where: { id: ref.slice(5) }, select: { salesLeadId: true, state: true } });
        okRef = Boolean(d && d.salesLeadId === lead.id && d.state === "SENT");
        evidence = { kind: "demo_followup", demoRequestId: ref.slice(5) };
      } else {
        const cb = await tx.callLog.findUnique({ where: { id: ref }, select: { id: true, salesLeadId: true, outcome: true } });
        okRef = Boolean(cb && cb.salesLeadId === lead.id && cb.outcome === "CALLBACK");
        evidence = { kind: "callback", callbackLogId: ref };
      }
      if (!okRef || task.callbackPhone !== lead.phoneNorm) {
        return { deferred: new CallError(409, "CALLBACK_MISMATCH", "Die Rückrufvereinbarung passt nicht zur aktuellen Nummer. Bitte unter „Meine Leads“ prüfen.") };
      }
    } else if (worldRule) {
      if (L.placeId) {
        await tx.$queryRaw`SELECT id FROM "SalesPlace" WHERE id = ${L.placeId} FOR SHARE`;
        const cur = await tx.salesPlace.findUnique({ where: { id: L.placeId } });
        if (!cur || !cur.active) {
          await tx.callTask.update({ where: { id: task.id }, data: { state: "CANCELLED" } });
          return { deferred: new CallError(409, "PLACE_GONE", "Der Betrieb ist im Datenbestand nicht mehr aktiv. Wiedervorlage beendet.") };
        }
        if (!cur.phones.includes(lead.phoneNorm)) {
          return { deferred: new CallError(409, "PHONE_MISMATCH", "Die Nummer am Lead gehört laut Datenbestand nicht mehr zu diesem Betrieb. Bitte unter „Meine Leads“ prüfen.") };
        }
        const placeSite = effectiveWebsite(cur);
        if (worldRule === "WEBSITE" && ownHost(placeSite)) {
          await tx.callTask.update({ where: { id: task.id }, data: { state: "CANCELLED" } });
          return { deferred: new CallError(409, "HAS_WEBSITE_NOW", "Für diesen Betrieb ist inzwischen eine eigene Website bekannt – kein Anlass mehr. Wiedervorlage beendet.") };
        }
        if (worldRule === "WEBSITE" && ownHost(lead.website)) {
          await tx.callTask.update({ where: { id: task.id }, data: { state: "CANCELLED" } });
          return { deferred: new CallError(409, "HAS_WEBSITE_NOW", "Am Lead ist inzwischen eine eigene Website eingetragen – kein Anlass mehr. Wiedervorlage beendet.") };
        }
        if (await blockedNow(tx, { ids: [cur.id, ...cur.legacyLfIds], phones: cur.phones, hosts: [ownHost(placeSite), lead.websiteHost], emails: cur.emails })) {
          await tx.callTask.update({ where: { id: task.id }, data: { state: "CANCELLED" } });
          return { deferred: new CallError(409, "BLOCKED", "Dieser Betrieb steht auf der Sperrliste.") };
        }
        assertNotOutreachExcluded({ ids: [cur.id, ...cur.legacyLfIds, lead.leadfinderId], website: placeSite, emails: [...cur.emails, lead.emailNorm] });
        if (worldRule !== "WEBSITE" && (safeHref(placeSite) || null) !== (safeHref(lead.website) || null)) {
          return { deferred: new CallError(409, "PLACE_CHANGED", "Die Website im Datenbestand weicht von der am Lead ab. Bitte unter „Meine Leads“ prüfen.") };
        }
      } else if (worldRule === "WEBSITE" && ownHost(lead.website)) {
        await tx.callTask.update({ where: { id: task.id }, data: { state: "CANCELLED" } });
        return { deferred: new CallError(409, "HAS_WEBSITE_NOW", "Am Lead ist inzwischen eine eigene Website eingetragen – kein Anlass mehr. Wiedervorlage beendet.") };
      }
      if (worldRule === "WEBSITE") {
        evidence = { kind: "website_search", searchedWhere: input.searchedWhere!, searchedAt: now.toISOString() };
        reasonText = `Erneuter Versuch (${task.failedAttempts + 1}. Anlauf): keine eigene Website gefunden (${input.searchedWhere}).`;
      } else {
        if (recheck.kind === "gone") {
          await tx.callTask.update({ where: { id: task.id }, data: { state: "CANCELLED" } });
          return { deferred: new CallError(409, "FINDING_GONE", "Der Befund ist nicht mehr vorhanden – kein Anlass für einen weiteren Anruf. Wiedervorlage beendet.") };
        }
        let fid = origin.findingId ?? null;
        if (recheck.kind === "changed" || recheck.kind === "same") {
          const oldId = fid;
          fid = recheck.finding.id;
          await tx.salesLead.update({ where: { id: lead.id }, data: { originEvidence: { ...(origin as object), findingId: fid, reason: recheck.finding.reason } as Prisma.InputJsonValue, world: recheck.finding.world } });
          if (recheck.kind === "changed" || !shownAck || shownAck !== oldId) {
            return { deferred: new CallError(409, recheck.kind === "changed" ? "FINDING_CHANGED" : "FINDING_ACK_REQUIRED", recheck.kind === "changed" ? "Der Befund hat sich geändert. Bitte den neuen Anlass lesen und erneut bestätigen." : "Bitte den aktuellen Befund bestätigen.", { finding: recheck.finding }) };
          }
          input = { ...input, findingAck: fid };
        }
        if (!fid || input.findingAck !== fid) {
          const f = fid ? await tx.siteFinding.findUnique({ where: { id: fid }, select: { id: true, world: true, reason: true } }) : null;
          return { deferred: new CallError(409, "FINDING_ACK_REQUIRED", "Bitte den aktuellen Befund bestätigen.", { finding: f }) };
        }
        const f = await tx.siteFinding.findUnique({ where: { id: fid }, select: { reason: true } });
        findingId = fid;
        evidence = { kind: "finding", findingId: fid, reason: f?.reason ?? null };
        reasonText = `Erneuter Versuch (${task.failedAttempts + 1}. Anlauf): ${f?.reason ?? ""}`.slice(0, 500);
      }
    }

    // Lead-Schluessel unter Lock: Sperren und Outreach (auch Altleads ohne Ort)
    assertNotOutreachExcluded({ ids: [lead.leadfinderId, lead.placeId], website: lead.website, emails: [lead.emailNorm] });
    const open = await tx.callAttempt.findFirst({ where: { taskId: task.id, log: null, expiresAt: { gt: now }, phoneNorm: lead.phoneNorm, findingId, website: lead.website, world: lead.world, placeId: lead.placeId }, orderBy: { confirmedAt: "desc" } });
    if (open && bindingKey(open.evidence) === bindingKey(evidence)) return { attempt: attemptView(open) };
    const attempt = await tx.callAttempt.create({
      data: {
        ownerId: actor.sub,
        salesLeadId: lead.id,
        taskId: task.id,
        phoneNorm: lead.phoneNorm,
        reasonText,
        world: lead.world,
        placeId: lead.placeId,
        website: lead.website,
        findingId,
        evidence,
        confirmedText: CONFIRM_TEXT,
        confirmedAt: now,
        expiresAt: new Date(now.getTime() + ATTEMPT_TTL_MS),
      },
    });
    return { attempt: attemptView(attempt) };
  });
  if ("deferred" in res) throw res.deferred;
  return res.attempt;
}

// ── Recherche-Abschluss ohne Anruf ──────────────────────────────────────────

export const RESEARCH_RESULTS = ["HAS_WEBSITE", "NOT_FOUND", "CLOSED", "PRIVATE"] as const;
export type ResearchResult = (typeof RESEARCH_RESULTS)[number];

/** Eintrag ohne Anruf schliessen (Recherche ergab: Website vorhanden / nicht auffindbar / geschlossen / privat). */
export async function researchEntry(actor: JwtPayload, input: { entryId: string; result: ResearchResult; website?: string }, now = new Date()) {
  requireSeller(actor);
  let website: string | null = null;
  if (input.result === "HAS_WEBSITE") {
    website = safeHref(input.website);
    if (!website || !ownHost(website)) throw new CallError(400, "BAD_WEBSITE", "Bitte die eigene Website des Betriebs angeben (keine Plattform wie Facebook oder Gelbe Seiten).");
  }
  const res = await prisma.$transaction(async (tx): Promise<{ ok: true } | Deferred> => {
    await tx.$queryRaw`SELECT id FROM "CallListEntry" WHERE id = ${input.entryId} FOR UPDATE`;
    const entry = await tx.callListEntry.findUnique({ where: { id: input.entryId }, include: { batch: { select: { ownerId: true } } } });
    if (!entry || entry.batch.ownerId !== actor.sub) throw new CallError(404, "NOT_FOUND", "Eintrag nicht gefunden.");
    if (entry.status !== "OPEN") throw new CallError(409, "ENTRY_CLOSED", "Dieser Eintrag ist nicht mehr offen.");
    const claim = await tx.companyClaim.findUnique({ where: { key: `lf:${entry.leadfinderId}` } });
    if (!claim || claim.entryId !== entry.id || (claim.expiresAt && claim.expiresAt <= now)) throw new CallError(409, "CLAIM_EXPIRED", "Die Reservierung ist abgelaufen (neuer Tag).");
    const open = await tx.callAttempt.findFirst({ where: { entryId: entry.id, log: null, expiresAt: { gt: now } }, select: { id: true } });
    if (open) throw new CallError(409, "ATTEMPT_OPEN", "Für diesen Eintrag ist ein Anruf freigegeben. Bitte zuerst protokollieren.");
    if (!entry.leadfinderId.startsWith("ov:")) throw new CallError(409, "LEGACY_ENTRY", "Für Einträge aus der alten Liste bitte das Gesprächsprotokoll nutzen.");
    // Reservierung endet mit dem heutigen Berliner Tag (auch bei festgehaltenen Listen), egal wie es ausgeht
    const end = endOfBerlinDay(berlinDay(now));
    await tx.companyClaim.updateMany({ where: { entryId: entry.id, OR: [{ expiresAt: null }, { expiresAt: { gt: end } }] }, data: { expiresAt: end } });
    await tx.$queryRaw`SELECT id FROM "SalesPlace" WHERE id = ${entry.leadfinderId} FOR UPDATE`;
    const cur = await tx.salesPlace.findUnique({ where: { id: entry.leadfinderId } });
    if (!cur || !cur.active || !cur.phones.includes(entry.phoneNorm) || (effectiveWebsite(cur) || null) !== (entry.website || null) || cur.updatedAt > entry.createdAt) {
      await tx.callListEntry.update({ where: { id: entry.id }, data: { status: "RESEARCHED" } });
      return { deferred: new CallError(409, "PLACE_CHANGED", "Die Daten dieses Betriebs haben sich inzwischen geändert. Der Eintrag wurde ohne Urteil geschlossen.") };
    }

    await tx.callListEntry.update({ where: { id: entry.id }, data: { status: "RESEARCHED" } });
    await tx.placeVerdict.upsert({
      where: { placeId: entry.leadfinderId },
      create: { placeId: entry.leadfinderId, verdict: input.result, world: entry.world, website, byId: actor.sub },
      update: { verdict: input.result, world: entry.world, website, byId: actor.sub, at: now, dataSeen: null },
    });
    if (input.result === "HAS_WEBSITE") {
      await tx.salesPlace.updateMany({ where: { id: entry.leadfinderId }, data: { websiteOverride: website } });
    }
    return { ok: true };
  });
  if ("deferred" in res) throw res.deferred;
  return res;
}

// ── Protokoll ───────────────────────────────────────────────────────────────

/** Protokoll zu einem Anrufversuch. Gleicher Versuch zweimal -> erstes Protokoll zurueck. */
export async function logCall(actor: JwtPayload, input: CallLogInput, now = new Date()) {
  requireSeller(actor);
  const result = await logCallTx(actor, input, now);
  if (result.demoRequestId && result.demoCreated) await notifyDemoRequested(result.demoRequestId);
  if (result.appointmentLogId) await notifyAppointment(result.appointmentLogId);
  return { logId: result.logId, duplicate: result.duplicate, demoRequestId: result.demoRequestId };
}

type LogResult = { logId: string; duplicate: boolean; demoRequestId?: string; demoCreated?: boolean; appointmentLogId?: string };

async function logCallTx(actor: JwtPayload, input: CallLogInput, now: Date): Promise<LogResult> {
  // Lock-Reihenfolge ueberall: Lead -> Attempt (wie im Lead-PATCH), sonst Deadlock.
  const peek = await prisma.callAttempt.findUnique({ where: { id: input.attemptId }, select: { ownerId: true, salesLeadId: true } });
  if (!peek || peek.ownerId !== actor.sub) throw new CallError(404, "NOT_FOUND", "Anrufversuch nicht gefunden.");
  return prisma.$transaction(async (tx) => {
    await lockLead(tx, peek.salesLeadId);
    await tx.$queryRaw`SELECT id FROM "CallAttempt" WHERE id = ${input.attemptId} FOR UPDATE`;
    const attempt = await tx.callAttempt.findUnique({ where: { id: input.attemptId }, include: { log: { select: { id: true } } } });
    if (!attempt || attempt.ownerId !== actor.sub || attempt.salesLeadId !== peek.salesLeadId) throw new CallError(404, "NOT_FOUND", "Anrufversuch nicht gefunden.");
    if (attempt.log) return { logId: attempt.log.id, duplicate: true };
    if (attempt.expiresAt <= now) throw new CallError(410, "ATTEMPT_EXPIRED", "Der Anrufversuch ist abgelaufen. Bitte neu bestätigen und protokollieren.");

    // Website-Demo nur in der Website-Welt bzw. bei Altversuchen (Wache/Sichtbarkeit -> Termin)
    if (input.outcome === "DEMO_BOOKED" && (attempt.world === "WACHE" || attempt.world === "SICHTBAR")) {
      throw new CallError(400, "DEMO_NOT_IN_WORLD", "Für Wache/Sichtbarkeit bitte „Termin vereinbart“ wählen.");
    }
    // Terminart muss zur Welt des Anrufs passen (Altversuche ohne Welt: kein Termin-Ergebnis)
    if (input.outcome === "APPOINTMENT_BOOKED") {
      const allowed = attempt.world ? APPOINTMENTS_BY_WORLD[attempt.world] : [];
      if (!input.appointmentType || !allowed.includes(input.appointmentType as AppointmentType)) {
        throw new CallError(400, "APPOINTMENT_TYPE", "Diese Terminart passt nicht zu diesem Anruf. Für eine Website-Demo bitte „Demo gewünscht“ wählen.");
      }
    }

    const lead = await tx.salesLead.findUniqueOrThrow({ where: { id: attempt.salesLeadId } });
    if (lead.ownerId !== actor.sub) throw new CallError(404, "NOT_FOUND", "Anrufversuch nicht gefunden.");
    // Fuer Sperren zaehlen Lead UND die Bindung des Versuchs (Ort, Website zum Zeitpunkt der Freigabe)
    const placeIds = [...new Set([lead.placeId, attempt.placeId].filter((x): x is string => Boolean(x)))];
    const places = placeIds.length ? await tx.salesPlace.findMany({ where: { id: { in: placeIds } }, select: { phones: true, emails: true, legacyLfIds: true, website: true, websiteOverride: true } }) : [];
    const place = places.length
      ? { phones: places.flatMap((p) => p.phones), emails: places.flatMap((p) => p.emails), legacyLfIds: places.flatMap((p) => p.legacyLfIds), hosts: places.map((p) => ownHost(effectiveWebsite(p))) }
      : null;
    const task = await tx.callTask.findUnique({ where: { salesLeadId: lead.id } });
    // Wiedervorlage seit der Freigabe neu terminiert/gebunden oder ein neuerer Versuch existiert?
    // Dann nur protokollieren (gilt fuer Eintrags- und Wiedervorlage-Versuche).
    const newer = await tx.callAttempt.findFirst({ where: { salesLeadId: lead.id, confirmedAt: { gt: attempt.confirmedAt }, NOT: { id: attempt.id } }, select: { id: true } });
    const taskStale = Boolean(newer) || Boolean(task && task.updatedAt > attempt.confirmedAt);
    const blocked =
      (await isBlocked(tx, { ids: [lead.leadfinderId, lead.placeId, ...(place?.legacyLfIds ?? [])], phones: [lead.phoneNorm, ...(place?.phones ?? [])], websiteHost: lead.websiteHost, emails: [lead.emailNorm, ...(place?.emails ?? [])] })) ||
      (await isBlocked(tx, { phones: [attempt.phoneNorm] }));
    const taskState: TaskState = task ? { state: task.state, kind: task.kind, failedAttempts: task.failedAttempts } : null;
    const cbAt = input.callbackAt;
    const fx = planLogEffects({ ...input, callbackAt: cbAt }, { leadStatus: lead.status, task: taskState, blocked }, now);
    const leadClosed = lead.status === "WON" || lead.status === "LOST";
    const appointmentEffective = input.outcome === "APPOINTMENT_BOOKED" && !fx.block && !blocked && !leadClosed;

    const log = await tx.callLog.create({
      data: {
        attemptId: attempt.id,
        ownerId: actor.sub,
        salesLeadId: lead.id,
        reached: input.reached,
        contactName: input.contactName,
        contactRole: input.contactRole,
        isDecisionMaker: input.isDecisionMaker,
        outcome: input.outcome,
        callbackAt: input.callbackAt,
        demoAt: input.demoAt,
        painPoint: input.painPoint,
        websiteSituation: input.websiteSituation,
        budgetRange: input.budgetRange,
        objection: input.objection,
        objectionText: input.objectionText,
        notes: input.notes,
        newWebsite: input.newWebsite,
        appointmentAt: appointmentEffective ? input.appointmentLocal : undefined,
        appointmentType: appointmentEffective ? input.appointmentType : undefined,
        crossSellInterest: input.crossSellInterest ?? [],
        hardParts: input.hardParts ?? [],
      },
      select: { id: true },
    });

    // Lead: Status nur aufwaerts (Bedingung auf alten Status), Kontaktperson uebernehmen.
    const leadData: Prisma.SalesLeadUpdateManyMutationInput = {};
    if (fx.leadStatus && (input.outcome !== "APPOINTMENT_BOOKED" || appointmentEffective)) leadData.status = fx.leadStatus;
    if (!leadClosed && input.contactName && !lead.contactName) leadData.contactName = input.contactName;
    if (Object.keys(leadData).length) {
      await tx.salesLead.updateMany({ where: { id: lead.id, status: lead.status }, data: leadData });
    }
    if (!leadClosed && fx.newWebsiteHost && fx.newWebsiteHost !== lead.websiteHost) {
      const clash = await tx.salesLead.findFirst({ where: { websiteHost: fx.newWebsiteHost, NOT: { id: lead.id } }, select: { id: true } });
      if (!clash) await tx.salesLead.update({ where: { id: lead.id }, data: { website: input.newWebsite, websiteHost: fx.newWebsiteHost } });
    }

    // Wiedervorlage (vereinbarter Rueckruf bindet Log + Nummer)
    if (taskStale && !fx.block) {
      // nichts: die aktuelle Wiedervorlage gehoert zu einer neueren Vereinbarung
    } else if (fx.task.action === "upsert") {
      const cb = fx.task.kind === "CALLBACK" ? { callbackLogId: log.id, callbackPhone: attempt.phoneNorm } : { callbackLogId: null, callbackPhone: null };
      await tx.callTask.upsert({
        where: { salesLeadId: lead.id },
        create: { salesLeadId: lead.id, ownerId: actor.sub, kind: fx.task.kind, nextAttemptAt: fx.task.nextAttemptAt, failedAttempts: fx.task.failedAttempts, state: "OPEN", ...cb },
        update: { kind: fx.task.kind, nextAttemptAt: fx.task.nextAttemptAt, failedAttempts: fx.task.failedAttempts, state: "OPEN", ...cb },
      });
    } else if (fx.task.action === "close") {
      if (task) await tx.callTask.update({ where: { id: task.id }, data: { state: fx.task.state, ...(fx.task.failedAttempts != null ? { failedAttempts: fx.task.failedAttempts } : {}) } });
      else if (fx.task.state === "DONE" && fx.task.failedAttempts != null) {
        await tx.callTask.create({ data: { salesLeadId: lead.id, ownerId: actor.sub, kind: "RETRY", nextAttemptAt: now, failedAttempts: fx.task.failedAttempts, state: "DONE" } });
      }
    }

    // Werbewiderspruch: zentrale Sperre ueber ALLE bekannten Schluessel (gilt auch fuer E-Mail-Outreach).
    if (fx.block) {
      const phones = [...new Set([attempt.phoneNorm, lead.phoneNorm, ...(place?.phones ?? [])].filter((x): x is string => Boolean(x)))];
      const emails = [...new Set([lead.emailNorm, ...(place?.emails ?? [])].filter((x): x is string => Boolean(x)))];
      const ids = [...new Set([lead.leadfinderId, lead.placeId, attempt.placeId, ...(place?.legacyLfIds ?? [])].filter((x): x is string => Boolean(x)))];
      const hosts = [...new Set([lead.websiteHost, ownHost(attempt.website), ...(place?.hosts ?? [])].filter((x): x is string => Boolean(x)))];
      await writeBlock(tx, { phones, emails, ids, websiteHosts: hosts, companyName: lead.companyName, byId: actor.sub });
      await tx.callListEntry.updateMany({ where: { phoneNorm: { in: phones }, status: "OPEN" }, data: { status: "BLOCKED" } });
    }

    // Demo vereinbart -> Anfrage an Fabian (nicht bei gesperrtem oder abgeschlossenem Lead).
    let demo: { id: string; created: boolean } | undefined;
    if (input.outcome === "DEMO_BOOKED" && !fx.block && !blocked && !leadClosed && input.demoEmail && input.demoBriefing) {
      const emailNorm = normalizeEmail(input.demoEmail);
      if (!lead.email && emailNorm) {
        const clash = await tx.salesLead.findFirst({ where: { emailNorm, NOT: { id: lead.id } }, select: { id: true } });
        if (!clash) await tx.salesLead.update({ where: { id: lead.id }, data: { email: input.demoEmail, emailNorm } });
      }
      demo = await createDemoRequestTx(tx, {
        salesLeadId: lead.id,
        requestedById: actor.sub,
        customerEmail: input.demoEmail,
        briefing: input.demoBriefing,
        packageInterest: input.packageInterest,
        meetingAt: input.demoAt,
      });
    }

    if (attempt.entryId) await tx.callListEntry.updateMany({ where: { id: attempt.entryId, status: "OPEN" }, data: { status: "DONE" } });
    return { logId: log.id, duplicate: false, demoRequestId: demo?.id, demoCreated: demo?.created, appointmentLogId: appointmentEffective ? log.id : undefined };
  });
}

/**
 * Sperrzeilen idempotent schreiben. CallBlock hat je Zeile EIN Telefon/eine ID/eine E-Mail
 * (outreach-demo vergleicht jede Spalte einzeln). Deshalb: eine Zeile je Nummer (phoneNorm
 * unique), dazu Zeilen fuer weitere IDs und E-Mails, die noch nicht gesperrt sind.
 */
async function writeBlock(tx: Prisma.TransactionClient, b: { phones: string[]; emails: string[]; ids: string[]; websiteHosts: string[]; companyName: string; byId: string }) {
  const websiteHost = b.websiteHosts[0] ?? null;
  // outreach-demo vergleicht E-Mails getrimmt/klein und (seit 2026-12) zusaetzlich als Dedup-Schluessel
  b = { ...b, emails: [...new Set([...b.emails, ...b.emails.map((e) => outreachEmailKey(e)).filter((x): x is string => Boolean(x))])] };
  const base = { companyName: b.companyName, reason: "Werbewiderspruch am Telefon", createdById: b.byId };
  // Erste Zeile traegt alle Hauptschluessel (wie bisher), weitere Schluessel je eigene Zeile, falls noch nicht gesperrt.
  const [p0, ...phones] = b.phones;
  if (p0) {
    await tx.callBlock.upsert({
      where: { phoneNorm: p0 },
      create: { ...base, phoneNorm: p0, websiteHost, emailNorm: b.emails[0] ?? null, leadfinderId: b.ids[0] ?? null },
      update: {},
    });
  }
  for (const phoneNorm of phones) await tx.callBlock.upsert({ where: { phoneNorm }, create: { ...base, phoneNorm }, update: {} });
  for (const id of b.ids) {
    if (!(await tx.callBlock.findFirst({ where: { leadfinderId: id }, select: { id: true } }))) await tx.callBlock.create({ data: { ...base, leadfinderId: id } });
  }
  for (const e of b.emails) {
    if (!(await tx.callBlock.findFirst({ where: { emailNorm: e }, select: { id: true } }))) await tx.callBlock.create({ data: { ...base, emailNorm: e } });
  }
  for (const h of b.websiteHosts) {
    if (!(await tx.callBlock.findFirst({ where: { websiteHost: h }, select: { id: true } }))) await tx.callBlock.create({ data: { ...base, websiteHost: h } });
  }
}

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Nach dem Commit: Fabian ueber einen Termin informieren (ohne Freitext). notifiedAt nur bei SMTP-Annahme. */
async function notifyAppointment(logId: string) {
  const l = await prisma.callLog.findUnique({
    where: { id: logId },
    select: { id: true, notifiedAt: true, appointmentAt: true, appointmentType: true, owner: { select: { name: true, email: true } }, salesLead: { select: { companyName: true, phone: true, website: true } } },
  });
  if (!l || l.notifiedAt || !l.appointmentAt) return;
  const admin = process.env.CONSULTATION_ADMIN_EMAIL || "admin@pagefoundry.de";
  const who = l.owner.name || l.owner.email;
  const when = new Intl.DateTimeFormat("de-DE", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Berlin" }).format(l.appointmentAt);
  const art = APPOINTMENT_LABEL[l.appointmentType as AppointmentType] || l.appointmentType || "Termin";
  try {
    const r = await sendMail({
      to: admin,
      subject: `Neuer Termin: ${l.salesLead.companyName} (${who})`,
      text: `${who} hat einen Termin vereinbart.\n\nFirma: ${l.salesLead.companyName}\nArt: ${art}\nWann: ${when}\n\nKontaktdaten und Details im Sales-Portal (Admin-Ansicht „Anrufe“).`,
      html: `<p><b>${esc(who)}</b> hat einen Termin vereinbart.</p><p>Firma: ${esc(l.salesLead.companyName)}<br>Art: ${esc(art)}<br>Wann: ${esc(when)}</p><p>Kontaktdaten und Details im Sales-Portal (Admin-Ansicht „Anrufe“).</p>`,
    });
    const accepted = (r as { accepted?: unknown[] })?.accepted;
    if (Array.isArray(accepted) && accepted.length) await prisma.callLog.update({ where: { id: l.id }, data: { notifiedAt: new Date() } });
  } catch (err) {
    console.error("[sales/appointment] admin mail failed", err);
  }
}
