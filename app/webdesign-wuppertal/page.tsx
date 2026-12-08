import Link from "next/link";
import TheLoftExampleLink from "@/components/landing/TheLoftExampleLink";
import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";
import { regionalPricing, regionalReferences } from "@/lib/seo/regionalWebdesign";

const TITLE = "Webdesign Wuppertal";
const META_TITLE = "Webdesigner für Wuppertal: Website erstellen lassen ab 790 €";
const DESCRIPTION =
  "Website erstellen lassen in Wuppertal: Festpreis ab 790 €, Vorschau vor der Abnahme, eine Person von der Planung bis zum Betrieb. Projekt vor Ort: The Loft.";
const PATH = "/webdesign-wuppertal";

export const metadata = createPageMetadata({ path: PATH, title: META_TITLE, description: DESCRIPTION, locale: "de_DE" });

const data: ServiceLandingData = {
  eyebrow: "Webdesign · Wuppertal",
  heroHeading: "Webdesign für Wuppertal: ein Ansprech\u00ADpartner, feste Preise, ein Projekt vor Ort.",
  heroSubline:
    "In Wuppertal gibt es viele Agenturen. PageFoundry ist keine: Wer bei mir eine Website erstellen lässt, hat eine Person, die plant, baut und betreut, zu veröffentlichten Festpreisen. Ein Projekt in Wuppertal habe ich bereits umgesetzt: den Website-Relaunch für The Loft Brunch and Lunch. Ich arbeite in Hückeswagen, Termine in Wuppertal sind nach Absprache möglich.",
  heroNote: <TheLoftExampleLink />,
  problem: {
    label: "Ausgangslage",
    heading: "Was vor einem Website-Projekt geklärt sein sollte.",
    points: [
      "Wer ist nach dem Start zuständig? Bei mir bleibt es bei einer Person, von der Planung bis zum Betrieb.",
      "Was kostet es am Ende? Meine drei Stufen haben veröffentlichte Festpreise. Mehrarbeit stimme ich vorher ab.",
      "Braucht die Seite ein großes System? Für The Loft habe ich ein WordPress-Theme mit Plugin-Stack durch eine statische Website ersetzt. Ob das auch bei Ihnen passt, hängt von Ihren Inhalten ab.",
    ],
  },
  steps: {
    label: "Zusammenarbeit",
    heading: "Drei Schritte bis zur fertigen Website.",
    items: [
      {
        title: "Erstgespräch",
        text: "Per Telefon, Video oder nach Absprache bei Ihnen in Wuppertal. Ich kläre Ziel, Inhalte und die passende Stufe.",
      },
      {
        title: "Vorschau",
        text: "Bevor etwas online geht, sehen Sie Seitenplan und Vorschau mit Ihren echten Inhalten. Eine Runde Korrekturen gehört dazu.",
      },
      {
        title: "Start und Betrieb",
        text: "Nach Ihrer Abnahme geht die Website online. Auf Wunsch übernehme ich Hosting, Domain, Backups und Überwachung.",
      },
    ],
  },
  included: {
    label: "Umfang",
    heading: "Was Sie bekommen.",
    items: [
      "Website in einer von drei Stufen mit festem Umfang",
      "Mobile Umsetzung mit direktem Anruf-, WhatsApp- und Kontaktweg",
      "Ab der Stufe Gefunden mit lokaler SEO-Grundlage und Google-Unternehmensprofil",
      "Ein fester Ansprechpartner aus Hückeswagen",
    ],
    note: "Inhalte, Bildmaterial, Seitenzahl und die Betreuung danach stehen im Angebot. Rankings oder eine bestimmte Zahl an Anfragen garantiere ich nicht.",
  },
  pricing: regionalPricing,
  faq: {
    label: "Fragen zur Zusammenarbeit",
    heading: "Fragen zum Website-Projekt in Wuppertal.",
    items: [
      {
        q: "Kommen Sie für Termine nach Wuppertal?",
        a: "Ja, nach Absprache. Zwischenstände stimme ich per Telefon, WhatsApp oder Video ab, damit niemand für jede Kleinigkeit fahren muss.",
      },
      {
        q: "Welches Projekt haben Sie in Wuppertal umgesetzt?",
        a: (
          <>
            Den Relaunch der Website von The Loft Brunch and Lunch. Vorher lief dort ein WordPress-Theme mit Plugin-Stack, heute eine statische Website mit klarer Führung zu Atmosphäre, Öffnungszeiten und Speisekarte. Live seit Juni 2026. Die{" "}
            <Link href="/projekte/the-loft" className="text-pfAccent underline underline-offset-4">Projektseite</Link> zeigt den dokumentierten Stand.
          </>
        ),
        aText:
          "Den Relaunch der Website von The Loft Brunch and Lunch. Vorher lief dort ein WordPress-Theme mit Plugin-Stack, heute eine statische Website mit klarer Führung zu Atmosphäre, Öffnungszeiten und Speisekarte. Live seit Juni 2026. Die Projektseite zeigt den dokumentierten Stand.",
      },
      {
        q: "Bauen Sie auch für Betriebe außerhalb der Gastronomie?",
        a: "Ja. Die Stufen gelten unabhängig von der Branche, etwa für Handwerk, Dienstleister und Einzelhandel. Das zweite dokumentierte Projekt ist Carbon Care aus der Fahrzeugaufbereitung, mit Landingpage und eigener Rechnungssoftware.",
      },
      {
        q: "Übernehmen Sie eine bestehende WordPress-Website?",
        a: (
          <>
            Ich prüfe zuerst, ob die Basis brauchbar ist. Wenn ja, optimiere ich gezielt. Wenn nicht, baue ich neu in einer der drei Stufen. Mehr dazu auf der Seite{" "}
            <Link href="/website-rettung" className="text-pfAccent underline underline-offset-4">Bestehende Website überarbeiten</Link>.
          </>
        ),
        aText:
          "Ich prüfe zuerst, ob die Basis brauchbar ist. Wenn ja, optimiere ich gezielt. Wenn nicht, baue ich neu in einer der drei Stufen. Mehr dazu auf der Seite Bestehende Website überarbeiten.",
      },
    ],
  },
  references: regionalReferences && { ...regionalReferences, items: [...regionalReferences.items].reverse() },
  related: {
    label: "Weitere Seiten",
    items: [
      { label: "Projekt The Loft", href: "/projekte/the-loft" },
      { label: "Website für Restaurants und Cafés", href: "/website-fuer-gastronomie" },
      { label: "Webdesign im Bergischen Land", href: "/webdesign-bergisches-land" },
      { label: "Bestehende Website überarbeiten", href: "/website-rettung" },
      { label: "SEO aus Hückeswagen", href: "/seo-hueckeswagen" },
    ],
  },
  cta: {
    heading: "Was soll Ihre Website in Wuppertal leisten?",
    text: "Nach dem kostenlosen Erstgespräch wissen Sie, welche Stufe zu Ihrem Vorhaben passt und was sie kostet.",
  },
  auditHint: true,
};

export default function WebdesignWuppertalPage() {
  return (
    <>
      <JsonLd data={{
        ...getServiceSchema({ name: TITLE, description: DESCRIPTION, url: `https://pagefoundry.de${PATH}` }),
        areaServed: { "@type": "City", name: "Wuppertal" },
      }} />
      <ServiceLanding
        data={data}
        seo={{ breadcrumb: [{ name: "Webdesign Bergisches Land", path: "/webdesign-bergisches-land" }, { name: TITLE, path: PATH }] }}
      />
    </>
  );
}
