// Reine Regeln der Welt-Anrufliste (kein Netz, keine DB).
import assert from "node:assert/strict";
import { test } from "node:test";
import { ownHost, platformOf, safeHref } from "../src/lib/sales/hosts";
import { analyzeSeo, checkSite, parseRobots, reasonFromSeo, robotsDisallows, xRobotsNoindexForGoogle, type Fetcher, type SiteFindings } from "../src/lib/sales/siteCheck";
import { APPOINTMENTS_BY_WORLD, branchOfCategory, crossSellFor, trainingFigure } from "../src/lib/sales/worlds";
import { mixWorlds, worldFromFindings, worldQuota, type Pick } from "../src/lib/sales/callList";
import { berlinLocalMinuteToUtc, callLogSchema } from "../src/lib/sales/callGuide";
import { compareRelease, preparePlaces, tilePlan, toPlace } from "../scripts/sales-import-places";

test("Plattform vs. eigene Website, sichere Links", () => {
  assert.equal(platformOf("https://www.gelbeseiten.de/gsbiz/x"), "gelbeseiten.de");
  assert.equal(platformOf("m.facebook.com/firma"), "facebook.com");
  assert.equal(ownHost("https://www.gelbeseiten.de/gsbiz/x"), null);
  assert.equal(ownHost("WWW.Firma.de/kontakt"), "firma.de");
  assert.equal(safeHref("javascript:alert(1)"), null);
  assert.equal(safeHref("https://user:pw@firma.de"), null);
  assert.equal(safeHref("firma.de/a"), "https://firma.de/a");
});

test("SEO: noindex, Titel, X-Robots-Tag", () => {
  assert.equal(xRobotsNoindexForGoogle("noindex"), true);
  assert.equal(xRobotsNoindexForGoogle("otherbot: noindex, nofollow"), false);
  assert.equal(xRobotsNoindexForGoogle("googlebot: noindex"), true);
  assert.equal(xRobotsNoindexForGoogle("max-snippet: 10, noarchive"), false);
  const bad = analyzeSeo('<html><head><title> </title><meta name="robots" content="noindex,follow"></head><body>x</body></html>', {}, false);
  assert.deepEqual(bad, { noindex: true, noTitle: true, noDescription: true, noOrgSchema: true });
  const good = analyzeSeo('<html><head><title>Bäcker</title><meta name="description" content="x"><script type="application/ld+json">{"@graph":[{"@type":["Bakery","LocalBusiness"]}]}</script></head></html>', {}, false);
  assert.deepEqual(good, { noindex: false, noTitle: false, noDescription: undefined, noOrgSchema: undefined });
  // Auskommentierte Tags zaehlen nicht, angeschnittener Titel ist nicht leer
  assert.equal(analyzeSeo('<html><head><!-- <meta name="robots" content="noindex"> --><title>Firma</title></head></html>', {}, false).noindex, false);
  assert.equal(analyzeSeo("<html><head><title>Firma Muster", {}, true).noTitle, false);
  // Gekuerztes HTML ohne </head>: keine "fehlt"-Behauptungen
  const cut = analyzeSeo("<html><head><meta charset=utf-8>", {}, true);
  assert.equal(cut.noTitle, false);
  assert.equal(cut.noDescription, undefined);
  assert.equal(cut.noOrgSchema, undefined);
});

test("robots.txt: Gruppen, Laengste Regel, Allow gewinnt Gleichstand, Wildcards", () => {
  const g = parseRobots("User-agent: *\nDisallow: /admin\n\nUser-agent: GPTBot\nUser-agent: OAI-SearchBot\nDisallow: /\n\nUser-agent: Googlebot\nDisallow: /\nAllow: /$\n");
  assert.equal(robotsDisallows(g, "OAI-SearchBot", "/"), true);
  assert.equal(robotsDisallows(g, "PerplexityBot", "/"), false, "faellt auf * zurueck");
  assert.equal(robotsDisallows(g, "Googlebot", "/"), false, "Allow /$ ist laenger");
  assert.equal(robotsDisallows(g, "Googlebot", "/x"), true);
  assert.equal(robotsDisallows(parseRobots("User-agent: *\nDisallow:\n"), "Googlebot", "/"), false);
  assert.equal(robotsDisallows(parseRobots("User-agent: *\nDisallow: /*.php$\n"), "Googlebot", "/index.php"), true);
  assert.equal(robotsDisallows(parseRobots("# nur Kommentar\n"), "Googlebot", "/"), false);
  // Kein Backtracking-Explosionsrisiko: boeswilliges Muster mit vielen Sternen gegen langen Pfad
  const evil = "User-agent: *\nDisallow: /" + "*a".repeat(140) + "b\n";
  const t0 = Date.now();
  assert.equal(robotsDisallows(parseRobots(evil), "Googlebot", "/" + "a".repeat(511)), false);
  assert.ok(Date.now() - t0 < 200, "Matcher bleibt schnell");
});

