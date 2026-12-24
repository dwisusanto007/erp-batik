import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_wo_status" AS ENUM('menunggu-bahan', 'siap', 'berjalan', 'selesai');
  CREATE TABLE "wo_kekurangan_bahan" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"bahan_id" integer,
  	"kurang" numeric
  );
  
  CREATE TABLE "wo" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nomor" varchar,
  	"sku_id" integer NOT NULL,
  	"jumlah" numeric NOT NULL,
  	"status" "enum_wo_status" DEFAULT 'siap',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "pemakaian_bahan" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"wo_id" integer NOT NULL,
  	"bahan_id" integer NOT NULL,
  	"jumlah" numeric NOT NULL,
  	"lot_id" integer,
  	"biaya" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "pergerakan_stok" ADD COLUMN "wo_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "wo_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pemakaian_bahan_id" integer;
  ALTER TABLE "wo_kekurangan_bahan" ADD CONSTRAINT "wo_kekurangan_bahan_bahan_id_bahan_baku_id_fk" FOREIGN KEY ("bahan_id") REFERENCES "public"."bahan_baku"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wo_kekurangan_bahan" ADD CONSTRAINT "wo_kekurangan_bahan_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."wo"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "wo" ADD CONSTRAINT "wo_sku_id_sku_id_fk" FOREIGN KEY ("sku_id") REFERENCES "public"."sku"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pemakaian_bahan" ADD CONSTRAINT "pemakaian_bahan_wo_id_wo_id_fk" FOREIGN KEY ("wo_id") REFERENCES "public"."wo"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pemakaian_bahan" ADD CONSTRAINT "pemakaian_bahan_bahan_id_bahan_baku_id_fk" FOREIGN KEY ("bahan_id") REFERENCES "public"."bahan_baku"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pemakaian_bahan" ADD CONSTRAINT "pemakaian_bahan_lot_id_lot_id_fk" FOREIGN KEY ("lot_id") REFERENCES "public"."lot"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "wo_kekurangan_bahan_order_idx" ON "wo_kekurangan_bahan" USING btree ("_order");
  CREATE INDEX "wo_kekurangan_bahan_parent_id_idx" ON "wo_kekurangan_bahan" USING btree ("_parent_id");
  CREATE INDEX "wo_kekurangan_bahan_bahan_idx" ON "wo_kekurangan_bahan" USING btree ("bahan_id");
  CREATE UNIQUE INDEX "wo_nomor_idx" ON "wo" USING btree ("nomor");
  CREATE INDEX "wo_sku_idx" ON "wo" USING btree ("sku_id");
  CREATE INDEX "wo_updated_at_idx" ON "wo" USING btree ("updated_at");
  CREATE INDEX "wo_created_at_idx" ON "wo" USING btree ("created_at");
  CREATE INDEX "pemakaian_bahan_wo_idx" ON "pemakaian_bahan" USING btree ("wo_id");
  CREATE INDEX "pemakaian_bahan_bahan_idx" ON "pemakaian_bahan" USING btree ("bahan_id");
  CREATE INDEX "pemakaian_bahan_lot_idx" ON "pemakaian_bahan" USING btree ("lot_id");
  CREATE INDEX "pemakaian_bahan_updated_at_idx" ON "pemakaian_bahan" USING btree ("updated_at");
  CREATE INDEX "pemakaian_bahan_created_at_idx" ON "pemakaian_bahan" USING btree ("created_at");
  ALTER TABLE "pergerakan_stok" ADD CONSTRAINT "pergerakan_stok_wo_id_wo_id_fk" FOREIGN KEY ("wo_id") REFERENCES "public"."wo"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_wo_fk" FOREIGN KEY ("wo_id") REFERENCES "public"."wo"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pemakaian_bahan_fk" FOREIGN KEY ("pemakaian_bahan_id") REFERENCES "public"."pemakaian_bahan"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pergerakan_stok_wo_idx" ON "pergerakan_stok" USING btree ("wo_id");
  CREATE INDEX "payload_locked_documents_rels_wo_id_idx" ON "payload_locked_documents_rels" USING btree ("wo_id");
  CREATE INDEX "payload_locked_documents_rels_pemakaian_bahan_id_idx" ON "payload_locked_documents_rels" USING btree ("pemakaian_bahan_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "wo_kekurangan_bahan" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "wo" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pemakaian_bahan" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "wo_kekurangan_bahan" CASCADE;
  DROP TABLE "wo" CASCADE;
  DROP TABLE "pemakaian_bahan" CASCADE;
  ALTER TABLE "pergerakan_stok" DROP CONSTRAINT "pergerakan_stok_wo_id_wo_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_wo_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_pemakaian_bahan_fk";
  
  DROP INDEX "pergerakan_stok_wo_idx";
  DROP INDEX "payload_locked_documents_rels_wo_id_idx";
  DROP INDEX "payload_locked_documents_rels_pemakaian_bahan_id_idx";
  ALTER TABLE "pergerakan_stok" DROP COLUMN "wo_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "wo_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "pemakaian_bahan_id";
  DROP TYPE "public"."enum_wo_status";`)
}
