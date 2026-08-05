import base64

from app.auth import credentials_valid


def basic(username: str, password: str) -> str:
    encoded = base64.b64encode(f"{username}:{password}".encode()).decode()
    return f"Basic {encoded}"


def test_password_protection_accepts_only_exact_credentials() -> None:
    assert credentials_valid(basic("studio", "correct-password"), "studio", "correct-password")
    assert not credentials_valid(basic("studio", "wrong"), "studio", "correct-password")
    assert not credentials_valid(basic("other", "correct-password"), "studio", "correct-password")
    assert not credentials_valid(None, "studio", "correct-password")


def test_empty_password_disables_auth_for_local_development() -> None:
    assert credentials_valid(None, "studio", "")
