import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";

const TITLE = "KI-Telefonassistenz";
const META_TITLE = "KI-Telefonassistent für Betriebe: 790 € + 249 €/Monat";
const DESCRIPTION =
  "KI-Telefonassistent für Handwerk, Gastronomie und Werkstätten: nimmt Anrufe an, erfasst das Anliegen, bucht Termine. 790 € Einrichtung, 249 €/Monat.";
const URL = "https://pagefoundry.de/ki-telefonassistenz";

const TAX_NOTE =
  "Alle Preise sind Endpreise. Als Kleinunternehmer nach § 19 UStG weise ich keine Umsatzsteuer aus.";

export const metadata = createPageMetadata({
  path: "/ki-telefonassistenz",
  title: META_TITLE,
  description: DESCRIPTION,
  locale: "de_DE",
});

const data: ServiceLandingData = {
  eyebrow: "KI-Telefonassistenz",
  heroHeading: "KI-Telefon\u00ADassistent: Anrufe annehmen, Anliegen erfassen, Rückrufe vorbereiten.",
  heroSubline:
    "Wenn Sie gerade nicht ans Telefon können, nimmt meine KI-Telefonassistenz den Anruf an. Sie fragt nach dem Anliegen, bucht auf Wunsch einen Termin und schickt Ihnen die Angaben für den Rückruf. Sie läuft über eine echte Festnetznummer oder über Ihre bestehende Nummer.",
  heroNote: (
    <>
      Live testen: Rufen Sie{" "}
      <a href="tel:+4921928743999" className="text-pfAccent underline underline-offset-4">02192 8743999</a>{" "}
      an. Dort nimmt die Assistenz ab.
    </>
  ),
  problem: {
    label: "Das Problem",
    heading: "Im Tagesgeschäft bleibt wenig Zeit für das Telefon.",
    points: [
      "Beim Kunden, in der Küche oder nach Feierabend klingelt das Telefon ins Leere. Wer niemanden erreicht, ruft oft beim nächsten Betrieb an.",
      "Viele legen beim Anrufbeantworter auf, ohne etwas zu sagen. Dann fehlen Name und Anliegen für den Rückruf.",
      "Eine eigene Kraft nur für das Telefon ist für einen kleinen Betrieb teuer und auch nicht jeden Abend da.",
    ],
  },
  steps: {
    label: "So funktioniert's",
    heading: "So nimmt die Assistenz Ihre Anrufe an.",
    items: [
      {
        title: "Nummer & Weiterleitung",
        text: "Sie bekommen eine eigene Festnetznummer, oder Sie leiten Ihre bestehende Nummer auf die Assistenz um. Die technische Einrichtung übernehme ich.",
      },
      {
        title: "KI nimmt an & versteht",
        text: "Die Assistenz meldet sich mit dem Namen Ihres Betriebs, sagt an, dass ein digitaler Assistent spricht, und fragt nach dem Anliegen. Auf Wunsch trägt sie einen Termin direkt in Ihren Kalender ein.",
      },
      {
        title: "Sie werden benachrichtigt",
        text: "Nach jedem Anruf bekommen Sie eine Nachricht mit Name, Anliegen und Wunschtermin. So haben Sie alles für den Rückruf beisammen.",
      },
    ],
  },
  included: {
    label: "Leistungsumfang",
    heading: "Was eingerichtet wird.",
    items: [
      "Eigene Festnetznummer oder Weiterleitung Ihrer bestehenden Nummer",
      "Auf Ihren Betrieb abgestimmter Gesprächsleitfaden",
      "Terminbuchung mit Prüfung auf freie Zeiten",
      "Name und Anliegen werden auch ohne Termin aufgenommen",
      "Sofort-Benachrichtigung pro Anruf",
      "Anpassungen an Ansage und Ablauf nach dem Start",
    ],
    note: "Datenschutz: Die Assistenz ist auf geschäftliche Anrufe ausgelegt und sagt Anrufern klar an, dass ein digitaler Assistent antwortet. Den passenden Datenschutz- und Auftragsverarbeitungsrahmen stimme ich vor dem Start gemeinsam ab.",
  },
  pricing: {
    label: "Preise",
    heading: "Einmal einrichten, dann ein fester Monatspreis.",
    tiers: [
      {
        name: "Einrichtung",
        price: "790 €",
        priceNote: "einmalig",
        features: [
          "Komplette technische Einrichtung",
          "Eigene Festnetznummer oder Weiterleitung",
          "Individueller Gesprächsleitfaden",
          "Anbindung an Terminbuchung & Benachrichtigung",
        ],
      },
      {
        name: "Betrieb",
        price: "249 €",
        priceNote: "pro Monat",
        highlight: true,
        features: [
          "Laufender Betrieb der Assistenz",
          "300 Gesprächsminuten inklusive",
          "Danach 0,45 € je weitere Minute",
          "Laufende Anpassungen des Ablaufs",
        ],
      },
    ],
    footnote: TAX_NOTE,
  },
  faq: {
    label: "FAQ",
    heading: "Häufige Fragen.",
    items: [
      {
        q: "Was kostet ein KI-Telefonassistent?",
        a: "790 € Einrichtung und 249 € im Monat. Enthalten sind 300 Gesprächsminuten, jede weitere Minute kostet 0,45 €. Alle Preise sind Endpreise.",
      },
      {
        q: "Kann der Assistent Termine buchen?",
        a: "Ja. Die Assistenz prüft freie Zeiten und bucht auf Wunsch direkt einen Termin in Ihren Kalender. Kommt kein Termin zustande, erfasst sie Name, Anliegen und Rückrufwunsch.",
      },
      {
        q: "Klingt das wie ein Roboter?",
        a: "Sie spricht in normalen Sätzen und meldet sich in Ihrem Namen. Gleich zu Beginn hören Anrufer, dass ein digitaler Assistent am Apparat ist.",
      },
      {
        q: "Was passiert, wenn die KI nicht weiterweiß?",
        a: "Dann nimmt sie Name, Anliegen und Rückrufwunsch auf und schickt Ihnen alles weiter. Den Rest klären Sie im Rückruf selbst.",
      },
      {
        q: "Kann ich meine vorhandene Nummer behalten?",
        a: "Ja. Sie können Ihre bestehende Nummer auf die Assistenz umleiten oder eine eigene Festnetznummer von mir nutzen.",
      },
      {
        q: "Für wen lohnt sich das?",
        a: "Für Betriebe, bei denen viele Anrufe kommen, aber selten jemand frei ist, zum Beispiel Gastronomie, Friseure, Werkstätten und Handwerk.",
      },
    ],
  },
  cta: {
    heading: "Wie soll Ihre Telefon\u00ADassistenz arbeiten?",
    text: "In einem kurzen, kostenlosen Gespräch kläre ich, wie Ihre Anrufe heute laufen und wie die Assistenz konkret aussehen würde.",
  },
  related: {
    label: "Passende Seiten",
    items: [
      { label: "Website für Handwerker", href: "/website-fuer-handwerker" },
      { label: "Website für Restaurants und Cafés", href: "/website-fuer-gastronomie" },
      { label: "Website-Wache", href: "/website-wache" },
      { label: "Individuelle Software", href: "/individuelle-software" },
    ],
  },
};

export default function KiTelefonassistenzPage() {
  return (
    <>
      <JsonLd
        data={{
          ...getServiceSchema({ name: TITLE, description: DESCRIPTION, url: URL }),
          offers: [
            { "@type": "Offer", name: "Einrichtung, einmalig", price: 790, priceCurrency: "EUR" },
            {
              "@type": "Offer",
              name: "Betrieb pro Monat, 300 Gesprächsminuten inklusive, danach 0,45 € je Minute",
              price: 249,
              priceCurrency: "EUR",
            },
          ],
        }}
      />
      <ServiceLanding data={data} seo={{ breadcrumb: [{ name: TITLE, path: "/ki-telefonassistenz" }] }} />
    </>
  );
}
