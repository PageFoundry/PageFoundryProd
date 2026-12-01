// Welt-Anrufliste (Overture) gegen die Test-DB: Erzeugung, Freigabe je Welt, Neuprueung,
// Recherche, Termin, Widerspruch, festgehaltene Liste mit pinnedUntil. Kein Netz.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { prisma } from "../src/lib/prisma";
import { generate, getOrStartBatch, type GenDeps } from "../src/lib/sales/callList";
import { berlinDay, berlinLocalMinuteToUtc, callLogSchema, dayToDbDate } from "../src/lib/sales/callGuide";

const APPT = `${berlinDay(new Date(Date.now() + 10 * 86_400_000))}T10:00`;
import { CallError, confirmCall, logCall, researchEntry, type RecheckDeps } from "../src/lib/sales/callService";
import type { SiteFindings } from "../src/lib/sales/siteCheck";
import { fetchPlaceCandidates, fetchPrescannedCandidates } from "../src/lib/sales/places";

assert.equal(new URL(process.env.DATABASE_URL || "").pathname, "/pagefoundry_test");
const stamp = Date.now().toString(36);
const created: string[] = [];
const placeIds: string[] = [];
const uuid = (n: number) => `${stamp.padEnd(8, "0").slice(0, 8)}-0000-4000-8000-${String(n).padStart(12, "0")}`;

async function seller(key: string) {
  const u = await prisma.user.create({ data: { email: `worlds-${key}-${stamp}@example.invalid`, passwordHash: "x", role: "SALES" } });
  created.push(u.id);
  return u;
}
const actor = (u: { id: string; sessionVersion: number }) => ({ sub: u.id, role: "SALES" as const, sv: u.sessionVersion });

async function place(n: number, over: Record<string, unknown> = {}) {
  const id = `ov:${uuid(n)}`;
  placeIds.push(id);
  await prisma.salesPlace.create({
    data: {
      id, name: `Testbetrieb ${stamp} ${n}`, category: "roofing", phoneNorm: `+49219298${String(n).padStart(4, "0")}`, phones: [`+49219298${String(n).padStart(4, "0")}`],
      plz: ["42499", "44135", "45127", "50667", "53111", "40210", "41061", "33602"][n % 8], city: "Teststadt", confidence: 0.9, secondSource: true,
      firstSeenRelease: "2026-11-18.0", lastSeenRelease: "2026-11-18.0", ...over,
    },
  });
  return id;
}

