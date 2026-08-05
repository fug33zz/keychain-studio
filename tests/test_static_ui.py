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
