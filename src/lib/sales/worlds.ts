// Anruf-Welten der Anrufliste, abgestimmt auf das Telefontraining (training.pagefoundry.de,
// /home/ubuntu/coldcallquest/app/personas.py, Stand 2026-12-01). Reine Daten + Funktionen,
// browserfaehig. Preise wie src/lib/websitePricing.ts und src/lib/products.ts.
//
// Anrufgrund gibt es NUR in drei Welten (Fabian 2026-12-01):
//   WEBSITE  – keine eigene Website (vom Verkaeufer vor dem Anruf recherchiert)
//   WACHE    – eigene Website nachweislich kaputt oder schwach (Live-Befund)
//   SICHTBAR – Website laeuft, aber harter SEO-/KI-Such-Befund (Live-Befund)
// KI-Telefon und Software sind nur Zusatzverkauf-Kennzeichen, nie Anrufgrund.

export type WorldId = "WEBSITE" | "WACHE" | "SICHTBAR";
export type CrossSell = "telefon" | "software" | "sichtbar" | "wache";

export type Sheet = Array<[string, string]>;

export type WorldGuide = {
  id: WorldId;
  trainingId: string;
  trainingN: number;
  title: string;
  product: string;
  sheet: Sheet;
  questions: string[];
  objections: Array<[string, string]>;
  close: string;
  never: string[];
};