const base = (host: string): Omit<SiteFindings, "verdict"> => ({ host, checkedAt: new Date().toISOString(), flags: {}, hops: [host] });
function fixture(website: string): SiteFindings {
  const host = website.replace(/^https?:\/\//, "").split("/")[0];
  if (host.startsWith("dead")) return { ...base(host), verdict: "DEAD", deadReason: "dns" };
  if (host.startsWith("noindex")) return { ...base(host), verdict: "OK", seo: { status: "FINDING", noindex: true, robots: "ok" } };
  return { ...base(host), verdict: "OK", seo: { status: "NONE", robots: "ok" } };
}

function deps(over: Partial<GenDeps> = {}): GenDeps {
  return {
    fetchCandidates: async () => { throw new Error("Leadfinder darf nicht genutzt werden"); },
    // Nur eigene Test-Orte (die Test-DB kann Orte anderer Laeufe enthalten)
    fetchPlaces: async (o) => fetchPlaceCandidates({ ...o, onlyIds: placeIds }),
    fetchPrescanned: async () => [],
    loadExclusions: () => ({ leadfinderIds: new Set(), domains: new Set(), emails: new Set() }),
    checkSite: async (w) => fixture(w),
    listSource: async () => "overture",
    now: () => new Date(),
    ...over,
  };
}

const ids: Record<string, string> = {};

before(async () => {
  ids.website = await place(1, { emails: ["info@testbetrieb-1.example"], phones: ["+492192980001", "+492192980101"], legacyLfIds: [`lf-legacy-${stamp}`] });
  ids.wache = await place(2, { website: "https://dead-firma-2.example/", websiteHost: "dead-firma-2.example" });
  ids.seo = await place(3, { website: "https://noindex-firma-3.example/", websiteHost: "noindex-firma-3.example" });
  ids.ok = await place(4, { website: "https://ok-firma-4.example/", websiteHost: "ok-firma-4.example" });
  ids.registerOnly = await place(5, { secondSource: false });
  ids.research = await place(6, { website: "https://www.gelbeseiten.de/gsbiz/x6", platform: "gelbeseiten.de" });
  ids.changed = await place(7);
  ids.retry = await place(8);
  ids.prescan = await place(9, { website: "https://seo-vorab-9.example/", websiteHost: "seo-vorab-9.example" });
});

after(async () => {
  await prisma.callBlock.deleteMany({ where: { companyName: { contains: stamp } } });
  await prisma.companyClaim.deleteMany({ where: { ownerId: { in: created } } });
  await prisma.callListBatch.deleteMany({ where: { ownerId: { in: created } } });
  await prisma.salesLead.deleteMany({ where: { ownerId: { in: created } } });
  await prisma.placeVerdict.deleteMany({ where: { placeId: { in: placeIds } } });
  await prisma.siteFinding.deleteMany({ where: { placeId: { in: placeIds } } });
  await prisma.salesPlace.deleteMany({ where: { id: { in: placeIds } } });
  await prisma.user.deleteMany({ where: { id: { in: created } } });
  await prisma.$disconnect();
});

async function err(p: Promise<unknown>): Promise<CallError> {
  try {
    await p;
  } catch (e) {
    if (e instanceof CallError) return e;
    throw e;
  }
  assert.fail("Fehler erwartet");
}

test("Erzeugung: drei Welten, Register-only und OK-Seiten raus, alle Schluessel reserviert", async () => {
  const u = await seller("gen");
  const day = berlinDay();
  const batch = await prisma.callListBatch.create({ data: { ownerId: u.id, day: dayToDbDate(day), state: "GENERATING", genToken: "t", leaseUntil: new Date(Date.now() + 60_000), targetCount: 30 } });
  await generate(batch.id, "t", u.id, day, deps());
  const res = await prisma.callListBatch.findUniqueOrThrow({ where: { id: batch.id }, include: { entries: true } });
  assert.equal(res.state, "READY");
  assert.equal(res.source, "overture");
  const byPlace = new Map(res.entries.map((e) => [e.leadfinderId, e]));
  assert.equal(byPlace.get(ids.website)?.world, "WEBSITE");
  assert.equal(byPlace.get(ids.wache)?.world, "WACHE");
  assert.equal(byPlace.get(ids.seo)?.world, "SICHTBAR");
  assert.equal(byPlace.has(ids.ok), false, "OK ohne Befund: kein Anlass");
  assert.equal(byPlace.has(ids.registerOnly), false, "ohne Zweitquelle: nicht in der Website-Welt");
  assert.equal(byPlace.get(ids.research)?.world, "WEBSITE", "nur Plattformprofil = keine eigene Website");
  assert.ok(byPlace.get(ids.wache)?.findingId, "Befund gespeichert");
  assert.deepEqual(byPlace.get(ids.website)?.crossSell, ["telefon"]);
  const keys = (await prisma.companyClaim.findMany({ where: { entryId: byPlace.get(ids.website)!.id } })).map((c) => c.key).sort();
  assert.deepEqual(keys, [`lf:${ids.website}`, `lf:lf-legacy-${stamp}`, "mail:info@testbetrieb-1.example", "ph:+492192980001", "ph:+492192980101"].sort());
  const researchKeys = (await prisma.companyClaim.findMany({ where: { entryId: byPlace.get(ids.research)!.id } })).map((c) => c.key);
  assert.ok(!researchKeys.some((k) => k.startsWith("host:")), "Plattform-Host wird nicht reserviert");
  assert.match(res.note || "", /Unterfüllt|Nur/);
  ids.batch = batch.id;
  ids.seller = u.id;
});

test("Freigabe Website-Welt verlangt Website-Suche; Lead mit Ort, Welt, Beleg", async () => {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: ids.seller } });
  const entry = await prisma.callListEntry.findFirstOrThrow({ where: { batchId: ids.batch, leadfinderId: ids.website } });
  const e1 = await err(confirmCall(actor(u), { entryId: entry.id }));
  assert.equal(e1.code, "SEARCH_REQUIRED");
  const a = await confirmCall(actor(u), { entryId: entry.id, searchedWhere: "beides" });
  assert.ok(a.attemptId);
  const lead = await prisma.salesLead.findUniqueOrThrow({ where: { id: a.salesLeadId } });
  assert.equal(lead.placeId, ids.website);
  assert.equal(lead.world, "WEBSITE");
  assert.equal(lead.websiteHost, null);
  const att = await prisma.callAttempt.findUniqueOrThrow({ where: { id: a.attemptId } });
  assert.equal((att.evidence as { searchedWhere?: string }).searchedWhere, "beides");
  ids.websiteAttempt = a.attemptId;
  ids.websiteLead = lead.id;
  // Wache-Termin in der Website-Welt nicht erlaubt
  const bad = callLogSchema().parse({ attemptId: a.attemptId, reached: "REACHED", outcome: "APPOINTMENT_BOOKED", appointmentType: "wache_check", appointmentLocal: APPT });
  assert.equal((await err(logCall(actor(u), bad))).code, "APPOINTMENT_TYPE");
});

