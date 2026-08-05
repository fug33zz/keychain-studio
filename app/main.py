from __future__ import annotations

import json
import uuid
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .engine import analyse_image, create_export
from .models import ExportSettings


APP_ROOT = Path(__file__).resolve().parents[1]
DATA_ROOT = APP_ROOT / "data"
STATIC_ROOT = APP_ROOT / "static"
DATA_ROOT.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="Keychain Studio", version="0.1.0")


def project_path(project_id: str) -> Path:
    try:
        parsed = uuid.UUID(project_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="Project not found") from exc
    path = DATA_ROOT / str(parsed)
    if not path.is_dir():
        raise HTTPException(status_code=404, detail="Project not found")
    return path


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/api/analyse")
async def analyse(file: UploadFile = File(...), colour_count: int = Form(5)) -> dict:
    if not 2 <= colour_count <= 8:
        raise HTTPException(status_code=422, detail="Colour count must be between 2 and 8")
    payload = await file.read()
    if len(payload) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image must be 15 MB or smaller")
    project_id = str(uuid.uuid4())
    path = DATA_ROOT / project_id
    try:
        metadata = analyse_image(payload, colour_count, path)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {
        "project_id": project_id,
        **metadata,
        "source_url": f"/api/projects/{project_id}/source.png",
        "labels_url": f"/api/projects/{project_id}/labels.png",
        "preview_url": f"/api/projects/{project_id}/preview.png",
    }


@app.get("/api/projects/{project_id}/{filename}")
def project_file(project_id: str, filename: str) -> FileResponse:
    if filename not in {"source.png", "labels.png", "preview.png"}:
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(project_path(project_id) / filename)


@app.post("/api/projects/{project_id}/export")
def export_project(project_id: str, settings: ExportSettings) -> FileResponse:
    try:
        archive, _ = create_export(project_path(project_id), settings)
    except (ValueError, RuntimeError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return FileResponse(archive, media_type="application/zip", filename="keychain_export.zip")


app.mount("/", StaticFiles(directory=STATIC_ROOT, html=True), name="static")
