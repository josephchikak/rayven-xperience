import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(String.raw`
   ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'editor';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(String.raw`
   ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'publisher';`)
}
