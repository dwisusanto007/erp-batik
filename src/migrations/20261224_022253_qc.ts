import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "qc" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"wo_id" integer NOT NULL,
  	"lulus" numeric DEFAULT 0,
  	"rework" numeric DEFAULT 0,
  	"tahap_rework_id" integer,
  	"afkir" numeric DEFAULT 0,
  	"grade_b" numeric DEFAULT 0,
  	"tanggal" timestamp(3) with time zone NOT NULL,
  	"catatan" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "wo" ADD COLUMN "lulus" numeric DEFAULT 0;
  ALTER TABLE "wo" ADD COLUMN "rework" numeric DEFAULT 0;
  ALTER TABLE "wo" ADD COLUMN "afkir" numeric DEFAULT 0;
  ALTER TABLE "wo" ADD COLUMN "grade_b" numeric DEFAULT 0;
  ALTER TABLE "wo" ADD COLUMN "tanggal_selesai" timestamp(3) with time zone;
  ALTER TABLE "wo" ADD COLUMN "bulan_selesai" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "qc_id" integer;
  ALTER TABLE "qc" ADD CONSTRAINT "qc_wo_id_wo_id_fk" FOREIGN KEY ("wo_id") REFERENCES "public"."wo"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "qc" ADD CONSTRAINT "qc_tahap_rework_id_tahap_id_fk" FOREIGN KEY ("tahap_rework_id") REFERENCES "public"."tahap"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "qc_wo_idx" ON "qc" USING btree ("wo_id");
  CREATE INDEX "qc_tahap_rework_idx" ON "qc" USING btree ("tahap_rework_id");
  CREATE INDEX "qc_updated_at_idx" ON "qc" USING btree ("updated_at");
  CREATE INDEX "qc_created_at_idx" ON "qc" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_qc_fk" FOREIGN KEY ("qc_id") REFERENCES "public"."qc"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "wo_bulan_selesai_idx" ON "wo" USING btree ("bulan_selesai");
  CREATE INDEX "payload_locked_documents_rels_qc_id_idx" ON "payload_locked_documents_rels" USING btree ("qc_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "qc" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "qc" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_qc_fk";
  
  DROP INDEX "wo_bulan_selesai_idx";
  DROP INDEX "payload_locked_documents_rels_qc_id_idx";
  ALTER TABLE "wo" DROP COLUMN "lulus";
  ALTER TABLE "wo" DROP COLUMN "rework";
  ALTER TABLE "wo" DROP COLUMN "afkir";
  ALTER TABLE "wo" DROP COLUMN "grade_b";
  ALTER TABLE "wo" DROP COLUMN "tanggal_selesai";
  ALTER TABLE "wo" DROP COLUMN "bulan_selesai";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "qc_id";`)
}
