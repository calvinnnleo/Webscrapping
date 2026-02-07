# Debug: Full test pipeline discovery
import sys, os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "scraper"))

from config_loader import load_sources_config
from scraper.discovery import DiscoveryEngine

# Load config dengan path absolut
config_path = os.path.join(
    os.path.dirname(__file__), "scraper", "scraper", "config", "sources.yaml"
)
print(f"Config path: {config_path}")
print(f"Exists: {os.path.exists(config_path)}")

config = load_sources_config(config_path)
print(f"\nSources loaded: {len(config.sources)}")

for source in config.sources:
    print(f"\n=== Source: {source.name} ===")
    print(f"  Entry points: {source.entry_points}")
    print(
        f"  List selector: {source.list.html.extract_links.selector if source.list and source.list.html else 'N/A'}"
    )

    if source.id == "kompas_balikpapan":
        # Run discovery
        print("\nRunning discovery...")
        engine = DiscoveryEngine()
        result = engine.discover(source)
        print(f"  Result success: {result.success}")
        print(f"  URLs found: {len(result.urls)}")
        print(f"  Stats: {result.stats}")
        if result.urls:
            print(f"  First 3 URLs:")
            for url in list(result.urls)[:3]:
                print(f"    - {url.normalized_url[:60]}...")
        if result.error:
            print(f"  Error: {result.error}")