export const WORLDS: Record<WorldId, WorldGuide> = {
  WEBSITE: {
    id: "WEBSITE", trainingId: "website", trainingN: 1, title: "Die Innenstadt", product: "Website",
    sheet: [
      ["Sichtbar · 190 € + 49 €/Mon.", "Onepage bis 6 Abschnitte · 2 Änd. / 20 Min pro Monat · Kauf 790 €"],
      ["Gefunden · 390 € + 79 €/Mon.", "bis 5 Seiten, Kontaktformular, lokale SEO, Google-Profil · 4 Änd. / 45 Min · Kauf 1.390 €"],
      ["Gebucht · 790 € + 119 €/Mon.", "bis 10 Seiten oder 5 + ein Modul: Terminbuchung (eigene Lösung, auf Wunsch über Fremddienst), Anfrage-Workflow oder Shop bis 20 Produkte · Kauf 2.490 €"],
      ["Vertrag", "24 Mon. Mindestlaufzeit, danach monatlich kündbar · Domain gehört dem Kunden ab Tag 1 · online nach ca. 10–14 Tagen"],
      ["Ehrlich", "keine Garantie für Anfragen oder Rankings · Endpreise, keine USt (Kleinunternehmer)"],
    ],
    questions: [
      "Wie finden neue Kunden Sie heute hauptsächlich?",
      "Haben Sie schon mal über eine eigene Website nachgedacht? Was hat Sie bisher abgehalten?",
      "Was wäre Ihnen an einer Website am wichtigsten: Anfragen, Termine, Vertrauen oder Stellenanzeigen?",
    ],
    objections: [
      ["Brauchen wir nicht, läuft über Empfehlung.", "Die Empfohlenen googeln Sie trotzdem, bevor sie anrufen. Was finden sie dann?"],
      ["Zu teuer.", "Die Demo ist kostenlos. Danach sehen Sie die Festpreise und entscheiden in Ruhe."],
      ["Keine Zeit.", "Verstehe. Wann passt es besser? Dann rufe ich genau dann noch einmal an."],
    ],
    close: "„Ich baue Ihnen eine kostenlose Demo-Seite und zeige sie Ihnen in 15 Minuten. Passt Ihnen Donnerstag?“",
    never: ["„Sie haben ja gar keine Website“ vorwurfsvoll sagen", "Rankings oder Anfragen versprechen"],
  },
  WACHE: {
    id: "WACHE", trainingId: "wache", trainingN: 3, title: "Das Hotelviertel", product: "Website-Wache & Rettung",
    sheet: [
      ["Website-Wache · 49 €/Mon.", "Erreichbarkeit, SSL-Zertifikat und Ladezeit rund um die Uhr · Frühwarnung · Monatsbericht · monatlich kündbar"],
      ["Wache Care · 99 €/Mon.", "alles aus Wache + bis 60 Min. Kleinfixes pro Monat · Updates nach Absprache"],
      ["Betrieb · 25 €/Mon.", "wenn Pagefoundry hostet: Hosting, Domain, SSL, Backups, Überwachung, Bericht"],
      ["Website-Rettung", "Analyse der alten Seite + Vorschau vor der Entscheidung · Neubau Sichtbar 790 € / Gefunden 1.390 € / Gebucht 2.490 € (oder betreut)"],
      ["Ehrlich", "Überwachung von außen, kein Hosterwechsel nötig · repariert nicht automatisch jede Störung · Erstcheck kostenlos"],
    ],
    questions: [
      "Wussten Sie, dass die Seite gerade so aussieht? Wer kümmert sich bei Ihnen um die Technik?",
      "Wie viele Anfragen oder Buchungen kommen normalerweise über die Website?",
      "Wie schnell erreicht man Ihren Webdienstleister, wenn etwas ist?",
    ],
    objections: [
      ["Mein Neffe / unsere Agentur macht das.", "Super, dann bleibt er dran. Die Wache sagt ihm und Ihnen sofort Bescheid, bevor ein Kunde es merkt."],
      ["49 € fürs Aufpassen?", "Wie viele Anfragen verliert eine Woche Ausfall? Und es ist monatlich kündbar."],
      ["Ist doch gleich wieder gut.", "Kann sein. Ich zeige Ihnen in 20 Minuten, was ich gesehen habe, dann entscheiden Sie."],
    ],
    close: "„Ich zeige Ihnen in 20 Minuten, wie es Ihrer Seite gerade geht. Passt Ihnen Dienstag um 10?“",
    never: ["„Ihre Seite ist gehackt“", "den bisherigen Dienstleister schlechtmachen", "Garantien oder Haftung versprechen"],
  },
  SICHTBAR: {
    id: "SICHTBAR", trainingId: "sichtbar", trainingN: 5, title: "Die Altstadt", product: "Sichtbarkeit: SEO & KI-Suche",
    sheet: [
      ["Kostenloser Scan", "audit.pagefoundry.de: Teaser-Scan der Seite · zeigt die Befunde schwarz auf weiß (eine per robots.txt gesperrte Seite kann der Scan evtl. nicht auswerten)"],
      ["AI-Readiness-Umsetzung · 490 € einmalig", "llms.txt, strukturierte Firmendaten wo sinnvoll, bis zu 3 belegte technische Befunde behoben, kompakter Info-/FAQ-Abschnitt, Live-Prüfung mit Nachweis · ca. 4 Std., keine neuen Seiten"],
      ["Google-Profil-Paket · 149 € einmalig", "Unternehmensprofil einrichten oder bereinigen"],
      ["Gefunden · 390 € + 79 €/Mon.", "wenn die alte Seite nicht zu retten ist: neue Website mit lokaler SEO · Kauf 1.390 €"],
      ["Wache Care · 99 €/Mon.", "Überwachung + bis 60 Min. Kleinfixes pro Monat · monatlich kündbar"],
      ["Ehrlich", "keine Garantie für Rankings oder Nennung in ChatGPT & Co. · nur den belegten Befund nennen"],
    ],
    questions: [
      "Wie kommen neue Kunden heute zu Ihnen?",
      "Wer hat die Website zuletzt überarbeitet, und wann?",
      "Haben Sie mal gesucht, was Google oder ChatGPT zu Ihrem Fach in Ihrer Stadt anzeigen?",
    ],
    objections: [
      ["Wir sind doch bei Google.", "Ihr Google-Profil ja. Die Website selbst hat aber den Befund, den ich Ihnen in 20 Minuten zeige."],
      ["Hatten wir schon, SEO bringt nichts.", "Ich biete kein Abo an: ein belegter Fehler, Festpreis, danach nachgewiesen behoben."],
      ["Was garantieren Sie?", "Keine Rankings, das wäre unseriös. Garantiert ist, dass der Befund danach behoben ist."],
    ],
    close: "„20 Minuten, ich zeige Ihnen den Befund am Bildschirm und den kostenlosen Scan. Passt Mittwoch um 13 Uhr?“",
    never: ["Rankings, Platz 1 oder „mehr Kunden“ versprechen", "„Sie sind nicht bei Google“ sagen (wir sehen nur die Anweisung, nicht den Index)"],
  },
};

export const CROSS_SELL: Record<"telefon" | "software", { title: string; sheet: Sheet; hint: string; trainingN: number }> = {
  telefon: {
    title: "KI-Telefonassistenz", trainingN: 2,
    hint: "Nur ansprechen, wenn im Gespräch Telefon-Stress auftaucht (verpasste Anrufe, keiner geht ran).",
    sheet: [
      ["KI-Telefonassistenz", "790 € Einrichtung + 249 €/Mon. · 300 Gesprächsminuten inklusive, danach 0,45 €/Min."],
      ["Was sie kann", "nimmt an, wenn keiner rangeht · erfragt das Anliegen · bucht Termine · erfasst Rückrufwünsche · Benachrichtigung pro Anruf"],
      ["Ehrlich", "sagt offen, dass ein digitaler Assistent antwortet · Datenschutz- und AV-Rahmen vor dem Start"],
    ],
  },
  software: {
    title: "Individuelle Software", trainingN: 4,
    hint: "Nur ansprechen, wenn Zettel, Excel oder WhatsApp-Gruppen als Ärgernis fallen.",
    sheet: [
      ["Individuelle Software", "Festpreis ab 2.500 € · konkreter Preis erst nach dem Erstgespräch"],
      ["Grenzen", "kein Ersatz für ERP oder Buchhaltung · fokussierte Anwendung für einen Ablauf"],
      ["Referenz", "Carbon Care: eigene Rechnungssoftware im Tagesbetrieb"],
    ],
  },
};

