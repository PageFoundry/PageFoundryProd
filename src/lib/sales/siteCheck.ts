import { Agent, fetch as undiciFetch } from "undici";
import { assertSafeUrlSyntax, safeLookup, UnsafeTargetError } from "./netSafety";
import { platformOf } from "./hosts";

// Live-Check einer Firmen-Website fuer den Anrufgrund. Die gespeicherten Leadfinder-
// Reasons sind teils veraltet oder falsch (Meta-Refresh/JS-Redirect als "kein Impressum"
// gewertet). Nur was hier LIVE bestaetigt wird, darf Connor am Telefon sagen.
//
// Zustaende:
//   DEAD    – Seite nachweislich weg (DNS fehlt, Verbindung verweigert, geparkt,
//             Server-Standardseite, 404/410 auf der Startseite)
//   WEAK    – erreichbar, mind. ein konkreter Befund
//   OK      – erreichbar, kein Befund -> kein Anrufgrund
//   UNKNOWN – nicht sicher bestimmbar (Timeout, 403/429/5xx, TLS-Sonderfall, JS-Shell,
//             SSRF-Block, Budget erschoepft) -> kein Anrufgrund

export type SiteVerdict = "DEAD" | "WEAK" | "OK" | "UNKNOWN";
export type DeadReason = "dns" | "refused" | "parked" | "default_page" | "not_found";

export type SiteFindings = {
  verdict: SiteVerdict;
  host: string;
  checkedAt: string;
  finalUrl?: string;
  httpStatus?: number;
  deadReason?: DeadReason;
  unknownReason?: string;
  flags: { noHttps?: boolean; noViewport?: boolean; noImpressumLink?: boolean };
  hops: string[]; // nur Hosts, kein Inhalt
  /** Sichtbarkeit (SEO/GEO) der Startseite; nur bei OK/WEAK und eindeutigem Firmenbezug. */
  seo?: SeoFindings;
};

export type SeoFindings = {
  status: "FINDING" | "NONE" | "UNKNOWN";
  unknownReason?: string;
  // harte Befunde (Anrufgrund)
  noindex?: boolean;
  noTitle?: boolean;
  googleBlocked?: boolean;
  aiSearchBlocked?: string[]; // z. B. ["OAI-SearchBot", "PerplexityBot"]
  // weiche Hinweise (nur Zusatz)
  noDescription?: boolean;
  noOrgSchema?: boolean;
  robots: "ok" | "missing" | "unknown";
};

export type FetchResult =
  | { kind: "response"; status: number; location: string | null; body: string; headers?: { xRobotsTag?: string | null; contentType?: string | null } }
  | { kind: "error"; code: string };

export type FetchOpts = { maxBytes?: number; accept?: string };

/** Netzwerk-Schicht, in Tests austauschbar. Folgt KEINEN Redirects selbst. */
export type Fetcher = (url: string, signal: AbortSignal, opts?: FetchOpts) => Promise<FetchResult>;

export const LIMITS = {
  requestMs: 6_000,
  siteMs: 15_000,
  maxBodyBytes: 1536 * 1024,
  maxHops: 3,
  // robots.txt: eigenes, kleines Budget NACH dem Seiten-Check (RFC 9309: bis 5 Redirects)
  robotsMs: 5_000,
  robotsMaxBytes: 64 * 1024,
  robotsMaxHops: 5,
};

let agent: Agent | null = null;
function getAgent() {
  if (!agent) {
    agent = new Agent({
      connect: { lookup: safeLookup as never, timeout: LIMITS.requestMs },
      headersTimeout: LIMITS.requestMs,
      bodyTimeout: LIMITS.requestMs,
      connections: 2,
    });
  }
  return agent;
}

function errorCode(err: unknown): string {
  const e = err as { name?: string; code?: string; cause?: { code?: string; name?: string } };
  const code = e?.cause?.code || e?.code || "";
  if (e?.name === "AbortError" || e?.name === "TimeoutError" || /TIMEOUT/i.test(code)) return "timeout";
  if (code === "EBLOCKED") return "blocked";
  if (code === "ENOTFOUND") return "dns";
  if (code === "EAI_AGAIN") return "dns_temp";
  if (code === "ECONNREFUSED") return "refused";
  if (code === "ECONNRESET" || code === "EPIPE" || code === "UND_ERR_SOCKET") return "reset";
  if (/^(ERR_TLS|ERR_SSL|CERT_|DEPTH_ZERO|SELF_SIGNED|UNABLE_TO_|ERR_OSSL|HOSTNAME_MISMATCH)/.test(code)) return "tls";
  if (/^(EHOSTUNREACH|ENETUNREACH)$/.test(code)) return "unreachable";
  return code ? `other:${code}` : "other";
}

