import type { ServiceLandingData } from "@/components/landing/ServiceLanding";
import { websiteStages, formatEuro, taxNoteDe } from "@/lib/websitePricing";

export const regionalPricing: ServiceLandingData["pricing"] = {
  label: "Preise",
  heading: "Drei Stufen. Kauf oder Betreuung.",
  tiers: websiteStages.map((stage) => ({
    name: stage.name + " — " + stage.de,
    price: formatEuro(stage.purchase),
    priceNote: "Kauf, einmalig",
    highlight: stage.id === "gefunden",
    features: [stage.scope, `Betreut (nur Unternehmen): ${formatEuro(stage.setup)} Einrichtung + ${formatEuro(stage.monthly)}/Monat, 24 Monate`, `${stage.changes} pro Monat; ab Monat 25: ${formatEuro(stage.later)}/Monat (${stage.laterChanges})`],
  })),
  footnote: `${taxNoteDe} In allen Stufen: mobile Umsetzung, Kontakt per WhatsApp und Anruf, Karte, eingebundenes Impressum und Datenschutz, Basis-SEO; ab Gefunden zusätzlich das eingerichtete Google-Unternehmensprofil. Die Betreuung ist Unternehmen vorbehalten und läuft mindestens 24 Monate. Abgedeckt sind darin Hosting, Domain, SSL-Zertifikat, Backups und Überwachung, dazu ein Monatsbericht und das Änderungskontingent. Ihre Domain ist von Beginn an auf Sie registriert. Eigentümer der Website werden Sie mit dem Kauf, mit einer jederzeit möglichen Ablöse oder nach 24 Monaten, jeweils samt Übergabepaket. Ab Monat 25 gilt eine Kündigungsfrist von einem Monat. Kleine Text- oder Bildänderungen erledige ich innerhalb von 72 Stunden, nachdem vollständige und freigegebene Angaben vorliegen; eine Reaktionszeitgarantie gibt es nicht. Mehrarbeit stimme ich vorher mit Ihnen ab; sie kostet 19 € je angefangene 15 Minuten. Einzelheiten regelt das Angebot.`,
};

export const regionalReferences: ServiceLandingData["references"] = {
  heading: "Echte Projekte, nachvollziehbarer Umfang.",
  items: [
    {
      name: "Carbon Care · Fahrzeugaufbereitung",
      text: "Individuelle Rechnungssoftware mit Rechnungen, Status und Zahlungsstand. Die Anwendung läuft im Tagesbetrieb. Die Projektseite zeigt den dokumentierten Umfang mit Beispieldaten.",
      href: "/projekte/carbon-care",
      label: "Projekt Carbon Care ansehen",
    },
    {
      name: "The Loft · Gastronomie in Wuppertal",
      text: "Relaunch einer WordPress-Website als statische Seite. Atmosphäre, Besuchsinformationen und Zugang zur Speisekarte stehen im Mittelpunkt; ein WordPress-Plugin-Stack wird dafür nicht benötigt.",
      href: "/projekte/the-loft",
      label: "Projekt The Loft ansehen",
    },
  ],
};
