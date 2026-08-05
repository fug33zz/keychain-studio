from pydantic import BaseModel, Field


class PaletteColour(BaseModel):
    id: int
    name: str
    hex: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")


class ExportSettings(BaseModel):
    palette: list[PaletteColour]
    target_height_mm: float = Field(default=62.0, ge=20.0, le=200.0)
    artwork_thickness_mm: float = Field(default=0.8, ge=0.2, le=3.0)
    backing_thickness_mm: float = Field(default=2.2, ge=0.6, le=8.0)
    lug_thickness_mm: float = Field(default=3.6, ge=1.0, le=10.0)
    hole_diameter_mm: float = Field(default=5.0, ge=2.0, le=15.0)
    lug_wall_mm: float = Field(default=3.0, ge=1.5, le=8.0)
    edge_border_mm: float = Field(default=0.8, ge=0.3, le=3.0)
    lug_x: float = Field(default=0.22, ge=-0.25, le=1.25)
    lug_y: float = Field(default=0.04, ge=-0.25, le=1.25)
    backing_hex: str = Field(default="#572A0C", pattern=r"^#[0-9A-Fa-f]{6}$")
    lug_colour_id: int
