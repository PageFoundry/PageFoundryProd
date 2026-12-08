import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";

const TITLE = "Individuelle Software & Softwareentwicklung Bergisches Land";
const DESCRIPTION =
  "Individuelle Software aus Hückeswagen für Rechnungen, Daten und Betriebsabläufe. Festpreisprojekte ab 2.500 €. Praxisbeispiel: Carbon Care.";
const URL = "https://pagefoundry.de/individuelle-software";

const TAX_NOTE =
  "Alle Angebote werden individuell kalkuliert. Als Kleinunternehmer nach § 19 UStG weise ich keine Umsatzsteuer aus.";

export const metadata = createPageMetadata({
  path: "/individuelle-software",
  title: TITLE,
  description: DESCRIPTION,
  locale: "de_DE",
});

const data: ServiceLandingData = {
  eyebrow: "Softwareentwicklung · Hückeswagen & Bergisches Land",
  heroHeading: "Individuelle Software für Betriebe im Bergischen Land.",
  heroSubline:
    "Von Hückeswagen aus entwickle ich Software für Unternehmen im Bergischen Land. Ein persönlicher Termin in Ihrem Betrieb ist nach Absprache möglich. Für Rechnungen, Daten und wiederkehrende Abläufe, die heute noch über Listen, Zettel oder unpassende Standardsoftware laufen, baue ich eine eigene Anwendung: genau auf Ihren Ablauf zugeschnitten, ohne Funktionen, die Sie nie nutzen.",
  problem: {
    label: "Das Problem",
    heading: "Standardsoftware passt selten genau.",
    points: [
      "Excel-Listen und Zettel wachsen mit dem Betrieb, bis keiner mehr weiß, welche Version gilt.",
      "Fertige Programme haben viele Funktionen, die Sie nie brauchen, und Ihr eigener Ablauf muss sich trotzdem nach dem Programm richten.",
      "Für kleine Betriebe rechnen sich große Warenwirtschafts- oder ERP-Systeme meist nicht.",
    ],
  },
  steps: {
    label: "So laufen Projekte bei mir",
    heading: "Vom Ablauf zur fertigen Anwendung.",
    items: [
      {
        title: "Ablauf verstehen",
        text: "Ich schaue mir Ihren bestehenden Ablauf an: Was wird heute wie erfasst, wo hakt es, was muss die Software wirklich können.",
      },
      {
        title: "Konzept & Angebot",
        text: "Daraus schreibe ich auf, was die Anwendung können soll, und mache Ihnen ein Festpreisangebot. Es steht fest, bevor ich mit der Entwicklung anfange.",
      },
      {
        title: "Bau, Test & Übergabe",
        text: "Ich entwickle die Anwendung, teste sie mit echten Daten aus Ihrem Betrieb und übergebe sie einsatzbereit, inklusive Einweisung.",
      },
    ],
  },
  included: {
    label: "Leistungsumfang",
    heading: "Was ein Software-Projekt umfasst und was nicht.",
    items: [
      "Analyse des bestehenden Ablaufs und der benötigten Daten",
      "Individuelles Datenmodell statt starrem Standardformular",
      "Web-Anwendung, nutzbar im Browser ohne lokale Installation",
      "Anbindung an bestehende Werkzeuge, soweit sinnvoll und machbar",
      "Übergabe mit Einweisung und Dokumentation der Bedienung",
      "Betrieb und Wartung nach technischer Einstufung, separat vereinbart",
    ],
    note: "Eine Anwendung von mir ersetzt kein vollständiges ERP-System und keine Buchhaltungssoftware mit Schnittstelle zum Finanzamt. Ich baue Werkzeuge für einzelne, klar umrissene Abläufe. Was dazugehört und wo die technischen Grenzen liegen, kläre ich mit Ihnen vor dem Angebot.",
  },
  pricing: {
    label: "Kalkulation",
    heading: "Festpreis\u00ADprojekte ab 2.500 €.",
    tiers: [
      {
        name: "Individuelle Anwendung",
        price: "ab 2.500 €",
        priceNote: "Festpreis nach vereinbartem Umfang",
        highlight: true,
        features: [
          "Umfang und Anzahl der benötigten Funktionen",
          "Komplexität des Datenmodells und der Abläufe",
          "Schnittstellen zu bestehenden Systemen",
          "Umfang von Tests, Übergabe und Einweisung",
          "Optionale laufende Wartung und Weiterentwicklung",
        ],
      },
    ],
    footnote: `${TAX_NOTE} Den konkreten Preis lege ich erst nach dem Erstgespräch fest, wenn der Funktionsumfang klar ist.`,
    image: {
      src: "/work/carbon-care.jpg",
      alt: "Rechnungssoftware für Carbon Care: Rechnungsübersicht (Demoansicht mit Beispieldaten)",
      caption: "Aus der Praxis: Carbon-Care-Rechnungssoftware · Demoansicht mit Beispieldaten",
    },
  },
  faq: {
    label: "FAQ",
    heading: "Häufige Fragen.",
    items: [
      {
        q: "Was kostet individuelle Software?",
        a: "Das hängt davon ab, was die Anwendung können muss. Festpreisprojekte beginnen bei 2.500 €. Nach dem kostenlosen Erstgespräch nenne ich Ihnen den Festpreis schriftlich.",
      },
      {
        q: "Gibt es ein Beispiel aus der Praxis?",
        a: "Ja. Für Carbon Care habe ich eine individuelle Rechnungssoftware gebaut, die im täglichen Betrieb läuft. Details dazu finden Sie auf der Projektseite unten.",
      },
      {
        q: "Ersetzt das ein ERP-System oder eine Buchhaltungssoftware?",
        a: "Nein. Ich entwickle Anwendungen für einzelne Abläufe wie Rechnungen oder die interne Datenpflege, aber keine komplette Finanzbuchhaltung mit Anbindung ans Finanzamt. Ob das für Ihren Fall reicht, sage ich Ihnen im Erstgespräch.",
      },
      {
        q: "Wie lange dauert ein Software-Projekt?",
        a: "Das hängt vom Funktionsumfang ab. Nach dem Konzept- und Angebotsschritt nenne ich einen konkreten Zeitplan, bevor die Entwicklung startet.",
      },
      {
        q: "Übernehmen Sie auch die spätere Pflege?",
        a: "Auf Wunsch ja. Wie Betrieb und Pflege aussehen, hängt von der Technik der Anwendung ab. Das vereinbare ich mit Ihnen nach einer technischen Einstufung gesondert.",
      },
    ],
  },
  cta: {
    heading: "Welchen Ablauf darf ich für Sie vereinfachen?",
    text: "In der kostenlosen Erstberatung sehe ich mir Ihren heutigen Ablauf an. Danach wissen Sie, ob sich eine eigene Anwendung für Sie rechnet und in welchem Preisrahmen sie liegen würde.",
  },
  consultationHref: "/consultation?package=request_offer",
  references: {
    heading: "Carbon Care: vom manuellen Rechnungsablauf zur eigenen Anwendung.",
    items: [
      {
        name: "Carbon Care · Rechnungssoftware",
        text: "Vor dem Projekt hatte Carbon Care kein eigenes Werkzeug für einen wiederholbaren Rechnungsablauf. Ich entwickelte eine Anwendung mit eigenem Datenmodell für Rechnungen, Status und Zahlungsstand. Sie läuft seit Februar 2026 im Tagesbetrieb, unabhängig von der ebenfalls umgesetzten Landingpage. Die Abbildung zeigt Beispieldaten.",
        href: "https://carbon-care.de",
        label: "Kundenwebsite ansehen",
        internalLink: { href: "/projekte/carbon-care", label: "Projektseite ansehen" },
      },
    ],
  },
  related: {
    label: "Passende Seiten",
    items: [
      { label: "Webdesign Bergisches Land", href: "/webdesign-bergisches-land" },
      { label: "Website-Wache (Wartung)", href: "/website-wache" },
      { label: "Website-Rettung", href: "/website-rettung" },
      { label: "KI-Telefonassistenz", href: "/ki-telefonassistenz" },
      { label: "Projekte", href: "/projekte" },
      { label: "Lernplattform für Ausbildungsbetriebe (Zusatzangebot)", href: "https://verkauf.pagefoundry.de" },
    ],
  },
};

export default function IndividuelleSoftwarePage() {
  return (
    <>
      <JsonLd data={getServiceSchema({ name: TITLE, description: DESCRIPTION, url: URL })} />
      <ServiceLanding data={data} seo={{ breadcrumb: [{ name: "Individuelle Software", path: "/individuelle-software" }] }} />
    </>
  );
}
