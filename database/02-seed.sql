-- ============================================================
-- Seed data: branches and sources
-- Dijalankan otomatis setelah schema (01-schema.sql)
-- ============================================================

-- Insert branches
INSERT INTO branches (id, name) VALUES
    ('balikpapan', 'Balikpapan'),
    ('makassar', 'Makassar'),
    ('medan', 'Medan')
ON CONFLICT (id) DO NOTHING;

-- Insert sources
INSERT INTO sources (id, name, base_url, branch_id, enabled) VALUES
    ('kompas_balikpapan', 'Kompas - Balikpapan', 'https://kompas.com', 'balikpapan', true),
    ('antara_kaltim_balikpapan', 'ANTARA Kaltim - Balikpapan', 'https://kaltim.antaranews.com', 'balikpapan', true),
    ('prokal_balikpapan', 'Prokal - Balikpapan', 'https://www.prokal.co', 'balikpapan', true),
    ('kompas_makassar', 'Kompas - Makassar', 'https://kompas.com', 'makassar', true),
    ('antara_sulsel_makassar', 'ANTARA - Makassar', 'https://makassar.antaranews.com', 'makassar', true),
    ('cnn_indonesia_makassar', 'CNN Indonesia - Makassar', 'https://www.cnnindonesia.com', 'makassar', true),
    ('kompas_medan', 'Kompas - Medan', 'https://kompas.com', 'medan', true),
    ('antara_sumut_medan', 'ANTARA Sumut - Medan', 'https://sumut.antaranews.com', 'medan', true),
    ('cnn_indonesia_medan', 'CNN Indonesia - Medan', 'https://www.cnnindonesia.com', 'medan', true)
ON CONFLICT (id) DO NOTHING;
