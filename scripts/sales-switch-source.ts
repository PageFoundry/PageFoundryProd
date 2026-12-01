// Quellenwechsel der Anrufliste (Leadfinder -> Overture) und Rueckweg. Idempotent, atomar.
//
//   npx tsx scripts/sales-switch-source.ts --env-file <pfad> --switch-day 2026-12-02 [--unpin <email> ...] [--dry-run]
//   Rueckweg:  --switch-day 2099-01-01                    (neu erzeugte Batches wieder aus Leadfinder)
//              --expire-today <email> [...]               (heutige Liste des Verkaeufers stilllegen)
//
// Wirkung (alles in EINER Transaktion; unbekannte E-Mail -> Abbruch ohne Aenderung):
//  - SalesSetting list_source_switch_day = <Tag>. Der Generator entscheidet pro Berliner Tag:
//    day >= switch_day -> Overture. Die Finalisierung liest die Setting-Zeile FOR SHARE, dieses
//    Skript schreibt sie unter Zeilensperre -> Wechsel und Listen-Commit sind serialisiert.
//  - --unpin: festgehaltene Listen gelten nur noch VOR dem Stichtag (pinnedUntil). Alle
//    unbefristeten Reservierungen dieser Listen enden zum Stichtag 00:00 Berlin.
//  - --expire-today: alle offenen Eintraege -> EXPIRED (unter Zeilensperre, serialisiert mit der
//    Freigabe), Reservierungen enden sofort. Bereits erteilte Versuche bleiben bis zu ihrer 2-h-Frist
//    protokollierbar. Laeuft die Erzeugung noch, wird sie abgebrochen (FAILED) und beim naechsten
//    Aufruf mit der aktuellen Quelle neu gestartet. Eine fertige Liste wird fuer denselben Tag NICHT
//    neu erzeugt (ownerId+day eindeutig) – ab dem naechsten Tag gilt die Quelle.
import fs from "node:fs";
import { PrismaClient } from "@prisma/client";
import { berlinDay, berlinLocalToUtc, dayToDbDate } from "../src/lib/sales/callGuide";

function args() {
  const a = process.argv.slice(2);
  const get = (k: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  const all = (k: string) => a.flatMap((x, i) => (x === k && a[i + 1] ? [a[i + 1].toLowerCase()] : []));
  return { envFile: get("--env-file"), day: get("--switch-day"), unpin: all("--unpin"), expire: all("--expire-today"), dry: a.includes("--dry-run") };
}

async function main() {
  const { envFile, day, unpin, expire, dry } = args();
  if (!envFile || (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) || (!day && !expire.length)) {
    throw new Error("Aufruf: --env-file <pfad> [--switch-day YYYY-MM-DD] [--unpin <email>] [--expire-today <email>] [--dry-run]");
  }
  if (unpin.length && !day) throw new Error("--unpin braucht --switch-day");
  let dbUrl = "";
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*DATABASE_URL\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m) dbUrl = m[1];
  }
  // Kein stiller Fallback auf geerbte Env oder die Projekt-.env
  if (!/^postgres(ql)?:\/\//.test(dbUrl)) throw new Error(`DATABASE_URL fehlt/ungueltig in ${envFile}`);
  process.env.DATABASE_URL = dbUrl;
  const prisma = new PrismaClient();
  try {
    const users = await prisma.user.findMany({ where: { email: { in: [...unpin, ...expire] } }, select: { id: true, email: true } });
    const missing = [...unpin, ...expire].filter((e) => !users.some((u) => u.email.toLowerCase() === e));
    if (missing.length) throw new Error(`Unbekannte Konten: ${missing.join(", ")} – nichts geaendert`);
    const idOf = (e: string) => users.find((u) => u.email.toLowerCase() === e)!.id;
    const now = new Date();
    const today = dayToDbDate(berlinDay(now));

    await prisma.$transaction(async (tx) => {
      if (day) {
        const before = (await tx.$queryRaw<Array<{ value: string }>>`SELECT value FROM "SalesSetting" WHERE key = 'list_source_switch_day' FOR UPDATE`)[0]?.value;
        console.log(`Stichtag bisher: ${before ?? "(keiner -> Leadfinder)"} -> neu: ${day}`);
        await tx.salesSetting.upsert({ where: { key: "list_source_switch_day" }, create: { key: "list_source_switch_day", value: day }, update: { value: day } });
        const cutoff = berlinLocalToUtc(day, 0);
        for (const email of unpin) {
          const batches = await tx.callListBatch.findMany({ where: { ownerId: idOf(email), keepUntilDone: true, day: { lt: dayToDbDate(day) } }, select: { id: true, day: true } });
          for (const b of batches) {
            const entryIds = (await tx.callListEntry.findMany({ where: { batchId: b.id }, select: { id: true } })).map((e) => e.id);
            const r = await tx.companyClaim.updateMany({ where: { entryId: { in: entryIds }, expiresAt: null }, data: { expiresAt: cutoff } });
            await tx.callListBatch.update({ where: { id: b.id }, data: { pinnedUntil: dayToDbDate(day) } });
            console.log(`${email}: Liste vom ${b.day.toISOString().slice(0, 10)} gilt bis vor ${day}; ${r.count} Reservierungen enden ${cutoff.toISOString()}`);
          }
        }
      }
      for (const email of expire) {
        // Zustand erst UNTER Zeilensperre lesen (die Finalisierung sperrt dieselbe Zeile)
        const rows = await tx.$queryRaw<Array<{ id: string; state: string }>>`
          SELECT id, state::text AS state FROM "CallListBatch" WHERE "ownerId" = ${idOf(email)} AND day = ${today} FOR UPDATE`;
        const b = rows[0];
        if (!b) { console.log(`${email}: heute keine Liste`); continue; }
        // Laufende Erzeugung verliert ihren Token (FAILED -> naechster Aufruf erzeugt mit aktueller Quelle neu)
        if (b.state === "GENERATING") {
          await tx.callListBatch.update({ where: { id: b.id }, data: { state: "FAILED", genToken: null, leaseUntil: null, note: "Liste wurde stillgelegt – bitte Seite neu laden." } });
          console.log(`${email}: laufende Erzeugung abgebrochen`);
          continue;
        }
        // Eintraege unter Zeilensperre (die Freigabe sperrt dieselben Zeilen) ALLE stilllegen;
        // bereits erteilte Versuche bleiben bis zu ihrer eigenen Frist protokollierbar.
        const open = await tx.$queryRaw<Array<{ id: string }>>`SELECT id FROM "CallListEntry" WHERE "batchId" = ${b.id} AND status = 'OPEN' FOR UPDATE`;
        const ids = open.map((e) => e.id);
        await tx.callListEntry.updateMany({ where: { id: { in: ids }, status: "OPEN" }, data: { status: "EXPIRED" } });
        const r = await tx.companyClaim.updateMany({ where: { entryId: { in: ids } }, data: { expiresAt: now } });
        console.log(`${email}: ${ids.length} offene Eintraege stillgelegt, ${r.count} Reservierungen beendet`);
      }
      if (dry) throw new DryRun();
    }, { timeout: 60_000 });
    console.log("Fertig.");
  } catch (e) {
    if (e instanceof DryRun) console.log("Dry-Run: zurueckgerollt.");
    else throw e;
  } finally {
    await prisma.$disconnect();
  }
}

class DryRun extends Error {}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
