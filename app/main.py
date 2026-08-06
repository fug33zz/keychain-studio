from __future__ import annotations

import uuid
from collections.abc import Callable

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from starlette.requests import Request
from fastapi.staticfiles import StaticFiles

from .auth import credentials_valid
from .config import load_settings
from .engine import analyse_image, cleanup_expired_projects, create_export
from .models import ExportSettings


settings = load_settings()
settings.data_root.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="Keychain Studio", version="0.1.0")


@app.middleware("http")
async def staging_authentication(request: Request, call_next: Callable) -> Response:
    if request.url.path == "/api/health" or credentials_valid(
        request.headers.get("authorization"), settings.access_username, settings.access_password
    ):
        response = await call_next(request)
        if request.url.path == "/" or request.url.path.endswith((".html", ".js", ".css")):
            response.headers["Cache-Control"] = "no-store, max-age=0"
            response.headers["Pragma"] = "no-cache"
        return response
    return JSONResponse(
        status_code=401,
        content={"detail": "Authentication required"},
        headers={"WWW-Authenticate": 'Basic realm="Keychain Studio staging", charset="UTF-8"'},
    )


def project_path(project_id: str) -> Path:
    try:
        parsed = uuid.UUID(project_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="Project not found") from exc
    path = settings.data_root / str(parsed)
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
    if len(payload) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail="Image exceeds the configured upload limit")
    project_id = str(uuid.uuid4())
    path = settings.data_root / project_id
    try:
        cleanup_expired_projects(settings.data_root, settings.project_ttl_hours)
        metadata = analyse_image(payload, colour_count, path, max_image_pixels=settings.max_image_pixels)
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


app.mount("/", StaticFiles(directory=settings.static_root, html=True), name="static")
