"""Run against a live local server: python scripts/smoke_test.py."""

from __future__ import annotations

import json
import urllib.request


def main() -> None:
    with urllib.request.urlopen("http://127.0.0.1:8765/api/health", timeout=5) as response:
        payload = json.load(response)
    if payload != {"status": "ok"}:
        raise SystemExit(f"Unexpected health response: {payload}")
    print("Keychain Studio API smoke test passed.")


if __name__ == "__main__":
    main()
