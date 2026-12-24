import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pengrajin_jenis" AS ENUM('karyawan', 'luar');
  CREATE TABLE "tahap" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nama" varchar NOT NULL,
  	"arsip" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "jenis_batik_rute" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tahap_id" integer NOT NULL
  );
  
  CREATE TABLE "jenis_batik" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nama" varchar NOT NULL,
  	"arsip" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "motif" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nama" varchar NOT NULL,
  	"arsip" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "bahan_baku" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nama" varchar NOT NULL,
  	"satuan_pakai" varchar NOT NULL,
  	"satuan_beli" varchar NOT NULL,
  	"faktor_konversi" numeric DEFAULT 1 NOT NULL,
  	"arsip" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "pengrajin" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nama" varchar NOT NULL,
  	"jenis" "enum_pengrajin_jenis" DEFAULT 'karyawan',
  	"arsip" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tarif_upah" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tahap_id" integer NOT NULL,
  	"jenis_batik_id" integer,
  	"tarif" numeric NOT NULL,
  	"arsip" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "sku_resep" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"bahan_id" integer NOT NULL,
  	"jumlah" numeric NOT NULL
  );
  
  CREATE TABLE "sku" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"motif_id" integer NOT NULL,
  	"jenis_batik_id" integer NOT NULL,
  	"ukuran" varchar NOT NULL,
  	"warna" varchar,
  	"kode" varchar,
  	"barcode" varchar,
  	"arsip" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "tahap_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "jenis_batik_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "motif_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "bahan_baku_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pengrajin_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "tarif_upah_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "sku_id" integer;
  ALTER TABLE "jenis_batik_rute" ADD CONSTRAINT "jenis_batik_rute_tahap_id_tahap_id_fk" FOREIGN KEY ("tahap_id") REFERENCES "public"."tahap"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "jenis_batik_rute" ADD CONSTRAINT "jenis_batik_rute_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."jenis_batik"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tarif_upah" ADD CONSTRAINT "tarif_upah_tahap_id_tahap_id_fk" FOREIGN KEY ("tahap_id") REFERENCES "public"."tahap"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tarif_upah" ADD CONSTRAINT "tarif_upah_jenis_batik_id_jenis_batik_id_fk" FOREIGN KEY ("jenis_batik_id") REFERENCES "public"."jenis_batik"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sku_resep" ADD CONSTRAINT "sku_resep_bahan_id_bahan_baku_id_fk" FOREIGN KEY ("bahan_id") REFERENCES "public"."bahan_baku"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sku_resep" ADD CONSTRAINT "sku_resep_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sku"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sku" ADD CONSTRAINT "sku_motif_id_motif_id_fk" FOREIGN KEY ("motif_id") REFERENCES "public"."motif"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sku" ADD CONSTRAINT "sku_jenis_batik_id_jenis_batik_id_fk" FOREIGN KEY ("jenis_batik_id") REFERENCES "public"."jenis_batik"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "tahap_nama_idx" ON "tahap" USING btree ("nama");
  CREATE INDEX "tahap_updated_at_idx" ON "tahap" USING btree ("updated_at");
  CREATE INDEX "tahap_created_at_idx" ON "tahap" USING btree ("created_at");
  CREATE INDEX "jenis_batik_rute_order_idx" ON "jenis_batik_rute" USING btree ("_order");
  CREATE INDEX "jenis_batik_rute_parent_id_idx" ON "jenis_batik_rute" USING btree ("_parent_id");
  CREATE INDEX "jenis_batik_rute_tahap_idx" ON "jenis_batik_rute" USING btree ("tahap_id");
  CREATE UNIQUE INDEX "jenis_batik_nama_idx" ON "jenis_batik" USING btree ("nama");
  CREATE INDEX "jenis_batik_updated_at_idx" ON "jenis_batik" USING btree ("updated_at");
  CREATE INDEX "jenis_batik_created_at_idx" ON "jenis_batik" USING btree ("created_at");
  CREATE UNIQUE INDEX "motif_nama_idx" ON "motif" USING btree ("nama");
  CREATE INDEX "motif_updated_at_idx" ON "motif" USING btree ("updated_at");
  CREATE INDEX "motif_created_at_idx" ON "motif" USING btree ("created_at");
  CREATE UNIQUE INDEX "bahan_baku_nama_idx" ON "bahan_baku" USING btree ("nama");
  CREATE INDEX "bahan_baku_updated_at_idx" ON "bahan_baku" USING btree ("updated_at");
  CREATE INDEX "bahan_baku_created_at_idx" ON "bahan_baku" USING btree ("created_at");
  CREATE UNIQUE INDEX "pengrajin_nama_idx" ON "pengrajin" USING btree ("nama");
  CREATE INDEX "pengrajin_updated_at_idx" ON "pengrajin" USING btree ("updated_at");
  CREATE INDEX "pengrajin_created_at_idx" ON "pengrajin" USING btree ("created_at");
  CREATE INDEX "tarif_upah_tahap_idx" ON "tarif_upah" USING btree ("tahap_id");
  CREATE INDEX "tarif_upah_jenis_batik_idx" ON "tarif_upah" USING btree ("jenis_batik_id");
  CREATE INDEX "tarif_upah_updated_at_idx" ON "tarif_upah" USING btree ("updated_at");
  CREATE INDEX "tarif_upah_created_at_idx" ON "tarif_upah" USING btree ("created_at");
  CREATE INDEX "sku_resep_order_idx" ON "sku_resep" USING btree ("_order");
  CREATE INDEX "sku_resep_parent_id_idx" ON "sku_resep" USING btree ("_parent_id");
  CREATE INDEX "sku_resep_bahan_idx" ON "sku_resep" USING btree ("bahan_id");
  CREATE INDEX "sku_motif_idx" ON "sku" USING btree ("motif_id");
  CREATE INDEX "sku_jenis_batik_idx" ON "sku" USING btree ("jenis_batik_id");
  CREATE UNIQUE INDEX "sku_kode_idx" ON "sku" USING btree ("kode");
  CREATE UNIQUE INDEX "sku_barcode_idx" ON "sku" USING btree ("barcode");
  CREATE INDEX "sku_updated_at_idx" ON "sku" USING btree ("updated_at");
  CREATE INDEX "sku_created_at_idx" ON "sku" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tahap_fk" FOREIGN KEY ("tahap_id") REFERENCES "public"."tahap"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_jenis_batik_fk" FOREIGN KEY ("jenis_batik_id") REFERENCES "public"."jenis_batik"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_motif_fk" FOREIGN KEY ("motif_id") REFERENCES "public"."motif"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_bahan_baku_fk" FOREIGN KEY ("bahan_baku_id") REFERENCES "public"."bahan_baku"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pengrajin_fk" FOREIGN KEY ("pengrajin_id") REFERENCES "public"."pengrajin"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tarif_upah_fk" FOREIGN KEY ("tarif_upah_id") REFERENCES "public"."tarif_upah"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sku_fk" FOREIGN KEY ("sku_id") REFERENCES "public"."sku"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_tahap_id_idx" ON "payload_locked_documents_rels" USING btree ("tahap_id");
  CREATE INDEX "payload_locked_documents_rels_jenis_batik_id_idx" ON "payload_locked_documents_rels" USING btree ("jenis_batik_id");
  CREATE INDEX "payload_locked_documents_rels_motif_id_idx" ON "payload_locked_documents_rels" USING btree ("motif_id");
  CREATE INDEX "payload_locked_documents_rels_bahan_baku_id_idx" ON "payload_locked_documents_rels" USING btree ("bahan_baku_id");
  CREATE INDEX "payload_locked_documents_rels_pengrajin_id_idx" ON "payload_locked_documents_rels" USING btree ("pengrajin_id");
  CREATE INDEX "payload_locked_documents_rels_tarif_upah_id_idx" ON "payload_locked_documents_rels" USING btree ("tarif_upah_id");
  CREATE INDEX "payload_locked_documents_rels_sku_id_idx" ON "payload_locked_documents_rels" USING btree ("sku_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tahap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "jenis_batik_rute" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "jenis_batik" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "motif" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "bahan_baku" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pengrajin" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tarif_upah" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sku_resep" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sku" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "tahap" CASCADE;
  DROP TABLE "jenis_batik_rute" CASCADE;
  DROP TABLE "jenis_batik" CASCADE;
  DROP TABLE "motif" CASCADE;
  DROP TABLE "bahan_baku" CASCADE;
  DROP TABLE "pengrajin" CASCADE;
  DROP TABLE "tarif_upah" CASCADE;
  DROP TABLE "sku_resep" CASCADE;
  DROP TABLE "sku" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_tahap_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_jenis_batik_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_motif_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_bahan_baku_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_pengrajin_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_tarif_upah_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_sku_fk";
  
  DROP INDEX "payload_locked_documents_rels_tahap_id_idx";
  DROP INDEX "payload_locked_documents_rels_jenis_batik_id_idx";
  DROP INDEX "payload_locked_documents_rels_motif_id_idx";
  DROP INDEX "payload_locked_documents_rels_bahan_baku_id_idx";
  DROP INDEX "payload_locked_documents_rels_pengrajin_id_idx";
  DROP INDEX "payload_locked_documents_rels_tarif_upah_id_idx";
  DROP INDEX "payload_locked_documents_rels_sku_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "tahap_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "jenis_batik_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "motif_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "bahan_baku_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "pengrajin_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "tarif_upah_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "sku_id";
  DROP TYPE "public"."enum_pengrajin_jenis";`)
}