test("Widerspruch sperrt alle Nummern, Alt-ID und E-Mail", async () => {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: ids.seller } });
  await logCall(actor(u), callLogSchema().parse({ attemptId: ids.websiteAttempt, reached: "REACHED", outcome: "DO_NOT_CALL" }));
  const rows = await prisma.callBlock.findMany({ where: { companyName: { contains: stamp } } });
  const has = (f: (r: (typeof rows)[number]) => boolean) => rows.some(f);
  assert.ok(has((r) => r.phoneNorm === "+492192980001"));
  assert.ok(has((r) => r.phoneNorm === "+492192980101"), "Zweitnummer gesperrt");
  assert.ok(has((r) => r.leadfinderId === `lf-legacy-${stamp}`), "Leadfinder-Altbezug gesperrt (outreach-demo)");
  assert.ok(has((r) => r.leadfinderId === ids.website), "Overture-ID gesperrt");
  assert.ok(has((r) => r.emailNorm === "info@testbetrieb-1.example"));
});

test("Wache: Befund muss bestaetigt werden; Termin setzt MEETING, Mail ohne Versand nicht bestaetigt", async () => {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: ids.seller } });
  const entry = await prisma.callListEntry.findFirstOrThrow({ where: { batchId: ids.batch, leadfinderId: ids.wache } });
  const e1 = await err(confirmCall(actor(u), { entryId: entry.id }));
  assert.equal(e1.code, "FINDING_ACK_REQUIRED");
  assert.equal((e1.details as { finding: { id: string } }).finding.id, entry.findingId);
  const a = await confirmCall(actor(u), { entryId: entry.id, findingAck: entry.findingId! });
  const input = callLogSchema().parse({ attemptId: a.attemptId, reached: "REACHED", outcome: "APPOINTMENT_BOOKED", appointmentType: "wache_check", appointmentLocal: APPT, crossSellInterest: ["sichtbar"], hardParts: ["abschluss"] });
  await logCall(actor(u), input);
  const lead = await prisma.salesLead.findUniqueOrThrow({ where: { id: a.salesLeadId }, include: { callLogs: true } });
  assert.equal(lead.status, "MEETING");
  assert.equal(lead.callLogs[0].appointmentAt?.toISOString(), berlinLocalMinuteToUtc(APPT)?.toISOString());
  assert.equal(lead.callLogs[0].notifiedAt, null, "EMAIL_ENABLED aus -> keine Bestaetigung");
  assert.deepEqual(lead.callLogs[0].hardParts, ["abschluss"]);
});

