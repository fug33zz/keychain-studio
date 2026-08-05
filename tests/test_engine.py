from io import BytesIO

from PIL import Image, ImageDraw

import numpy as np
from shapely.geometry import box
from shapely.ops import unary_union

from app.engine import analyse_image, apply_edge_rim, create_export
from app.models import ExportSettings, PaletteColour


def transparent_artwork() -> bytes:
    image = Image.new("RGBA", (160, 180), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.ellipse((20, 20, 140, 165), fill="#F6D96F", outline="#4A2510", width=14)
    draw.rectangle((55, 92, 120, 130), fill="#57C5D0", outline="#4A2510", width=8)
    stream = BytesIO()
    image.save(stream, "PNG")
    return stream.getvalue()


def test_engine_exports_valid_multibody_package(tmp_path) -> None:
    project = tmp_path / "project"
    metadata = analyse_image(transparent_artwork(), 3, project)
    settings = ExportSettings(
        palette=[PaletteColour(id=item["id"], name=item["name"], hex=item["hex"]) for item in metadata["palette"]],
        target_height_mm=55,
        artwork_thickness_mm=0.8,
        backing_thickness_mm=2.2,
        lug_thickness_mm=3.6,
        hole_diameter_mm=5,
        lug_wall_mm=3,
        lug_x=0.22,
        lug_y=0.03,
        backing_hex="#4A2510",
        lug_colour_id=metadata["lug_colour_id"],
    )
    archive, summary = create_export(project, settings)
    assert archive.is_file()
    assert summary["watertight"] is True
    assert summary["overlap_area_mm2"] == 0
    assert summary["gap_area_mm2"] == 0
    assert (project / "export/KEYCHAIN_FACE_DOWN.3mf").is_file()


def test_edge_rim_prevents_other_colours_reaching_the_exterior() -> None:
    coverage = {
        1: box(0, 0, 5, 10),
        2: box(5, 0, 10, 10),
    }
    adjusted, rim = apply_edge_rim(coverage, rim_colour_id=1, width_mm=1.0)
    character = unary_union(list(coverage.values()))
    exterior_band = character.difference(character.buffer(-0.99))
    assert adjusted[2].intersection(exterior_band).area < 1e-8
    assert abs(unary_union(list(adjusted.values())).area - character.area) < 1e-8
    assert rim.area > 0