/** Produktiver Fetcher: gepinnter DNS-Lookup, kein automatischer Redirect, Body-Limit. */
export const defaultFetcher: Fetcher = async (url, signal, opts) => {
  const maxBytes = Math.min(opts?.maxBytes ?? LIMITS.maxBodyBytes, LIMITS.maxBodyBytes);
  try {
    const res = await undiciFetch(url, {
      method: "GET",
      redirect: "manual",
      dispatcher: getAgent(),
      signal,
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; PageFoundry-SiteCheck/1.0; +https://pagefoundry.de)",
        accept: opts?.accept || "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
      },
    });
    let body = "";
    if (res.body && res.status >= 200 && res.status < 300) {
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      while (size < maxBytes) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        size += value.byteLength;
      }
      await reader.cancel().catch(() => {});
      body = Buffer.concat(chunks).subarray(0, maxBytes).toString("utf8");
    } else {
      await res.body?.cancel().catch(() => {});
    }
    return {
      kind: "response", status: res.status, location: res.headers.get("location"), body,
      headers: { xRobotsTag: res.headers.get("x-robots-tag"), contentType: res.headers.get("content-type") },
    };
  } catch (err) {
    return { kind: "error", code: errorCode(err) };
  }
};

type PageResult =
  | { kind: "page"; status: number; body: string; truncated: boolean; finalUrl: string; hops: string[]; headers?: { xRobotsTag?: string | null; contentType?: string | null } }
  | { kind: "error"; code: string; hops: string[] };

// ── Lineare HTML-Hilfen ─────────────────────────────────────────────────────
// Keine Regexe mit unbegrenzten Wiederholungen ueber fremdes HTML: '<meta' x 50.000 ohne
// '>' liess die alte Fassung 25 s synchron rechnen und blockierte den ganzen Prozess.
// Alles hier ist O(n) mit begrenzten Teilstrings.

/** Alle Tags eines Namens (z. B. "meta"), Attribute als kleingeschriebener Teilstring (max. 600 Zeichen). */
function tagSnippets(lower: string, name: string, max = 200): string[] {
  const out: string[] = [];
  const needle = `<${name}`;
  let i = 0;
  while (out.length < max) {
    const at = lower.indexOf(needle, i);
    if (at < 0) break;
    const end = lower.indexOf(">", at);
    const stop = end < 0 ? Math.min(lower.length, at + 600) : Math.min(end, at + 600);
    out.push(lower.slice(at, stop));
    i = at + needle.length;
  }
  return out;
}

function attr(snippet: string, name: string): string | null {
  // Linear: Attributname mit Wortgrenze davor, erlaubte Leerzeichen um "=".
  let i = 0;
  while (i < snippet.length) {
    const at = snippet.indexOf(name, i);
    if (at < 0) return null;
    i = at + name.length;
    const prev = at > 0 ? snippet[at - 1] : " ";
    if (!(prev === " " || prev === "\t" || prev === "\n" || prev === "\r" || prev === '"' || prev === "'" || prev === "/")) continue;
    let j = i;
    while (j < snippet.length && /\s/.test(snippet[j])) j++;
    if (snippet[j] !== "=") continue;
    j++;
    while (j < snippet.length && /\s/.test(snippet[j])) j++;
    const q = snippet[j];
    if (q === '"' || q === "'") {
      const e = snippet.indexOf(q, j + 1);
      return e < 0 ? snippet.slice(j + 1, j + 401) : snippet.slice(j + 1, Math.min(e, j + 401));
    }
    let e = j;
    while (e < snippet.length && e < j + 400 && !/[\s>]/.test(snippet[e])) e++;
    return snippet.slice(j, e);
  }
  return null;
}

/** Sichtbarer Text (ohne script/style/Tags), linear per Zustandsmaschine. */
function visibleTextLength(html: string, cap = 2000): number {
  const lower = html.toLowerCase();
  let n = 0;
  let i = 0;
  let lastSpace = true;
  while (i < lower.length && n < cap) {
    const c = lower[i];
    if (c === "<") {
      if (lower.startsWith("<script", i) || lower.startsWith("<style", i)) {
        const close = lower.startsWith("<script", i) ? "</script" : "</style";
        const e = lower.indexOf(close, i + 1);
        if (e < 0) break;
        i = e + close.length;
        continue;
      }
      const e = lower.indexOf(">", i + 1);
      if (e < 0) break;
      i = e + 1;
      if (!lastSpace) { n++; lastSpace = true; }
      continue;
    }
    const space = c === " " || c === "\n" || c === "\t" || c === "\r";
    if (!(space && lastSpace)) n++;
    lastSpace = space;
    i++;
  }
  return n;
}

