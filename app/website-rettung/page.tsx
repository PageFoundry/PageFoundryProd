import { regionalPricing } from "@/lib/seo/regionalWebdesign";
import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";

const TITLE = "Bestehende Website neu — Analyse und Relaunch";
const DESCRIPTION =
  "Bestehende Website überarbeiten oder neu bauen: Analyse, Vorschau vor der Entscheidung, Relaunch in drei Festpreis-Stufen ab 790 €.";
const URL = "https://pagefoundry.de/website-rettung";

const TAX_NOTE =
  "Alle Preise sind Endpreise. Als Kleinunternehmer nach § 19 UStG weise ich keine Umsatzsteuer aus.";

export const metadata = createPageMetadata({
  path: "/website-rettung",
  title: TITLE,
  description: DESCRIPTION,
  locale: "de_DE",
});

const data: ServiceLandingData = {
  eyebrow: "Website-Rettung",
  heroHeading: "Ihre bestehende Website. Mit einer passenden neuen Basis.",
  heroSubline:
    "Ich analysiere Ihre bestehende Website und kläre, welche Inhalte und Funktionen erhalten bleiben. Für den Neubau gelten dieselben drei Stufen wie für neue Websites: Sichtbar, Gefunden und Gebucht. Sie erhalten eine Vorschau vor der Entscheidung.",
  problem: {
    label: "Das Problem",
    heading: "Typische Schwächen älterer Websites.",
    points: [
      "Wer die Seite öffnet, sieht nicht auf Anhieb, was Sie anbieten, und schließt sie wieder.",
      "Auf dem Handy ist sie kaum zu bedienen, obwohl viele Besucher genau dort suchen.",
      "Es fehlt ein klarer Weg zum Kontakt, etwa ein Anruf-Button, der sofort ins Auge fällt.",
    ],
  },
  steps: {
    label: "So funktioniert's",
    heading: "Von der Analyse zum Neustart.",
    items: [
      {
        title: "Analyse & Vorschau",
        text: "Ich gehe Ihre jetzige Website durch und zeige Ihnen in einer Vorschau, wie die neue aussehen könnte. Entscheiden müssen Sie sich erst danach.",
      },
      {
        title: "Neue Seite bauen",
        text: "In der vereinbarten Stufe baue ich die Seite neu auf: klar gegliedert, gut lesbar auf dem Handy und mit einem Kontaktweg, den niemand suchen muss.",
      },
      {
        title: "Online gehen",
        text: "Ich schalte die neue Website frei und binde Impressum und Datenschutz ein. Basis-SEO ist in jeder Stufe enthalten; lokale SEO und das Google-Unternehmensprofil kommen ab Gefunden dazu.",
      },
    ],
  },
  included: {
    label: "Leistungsumfang",
    heading: "Vom Bestand zum vereinbarten Neubau.",
    items: [
      "Analyse Ihrer bestehenden Website",
      "Konkrete Vorschau vor der Entscheidung",
      "Neubau in der Stufe, die zu Ihrem Umfang passt",
      "Mobile Umsetzung",
      "Anruf, WhatsApp und Kontakt gut sichtbar",
      "Basis-SEO, ab Gefunden lokale SEO",
    ],
    note: "Sichtbar umfasst eine Seite, Gefunden bis zu fünf Seiten. Gebucht umfasst bis zu zehn Inhaltsseiten oder bis zu fünf Seiten mit genau einem Standardmodul. Den Umfang lege ich mit Ihnen vorab fest.",
  },
  pricing: regionalPricing,
  faq: {
    label: "FAQ",
    heading: "Häufige Fragen.",
    items: [
      {
        q: "Sehe ich vorher, wie es aussieht?",
        a: "Ja. Bevor Sie sich entscheiden, sehen Sie eine Vorschau der neuen Seite.",
      },
      {
        q: "Kann ich meine Inhalte und Bilder behalten?",
        a: "Ja, vorhandene Inhalte und Bilder übernehme ich, wo sinnvoll, und ergänze, was fehlt.",
      },
      {
        q: "Wie lange dauert das?",
        a: "Ein Neubau ist in der Regel nach rund 10–14 Tagen online. Das Tempo bestimmen vor allem Ihre Inhalte und Freigaben: Je früher sie da sind, desto schneller geht es.",
      },
      {
        q: "Was ist mit laufender Pflege?",
        a: "Sie wählen Kauf mit optionalem Betrieb für 25 €/Monat oder die betreute Variante für Unternehmen über 24 Monate.",
      },
    ],
  },
  cta: {
    heading: "Soll ich Ihre bestehende Website prüfen?",
    text: "Schicken Sie mir vorab den Link zu Ihrer Website. Im kostenlosen Erstgespräch erfahren Sie, was ich zuerst ändern würde und ob sich ein Neubau überhaupt lohnt.",
  },
  auditHint: true,
  related: {
    label: "Passende Seiten",
    items: [
      { label: "Webdesign Bergisches Land", href: "/webdesign-bergisches-land" },
      { label: "SEO Hückeswagen", href: "/seo-hueckeswagen" },
      { label: "Website-Wache", href: "/website-wache" },
      { label: "Website-Kosten", href: "/website-kosten" },
      { label: "Website für Restaurants und Cafés", href: "/website-fuer-gastronomie" },
    ],
  },
};

export default function WebsiteRettungPage() {
  return (
    <>
      <JsonLd data={getServiceSchema({ name: TITLE, description: DESCRIPTION, url: URL })} />
      <ServiceLanding data={data} seo={{ breadcrumb: [{ name: "Bestehende Website überarbeiten", path: "/website-rettung" }] }} />
    </>
  );
}
