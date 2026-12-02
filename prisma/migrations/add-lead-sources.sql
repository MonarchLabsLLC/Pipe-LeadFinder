-- Additive and safe to re-run. Apply in the configured application schema:
--   npx prisma db execute --file prisma/migrations/add-lead-sources.sql
-- Rollback:
--   ALTER TABLE "User" DROP COLUMN IF EXISTS "apifyLeadSource";
--   ALTER TABLE "User" DROP COLUMN IF EXISTS "firecrawlLeadSource";
--   ALTER TABLE "SearchHistory" DROP COLUMN IF EXISTS "firecrawlCredits";
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "apifyLeadSource" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "firecrawlLeadSource" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "SearchHistory" ADD COLUMN IF NOT EXISTS "firecrawlCredits" INTEGER;