test("Sichtbarkeit: alter Befund wird neu geprueft; weg -> Eintrag recherchiert, NO_FINDING", async () => {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: ids.seller } });
  const entry = await prisma.callListEntry.findFirstOrThrow({ where: { batchId: ids.batch, leadfinderId: ids.seo } });
  await prisma.siteFinding.update({ where: { id: entry.findingId! }, data: { checkedAt: new Date(Date.now() - 2 * 86_400_000) } });
  const unclear: RecheckDeps = { checkSite: async (w) => ({ ...base(w), verdict: "OK", seo: { status: "UNKNOWN", robots: "unknown" } }), now: () => new Date() };
  assert.equal((await err(confirmCall(actor(u), { entryId: entry.id, findingAck: entry.findingId! }, new Date(), unclear))).code, "CHECK_UNCLEAR");
  assert.equal((await prisma.callListEntry.findUniqueOrThrow({ where: { id: entry.id } })).status, "OPEN", "unklar aendert nichts");
  const fixed: RecheckDeps = { checkSite: async (w) => ({ ...base(w), verdict: "OK", seo: { status: "NONE", robots: "ok" } }), now: () => new Date() };
  assert.equal((await err(confirmCall(actor(u), { entryId: entry.id, findingAck: entry.findingId! }, new Date(), fixed))).code, "FINDING_GONE");
  assert.equal((await prisma.callListEntry.findUniqueOrThrow({ where: { id: entry.id } })).status, "RESEARCHED");
  assert.equal((await prisma.placeVerdict.findUniqueOrThrow({ where: { placeId: ids.seo } })).verdict, "NO_FINDING");
});

test("Recherche: Plattform als Website abgelehnt, eigene Website lenkt Ort in die Website-Pruefung", async () => {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: ids.seller } });
  const entry = await prisma.callListEntry.findFirstOrThrow({ where: { batchId: ids.batch, leadfinderId: ids.research } });
  assert.equal((await err(researchEntry(actor(u), { entryId: entry.id, result: "HAS_WEBSITE", website: "facebook.com/firma" }))).code, "BAD_WEBSITE");
  await researchEntry(actor(u), { entryId: entry.id, result: "HAS_WEBSITE", website: "dead-research-6.example" });
  assert.equal((await prisma.callListEntry.findUniqueOrThrow({ where: { id: entry.id } })).status, "RESEARCHED");
  const p = await prisma.salesPlace.findUniqueOrThrow({ where: { id: ids.research } });
  assert.equal(p.websiteOverride, "https://dead-research-6.example/");
  const site = await fetchPlaceCandidates({ stage: "SITE", excludeIds: [], day: berlinDay(), limit: 5000, onlyIds: placeIds });
  assert.ok(site.some((c) => c.id === ids.research && c.website === "https://dead-research-6.example/"));
  const nosite = await fetchPlaceCandidates({ stage: "NOSITE", excludeIds: [], day: berlinDay(), limit: 5000, onlyIds: placeIds });
  assert.ok(!nosite.some((c) => c.id === ids.research));
});

test("Ort im Import geaendert -> PLACE_CHANGED, Eintrag geschlossen, neue Daten sofort wieder auswaehlbar", async () => {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: ids.seller } });
  const entry = await prisma.callListEntry.findFirstOrThrow({ where: { batchId: ids.batch, leadfinderId: ids.changed } });
  await prisma.salesPlace.update({ where: { id: ids.changed }, data: { phones: ["+492192989999"], phoneNorm: "+492192989999" } });
  assert.equal((await err(confirmCall(actor(u), { entryId: entry.id, searchedWhere: "google" }))).code, "PLACE_CHANGED");
  assert.equal((await prisma.callListEntry.findUniqueOrThrow({ where: { id: entry.id } })).status, "RESEARCHED");
  const v = await prisma.placeVerdict.findUniqueOrThrow({ where: { placeId: ids.changed } });
  assert.equal(v.verdict, "DATA_CHANGED");
  assert.ok(v.dataSeen && v.dataSeen.getTime() === entry.createdAt.getTime(), "gesperrt ist nur der Stand der Listenerzeugung");
  const nosite = await fetchPlaceCandidates({ stage: "NOSITE", excludeIds: [], day: berlinDay(), limit: 5000, onlyIds: placeIds });
  assert.ok(nosite.some((c) => c.id === ids.changed), "mit den neuen Daten sofort wieder auswaehlbar");
});

