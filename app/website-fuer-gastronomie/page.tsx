import Link from "next/link";
import TheLoftExampleLink from "@/components/landing/TheLoftExampleLink";
import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";
import { regionalPricing, regionalReferences } from "@/lib/seo/regionalWebdesign";

const TITLE = "Website für Restaurants und Cafés";
const META_TITLE = "Website für Restaurants und Cafés ab 790 €";
const DESCRIPTION =
  "Website für Gastronomie: Speisekarte, Öffnungszeiten und Anfahrt auf dem Smartphone sofort erreichbar. Festpreis ab 790 €. Referenz: The Loft in Wuppertal.";
const PATH = "/website-fuer-gastronomie";

export const metadata = createPageMetadata({ path: PATH, title: META_TITLE, description: DESCRIPTION, locale: "de_DE" });

const data: ServiceLandingData = {
  eyebrow: "Websites für Gastronomie",
  heroHeading: "Website für Restaurants und Cafés: Speisekarte, Öffnungs\u00ADzeiten, Weg zu Ihnen.",
  heroSubline:
    "Ob jemand zu Ihnen essen geht, entscheidet sich oft kurz vorher auf dem Handy. Dann zählen Karte, Öffnungszeiten und Anfahrt. Ich baue Websites für Restaurants und Cafés, auf denen Gäste das ohne Suchen finden und sehen, wie es bei Ihnen aussieht. Für The Loft Brunch and Lunch in Wuppertal habe ich so einen Relaunch umgesetzt.",
  heroNote: <TheLoftExampleLink />,
  problem: {
    label: "Ausgangslage",
    heading: "Was Gäste vor dem Besuch ausbremst.",
    points: [
      "Die Karte liegt als PDF auf der Seite. Auf dem Handy muss man hineinzoomen, und manchmal stammt sie noch aus der letzten Saison.",
      "Auf der Website stehen andere Öffnungszeiten als im Google-Profil. Wer sich auf die falschen verlässt, steht vor einer geschlossenen Tür.",
      "Hinter der Seite steckt ein WordPress-Theme mit vielen Plugins. Sie lädt langsam, und die ständigen Updates bleiben im Service-Alltag liegen.",
    ],
  },
  steps: {
    label: "Ablauf",
    heading: "Wie die Website entsteht.",
    items: [
      {
        title: "Wichtiges festlegen",
        text: "Sie sagen mir, was Gäste als Erstes sehen sollen: die Räume, die Karte, die Öffnungszeiten oder den Weg zur Reservierung. Danach richte ich den Aufbau der Startseite aus.",
      },
      {
        title: "Inhalte einsetzen",
        text: "Ich setze Ihre Fotos, die aktuelle Karte, Adresse und Öffnungszeiten ein. Vorab sehen Sie die Seite über einen Vorschau-Link, mit Ihren echten Inhalten statt Platzhaltern.",
      },
      {
        title: "Testen und starten",
        text: "Auf dem Handy prüfe ich, ob Karte, Anruf-Button und Wegbeschreibung funktionieren. Ab Gefunden richte ich zusätzlich Ihr Google-Unternehmensprofil ein, mit denselben Öffnungszeiten wie auf der Website.",
      },
    ],
  },
  included: {
    label: "Umfang",
    heading: "Was die Website für Ihr Haus mitbringt.",
    items: [
      "Speisekarte, die sich auf dem Handy ohne Zoomen lesen lässt",
      "Öffnungszeiten, Adresse und Karte, dazu ein Anruf-Button",
      "Ihre eigenen Fotos von Räumen und Speisen im Vordergrund",
      "Impressum und Datenschutz eingebunden",
    ],
    note: "Ein eigenes Bestell- oder Liefersystem gehört nicht zu den Stufen. Nutzen Sie einen Reservierungs- oder Buchungsdienst, zahlen Sie dessen Lizenz selbst. Wer Texte und Fotos beisteuert und ob ich die Seite nach dem Start betreue, steht im Angebot. Mehr Reservierungen oder einen Platz weit oben bei Google kann ich nicht zusagen.",
  },
  pricing: regionalPricing,
  faq: {
    label: "FAQ",
    heading: "Restaurant-Website: Fragen und Antworten.",
    items: [
      {
        q: "Was kostet eine Website für ein Restaurant oder Café?",
        a: "Die drei Stufen kosten als Kauf 790 €, 1.390 € und 2.490 €. Für ein Café mit Karte, Öffnungszeiten und Anfahrt reicht oft die Onepage Sichtbar. Mehrere Seiten mit lokaler SEO und eingerichtetem Google-Unternehmensprofil bekommen Sie ab Gefunden. Als Unternehmen können Sie auch betreut starten, ab 190 € Einrichtung und monatlich 49 €, Laufzeit 24 Monate.",
      },
      {
        q: "Wie ändere ich die Speisekarte?",
        a: "Schicken Sie mir die neue Karte per WhatsApp oder E-Mail. Betreut sind je nach Stufe 2 bis 6 Änderungen im Monat enthalten. Kleine Änderungen setze ich innerhalb von 72 Stunden um, wenn alle Angaben vollständig und freigegeben sind; eine bestimmte Reaktionszeit sage ich nicht zu. Haben Sie die Website gekauft, berechne ich 19 € je angefangene 15 Minuten. Wechselt Ihre Karte jeden Tag, ist dieser Weg zu umständlich, und ich suche mit Ihnen im Erstgespräch eine andere Lösung.",
      },
      {
        q: "Brauche ich ein Reservierungssystem?",
        a: "Nicht unbedingt. Viele Häuser kommen mit Anruf und WhatsApp gut aus. Ob sich ein Reservierungsdienst für Sie lohnt, besprechen Sie am besten im Erstgespräch mit mir.",
      },
      {
        q: "Welche Gastronomie-Referenz gibt es?",
        a: (
          <>
            The Loft Brunch and Lunch in Wuppertal. Die frühere WordPress-Website habe ich als statische Seite neu gebaut, online seit Juni 2026, und dabei fünf Kernwünsche aus einer Kundenfeedback-Runde umgesetzt. Die{" "}
            <Link href="/projekte/the-loft" className="text-pfAccent underline underline-offset-4">Projektseite</Link> zeigt, was dokumentiert ist, ohne ausgedachte Zahlen zu Reservierungen.
          </>
        ),
        aText:
          "The Loft Brunch and Lunch in Wuppertal. Die frühere WordPress-Website habe ich als statische Seite neu gebaut, online seit Juni 2026, und dabei fünf Kernwünsche aus einer Kundenfeedback-Runde umgesetzt. Die Projektseite zeigt, was dokumentiert ist, ohne ausgedachte Zahlen zu Reservierungen.",
      },
      {
        q: "Wer geht ans Telefon, wenn im Service niemand Zeit hat?",
        a: (
          <>
            Auf Wunsch meine{" "}
            <Link href="/ki-telefonassistenz" className="text-pfAccent underline underline-offset-4">KI-Telefonassistenz</Link>. Sie meldet sich mit dem Namen Ihres Hauses, nimmt Anliegen und Rückrufwunsch auf und benachrichtigt Sie, damit Sie zurückrufen, wenn es ruhiger ist. Kosten: 790 € einmalig für die Einrichtung und 249 € pro Monat, 300 Gesprächsminuten inklusive. Buchbar ist sie auch einzeln.
          </>
        ),
        aText:
          "Auf Wunsch meine KI-Telefonassistenz. Sie meldet sich mit dem Namen Ihres Hauses, nimmt Anliegen und Rückrufwunsch auf und benachrichtigt Sie, damit Sie zurückrufen, wenn es ruhiger ist. Kosten: 790 € einmalig für die Einrichtung und 249 € pro Monat, 300 Gesprächsminuten inklusive. Buchbar ist sie auch einzeln.",
      },
    ],
  },
  references: regionalReferences && { ...regionalReferences, items: [...regionalReferences.items].reverse() },
  related: {
    label: "Passende Seiten",
    items: [
      { label: "Projekt The Loft", href: "/projekte/the-loft" },
      { label: "Bestehende Website überarbeiten", href: "/website-rettung" },
      { label: "KI-Telefonassistenz", href: "/ki-telefonassistenz" },
      { label: "Website-Kosten", href: "/website-kosten" },
      { label: "Webdesign Wuppertal", href: "/webdesign-wuppertal" },
    ],
  },
  cta: {
    heading: "Was sollen Gäste vor dem Besuch wissen?",
    text: "Zeigen Sie mir im kostenlosen Erstgespräch Ihre jetzige Website oder Ihr Google-Profil. Ich sage Ihnen, was Gäste dort vermissen und was so bleiben kann.",
  },
};

export default function WebsiteFuerGastronomiePage() {
  return (
    <>
      <JsonLd data={getServiceSchema({ name: TITLE, description: DESCRIPTION, url: `https://pagefoundry.de${PATH}` })} />
      <ServiceLanding data={data} seo={{ breadcrumb: [{ name: TITLE, path: PATH }] }} />
    </>
  );
}
