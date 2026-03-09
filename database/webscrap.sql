-- ============================================================
-- Database: webscrap
-- Full schema for fresh installation
-- Jalankan query ini di DBeaver pada database baru "webscrap"
-- ============================================================
-- 1. Buat ENUM types
CREATE TYPE scrapestatus AS ENUM ('pending', 'done', 'failed');
CREATE TYPE summarystatus AS ENUM (
    'pending',
    'processing',
    'done',
    'failed',
    'skipped'
);
CREATE TYPE failurereason AS ENUM (
    'fetch_error',
    'blocked',
    'timeout',
    'selector_miss',
    'empty_content',
    'validation_failed',
    'js_required',
    'unknown'
);
CREATE TYPE fetchmethod AS ENUM ('static', 'js_fallback');
-- 2. Tabel branches (wilayah/cabang)
CREATE TABLE branches (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
-- 3. Tabel sources (sumber berita)
CREATE TABLE sources (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    base_url VARCHAR(500) NOT NULL,
    branch_id VARCHAR(50) NOT NULL REFERENCES branches(id),
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
-- 4. Tabel articles (artikel berita)
CREATE TABLE articles (
    id SERIAL PRIMARY KEY,
    -- URL (unique - stores canonical if available, otherwise original)
    url VARCHAR(2000) NOT NULL UNIQUE,
    -- Relasi
    source_id VARCHAR(100) NOT NULL REFERENCES sources(id),
    branch_id VARCHAR(50) NOT NULL REFERENCES branches(id),
    -- Konten
    title VARCHAR(500),
    content_text TEXT,
    clean_text TEXT,
    author VARCHAR(200),
    thumbnail_url VARCHAR(2000),
    -- Tanggal
    published_at TIMESTAMP,
    scraped_at TIMESTAMP NOT NULL DEFAULT NOW(),
    -- Statistik
    word_count INTEGER NOT NULL DEFAULT 0,
    char_count INTEGER NOT NULL DEFAULT 0,
    -- Metadata ekstraksi
    fetch_method fetchmethod NOT NULL DEFAULT 'static',
    extraction_method VARCHAR(50),
    parse_version VARCHAR(20) NOT NULL DEFAULT '1.0',
    -- Status
    scrape_status scrapestatus NOT NULL DEFAULT 'pending',
    summary_status summarystatus NOT NULL DEFAULT 'pending',
    failure_reason failurereason,
    error_message TEXT,
    -- Klasifikasi (keyword-based)
    tags VARCHAR(50) [],
    -- contoh: {Weather,Industry}
    detected_location VARCHAR(100),
    -- contoh: Balikpapan
    classification_version VARCHAR(20) NOT NULL DEFAULT '1.0',
    -- LLM Summary (JSONB structured)
    -- Format: {
    --   "one_liner": "...",
    --   "key_points": ["...", "..."],
    --   "spil_relevance": { "score": 0.0, "reasons": ["..."] },
    --   "opportunity_signals": [
    --     { "type": "...", "desc": "...", "who": "...", "where": "...",
    --       "when": "...", "confidence": 0.0 }
    --   ],
    --   "entities": { "companies": ["..."], "locations": ["..."] },
    --   "tags": ["logistik", "pelabuhan", ...]
    -- }
    summary_json JSONB,
    summary_model VARCHAR(50),
    summarized_at TIMESTAMP,
    -- Timestamp
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
-- Index articles
CREATE INDEX ix_articles_url ON articles (url);
CREATE INDEX ix_articles_source_status ON articles (source_id, scrape_status);
CREATE INDEX ix_articles_branch_status ON articles (branch_id, scrape_status);
CREATE INDEX ix_articles_summary_status ON articles (summary_status);
CREATE INDEX ix_articles_published_at ON articles (published_at);
CREATE INDEX ix_articles_scraped_at ON articles (scraped_at);
CREATE INDEX ix_articles_detected_location ON articles (detected_location);
CREATE INDEX ix_articles_summary_json ON articles USING GIN (summary_json);
CREATE INDEX ix_articles_spil_score ON articles ((summary_json->'spil_relevance'->>'score'));
-- 5. Tabel scrape_logs (log setiap run)
CREATE TABLE scrape_logs (
    id SERIAL PRIMARY KEY,
    -- Run info
    run_id VARCHAR(50) NOT NULL,
    source_id VARCHAR(100),
    branch_id VARCHAR(50),
    -- Stage: discovery, extraction, validation, storage
    stage VARCHAR(50) NOT NULL,
    -- Level: INFO, WARNING, ERROR
    level VARCHAR(20) NOT NULL,
    -- Konten log
    message TEXT NOT NULL,
    url VARCHAR(2000),
    error_type VARCHAR(100),
    stack_trace TEXT,
    -- Timestamp
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
-- Index scrape_logs
CREATE INDEX ix_scrape_logs_run_id ON scrape_logs (run_id);
CREATE INDEX ix_scrape_logs_run_source ON scrape_logs (run_id, source_id);
CREATE INDEX ix_scrape_logs_level ON scrape_logs (level);
-- 6. Tabel scrape_run_stats (statistik per run)
CREATE TABLE scrape_run_stats (
    id SERIAL PRIMARY KEY,
    -- Identifikasi run
    run_id VARCHAR(50) NOT NULL UNIQUE,
    source_id VARCHAR(100) NOT NULL,
    branch_id VARCHAR(50) NOT NULL,
    -- Discovery stats
    urls_discovered INTEGER NOT NULL DEFAULT 0,
    urls_new INTEGER NOT NULL DEFAULT 0,
    urls_duplicate INTEGER NOT NULL DEFAULT 0,
    -- Extraction stats
    articles_extracted INTEGER NOT NULL DEFAULT 0,
    articles_valid INTEGER NOT NULL DEFAULT 0,
    articles_invalid INTEGER NOT NULL DEFAULT 0,
    articles_failed INTEGER NOT NULL DEFAULT 0,
    -- Method stats
    used_static INTEGER NOT NULL DEFAULT 0,
    used_js_fallback INTEGER NOT NULL DEFAULT 0,
    -- Timing
    started_at TIMESTAMP NOT NULL DEFAULT NOW(),
    finished_at TIMESTAMP,
    duration_seconds INTEGER,
    -- Status: running, completed, failed
    status VARCHAR(20) NOT NULL DEFAULT 'running',
    error_message TEXT
);
-- 7. Tabel branch_summaries (summary per cabang per minggu)
CREATE TABLE branch_summaries (
    id SERIAL PRIMARY KEY,
    branch_id VARCHAR(50) NOT NULL REFERENCES branches(id),
    -- Time period (weekly)
    period_start TIMESTAMP NOT NULL,
    period_end TIMESTAMP NOT NULL,
    -- Summary content (JSONB structured)
    summary_json JSONB,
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
CREATE INDEX ix_branch_summaries_branch_period ON branch_summaries (branch_id, period_start, period_end);
CREATE INDEX ix_branch_summaries_status ON branch_summaries (status);
CREATE INDEX ix_branch_summaries_json ON branch_summaries USING GIN (summary_json);
-- 8. Tabel global_summaries (summary semua cabang per minggu)
CREATE TABLE global_summaries (
    id SERIAL PRIMARY KEY,
    -- Time period (weekly)
    period_start TIMESTAMP NOT NULL,
    period_end TIMESTAMP NOT NULL,
    -- Summary content (JSONB structured)
    summary_json JSONB,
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
CREATE INDEX ix_global_summaries_period ON global_summaries (period_start, period_end);
CREATE INDEX ix_global_summaries_status ON global_summaries (status);
CREATE INDEX ix_global_summaries_json ON global_summaries USING GIN (summary_json);
-- 9. Tabel llm_usage (LLM token usage tracking)
CREATE TABLE IF NOT EXISTS llm_usage (
    id SERIAL PRIMARY KEY,
    article_id INTEGER,
    prompt_tokens INTEGER NOT NULL DEFAULT 0,
    completion_tokens INTEGER NOT NULL DEFAULT 0,
    total_tokens INTEGER NOT NULL DEFAULT 0,
    model_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW()
);
-- Index llm_usage
CREATE INDEX ix_llm_usage_created_at ON llm_usage (created_at);
-- ============================================================
-- Verifikasi: lihat semua tabel yang terbuat
-- ============================================================
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;