import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pergerakan_stok_jenis" AS ENUM('penerimaan', 'pemakaian', 'koreksi');
  CREATE TABLE "lot" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"bahan_id" integer NOT NULL,
  	"tanggal" timestamp(3) with time zone NOT NULL,
  	"jumlah_beli" numeric NOT NULL,
  	"harga_per_satuan_beli" numeric NOT NULL,
  	"jumlah" numeric,
  	"harga_per_satuan_pakai" numeric,
  	"sisa" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "pergerakan_stok" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"lot_id" integer NOT NULL,
  	"bahan_id" integer,
  	"jenis" "enum_pergerakan_stok_jenis" NOT NULL,
  	"jumlah" numeric NOT NULL,
  	"alasan" varchar,
  	"tanggal" timestamp(3) with time zone,
  	"oleh_id" integer,
  	"harga" numeric,
  	"nilai" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "lot_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pergerakan_stok_id" integer;
  ALTER TABLE "lot" ADD CONSTRAINT "lot_bahan_id_bahan_baku_id_fk" FOREIGN KEY ("bahan_id") REFERENCES "public"."bahan_baku"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pergerakan_stok" ADD CONSTRAINT "pergerakan_stok_lot_id_lot_id_fk" FOREIGN KEY ("lot_id") REFERENCES "public"."lot"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pergerakan_stok" ADD CONSTRAINT "pergerakan_stok_bahan_id_bahan_baku_id_fk" FOREIGN KEY ("bahan_id") REFERENCES "public"."bahan_baku"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pergerakan_stok" ADD CONSTRAINT "pergerakan_stok_oleh_id_users_id_fk" FOREIGN KEY ("oleh_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "lot_bahan_idx" ON "lot" USING btree ("bahan_id");
  CREATE INDEX "lot_updated_at_idx" ON "lot" USING btree ("updated_at");
  CREATE INDEX "lot_created_at_idx" ON "lot" USING btree ("created_at");
  CREATE INDEX "pergerakan_stok_lot_idx" ON "pergerakan_stok" USING btree ("lot_id");
  CREATE INDEX "pergerakan_stok_bahan_idx" ON "pergerakan_stok" USING btree ("bahan_id");
  CREATE INDEX "pergerakan_stok_oleh_idx" ON "pergerakan_stok" USING btree ("oleh_id");
  CREATE INDEX "pergerakan_stok_updated_at_idx" ON "pergerakan_stok" USING btree ("updated_at");
  CREATE INDEX "pergerakan_stok_created_at_idx" ON "pergerakan_stok" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_lot_fk" FOREIGN KEY ("lot_id") REFERENCES "public"."lot"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pergerakan_stok_fk" FOREIGN KEY ("pergerakan_stok_id") REFERENCES "public"."pergerakan_stok"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_lot_id_idx" ON "payload_locked_documents_rels" USING btree ("lot_id");
  CREATE INDEX "payload_locked_documents_rels_pergerakan_stok_id_idx" ON "payload_locked_documents_rels" USING btree ("pergerakan_stok_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lot" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pergerakan_stok" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "lot" CASCADE;
  DROP TABLE "pergerakan_stok" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_lot_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_pergerakan_stok_fk";
  
  DROP INDEX "payload_locked_documents_rels_lot_id_idx";
  DROP INDEX "payload_locked_documents_rels_pergerakan_stok_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "lot_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "pergerakan_stok_id";
  DROP TYPE "public"."enum_pergerakan_stok_jenis";`)
}
