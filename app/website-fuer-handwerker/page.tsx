import Link from "next/link";
import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";
import { regionalPricing, regionalReferences } from "@/lib/seo/regionalWebdesign";

const TITLE = "Website für Handwerker";
const META_TITLE = "Website für Handwerker zum Festpreis ab 790 €";
const DESCRIPTION =
  "Website für Handwerksbetriebe: Leistungen, Einsatzgebiet und Kontaktweg klar geordnet. Festpreis ab 790 €, online nach rund 10–14 Tagen.";
const PATH = "/website-fuer-handwerker";

export const metadata = createPageMetadata({ path: PATH, title: META_TITLE, description: DESCRIPTION, locale: "de_DE" });

const data: ServiceLandingData = {
  eyebrow: "Websites für das Handwerk",
  heroHeading: "Website für Handwerker: Leistungen, Einsatzgebiet, Anfrage.",
  heroSubline:
    "Bevor Interessenten anrufen, suchen sie auf Ihrer Website drei Antworten: ob Sie diese Arbeit übernehmen, ob Sie in ihren Ort kommen und wie man Sie am schnellsten erreicht. Ich baue Handwerker-Websites zum Festpreis, auf denen diese Antworten auch auf dem Handy sofort zu sehen sind. Änderungen und Betrieb übernehme ich danach auf Wunsch ebenfalls.",
  problem: {
    label: "Ausgangslage",
    heading: "Wo Interessenten auf Handwerker-Websites aufgeben.",
    points: [
      "Alle Leistungen stecken in einem langen Absatz. Ob Sie Reparaturen annehmen, nur sanieren oder auch neu bauen, muss sich der Besucher selbst zusammensuchen.",
      "Kein Wort dazu, in welchen Orten Sie arbeiten. Wer zwei Orte weiter wohnt, fragt im Zweifel beim nächsten Betrieb an.",
      "Kontakt gibt es nur über das Festnetz zu Bürozeiten oder über ein langes Formular. Während Sie auf der Baustelle stehen, sucht der Interessent schon weiter.",
    ],
  },
  steps: {
    label: "Ablauf",
    heading: "Vom Erstgespräch bis zur Abnahme.",
    items: [
      {
        title: "Leistungen klären",
        text: "Ich frage Sie, welche Aufträge Sie sich öfter wünschen, welche Sie nicht annehmen und wie weit Sie fahren. Daraus ergibt sich, welche Leistungen einen eigenen Abschnitt oder eine eigene Seite bekommen.",
      },
      {
        title: "Entwurf zeigen",
        text: "Mit Ihren Fotos von Baustellen und fertigen Arbeiten setze ich die Seiten um. Den Stand sehen Sie über einen Vorschau-Link, und eine Korrekturrunde ist eingeplant, bevor etwas online geht.",
      },
      {
        title: "Kontakt testen",
        text: "Vor dem Start teste ich auf dem Handy Anruf und WhatsApp direkt von der Seite aus, ab Gefunden auch das Kontaktformular. Abgenommen wird mit einer Prüfliste.",
      },
    ],
  },
  included: {
    label: "Umfang",
    heading: "Was auf Ihre Handwerker-Website kommt.",
    items: [
      "Leistungen nach Bereichen getrennt, dazu, was Sie nicht übernehmen",
      "Die Orte, in denen Sie arbeiten, mit Karte",
      "Anruf- und WhatsApp-Button, auf dem Handy sofort sichtbar",
      "Fotos Ihrer eigenen Arbeiten statt Bildern aus Bilddatenbanken",
      "Ab Gefunden: lokale SEO und das eingerichtete Google-Unternehmensprofil",
      "Impressum und Datenschutz eingebunden",
    ],
    note: "Ein Angebotsrechner, ein Kundenportal oder eine Anbindung an Ihre Handwerkersoftware gehören nicht zu den drei Stufen; dafür mache ich Ihnen ein eigenes Angebot. Wer welche Texte und Fotos liefert und ob ich die Seite danach betreue, legt das schriftliche Angebot fest. Mehr Anfragen oder einen bestimmten Platz bei Google sage ich nicht zu.",
  },
  pricing: regionalPricing,
  faq: {
    label: "FAQ",
    heading: "Website für Handwerker: häufige Fragen.",
    items: [
      {
        q: "Was kostet eine Website für einen Handwerksbetrieb?",
        a: "Als Kauf kostet Sichtbar 790 € (eine Seite mit bis zu sechs Abschnitten), Gefunden 1.390 € (bis zu fünf Seiten mit lokaler SEO und Google-Unternehmensprofil) und Gebucht 2.490 € (bis zu zehn Inhaltsseiten oder alternativ bis zu fünf Seiten plus genau ein Standardmodul, etwa Terminbuchung, Anfrage-Workflow oder kleiner Shop). Für Unternehmen gibt es jede Stufe auch betreut, Sichtbar zum Beispiel für 190 € Einrichtung und 49 € im Monat über 24 Monate.",
      },
      {
        q: "Welche Stufe passt für Handwerker?",
        a: "Hat Ihr Betrieb einen klaren Schwerpunkt, reicht oft Sichtbar. Sollen mehrere Leistungsbereiche eigene Seiten bekommen und wollen Sie in Ihrer Umgebung bei Google gefunden werden, passt Gefunden besser. Dort gehören Unterseiten, lokale SEO und das Google-Unternehmensprofil dazu.",
      },
      {
        q: "Ich habe keine Zeit für Texte und Fotos. Geht das trotzdem?",
        a: "Ja. Was auf die Seite soll, kläre ich mit Ihnen per WhatsApp, am Telefon oder per E-Mail. Für den Anfang reichen meist Handyfotos von Baustellen und fertigen Arbeiten. Welche Angaben ich von Ihnen brauche, schreibe ich Ihnen vorher auf.",
      },
      {
        q: "Wer nimmt Anrufe an, wenn ich auf der Baustelle bin?",
        a: (
          <>
            Auf Wunsch meine{" "}
            <Link href="/ki-telefonassistenz" className="text-pfAccent underline underline-offset-4">KI-Telefonassistenz</Link>. Während Sie arbeiten, nimmt sie den Anruf in Ihrem Namen an, fragt nach Anliegen und Wunschtermin und benachrichtigt Sie. Die Einrichtung kostet 790 €, der Betrieb 249 € im Monat mit 300 Gesprächsminuten. Sie können die Assistenz auch ohne Website buchen.
          </>
        ),
        aText:
          "Auf Wunsch meine KI-Telefonassistenz. Während Sie arbeiten, nimmt sie den Anruf in Ihrem Namen an, fragt nach Anliegen und Wunschtermin und benachrichtigt Sie. Die Einrichtung kostet 790 €, der Betrieb 249 € im Monat mit 300 Gesprächsminuten. Sie können die Assistenz auch ohne Website buchen.",
      },
      {
        q: "Haben Sie eine Referenz aus dem Handwerk?",
        a: "Öffentlich dokumentiert habe ich zwei Projekte: die Fahrzeugaufbereitung Carbon Care mit Landingpage und eigener Rechnungssoftware und das Gastronomieprojekt The Loft in Wuppertal. Aus dem Bauhandwerk habe ich bisher keine Referenz. Ob Ihr Vorhaben zu mir passt, sage ich Ihnen im Erstgespräch.",
      },
    ],
  },
  references: regionalReferences,
  related: {
    label: "Passende Seiten",
    items: [
      { label: "KI-Telefonassistenz", href: "/ki-telefonassistenz" },
      { label: "Website erstellen lassen", href: "/website-erstellen-lassen" },
      { label: "Website-Kosten", href: "/website-kosten" },
      { label: "Individuelle Software", href: "/individuelle-software" },
      { label: "Webdesign Bergisches Land", href: "/webdesign-bergisches-land" },
    ],
  },
  cta: {
    heading: "Erzählen Sie mir von Ihrem Betrieb.",
    text: "Nennen Sie mir Ihr Gewerk, die Orte, in denen Sie arbeiten, und den Link zu Ihrer jetzigen Website, falls es eine gibt. Am selben Werktag bekommen Sie eine Antwort mit der Stufe, die ich empfehle, und dem Preisrahmen.",
  },
};

export default function WebsiteFuerHandwerkerPage() {
  return (
    <>
      <JsonLd data={getServiceSchema({ name: TITLE, description: DESCRIPTION, url: `https://pagefoundry.de${PATH}` })} />
      <ServiceLanding data={data} seo={{ breadcrumb: [{ name: TITLE, path: PATH }] }} />
    </>
  );
}
