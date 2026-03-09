# ================================
# Backend Dockerfile (FastAPI + Scraper)
# Build context: project root (.)
# ================================
FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Install system dependencies needed by psycopg2, lxml, playwright
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    libxml2-dev \
    libxslt1-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements first (for Docker layer caching)
COPY scraper/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir -r /tmp/requirements.txt

# Install Playwright browser (for JS-rendered pages)
RUN playwright install --with-deps chromium

# Copy backend code
COPY backend/ /app/backend/

# Copy scraper code
COPY scraper/ /app/scraper/

# Copy run_server.py
COPY run_server.py /app/run_server.py

# Copy .env.example as fallback
COPY backend/.env.example /app/backend/.env.example

# Set Python path so imports work
ENV PYTHONPATH="/app/scraper:/app/backend:${PYTHONPATH}"
ENV PYTHONUNBUFFERED=1

# Expose port
EXPOSE 8000

# Run the FastAPI server
CMD ["python", "-m", "uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000"]
