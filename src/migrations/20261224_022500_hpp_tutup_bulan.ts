import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_tutup_bulan_status" AS ENUM('tutup', 'dibuka');
  CREATE TABLE "overhead" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"bulan" varchar NOT NULL,
  	"jenis" varchar NOT NULL,
  	"jumlah" numeric NOT NULL,
  	"catatan" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tutup_bulan" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"bulan" varchar NOT NULL,
  	"status" "enum_tutup_bulan_status" DEFAULT 'tutup',
  	"alasan_buka" varchar,
  	"tanggal_tutup" timestamp(3) with time zone,
  	"ringkasan" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "wo" ADD COLUMN "overhead_alokasi" numeric;
  ALTER TABLE "wo" ADD COLUMN "hpp_final" numeric;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "overhead_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "tutup_bulan_id" integer;
  CREATE INDEX "overhead_bulan_idx" ON "overhead" USING btree ("bulan");
  CREATE INDEX "overhead_updated_at_idx" ON "overhead" USING btree ("updated_at");
  CREATE INDEX "overhead_created_at_idx" ON "overhead" USING btree ("created_at");
  CREATE UNIQUE INDEX "tutup_bulan_bulan_idx" ON "tutup_bulan" USING btree ("bulan");
  CREATE INDEX "tutup_bulan_updated_at_idx" ON "tutup_bulan" USING btree ("updated_at");
  CREATE INDEX "tutup_bulan_created_at_idx" ON "tutup_bulan" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_overhead_fk" FOREIGN KEY ("overhead_id") REFERENCES "public"."overhead"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tutup_bulan_fk" FOREIGN KEY ("tutup_bulan_id") REFERENCES "public"."tutup_bulan"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_overhead_id_idx" ON "payload_locked_documents_rels" USING btree ("overhead_id");
  CREATE INDEX "payload_locked_documents_rels_tutup_bulan_id_idx" ON "payload_locked_documents_rels" USING btree ("tutup_bulan_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "overhead" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tutup_bulan" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "overhead" CASCADE;
  DROP TABLE "tutup_bulan" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_overhead_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_tutup_bulan_fk";
  
  DROP INDEX "payload_locked_documents_rels_overhead_id_idx";
  DROP INDEX "payload_locked_documents_rels_tutup_bulan_id_idx";
  ALTER TABLE "wo" DROP COLUMN "overhead_alokasi";
  ALTER TABLE "wo" DROP COLUMN "hpp_final";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "overhead_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "tutup_bulan_id";
  DROP TYPE "public"."enum_tutup_bulan_status";`)
}