// ── Branchen aus Overture-Kategorien ────────────────────────────────────────

export type Branch =
  | "gastro" | "hotel" | "handwerk" | "bau" | "beauty" | "gesundheit" | "pflege" | "auto" | "handel" | "immobilien"
  | "beratung" | "logistik" | "reinigung" | "bestattung" | "freizeit" | "dienstleistung";

const BRANCH_RULES: Array<[Branch, RegExp]> = [
  ["pflege", /(home_health|nursing|senior|elder|assisted_living|caregiver)/],
  ["hotel", /(hotel|motel|inn|guest_house|bed_and_breakfast|hostel|lodging|holiday_park|campground)/],
  ["gastro", /(restaurant|cafe|coffee|bakery|bar\b|pub|bistro|brewery|pizza|food|catering|butcher|ice_cream|confectionery|winery|beer)/],
  ["bau", /(construction|contractor|demolition|scaffolding|excavation|masonry|concrete|drywall|structural)/],
  ["handwerk", /(roofing|plumbing|electrician|hvac|painting|carpenter|flooring|tiling|glass|locksmith|landscaping|gardener|metal|welding|joinery|window|door|heating|chimney|solar|insulation|upholster|cabinet|handyman|plaster)/],
  ["reinigung", /(cleaning|janitorial|laundry|dry_clean|pest_control)/],
  ["beauty", /(hair|barber|beauty|nail|cosmetic|massage|spa\b|tattoo|piercing|tanning|eyelash|waxing|makeup)/],
  ["gesundheit", /(doctor|dental|dentist|physical_therapy|physiotherap|psychotherap|clinic|medical|veterinar|optometr|optician|hearing|pharmacy|chiropract|osteopath|naturopath|alternative_medicine|speech_therap|occupational_therap|midwife|orthodont)/],
  ["auto", /(automotive|auto_|car_|tire|motorcycle|driving_school|towing)/],
  ["immobilien", /(real_estate|property_management|apartment_agent|housing)/],
  ["logistik", /(freight|logistics|trucking|courier|mover|moving|shipping|warehouse|transport)/],
  ["bestattung", /(funeral|cemetery|crematorium|monument)/],
  ["beratung", /(tax|accountant|accounting|attorney|lawyer|law_firm|legal|notary|consult|insurance|financial|architect|engineering)/],
  ["handel", /(store|shop|boutique|florist|retail|jewel|optic|furniture|bookstore|gift|clothing|shoe|bicycle|market)/],
  ["freizeit", /(gym|fitness|yoga|dance|sport|school|tutor|music|photograph|event|dj\b|pet_|dog_)/],
];

export function branchOfCategory(category: string | null | undefined, alt: string[] = []): Branch | null {
  for (const c of [category || "", ...alt]) {
    const k = c.toLowerCase();
    if (!k) continue;
    for (const [b, re] of BRANCH_RULES) if (re.test(k)) return b;
  }
  return null;
}

export const BRANCH_LABEL: Record<Branch, string> = {
  gastro: "Gastronomie", hotel: "Hotel & Pension", handwerk: "Handwerk", bau: "Bau", beauty: "Friseur & Kosmetik",
  gesundheit: "Praxis & Gesundheit", pflege: "Pflege", auto: "Kfz", handel: "Einzelhandel", immobilien: "Immobilien",
  beratung: "Beratung & Kanzlei", logistik: "Transport & Logistik", reinigung: "Reinigung", bestattung: "Bestattung",
  freizeit: "Freizeit & Bildung", dienstleistung: "Dienstleistung",
};

const TELEFON_BRANCHES = new Set<Branch>(["handwerk", "bau", "beauty", "gesundheit", "immobilien", "auto"]);
const SOFTWARE_BRANCHES = new Set<Branch>(["pflege", "logistik", "reinigung", "bau"]);

/** Zusatzverkauf-Kennzeichen (nie Anrufgrund). */
export function crossSellFor(world: WorldId, branch: Branch | null, opts: { seoFinding?: boolean } = {}): CrossSell[] {
  const out: CrossSell[] = [];
  if (branch && TELEFON_BRANCHES.has(branch)) out.push("telefon");
  if (branch && SOFTWARE_BRANCHES.has(branch)) out.push("software");
  if (world === "WACHE" && opts.seoFinding) out.push("sichtbar");
  return out;
}

