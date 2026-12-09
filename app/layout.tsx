import './globals.css';
import type { ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { Bebas_Neue, Space_Grotesk, Space_Mono } from 'next/font/google';
import BackgroundAnimated from '@/components/BackgroundAnimated';
import Navbar from '@/components/Navbar';
import { I18nProvider } from '@/i18n/I18nProvider';
import { getServerI18n } from '@/i18n/server';
import { AttributionProvider } from '@/components/AttributionProvider';
import { DEFAULT_OG_IMAGE } from '@/lib/seo/metadata';

const bebasNeue = Bebas_Neue({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

const spaceMono = Space_Mono({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

const BASE = "https://pagefoundry.de";

const footerLinkGroups = [
  {
    heading: "Websites",
    links: [
      { label: "Website erstellen lassen", href: "/website-erstellen-lassen" },
      { label: "Website-Kosten", href: "/website-kosten" },
      { label: "Website mieten", href: "/website-mieten" },
      { label: "Bestehende Website überarbeiten", href: "/website-rettung" },
      { label: "Website für Handwerker", href: "/website-fuer-handwerker" },
      { label: "Website für Restaurants und Cafés", href: "/website-fuer-gastronomie" },
    ],
  },
  {
    heading: "Region",
    links: [
      { label: "Webdesign Bergisches Land", href: "/webdesign-bergisches-land" },
      { label: "Webdesign Wuppertal", href: "/webdesign-wuppertal" },
      { label: "Webdesign Remscheid", href: "/webdesign-remscheid" },
      { label: "Webdesign Wermelskirchen", href: "/webdesign-wermelskirchen" },
      { label: "Webdesign Wipperfürth", href: "/webdesign-wipperfuerth" },
      { label: "Webdesign Radevormwald", href: "/webdesign-radevormwald" },
      { label: "SEO Hückeswagen", href: "/seo-hueckeswagen" },
    ],
  },
  {
    heading: "Mehr",
    links: [
      { label: "KI-Telefonassistenz", href: "/ki-telefonassistenz" },
      { label: "Individuelle Software", href: "/individuelle-software" },
      { label: "Website-Wache", href: "/website-wache" },
      { label: "Projekte", href: "/projekte" },
      { label: "Now", href: "/now" },
      { label: "KI-Sichtbarkeits-Check", href: "https://audit.pagefoundry.de" },
    ],
  },
];

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: {
    default: "PageFoundry | Landing Pages, Hosting & SEO",
    template: "%s · PageFoundry",
  },
  description:
    "PageFoundry baut hochkonvertierende Landing Pages, übernimmt Hosting, SEO-Optimierung und Speed-Tuning – transparent kalkuliert, ohne Retainer.",
  authors: [{ name: "PageFoundry", url: BASE }],
  creator: "PageFoundry",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  openGraph: {
    type: "website",
    siteName: "PageFoundry",
    title: "PageFoundry | Landing Pages, Hosting & SEO",
    description:
      "Hochkonvertierende Landing Pages, Hosting, SEO & Speed-Optimierung. Klar kalkuliert, keine Retainer.",
    url: BASE,
    locale: "de_DE",
    alternateLocale: ["en_US"],
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "PageFoundry | Landing Pages, Hosting & SEO",
    description:
      "Hochkonvertierende Landing Pages, Hosting, SEO & Speed-Optimierung.",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { lang, messages } = await getServerI18n();
  return (
    <html lang={lang} className={`${bebasNeue.variable} ${spaceGrotesk.variable} ${spaceMono.variable}`}>
      <body className="relative min-h-screen bg-pfBg text-pfText">
        <a
          href="#inhalt"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-pfAccent focus:px-4 focus:py-3 focus:font-mono focus:text-xs focus:uppercase focus:tracking-widest focus:text-pfBg"
        >
          {lang === "de" ? "Zum Inhalt springen" : "Skip to content"}
        </a>
        <BackgroundAnimated />
        <I18nProvider lang={lang} messages={messages}>
          <AttributionProvider>
          <div className="relative z-10 flex min-h-screen flex-col">
            <Navbar />
            <main id="inhalt" className="flex-1">{children}</main>
            <footer className="border-t border-pfBorder text-xs text-pfMuted px-6 py-10">
              {lang === "de" && (
                <nav aria-label="Leistungen und Regionen" className="mx-auto mb-10 grid max-w-screen-xl gap-8 border-b border-pfBorder pb-10 sm:grid-cols-3">
                  {footerLinkGroups.map((group) => (
                    <div key={group.heading}>
                      <p className="mb-3 font-mono text-[0.7rem] uppercase tracking-widest text-pfMuted">{group.heading}</p>
                      <ul className="grid gap-1">
                        {group.links.map((link) => (
                          <li key={link.href}>
                            <a href={link.href} className="inline-flex min-h-8 items-center text-sm text-pfSubtle transition-colors hover:text-pfAccent">
                              {link.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </nav>
              )}
              <div className="max-w-screen-xl mx-auto flex flex-col gap-2 items-center">
                <span className="font-mono tracking-widest uppercase text-[0.7rem] text-pfMuted">
                  © {new Date().getFullYear()} PageFoundry
                </span>
                <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 font-mono text-[0.7rem] tracking-widest uppercase">
                  <a href="mailto:admin@pagefoundry.de" className="hover:text-pfAccent transition-colors">admin@pagefoundry.de</a>
                  <a href="tel:+4921928743999" className="hover:text-pfAccent transition-colors">+49 2192 8743999</a>
                  <span className="self-center text-center text-pfMuted">{lang === "de" ? "Mein KI-Assistent nimmt an, ich rufe zurück." : "My AI assistant answers; I call you back."}</span>
                  <a href="https://wa.me/4915167076918" className="block hover:text-pfAccent transition-colors">WhatsApp</a>
                </div>
                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 font-mono text-[0.7rem] tracking-widest uppercase sm:gap-x-6">
                  <a href="/impressum" className="justify-center hover:text-pfAccent transition-colors">{lang === "de" ? "Impressum" : "Imprint"}</a>
                  <a href="/datenschutz" className="justify-center hover:text-pfAccent transition-colors">{lang === "de" ? "Datenschutz" : "Privacy"}</a>
                  <a href="/agb" className="justify-center hover:text-pfAccent transition-colors">{lang === "de" ? "AGB" : "Terms"}</a>
                  <a
                    href={lang === "de" ? "/en" : "/"}
                    hrefLang={lang === "de" ? "en" : "de"}
                    lang={lang === "de" ? "en" : "de"}
                    className="justify-center hover:text-pfAccent transition-colors"
                  >
                    {lang === "de" ? "English" : "Deutsch"}
                  </a>
                </div>
              </div>
            </footer>
          </div>
          </AttributionProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
