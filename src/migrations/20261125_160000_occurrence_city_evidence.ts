import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(String.raw`
   CREATE TYPE "public"."enum_occurrences_city" AS ENUM('abuja', 'lagos');
  CREATE TYPE "public"."enum_occurrences_evidence" AS ENUM('organiser', 'reported', 'unverified', 'corrected', 'conflict');
  ALTER TABLE "occurrences" ADD COLUMN "city" "enum_occurrences_city" DEFAULT 'abuja' NOT NULL;
  ALTER TABLE "occurrences" ADD COLUMN "evidence" "enum_occurrences_evidence";
  CREATE INDEX "occurrences_city_idx" ON "occurrences" USING btree ("city");
  ALTER TABLE "occurrences" DROP COLUMN "state";
  DROP TYPE "public"."enum_occurrences_state";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(String.raw`
   CREATE TYPE "public"."enum_occurrences_state" AS ENUM('draft', 'published', 'withdrawn');
  ALTER TABLE "occurrences" ADD COLUMN "state" "enum_occurrences_state" DEFAULT 'published' NOT NULL;
  DROP INDEX "occurrences_city_idx";
  ALTER TABLE "occurrences" DROP COLUMN "evidence";
  ALTER TABLE "occurrences" DROP COLUMN "city";
  DROP TYPE "public"."enum_occurrences_evidence";
  DROP TYPE "public"."enum_occurrences_city";`)
}
