# Current project state

Last updated: 2026-08-13

## Resume here

The validated production baseline is V1 at tag `v1.0.0` and commit `07a47ee`. It is deployed at <https://fug33zz.github.io/keychain-studio/>. Do not develop new features directly on that tag or overwrite it.

Active development is V2 on branch `agent/v2-artwork-tools`. Its goal is to add browser-local artwork correction tools while preserving the validated geometry/export behavior from V1. The current toolkit includes compact history, background remove/restore, recolouring, connected-region fill, a visible brush footprint and target-colour preview, editable 2–8 filament palettes, and undoable reset.

## Confirmed decisions

- The public product is a static browser application.
- Artwork analysis runs in `static/browser-engine.worker.js`.
- vector/mesh construction and 3MF packaging originate in `frontend/browser-export.worker.js` and are bundled with `manifold-3d`.
- Customer artwork stays on the user's device.
- There are no accounts, persistent projects, application server, database, or Python runtime in production.
- The Python app remains a local reference implementation and regression oracle only.
- GitHub Pages deploys `dist/` from `main` through `.github/workflows/pages.yml`.
- Production should remain on V1 until the complete V2 validation checklist passes.

## V2 implementation order

1. Validate the implemented history, adjustable brushes, recolouring, and reset in a hosted browser preview.
2. Add preserve/delete controls for connected islands.
3. Add a thin-feature diagnostic overlay and constrained repair.
4. Add browser-level interaction fixtures for edit operations.
5. Run the full release checklist in `VERSIONING.md` before promoting V2.

The first engineering toolkit is complete. It records only changed label pixels per stroke, caps history at 50 actions, restores from the untouched analysed label map, supports assignment to any chosen palette label, and passes the edited map directly to preview and export without altering manufacturing geometry code.

## Local commands

From `web_app/`:

```powershell
npm ci
npm run check:browser
..\.venv\Scripts\python.exe -m pytest tests
npm run build:browser
```

The deployable static output is `dist/`. It is generated and ignored by Git.

## Important files

- `static/index.html`: browser interface structure.
- `static/app.js`: current editor/controller state and export orchestration.
- `static/browser-engine.worker.js`: background extraction and palette quantization.
- `frontend/browser-export.worker.js`: geometry, mesh, and 3MF generation source.
- `vite.config.js`: browser exporter bundle and static output configuration.
- `tests/test_static_ui.py`: static browser contract tests.
- `tests/browser_worker_smoke.html`: manual browser worker/export smoke fixture.
- `docs/roadmap.md`: longer product roadmap.
- `VERSIONING.md`: release and branch policy.
- `CHANGELOG.md`: product release history.

## Known constraints

- Automatic background removal works best with transparency or a uniform background.
- Palette quantization is deterministic but not semantically aware.
- V1 has no manual correction tools.
- Generated 3MF files must still be inspected in a slicer before printing.
- Browser input and memory budgets remain intentionally bounded.