function metaRefreshTarget(lower: string, original: string): string | null {
  for (const sn of tagSnippets(lower, "meta", 50)) {
    if ((attr(sn, "http-equiv") || "") !== "refresh") continue;
    const content = (attr(sn, "content") || "").slice(0, 400);
    const m = content.match(/url\s*=\s*(\S+)/); // kurzer, begrenzter String
    if (!m) continue;
    const raw = m[1].trim().replace(/^['"]|['"]$/g, "");
    // Originalschreibweise (Gross/Klein im Pfad) aus dem Originaltext holen
    const pos = original.toLowerCase().indexOf(raw);
    return (pos >= 0 ? original.slice(pos, pos + raw.length) : raw).replace(/&amp;/g, "&");
  }
  return null;
}

const PARKED_MARKERS = ["domain is for sale", "domain may be for sale", "diese domain kaufen", "diese domain steht zum verkauf", "domain ist zu verkaufen", "sedoparking", "parkingcrew", "bodis.com", "this domain is parked", "domain parking", "dan.com/buy-domain"];
const DEFAULT_TITLES = ["web server's default page", "welcome to nginx", "apache2 ubuntu default page", "apache2 debian default page", "apache2 default page", "it works!", "test page for the apache", "iis windows server", "default web site page", "domain default page", "plesk"];
const DEFAULT_TEXT = ["this is the default welcome page", "this is the default page", "hier entsteht in kürze", "hier entsteht in kuerze", "baustellenseite des providers"];

export function analyzeHtml(body: string, truncated = false): { parked: boolean; defaultPage: boolean; jsShell: boolean; noViewport: boolean; noImpressumLink: boolean } {
  const lower = body.toLowerCase();
  const titleAt = lower.indexOf("<title");
  const title = titleAt >= 0 ? lower.slice(lower.indexOf(">", titleAt) + 1, lower.indexOf("</title", titleAt) > 0 ? lower.indexOf("</title", titleAt) : titleAt + 300).trim().slice(0, 200) : "";
  const textLen = visibleTextLength(body);
  const metas = tagSnippets(lower, "meta");
  return {
    parked: PARKED_MARKERS.some((m) => lower.includes(m)),
    defaultPage: DEFAULT_TITLES.some((t) => title.startsWith(t)) || DEFAULT_TEXT.some((t) => lower.includes(t)),
    jsShell: textLen < 150 && (lower.includes("<script") || lower.includes("<noscript") || lower.includes("location.href") || lower.includes("window.location")),
    noViewport: !metas.some((m) => (attr(m, "name") || "") === "viewport"),
    // Jede Erwaehnung zaehlt (Footer wird oft per Skript/JSON gebaut). Abgeschnittene Seiten
    // koennen das Impressum hinter der Grenze haben -> dann keine Behauptung.
    noImpressumLink: !truncated && !lower.includes("impressum") && !lower.includes("imprint"),
  };
}

// ── Sichtbarkeit (SEO / KI-Suche) ───────────────────────────────────────────
// Nur beobachtete, belegbare Befunde der STARTSEITE. Aussagen am Telefon beziehen sich auf
// die Anweisung, nicht auf den gemessenen Indexstatus ("enthaelt noindex", nicht "ist nicht bei Google").
// Trainings-Crawler (GPTBot, ClaudeBot, CCBot, Google-Extended) sind KEIN Sichtbarkeitsbefund:
// fuer die Suche zaehlen Googlebot und die Such-Bots der KI-Dienste.

export const SEARCH_BOTS = ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot"] as const;

const ORG_TYPES = new Set([
  "organization", "localbusiness", "corporation", "professionalservice", "medicalbusiness", "medicalorganization", "dentist",
  "physician", "store", "restaurant", "foodestablishment", "lodgingbusiness", "hotel", "homeandconstructionbusiness",
  "automotivebusiness", "healthandbeautybusiness", "legalservice", "attorney", "accountingservice", "financialservice",
  "realestateagent", "sportsactivitylocation", "entertainmentbusiness", "travelagency", "emergencyservice", "employmentagency",
]);

/** Typen aus JSON-LD-Bloecken, begrenzt (Bloecke, Groesse, Tiefe, Knoten). Keine externen Kontexte. */
function jsonLdTypes(lower: string, original: string): { types: Set<string>; complete: boolean } {
  const types = new Set<string>();
  let complete = true;
  let i = 0;
  for (let n = 0; n < 20; n++) {
    const at = lower.indexOf("<script", i);
    if (at < 0) break;
    const end = lower.indexOf(">", at);
    if (end < 0) break;
    const tag = lower.slice(at, Math.min(end, at + 300));
    const close = lower.indexOf("</script", end);
    if (close < 0) { complete = false; break; }
    i = close + 8;
    if (!tag.includes("ld+json")) continue;
    const raw = original.slice(end + 1, close);
    if (raw.length > 100_000) { complete = false; continue; }
    let data: unknown;
    try { data = JSON.parse(raw); } catch { continue; }
    let nodes = 0;
    const walk = (v: unknown, depth: number) => {
      if (depth > 6 || nodes > 500 || v === null || typeof v !== "object") return;
      nodes++;
      if (Array.isArray(v)) { v.slice(0, 50).forEach((x) => walk(x, depth + 1)); return; }
      const o = v as Record<string, unknown>;
      const t = o["@type"];
      for (const x of Array.isArray(t) ? t : [t]) if (typeof x === "string") types.add(x.toLowerCase().replace(/^.*[/#:]/, ""));
      if (o["@graph"]) walk(o["@graph"], depth + 1);
      for (const k of Object.keys(o).slice(0, 40)) if (k !== "@graph" && k !== "@context") walk(o[k], depth + 1);
    };
    walk(data, 0);
  }
  return { types, complete };
}

function robotsDirectiveNoindex(value: string): boolean {
  return value.split(",").map((x) => x.trim().toLowerCase()).some((x) => x === "noindex" || x === "none");
}

const XRT_COLON_DIRECTIVES = /^(max-snippet|max-image-preview|max-video-preview|unavailable_after)$/i;

/** X-Robots-Tag-Header: Direktiven ohne Bot-Praefix gelten fuer alle, mit Praefix nur fuer diesen Bot. */
export function xRobotsNoindexForGoogle(header: string): boolean {
  let bot: string | null = null;
  for (const raw of header.slice(0, 2000).split(",")) {
    let tok = raw.trim().toLowerCase();
    const m = tok.match(/^([a-z0-9_-]{1,40})\s*:\s*(.*)$/);
    if (m && !XRT_COLON_DIRECTIVES.test(m[1])) {
      bot = m[1];
      tok = m[2].trim();
    }
    if ((tok === "noindex" || tok === "none") && (bot === null || bot === "googlebot")) return true;
  }
  return false;
}

/** HTML-/Header-Befunde der Startseite. Bei gekuerztem HTML nur Positiv-Befunde, keine "fehlt"-Aussagen. */
function stripComments(html: string): string {
  let out = "";
  let i = 0;
  while (i < html.length) {
    const at = html.indexOf("<!--", i);
    if (at < 0) { out += html.slice(i); break; }
    out += html.slice(i, at);
    const end = html.indexOf("-->", at + 4);
    if (end < 0) break;
    i = end + 3;
  }
  return out;
}

/** Inhalte von <script>/<style>/<template> entfernen (dort stehende Tag-Texte sind kein Markup). */
function stripRawText(html: string): string {
  const lower = html.toLowerCase();
  let out = "";
  let i = 0;
  for (;;) {
    let at = -1, tag = "";
    for (const t of ["<script", "<style", "<template"]) {
      const k = lower.indexOf(t, i);
      if (k >= 0 && (at < 0 || k < at)) { at = k; tag = t.slice(1); }
    }
    if (at < 0) { out += html.slice(i); break; }
    const open = lower.indexOf(">", at);
    if (open < 0) { out += html.slice(i, at); break; }
    out += html.slice(i, open + 1);
    const close = lower.indexOf(`</${tag}`, open);
    if (close < 0) break;
    i = close;
    const endTag = lower.indexOf(">", close);
    out += html.slice(close, endTag < 0 ? close : endTag + 1);
    i = endTag < 0 ? html.length : endTag + 1;
  }
  return out;
}

export function analyzeSeo(rawBody: string, headers: { xRobotsTag?: string | null } | undefined, truncated: boolean) {
  const withScripts = stripComments(rawBody);
  // JSON-LD steht in <script>; Meta/Titel nur aus echtem Markup lesen
  const body = stripRawText(withScripts);
  const lower = body.toLowerCase();
  const headEnd = lower.indexOf("</head");
  const headComplete = headEnd >= 0;
  const metas = tagSnippets(lower, "meta");
  let noindex = false;
  for (const m of metas) {
    const name = (attr(m, "name") || "").trim();
    if (name === "robots" || name === "googlebot") {
      if (robotsDirectiveNoindex(attr(m, "content") || "")) noindex = true;
    }
  }
  // X-Robots-Tag: "noindex", "googlebot: noindex, nofollow", "otherbot: noindex" (gilt nicht fuer Google)
  if (xRobotsNoindexForGoogle(headers?.xRobotsTag || "")) noindex = true;
  const titleAt = lower.indexOf("<title");
  let noTitle: boolean | undefined;
  if (titleAt >= 0) {
    const open = lower.indexOf(">", titleAt);
    const close = lower.indexOf("</title", titleAt);
    if (open >= 0 && close > open) {
      const text = body.slice(open + 1, Math.min(close, open + 400)).replace(/&nbsp;/g, " ").trim();
      noTitle = text.length === 0;
    } else noTitle = false; // Titel angeschnitten/kaputt -> keine Behauptung
  } else if (headComplete && !truncated) noTitle = true;
  const hasDescription = metas.some((m) => (attr(m, "name") || "").trim() === "description" && (attr(m, "content") || "").trim().length > 0);
  const ld = jsonLdTypes(withScripts.toLowerCase(), withScripts);
  const hasOrg = [...ld.types].some((t) => ORG_TYPES.has(t));
  return {
    noindex,
    noTitle: Boolean(noTitle),
    noDescription: headComplete && !hasDescription ? true : undefined,
    noOrgSchema: !truncated && ld.complete && !hasOrg ? true : undefined,
  };
}

type RobotsGroup = { agents: string[]; rules: Array<{ allow: boolean; path: string }> };

/** robots.txt nach RFC 9309 (Gruppen, Allow/Disallow). Begrenzte Zeilen/Laengen. */
export function parseRobots(text: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let cur: RobotsGroup | null = null;
  let lastWasAgent = false;
  for (const rawLine of text.split(/\r?\n/).slice(0, 2000)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim().slice(0, 300);
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (key === "allow" || key === "disallow") {
      lastWasAgent = false;
      if (!cur) continue;
      if (key === "disallow" && value === "") continue; // leeres Disallow = alles erlaubt
      cur.rules.push({ allow: key === "allow", path: value });
    } else {
      lastWasAgent = false; // sitemap etc. beendet keine Gruppe, aber eine neue user-agent-Zeile startet eine
    }
  }
  return groups;
}

/**
 * robots-Muster ('*' beliebig, '$' Ende) gegen einen Pfad. Ohne Regex: klassischer
 * Zwei-Zeiger-Glob mit Rueckkehr zum letzten Stern -> O(Pfad x Muster) worst case,
 * beide hart begrenzt (Muster 300, Pfad 512). Kein Backtracking-Explosionsrisiko.
 */
export function ruleMatches(pattern: string, path: string): boolean {
  if (!pattern || pattern.length > 300) return false;
  const anchored = pattern.endsWith("$");
  const pat = anchored ? pattern.slice(0, -1) : pattern;
  const p = path.slice(0, 512);
  let i = 0, j = 0, star = -1, mark = 0;
  while (i < p.length) {
    if (j < pat.length && pat[j] !== "*" && pat[j] === p[i]) { i++; j++; continue; }
    if (j < pat.length && pat[j] === "*") { star = j++; mark = i; continue; }
    if (j >= pat.length && !anchored) return true; // Praefix-Treffer genuegt
    if (star >= 0) { j = star + 1; i = ++mark; continue; }
    return false;
  }
  while (j < pat.length && pat[j] === "*") j++;
  return j >= pat.length;
}

/** true = der Bot darf den Pfad laut robots.txt NICHT abrufen. */
export function robotsDisallows(groups: RobotsGroup[], bot: string, path: string): boolean {
  const token = bot.toLowerCase();
  let matched = groups.filter((g) => g.agents.includes(token));
  if (!matched.length) matched = groups.filter((g) => g.agents.includes("*"));
  if (!matched.length) return false;
  let best: { allow: boolean; len: number } | null = null;
  for (const g of matched) {
    for (const r of g.rules) {
      if (!ruleMatches(r.path, path)) continue;
      const len = r.path.length;
      if (!best || len > best.len || (len === best.len && r.allow && !best.allow)) best = { allow: r.allow, len };
    }
  }
  return Boolean(best && !best.allow);
}

async function checkSeo(
  page: Extract<PageResult, { kind: "page" }>,
  host: string,
  alt: string,
  fetcher: Fetcher,
  now: () => number
): Promise<SeoFindings> {
  let final: URL;
  try { final = new URL(page.finalUrl); } catch { return { status: "UNKNOWN", unknownReason: "final_url", robots: "unknown" }; }
  const fh = final.hostname.toLowerCase().replace(/\.$/, "");
  // Firmenbezug: Befunde nur fuer die hinterlegte Domain (oder www-Variante), nie fuer fremde Ziele.
  if (fh !== host && fh !== alt) return { status: "UNKNOWN", unknownReason: "foreign_redirect", robots: "unknown" };
  const html = analyzeSeo(page.body, page.headers, page.truncated);

  let robots: SeoFindings["robots"] = "unknown";
  let googleBlocked = false;
  const aiSearchBlocked: string[] = [];
  const r = await fetchFollowing(`${final.origin}/robots.txt`, fetcher, now() + LIMITS.robotsMs, {
    followMeta: false, maxHops: LIMITS.robotsMaxHops, maxBytes: LIMITS.robotsMaxBytes + 1, accept: "text/plain,*/*;q=0.5",
  });
  if (r.kind === "page") {
    const ct = (r.headers?.contentType || "").toLowerCase();
    const looksHtml = ct.includes("html") || /^\s*</.test(r.body.slice(0, 200));
    if (r.status >= 200 && r.status < 300 && !r.truncated && !looksHtml) {
      robots = "ok";
      const groups = parseRobots(r.body);
      const path = (final.pathname || "/") + (final.search || "");
      googleBlocked = robotsDisallows(groups, "Googlebot", path);
      for (const bot of SEARCH_BOTS) if (robotsDisallows(groups, bot, path)) aiSearchBlocked.push(bot);
    } else if (r.status === 404 || r.status === 410) {
      robots = "missing"; // nachweislich nicht vorhanden -> alles erlaubt (403/401 bleiben unklar)
    }
  }
  const hard = html.noindex || html.noTitle || googleBlocked || aiSearchBlocked.length > 0;
  return {
    // Ohne harten Befund und ohne lesbare robots.txt laesst sich "kein Befund" nicht belegen.
    status: hard ? "FINDING" : robots === "unknown" ? "UNKNOWN" : "NONE",
    unknownReason: !hard && robots === "unknown" ? "robots_unclear" : undefined,
    noindex: html.noindex || undefined,
    noTitle: html.noTitle || undefined,
    googleBlocked: googleBlocked || undefined,
    aiSearchBlocked: aiSearchBlocked.length ? aiSearchBlocked : undefined,
    noDescription: html.noDescription,
    noOrgSchema: html.noOrgSchema,
    robots,
  };
}

const BOT_LABEL: Record<string, string> = { "OAI-SearchBot": "ChatGPT", "Claude-SearchBot": "Claude", PerplexityBot: "Perplexity" };

/** Anrufgrund Sichtbarkeit, woertlich-vorsichtig. null = kein harter Befund. */
export function reasonFromSeo(f: SiteFindings): string | null {
  const s = f.seo;
  if (!s || s.status !== "FINDING") return null;
  const h = f.host.replace(/^www\./, "");
  const parts: string[] = [];
  if (s.noindex) parts.push("die Startseite enthält die Anweisung „noindex“ (Suchmaschinen sollen sie nicht aufnehmen)");
  if (s.googleBlocked) parts.push("die robots.txt verbietet Google den Abruf der Startseite");
  if (s.aiSearchBlocked?.length) parts.push(`die robots.txt sperrt die Suchroboter von ${s.aiSearchBlocked.map((b) => BOT_LABEL[b] || b).join(", ")} für die Startseite`);
  if (s.noTitle) parts.push("die Startseite hat keinen Seitentitel");
  const extra: string[] = [];
  if (s.noDescription) extra.push("keine Seitenbeschreibung");
  if (s.noOrgSchema) extra.push("keine strukturierten Firmendaten");
  return `Auf ${h}: ${parts.join("; ")}.${extra.length ? ` Zusätzlich: ${extra.join(", ")}.` : ""}`;
}

/** Ruft eine URL ab und folgt bis zu maxHops Redirects (HTTP + Meta-Refresh), jeder Hop geprueft. */
type FollowOpts = { followMeta?: boolean; maxHops?: number; maxBytes?: number; accept?: string };

async function fetchFollowing(start: string, fetcher: Fetcher, deadline: number, opts: FollowOpts = {}): Promise<PageResult> {
  let url = start;
  const hops: string[] = [];
  const maxHops = opts.maxHops ?? LIMITS.maxHops;
  const maxBytes = opts.maxBytes ?? LIMITS.maxBodyBytes;
  const followMeta = opts.followMeta ?? true;
  for (let hop = 0; hop <= maxHops; hop++) {
    let parsed: URL;
    try {
      parsed = assertSafeUrlSyntax(url);
    } catch (e) {
      return { kind: "error", code: e instanceof UnsafeTargetError ? "blocked" : "invalid", hops };
    }
    hops.push(parsed.hostname);
    const left = deadline - Date.now();
    if (left <= 0) return { kind: "error", code: "budget", hops };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.min(LIMITS.requestMs, left));
    let r: FetchResult;
    try {
      r = await fetcher(parsed.toString(), ctrl.signal, opts.maxBytes || opts.accept ? { maxBytes: opts.maxBytes, accept: opts.accept } : undefined);
    } catch {
      r = { kind: "error", code: "other" };
    } finally {
      clearTimeout(timer);
    }
    if (r.kind === "error") return { kind: "error", code: r.code, hops };
    try {
      if (r.status >= 300 && r.status < 400 && r.location) {
        url = new URL(r.location, parsed).toString();
        continue;
      }
      if (followMeta && r.status >= 200 && r.status < 300 && hop < maxHops) {
        const target = metaRefreshTarget(r.body.slice(0, 64 * 1024).toLowerCase(), r.body.slice(0, 64 * 1024));
        if (target) {
          url = new URL(target, parsed).toString();
          continue;
        }
      }
    } catch {
      return { kind: "error", code: "invalid_redirect", hops };
    }
    const truncated = Buffer.byteLength(r.body, "utf8") >= maxBytes - 4;
    return { kind: "page", status: r.status, body: r.body, truncated, finalUrl: parsed.toString(), hops, headers: r.headers };
  }
  return { kind: "error", code: "too_many_redirects", hops };
}

function parseStored(website: string): URL | null {
  try {
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(website) ? website : `http://${website}`);
  } catch {
    return null;
  }
}

// Profile auf Plattformen sind keine eigene Website (Fehlschluss im Realtest: facebook.com
// ohne Viewport als "Website schwach"). Liste und Regel liegen browserfaehig in hosts.ts.
export { platformOf } from "./hosts";

/** Live-Check einer Website. Wirft nie; jede Unsicherheit wird UNKNOWN. */
export async function checkSite(website: string, fetcher: Fetcher = defaultFetcher, now: () => number = Date.now): Promise<SiteFindings> {
  const checkedAt = new Date(now()).toISOString();
  const stored = parseStored(website);
  const host = stored?.hostname.toLowerCase().replace(/\.$/, "") || null;
  const base: SiteFindings = { verdict: "UNKNOWN", host: host || website, checkedAt, flags: {}, hops: [] };
  if (!host || !stored) return { ...base, unknownReason: "invalid_url" };
  try {
    assertSafeUrlSyntax(`http://${host}/`);
  } catch {
    return { ...base, unknownReason: "blocked" };
  }
  const deadline = now() + LIMITS.siteMs;
  const alt = host.startsWith("www.") ? host.slice(4) : `www.${host}`;
  const ownHost_ = (h: string) => { const x = h.toLowerCase().replace(/\.$/, ""); return x === host || x === alt; };
  const ownHops = (r: PageResult) => r.hops.every(ownHost_);
  const results: PageResult[] = [];
  const ok = (r: PageResult): r is Extract<PageResult, { kind: "page" }> => r.kind === "page" && r.status >= 200 && r.status < 300;
  let page: Extract<PageResult, { kind: "page" }> | null = null;

  // 1) Startseite per https, dann http (Befunde beziehen sich immer auf die Startseite).
  const https = await fetchFollowing(`https://${host}/`, fetcher, deadline);
  results.push(https);
  if (ok(https)) page = https;
  if (!page) {
    const http = await fetchFollowing(`http://${host}/`, fetcher, deadline);
    results.push(http);
    if (ok(http)) page = http;
  }
  // 2) Gegenprobe: die tatsaechlich hinterlegte Adresse mit Pfad (https und http). Lebt sie,
  //    ist die Website nicht "kaputt" – und wir behaupten nichts ueber eine Startseite.
  const path = stored.pathname + stored.search;
  const pathAlive = async (): Promise<Extract<PageResult, { kind: "page" }> | null> => {
    if (!path || path === "/") return null;
    for (const u of [`https://${host}${path}`, `http://${host}${path}`]) {
      const r = await fetchFollowing(u, fetcher, deadline);
      results.push(r);
      if (ok(r)) {
        const a = analyzeHtml(r.body, r.truncated);
        if (!a.parked && !a.defaultPage) return r;
      }
    }
    return null;
  };
  if (!page) {
    const alive = await pathAlive();
    if (alive) return { ...base, hops: [...new Set(results.flatMap((x) => x.hops))], finalUrl: alive.finalUrl, httpStatus: alive.status, unknownReason: "root_missing_path_ok" };
  }
  // 3) Vor jedem "kaputt"-Urteil auch die www-/ohne-www-Variante pruefen.
  if (!page) {
    for (const u of [`https://${alt}/`, `http://${alt}/`]) {
      const r = await fetchFollowing(u, fetcher, deadline);
      results.push(r);
      if (ok(r)) {
        page = r;
        break;
      }
    }
  }
  const hops = [...new Set(results.flatMap((r) => r.hops))];
  if (results.some((r) => r.kind === "error" && (r.code === "blocked" || r.code === "budget" || r.code === "invalid_redirect"))) {
    const code = (results.find((r) => r.kind === "error" && ["blocked", "budget", "invalid_redirect"].includes(r.code)) as { code: string }).code;
    if (!page) return { ...base, hops, unknownReason: code };
  }

  if (page) {
    const a = analyzeHtml(page.body, page.truncated);
    const common = { ...base, hops, finalUrl: page.finalUrl, httpStatus: page.status };
    // Firmenbezug zuerst: Urteile (auch "geparkt") nur fuer die hinterlegte Domain bzw. www-Variante.
    try {
      const fh0 = new URL(page.finalUrl).hostname.toLowerCase().replace(/\.$/, "");
      if (fh0 !== host && fh0 !== alt) return { ...common, unknownReason: "foreign_redirect" };
    } catch {
      return { ...common, unknownReason: "final_url" };
    }
    if (a.parked || a.defaultPage) {
      // Startseite geparkt/Standardseite, aber der hinterlegte Pfad lebt? Dann nicht "kaputt".
      const alive = await pathAlive();
      if (alive) return { ...common, hops: [...new Set(results.flatMap((x) => x.hops))], unknownReason: "root_placeholder_path_ok" };
      return { ...common, verdict: "DEAD", deadReason: a.parked ? "parked" : "default_page" };
    }
    if (a.jsShell) return { ...common, unknownReason: "js_shell" };
    if (platformOf(page.finalUrl)) return { ...common, unknownReason: "platform_redirect" };
    const ct = (page.headers?.contentType || "").toLowerCase();
    if (ct && !ct.includes("html")) return { ...common, unknownReason: "not_html" };
    if (!/<html|<head|<body|<!doctype html/i.test(page.body.slice(0, 4096))) return { ...common, unknownReason: "not_html" };

    const flags: SiteFindings["flags"] = {};
    // "Kein HTTPS" nur, wenn die HTTPS-Variante eindeutig scheitert (verweigert/TLS-Fehler)
    // und die Seite selbst ueber http ausgeliefert wird.
    const finalIsHttp = page.finalUrl.startsWith("http:");
    // Nur wenn der HTTPS-Fehler auf der eigenen Domain entstand (kein Redirect auf fremdes Ziel)
    if (finalIsHttp && https.kind === "error" && (https.code === "refused" || https.code === "tls") && ownHops(https)) flags.noHttps = true;
    if (a.noViewport) flags.noViewport = true;
    // "Kein Impressum-Link gefunden" ist allein zu unsicher (oft per Skript nachgeladen) und
    // klingt am Telefon nach Rechtsvorwurf -> nur Zusatzhinweis neben belastbaren Befunden.
    const hardFinding = Boolean(flags.noHttps || flags.noViewport);
    if (hardFinding && a.noImpressumLink) flags.noImpressumLink = true;
    const seo = await checkSeo(page, host, alt, fetcher, now);
    return { ...common, verdict: hardFinding ? "WEAK" : "OK", flags, seo };
  }

  const pages = results.filter((r): r is Extract<PageResult, { kind: "page" }> => r.kind === "page");
  const errors = results.filter((r): r is Extract<PageResult, { kind: "error" }> => r.kind === "error");
  const hardErr = (e: { code: string }) => e.code === "dns" || e.code === "refused";
  // Fehler (DNS, Verbindung) ebenso: nur wenn alle Hops auf der eigenen Domain lagen
  if (results.some((r) => r.kind === "error" && !ownHops(r))) return { ...base, hops, unknownReason: "foreign_redirect" };
  // Fehlerseiten nur dann der Firma zuschreiben, wenn sie auf ihrer eigenen Domain ausgeliefert wurden
  const ownPage = (p: { finalUrl: string }) => {
    try {
      const h = new URL(p.finalUrl).hostname.toLowerCase().replace(/\.$/, "");
      return h === host || h === alt;
    } catch {
      return false;
    }
  };
  if (pages.some((p) => !ownPage(p))) return { ...base, hops, unknownReason: "foreign_redirect" };
  if (pages.length && pages.every((p) => p.status === 404 || p.status === 410) && errors.every(hardErr)) {
    return { ...base, hops, verdict: "DEAD", deadReason: "not_found", httpStatus: pages[0].status };
  }
  if (!pages.length && errors.length && errors.every((e) => e.code === "dns")) return { ...base, hops, verdict: "DEAD", deadReason: "dns" };
  if (!pages.length && errors.length && errors.every(hardErr)) return { ...base, hops, verdict: "DEAD", deadReason: "refused" };
  const status = pages[0]?.status;
  return { ...base, hops, httpStatus: status, unknownReason: status ? `http_${status}` : errors[0]?.code || "unknown" };
}

/** Anrufgrund in vorsichtiger, woertlicher Formulierung. null = kein Grund. */
export function reasonFromFindings(f: SiteFindings): string | null {
  const h = f.host.replace(/^www\./, "");
  if (f.verdict === "DEAD") {
    switch (f.deadReason) {
      case "dns": return `Die Domain ${h} ist derzeit nicht erreichbar (kein DNS-Eintrag gefunden).`;
      case "refused": return `${h} nimmt derzeit keine Verbindungen an.`;
      case "parked": return `Unter ${h} erscheint nur eine geparkte Domain-Seite.`;
      case "default_page": return `Unter ${h} erscheint nur eine Server-Standardseite statt einer Website.`;
      case "not_found": return `Die Startseite von ${h} liefert einen Fehler (HTTP ${f.httpStatus}).`;
    }
  }
  if (f.verdict === "WEAK") {
    const parts: string[] = [];
    if (f.flags.noHttps) parts.push("keine funktionierende HTTPS-Verbindung");
    if (f.flags.noViewport) parts.push("kein Viewport-Tag (Hinweis auf fehlende Mobil-Optimierung)");
    if (f.flags.noImpressumLink) parts.push("kein Impressum-Link auf der Startseite gefunden");
    return `Auf ${h} gefunden: ${parts.join(", ")}.`;
  }
  return null;
}
