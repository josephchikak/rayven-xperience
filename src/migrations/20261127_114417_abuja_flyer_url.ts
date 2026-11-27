import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up ({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(String.raw`ALTER TABLE "occurrences" ADD COLUMN "flyer_url" varchar`)
}

export async function down ({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(String.raw`ALTER TABLE "occurrences" DROP COLUMN "flyer_url"`)
}
