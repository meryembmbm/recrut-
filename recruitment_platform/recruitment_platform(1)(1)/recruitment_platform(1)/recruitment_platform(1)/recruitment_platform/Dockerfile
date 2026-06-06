FROM python:3.11-slim

WORKDIR /app

# Dépendances système (pour psycopg2, spaCy)
RUN apt-get update && apt-get install -y \
    gcc \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Dépendances Python
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Modèle spaCy français
RUN python -m spacy download fr_core_news_sm

# Code source
COPY . .

# Créer le dossier uploads
RUN mkdir -p uploads/reports

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
