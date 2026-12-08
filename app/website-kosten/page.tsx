import Link from "next/link";
import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";
import { costTable, stageOffers } from "@/lib/seo/costTables";

const TITLE = "Website-Kosten";
const META_TITLE = "Was kostet eine Website? Einmalige und laufende Kosten";
const DESCRIPTION =
  "Was kostet eine Website? Einmalig 790 €, 1.390 € oder 2.490 €, Betrieb 25 € im Monat. Dazu Kosten pro Jahr und Baukasten, Freelancer, Agentur im Vergleich.";
const linkClass = "text-pfAccent underline underline-offset-4";

// The euro amounts in the prose below are worked out from src/lib/websitePricing.ts (check: tools/paket2_zahlen.py in the SEO folder).
// The tables compute theirs from the same data; update the prose by hand when prices change.
const PATH = "/website-kosten";

export const metadata = createPageMetadata({ path: PATH, title: META_TITLE, description: DESCRIPTION, locale: "de_DE" });

const data: ServiceLandingData = {
  eyebrow: "Preise offen gerechnet",
  heroHeading: "Was kostet eine Website? Eine Rechnung statt einer Preisspanne.",
  heroSubline:
    "Ratgeber nennen für eine Website meist Spannen von wenigen hundert bis zu mehreren zehntausend Euro. Planen können Sie damit nicht. Ich rechne deshalb mit meinen eigenen Preisen: was eine Homepage einmalig kostet, was danach im Monat und im Jahr dazukommt und welche Entscheidungen den Preis verändern. Sie sollen vor dem Auftrag wissen, was die Website im ersten Jahr und danach kostet, nicht erst mit der Rechnung.",
  guide: {
    heading: "Einmalige Kosten und laufende Kosten.",
    surface: true,
    paragraphs: [
      "Die einmaligen Kosten zahlen Sie für den Bau: Seitenplan, Gestaltung, Umsetzung für Handy und Computer, eine Korrekturrunde und die Abnahme. Danach steht die Website, und ab dann fallen andere Kosten an.",
      "Laufend braucht jede Website eine Domain, Hosting, ein SSL-Zertifikat für die verschlüsselte Verbindung, Backups und jemanden, der merkt, wenn die Seite nicht erreichbar ist. Das gilt für den Baukasten genauso wie für die Agentur. Verschieden ist nur, ob Sie es einzeln bezahlen, im Paket oder als Teil einer Monatsgebühr.",
      "Bei mir gibt es dafür zwei Wege:",
    ],
    lists: [
      {
        items: [
          <>
            <strong className="font-medium text-pfText">Kauf mit Betrieb:</strong> Sie bezahlen die Website einmal. Für den Betrieb zahlen Sie 25 € im Monat, also 300 € im Jahr. Dafür kümmere ich mich um Hosting, Domain, SSL-Zertifikat, Backups und Überwachung und schicke Ihnen einen Bericht. Änderungen bezahlen Sie nach Aufwand. Kündigen können Sie den Betrieb jederzeit mit einem Monat Frist.
          </>,
          <>
            <strong className="font-medium text-pfText">Betreut, nur für Unternehmen:</strong> Sie zahlen zum Start weniger und danach 24 Monate lang einen festen Monatsbeitrag. Darin enthalten sind der Betrieb und jeden Monat ein Kontingent für Änderungen.
          </>,
        ],
      },
    ],
    closing: [
      <>
        Weitere laufende Kosten entstehen nur, wenn Sie sie wählen: die Lizenz eines externen Buchungstools, falls Sie es statt meiner eigenen Terminbuchung möchten, und die Zahlungsgebühren eines Shops. Liegt Ihre Website bei einem anderen Hoster, gibt es die{" "}
        <Link href="/website-wache" className={linkClass}>Website-Wartung</Link>: Für 49 € im Monat, also 588 € im Jahr, überwache ich Erreichbarkeit, SSL und Ladezeit und warne Sie früh. Kleine Korrekturen sind erst in der Variante Care für 99 € im Monat enthalten.
      </>,
    ],
  },
  problem: {
    label: "Preistreiber",
    heading: "Was den Preis verändert.",
    points: [
      "Umfang. Eine Onepage mit bis zu sechs Abschnitten ist schneller geplant und gebaut als fünf oder zehn Unterseiten. Jede weitere Seite braucht eigenen Inhalt, Gestaltung und eine Prüfung auf dem Handy.",
      "Funktionen. Kontakt per WhatsApp, Anruf und Karte gehört immer dazu, ein Kontaktformular ab Gefunden. Ein Modul wie Terminbuchung, Anfrage-Workflow oder ein kleiner Shop bis 20 Produkte ohne Varianten macht daraus die Stufe Gebucht. Die Terminbuchung baue ich selbst, ohne Drittanbieter und ohne Lizenzkosten. Mehrere Sprachen, ein Shop mit Varianten oder Schnittstellen zu anderen Programmen sind in den Stufen nicht beschrieben. Ob und wie das geht, kläre ich im Erstgespräch.",
      "Arbeit außerhalb des Angebots. Der Festpreis gilt für den beschriebenen Umfang mit einer Korrekturrunde. Kommt etwas dazu, das nicht im Angebot steht, etwa eine zweite Korrekturrunde, stimme ich das vorher mit Ihnen ab und rechne 19 € je angefangene 15 Minuten.",
    ],
    note: "Gute Vorbereitung senkt den Festpreis nicht, aber sie beschleunigt den Start. Klären Sie deshalb früh, wer Texte und Fotos liefert; das steht im Angebot. Sind beide früh da, ist die Website nach rund 10–14 Tagen online, abhängig von Inhalten und Freigaben.",
  },
  steps: {
    label: "Ablauf",
    heading: "So kommen Sie zu einem verbindlichen Preis.",
    items: [
      {
        title: "Stufe einordnen",
        text: "Anhand von Seitenzahl und Funktionen ordne ich Ihr Vorhaben einer der drei Stufen zu. Passt es in keine Stufe, sage ich das im Erstgespräch.",
      },
      {
        title: "Kauf oder Betreuung wählen",
        text: "Sie zahlen einmal, und die Website gehört Ihnen. Oder Sie starten als Unternehmen mit einer kleineren Einrichtung und einem festen Monatsbeitrag über 24 Monate.",
      },
      {
        title: "Angebot schriftlich",
        text: "Umfang, Preis und Zeitplan stehen im schriftlichen Angebot. Mehrarbeit stimme ich vorher mit Ihnen ab.",
      },
    ],
  },
  included: {
    label: "Enthalten",
    heading: "Was in den Preisen enthalten ist.",
    items: [
      "Planung der Seitenstruktur und Gestaltung",
      "Mobile Umsetzung",
      "Kontakt, WhatsApp, Anruf und Karte",
      "Impressum und Datenschutz eingebunden",
      "Basis-SEO; ab Gefunden lokale SEO-Grundlage und Google-Unternehmensprofil",
      "Eine Korrekturrunde und Abnahme mit Prüfliste",
    ],
    note: "Nicht enthalten sind Lizenzen für Fremddienste, falls Sie statt der eigenen Terminbuchung ein externes Buchungstool wünschen, Zahlungsgebühren eines Shops und Arbeiten außerhalb des vereinbarten Umfangs. Texte, Bilder, Seitenumfang und spätere Betreuung werden im Angebot festgelegt.",
  },
  table: costTable,
  afterTable: {
    heading: "Baukasten, Freelancer oder Agentur: wofür Sie bezahlen.",
    surface: true,
    paragraphs: [
      "Neben dem Preis unterscheiden sich die drei Wege darin, wofür Sie bezahlen und wie viel Arbeit bei Ihnen bleibt. Preise anderer Anbieter nenne ich hier nicht, weil sie sich zu oft ändern.",
    ],
    table: {
      caption: "Vergleich von Baukasten, Freelancer und Agentur: wer baut, wofür Sie bezahlen, was bei Ihnen bleibt",
      columns: ["Baukasten", "Freelancer", "Agentur"],
      rows: [
        { label: "Wer baut die Website?", cells: ["Sie selbst, mit Vorlagen des Anbieters", "eine Person, von der Planung bis zur Umsetzung", "ein Team, meist mit Projektleitung, Design und Entwicklung"] },
        { label: "Wofür Sie bezahlen", cells: ["eine Monats- oder Jahresgebühr, solange die Seite läuft", "Festpreis oder Stundensatz, je nach Anbieter", "einen Projektpreis, Betreuung nach Vereinbarung"] },
        { label: "Was bei Ihnen bleibt", cells: ["Texte, Bilder, Aufbau, Impressum und Datenschutz, spätere Pflege", "Inhalte liefern und freigeben", "Inhalte liefern, Abstimmung mit mehreren Beteiligten"] },
        { label: "Wechsel zu einem anderen Anbieter", cells: ["meist nur mit einem Neubau", "hängt davon ab, wem Domain und Website gehören", "hängt vom Vertrag ab"] },
        { label: "Passt, wenn …", cells: ["Sie Zeit haben und selbst bauen möchten", "Sie einen festen Ansprechpartner möchten und das Projekt überschaubar ist", "das Projekt groß ist, mit vielen Seiten, Sprachen oder Beteiligten"] },
      ],
    },
    closing: [
      "PageFoundry gehört in die mittlere Spalte, denn ich arbeite allein. Nach dem Kauf gehört Ihnen die Website. In der Betreuung geht sie nach 24 Monaten oder mit einer Ablöse in Ihr Eigentum über, und die Domain läuft dort ab dem ersten Tag auf Ihren Namen. Für ein großes Projekt mit vielen Beteiligten ist eine Agentur oft die bessere Wahl.",
    ],
  },
  faq: {
    label: "FAQ",
    heading: "Website-Kosten: häufige Fragen.",
    items: [
      {
        q: "Was kostet eine Website für ein kleines Unternehmen?",
        a: "Bei PageFoundry kostet eine Website einmalig 790 € (eine Seite), 1.390 € (bis zu fünf Seiten) oder 2.490 € (bis zu zehn Seiten oder fünf Seiten mit Buchungs-, Anfrage- oder Shopmodul). Für den Betrieb mit Hosting, Domain, SSL, Backups und Überwachung kommen auf Wunsch 25 € im Monat dazu.",
      },
      {
        q: "Welche laufenden Kosten hat eine Website?",
        a: "Laufend fallen Domain, Hosting, SSL-Zertifikat, Backups und Überwachung an. Bei mir ist das im Betrieb für 25 € im Monat gebündelt; in der betreuten Variante steckt es im Monatsbeitrag. Die eigene Terminbuchung verursacht keine Zusatzkosten; nur wenn Sie ein externes Buchungstool wünschen, kommt dessen Lizenz hinzu.",
      },
      {
        q: "Was kostet eine Website im Monat und im Jahr?",
        a: "Bei Kauf mit Betrieb zahlen Sie nach dem Kaufpreis 25 € im Monat, also 300 € im Jahr. Im ersten Jahr zahlen Sie damit 1.090 € (Sichtbar), 1.690 € (Gefunden) oder 2.790 € (Gebucht). In der betreuten Variante für Unternehmen kostet das erste Jahr mit Einrichtung 778 €, 1.338 € oder 2.218 €.",
      },
      {
        q: "Was kostet ein Webdesigner pro Stunde?",
        a: "Website-Projekte rechne ich nicht nach Stunden ab, sondern zum festen Preis je Stufe. Nur Arbeiten außerhalb des vereinbarten Umfangs berechne ich nach Zeit: 19 € je angefangene 15 Minuten, vorher abgestimmt.",
      },
      {
        q: "Warum sind feste Preise möglich?",
        a: "Weil der Umfang jeder Stufe fest beschrieben ist: Seitenzahl, Funktionen, eine Korrekturrunde. Was darüber hinausgeht, bespreche ich vorher mit Ihnen und rechne es nicht nachträglich ab.",
      },
      {
        q: "Ist Mieten günstiger als Kaufen?",
        a: (
          <>
            Das hängt von der Stufe ab und davon, wie oft Sie etwas ändern lassen. Die Rechnung für alle drei Stufen steht auf der Seite{" "}
            <Link href="/website-mieten" className={linkClass}>Website mieten</Link>.
          </>
        ),
        aText:
          "Das hängt von der Stufe ab und davon, wie oft Sie etwas ändern lassen. Die Rechnung für alle drei Stufen steht auf der Seite Website mieten.",
      },
      {
        q: "Kommt auf die Preise noch Umsatzsteuer?",
        a: "Nein. Alle Preise sind Endpreise. Als Kleinunternehmer nach § 19 UStG weise ich keine Umsatzsteuer aus.",
      },
    ],
  },
  related: {
    label: "Passende Seiten",
    items: [
      { label: "Website erstellen lassen", href: "/website-erstellen-lassen" },
      { label: "Website mieten", href: "/website-mieten" },
      { label: "Bestehende Website überarbeiten", href: "/website-rettung" },
      { label: "Website-Wache", href: "/website-wache" },
      { label: "Webdesign Bergisches Land", href: "/webdesign-bergisches-land" },
    ],
  },
  cta: {
    heading: "Welche Stufe passt zu Ihrem Betrieb?",
    text: "Schildern Sie mir kurz Ihr Vorhaben. Ich antworte am selben Werktag mit passender Stufe und Preisrahmen.",
  },
  auditHint: true,
};

export default function WebsiteKostenPage() {
  return (
    <>
      <JsonLd data={{ ...getServiceSchema({ name: "Website-Stufen und Kosten", description: DESCRIPTION, url: `https://pagefoundry.de${PATH}` }), offers: stageOffers }} />
      <ServiceLanding data={data} seo={{ breadcrumb: [{ name: TITLE, path: PATH }] }} />
    </>
  );
}
