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
  | "beratung" | "logistik" | "reinigung" | "bestattung" | "freizeit" | "dienstleistung"
  | "agentur" | "it" | "industrie" | "landwirtschaft" | "verein";

// Overture-Kategorien sind snake_case ("family_practice", "it_service_and_computer_repair").
// t(): ganzes Teilwort, p(): Teilwort-Anfang. Kein freier Teilstring mehr (vorher traf "pub"
// auch "publishing", "inn" auch "dinner"). Reihenfolge = Vorrang (spezifisch vor allgemein).
const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const t = (...w: string[]) => new RegExp(`(^|_)(${w.map(esc).join("|")})(_|$)`);
const p = (...w: string[]) => new RegExp(`(^|_)(${w.map(esc).join("|")})`);

const BRANCH_RULES: Array<[Branch, RegExp]> = [
  // Pflege vor Gesundheit
  ["pflege", p("home_health", "nursing", "senior", "elder", "assisted_living", "caregiver", "hospice", "outpatient_care", "retirement_home")],
  ["bestattung", p("funeral", "cemetery", "crematorium", "monument")],
  // Geschaefte, die sonst ueber ein Teilwort falsch landen ("photograph" -> Agentur, "warehouse" -> Logistik)
  ["handel", t("camera_and_photography_store", "warehouse_club_store")],
  // Kfz (Vertragshaendler "auto_dealer" filtert schon der Import)
  ["auto", p("automotive", "auto_", "car_", "tire", "motorcycle", "driving_school", "towing", "vehicle", "truck_dealer", "forklift", "trailer_rental", "recreational_vehicle", "truck_repair", "emissions_inspection", "mobile_dent", "trailer_dealer", "boat_dealer", "scooter_dealer", "brake")],
  ["hotel", p("hotel", "motel", "guest_house", "bed_and_breakfast", "hostel", "lodging", "holiday_park", "campground", "resort", "cottage", "vacation_rental")],
  ["hotel", t("inn")],
  ["gastro", p("restaurant", "cafe", "coffee", "bakery", "bistro", "brewery", "pizza", "food", "catering", "caterer", "butcher", "ice_cream", "confectionery", "winery", "beer", "diner", "steakhouse", "snack", "imbiss", "gastropub", "lounge", "tea_room", "chocolatier")],
  ["gastro", t("bar", "pub")],
  ["bau", p("construction", "contractor", "demolition", "scaffolding", "excavation", "masonry", "concrete", "drywall", "structural", "home_developer", "well_drilling", "stucco")],
  ["handwerk", p("roofing", "plumbing", "electrician", "hvac", "painting", "carpenter", "flooring", "tiling", "glass", "locksmith", "landscaping", "gardener",
    "metal", "welding", "joinery", "window", "door", "heating", "chimney", "solar", "insulation", "upholster", "cabinet", "handyman", "plaster",
    "bathroom_remodeling", "kitchen_remodeling", "remodeling", "tree_service", "powder_coating", "sign_making", "fence", "awning", "elevator_service",
    "goldsmith", "tailor", "sewing", "mobile_phone_repair", "appliance_repair", "bike_repair", "home_service", "fire_protection", "security_systems",
    "home_security", "home_inspector", "3d_printing", "shoe_repair", "watch_repair", "key_", "blacksmith", "stone_mason", "welder", "turnery", "knife_sharpening", "bookbinding", "pressure_washing", "fire_and_water_damage", "blueprinter")],
  ["reinigung", p("cleaning", "janitorial", "laundry", "dry_clean", "pest_control", "recycling", "waste")],
  ["beauty", p("hair", "barber", "beauty", "nail", "cosmetic", "massage", "tattoo", "piercing", "tanning", "eyelash", "waxing", "makeup", "esthetician", "sauna", "wellness")],
  ["beauty", t("spa")],
  ["gesundheit", p("doctor", "dental", "dentist", "physical_therapy", "physiotherap", "psychotherap", "clinic", "medical", "veterinar", "optometr", "optician",
    "hearing", "pharmacy", "chiropract", "osteopath", "naturopath", "alternative_medicine", "speech_therap", "occupational_therap", "midwife", "orthodont",
    "family_practice", "internal_medicine", "psycholog", "psychiatr", "child_psychiatr", "podiatr", "foot_care", "nutrition", "health", "obstetric",
    "gynecolog", "ophthalmolog", "dermatolog", "neurolog", "orthoped", "urolog", "otolaryngolog", "ear_nose", "cardiolog", "radiolog", "surgery",
    "laborator", "patholog", "hypnotherap", "reiki", "homeopath", "acupunct", "occupational_medicine", "ambulance", "physician", "therap", "rehabilitation", "addiction_rehabilitation", "diagnostic", "pain_management", "anesthesiolog", "gastroenterolog", "maternity", "weight_loss")],
  ["gesundheit", t("counseling", "family_counseling", "marriage_or_relationship_counseling")],
  ["immobilien", p("real_estate", "property_management", "apartment", "housing", "condominium", "storage_facility", "coworking")],
  ["logistik", p("freight", "logistics", "trucking", "courier", "mover", "moving", "shipping", "warehouse", "transport", "distribution_service", "import_export", "exporter", "limo_service", "taxi")],
  ["it", p("information_technology", "it_service", "software", "web_hosting", "internet_service", "telecommunication", "telephone_service", "automation_service", "computer", "data_")],
  ["agentur", p("advertising", "media_agency", "marketing", "web_design", "graphic_design", "design_service", "interior_design", "product_design", "printing_service",
    "commercial_printer", "video_film", "broadcasting", "media_news", "radio_station", "media_service", "talent_agency", "b2b_promotional", "photograph", "public_relations", "publisher", "animation_studio", "theatrical_production")],
  ["industrie", p("manufactur", "industrial", "plastics", "machinery", "chemical", "steel", "pharmaceutical_company", "biotechnology", "energy_company", "b2b_energy",
    "wholesale", "wholesaler", "supplier", "electrical_wholesaler", "machine_and_tool", "sawmill", "commercial_industrial", "b2b_water", "environmental")],
  ["landwirtschaft", p("farm", "forestry", "agricultur", "livestock", "horse", "equestrian", "firewood", "vineyard", "nursery_and_garden")],
  ["verein", p("social_club", "choir", "soccer_club", "martial_arts_club", "sports_club", "club_")],
  ["verein", t("club", "association", "band_orchestra_symphony")],
  ["beratung", p("tax", "accountant", "accounting", "bookkeep", "attorney", "lawyer", "law_firm", "legal", "notary", "consult", "insurance", "financial", "architect",
    "engineer", "civil_engineer", "land_surveying", "professional_service", "b2b_business_management", "b2b_human_resource", "employment_agency", "temp_agency",
    "appraisal", "translation", "translating", "life_coach", "health_coaching", "career_counseling", "trusts", "divorce", "criminal_defense", "mediator",
    "private_investigation", "investment", "holding_company", "typing_service", "b2b_service", "occupational_safety")],
  ["handel", p("store", "shop", "boutique", "florist", "retail", "jewel", "optic", "furniture", "bookstore", "gift", "clothing", "shoe", "bicycle", "market",
    "kiosk", "greengrocer", "delicatessen", "gold_buyer", "lottery", "business_office_supplies", "auction_house", "e_commerce", "beverage_supplier", "fishmonger", "coin_dealer")],
  ["freizeit", p("gym", "fitness", "yoga", "pilates", "dance", "sport", "school", "tutor", "music", "event", "pet_", "dog_", "child_care", "day_care", "travel",
    "tour_operator", "sightseeing", "bus_tour", "artist", "art_gallery", "wedding", "magician", "recording", "performing_arts", "theatre", "theater", "festival",
    "casino", "golf", "swimming", "meditation", "museum", "cinema", "movie", "nightlife", "escape_room", "bowling", "riding", "amusement_park", "scuba", "archery", "shooting_range", "tennis", "badminton", "handball", "pool_hall", "zoo", "vocal_coach", "circus", "hiking")],
  ["freizeit", t("dj", "dj_service")],
  ["dienstleistung", p("security_service", "rental_service", "party_equipment", "machine_and_tool_rental", "service")],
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
  beratung: "Beratung & Kanzlei", logistik: "Transport & Logistik", reinigung: "Reinigung & Entsorgung", bestattung: "Bestattung",
  freizeit: "Freizeit & Bildung", dienstleistung: "Dienstleistung", agentur: "Agentur & Medien", it: "IT & Telekom",
  industrie: "Industrie & Großhandel", landwirtschaft: "Landwirtschaft", verein: "Verein",
};

const TELEFON_BRANCHES = new Set<Branch>(["handwerk", "bau", "beauty", "gesundheit", "immobilien", "auto"]);
const SOFTWARE_BRANCHES = new Set<Branch>(["pflege", "logistik", "reinigung", "bau", "industrie"]);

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
  WEBSITE: { gastro: "baecker", gesundheit: "physio", pflege: "physio", auto: "autohaus", beratung: "it-boss", dienstleistung: "it-boss", it: "it-boss", agentur: "it-boss" },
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
