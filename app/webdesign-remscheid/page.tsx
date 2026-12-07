import Image from "next/image";
import Link from "next/link";
import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";
import { regionalPricing, regionalReferences } from "@/lib/seo/regionalWebdesign";

const TITLE = "Webdesign Remscheid";
const META_TITLE = "Webdesign Remscheid: Website erstellen lassen ab 790 €";
const DESCRIPTION = "Webdesign in Remscheid: Website oder Homepage erstellen lassen, auf Wunsch mit Wartung. Für Handwerk und technische Betriebe, aus Hückeswagen. Ab 790 €.";
const PATH = "/webdesign-remscheid";

export const metadata = createPageMetadata({ path: PATH, title: META_TITLE, description: DESCRIPTION, locale: "de_DE" });

const data: ServiceLandingData = {
  pricing: regionalPricing,
  references: regionalReferences,
  "eyebrow": "Webdesign · Remscheid",
  "heroHeading": "Webdesign für Handwerk und technische Betriebe in Remscheid",
  "heroSubline": "Welche Arbeiten übernehmen Sie, welche Werkstoffe bearbeiten Sie und wer beantwortet eine Anfrage? Wenn Sie eine Website erstellen lassen, sollen Ihre Kunden genau das schnell finden. Eine einseitige Homepage kostet ab 790 €. Ich arbeite in Hückeswagen und komme nach Absprache zu Ihnen nach Remscheid.",
  heroNote: (
    <Link href="/projekte/the-loft" className="mt-8 !grid w-full max-w-2xl items-center gap-4 rounded-xl border border-pfBorder p-4 hover:border-pfAccent focus-visible:outline focus-visible:outline-2 focus-visible:outline-pfAccent sm:grid-cols-[13rem_minmax(0,1fr)]">
      <Image
        src="/work/the-loft-menu-detail.webp"
        alt="Mobiler Startbereich von The Loft mit dem Button „Speisekarte ansehen“"
        width={660}
        height={540}
        sizes="(min-width: 640px) 208px, calc(100vw - 82px)"
        className="h-auto w-full rounded-lg"
      />
      <span>
        Bei The Loft in Wuppertal führt ein Button direkt zur Speisekarte. Auf der Website eines Handwerksbetriebs kann an dieser Stelle die Projektanfrage stehen.
        <span className="mt-2 block text-pfAccent underline underline-offset-4">Website von The Loft im Projektbericht ansehen</span>
      </span>
    </Link>
  ),
  "problem": {
    "label": "Ihre Ausgangslage",
    "heading": "Fachlich präzise, auch beim ersten Besuch.",
    "points": [
      "Ein Fachbegriff allein erklärt noch nicht, für welche Anwendung Ihre Leistung geeignet ist. Ich verbinde technische Angaben mit verständlichen Einsatzbeispielen aus Ihrem Unternehmen.",
      "Firmenkunden brauchen andere Informationen als private Auftraggeber. Die Website soll diese Wege so ordnen, dass Besucher beim passenden Angebot ankommen.",
      "Ein umfangreicher Produktkatalog oder eine Schnittstelle zum Vertrieb ist ein anderes Vorhaben als eine Landingpage. Diese Grenzen gehören vor der Beauftragung auf den Tisch."
    ]
  },
  "steps": {
    "label": "Zusammenarbeit",
    "heading": "Website erstellen lassen: erst die Anwendung verstehen, dann bauen.",
    "items": [
      {
        "title": "Zielgruppe klären",
        "text": "Ich bespreche, ob Sie Einkäufer, technische Entscheider oder private Auftraggeber ansprechen und was diese vor einer Anfrage wissen müssen."
      },
      {
        "title": "Belege auswählen",
        "text": "Sie liefern freigegebene Leistungsdaten, Bilder und Arbeitsbeispiele. Ich baue daraus verständliche Inhalte, ohne Zertifikate oder Ergebnisse zu erfinden."
      },
      {
        "title": "Kontakt prüfen",
        "text": "Ich teste Lesbarkeit, mobile Bedienung und den vereinbarten Anfrageweg. Erweiterungen wie Kataloge werden nur im beauftragten Umfang umgesetzt."
      }
    ]
  },
  "included": {
    "label": "Vereinbarter Umfang",
    "heading": "Was zu Ihrer neuen Homepage gehört.",
    "items": [
      "Struktur für technische Leistungen und deren Einsatzbereiche",
      "Getrennte Ansprache unterschiedlicher Kundengruppen, soweit vereinbart",
      "Freigegebene Arbeitsbeispiele statt unbelegter Qualitätsversprechen",
      "Mobile Umsetzung mit direktem Zugang zum richtigen Ansprechpartner"
    ],
    "note": "Texte, Bilder, Seitenumfang und spätere Betreuung werden im Angebot festgelegt. Ich verspreche weder bestimmte Google-Platzierungen noch feste Anfragezahlen."
  },
  "faq": {
    "label": "Fragen zur Zusammenarbeit",
    "heading": "Webdesign in Remscheid: konkret besprochen.",
    "items": [
      {
        "q": "Wie läuft die Zusammenarbeit in Remscheid ab?",
        "a": "Ich plane und entwickle die Website in Hückeswagen. Inhalte und Zwischenstände besprechen wir per Telefon oder Video. Für ein persönliches Gespräch komme ich nach Absprache zu Ihnen nach Remscheid."
      },
      {
        "q": "Sind Sie eine Webdesign-Agentur?",
        "a": "PageFoundry ist ein Ein-Personen-Betrieb. Statt eines Agenturteams betreue ich Ihr Projekt selbst: Planung, Gestaltung, Programmierung und auf Wunsch die Wartung nach dem Start."
      },
      {
        q: "Übernehmen Sie auch Wartung und Pflege für bestehende Websites?",
        a: (
          <>
            Ja, auch bei Ihrem bisherigen Hoster. Dort kann ich Erreichbarkeit, SSL und Ladezeit überwachen. Welche Prüfungen und kleinen Korrekturen zur laufenden Betreuung gehören, zeigen die Pakete für{" "}
            <Link href="/website-wache" className="text-pfAccent underline underline-offset-4">Website-Wartung</Link>.
          </>
        ),
        aText: "Ja, auch bei Ihrem bisherigen Hoster. Dort kann ich Erreichbarkeit, SSL und Ladezeit überwachen. Welche Prüfungen und kleinen Korrekturen zur laufenden Betreuung gehören, zeigen die Pakete für Website-Wartung."
      },
      {
        "q": "Entsteht auch eine Website für einen Industriebetrieb?",
        "a": "Ja, wenn der benötigte Umfang zu einem individuell vereinbarten Webprojekt passt. Sprachen, Produktdaten, Downloads und Anbindungen prüfe ich vorab. Die veröffentlichten Einstiegspakete enthalten keinen vollständigen Industriekatalog und kein Kundenportal."
      },
      {
        "q": "Welche Erfahrung ist öffentlich nachvollziehbar?",
        "a": "Die beiden dokumentierten Projekte sind Carbon Care in der Fahrzeugaufbereitung und The Loft in der Gastronomie. Sie belegen Website- und Softwareumsetzung, aber keine spezialisierte Industriereferenz. Ob Ihr fachlicher Umfang passt, kläre ich im Erstgespräch."
      }
    ]
  },
  "cta": {
    "heading": "Welches technische Angebot soll Ihre Website erklären?",
    "text": "In der kostenlosen Erstberatung kläre ich Ausgangslage, Ziele und den nächsten sinnvollen Schritt. Ein persönlicher Termin vor Ort wird individuell vereinbart."
  },
  "related": {
    "label": "Weitere Leistungen aus Hückeswagen",
    "items": [
      {
        "label": "Webdesign im Bergischen Land",
        "href": "/webdesign-bergisches-land"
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
        areaServed: { "@type": "City", name: "Remscheid" },
      }} />
      <ServiceLanding data={data} seo={{ breadcrumb: [{ name: "Webdesign Bergisches Land", path: "/webdesign-bergisches-land" }, { name: TITLE, path: PATH }] }} />
    </>
  );
}
