-- Naechtlicher Vorab-Scan der Websites (Wache/Sichtbarkeit): wann ein Ort zuletzt geprueft wurde.
ALTER TABLE "SalesPlace" ADD COLUMN "siteCheckedAt" TIMESTAMP(3);
CREATE INDEX "SiteFinding_checkedAt_idx" ON "SiteFinding" ("checkedAt");
