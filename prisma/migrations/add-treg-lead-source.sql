-- treg lead source. Additive and safe to re-run. Apply in the configured application schema:
--   npx prisma db execute --file prisma/migrations/add-treg-lead-source.sql
-- Rollback:
--   ALTER TABLE "User" DROP COLUMN IF EXISTS "tregLeadSource";
--   ALTER TABLE "SearchHistory" DROP COLUMN IF EXISTS "tregCostMicro";
--   ALTER TABLE "SearchHistory" DROP COLUMN IF EXISTS "tregCredits";
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "tregLeadSource" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "SearchHistory" ADD COLUMN IF NOT EXISTS "tregCostMicro" INTEGER;
ALTER TABLE "SearchHistory" ADD COLUMN IF NOT EXISTS "tregCredits" DOUBLE PRECISION;
