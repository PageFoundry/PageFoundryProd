import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, forbidden, salesActor } from "@/lib/sales/http";
import { RESEARCH_RESULTS, researchEntry } from "@/lib/sales/callService";

export const dynamic = "force-dynamic";

const schema = z.object({
  entryId: z.string().min(1).max(40),
  result: z.enum(RESEARCH_RESULTS),
  website: z.string().trim().max(512).optional(),
});

// POST: Eintrag ohne Anruf abschliessen (Website gefunden / nicht auffindbar / geschlossen / privat).
export async function POST(req: NextRequest) {
  const actor = await salesActor();
  if (!actor) return forbidden();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Ungültige Angaben." }, { status: 400 });
  try {
    return NextResponse.json(await researchEntry(actor, parsed.data));
  } catch (err) {
    return errorResponse(err, "sales/calls research");
  }
}
