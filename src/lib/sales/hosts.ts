// Plattform-Erkennung und "eigener Host" einer Firma. Browserfaehig (keine Node-Module),
// damit Portal-Komponenten und Server dieselbe Regel nutzen.
//
// Ein Profil auf einer Plattform (facebook.com, gelbeseiten.de …) ist KEINE eigene Website.
// Solche Hosts duerfen nie als Firmen-Schluessel dienen (Lead-Schutz, Sperrliste, Claims),
// sonst blockieren sich alle Firmen mit einem Gelbe-Seiten-Eintrag gegenseitig.

export const PLATFORM_HOSTS = [
  "facebook.com", "fb.com", "instagram.com", "linktr.ee", "google.com", "goo.gl", "business.site", "g.page", "yelp.de", "yelp.com",
  "gelbeseiten.de", "dasoertliche.de", "das-oertliche.de", "meinestadt.de", "11880.com", "golocal.de", "cylex.de", "branchenbuch.de", "werkenntdenbesten.de",
  "fleurop.de", "lieferando.de", "wolt.com", "ubereats.com", "treatwell.de", "doctolib.de", "jameda.de", "booksy.com", "planity.com", "shore.com", "tiktok.com",
  "xing.com", "linkedin.com", "youtube.com", "wa.me", "whatsapp.com", "ebay.de", "kleinanzeigen.de", "etsy.com", "amazon.de", "wikipedia.org", "tripadvisor.de", "tripadvisor.com",
] as const;

function parseUrl(input: string): URL | null {
  try {
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `http://${input}`);
  } catch {
    return null;
  }
}

/** Plattform-Domain einer URL (inkl. Subdomains), sonst null. */
export function platformOf(website: string | null | undefined): string | null {
  const raw = (website || "").trim();
  if (!raw) return null;
  const u = parseUrl(raw);
  if (!u) return null;
  const h = u.hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  return PLATFORM_HOSTS.find((p) => h === p || h.endsWith(`.${p}`)) ?? null;
}

/** Normalisierter Host (ohne www), nur http(s). Gleiche Regel wie leads.normalizeHost. */
export function hostOf(input: string | null | undefined): string | null {
  const raw = (input || "").trim();
  if (!raw) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
    if (!host.includes(".") || host.length > 255) return null;
    return host;
  } catch {
    return null;
  }
}

/** Host einer EIGENEN Firmen-Website; Plattformprofile -> null. */
export function ownHost(input: string | null | undefined): string | null {
  return platformOf(input) ? null : hostOf(input);
}

/** Nur http(s)-Links ohne Zugangsdaten duerfen im Portal klickbar sein. */
export function safeHref(input: string | null | undefined): string | null {
  const raw = (input || "").trim();
  if (!raw || raw.length > 512) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    if (!url.hostname.includes(".")) return null;
    const out = url.toString();
    return out.length <= 512 ? out : null; // nach Kodierung erneut begrenzen (VARCHAR(512))
  } catch {
    return null;
  }
}
