from __future__ import annotations

import base64
import secrets


def credentials_valid(authorization: str | None, expected_username: str, expected_password: str) -> bool:
    if not expected_password:
        return True
    if not authorization or not authorization.startswith("Basic "):
        return False
    try:
        decoded = base64.b64decode(authorization[6:], validate=True).decode("utf-8")
        username, password = decoded.split(":", 1)
    except (ValueError, UnicodeDecodeError):
        return False
    return secrets.compare_digest(username, expected_username) and secrets.compare_digest(password, expected_password)
