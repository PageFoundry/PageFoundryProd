import Image from "next/image";
import Link from "next/link";
import { regionalPricing } from "@/lib/seo/regionalWebdesign";
import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";

const TITLE = "Webdesign Bergisches Land";
const META_TITLE = "Webdesign Bergisches Land – Firmenwebsites ab 790 €";
const DESCRIPTION =
  "Webdesign im Bergischen Land für Websites und Landingpages: klare Angebote, mobile Umsetzung und transparente Festpreise ab 790 €. Kostenlose Erstberatung anfragen.";
const URL = "https://pagefoundry.de/webdesign-bergisches-land";

const TAX_NOTE =
  "Alle Preise sind Endpreise. Als Kleinunternehmer nach § 19 UStG weise ich keine Umsatzsteuer aus.";

export const metadata = createPageMetadata({
  path: "/webdesign-bergisches-land",
  title: META_TITLE,
  description: DESCRIPTION,
  locale: "de_DE",
});

const data: ServiceLandingData = {
  eyebrow: "Webdesign · Bergisches Land",
  heroHeading: "Webdesign aus Hückeswagen für das Bergische Land.",
  heroSubline:
    "Ich bin Fabian Franke aus Hückeswagen und erstelle Websites für Unternehmen im Bergischen Land. Eine Seite für Ihr Angebot kostet 790 €. Wenn Ihre Kunden mehrere Leistungen vergleichen sollen, erhalten Sie für 1.390 € eine Firmenwebsite mit bis zu fünf Seiten und Kontaktformular.",
  heroNote: (
    <Link href="/projekte/the-loft#mobiler-vergleich" className="group flex max-w-xl flex-col gap-4 border-y border-pfBorder py-4 text-pfText sm:flex-row sm:items-center">
      <Image src="/work/the-loft-cover-studio.webp" alt="Ansicht der Restaurant-Website von The Loft in Wuppertal" width={1920} height={1200} sizes="(min-width: 640px) 176px, (max-width: 420px) 88vw, 360px" className="h-auto w-full max-w-[360px] sm:w-44" />
      <span>
        <strong className="block">The Loft in Wuppertal</strong>
        Gäste erreichen die Speisekarte direkt von der Startseite. Brunchzeiten und allgemeine Öffnungszeiten stehen getrennt im Restaurantbereich.
        <span className="block text-pfAccent underline underline-offset-4">Vorher und nachher auf dem Handy ansehen</span>
      </span>
    </Link>
  ),
  problem: {
    label: "Das Problem",
    heading: "Eine Firmenwebsite im Bergischen Land muss Ihr Angebot verständlich machen.",
    points: [
      "Öffnungszeiten, Leistungen oder Ansprechpartner auf der Website stimmen nicht mehr, weil im Alltag niemand dazu kommt, sie zu ändern.",
      "Wer die Seite auf dem Handy öffnet, muss lange suchen, bis klar ist, was Sie anbieten und wie man Sie erreicht.",
      "Bei Fragen zu Hosting, Domain oder SSL-Zertifikat gibt es niemanden, der sich zuständig fühlt.",
    ],
  },
  steps: {
    label: "So laufen Projekte bei mir",
    heading: "Website erstellen lassen: klarer Ablauf, ohne Umwege.",
    items: [
      {
        title: "Erstgespräch",
        text: "Ein kostenloses Gespräch von 30 Minuten, per Zoom oder Telefon. Ich kläre mit Ihnen, was die Website erreichen soll, was Sie anbieten und wen Sie ansprechen.",
      },
      {
        title: "Konzept & Festpreis",
        text: "Ich stimme Seitenumfang, Gestaltung, Inhalte und einen verbindlichen Angebotspreis mit Ihnen ab.",
      },
      {
        title: "Umsetzung & Start",
        text: "Ich setze die Seite um, prüfe die mobile Darstellung und den Kontaktweg und bereite den gemeinsamen Start vor.",
      },
    ],
  },
  included: {
    label: "Leistungsumfang",
    heading: "Was Sie bekommen und was extra kostet.",
    items: [
      "Individuelle Landingpage oder Website mit klarem Kontaktweg",
      "Saubere mobile Umsetzung und schnelle Ladezeiten",
      "Klare Leistungs- und Standortangaben; SEO-Umfang nach gewähltem Paket",
      "Fester Ansprechpartner aus Hückeswagen",
      "Änderungswünsche im abgesprochenen Rahmen",
    ],
    note: "Für 790 € bekommen Sie eine Seite mit bis zu sechs Abschnitten und eine Korrekturrunde. Ein Redaktionssystem oder die laufende Pflege Ihrer Inhalte gehören nicht dazu. Mehrere Seiten, ein Kontaktformular oder eine Terminbuchung gibt es in den Stufen Gefunden und Gebucht; eigene Software, etwa für Rechnungen, kalkuliere ich ab 2.500 € separat.",
  },
  pricing: regionalPricing,
  faq: {
    label: "FAQ",
    heading: "Häufige Fragen zum Webdesign im Bergischen Land.",
    items: [
      {
        q: "Wo genau sitzt PageFoundry?",
        a: (
          <>
            PageFoundry sitzt in Hückeswagen. Ich betreue auch Unternehmen in{" "}
            <Link href="/webdesign-remscheid" className="text-pfAccent underline underline-offset-4">Remscheid</Link>,{" "}
            <Link href="/webdesign-wermelskirchen" className="text-pfAccent underline underline-offset-4">Wermelskirchen</Link>,{" "}
            <Link href="/webdesign-wipperfuerth" className="text-pfAccent underline underline-offset-4">Wipperfürth</Link>,{" "}
            <Link href="/webdesign-radevormwald" className="text-pfAccent underline underline-offset-4">Radevormwald</Link>,{" "}
            <Link href="/webdesign-wuppertal" className="text-pfAccent underline underline-offset-4">Wuppertal</Link> und im übrigen Bergischen Land. Die
            Zusammenarbeit erfolgt per Telefon oder Videogespräch; Termine vor Ort vereinbare ich individuell.
          </>
        ),
        aText: "PageFoundry sitzt in Hückeswagen. Ich betreue auch Unternehmen in Remscheid, Wermelskirchen, Wipperfürth, Radevormwald, Wuppertal und im übrigen Bergischen Land. Die Zusammenarbeit erfolgt per Telefon oder Videogespräch; Termine vor Ort vereinbare ich individuell.",
      },
      {
        q: "Sind Sie eine Webdesign-Agentur?",
        a: "PageFoundry ist ein Ein-Personen-Betrieb. Konzept, Gestaltung, Umsetzung, Hosting, SEO und Wartung übernehme ich selbst. Vom Erstgespräch bis zum laufenden Betrieb bin ich Ihr Ansprechpartner.",
      },
      {
        q: "Können Sie eine bestehende Website übernehmen?",
        a: "Ja. Zuerst sehe ich mir an, was die bestehende Seite noch trägt. Reicht eine Überarbeitung, setze ich gezielt an den Schwachstellen an. Ist ein Neubau sinnvoller, gelten dieselben drei Stufen ab 790 €.",
      },
      {
        q: "Welche Referenzen haben Sie aus der Region?",
        a: "Carbon Care (Fahrzeugaufbereitung): Landingpage und eine individuelle Rechnungssoftware im Tagesbetrieb. The Loft (Gastronomie, Wuppertal): statischer Website-Relaunch ohne WordPress-Plugin-Stack. Die Projektbeispiele und Links zu den Kunden finden Sie auf dieser Seite. Sie zeigen umgesetzte Leistungen, keine behaupteten SEO- oder Umsatzsteigerungen.",
      },
      {
        q: "Wie lange dauert ein Projekt?",
        a: "Bis die Website online ist, vergehen meist rund 10–14 Tage. Wie schnell es geht, hängt davon ab, wann Texte, Bilder und Ihre Freigaben da sind. Den Zeitplan lege ich vor dem Start fest.",
      },
    ],
  },
  cta: {
    heading: "Sprechen Sie mit mir über Ihre Website.",
    text: "Im kostenlosen Erstgespräch sehe ich mir Ihre jetzige Website an, falls es eine gibt. Reicht sie für das, was Sie vorhaben, sage ich Ihnen das, statt einen Neubau zu empfehlen.",
  },
  references: {
    heading: "Zwei umgesetzte Kundenprojekte.",
    items: [
      {
        name: "Carbon Care · Fahrzeugaufbereitung",
        text: "Landingpage und individuelle Rechnungssoftware als digitale Basis für den Betrieb. Zwei umgesetzte Systeme mit unterschiedlichen Aufgaben.",
        href: "https://carbon-care.de",
        label: "Carbon Care ansehen",
        internalLink: { href: "/projekte/carbon-care", label: "Projektseite ansehen" },
      },
      {
        name: "The Loft · Gastronomie in Wuppertal",
        text: "Statischer Website-Relaunch mit klarer Besucherführung und Zugang zur Speisekarte. Die Website kommt ohne WordPress-Plugin-Stack aus.",
        href: "https://theloftbrunch.de",
        label: "The Loft ansehen",
        internalLink: { href: "/projekte/the-loft", label: "Projektseite ansehen" },
      },
    ],
  },
  auditHint: true,
  related: {
    label: "Passende Seiten",
    items: [
      { label: "SEO in Hückeswagen", href: "/seo-hueckeswagen" },
      { label: "Webdesign Wipperfürth", href: "/webdesign-wipperfuerth" },
      { label: "Webdesign Wermelskirchen", href: "/webdesign-wermelskirchen" },
      { label: "Webdesign Remscheid", href: "/webdesign-remscheid" },
      { label: "Webdesign Radevormwald", href: "/webdesign-radevormwald" },
      { label: "Webdesign Wuppertal", href: "/webdesign-wuppertal" },
      { label: "Website-Kosten", href: "/website-kosten" },
      { label: "Website-Rettung", href: "/website-rettung" },
      { label: "Website-Wache (Monitoring)", href: "/website-wache" },
      { label: "KI-Sichtbarkeits-Check", href: "https://audit.pagefoundry.de" },
    ],
  },
};

export default function WebdesignBergischesLandPage() {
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
            { "@type": "City", name: "Radevormwald" },
            { "@type": "City", name: "Wuppertal" },
          ],
        }}
      />
      <ServiceLanding data={data} seo={{ breadcrumb: [{ name: TITLE, path: "/webdesign-bergisches-land" }] }} />
    </>
  );
}
