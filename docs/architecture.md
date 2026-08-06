# Architecture

## Objective

Keychain Studio converts user-supplied flat artwork into aligned, face-down, multibody keychain assets. The system is designed around an approval workflow rather than assuming arbitrary artwork can be converted perfectly without human review.

## Current system boundary

```text
Browser UI
  ├─ upload and configuration
  ├─ palette editor
  ├─ draggable lug placement
  └─ preview and export
          │ HTTP/JSON
FastAPI application
  ├─ upload validation
  ├─ project lifecycle
  ├─ image analysis
  └─ export orchestration
          │
Geometry engine
  ├─ background separation
  ├─ deterministic colour quantisation
  ├─ shared-boundary polygon coverage
  ├─ lug/backing construction
  ├─ manifold mesh generation
  └─ STL/3MF validation and packaging
          │
Local runtime storage (`data/`, never committed)
```

## Browser-only migration

ADR 0003 supersedes the hosted Python scale path. The Python system remains the manufacturing reference while equivalent browser workers are validated. Open `/?engine=browser` during development to exercise local analysis and prototype 3MF export; the normal route continues to use the reference API until mesh, dimensional, slicer, and physical-print parity are established.

The browser exporter traces full-resolution region boundaries directly into vector contours, processes them with Manifold WASM cross-sections, applies robust offsets and booleans, simplifies contours at a 0.12 mm physical tolerance, and extrudes manifold solids. It produces separate colour, backing, and lug-reinforcement objects in one 3MF package.

## Module responsibilities

- `app/main.py`: HTTP endpoints and transport-level validation only.
- `app/models.py`: versioned request/response contracts.
- `app/engine.py`: deterministic image and manufacturing geometry operations.
- `static/`: browser application with no build-time dependency.
- `tests/`: API, engine, export, and regression tests.
- `docs/adr/`: decisions that should remain understandable as the project evolves.

The API must not contain geometry algorithms. The geometry engine must not depend on FastAPI request objects. This makes it possible to add a job queue, CLI, desktop shell, or alternative API later.

## Data lifecycle

Each upload receives a UUID project directory under `data/`. It contains normalized input, label data, metadata, previews, and exports. Paths are constructed server-side from validated UUIDs; user filenames are never used as filesystem paths.

Private staging uses HTTP Basic authentication supplied through environment variables. `/api/health` remains unauthenticated for platform health checks. Runtime files use ephemeral storage and opportunistic TTL cleanup on new uploads.

The MVP stores projects locally. A hosted version must add expiry, deletion, quotas, object storage, malware/content controls, and a privacy policy before accepting customer artwork.

## Geometry contract

- The visible multicolour face begins at `Z = 0`.
- Front bodies occupy the artwork thickness.
- The backing begins behind the artwork.
- The lug hole passes through all layers.
- Colour bodies form a non-overlapping planar coverage.
- A configurable front perimeter rim uses the backing/lug filament so the exterior sidewall has one consistent colour.
- Exports fail when bodies are empty, non-watertight, overlapping, or incomplete.
- A standards-based 3MF plus aligned STL fallback is produced.

## Scale path

The synchronous local MVP is intentionally modular. A hosted deployment can replace local project execution with queued workers without changing the browser contract:

```text
API → job queue → geometry workers → object storage → signed download
```

Database persistence, authentication, billing, and collaboration belong outside the geometry engine.
