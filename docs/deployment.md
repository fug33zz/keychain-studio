# Deployment

## Current state

The browser-only application is now the default runtime. Artwork analysis and 3MF generation remain on the user's device, eliminating application-server storage and per-export server compute. The Python application is retained only as a manufacturing reference and is not part of the static deployment.

## Build and deploy

From `web_app/`, run:

```powershell
npm ci
npm run build:browser
```

The complete deployable website is written to `dist/`. No Python process, API, container, database, environment variables, or persistent storage are required.

For Cloudflare Pages, connect the repository and use:

- Root directory: `web_app`
- Build command: `npm run build:browser`
- Build output directory: `dist`
- Node version: 22 or newer

The same `dist/` directory can be deployed to Netlify, GitHub Pages, or another static host. The application uses relative asset URLs, so it can be hosted at either a domain root or a project subpath.

The repository also includes `.github/workflows/pages.yml`. After GitHub Pages is configured to use **GitHub Actions** as its source, every push to `main` builds and publishes the standalone site automatically.

The Pages artifact contains two isolated builds:

- `/` is built from `main` and remains the validated production release;
- `/V2/` is built from `agent/v2-artwork-tools` and is an explicitly labelled preview.

Pushes to `main` rebuild both paths. After pushing preview-only changes, manually dispatch the Pages workflow from `main`; GitHub Pages environment protection intentionally permits deployment only from the production branch. Both versions are still built from their own branches, so preview changes cannot replace production files at the site root.

## GitHub quality gates

Pull requests run three independent checks:

- `browser`: installs pinned Node dependencies, audits production packages, and rebuilds the browser exporter;
- `test`: runs the Python and UI regression suite;
- `container`: proves the reference Python application still builds reproducibly.

Keep `main` releasable and require these checks before merging when branch protection is enabled.

## Remaining manufacturing validation

Do not publish the browser route as the permanent product until it has:

1. dimensional and mesh parity fixtures against the Python reference;
2. slicer verification for Bambu Studio and at least one independent slicer;
3. physical print validation;
4. browser memory and input-complexity limits;
5. immutable, versioned assets and a documented rollback procedure.

Deploy only the contents of `dist/`. The Python API, runtime `data/`, passwords, and customer artwork must not be included. Until the validation gates pass, label the hosted site as a test release and inspect every output in a slicer before printing.

## Legacy configuration

`Dockerfile` and `render.yaml` are retained only for reproducibility of the reference server. Render is no longer the planned permanent hosting path.
