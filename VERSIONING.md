# Versioning and release policy

Keychain Studio uses immutable release tags and a separate development branch for each major product generation.

## Rules

1. A validated release is tagged `vN.0.0` and never moved or rewritten.
2. `main` represents the currently published production website.
3. New major work starts from the preceding release tag on `agent/vN-description`.
4. Development branches do not deploy over production automatically.
5. A new version reaches `main` only after browser, slicer, and physical-output validation.
6. Each release must update `CHANGELOG.md`, `docs/current-state.md`, and the release checklist below.
7. Fixes to an old release branch forward into later versions; release tags themselves are never edited.

## Release checklist

- Run `npm run check:browser`.
- Run `..\.venv\Scripts\python.exe -m pytest tests` on Windows.
- Confirm the static bundle contains no runtime `/api/` calls.
- Test upload, analysis, palette editing, lug placement, and 3MF download in the hosted browser build.
- Inspect the 3MF in Bambu Studio and at least one independent slicer.
- Print and inspect a representative physical keychain.
- Update the changelog and current-state handoff.
- Merge the release branch to `main`.
- Tag the exact validated commit and publish a GitHub release.
- Verify the GitHub Pages deployment and core worker assets return HTTP 200.

## Established lines

| Version | Git reference | Status | Purpose |
|---|---|---|---|
| V1 | `v1.0.0` | Validated and released | Standalone browser analysis, editor, and multibody 3MF export |
| V2 | `agent/v2-artwork-tools` | Active development | User-guided artwork cleanup and correction tools |

Future versions should use the same pattern, for example `agent/v3-manufacturing-tools` and `v3.0.0`.
