import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "hasil_kerja" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"wo_id" integer NOT NULL,
  	"tahap_id" integer NOT NULL,
  	"pengrajin_id" integer NOT NULL,
  	"jumlah" numeric NOT NULL,
  	"tanggal" timestamp(3) with time zone NOT NULL,
  	"catatan" varchar,
  	"tarif" numeric,
  	"upah" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "hasil_kerja_id" integer;
  ALTER TABLE "hasil_kerja" ADD CONSTRAINT "hasil_kerja_wo_id_wo_id_fk" FOREIGN KEY ("wo_id") REFERENCES "public"."wo"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "hasil_kerja" ADD CONSTRAINT "hasil_kerja_tahap_id_tahap_id_fk" FOREIGN KEY ("tahap_id") REFERENCES "public"."tahap"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "hasil_kerja" ADD CONSTRAINT "hasil_kerja_pengrajin_id_pengrajin_id_fk" FOREIGN KEY ("pengrajin_id") REFERENCES "public"."pengrajin"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "hasil_kerja_wo_idx" ON "hasil_kerja" USING btree ("wo_id");
  CREATE INDEX "hasil_kerja_tahap_idx" ON "hasil_kerja" USING btree ("tahap_id");
  CREATE INDEX "hasil_kerja_pengrajin_idx" ON "hasil_kerja" USING btree ("pengrajin_id");
  CREATE INDEX "hasil_kerja_updated_at_idx" ON "hasil_kerja" USING btree ("updated_at");
  CREATE INDEX "hasil_kerja_created_at_idx" ON "hasil_kerja" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_hasil_kerja_fk" FOREIGN KEY ("hasil_kerja_id") REFERENCES "public"."hasil_kerja"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_hasil_kerja_id_idx" ON "payload_locked_documents_rels" USING btree ("hasil_kerja_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "hasil_kerja" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "hasil_kerja" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_hasil_kerja_fk";
  
  DROP INDEX "payload_locked_documents_rels_hasil_kerja_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "hasil_kerja_id";`)
}
