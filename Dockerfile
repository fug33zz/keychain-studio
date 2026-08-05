FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    KEYCHAIN_DATA_DIR=/tmp/keychain-data

WORKDIR /app

RUN groupadd --system keychain && useradd --system --gid keychain --create-home keychain

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY static ./static
COPY scripts ./scripts

RUN mkdir -p /tmp/keychain-data && chown -R keychain:keychain /app /tmp/keychain-data
USER keychain

EXPOSE 10000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-10000} --workers 1 --proxy-headers"]
