FROM python:3.10-slim

# Install system dependencies needed for database drivers and geo-processing libraries
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Cloud Run dynamically injects $PORT (default 8080). Do NOT hardcode to 8000.
ENV PORT=8080
EXPOSE 8080

# Production: no --reload, 2 workers for concurrency
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8080} --workers 2"]
