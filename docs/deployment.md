# Deployment

## Current state

The Python application is the local manufacturing reference. `share_app.bat` can expose it temporarily through a Cloudflare Quick Tunnel for supervised testing, but that address depends on the local computer and is not a production deployment.

The permanent target recorded in ADR 0003 is a browser-only static application. Artwork analysis and 3MF generation remain on the user's device, eliminating application-server storage and per-export server compute.

## GitHub quality gates

Pull requests run three independent checks:

- `browser`: installs pinned Node dependencies, audits production packages, and rebuilds the browser exporter;
- `test`: runs the Python and UI regression suite;
- `container`: proves the reference Python application still builds reproducibly.

Keep `main` releasable and require these checks before merging when branch protection is enabled.

## Static-release prerequisites

Do not publish the browser route as the permanent product until it has:

1. dimensional and mesh parity fixtures against the Python reference;
2. slicer verification for Bambu Studio and at least one independent slicer;
3. physical print validation;
4. browser memory and input-complexity limits;
5. immutable, versioned assets and a documented rollback procedure.

After those gates pass, deploy only the static browser assets to a static host. The Python API, runtime `data/`, passwords, and customer artwork must not be included in that release.

## Legacy configuration

`Dockerfile` and `render.yaml` are retained only for reproducibility of the reference server. Render is no longer the planned permanent hosting path.
