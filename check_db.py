# Check database for the target article
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "scraper"))

from database import PostgresArticleRepository
from dotenv import load_dotenv

load_dotenv()

# Connect to DB
db_url = os.getenv("DATABASE_URL")
print(f"Connecting to database...")

repo = PostgresArticleRepository(db_url)

# Search for the target article by URL fragment
target_id = "095726678"
target_url = "https://regional.kompas.com/read/2026/02/02/095726678/12-pemancing-dan-keluarga-dievakuasi-tim-sar-balikpapan-dari-perairan"

print(f"\nSearching for article with ID: {target_id}")
print(f"URL: {target_url[:60]}...")

# Check if URL exists
exists = repo.url_exists(target_url)
print(f"\nURL exists in DB: {exists}")

# Also check existing URLs for kompas
print("\nChecking kompas articles in DB...")
existing = repo.get_existing_urls(source_id="kompas_balikpapan", limit=10)
print(f"Found {len(existing)} kompas articles")
for url in list(existing)[:5]:
    print(f"  - {url[:70]}...")
