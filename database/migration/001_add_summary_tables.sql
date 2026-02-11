-- ============================================================
-- Migration: Add Multi-Level Summary Tables
-- Database: webscrap
-- Run this in DBeaver for existing database
-- ============================================================
-- Note: ENUM type 'summarystatus' already exists in database
-- from initial schema creation
-- 1. Tabel branch_summaries (summary per cabang per minggu)
CREATE TABLE IF NOT EXISTS branch_summaries (
    id SERIAL PRIMARY KEY,
    branch_id VARCHAR(50) NOT NULL REFERENCES branches(id),
    -- Time period (weekly)
    period_start TIMESTAMP NOT NULL,
    period_end TIMESTAMP NOT NULL,
    -- Summary content
    summary TEXT,
    summary_model VARCHAR(50),
    -- Metadata
    article_count INTEGER NOT NULL DEFAULT 0,
    status summarystatus NOT NULL DEFAULT 'pending',
    error_message TEXT,
    -- Timestamps
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    summarized_at TIMESTAMP
);
-- Index branch_summaries
CREATE INDEX IF NOT EXISTS ix_branch_summaries_branch_period ON branch_summaries (branch_id, period_start, period_end);
CREATE INDEX IF NOT EXISTS ix_branch_summaries_status ON branch_summaries (status);
-- 2. Tabel global_summaries (summary semua cabang per minggu)
CREATE TABLE IF NOT EXISTS global_summaries (
    id SERIAL PRIMARY KEY,
    -- Time period (weekly)
    period_start TIMESTAMP NOT NULL,
    period_end TIMESTAMP NOT NULL,
    -- Summary content
    summary TEXT,
    summary_model VARCHAR(50),
    -- Metadata
    article_count INTEGER NOT NULL DEFAULT 0,
    branch_count INTEGER NOT NULL DEFAULT 0,
    status summarystatus NOT NULL DEFAULT 'pending',
    error_message TEXT,
    -- Timestamps
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    summarized_at TIMESTAMP
);
-- Index global_summaries
CREATE INDEX IF NOT EXISTS ix_global_summaries_period ON global_summaries (period_start, period_end);
CREATE INDEX IF NOT EXISTS ix_global_summaries_status ON global_summaries (status);
-- ============================================================
-- Verification: Check new tables created
-- ============================================================
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
    AND table_name IN ('branch_summaries', 'global_summaries')
ORDER BY table_name;