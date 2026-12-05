FROM python:3.14-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY sync.py review_models.py ai_review.py drafting.py extract_text.py api.py REVIEW_RULES.md ./
RUN mkdir /data && chown 10001:10001 /data
USER 10001:10001
ENV DATA_DIR=/data PYTHONUNBUFFERED=1
EXPOSE 8000
CMD ["uvicorn", "api:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--no-access-log"]
