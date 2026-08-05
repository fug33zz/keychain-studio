import pytest
from pydantic import ValidationError

from app.models import ExportSettings, PaletteColour


def valid_settings() -> dict:
    return {
        "palette": [
            PaletteColour(id=1, name="Dark", hex="#43210F"),
            PaletteColour(id=2, name="Yellow", hex="#F4D66A"),
        ],
        "lug_colour_id": 1,
    }


def test_export_defaults_are_manufacturing_safe() -> None:
    settings = ExportSettings(**valid_settings())
    assert settings.artwork_thickness_mm == 0.8
    assert settings.backing_thickness_mm == 2.2
    assert settings.hole_diameter_mm == 5.0
    assert settings.lug_wall_mm == 3.0
    assert settings.edge_border_mm == 0.8


def test_invalid_colour_value_is_rejected() -> None:
    values = valid_settings()
    values["palette"] = [PaletteColour(id=1, name="Dark", hex="#43210F")]
    values["backing_hex"] = "brown"
    with pytest.raises(ValidationError):
        ExportSettings(**values)