test("Welt aus Befund: Wache vor Sichtbarkeit, Trainings-Crawler kein Befund", () => {
  const base = { host: "firma.de", checkedAt: new Date().toISOString(), flags: {}, hops: [] as string[] };
  const dead: SiteFindings = { ...base, verdict: "DEAD", deadReason: "dns" };
  assert.equal(worldFromFindings(dead)?.world, "WACHE");
  const seo: SiteFindings = { ...base, verdict: "OK", seo: { status: "FINDING", aiSearchBlocked: ["OAI-SearchBot"], robots: "ok" } };
  const w = worldFromFindings(seo);
  assert.equal(w?.world, "SICHTBAR");
  assert.match(w!.reason, /Suchroboter von ChatGPT/);
  assert.equal(worldFromFindings({ ...base, verdict: "OK", seo: { status: "NONE", robots: "ok" } }), null);
  assert.equal(worldFromFindings({ ...base, verdict: "OK", seo: { status: "UNKNOWN", robots: "unknown" } }), null);
  assert.equal(reasonFromSeo({ ...base, verdict: "OK", seo: { status: "NONE", noDescription: true, robots: "ok" } }), null, "weiche Hinweise allein sind kein Anlass");
});

test("Branchen, Zusatzverkauf, Uebungsfigur, Termine", () => {
  assert.equal(branchOfCategory("roofing"), "handwerk");
  assert.equal(branchOfCategory("dental_clinic"), "gesundheit");
  assert.equal(branchOfCategory("home_health_care"), "pflege");
  // Erweiterte Zuordnung (2026-12-01): Teilwort-Grenzen, neue Branchen
  assert.equal(branchOfCategory("family_practice"), "gesundheit");
  assert.equal(branchOfCategory("publisher"), "agentur", "'pub' trifft nur das ganze Wort");
  assert.equal(branchOfCategory("pub"), "gastro");
  assert.equal(branchOfCategory("dinner_theater"), "freizeit", "'inn' trifft nicht 'dinner'");
  assert.equal(branchOfCategory("information_technology_company"), "it");
  assert.equal(branchOfCategory("manufacturer"), "industrie");
  assert.equal(branchOfCategory("social_club"), "verein");
  assert.equal(branchOfCategory("farm"), "landwirtschaft");
  assert.equal(branchOfCategory("brake_service_and_repair"), "auto");
  assert.equal(branchOfCategory("engineering_service"), "beratung");
  assert.equal(branchOfCategory("retirement_home"), "pflege");
  assert.equal(branchOfCategory("camera_and_photography_store"), "handel");
  assert.equal(branchOfCategory("warehouse_club_store"), "handel");
  assert.equal(branchOfCategory("photography_service"), "agentur", "Fotografen bleiben Agentur");
  assert.equal(branchOfCategory("warehouse"), "logistik", "Lager bleibt Logistik");
  assert.deepEqual(crossSellFor("WEBSITE", "handwerk"), ["telefon"]);
  assert.deepEqual(crossSellFor("WACHE", "pflege", { seoFinding: true }), ["software", "sichtbar"]);
  assert.equal(trainingFigure("SICHTBAR", "gesundheit")?.id, "zahnarzt");
  assert.equal(trainingFigure("WEBSITE", "logistik"), null);
  assert.ok(!APPOINTMENTS_BY_WORLD.WEBSITE.includes("wache_check"));
});

test("Welt-Mix: Quote, Auffuellen, Reserve", () => {
  assert.deepEqual(worldQuota(30), { WACHE: 10, SICHTBAR: 10, WEBSITE: 10 });
  assert.deepEqual(worldQuota(20), { WACHE: 6, SICHTBAR: 6, WEBSITE: 8 });
  const mk = (id: string) => ({ id } as unknown as Pick);
  const out = mixWorlds({ WACHE: [mk("w1")], SICHTBAR: [mk("s1"), mk("s2")], WEBSITE: Array.from({ length: 40 }, (_, i) => mk(`x${i}`)) }, 30, 5);
  assert.equal(out.length, 35);
  assert.deepEqual(out.slice(0, 3).map((p) => p.id), ["w1", "s1", "s2"], "Befund-Welten zuerst");
});

