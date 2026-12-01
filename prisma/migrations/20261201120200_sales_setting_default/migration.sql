-- Quellen-Stichtag der Anrufliste als vorhandene Zeile anlegen (fern in der Zukunft = Leadfinder).
-- Die Finalisierung liest die Zeile FOR SHARE, das Umschalt-Skript schreibt sie unter Sperre:
-- ohne vorhandene Zeile waere die erste Umschaltung nicht serialisiert.
INSERT INTO "SalesSetting" ("key", "value", "updatedAt") VALUES ('list_source_switch_day', '9999-12-31', now())
ON CONFLICT ("key") DO NOTHING;
