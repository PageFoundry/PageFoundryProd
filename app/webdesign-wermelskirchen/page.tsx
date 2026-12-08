import Link from "next/link";
import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";
import { regionalPricing, regionalReferences } from "@/lib/seo/regionalWebdesign";

const TITLE = "Webdesign Wermelskirchen";
const META_TITLE = "Webdesign Wermelskirchen: Website & SEO ab 790 €";
const DESCRIPTION = "Webdesign für Wermelskirchen: Ihre Leistungen klar geordnet, lokale SEO und Google-Unternehmensprofil ab der Stufe Gefunden. Aus Hückeswagen, ab 790 €.";
const PATH = "/webdesign-wermelskirchen";

export const metadata = createPageMetadata({ path: PATH, title: META_TITLE, description: DESCRIPTION, locale: "de_DE" });

const data: ServiceLandingData = {
  pricing: regionalPricing,
  references: regionalReferences,
  "eyebrow": "Webdesign · Wermelskirchen",
  "heroHeading": "Webdesign für Wermels\u00ADkirchen, das Ihre Leistungen verständlich erklärt.",
  "heroSubline": "Ein Handwerksauftrag beginnt mit anderen Fragen als eine technische Dienstleistung. Deshalb starte ich bei Ihrem Betrieb: Welche Arbeiten übernehmen Sie, welche Informationen brauchen Interessenten und wie soll eine Anfrage ankommen? Von Hückeswagen aus setze ich Ihre Website um und bleibe auch nach dem Start Ihr Ansprechpartner.",
  "problem": {
    "label": "Ihre Ausgangslage",
    "heading": "Gute Anfragen brauchen klare Grenzen.",
    "points": [
      "Wenn alle Leistungen in einem langen Text stehen, erkennen Besucher kaum, wofür Ihr Betrieb der passende Ansprechpartner ist. Ich ordne das Angebot nach konkreten Aufgaben.",
      "Bei Handwerk und Service müssen Einsatzgebiet und Kontaktweg zusammenpassen. Besucher sollen erkennen, ob Sie zu ihnen kommen oder ein Besuch bei Ihnen sinnvoll ist.",
      "Für technische Dienstleistungen reicht ein Werbesatz oft nicht. Arbeitsbeispiele, Voraussetzungen und ein verständlicher Ablauf helfen bei der ersten Einschätzung."
    ]
  },
  "steps": {
    "label": "Zusammenarbeit",
    "heading": "Vom Leistungs\u00ADumfang zur passenden Anfrage.",
    "items": [
      {
        "title": "Leistungen abgrenzen",
        "text": "Ich bespreche typische Aufträge, Ihr Einsatzgebiet und Leistungen, die Sie ausdrücklich nicht anbieten. Daraus entsteht der Inhaltsplan."
      },
      {
        "title": "Anfrageweg festlegen",
        "text": "Ich lege fest, welche Angaben Sie für eine erste Einschätzung brauchen. Ein Formular oder direkter Anruf wird passend zum Projekt vereinbart."
      },
      {
        "title": "Veröffentlichung begleiten",
        "text": "Sie prüfen Inhalte und Gestaltung. Ich teste die Website auf dem Smartphone und kläre, wer spätere Änderungen übernimmt."
      }
    ]
  },
  "included": {
    "label": "Vereinbarter Umfang",
    "heading": "Informationen, die vor einem Auftrag helfen.",
    "items": [
      "Übersicht Ihrer Leistungen mit nachvollziehbaren Grenzen",
      "Einsatzgebiet und Besuchsmöglichkeiten verständlich dargestellt",
      "Abgestimmter Kontaktweg statt beliebiger Formularfelder",
      "Technische Umsetzung und Einweisung für die vereinbarte Website"
    ],
    "note": "Was genau dazugehört, also Texte, Bilder, Seitenzahl und die Betreuung nach dem Start, steht in Ihrem Angebot. Bestimmte Google-Positionen oder eine feste Zahl an Anfragen sage ich nicht zu."
  },
  "faq": {
    "label": "Fragen zur Zusammenarbeit",
    "heading": "Häufige Fragen zu Website und SEO in Wermels\u00ADkirchen.",
    "items": [
      {
        "q": "Kommen Sie zur Besprechung in meinen Betrieb?",
        "a": "Ja, nach Absprache. Die Landesstraßen L 68 und L 101 führen von Hückeswagen in Richtung Wermelskirchen. Für Zwischenstände reichen meist Telefon oder ein Videogespräch."
      },
      {
        "q": "Können mehrere Fachbereiche auf die Website?",
        "a": "Ja. Ob eine gegliederte Onepage reicht oder jeder Bereich eine eigene Unterseite braucht, hängt von Umfang und Zielgruppen ab. Die Stufe Sichtbar für 790 € ist eine Onepage mit bis zu sechs Abschnitten. Bis zu fünf Seiten enthält Gefunden für 1.390 €, bis zu zehn Inhaltsseiten die Stufe Gebucht für 2.490 €."
      },
      {
        "q": "Kümmern Sie sich auch um SEO für Betriebe in Wermelskirchen?",
        "a": (
          <>
            Ja. Basis-SEO gehört zu jeder Stufe, ab Gefunden kommen die lokale SEO-Grundlage und ein eingerichtetes Google-Unternehmensprofil dazu. Gesucht wird meist nach einer Leistung und dem Ort, deshalb sollte jede wichtige Leistung eine eigene, klar benannte Stelle auf der Seite haben. Wie ich eine bestehende Website prüfe, beschreibe ich unter{" "}
            <Link href="/seo-hueckeswagen" className="text-pfAccent underline underline-offset-4">SEO aus Hückeswagen</Link>.
          </>
        ),
        "aText": "Ja. Basis-SEO gehört zu jeder Stufe, ab Gefunden kommen die lokale SEO-Grundlage und ein eingerichtetes Google-Unternehmensprofil dazu. Gesucht wird meist nach einer Leistung und dem Ort, deshalb sollte jede wichtige Leistung eine eigene, klar benannte Stelle auf der Seite haben. Wie ich eine bestehende Website prüfe, beschreibe ich unter SEO aus Hückeswagen."
      },
      {
        "q": "Kann die Website später um ein internes Werkzeug ergänzt werden?",
        "a": "Das ist nach Prüfung möglich und ein eigener Auftrag. Carbon Care zeigt die Trennung: eine öffentliche Landingpage und unabhängig davon eine Rechnungssoftware. So muss eine Website nicht alle betrieblichen Abläufe zugleich lösen."
      }
    ]
  },
  "cta": {
    "heading": "Welche Aufträge möchten Sie über Ihre Website erhalten?",
    "text": "Im kostenlosen Erstgespräch gehen wir Ihre Leistungen durch und legen fest, welche zuerst auf die Website gehören. Ein Termin bei Ihnen im Betrieb ist nach Absprache möglich."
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
        "label": "Webdesign Wipperfürth",
        "href": "/webdesign-wipperfuerth"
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
        areaServed: { "@type": "City", name: "Wermelskirchen" },
      }} />
      <ServiceLanding data={data} seo={{ breadcrumb: [{ name: "Webdesign Bergisches Land", path: "/webdesign-bergisches-land" }, { name: TITLE, path: PATH }] }} />
    </>
  );
}
