"""Quick script to run the full scraping pipeline."""

import sys, os, logging
from dotenv import load_dotenv

# Setup path
sys.path.insert(0, os.path.dirname(__file__))

# Load .env from backend folder
env_path = os.path.join(os.path.dirname(__file__), "..", "backend", ".env")
load_dotenv(env_path)

logging.basicConfig(
    level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)

from sqlalchemy import create_engine, text, inspect

DB_URL = os.getenv("DATABASE_URL")
if not DB_URL:
    raise ValueError("DATABASE_URL not set. Copy backend/.env.example to backend/.env and fill in values.")

# Step 1: Check existing tables
engine = create_engine(DB_URL)
inspector = inspect(engine)
tables = inspector.get_table_names()
print(f"[1] Existing tables: {tables}")

# Step 2: Create tables via SQLAlchemy models
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))
from app.models import Base, create_tables

create_tables(engine)

tables_after = inspect(engine).get_table_names()
print(f"[2] Tables after create_all: {tables_after}")

# Step 3: Run scraping pipeline
from scraper.pipeline import ScrapingPipeline, PipelineConfig

config = PipelineConfig(
    database_url=DB_URL,
    ram_warning_threshold=90.0,
    ram_critical_threshold=99.0,
    use_js_fallback=False,  # skip JS for speed
    max_retries=1,
    min_content_words=100,
    save_failed_articles=False,
)

pipeline = ScrapingPipeline(
    config=config,
    sources_config_path=os.path.join(
        os.path.dirname(__file__), "scraper", "config", "sources.yaml"
    ),
)

sources_to_run = [
    # Balikpapan
    "kompas_balikpapan",
    "antara_kaltim_balikpapan",
    "prokal_balikpapan",
    # Makassar
    "kompas_makassar",
    "antara_sulsel_makassar",
    "cnn_indonesia_makassar",
    # Medan
    "kompas_medan",
    "antara_sumut_medan",
    "cnn_indonesia_medan",
]

for source_id in sources_to_run:
    print(f"\n[3] Running pipeline for {source_id}...")
    metrics = pipeline.run_source(source_id)
    print(f"\n[4] Results for {source_id}:")
    print(f"    URLs discovered:  {metrics.urls_discovered}")
    print(f"    URLs new:         {metrics.urls_new}")
    print(f"    Articles success: {metrics.articles_successful}")
    print(f"    Articles failed:  {metrics.articles_failed}")
    print(f"    Saved to DB:      {metrics.saved_to_db}")
    print(f"    Errors:           {metrics.errors}")

# Step 4: Verify data in DB
with engine.connect() as conn:
    count = conn.execute(text("SELECT COUNT(*) FROM articles")).scalar()
    print(f"\n[5] Total articles in DB: {count}")

    rows = conn.execute(
        text(
            "SELECT id, title, detected_location, tags, scrape_status FROM articles LIMIT 5"
        )
    ).fetchall()
    for r in rows:
        print(
            f"    #{r[0]}: {r[1][:60] if r[1] else 'N/A'} | loc={r[2]} | tags={r[3]} | status={r[4]}"
        )

print("\nDone!")
