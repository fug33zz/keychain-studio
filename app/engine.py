from __future__ import annotations

import io
import json
import shutil
import time
import zipfile
from collections import Counter
from pathlib import Path

import cv2
import manifold3d
import numpy as np
import shapely
import trimesh
from PIL import Image
from shapely.geometry import GeometryCollection, LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import nearest_points, unary_union

from .models import ExportSettings


MAX_IMAGE_SIDE = 900


def rgb_hex(rgb: np.ndarray | tuple[int, int, int]) -> str:
    return "#%02X%02X%02X" % tuple(int(value) for value in rgb)


def hex_rgb(value: str) -> tuple[int, int, int]:
    value = value.lstrip("#")
    return tuple(int(value[index : index + 2], 16) for index in (0, 2, 4))


def decode_image(payload: bytes, max_image_pixels: int = 25_000_000) -> np.ndarray:
    try:
        source = Image.open(io.BytesIO(payload))
        if source.width * source.height > max_image_pixels:
            raise ValueError(f"Image dimensions exceed the {max_image_pixels:,}-pixel safety limit")
        image = source.convert("RGBA")
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError("The uploaded file is not a readable PNG, JPEG, or WebP image") from exc
    image.thumbnail((MAX_IMAGE_SIDE, MAX_IMAGE_SIDE), Image.Resampling.LANCZOS)
    return np.array(image)


def foreground_mask(rgba: np.ndarray) -> np.ndarray:
    alpha = rgba[..., 3]
    if np.any(alpha < 250):
        return alpha > 16
    rgb = rgba[..., :3].astype(np.float32)
    corners = np.vstack(
        [rgb[:12, :12].reshape(-1, 3), rgb[:12, -12:].reshape(-1, 3), rgb[-12:, :12].reshape(-1, 3), rgb[-12:, -12:].reshape(-1, 3)]
    )
    background_colour = np.median(corners, axis=0)
    distance = np.linalg.norm(rgb - background_colour, axis=2)
    candidate = (distance < 38).astype(np.uint8)
    count, labels, _, _ = cv2.connectedComponentsWithStats(candidate, 8)
    border_ids = set(labels[0]) | set(labels[-1]) | set(labels[:, 0]) | set(labels[:, -1])
    background = np.zeros(candidate.shape, dtype=bool)
    for label_id in border_ids:
        if 0 < label_id < count:
            background |= labels == label_id
    foreground = ~background
    count, labels, stats, _ = cv2.connectedComponentsWithStats(foreground.astype(np.uint8), 8)
    if count <= 1:
        raise ValueError("No foreground artwork could be separated from the background")
    areas = stats[1:, cv2.CC_STAT_AREA]
    meaningful = {index + 1 for index, area in enumerate(areas) if area >= max(20, int(areas.max() * 0.0005))}
    return np.isin(labels, list(meaningful))


def crop_to_foreground(rgba: np.ndarray, mask: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    ys, xs = np.nonzero(mask)
    if not len(xs):
        raise ValueError("The artwork silhouette is empty")
    pad = 4
    x0, x1 = max(0, int(xs.min()) - pad), min(mask.shape[1], int(xs.max()) + pad + 1)
    y0, y1 = max(0, int(ys.min()) - pad), min(mask.shape[0], int(ys.max()) + pad + 1)
    return rgba[y0:y1, x0:x1], mask[y0:y1, x0:x1]


def quantize(rgba: np.ndarray, mask: np.ndarray, colour_count: int) -> tuple[np.ndarray, list[dict]]:
    pixels = rgba[..., :3][mask].astype(np.float32)
    if len(pixels) < colour_count:
        raise ValueError("The foreground contains too few pixels for the requested palette")
    cv2.setRNGSeed(20260805)
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 60, 0.25)
    _, assignments, centres = cv2.kmeans(pixels, colour_count, None, criteria, 8, cv2.KMEANS_PP_CENTERS)
    counts = np.bincount(assignments.ravel(), minlength=colour_count)
    order = np.argsort(-counts)
    remap = np.zeros(colour_count, dtype=np.uint8)
    for new_id, old_id in enumerate(order, start=1):
        remap[old_id] = new_id
    labels = np.zeros(mask.shape, dtype=np.uint8)
    labels[mask] = remap[assignments.ravel()]
    palette = []
    for new_id, old_id in enumerate(order, start=1):
        colour = np.clip(np.rint(centres[old_id]), 0, 255).astype(np.uint8)
        palette.append(
            {
                "id": new_id,
                "name": f"Colour {new_id}",
                "hex": rgb_hex(colour),
                "area_percent": round(100.0 * int(counts[old_id]) / len(pixels), 2),
            }
        )
    return labels, palette


