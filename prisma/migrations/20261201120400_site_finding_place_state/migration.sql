-- Befund an den geprueften Ortsstand binden (Wiederverwendung nur bei unveraendertem Ort).
ALTER TABLE "SiteFinding" ADD COLUMN "placeUpdatedAt" TIMESTAMP(3);
