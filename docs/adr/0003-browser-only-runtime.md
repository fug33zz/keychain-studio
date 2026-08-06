# ADR 0003: Migrate the product runtime into the browser

- Status: Accepted
- Date: 2026-08-05

## Context

The Python MVP proved the workflow, but permanent container hosting either requires payment credentials or introduces unsuitable free-tier restrictions. Image analysis and geometry generation are CPU-bound and operate on a single user's private artwork.

## Decision

Move analysis and manufacturing export into browser Web Workers, then deploy the UI as static files. Keep the Python engine as a reference implementation until browser exports pass parity and physical-print checks. Migrate incrementally: browser analysis first, browser mesh and 3MF generation second, and static deployment only after validation.

## Consequences

- Uploaded artwork remains on the user's device.
- Hosting has no application server, runtime storage, or per-export compute cost.
- Heavy work must run outside the main UI thread.
- Browser memory limits require explicit image and geometry budgets.
- Geometry algorithms and 3MF packaging need browser-native implementations and regression fixtures.
- The Python API remains available during migration but is not part of the final hosted runtime.
