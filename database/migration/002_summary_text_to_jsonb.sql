-- ============================================================
-- Migration: Convert summary TEXT → summary_json JSONB
-- Database: webscrap
-- Jalankan script ini di DBeaver pada database yang sudah ada
-- ============================================================
-- ========================
-- 1. Tabel articles
-- ========================
-- Tambah kolom baru summary_json (JSONB)
ALTER TABLE articles
ADD COLUMN IF NOT EXISTS summary_json JSONB;
-- Migrasi data dari kolom summary (TEXT) lama ke summary_json
-- Jika ada data summary lama, masukkan ke field "one_liner"
UPDATE articles
SET summary_json = jsonb_build_object('one_liner', summary)
WHERE summary IS NOT NULL
    AND summary_json IS NULL;
-- Hapus kolom lama
ALTER TABLE articles DROP COLUMN IF EXISTS summary;
-- Index GIN untuk query pada summary_json
CREATE INDEX IF NOT EXISTS ix_articles_summary_json ON articles USING GIN (summary_json);
-- Index untuk query SPIL relevance score
CREATE INDEX IF NOT EXISTS ix_articles_spil_score ON articles ((summary_json->'spil_relevance'->>'score'));
-- ========================
-- 2. Tabel branch_summaries
-- ========================
-- Tambah kolom baru
ALTER TABLE branch_summaries
ADD COLUMN IF NOT EXISTS summary_json JSONB;
-- Migrasi data lama
UPDATE branch_summaries
SET summary_json = jsonb_build_object('one_liner', summary)
WHERE summary IS NOT NULL
    AND summary_json IS NULL;
-- Hapus kolom lama
ALTER TABLE branch_summaries DROP COLUMN IF EXISTS summary;
-- Index GIN
CREATE INDEX IF NOT EXISTS ix_branch_summaries_json ON branch_summaries USING GIN (summary_json);
-- ========================
-- 3. Tabel global_summaries
-- ========================
-- Tambah kolom baru
ALTER TABLE global_summaries
ADD COLUMN IF NOT EXISTS summary_json JSONB;
-- Migrasi data lama
UPDATE global_summaries
SET summary_json = jsonb_build_object('one_liner', summary)
WHERE summary IS NOT NULL
    AND summary_json IS NULL;
-- Hapus kolom lama
ALTER TABLE global_summaries DROP COLUMN IF EXISTS summary;
-- Index GIN
CREATE INDEX IF NOT EXISTS ix_global_summaries_json ON global_summaries USING GIN (summary_json);
-- ============================================================
-- Verifikasi: cek kolom baru sudah ada
-- ============================================================
SELECT table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_schema = 'public'
    AND column_name IN ('summary_json', 'summary')
    AND table_name IN (
        'articles',
        'branch_summaries',
        'global_summaries'
    )
ORDER BY table_name,
    column_name;