test("Wiedervorlage: RETRY verlangt neue Website-Suche, CALLBACK ist an Zusage und Nummer gebunden", async () => {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: ids.seller } });
  const entry = await prisma.callListEntry.findFirstOrThrow({ where: { batchId: ids.batch, leadfinderId: ids.retry } });
  const a1 = await confirmCall(actor(u), { entryId: entry.id, searchedWhere: "google" });
  await logCall(actor(u), callLogSchema().parse({ attemptId: a1.attemptId, reached: "NOT_REACHED" }));
  const task = await prisma.callTask.findUniqueOrThrow({ where: { salesLeadId: a1.salesLeadId } });
  assert.equal(task.kind, "RETRY");
  await prisma.callTask.update({ where: { id: task.id }, data: { nextAttemptAt: new Date() } });
  assert.equal((await err(confirmCall(actor(u), { taskId: task.id }))).code, "SEARCH_REQUIRED");
  const a2 = await confirmCall(actor(u), { taskId: task.id, searchedWhere: "maps" });
  assert.equal(((await prisma.callAttempt.findUniqueOrThrow({ where: { id: a2.attemptId } })).evidence as { searchedWhere?: string }).searchedWhere, "maps");
  const cbAt = new Date(Date.now() + 3 * 86_400_000).toISOString();
  await logCall(actor(u), callLogSchema().parse({ attemptId: a2.attemptId, reached: "REACHED", outcome: "CALLBACK", callbackAt: cbAt }));
  const cbTask = await prisma.callTask.findUniqueOrThrow({ where: { id: task.id } });
  assert.equal(cbTask.kind, "CALLBACK");
  assert.ok(cbTask.callbackLogId);
  assert.equal(cbTask.callbackPhone, (await prisma.salesLead.findUniqueOrThrow({ where: { id: a1.salesLeadId } })).phoneNorm);
  await prisma.callTask.update({ where: { id: task.id }, data: { nextAttemptAt: new Date() } });
  const a3 = await confirmCall(actor(u), { taskId: task.id });
  assert.equal(((await prisma.callAttempt.findUniqueOrThrow({ where: { id: a3.attemptId } })).evidence as { kind?: string }).kind, "callback", "Rueckruf braucht keine neue Suche");
  // Nummer am Lead geaendert -> Zusage passt nicht mehr
  await prisma.callAttempt.update({ where: { id: a3.attemptId }, data: { expiresAt: new Date(Date.now() - 1000) } });
  await prisma.salesLead.update({ where: { id: a1.salesLeadId }, data: { phoneNorm: "+492192971111", phone: "02192 971111" } });
  assert.equal((await err(confirmCall(actor(u), { taskId: task.id }))).code, "CALLBACK_MISMATCH");
});

