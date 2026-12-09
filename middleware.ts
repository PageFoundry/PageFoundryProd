import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { isLang, type Lang } from "@/i18n/config";

const AUTH_PREFIXES = ["/checkout", "/dashboard", "/settings", "/admin", "/sales"];

// Deutsche Detailseiten: eine URL, fester deutscher Inhalt. Die Middleware setzt
// fuer genau diese oeffentlichen Pfade ein internes Header-Flag, damit <html lang>
// und i18n nicht dem Locale-Cookie/Accept-Language folgen. Der Header ist nur
// vertrauenswuerdig, weil er hier gesetzt wird — eingehende Request mit gleichem
// Namen werden vorher immer entfernt/geloescht.
const GERMAN_ONLY_PATHS = new Set([
  "/ki-telefonassistenz",
  "/website-wache",
  "/website-rettung",
  "/webdesign-bergisches-land",
  "/webdesign-wipperfuerth",
  "/webdesign-wermelskirchen",
  "/webdesign-remscheid",
  "/webdesign-radevormwald",
  "/seo-hueckeswagen",
  "/individuelle-software",
  "/projekte/carbon-care",
  "/projekte/the-loft",
  "/projekte",
  "/website-erstellen-lassen",
  "/website-kosten",
  "/website-mieten",
  "/website-fuer-handwerker",
  "/website-fuer-gastronomie",
  "/webdesign-wuppertal",
  "/now",
]);

export const FORCED_LANG_HEADER = "x-pf-forced-lang";

export const config = {
  matcher: [
    "/checkout/:path*",
    "/dashboard/:path*",
    "/settings/:path*",
    "/admin/:path*",
    "/((?!api|_next/static|_next/image|favicon\\.ico|dl/|uploads/|work/|social-audit-ui/).*)",
  ],
};

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const checkoutMatch = pathname.match(/^\/checkout\/(sichtbar|gefunden|gebucht|landing_page|landing_page_hosting|all_inclusive|seo_basic|seo_advanced|speed_opt|maintenance|request_offer|free_consultation)$/);
  if (checkoutMatch) {
    const url = new URL("/consultation", req.url);
    if (["sichtbar", "gefunden", "gebucht"].includes(checkoutMatch[1])) {
      url.searchParams.set("package", checkoutMatch[1]);
      url.searchParams.set("modell", "kauf");
    }
    return NextResponse.redirect(url);
  }

  const needsAuth = AUTH_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (needsAuth) {
    const hasAuth = !!(
      req.cookies.get("pf_session")?.value ||
      req.cookies.get("session")?.value ||
      req.cookies.get("pf_auth")?.value
    );
    if (!hasAuth) {
      // Vor dem Mutieren des geklonten URL-Objekts sichern. NextURL.clone() teilt in
      // bestimmten Runtime-Versionen intern Search-State; sonst geht die Query verloren.
      const requestUrl = new URL(req.url);
      const next = requestUrl.pathname + requestUrl.search;
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.search = "";
      url.searchParams.set("next", next);
      return NextResponse.redirect(url);
    }
  }

  const requestHeaders = new Headers(req.headers);
  let forcedLang: Lang | undefined;
  if (GERMAN_ONLY_PATHS.has(pathname) || pathname === "/") {
    forcedLang = "de";
  } else if (pathname === "/en") {
    forcedLang = "en";
  } else {
    const requestedLang = req.nextUrl.searchParams.get("lang");
    if (isLang(requestedLang)) forcedLang = requestedLang;
  }

  if (forcedLang) requestHeaders.set(FORCED_LANG_HEADER, forcedLang);
  else requestHeaders.delete(FORCED_LANG_HEADER);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (forcedLang && (pathname === "/" || pathname === "/en" || req.nextUrl.searchParams.has("lang"))) {
    response.cookies.set({
      name: "lang",
      value: forcedLang,
      httpOnly: true,
      secure: req.nextUrl.protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}