test("Termin-Zeit: Berliner Lokalzeit, Zeitumstellung abgelehnt", () => {
  assert.equal(berlinLocalMinuteToUtc("2026-12-03T10:30")?.toISOString(), "2026-12-03T09:30:00.000Z");
  assert.equal(berlinLocalMinuteToUtc("2027-07-01T10:00")?.toISOString(), "2027-07-01T08:00:00.000Z");
  assert.equal(berlinLocalMinuteToUtc("2027-03-28T02:30"), null, "Luecke Sommerzeit");
  assert.equal(berlinLocalMinuteToUtc("2027-10-31T02:30"), null, "doppelte Stunde");
  const now = new Date("2026-12-01T10:00:00Z");
  const ok = callLogSchema(now).safeParse({ attemptId: "a", reached: "REACHED", outcome: "APPOINTMENT_BOOKED", appointmentType: "seo_audit", appointmentLocal: "2026-12-03T10:30" });
  assert.equal(ok.success, true);
  const miss = callLogSchema(now).safeParse({ attemptId: "a", reached: "REACHED", outcome: "APPOINTMENT_BOOKED", appointmentType: "seo_audit" });
  assert.equal(miss.success, false);
  const stray = callLogSchema(now).safeParse({ attemptId: "a", reached: "REACHED", outcome: "NO_INTEREST", appointmentType: "seo_audit" });
  assert.equal(stray.success, false);
});

test("Import: Kachelplan, Release-Vergleich, Ort-Normalisierung, geteilte Nummern", () => {
  const plan = tilePlan();
  assert.equal(plan.length, 135);
  assert.deepEqual(plan[0], { id: "t000", box: [5.85, 50.3, 6.1, 50.55] });
  assert.deepEqual(plan[134].box, [9.35, 52.3, 9.5, 52.55]);
  assert.ok(compareRelease("2026-11-18.10", "2026-11-18.9") > 0, "Revision numerisch");
  assert.ok(compareRelease("2026-12-17.0", "2026-11-18.3") > 0);
  const row = { id: "ov:a5a5a445-97c4-49e2-aeda-e84f365c0934", name: "Dachdeckerei Muster GmbH", category: "roofing", alt: [], websites: ["", "https://www.gelbeseiten.de/x"],
    emails: ["Info@Muster.de"], phones: ["0212 123456", "+49 212 123456", "0172 1234567"], plz: "42853", city: "Remscheid", confidence: 0.9, opStatus: "open", sources: ["Foursquare:Apache-2.0", "BrightQuery:CDLA"] };
  const t = toPlace(row);
  assert.ok(t.ok);
  if (t.ok) {
    assert.deepEqual(t.place.phones, ["+49212123456", "+491721234567"], "erst normalisieren, dann deduplizieren");
    assert.equal(t.place.websiteHost, null);
    assert.equal(t.place.platform, "gelbeseiten.de");
    assert.deepEqual(t.place.emails, ["info@muster.de"]);
    assert.equal(t.place.secondSource, true);
  }
  assert.equal(toPlace({ ...row, plz: "10115" }).ok, false, "nicht NRW");
  assert.equal(toPlace({ ...row, name: "Sparkasse Remscheid" }).ok, false, "Blacklist");
  const shared = preparePlaces([row, { ...row, id: "ov:b5a5a445-97c4-49e2-aeda-e84f365c0934", phones: ["0172 1234567"] }]);
  assert.equal(shared.places.length, 0, "Nummer bei zwei Orten -> beide raus");
});

test("Fremdes Redirect-Ziel: Fehler dort werden nicht der Firma zugeschrieben", async () => {
  const fetcher: Fetcher = async (url) => {
    const h = new URL(url).hostname;
    if (h === "firma-test.de" || h === "www.firma-test.de") return { kind: "response", status: 301, location: "https://fremd-ziel.example/", body: "" };
    return { kind: "error", code: "dns" };
  };
  const f = await checkSite("firma-test.de", fetcher);
  assert.notEqual(f.verdict, "DEAD");
  assert.equal(f.unknownReason, "foreign_redirect");
  // eigene Domain ohne DNS bleibt DEAD
  const own = await checkSite("tot-test.de", async () => ({ kind: "error", code: "dns" }));
  assert.equal(own.verdict, "DEAD");
});
