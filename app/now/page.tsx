import Link from "next/link";
import ServiceCTA from "@/components/landing/ServiceCTA";
import JsonLd, { FOUNDER_ID, founderJsonLd, getBreadcrumbSchema, whatsappHref } from "@/components/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";

// Stand der Seite: bei jeder Aktualisierung hier und in app/sitemap.ts ändern.
const STAND = "9. Dezember 2026";
const STAND_KURZ = "09.12.2026";
const STAND_ISO = "2026-12-09T01:26:00+01:00"; // mit Uhrzeit: Google verlangt bei ProfilePage.dateModified eine DateTime

const TITLE = "Now: Woran Fabian Franke gerade arbeitet";
const DESCRIPTION =
  "Fabian Franke, PageFoundry in Hückeswagen: woran ich im Dezember 2026 arbeite, was ich privat baue und wie Sie mich erreichen.";
const URL = "https://pagefoundry.de/now";

export const metadata = createPageMetadata({
  path: "/now",
  title: TITLE,
  description: DESCRIPTION,
  locale: "de_DE",
});

const columns = [
  {
    label: "Beruflich",
    heading: "Websites und Software für Betriebe aus der Region.",
    text: "Mein Schwerpunkt sind Websites für kleine Betriebe im Bergischen Land. Sie kaufen sie zum Festpreis oder lassen sie monatlich betreuen. Dazu kommen individuelle Software, eine KI-Telefonassistenz und die Website-Wache für Überwachung und Wartung.",
  },
  {
    label: "Privat",
    heading: "Zwei Handyspiele und ein Minecraft-Mod.",
    text: "In meiner Freizeit baue ich mit der Spiele-Engine Godot zwei kleine Handyspiele: ein Idle-Spiel rund um einen Bienenstock und ein Stapelspiel, bei dem man mit einem Tipp Kiesel auf einen Turm fallen lässt. Beide tragen noch Arbeitstitel und sind nicht veröffentlicht. Dazu kommt Monster Dex, ein eigener Minecraft-Mod für einen privaten Server mit dem Modpack Prominence II. Er führt Buch, welche Kreaturen man schon besiegt hat, und gibt für jede neue Art einmal eine kleine Belohnung.",
  },
];

const points = [
  "Terminbuchung ohne Drittanbieter: In Kundenwebsites baue ich dafür eine eigene Lösung ein. Wer schon einen Kalender oder Buchungsdienst nutzt, kann ihn auf Wunsch behalten.",
  "Zuletzt live: Im Februar 2026 ging für Carbon Care eine Landingpage mit eigener Rechnungssoftware online, im Juni 2026 folgte der Relaunch für The Loft in Wuppertal.",
  "Erreichbarkeit: Montag bis Freitag von 8 bis 18 Uhr. Anrufe nimmt zuerst mein KI-Assistent an, danach rufe ich zurück.",
];

const related = [
  { label: "Projekt Carbon Care", href: "/projekte/carbon-care" },
  { label: "Projekt The Loft", href: "/projekte/the-loft" },
  { label: "Webdesign Bergisches Land", href: "/webdesign-bergisches-land" },
  { label: "Alle Projekte", href: "/projekte" },
];

const profilePageJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  name: TITLE,
  url: URL,
  inLanguage: "de-DE",
  dateModified: STAND_ISO,
  mainEntity: { "@id": FOUNDER_ID },
};

export default function NowPage() {
  return (
    <div data-public-page lang="de" className="relative z-10 text-pfText">
      <JsonLd data={founderJsonLd} />
      <JsonLd data={profilePageJsonLd} />
      <JsonLd data={getBreadcrumbSchema([{ name: "Now", path: "/now" }])} />

      <section className="relative overflow-hidden px-6 pb-16 pt-32 md:px-10 md:pt-36">
        <div className="mx-auto max-w-screen-xl">
          <span className="label-mono mb-8 block">Now · Stand {STAND}</span>
          <h1 className="max-w-4xl font-display text-5xl leading-[0.9] tracking-wide text-pfText md:text-7xl">
            Woran ich gerade arbeite.
          </h1>
          <div className="my-8 h-px w-28 bg-gradient-to-r from-pfAccent to-transparent" />
          <p className="max-w-2xl text-base leading-8 text-pfSubtle md:text-lg">
            Ich bin Fabian Franke und betreibe PageFoundry allein in Hückeswagen. Auf dieser Seite steht, womit ich mich im Moment beschäftige, beruflich und privat. Wenn sich daran etwas ändert, passe ich sie an.
          </p>
        </div>
      </section>

      <section className="border-t border-pfBorder bg-pfSurface/40 px-6 py-16 md:px-10 md:py-20">
        <div className="mx-auto grid max-w-screen-xl gap-10 lg:grid-cols-2">
          {columns.map((column) => (
            <div key={column.label}>
              <span className="label-mono mb-4 block">{column.label}</span>
              <h2 className="font-display text-3xl leading-none text-pfText md:text-4xl">{column.heading}</h2>
              <p className="mt-4 text-sm leading-7 text-pfSubtle md:text-base">{column.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-6 py-16 md:px-10 md:py-20">
        <div className="mx-auto max-w-screen-xl">
          <span className="label-mono mb-4 block">Zurzeit</span>
          <h2 className="mb-8 font-display text-4xl leading-none text-pfText md:text-6xl">Was gerade auf dem Tisch liegt.</h2>
          <div className="max-w-3xl">
            {points.map((point, index) => (
              <div key={point} className="flex gap-5 border-b border-pfBorder py-5 last:border-b-0">
                <span className="mt-1 shrink-0 font-mono text-[0.62rem] tracking-widest text-pfAccent">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="text-sm leading-7 text-pfSubtle md:text-base">{point}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-pfBorder bg-pfSurface px-6 py-16 md:px-10 md:py-20">
        <div className="mx-auto max-w-screen-xl">
          <div className="overflow-hidden border border-pfBorder bg-pfSurface max-w-3xl">
            <div className="flex items-center justify-between gap-4 border-b border-pfBorder px-4 py-3 md:px-5">
              <p className="font-mono text-[0.58rem] uppercase tracking-[0.18em] text-pfAccent">Now-Seite</p>
              <p className="text-right font-mono text-[0.5rem] uppercase tracking-[0.14em] text-pfMuted">Stand {STAND_KURZ}</p>
            </div>
            <div className="p-5 md:p-6">
              <h2 className="font-display text-2xl leading-tight text-pfText md:text-3xl">Zuletzt aktualisiert am {STAND}.</h2>
              <p className="mt-4 text-sm leading-7 text-pfSubtle md:text-base">
                Eine Now-Seite zeigt, womit sich jemand gerade beschäftigt, und nicht den ganzen Lebenslauf. Die Idee stammt von Derek Sivers, gesammelt werden solche Seiten auf{" "}
                <a href="https://nownownow.com/about" target="_blank" rel="noopener noreferrer" className="text-pfAccent underline underline-offset-4">nownownow.com</a>.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-pfBorder bg-pfSurface/40 px-6 py-14 md:px-10">
        <div className="mx-auto max-w-screen-xl">
          <span className="label-mono mb-5 block">Passende Seiten</span>
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
            {related.map((link) => (
              <Link key={link.href} href={link.href} className="btn-outline">
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <ServiceCTA
        heading="Sie planen etwas für Ihren Betrieb?"
        text="Ob Website, Software oder beides: Im kostenlosen Erstgespräch sage ich Ihnen, was ich für Ihr Vorhaben vorschlagen würde."
        whatsappHref={whatsappHref("eine Erstberatung")}
      />
    </div>
  );
}
