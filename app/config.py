from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


APP_ROOT = Path(__file__).resolve().parents[1]


@dataclass(frozen=True)
class Settings:
    data_root: Path
    static_root: Path
    max_upload_bytes: int
    max_image_pixels: int
    project_ttl_hours: int
    access_username: str
    access_password: str


def load_settings() -> Settings:
    configured_data = Path(os.getenv("KEYCHAIN_DATA_DIR", str(APP_ROOT / "data")))
    if not configured_data.is_absolute():
        configured_data = (APP_ROOT / configured_data).resolve()
    max_upload_mb = int(os.getenv("KEYCHAIN_MAX_UPLOAD_MB", "15"))
    return Settings(
        data_root=configured_data,
        static_root=APP_ROOT / "static",
        max_upload_bytes=max_upload_mb * 1024 * 1024,
        max_image_pixels=int(os.getenv("KEYCHAIN_MAX_IMAGE_PIXELS", "25000000")),
        project_ttl_hours=int(os.getenv("KEYCHAIN_PROJECT_TTL_HOURS", "12")),
        access_username=os.getenv("KEYCHAIN_ACCESS_USERNAME", "studio"),
        access_password=os.getenv("KEYCHAIN_ACCESS_PASSWORD", ""),
    )
