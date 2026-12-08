import Link from "next/link";
import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";
import { regionalPricing, regionalReferences } from "@/lib/seo/regionalWebdesign";

const TITLE = "Webdesign Wipperfürth";
const META_TITLE = "Webdesign Wipperfürth für Handel und Handwerk, ab 790 €";
const DESCRIPTION = "Webdesign für Wipperfürth aus dem Nachbarort Hückeswagen: Websites für Handwerk, Handel und Gastronomie, auf Wunsch mit Google-Unternehmensprofil. Ab 790 €.";
const PATH = "/webdesign-wipperfuerth";

export const metadata = createPageMetadata({ path: PATH, title: META_TITLE, description: DESCRIPTION, locale: "de_DE" });

const data: ServiceLandingData = {
  pricing: regionalPricing,
  references: regionalReferences,
  "eyebrow": "Webdesign · Wipperfürth",
  "heroHeading": "Webdesign für Wipperfürth: vom ersten Eindruck zur konkreten Anfrage.",
  "heroSubline": "Sie führen einen Handwerksbetrieb, ein Geschäft oder einen Gastronomiebetrieb in Wipperfürth? Ihre Website soll vor dem ersten Anruf zeigen, ob Ihr Angebot passt. Ich entwickle dafür eine klare Struktur, verständliche Inhalte und einen Kontaktweg, der auch unterwegs funktioniert. Ihr Ansprechpartner ist Fabian Franke aus Hückeswagen.",
  "problem": {
    "label": "Ihre Ausgangslage",
    "heading": "Was möchten Ihre Besucher vor dem Kontakt wissen?",
    "points": [
      "Bei einem Handwerksauftrag zählt, welche Arbeiten Sie übernehmen und wo Sie tätig sind. Eine reine Bildergalerie beantwortet diese Fragen selten.",
      "Im Handel brauchen Interessenten Orientierung zu Sortiment, Standort und Besuchsmöglichkeiten. Eine Website kann diese Informationen bündeln, ohne gleich einen Onlineshop vorauszusetzen.",
      "Für ein Café oder Restaurant stehen Speisekarte und Besuchsinformationen im Vordergrund. Sie sollten auf dem Smartphone ohne Suche erreichbar sein."
    ]
  },
  "steps": {
    "label": "Zusammenarbeit",
    "heading": "Ich plane den Weg vom Angebot zum Kontakt.",
    "items": [
      {
        "title": "Angebot ordnen",
        "text": "Ich kläre, welche Leistungen Ihre Website erklären soll und welche Rückfragen Sie vor einem Auftrag regelmäßig beantworten."
      },
      {
        "title": "Inhalte aufbauen",
        "text": "Aus vorhandenen Bildern, Leistungsangaben und Kontaktinformationen entsteht eine Seitenstruktur. Fehlende Inhalte und Zuständigkeiten halte ich vorab fest."
      },
      {
        "title": "Mobil abnehmen",
        "text": "Vor dem Start prüfe ich gemeinsam die Darstellung, Links und Kontaktwege. Texte und Leistungsumfang geben Sie frei."
      }
    ]
  },
  "included": {
    "label": "Vereinbarter Umfang",
    "heading": "Eine Website für Ihren nächsten Schritt.",
    "items": [
      "Klare Leistungsbeschreibung statt einer bloßen digitalen Visitenkarte",
      "Besuchsinformationen oder Einzugsgebiet passend zu Ihrem Betrieb",
      "Direkter Anruf- oder Anfrageweg für mobile Besucher",
      "Individuelle Gestaltung mit Ihren vorhandenen Bildern und Inhalten"
    ],
    "note": "Texte, Fotos, die Zahl der Seiten und eine spätere Betreuung legen wir im Angebot fest. Mehr Anrufe oder einen Platz auf der ersten Suchergebnisseite kann ich nicht versprechen."
  },
  "faq": {
    "label": "Fragen zur Zusammenarbeit",
    "heading": "Website für Ihren Betrieb in Wipperfürth: Fragen und Antworten.",
    "items": [
      {
        "q": "Besprechen Sie die Website auch bei mir im Geschäft?",
        "a": "Ja, nach Absprache. Die B 237 führt von Hückeswagen nach Wipperfürth. Sortiment, Werkstatt oder Gastraum einmal zu sehen, hilft oft beim Planen der Seitenstruktur."
      },
      {
        "q": "Was hilft einem Laden in Wipperfürth bei Google?",
        "a": (
          <>
            Neben der Website vor allem ein gepflegtes Google-Unternehmensprofil mit Öffnungszeiten, Fotos und einem Link, über den Kunden Sie bewerten können. Das richte ich ab der Stufe Gefunden mit ein, für eine bestehende Website auch einzeln im Google-Profil-Paket für 149 €. Für welche Suchanfragen Ihre Seite schon erscheint, klärt eine SEO-Analyse, beschrieben unter{" "}
            <Link href="/seo-hueckeswagen" className="text-pfAccent underline underline-offset-4">SEO aus Hückeswagen</Link>. Einen festen Platz in der Kartenansicht kann ich nicht zusagen.
          </>
        ),
        "aText": "Neben der Website vor allem ein gepflegtes Google-Unternehmensprofil mit Öffnungszeiten, Fotos und einem Link, über den Kunden Sie bewerten können. Das richte ich ab der Stufe Gefunden mit ein, für eine bestehende Website auch einzeln im Google-Profil-Paket für 149 €. Für welche Suchanfragen Ihre Seite schon erscheint, klärt eine SEO-Analyse, beschrieben unter SEO aus Hückeswagen. Einen festen Platz in der Kartenansicht kann ich nicht zusagen."
      },
      {
        "q": "Muss ich für meinen Laden einen Onlineshop beauftragen?",
        "a": "Nein. Wenn Ihre Kunden vor Ort einkaufen, kann eine fokussierte Seite mit Sortimentsschwerpunkten, Besuchsinformationen und Kontakt ausreichen. Onlinebestellungen wären ein eigener, gesondert kalkulierter Umfang."
      },
      {
        "q": "Welches Projekt zeigt einen ähnlichen Kontaktweg?",
        "a": "Die Landingpage für Carbon Care stellt Fahrzeugaufbereitung und den direkten Kontakt in den Mittelpunkt. The Loft zeigt, wie eine Gastronomie-Website Besuchsinformationen und Speisekarte zugänglich macht. Beide Projektseiten sind unten verlinkt."
      }
    ]
  },
  "cta": {
    "heading": "Welche Fragen soll Ihre Website vor dem ersten Anruf beantworten?",
    "text": "Im kostenlosen Erstgespräch gehen wir Ihr Angebot durch und schauen, welche Stufe dazu passt. Ein Treffen in Wipperfürth ist nach Absprache möglich."
  },
  auditHint: true,
  "related": {
    "label": "Weitere Leistungen aus Hückeswagen",
    "items": [
      {
        "label": "Webdesign im Bergischen Land",
        "href": "/webdesign-bergisches-land"
      },
      {
        "label": "Webdesign Remscheid",
        "href": "/webdesign-remscheid"
      },
      {
        "label": "Webdesign Wermelskirchen",
        "href": "/webdesign-wermelskirchen"
      },
      {
        "label": "Webdesign Radevormwald",
        "href": "/webdesign-radevormwald"
      },
      {
        "label": "Webdesign Wuppertal",
        "href": "/webdesign-wuppertal"
      },
      {
        "label": "Website-Wartung",
        "href": "/website-wache"
      },
      {
        "label": "Individuelle Software",
        "href": "/individuelle-software"
      },
      {
        "label": "SEO aus Hückeswagen",
        "href": "/seo-hueckeswagen"
      }
    ]
  }
};

export default function RegionalWebdesignPage() {
  return (
    <>
      <JsonLd data={{
        ...getServiceSchema({ name: TITLE, description: DESCRIPTION, url: `https://pagefoundry.de${PATH}` }),
        areaServed: { "@type": "City", name: "Wipperfürth" },
      }} />
      <ServiceLanding data={data} seo={{ breadcrumb: [{ name: "Webdesign Bergisches Land", path: "/webdesign-bergisches-land" }, { name: TITLE, path: PATH }] }} />
    </>
  );
}