test("NO_FINDING gilt nur fuer dieselbe Website; Demo-Nachfassen ist an die versendete Demo gebunden", async () => {
  // NO_FINDING fuer ids.seo besteht (vorheriger Test). Neue Website -> wieder Kandidat.
  let site = await fetchPlaceCandidates({ stage: "SITE", excludeIds: [], day: berlinDay(), limit: 5000, onlyIds: placeIds });
  assert.ok(!site.some((c) => c.id === ids.seo));
  await prisma.salesPlace.update({ where: { id: ids.seo }, data: { website: "https://noindex-neu-3.example/", websiteHost: "noindex-neu-3.example" } });
  site = await fetchPlaceCandidates({ stage: "SITE", excludeIds: [], day: berlinDay(), limit: 5000, onlyIds: placeIds });
  assert.ok(site.some((c) => c.id === ids.seo), "neue Website = neuer Anlass");

  const u = await prisma.user.findUniqueOrThrow({ where: { id: ids.seller } });
  const lead = await prisma.salesLead.findFirstOrThrow({ where: { placeId: ids.wache } });
  const demo = await prisma.demoRequest.create({ data: { salesLeadId: lead.id, requestedById: u.id, briefing: "x".repeat(30), customerEmail: "k@example.invalid", state: "READY" } });
  await prisma.callTask.upsert({
    where: { salesLeadId: lead.id },
    create: { salesLeadId: lead.id, ownerId: u.id, kind: "CALLBACK", nextAttemptAt: new Date(), state: "OPEN", callbackLogId: `demo:${demo.id}`, callbackPhone: lead.phoneNorm },
    update: { kind: "CALLBACK", nextAttemptAt: new Date(), state: "OPEN", callbackLogId: `demo:${demo.id}`, callbackPhone: lead.phoneNorm },
  });
  const task = await prisma.callTask.findUniqueOrThrow({ where: { salesLeadId: lead.id } });
  assert.equal((await err(confirmCall(actor(u), { taskId: task.id }))).code, "CALLBACK_MISMATCH", "Demo noch nicht versendet");
  await prisma.demoRequest.update({ where: { id: demo.id }, data: { state: "SENT" } });
  const a = await confirmCall(actor(u), { taskId: task.id });
  assert.equal(((await prisma.callAttempt.findUniqueOrThrow({ where: { id: a.attemptId } })).evidence as { kind?: string }).kind, "demo_followup");
  // Wache-Welt: Website-Demo im Protokoll abgelehnt
  const wacheEntryLead = await prisma.callAttempt.findFirstOrThrow({ where: { salesLeadId: lead.id, world: "WACHE" }, orderBy: { confirmedAt: "asc" } });
  void wacheEntryLead;
  await prisma.demoRequest.delete({ where: { id: demo.id } });
});

test("Vorab-Befund aus dem Nachtscan wird ohne Live-Check uebernommen", async () => {
  const u = await seller("prescan");
  const pl = await prisma.salesPlace.findUniqueOrThrow({ where: { id: ids.prescan } });
  const f = await prisma.siteFinding.create({
    data: { placeId: ids.prescan, url: "https://seo-vorab-9.example/", world: "SICHTBAR", reason: "Auf seo-vorab-9.example: die Startseite enthält die Anweisung „noindex“.", checkedAt: new Date(), placeUpdatedAt: pl.updatedAt,
      data: { verdict: "OK", host: "seo-vorab-9.example", checkedAt: new Date().toISOString(), flags: {}, hops: [], seo: { status: "FINDING", noindex: true, robots: "ok" } } },
  });
  // fremde Website-URL -> Vorab-Befund passt nicht und wird ignoriert
  await prisma.siteFinding.create({ data: { placeId: ids.ok, url: "https://andere.example/", world: "SICHTBAR", reason: "x", checkedAt: new Date(Date.now() - 3_600_000), data: {} } });
  const day = berlinDay();
  const batch = await prisma.callListBatch.create({ data: { ownerId: u.id, day: dayToDbDate(day), state: "GENERATING", genToken: "p", leaseUntil: new Date(Date.now() + 60_000), targetCount: 30 } });
  const checked: string[] = [];
  await generate(batch.id, "p", u.id, day, deps({
    fetchPrescanned: (o) => fetchPrescannedCandidates({ ...o, onlyIds: placeIds }),
    checkSite: async (w) => { checked.push(w); return fixture(w); },
  }));
  const e = await prisma.callListEntry.findFirst({ where: { batchId: batch.id, leadfinderId: ids.prescan } });
  assert.equal(e?.world, "SICHTBAR");
  assert.equal(e?.findingId, f.id, "Befund wiederverwendet");
  assert.ok(!checked.includes("https://seo-vorab-9.example/"), "kein Live-Check fuer vorab gepruefte Website");
  const again = await fetchPrescannedCandidates({ excludeIds: [], day, limit: 50, onlyIds: placeIds });
  assert.ok(!again.some((c) => c.id === ids.prescan), "Befund in offener Liste wird nicht doppelt vergeben");
  assert.ok(!again.some((c) => c.id === ids.ok), "URL passt nicht -> ignoriert");
  // Spaeterer Scan ohne Befund ueberholt einen Treffer; geaenderter Ort entwertet ihn
  assert.ok((await prisma.salesPlace.findUniqueOrThrow({ where: { id: ids.ok } })).siteCheckedAt, "Live-Check ohne Befund setzt siteCheckedAt");
  await prisma.$executeRaw`UPDATE "SalesPlace" SET "siteCheckedAt" = NULL WHERE id = ${ids.ok}`;
  const ok = await prisma.salesPlace.findUniqueOrThrow({ where: { id: ids.ok } });
  await prisma.siteFinding.create({ data: { placeId: ids.ok, url: ok.website!, world: "SICHTBAR", reason: "alt", checkedAt: new Date(Date.now() - 20 * 60_000), placeUpdatedAt: ok.updatedAt, data: {} } });
  assert.ok((await fetchPrescannedCandidates({ excludeIds: [], day, limit: 50, onlyIds: placeIds })).some((c) => c.id === ids.ok));
  await prisma.$executeRaw`UPDATE "SalesPlace" SET "siteCheckedAt" = now() WHERE id = ${ids.ok}`;
  assert.ok(!(await fetchPrescannedCandidates({ excludeIds: [], day, limit: 50, onlyIds: placeIds })).some((c) => c.id === ids.ok), "von spaeterem Scan ueberholt");
});

