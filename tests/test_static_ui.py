from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def test_upload_page_contains_pre_analysis_preview() -> None:
    html = (ROOT / "static/index.html").read_text(encoding="utf-8")
    javascript = (ROOT / "static/app.js").read_text(encoding="utf-8")
    assert 'id="upload-preview"' in html
    assert 'id="upload-preview-image"' in html
    assert 'id="upload-filename"' in html
    assert 'fileInput.addEventListener("change"' in javascript
    assert "showSelectedFile(fileInput.files[0])" in javascript
    assert 'id="edge-border"' in html
    assert "the same backing-colour perimeter wrap" in javascript


def test_browser_engine_is_the_standalone_runtime() -> None:
    html = (ROOT / "static/index.html").read_text(encoding="utf-8")
    javascript = (ROOT / "static/app.js").read_text(encoding="utf-8")
    worker = (ROOT / "static/browser-engine.worker.js").read_text(encoding="utf-8")
    assert 'fetch("/api/analyse"' not in javascript
    assert '/api/projects/' not in javascript
    assert 'new URL("./browser-engine.worker.js?v=analysis-2", import.meta.url)' in javascript
    assert 'browserBuild = "vector-4"' in javascript
    assert 'new URL(`./browser-export.worker.js?v=${browserBuild}`, import.meta.url)' in javascript
    assert "exporter.create3mf" in javascript
    assert 'src="./app.js?v=v2-tools-5"' in html
    assert 'href="./styles.css"' in html
    assert "is not uploaded" in html
    assert "createImageBitmap(file)" in worker
    assert "OffscreenCanvas" in worker
    assert "foregroundMask" in worker
    assert "isolateArtwork" in worker
    assert "fillEnclosedBackground" in worker
    assert "group.pixels.length <= primary.pixels.length * 0.2" in worker
    assert "quantize" in worker
    export_worker = (ROOT / "frontend/browser-export.worker.js").read_text(encoding="utf-8")
    assert "meshGrid" in export_worker
    assert "Diagonally touching raster islands" in export_worker
    assert "componentCount" in export_worker
    assert 'name: "3D/3dmodel.model"' in export_worker
    assert "crc32" in export_worker
    assert "traceLabelContours" in export_worker
    assert "new CrossSection" in export_worker
    assert "const activePalette = settings.palette.filter" in export_worker
    assert ".simplify(0.12)" in export_worker


def test_language_picker_supports_four_persistent_languages() -> None:
    html = (ROOT / "static/index.html").read_text(encoding="utf-8")
    javascript = (ROOT / "static/app.js").read_text(encoding="utf-8")
    styles = (ROOT / "static/styles.css").read_text(encoding="utf-8")
    assert 'id="language-select"' in html
    for language in ("en", "es", "fr", "de"):
        assert f'<option value="{language}">' in html
        assert f"  {language}: {{" in javascript
    assert 'localStorage.getItem("keychain-language")' in javascript
    assert 'localStorage.setItem("keychain-language", currentLanguage)' in javascript
    assert 'document.documentElement.lang = currentLanguage' in javascript
    assert 'data-i18n="heroTitle"' in html
    assert ".language-picker" in styles


def test_v2_mask_editor_has_compact_history_and_export_integration() -> None:
    html = (ROOT / "static/index.html").read_text(encoding="utf-8")
    javascript = (ROOT / "static/app.js").read_text(encoding="utf-8")
    assert 'id="mask-remove"' in html
    assert 'id="mask-restore"' in html
    assert 'id="recolour-brush"' in html
    assert 'id="recolour-target"' in html
    assert 'id="recolour-swatch"' in html
    assert 'id="fill-tool"' in html
    assert 'id="mask-off"' in html
    assert 'id="undo-button"' in html
    assert 'id="redo-button"' in html
    assert 'id="reset-edits"' in html
    assert "originalLabelPixels: null" in javascript
    assert "changes: new Map()" in javascript
    assert "if (state.undoStack.length > 50)" in javascript
    assert 'state.labelPixels[offset] = next' in javascript
    assert 'Number($("#recolour-target").value)' in javascript
    assert "function fillRegion(point)" in javascript
    assert "state.activeTool === \"fill\"" in javascript
    assert 'canvas.style.cursor = state.activeTool === "lug" ? "grab" : "none"' in javascript
    assert 'if (!state.draggingLug) {\n    drawPreview();' in javascript
    assert 'action.pixels.forEach' in javascript
    assert "exportInBrowser(state.labelPixels" in javascript
    assert 'event.key.toLowerCase() !== "z"' in javascript
    assert "function resetEdits()" in javascript
    assert "function addFilament()" in javascript
    assert "function removeFilament(id)" in javascript
    assert "paletteBefore" in javascript
    assert "const setDisabled" in javascript
    assert 'state.originalLabelPixels[offset]' in javascript
