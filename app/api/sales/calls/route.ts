import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse, forbidden, salesActor } from "@/lib/sales/http";
import { getOrStartBatch, loadCallView, retainedBatchWhere } from "@/lib/sales/callList";
import { berlinDay, dayToDbDate, demoForBranch, GUIDE, websiteSearchUrl } from "@/lib/sales/callGuide";
import { detectBranch } from "@/lib/sales/ranking";
import { formatPhoneDE } from "@/lib/sales/phone";
import { safeHref } from "@/lib/sales/hosts";
import { BRANCH_LABEL, trainingFigure, type Branch, type WorldId } from "@/lib/sales/worlds";

export const dynamic = "force-dynamic";

/** Nummer bis zur Freigabe nur teilweise zeigen (gewaehlt wird ueber den tel:-Link des Versuchs). */
function maskPhone(e164: string | null): string | null {
  if (!e164) return null;
  const s = formatPhoneDE(e164);
  const digits = s.replace(/\D/g, "").length;
  let keep = Math.max(0, digits - 4);
  return s.replace(/\d/g, (d) => (keep-- > 0 ? d : "•"));
}

// GET: Tagesliste des Verkaeufers. ACHTUNG: erzeugt beim ersten Aufruf des Tages die
// Liste (reserviert Firmen) – kein read-only Healthcheck. ADMIN sieht nur, erzeugt nichts.
export async function GET() {
  const actor = await salesActor();
  if (!actor) return forbidden();
  try {
    if (actor.role === "ADMIN") {
      const dbDay = dayToDbDate(berlinDay());
      const batches = await prisma.callListBatch.findMany({
        where: { OR: [{ day: dbDay }, retainedBatchWhere(dbDay)] },
        include: { owner: { select: { email: true, name: true } }, entries: { orderBy: { rank: "asc" }, select: { id: true, rank: true, tier: true, world: true, companyName: true, city: true, status: true, reasonText: true } } },
      });
      // Termine ohne bestaetigte Benachrichtigung (unabhaengig vom Datum) + naechste 14 Tage
      const appointments = await prisma.callLog.findMany({
        where: { outcome: "APPOINTMENT_BOOKED", OR: [{ notifiedAt: null }, { appointmentAt: { gte: new Date(), lte: new Date(Date.now() + 14 * 86_400_000) } }] },
        orderBy: { appointmentAt: "asc" },
        take: 100,
        select: { id: true, appointmentAt: true, appointmentType: true, notifiedAt: true, owner: { select: { email: true, name: true } }, salesLead: { select: { companyName: true, phone: true } } },
      });
      return NextResponse.json({ admin: true, batches, appointments });
    }
    const batch = await getOrStartBatch(actor.sub);
    const view = await loadCallView(actor.sub);
    const b = view.batch ?? { ...batch, entries: [] };
    const findingIds = (b.state === "READY" ? b.entries : []).map((e) => e.findingId).filter((x): x is string => Boolean(x));
    const findings = findingIds.length
      ? new Map((await prisma.siteFinding.findMany({ where: { id: { in: findingIds } }, select: { id: true, checkedAt: true } })).map((f) => [f.id, f]))
      : new Map();
    return NextResponse.json({
      admin: false,
      day: view.day,
      batch: {
        state: b.state,
        source: b.source ?? "leadfinder",
        targetCount: b.targetCount,
        actualCount: b.actualCount,
        keepUntilDone: b.keepUntilDone,
        note: b.note,
        entries: (b.state === "READY" ? b.entries : []).map((e) => {
          const world = (e.world as WorldId | null) ?? null;
          const legacyBranch = detectBranch(e.companyName);
          const figure = world ? trainingFigure(world, (e.branch as Branch | null) ?? null) : null;
          return {
            id: e.id,
            rank: e.rank,
            tier: e.tier,
            world,
            branch: e.branch,
            branchLabel: e.branch ? BRANCH_LABEL[e.branch as Branch] ?? e.branch : null,
            crossSell: e.crossSell,
            status: e.status,
            companyName: e.companyName,
            city: e.city,
            plz: e.plz,
            phoneDisplay: maskPhone(e.phoneNorm),
            isMobile: e.isMobile,
            website: e.website,
            websiteHref: safeHref(e.website),
            reasonText: e.reasonText,
            findingId: e.findingId,
            findingCheckedAt: e.findingId ? findings.get(e.findingId)?.checkedAt?.toISOString() ?? null : null,
            salesLeadId: e.salesLeadId,
            searchUrl: websiteSearchUrl(e.companyName, e.city, e.plz),
            mapsUrl: `https://www.google.com/maps/search/${encodeURIComponent([e.companyName, e.city || e.plz].filter(Boolean).join(" "))}`,
            demoUrl: demoForBranch(legacyBranch),
            opener: world ? GUIDE.introFor(world, e.companyName, "{REP}") : GUIDE.intro(e.tier, e.companyName, "{REP}"),
            figure,
          };
        }),
      },
      tasks: view.tasks.map((t) => ({
        id: t.id,
        kind: t.kind,
        nextAttemptAt: t.nextAttemptAt.toISOString(),
        failedAttempts: t.failedAttempts,
        world: t.salesLead.world,
        demoFollowUp: Boolean(t.callbackLogId?.startsWith("demo:")),
        lead: {
          id: t.salesLead.id,
          companyName: t.salesLead.companyName,
          contactName: t.salesLead.contactName,
          phoneDisplay: t.salesLead.phoneNorm ? maskPhone(t.salesLead.phoneNorm) : null,
          website: t.salesLead.website,
          websiteHref: safeHref(t.salesLead.website),
          status: t.salesLead.status,
          lastLog: t.salesLead.callLogs[0] ?? null,
        },
      })),
    });
  } catch (err) {
    return errorResponse(err, "sales/calls GET");
  }
}
