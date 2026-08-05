# Contributing

## Development principles

- Keep manufacturing calculations deterministic.
- Keep HTTP concerns out of the geometry engine.
- Never silently discard a meaningful artwork region.
- Fail exports when validation fails.
- Add a regression test for every geometry or segmentation bug.
- Preserve customer privacy: fixtures must be synthetic or explicitly approved.

## Change workflow

1. Create a short feature branch from `main`.
2. Update or add an ADR when changing a structural decision.
3. Implement the smallest coherent change.
4. Run `python -m pytest` from this directory.
5. Start the server and run `python scripts/smoke_test.py`.
6. Inspect generated geometry in a slicer when export behavior changes.
7. Commit using a descriptive prefix such as `feat:`, `fix:`, `test:`, or `docs:`.

## Definition of done

- Tests pass.
- Input and error states are documented.
- Generated files and uploads remain ignored.
- Geometry changes have numerical validation.
- User-facing changes work at desktop and narrow viewport widths.