def render_labels(labels: np.ndarray, palette: list[dict]) -> np.ndarray:
    rgba = np.zeros((*labels.shape, 4), dtype=np.uint8)
    for item in palette:
        selected = labels == int(item["id"])
        rgba[selected, :3] = hex_rgb(item["hex"])
        rgba[selected, 3] = 255
    return rgba


def analyse_image(payload: bytes, colour_count: int, project_dir: Path, max_image_pixels: int = 25_000_000) -> dict:
    rgba = decode_image(payload, max_image_pixels=max_image_pixels)
    mask = foreground_mask(rgba)
    rgba, mask = crop_to_foreground(rgba, mask)
    labels, palette = quantize(rgba, mask, colour_count)
    project_dir.mkdir(parents=True, exist_ok=False)
    Image.fromarray(rgba, "RGBA").save(project_dir / "source.png")
    Image.fromarray(labels, "L").save(project_dir / "labels.png")
    Image.fromarray(render_labels(labels, palette), "RGBA").save(project_dir / "preview.png")
    darkest = min(palette, key=lambda item: sum(hex_rgb(item["hex"])))
    metadata = {
        "width_px": int(labels.shape[1]),
        "height_px": int(labels.shape[0]),
        "palette": palette,
        "lug_colour_id": int(darkest["id"]),
    }
    (project_dir / "project.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return metadata


def cleanup_expired_projects(data_root: Path, ttl_hours: int, now: float | None = None) -> int:
    """Remove expired UUID project directories from the configured runtime root."""
    if ttl_hours <= 0 or not data_root.is_dir():
        return 0
    cutoff = (time.time() if now is None else now) - ttl_hours * 3600
    removed = 0
    resolved_root = data_root.resolve()
    for candidate in data_root.iterdir():
        if not candidate.is_dir():
            continue
        resolved = candidate.resolve()
        if resolved.parent != resolved_root or candidate.stat().st_mtime >= cutoff:
            continue
        shutil.rmtree(candidate)
        removed += 1
    return removed


def row_run_geometry(mask: np.ndarray, mm_per_px: float):
    rectangles = []
    height = mask.shape[0]
    for row in range(height):
        padded = np.pad(mask[row].astype(np.int8), (1, 1))
        starts = np.flatnonzero(np.diff(padded) == 1)
        ends = np.flatnonzero(np.diff(padded) == -1)
        y0, y1 = (height - row - 1) * mm_per_px, (height - row) * mm_per_px
        rectangles.extend(box(a * mm_per_px, y0, b * mm_per_px, y1) for a, b in zip(starts, ends))
    return unary_union(rectangles) if rectangles else Polygon()


def polygon_parts(geometry):
    if isinstance(geometry, Polygon):
        if not geometry.is_empty:
            yield geometry
    elif isinstance(geometry, (MultiPolygon, GeometryCollection)):
        for part in geometry.geoms:
            yield from polygon_parts(part)


def extrude(geometry, height: float, z0: float = 0.0) -> trimesh.Trimesh:
    contours = []
    for part in polygon_parts(geometry):
        contours.append(np.asarray(part.exterior.coords[:-1], dtype=np.float64))
        contours.extend(np.asarray(ring.coords[:-1], dtype=np.float64) for ring in part.interiors)
    if not contours:
        raise ValueError("A generated colour region is empty")
    section = manifold3d.CrossSection(contours, fillrule=manifold3d.FillRule.EvenOdd)
    native = section.extrude(height).to_mesh()
    mesh = trimesh.Trimesh(native.vert_properties[:, :3], native.tri_verts, process=False)
    if z0:
        mesh.apply_translation((0, 0, z0))
    return mesh


def apply_edge_rim(coverage: dict[int, object], rim_colour_id: int, width_mm: float) -> tuple[dict[int, object], object]:
    """Reserve a full-depth front perimeter rim for the backing colour."""
    if rim_colour_id not in coverage:
        raise ValueError("The selected edge colour is not present in the palette")
    character = unary_union(list(coverage.values()))
    inset = character.buffer(-width_mm, join_style="round")
    edge_rim = character if inset.is_empty else character.difference(inset)
    adjusted = {}
    for label_id, geometry in coverage.items():
        adjusted[label_id] = geometry.difference(edge_rim)
    adjusted[rim_colour_id] = unary_union([adjusted[rim_colour_id], edge_rim])
    return adjusted, edge_rim


def create_export(project_dir: Path, settings: ExportSettings) -> tuple[Path, dict]:
    labels = np.array(Image.open(project_dir / "labels.png"))
    ids = [item.id for item in settings.palette]
    if set(int(value) for value in np.unique(labels) if value) != set(ids):
        raise ValueError("Palette IDs do not match the analysed label map")
    mm_per_px = settings.target_height_mm / labels.shape[0]
    raw = [row_run_geometry(labels == label_id, mm_per_px) for label_id in ids]
    simplified = shapely.coverage_simplify(np.array(raw, dtype=object), tolerance=0.18, simplify_boundary=True)
    coverage = {label_id: shapely.make_valid(shape) for label_id, shape in zip(ids, simplified)}
    character = unary_union(list(coverage.values()))
    coverage, edge_rim = apply_edge_rim(coverage, settings.lug_colour_id, settings.edge_border_mm)
    hole_radius = settings.hole_diameter_mm / 2
    outer_radius = hole_radius + settings.lug_wall_mm
    cx = settings.lug_x * labels.shape[1] * mm_per_px
    cy = (1.0 - settings.lug_y) * labels.shape[0] * mm_per_px
    boss = Point(cx, cy).buffer(outer_radius, quad_segs=96)
    hole = Point(cx, cy).buffer(hole_radius, quad_segs=96)
    nearest = nearest_points(boss.centroid, character.boundary)[1]
    bridge = LineString([(cx, cy), (nearest.x, nearest.y)]).buffer(max(3.4, outer_radius * 0.62), cap_style="round")
    complete = unary_union([character, boss, bridge])
    if not hole.within(complete):
        raise ValueError("The keyring hole is not enclosed by the generated lug")
    extension = unary_union([boss, bridge]).difference(character)
    for label_id in coverage:
        coverage[label_id] = coverage[label_id].difference(hole)
    coverage[settings.lug_colour_id] = unary_union([coverage[settings.lug_colour_id], extension]).difference(hole)
    printable = complete.difference(hole)

    export_dir = project_dir / "export"
    if export_dir.exists():
        shutil.rmtree(export_dir)
    export_dir.mkdir()
    meshes: dict[str, trimesh.Trimesh] = {}
    colour_lookup = {item.id: item for item in settings.palette}
    for label_id, geometry in coverage.items():
        name = f"BODY_COLOUR_{label_id:02d}"
        mesh = extrude(geometry, settings.artwork_thickness_mm)
        mesh.export(export_dir / f"{name}.stl")
        meshes[name] = mesh
    backing_main = extrude(printable, settings.backing_thickness_mm, settings.artwork_thickness_mm)
    normal_total = settings.artwork_thickness_mm + settings.backing_thickness_mm
    if settings.lug_thickness_mm > normal_total:
        extra = extrude(boss.difference(hole), settings.lug_thickness_mm - normal_total, normal_total)
        backing = trimesh.boolean.union([backing_main, extra], engine="manifold")
    else:
        backing = backing_main
    backing.export(export_dir / "BODY_BACKING.stl")
    meshes["BODY_BACKING"] = backing

    scene = trimesh.Scene()
    for label_id in ids:
        name = f"BODY_COLOUR_{label_id:02d}"
        mesh = meshes[name].copy()
        mesh.visual.face_colors = [*hex_rgb(colour_lookup[label_id].hex), 255]
        scene.add_geometry(mesh, node_name=name, geom_name=name)
    rear = backing.copy()
    rear.visual.face_colors = [*hex_rgb(settings.backing_hex), 255]
    scene.add_geometry(rear, node_name="BODY_BACKING", geom_name="BODY_BACKING")
    scene.export(export_dir / "KEYCHAIN_FACE_DOWN.3mf", file_type="3mf")

    overlaps = sum(
        coverage[first].intersection(coverage[second]).area
        for index, first in enumerate(ids)
        for second in ids[index + 1 :]
    )
    union = unary_union(list(coverage.values()))
    gap = printable.symmetric_difference(union).area
    summary = {
        "body_count": len(meshes),
        "colour_count": len(ids),
        "overall_width_mm": round(complete.bounds[2] - complete.bounds[0], 3),
        "overall_height_mm": round(complete.bounds[3] - complete.bounds[1], 3),
        "normal_thickness_mm": round(normal_total, 3),
        "lug_thickness_mm": settings.lug_thickness_mm,
        "hole_diameter_mm": settings.hole_diameter_mm,
        "edge_border_mm": settings.edge_border_mm,
        "edge_border_colour_id": settings.lug_colour_id,
        "overlap_area_mm2": round(overlaps, 7),
        "gap_area_mm2": round(gap, 7),
        "watertight": all(mesh.is_watertight for mesh in meshes.values()),
    }
    (export_dir / "validation.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    if overlaps > 1e-5 or gap > 1e-4 or not summary["watertight"]:
        raise ValueError(f"Generated geometry failed validation: {summary}")

    archive_path = project_dir / "keychain_export.zip"
    with zipfile.ZipFile(archive_path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for file in export_dir.iterdir():
            archive.write(file, file.name)
    return archive_path, summary
