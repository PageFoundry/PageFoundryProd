import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";

const TITLE = "SEO Hückeswagen";
const META_TITLE = "SEO Hückeswagen: Analyse, Technik & Google-Profil";
const DESCRIPTION =
  "SEO aus Hückeswagen für Betriebe im Bergischen Land: Technik, Suchinhalte und interne Links verbessern. Google-Profil-Paket 149 €. Kostenlose Erstberatung.";
const URL = "https://pagefoundry.de/seo-hueckeswagen";

const TAX_NOTE =
  "Alle Preise sind Endpreise. PageFoundry ist Kleinunternehmer nach § 19 UStG — es wird keine Umsatzsteuer ausgewiesen.";

export const metadata = createPageMetadata({
  path: "/seo-hueckeswagen",
  title: META_TITLE,
  description: DESCRIPTION,
  locale: "de_DE",
});

const data: ServiceLandingData = {
  eyebrow: "SEO · Hückeswagen",
  heroHeading: "SEO für Unternehmen in Hückeswagen und im Bergischen Land",
  heroSubline:
    "Für welche Suchanfragen erscheint Ihr Betrieb? Welche Ihrer Seiten zeigt Google dabei? Sie erhalten eine nach Dringlichkeit geordnete Liste mit dem Befund, der empfohlenen Änderung und einem Prüfschritt. Den Umfang der Analyse besprechen wir vorab. Das separate Google-Profil-Paket kostet 149 €.",
  heroActionLabel: "SEO-Analyse für meinen Betrieb anfragen",
  problem: {
    label: "Das Problem",
    heading: "Ein Befund aus meiner eigenen Website",
    points: [
      "Bei der Prüfung am 19. November 2026 enthielt meine Sitemap 25 Seiten. Google hatte beim letzten Abruf erst 18 erfasst.",
      "Ich prüfte die sieben neuen Adressen einzeln. Google kannte sie noch nicht. Ein Live-Test bestätigte, dass Google die neue Gastronomie-Seite abrufen konnte.",
      "Ich reichte die Sitemap erneut ein und beantragte für drei Seiten die Indexierung. Bei der Nachkontrolle zählt, welche Seiten Google tatsächlich aufgenommen hat.",
    ],
  },
  steps: {
    label: "So arbeite ich",
    heading: "Analyse zuerst. Dann Umsetzung",
    items: [
      {
        title: "Bestandsaufnahme",
        text: "Ich prüfe Technik, Inhalte und Sichtbarkeit Ihrer Seite und zeige, wo die größten Hebel liegen — ehrlich, auch wenn es heißt: hier lohnt sich wenig.",
      },
      {
        title: "Priorisierung",
        text: "Ich lege fest, welche Seiten und Suchintentionen zuerst bearbeitet werden: Snippets, Struktur, Technik, Inhalte — abgestimmt auf Ihr Angebot.",
      },
      {
        title: "Umsetzung & Kontrolle",
        text: "Ich setze die Maßnahmen um und beobachte, wie Impressionen, Klicks und Interaktion sich entwickeln. Weitere Optimierungsschritte vereinbare ich abhängig vom beauftragten Umfang.",
      },
    ],
  },
  included: {
    label: "Leistungsumfang",
    heading: "Diese Bereiche prüfen wir gemeinsam",
    items: [
      "Technisches SEO: Ladezeiten, Crawlbarkeit, Struktur, Meta-Daten",
      "Inhaltliches SEO: Suchintention, Titles, Descriptions, interne Verlinkung",
      "Lokale Auffindbarkeit: verständliche Standortangaben und konsistente Kontaktdaten",
      "Verständliche Berichte: was wurde gemacht, was hat es bewegt",
    ],
    note: "Je nach Auftrag erhalten Sie eine priorisierte Maßnahmenliste aus der Analyse, eine Dokumentation der tatsächlich geänderten Punkte aus der Umsetzung und eine Auswertung verfügbarer Suchdaten aus der Kontrolle. Der konkrete Umfang wird im Angebot festgelegt. Rankings, Klickzahlen oder Umsatzsteigerungen kann ich nicht garantieren.",
  },
  pricing: {
    label: "Preise", heading: "Google-Profil, technische Lesbarkeit oder neue Website",
    tiers: [
      {
        name: "Google-Profil-Paket",
        description: "Für Ihren Unternehmensauftritt auf Google.",
        price: "149 €",
        priceNote: "einmalig",
        features: ["Unternehmensprofil einrichten oder bereinigen", "Kategorien und Leistungen pflegen", "Fotos im Profil ergänzen", "Bewertungslink bereitstellen"],
        cta: { label: "Paket besprechen", href: "/consultation?package=google_profil&lang=de" },
      },
      {
        name: "AI-Readiness-Umsetzung",
        description: "Technische Befunde aus Ihrem Website-Check umsetzen.",
        price: "490 €",
        priceNote: "einmalig",
        features: ["llms.txt und, wo sinnvoll, JSON-LD korrigieren", "Bis zu 3 technische Befunde aus dem Report beheben", "Kompakte Informations- oder FAQ-Sektion einbauen oder überarbeiten", "Live-Prüfung der gelieferten Dateien mit Abschlussnachweis", "Eine Korrekturschleife für Umsetzungsfehler"],
        cta: { label: "Website-Check starten", href: "https://audit.pagefoundry.de" },
      },
      {
        name: "Gefunden",
        description: "Firmenwebsite mit lokaler SEO-Grundlage.",
        price: "1.390 €",
        priceNote: "Kauf, einmalig",
        highlight: true,
        features: ["Bis zu 5 Seiten mit Kontaktformular", "Lokale SEO-Grundlage", "Google-Unternehmensprofil eingerichtet"],
        alternative: {
          price: "390 € Einrichtung + 79 €/Monat",
          note: "Nur für Unternehmen · 24 Monate. 4 Änderungen / 45 Min pro Monat; ab Monat 25: 39 €/Monat mit 15 Min.",
          href: "/consultation?package=gefunden&modell=betreut&lang=de",
        },
        cta: { label: "Website besprechen", href: "/consultation?package=gefunden&modell=kauf&lang=de" },
      },
    ],
    footnote: `${TAX_NOTE} AI-Readiness: keine CMS-/Hosting-Migration oder Beschaffung von Zugängen, neuen Unterseiten, umfangreichen Texte oder Bildarbeiten. Keine Garantie für Rankings oder Erwähnungen in KI-Systemen. Befunde mit mehr als rund vier Arbeitsstunden erhalten nach Sichtung ein eigenes Angebot. Betreut: Domain ab Tag 1 auf Ihren Namen; Eigentum und Übergabepaket nach 24 Monaten oder Ablöse, jederzeit ablösbar; danach mit einem Monat Frist kündbar.`,
  },
  faq: {
    label: "FAQ",
    heading: "Häufige Fragen",
    items: [
      {
        q: "Garantieren Sie ein bestimmtes Ranking?",
        a: "Nein. Google entscheidet, welche Ergebnisse angezeigt werden. Ich verbessere die technischen und inhaltlichen Voraussetzungen und prüfe anschließend die Entwicklung der verfügbaren Messwerte.",
      },
      {
        q: "Was ist der erste Schritt?",
        a: "Mit der kostenlosen Erstberatung. Zusätzlich prüft mein Website-Check auf audit.pagefoundry.de öffentlich abrufbare Inhalte auf technische Lesbarkeit und Struktur. Sein Score misst keine tatsächlichen Platzierungen oder Erwähnungen bei Google oder KI-Diensten.",
      },
      {
        q: "Unterscheidet sich lokales SEO von normaler Optimierung?",
        a: "Lokale Suche ergänzt das Angebot um einen Standortbezug. Ich prüfe beispielsweise, ob eine Seite zu einer Anfrage aus Hückeswagen, Remscheid oder Wermelskirchen passt und ob Leistungen und Einzugsgebiet verständlich beschrieben sind.",
      },
      {
        q: "Bringt SEO sofort etwas?",
        a: "Technische Änderungen lassen sich direkt prüfen. Bis Google Seiten erneut verarbeitet und sich Suchdaten verändern, kann deutlich mehr Zeit vergehen. Einen festen Termin für bessere Rankings verspreche ich nicht.",
      },
    ],
  },
  cta: {
    heading: "Erst sehen, dann optimieren",
    text: "Kostenlose Erstberatung: Ich schaue mir Ihre Sichtbarkeit an und sage Ihnen, ob und wo SEO bei Ihnen Hebel hat — ehrlich und ohne Verkaufsdruck.",
  },
  auditHint: true,
  related: {
    label: "Passende Seiten",
    items: [
      { label: "Webdesign Bergisches Land", href: "/webdesign-bergisches-land" },
      { label: "Website-Wache", href: "/website-wache" },
      { label: "KI-Sichtbarkeits-Check", href: "https://audit.pagefoundry.de" },
    ],
  },
};

export default function SeoHueckeswagenPage() {
  return (
    <>
      <JsonLd
        data={{
          ...getServiceSchema({ name: TITLE, description: DESCRIPTION, url: URL }),
          areaServed: [
            { "@type": "City", name: "Hückeswagen" },
            { "@type": "City", name: "Remscheid" },
            { "@type": "City", name: "Wermelskirchen" },
            { "@type": "City", name: "Wipperfürth" },
          ],
        }}
      />
      <ServiceLanding data={data} centered seo={{ breadcrumb: [{ name: TITLE, path: "/seo-hueckeswagen" }] }} />
    </>
  );
}
