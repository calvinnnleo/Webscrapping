-- ============================================================
-- Migration 003: Update summary columns to JSONB
-- Database: webscrap
-- 
-- Ensures all summary tables use JSONB instead of TEXT
-- and adds summary_json to articles table
-- ============================================================

-- ========================
-- 1. Tabel articles - ensure summary_json exists
-- ========================

-- Add summary_json column if it doesn't exist
ALTER TABLE articles
ADD COLUMN IF NOT EXISTS summary_json JSONB;

-- Add summary_model column if it doesn't exist
ALTER TABLE articles
ADD COLUMN IF NOT EXISTS summary_model VARCHAR(50);

-- Add summarized_at column if it doesn't exist
ALTER TABLE articles
ADD COLUMN IF NOT EXISTS summarized_at TIMESTAMP;

-- Migrate data from old 'summary' column if it exists
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'articles' AND column_name = 'summary'
    ) THEN
        UPDATE articles
        SET summary_json = jsonb_build_object('one_liner', summary)
        WHERE summary IS NOT NULL AND summary_json IS NULL;

        ALTER TABLE articles DROP COLUMN summary;
    END IF;
END $$;

-- Indexes for JSONB queries
CREATE INDEX IF NOT EXISTS ix_articles_summary_json
ON articles USING GIN (summary_json);

CREATE INDEX IF NOT EXISTS ix_articles_spil_score
ON articles ((summary_json->'spil_relevance'->>'score'));

-- ========================
-- 2. Tabel branch_summaries - ensure summary_json
-- ========================

ALTER TABLE branch_summaries
ADD COLUMN IF NOT EXISTS summary_json JSONB;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'branch_summaries' AND column_name = 'summary'
    ) THEN
        UPDATE branch_summaries
        SET summary_json = jsonb_build_object('one_liner', summary)
        WHERE summary IS NOT NULL AND summary_json IS NULL;

        ALTER TABLE branch_summaries DROP COLUMN summary;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS ix_branch_summaries_json
ON branch_summaries USING GIN (summary_json);

-- ========================
-- 3. Tabel global_summaries - ensure summary_json
-- ========================

ALTER TABLE global_summaries
ADD COLUMN IF NOT EXISTS summary_json JSONB;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'global_summaries' AND column_name = 'summary'
    ) THEN
        UPDATE global_summaries
        SET summary_json = jsonb_build_object('one_liner', summary)
        WHERE summary IS NOT NULL AND summary_json IS NULL;

        ALTER TABLE global_summaries DROP COLUMN summary;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS ix_global_summaries_json
ON global_summaries USING GIN (summary_json);

-- ============================================================
-- Verification
-- ============================================================
SELECT 
    c.table_name,
    c.column_name,
    c.data_type
FROM information_schema.columns c
WHERE c.table_schema = 'public'
  AND c.column_name LIKE '%summary%'
ORDER BY c.table_name, c.column_name;