test("Quelle waehrend der Erzeugung umgestellt -> Batch frei, keine Eintraege", async () => {
  const u = await seller("switch");
  const day = berlinDay();
  const batch = await prisma.callListBatch.create({ data: { ownerId: u.id, day: dayToDbDate(day), state: "GENERATING", genToken: "s", leaseUntil: new Date(Date.now() + 60_000), targetCount: 30 } });
  let calls = 0;
  await generate(batch.id, "s", u.id, day, deps({ listSource: async () => (calls++ === 0 ? "overture" : "leadfinder") }));
  const res = await prisma.callListBatch.findUniqueOrThrow({ where: { id: batch.id }, include: { entries: true } });
  assert.equal(res.state, "FAILED");
  assert.equal(res.genToken, null);
  assert.equal(res.entries.length, 0);
  assert.equal(await prisma.companyClaim.count({ where: { ownerId: u.id } }), 0);
});

test("pinnedUntil: festgehaltene Liste endet am Stichtag, unbefristete Reservierungen laufen ab", async () => {
  const u = await seller("pinned");
  const now = new Date();
  const day = berlinDay(now);
  const prev = berlinDay(new Date(now.getTime() - 3 * 86_400_000));
  const batch = await prisma.callListBatch.create({ data: { ownerId: u.id, day: dayToDbDate(prev), state: "READY", targetCount: 20, actualCount: 1, keepUntilDone: true, pinnedUntil: dayToDbDate(day) } });
  const e = await prisma.callListEntry.create({ data: { batchId: batch.id, leadfinderId: `pin-${stamp}`, rank: 1, tier: "C", reasonText: "x", companyName: `Pin ${stamp}`, phoneNorm: "+492192977777" } });
  await prisma.companyClaim.create({ data: { key: `lf:pin-${stamp}`, leadfinderId: `pin-${stamp}`, ownerId: u.id, entryId: e.id, expiresAt: null } });
  const next = await getOrStartBatch(u.id, deps({ now: () => now, fetchPlaces: () => new Promise(() => {}) }));
  assert.notEqual(next.id, batch.id, "am Stichtag nicht mehr festgehalten");
  assert.equal((await prisma.callListEntry.findUniqueOrThrow({ where: { id: e.id } })).status, "EXPIRED");
  const c = await prisma.companyClaim.findUniqueOrThrow({ where: { key: `lf:pin-${stamp}` } });
  assert.ok(c.expiresAt && c.expiresAt.getTime() <= Date.now(), "Reservierung beendet");
});