// ── Uebungsfiguren (fiktiv) aus dem Training ────────────────────────────────

export type TrainingFigure = { id: string; name: string; business: string; trainingN: number };

const FIG: Record<string, TrainingFigure> = {
  baecker: { id: "baecker", name: "Werner Brandt", business: "Bäckerei", trainingN: 1 },
  physio: { id: "physio", name: "Dr. Sabine Hoffmann", business: "Physiotherapie-Praxis", trainingN: 1 },
  autohaus: { id: "autohaus", name: "Rüdiger Kowalski", business: "Autohaus", trainingN: 1 },
  "it-boss": { id: "it-boss", name: "Markus Lehmann", business: "IT-Dienstleister (Boss)", trainingN: 1 },
  pension: { id: "pension", name: "Ingrid Vogt", business: "Pension", trainingN: 3 },
  roesterei: { id: "roesterei", name: "Jonas Krüger", business: "Rösterei mit Onlineshop", trainingN: 3 },
  kanzlei: { id: "kanzlei", name: "Dr. Friedrich Hartmann", business: "Kanzlei (Boss)", trainingN: 3 },
  zahnarzt: { id: "zahnarzt", name: "Dr. Leonie Bergmann", business: "Zahnarztpraxis", trainingN: 5 },
  steuer: { id: "steuer", name: "Thomas Albrecht", business: "Steuerberatung", trainingN: 5 },
  hotel: { id: "hotel", name: "Carola Weidenfeld", business: "Landhotel (Boss)", trainingN: 5 },
};

const FIGURE_BY_WORLD: Record<WorldId, Partial<Record<Branch, string>>> = {
  WEBSITE: { gastro: "baecker", gesundheit: "physio", pflege: "physio", auto: "autohaus", beratung: "it-boss", dienstleistung: "it-boss" },
  WACHE: { hotel: "pension", gastro: "pension", handel: "roesterei", beratung: "kanzlei" },
  SICHTBAR: { gesundheit: "zahnarzt", beratung: "steuer", hotel: "hotel", gastro: "hotel" },
};

/** Passende fiktive Uebungsfigur: erst nach Welt, dann nach Branche. null = nur Welt ueben. */
export function trainingFigure(world: WorldId, branch: Branch | null): TrainingFigure | null {
  const id = branch ? FIGURE_BY_WORLD[world][branch] : undefined;
  return id ? FIG[id] : null;
}

export const TRAINING_URL = "https://training.pagefoundry.de";

// ── Termine ─────────────────────────────────────────────────────────────────

export const APPOINTMENT_TYPES = ["wache_check", "seo_audit", "telefon_probe", "software_erst"] as const;
export type AppointmentType = (typeof APPOINTMENT_TYPES)[number];

export const APPOINTMENT_LABEL: Record<AppointmentType, string> = {
  wache_check: "Bestandsanalyse der Website",
  seo_audit: "Besprechung Sichtbarkeits-Befund / Scan",
  telefon_probe: "Probeanruf KI-Telefonassistenz",
  software_erst: "Erstgespräch Individuelle Software",
};

/** Welche Terminarten in welcher Welt erlaubt sind (Website-Demo bleibt DEMO_BOOKED). */
export const APPOINTMENTS_BY_WORLD: Record<WorldId, AppointmentType[]> = {
  WEBSITE: ["telefon_probe", "software_erst"],
  WACHE: ["wache_check", "seo_audit", "telefon_probe", "software_erst"],
  SICHTBAR: ["seo_audit", "wache_check", "telefon_probe", "software_erst"],
};

export const CROSS_SELL_IDS = ["telefon", "software", "sichtbar", "wache"] as const;
export const HARD_PARTS = ["opening", "bedarfsanalyse", "einwandbehandlung", "schlagfertigkeit", "abschluss"] as const;
export const HARD_PART_LABEL: Record<(typeof HARD_PARTS)[number], string> = {
  opening: "Opening", bedarfsanalyse: "Bedarfsanalyse", einwandbehandlung: "Einwandbehandlung", schlagfertigkeit: "Schlagfertigkeit", abschluss: "Abschluss",
};

/** Website-Recherche gilt fuer Wiedervorlagen so lange (danach neu suchen). */
export const WEBSITE_SEARCH_VALID_DAYS = 30;
/** Live-Befund aelter als das -> vor der Freigabe neu pruefen. */
export const FINDING_MAX_AGE_MS = 24 * 60 * 60 * 1000;
