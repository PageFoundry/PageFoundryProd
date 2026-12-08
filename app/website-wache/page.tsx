import Link from "next/link";
import ServiceLanding, { type ServiceLandingData } from "@/components/landing/ServiceLanding";
import JsonLd, { getServiceSchema } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";

const TITLE = "Website-Wache – Website-Überwachung & Wartung";
const META_TITLE = "Website-Wartung & Überwachung, monatlich kündbar";
const DESCRIPTION =
  "Website-Monitoring mit Monatsbericht für 49 € im Monat. Website-Wache Care für 99 € im Monat umfasst zusätzlich bis zu 60 Minuten für kleine technische Korrekturen.";
const URL = "https://pagefoundry.de/website-wache";

const TAX_NOTE =
  "Alle Preise sind Endpreise, monatlich kündbar. Als Kleinunternehmer nach § 19 UStG weise ich keine Umsatzsteuer aus.";

export const metadata = createPageMetadata({
  path: "/website-wache",
  title: META_TITLE,
  description: DESCRIPTION,
  locale: "de_DE",
});

const data: ServiceLandingData = {
  eyebrow: "Website-Wache",
  heroHeading: "Website-Wartung und Monitoring für Ihren Betrieb",
  heroSubline:
    "Für 49 € im Monat überwache ich Erreichbarkeit, SSL und Ladezeit Ihrer Website. Bei Auffälligkeiten melde ich mich. Sie erhalten jeden Monat einen Bericht. Im Care-Paket für 99 € monatlich sind zusätzlich bis zu 60 Minuten für kleine technische Korrekturen enthalten.",
  problem: {
    label: "Das Problem",
    heading: "Welche Probleme ohne Überwachung spät auffallen.",
    points: [
      "Läuft das SSL-Zertifikat ab, zeigen Browser statt Ihrer Seite eine Sicherheitswarnung. Ohne Überwachung bleibt das oft tagelang unbemerkt.",
      "Fällt der Server beim Hoster aus, erfahren viele Betriebe davon erst, wenn ein Kunde anruft.",
      "Eine langsame Seite zeigt keine Fehlermeldung. Besucher warten nur länger, und manche brechen ab.",
    ],
  },
  steps: {
    label: "So funktioniert's",
    heading: "So läuft die Wartung bei mir ab.",
    items: [
      {
        title: "Einrichten",
        text: "Ich nehme Ihre Website in die Überwachung auf. Geprüft werden Erreichbarkeit, SSL-Zertifikat und Antwortzeit, und zwar von außen. An Ihrer Seite selbst ändere ich dafür nichts.",
      },
      {
        title: "Überwachen & melden",
        text: "Die Prüfung läuft rund um die Uhr automatisch. Bei einem Ausfall, einem bald ablaufenden Zertifikat oder ungewöhnlich langen Antwortzeiten melde ich mich bei Ihnen.",
      },
      {
        title: "Berichten & pflegen",
        text: "Einmal im Monat bekommen Sie einen kurzen Bericht. Im Care-Paket sind außerdem bis zu 60 Minuten für kleine Korrekturen und Updates nach Absprache enthalten.",
      },
    ],
  },
  included: {
    label: "Leistungsumfang",
    heading: "Was ich im Blick behalte.",
    items: [
      "Erreichbarkeit (Uptime) rund um die Uhr",
      "SSL-Zertifikat und rechtzeitige Ablauf-Warnung",
      "Antwort- und Ladezeit",
      "Monatlicher Kurzbericht in Klartext",
      "Kleine inhaltliche und technische Korrekturen (je nach Paket)",
      "Fester Ansprechpartner statt Hotline",
    ],
    note: "Die Überwachung prüft von außen über HTTP, TLS und die Antwortzeit. So fallen die häufigsten Ausfälle früh auf, repariert wird dadurch aber nichts automatisch. Was ich behebe, steht im Monatsbericht.",
  },
  table: {
    heading: "Ein Monatsbericht als Beispiel",
    caption: "Musterbericht der Website-Wache mit frei gewählten Beispieldaten für Oktober 2026",
    columns: ["Oktober 2026 · Beispieldaten"],
    rows: [
      { label: "Erreichbarkeit", cells: ["99,98 %. Am 12. Oktober war die Website von 08:42 bis 08:51 Uhr nicht erreichbar."] },
      { label: "Meldung", cells: ["Der Betreiber bekam eine Ausfallmeldung und nach neun Minuten die Nachricht, dass die Website wieder erreichbar war."] },
      { label: "SSL-Zertifikat", cells: ["Am Monatsende noch 54 Tage gültig. Im Berichtsmonat stand keine Verlängerung an."] },
      { label: "Antwortzeit", cells: ["Im Median antwortete der Server nach 320 Millisekunden."] },
    ],
  },
  pricing: {
    label: "Preise",
    heading: "Zwei Leistungen für extern gehostete Websites.",
    tiers: [
      {
        name: "Website-Wache",
        price: "49 €",
        priceNote: "pro Monat",
        features: [
          "Uptime-, SSL- & Ladezeit-Überwachung",
          "Frühwarnung bei Problemen",
          "Monatlicher Kurzbericht",
        ],
      },
      {
        name: "Website-Wache Care",
        price: "99 €",
        priceNote: "pro Monat",
        highlight: true,
        features: [
          "Alles aus Website-Wache",
          "Bis zu 60 Min. Kleinfixes pro Monat",
          "Updates nach Absprache",
          "Bevorzugte Bearbeitung",
        ],
      },
    ],
    footnote: `${TAX_NOTE} Wenn ich Ihre Website hosten soll: Betrieb für 25 €/Monat mit Hosting, Domain, SSL, Backups, Überwachung und Bericht. Änderungen nach Aufwand (19 € je angefangene 15 Minuten); jederzeit mit einem Monat Frist kündbar.`,
  },
  faq: {
    label: "FAQ",
    heading: "Fragen zur Website-Wartung.",
    items: [
      {
        q: "Wer übernimmt Updates und Backups für meinen Betrieb in Remscheid?",
        a: "Ich betreue Websites in Remscheid von Hückeswagen aus. Bei externem Hosting überwache ich für 49 € im Monat Erreichbarkeit, SSL und Antwortzeit. Backups und Wiederherstellung bleiben bei Ihnen oder Ihrem Hoster, sofern wir die Übernahme nicht vereinbaren. Im Care-Paket für 99 € sind bis zu 60 Minuten für kleine Korrekturen enthalten. Welche CMS-Updates ich übernehmen kann und wie wir vorab sichern, klären wir anhand Ihrer Website.",
      },
      {
        q: "Muss ich meinen Hoster wechseln?",
        a: "Nein. Die Website-Wache läuft unabhängig von Ihrem Hoster und überwacht Ihre Seite von außen.",
      },
      {
        q: "Was ist der Unterschied zwischen Website-Überwachung und Website-Wartung?",
        a: "Die Überwachung prüft, ob Ihre Website erreichbar ist, das SSL-Zertifikat gültig bleibt und die Antwortzeiten auffällig werden. Wartung umfasst konkrete Arbeiten an der Website. Die Website-Wache enthält die Überwachung und einen monatlichen Kurzbericht. Website-Wache Care ergänzt bis zu 60 Minuten Kleinfixes pro Monat und Updates nach Absprache. So können Sie den Umfang passend zu Ihrer Website wählen.",
      },
      {
        q: "Wird ein erkannter Fehler automatisch repariert?",
        a: (
          <>
            Die Website-Wache erkennt Auffälligkeiten und meldet Probleme früh. Sie repariert nicht automatisch jede Störung. Kleine Korrekturen sind je nach Paket enthalten; größere Arbeiten stimme ich vorab mit Ihnen ab. Wenn Ihre Website grundsätzlich überarbeitet werden muss, finden Sie unter <Link href="/website-rettung" className="text-pfAccent underline underline-offset-4">Website-Rettung</Link> das passende Angebot.
          </>
        ),
        aText: "Die Website-Wache erkennt Auffälligkeiten und meldet Probleme früh. Sie repariert nicht automatisch jede Störung. Kleine Korrekturen sind je nach Paket enthalten; größere Arbeiten stimme ich vorab mit Ihnen ab. Wenn Ihre Website grundsätzlich überarbeitet werden muss, finden Sie unter Website-Rettung das passende Angebot.",
      },
      {
        q: "Was kostet es, wenn mal mehr zu tun ist?",
        a: "Im Care-Paket sind bis zu 60 Minuten im Monat für kleine Korrekturen enthalten. Für alles, was darüber hinausgeht, nenne ich Ihnen vorher Aufwand und Preis und fange erst nach Ihrer Zusage an.",
      },
      {
        q: "Bekomme ich mit, was passiert?",
        a: "Ja. Jeden Monat gibt es einen verständlichen Kurzbericht: Verfügbarkeit, Auffälligkeiten und was ich erledigt habe.",
      },
      {
        q: "Kann ich monatlich kündigen?",
        a: "Ja, die Pakete sind monatlich kündbar.",
      },
    ],
  },
  cta: {
    heading: "Soll ich Ihre Seite in die Wache nehmen?",
    text: "Schicken Sie mir die Adresse Ihrer Website. Ich sehe sie mir kostenlos an und sage Ihnen, ob die Wache reicht oder Care besser passt.",
  },
  related: {
    label: "Passende Seiten",
    items: [
      { label: "SEO Hückeswagen", href: "/seo-hueckeswagen" },
      { label: "Webdesign Bergisches Land", href: "/webdesign-bergisches-land" },
      { label: "Website-Rettung", href: "/website-rettung" },
      { label: "Website mieten", href: "/website-mieten" },
    ],
  },
};

export default function WebsiteWachePage() {
  return (
    <>
      <JsonLd data={getServiceSchema({ name: TITLE, description: DESCRIPTION, url: URL })} />
      <ServiceLanding data={data} seo={{ breadcrumb: [{ name: "Website-Wache", path: "/website-wache" }] }} />
    </>
  );
}
