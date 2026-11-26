import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up ({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(String.raw`
  ALTER TABLE "users" ADD COLUMN "enable_a_p_i_key" boolean;
  ALTER TABLE "users" ADD COLUMN "api_key" varchar;
  ALTER TABLE "users" ADD COLUMN "api_key_index" varchar;`)
}

export async function down ({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(String.raw`
  ALTER TABLE "users" DROP COLUMN "enable_a_p_i_key";
  ALTER TABLE "users" DROP COLUMN "api_key";
  ALTER TABLE "users" DROP COLUMN "api_key_index";`)
}
