import Link from "next/link";
import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";
import { regionalPricing, regionalReferences } from "@/lib/seo/regionalWebdesign";

const TITLE = "Webdesign Radevormwald";
const META_TITLE = "SEO & Webdesign Radevormwald: Relaunch ab 790 €";
const DESCRIPTION = "Webdesign und SEO für Radevormwald: bestehende Website und Google-Sichtbarkeit prüfen, dann gezielt überarbeiten oder neu starten. Aus Hückeswagen, ab 790 €.";
const PATH = "/webdesign-radevormwald";

export const metadata = createPageMetadata({ path: PATH, title: META_TITLE, description: DESCRIPTION, locale: "de_DE" });

const data: ServiceLandingData = {
  pricing: regionalPricing,
  references: regionalReferences,
  "eyebrow": "Webdesign · Radevormwald",
  "heroHeading": "Webdesign für Radevormwald: Bestehendes prüfen, sinnvoll weiterbauen.",
  "heroSubline": "Eine ältere Website muss nicht automatisch komplett ersetzt werden. Für Handwerk, Handel und produzierende Betriebe in Radevormwald prüfe ich zuerst, ob Inhalte, Technik und Kontaktwege noch zu Ihrem heutigen Angebot passen. Ich bin Fabian Franke von PageFoundry in Hückeswagen und bespreche mit Ihnen, was bleiben kann und was einen Neustart braucht. Die B 483 verbindet Hückeswagen und Radevormwald, einen Termin in Ihrem Betrieb mache ich nach Absprache.",
  "problem": {
    "label": "Ihre Ausgangslage",
    "heading": "Die Website soll zum heutigen Betrieb passen.",
    "points": [
      "Hat sich Ihr Angebot verändert, führen alte Texte und Bilder leicht zu falschen Erwartungen. Ich stelle zuerst fest, welche Informationen tatsächlich aktuell sind.",
      "Fehlen Zugänge zu Domain, Hosting oder Website, ist ein Relaunch keine reine Gestaltungsaufgabe. Zuständigkeiten und technische Voraussetzungen kläre ich vor dem Angebot.",
      "Für produzierende Betriebe und Zulieferer sind Leistungen und Einsatzmöglichkeiten wichtig, für Handel und Handwerk oft Besuch oder Einsatzgebiet. Der Aufbau folgt Ihrem Kontaktbedarf."
    ]
  },
  "steps": {
    "label": "Zusammenarbeit",
    "heading": "Eine klare Entscheidung vor dem Relaunch.",
    "items": [
      {
        "title": "Bestand sichten",
        "text": "Ich schaue auf die bestehende Website, Ihre verfügbaren Inhalte und die bekannten Zugänge. Dabei halte ich offene technische Fragen fest."
      },
      {
        "title": "Weg entscheiden",
        "text": "Gezielte Überarbeitung, Website-Rettung oder neue Landingpage: Sie erhalten einen abgegrenzten Vorschlag mit dem passenden Preis und den nötigen Vorarbeiten."
      },
      {
        "title": "Übergang abstimmen",
        "text": "Bei einem Wechsel plane ich Domain, Veröffentlichung und Kontaktwege im vereinbarten Umfang. Eine Umstellung ohne Prüfung Ihrer Mail- und Hosting-Abhängigkeiten vermeide ich."
      }
    ]
  },
  "included": {
    "label": "Vereinbarter Umfang",
    "heading": "Ein Neustart mit geklärten Voraussetzungen.",
    "items": [
      "Sichtung vorhandener Texte, Bilder und technischer Grundlagen",
      "Abstimmung von Leistungsdarstellung und Kontaktbedarf",
      "Vereinbarter Plan für Veröffentlichung oder Überarbeitung",
      "Klare Zuständigkeit für den anschließenden technischen Betrieb"
    ],
    "note": "Was die Überarbeitung umfasst, von Texten und Bildern bis zur Betreuung danach, halte ich im Angebot fest. Eine Position bei Google oder eine Zahl von Anfragen verspreche ich nicht."
  },
  "faq": {
    "label": "Fragen zur Zusammenarbeit",
    "heading": "Vor dem Neustart in Radevormwald: häufige Fragen.",
    "items": [
      {
        "q": "Sollte ich vor dem Relaunch meine Google-Sichtbarkeit prüfen lassen?",
        "a": (
          <>
            Das empfehle ich. Bevor alte Seiten verschwinden, lohnt der Blick, ob Google sie für Suchanfragen aus Radevormwald und Umgebung zeigt. Seiten, die heute Besucher bringen, sollten nach dem Neustart per Weiterleitung erreichbar bleiben, sonst gehen diese Besuche meist verloren. Wie eine eigene SEO-Prüfung abläuft, steht unter{" "}
            <Link href="/seo-hueckeswagen" className="text-pfAccent underline underline-offset-4">SEO aus Hückeswagen</Link>.
          </>
        ),
        "aText": "Das empfehle ich. Bevor alte Seiten verschwinden, lohnt der Blick, ob Google sie für Suchanfragen aus Radevormwald und Umgebung zeigt. Seiten, die heute Besucher bringen, sollten nach dem Neustart per Weiterleitung erreichbar bleiben, sonst gehen diese Besuche meist verloren. Wie eine eigene SEO-Prüfung abläuft, steht unter SEO aus Hückeswagen."
      },
      {
        "q": "Können Domain und E-Mail beim bisherigen Anbieter bleiben?",
        "a": "Das prüfe ich anhand Ihrer bestehenden Verträge und Zugänge. Eine neue Website erfordert nicht grundsätzlich einen Umzug aller Dienste. Änderungen an Domain, Hosting und E-Mail werden ausdrücklich abgestimmt und nicht stillschweigend vorausgesetzt."
      },
      {
        "q": "Gibt es ein Beispiel für einen Relaunch?",
        "a": "The Loft in Wuppertal wechselte von einem WordPress-Theme mit Plugin-Stack zu einer statischen Website. Carbon Care zeigt dagegen den Aufbau einer neuen Landingpage plus eigenständiger Rechnungssoftware. Welche der beiden Ausgangslagen Ihrer näher ist, sehen wir am Bestand Ihrer Website."
      }
    ]
  },
  "cta": {
    "heading": "Was soll an Ihrer bestehenden Website besser werden?",
    "text": "Im kostenlosen Erstgespräch schauen wir gemeinsam auf Ihre jetzige Website: was bleiben kann, was weg sollte und was ein Neustart kosten würde. Ob wir das telefonisch oder in Radevormwald besprechen, stimmen wir vorher ab."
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
        "label": "Webdesign Wermelskirchen",
        "href": "/webdesign-wermelskirchen"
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
        areaServed: { "@type": "City", name: "Radevormwald" },
      }} />
      <ServiceLanding data={data} seo={{ breadcrumb: [{ name: "Webdesign Bergisches Land", path: "/webdesign-bergisches-land" }, { name: TITLE, path: PATH }] }} />
    </>
  );
}
