import os
import time

from app.engine import cleanup_expired_projects


def test_cleanup_removes_only_expired_project_directories(tmp_path) -> None:
    old_project = tmp_path / "old-project"
    current_project = tmp_path / "current-project"
    old_project.mkdir()
    current_project.mkdir()
    marker = tmp_path / "keep.txt"
    marker.write_text("keep", encoding="utf-8")
    now = time.time()
    os.utime(old_project, (now - 13 * 3600, now - 13 * 3600))

    assert cleanup_expired_projects(tmp_path, ttl_hours=12, now=now) == 1
    assert not old_project.exists()
    assert current_project.exists()
    assert marker.exists()
