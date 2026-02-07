# Debug: Test link extraction dari balikpapan.kompas.com
import httpx
from bs4 import BeautifulSoup
import re

entry_url = "https://balikpapan.kompas.com/"

# Fetch
print(f"Fetching: {entry_url}")
r = httpx.get(
    entry_url,
    headers={
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    },
    timeout=30,
)
print(f"Status: {r.status_code}")
print(f"Content length: {len(r.text)} chars")

soup = BeautifulSoup(r.text, "html.parser")

# Test selector a.article-link
links_v1 = soup.select("a.article-link")
print(f"\nSelector 'a.article-link': {len(links_v1)} links found")

# Coba alternatif selector
links_v2 = soup.select(".articleItem a")
print(f"Selector '.articleItem a': {len(links_v2)} links found")

links_v3 = soup.select('a[href*="/read/"]')
print(f"Selector 'a[href*=\"/read/\"]': {len(links_v3)} links found")

# Show first 5 links dari setiap selector
if links_v1:
    print("\n--- a.article-link ---")
    for link in links_v1[:5]:
        print(f"  {link.get('href', 'NO HREF')[:70]}")

if not links_v1 and links_v3:
    print("\n--- a[href*='/read/'] ---")
    for link in links_v3[:5]:
        print(f"  {link.get('href', 'NO HREF')[:70]}")

# Check regex
url_pattern = r"^https?://(?:[a-z]+\.)?kompas\.com/(?:[a-z-]+/)?read/\d{4}/\d{2}/\d{2}/"
test_url = "https://regional.kompas.com/read/2024/01/24/16130541/kasus-kematian"
print(f"\nRegex test on '{test_url[:50]}...': {bool(re.match(url_pattern, test_url))}")
