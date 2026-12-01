-- CreateEnum
CREATE TYPE "CallWorld" AS ENUM ('WEBSITE', 'WACHE', 'SICHTBAR');

-- AlterEnum
ALTER TYPE "CallEntryStatus" ADD VALUE 'RESEARCHED';

-- AlterEnum
ALTER TYPE "CallOutcome" ADD VALUE 'APPOINTMENT_BOOKED';

-- AlterTable
ALTER TABLE "CallAttempt" ADD COLUMN     "evidence" JSONB,
ADD COLUMN     "findingId" VARCHAR(40),
ADD COLUMN     "placeId" VARCHAR(40),
ADD COLUMN     "website" VARCHAR(512),
ADD COLUMN     "world" "CallWorld";

-- AlterTable
ALTER TABLE "CallListBatch" ADD COLUMN     "pinnedUntil" DATE,
ADD COLUMN     "source" VARCHAR(20);

-- AlterTable
ALTER TABLE "CallListEntry" ADD COLUMN     "branch" VARCHAR(40),
ADD COLUMN     "crossSell" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "findingId" VARCHAR(40),
ADD COLUMN     "sourceRelease" VARCHAR(20),
ADD COLUMN     "world" "CallWorld";

-- AlterTable
ALTER TABLE "CallLog" ADD COLUMN     "appointmentAt" TIMESTAMP(3),
ADD COLUMN     "appointmentType" VARCHAR(30),
ADD COLUMN     "crossSellInterest" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "hardParts" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "notifiedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "CallTask" ADD COLUMN     "callbackLogId" VARCHAR(40),
ADD COLUMN     "callbackPhone" VARCHAR(20);

-- AlterTable
ALTER TABLE "SalesLead" ADD COLUMN     "originEvidence" JSONB,
ADD COLUMN     "placeId" VARCHAR(40),
ADD COLUMN     "world" "CallWorld";

-- CreateTable
CREATE TABLE "SalesPlace" (
    "id" VARCHAR(40) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "category" VARCHAR(80) NOT NULL,
    "altCategories" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "website" VARCHAR(512),
    "websiteHost" VARCHAR(255),
    "websiteOverride" VARCHAR(512),
    "platform" VARCHAR(60),
    "phoneNorm" VARCHAR(20) NOT NULL,
    "phones" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "emails" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isMobile" BOOLEAN NOT NULL DEFAULT false,
    "plz" VARCHAR(10) NOT NULL,
    "city" VARCHAR(120),
    "confidence" DOUBLE PRECISION NOT NULL,
    "sources" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "secondSource" BOOLEAN NOT NULL DEFAULT false,
    "legacyLfIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "inactiveSince" TIMESTAMP(3),
    "firstSeenRelease" VARCHAR(20) NOT NULL,
    "lastSeenRelease" VARCHAR(20) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalesPlace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesPlaceImport" (
    "id" TEXT NOT NULL,
    "release" VARCHAR(20) NOT NULL,
    "tiles" INTEGER NOT NULL,
    "rawRows" INTEGER NOT NULL,
    "kept" INTEGER NOT NULL,
    "deactivated" INTEGER NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SalesPlaceImport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesPlaceImportTile" (
    "release" VARCHAR(20) NOT NULL,
    "tileId" VARCHAR(8) NOT NULL,
    "kept" INTEGER NOT NULL,

    CONSTRAINT "SalesPlaceImportTile_pkey" PRIMARY KEY ("release","tileId")
);

-- CreateTable
CREATE TABLE "PlaceVerdict" (
    "placeId" VARCHAR(40) NOT NULL,
    "verdict" VARCHAR(20) NOT NULL,
    "world" "CallWorld",
    "website" VARCHAR(512),
    "byId" TEXT,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataSeen" TIMESTAMP(3),

    CONSTRAINT "PlaceVerdict_pkey" PRIMARY KEY ("placeId")
);

-- CreateTable
CREATE TABLE "SiteFinding" (
    "id" TEXT NOT NULL,
    "placeId" VARCHAR(40),
    "url" VARCHAR(512) NOT NULL,
    "world" "CallWorld" NOT NULL,
    "reason" VARCHAR(500) NOT NULL,
    "data" JSONB NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteFinding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesSetting" (
    "key" VARCHAR(60) NOT NULL,
    "value" VARCHAR(200) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalesSetting_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "SalesPlace_active_plz_idx" ON "SalesPlace"("active", "plz");

-- CreateIndex
CREATE INDEX "SalesPlace_phoneNorm_idx" ON "SalesPlace"("phoneNorm");

-- CreateIndex
CREATE INDEX "SalesPlace_websiteHost_idx" ON "SalesPlace"("websiteHost");

-- CreateIndex
CREATE UNIQUE INDEX "SalesPlaceImport_release_key" ON "SalesPlaceImport"("release");

-- CreateIndex
CREATE INDEX "SiteFinding_placeId_idx" ON "SiteFinding"("placeId");
