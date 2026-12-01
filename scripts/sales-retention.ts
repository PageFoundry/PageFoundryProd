// Loeschfristen der Anrufliste (Fabian 2026-12-01: 12 Monate). Monatlich per Cron.
//
//   npx tsx scripts/sales-retention.ts --env-file <pfad> [--dry-run]
//
// Anonymisiert Gespraechsfreitexte und Anlass-Belege von Leads, die LOST sind oder seit
// 12 Monaten keine Aktivitaet hatten (letztes Protokoll, letzte Anruffreigabe, letzte
// Lead-Aenderung durch Menschen). Der Lauf selbst setzt nur anonymizedAt/Belege und aendert
// SalesLead.updatedAt NICHT (Update per SQL ohne updatedAt), damit die Frist nicht neu startet.
// Bleibt bestehen: Sperren (CallBlock, PlaceVerdict) – Zweck ist der Werbewiderspruch.
// Nicht erfasst: bereits versandte Mails/Discord-Meldungen und Backups.
import fs from "node:fs";
import { Pool } from "pg";

async function main() {
  const i = process.argv.indexOf("--env-file");
  const envFile = i >= 0 ? process.argv[i + 1] : undefined;
  const dry = process.argv.includes("--dry-run");
  if (!envFile) throw new Error("Aufruf: --env-file <pfad> [--dry-run]");
  let url = "";
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*DATABASE_URL\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m) url = m[1].split("?")[0];
  }
  if (!url) throw new Error("DATABASE_URL fehlt");
  const pool = new Pool({ connectionString: url, max: 1 });
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    // Leads, deren Daten faellig sind
    const due = await c.query<{ id: string }>(`
      SELECT l.id FROM "SalesLead" l
      WHERE l.status = 'LOST'
         OR GREATEST(
              l."updatedAt",
              COALESCE((SELECT max(g."createdAt") FROM "CallLog" g WHERE g."salesLeadId" = l.id), 'epoch'),
              COALESCE((SELECT max(a."confirmedAt") FROM "CallAttempt" a WHERE a."salesLeadId" = l.id), 'epoch')
            ) < now() - interval '12 months'`);
    const ids = due.rows.map((r) => r.id);
    if (!ids.length) {
      console.log("Nichts faellig.");
      await c.query("ROLLBACK");
      return;
    }
    await c.query(`SELECT id FROM "SalesLead" WHERE id = ANY($1) ORDER BY id FOR UPDATE`, [ids]);
    // Lead-Stammdaten: Freitexte/Belege leeren, updatedAt bewusst NICHT anfassen (kein @updatedAt per SQL)
    const leads = await c.query(
      `UPDATE "SalesLead" SET notes = NULL, "contactName" = NULL, "originEvidence" = NULL
        WHERE id = ANY($1) AND (notes IS NOT NULL OR "contactName" IS NOT NULL OR "originEvidence" IS NOT NULL)`, [ids]);
    const logs = await c.query(
      `UPDATE "CallLog" SET notes = NULL, "painPoint" = NULL, "websiteSituation" = NULL, "objectionText" = NULL,
              "contactName" = NULL, "contactRole" = NULL, "budgetRange" = NULL, "anonymizedAt" = now()
        WHERE "salesLeadId" = ANY($1) AND "anonymizedAt" IS NULL`, [ids]);
    const attempts = await c.query(`UPDATE "CallAttempt" SET evidence = NULL, "reasonText" = '[geloescht nach Frist]' WHERE "salesLeadId" = ANY($1) AND (evidence IS NOT NULL OR "reasonText" <> '[geloescht nach Frist]')`, [ids]);
    // Originalbefunde dieser Kontakte loeschen und Verknuepfungen trennen
    const fids = (await c.query<{ id: string }>(`
      SELECT DISTINCT x.id FROM (
        SELECT "findingId" AS id FROM "CallAttempt" WHERE "salesLeadId" = ANY($1) AND "findingId" IS NOT NULL
        UNION SELECT "findingId" FROM "CallListEntry" WHERE "salesLeadId" = ANY($1) AND "findingId" IS NOT NULL) x`, [ids])).rows.map((r) => r.id);
    await c.query(`UPDATE "CallAttempt" SET "findingId" = NULL WHERE "salesLeadId" = ANY($1) AND "findingId" IS NOT NULL`, [ids]);
    await c.query(`UPDATE "CallListEntry" SET "reasonText" = '[geloescht nach Frist]', "siteCheck" = NULL, "findingId" = NULL WHERE "salesLeadId" = ANY($1) AND ("reasonText" <> '[geloescht nach Frist]' OR "findingId" IS NOT NULL)`, [ids]);
    if (fids.length) await c.query(`DELETE FROM "SiteFinding" WHERE id = ANY($1)`, [fids]);
    const demos = await c.query(`UPDATE "DemoRequest" SET briefing = '[geloescht nach Frist]' WHERE "salesLeadId" = ANY($1) AND briefing <> '[geloescht nach Frist]'`, [ids]);
    // Befunde ohne Bezug, aelter als 12 Monate
    const findings = await c.query(`
      DELETE FROM "SiteFinding" f WHERE f."createdAt" < now() - interval '12 months'
        AND NOT EXISTS (SELECT 1 FROM "CallListEntry" e JOIN "CallListBatch" b ON b.id = e."batchId"
                        WHERE e."findingId" = f.id AND e.status = 'OPEN' AND (b.day >= current_date OR b."keepUntilDone"))`);
    console.log(`Faellige Leads ${ids.length}: Protokolle ${logs.rowCount}, Versuche ${attempts.rowCount}, Leads ${leads.rowCount}, Demo-Briefings ${demos.rowCount}, Befunde geloescht ${findings.rowCount}${dry ? " (Dry-Run, zurueckgerollt)" : ""}`);
    await c.query(dry ? "ROLLBACK" : "COMMIT");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
