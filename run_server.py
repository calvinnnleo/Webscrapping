"""
Run script for the backend server.
"""

import os
import sys
from pathlib import Path

# Set up paths
ROOT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = ROOT_DIR / "backend"
SCRAPER_DIR = ROOT_DIR / "scraper"

# Add to Python path
sys.path.insert(0, str(SCRAPER_DIR))
sys.path.insert(0, str(BACKEND_DIR))

<<<<<<< HEAD
# Load .env
try:
    from dotenv import load_dotenv
    load_dotenv(BACKEND_DIR / ".env")
except ImportError:
    pass

=======
>>>>>>> origin/calvin
# Set default env vars
if not os.getenv("DATABASE_URL"):
    print("ERROR: DATABASE_URL not set!")
    print("Copy backend/.env.example to backend/.env and fill in values.")
    sys.exit(1)

# Run server
if __name__ == "__main__":
    import uvicorn
    
    print(f"Root dir: {ROOT_DIR}")
    print(f"Backend dir: {BACKEND_DIR}")
    print(f"Scraper dir: {SCRAPER_DIR}")
    print(f"DATABASE_URL: {os.getenv('DATABASE_URL')}")
    print()
    print("Starting server at http://localhost:8000")
    print("API docs at http://localhost:8000/docs")
    print()
    
    os.chdir(str(BACKEND_DIR))
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        reload_dirs=[str(BACKEND_DIR)],
    )
