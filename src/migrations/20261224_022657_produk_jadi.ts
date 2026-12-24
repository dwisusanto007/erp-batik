import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_produk_jadi_grade" AS ENUM('A', 'B');
  CREATE TYPE "public"."enum_produk_jadi_jenis" AS ENUM('hasil-qc', 'keluar', 'koreksi');
  CREATE TABLE "produk_jadi" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"sku_id" integer NOT NULL,
  	"grade" "enum_produk_jadi_grade" NOT NULL,
  	"jenis" "enum_produk_jadi_jenis" NOT NULL,
  	"jumlah" numeric NOT NULL,
  	"wo_id" integer,
  	"alasan" varchar,
  	"tanggal" timestamp(3) with time zone,
  	"oleh_id" integer,
  	"hpp_per_unit" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "produk_jadi_id" integer;
  ALTER TABLE "produk_jadi" ADD CONSTRAINT "produk_jadi_sku_id_sku_id_fk" FOREIGN KEY ("sku_id") REFERENCES "public"."sku"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "produk_jadi" ADD CONSTRAINT "produk_jadi_wo_id_wo_id_fk" FOREIGN KEY ("wo_id") REFERENCES "public"."wo"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "produk_jadi" ADD CONSTRAINT "produk_jadi_oleh_id_users_id_fk" FOREIGN KEY ("oleh_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "produk_jadi_sku_idx" ON "produk_jadi" USING btree ("sku_id");
  CREATE INDEX "produk_jadi_wo_idx" ON "produk_jadi" USING btree ("wo_id");
  CREATE INDEX "produk_jadi_oleh_idx" ON "produk_jadi" USING btree ("oleh_id");
  CREATE INDEX "produk_jadi_updated_at_idx" ON "produk_jadi" USING btree ("updated_at");
  CREATE INDEX "produk_jadi_created_at_idx" ON "produk_jadi" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_produk_jadi_fk" FOREIGN KEY ("produk_jadi_id") REFERENCES "public"."produk_jadi"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_produk_jadi_id_idx" ON "payload_locked_documents_rels" USING btree ("produk_jadi_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "produk_jadi" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "produk_jadi" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_produk_jadi_fk";
  
  DROP INDEX "payload_locked_documents_rels_produk_jadi_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "produk_jadi_id";
  DROP TYPE "public"."enum_produk_jadi_grade";
  DROP TYPE "public"."enum_produk_jadi_jenis";`)
}
