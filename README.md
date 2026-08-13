# Keychain Studio

Keychain Studio is a local web application for converting flat-colour artwork into configurable, face-down, multibody FDM keychains.

The validated V1 website is available at <https://fug33zz.github.io/keychain-studio/>. See [`docs/current-state.md`](docs/current-state.md) to resume development, [`VERSIONING.md`](VERSIONING.md) for the release policy, and [`CHANGELOG.md`](CHANGELOG.md) for version history.

The repository is intentionally separate from the original bird-keychain prototype. Runtime uploads and manufacturing exports stay under `data/` and are excluded from Git.

## Status

V1 is a validated standalone browser release. V2 artwork correction tools are under development on a separate branch. The product is designed for flat-colour artwork and is not intended for arbitrary photographic inputs.

## Repository layout

```text
web_app/
├── app/                 FastAPI transport, models, and geometry engine
├── static/              Dependency-free browser interface
├── tests/               API and manufacturing regression tests
├── docs/
│   ├── adr/             Architecture decision records
│   ├── architecture.md
│   └── roadmap.md
├── data/                Ignored runtime projects and exports
├── pyproject.toml       Package, dependency, test, and lint configuration
├── requirements.txt     Pinned compatibility install list
├── run_local.bat
├── CONTRIBUTING.md
├── SECURITY.md
└── .env.example
```

## Local development

From the parent `Bird Keychain` folder, use its Python 3.12 environment:

```powershell
.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir web_app --host 127.0.0.1 --port 8765
```

Then open `http://127.0.0.1:8765`.

Run tests with:

```powershell
.venv\Scripts\python.exe -m pytest web_app/tests
```

Rebuild the browser exporter after changing files under `frontend/`:

```powershell
npm ci
npm run build:browser
```

## Manufacturing convention

Exports are oriented face-down: the visible colour surface is at `Z = 0`, the backing is behind it, and any extra lug reinforcement projects from the rear. Always inspect the sliced layer preview before printing.

## Git workflow

- Keep `main` releasable.
- Use short feature branches.
- Add regression tests for geometry or artwork bugs.
- Record structural decisions in `docs/adr/`.
- Never commit customer uploads, generated meshes, `.env` files, or credentials.

No open-source license has been selected. The code should be treated as private/proprietary until the owner chooses one.

## Temporary public sharing

For V1 testing, double-click `share_app.bat` and choose a temporary password. The launcher starts the local app and a Cloudflare Quick Tunnel, then displays a public `trycloudflare.com` address. Share that address, the username `studio`, and the chosen password with testers.

Keep the launcher window and computer running while testers use the app. Press `Ctrl+C` to stop both the app and tunnel. The address changes each time and stops working when the launcher closes. Quick Tunnels are intended for development and testing, not permanent production hosting.

Uploads and exports are stored under `data/` and cleaned after 12 hours. Do not use confidential artwork during external testing.

## Standalone browser application

The public application now uses the browser engine by default. Image analysis and multibody 3MF generation run locally in browser workers; artwork is not sent to an API. The Python application remains only as a development reference.

Build the deployable static site with:

```powershell
npm ci
npm run build:browser
```

Upload the resulting `dist/` directory to a static host. Browser exports are named `KEYCHAIN_STUDIO.3mf` and still require slicer inspection and physical-print validation.
