# Keychain Studio

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/fug33zz/keychain-studio)

Keychain Studio is a local web application for converting flat-colour artwork into configurable, face-down, multibody FDM keychains.

The repository is intentionally separate from the original bird-keychain prototype. Runtime uploads and manufacturing exports stay under `data/` and are excluded from Git.

## Status

Early local MVP. It supports deterministic palette reduction and configurable manufacturing geometry. It is not yet suitable for unattended public hosting or arbitrary photographic inputs.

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

## Manufacturing convention

Exports are oriented face-down: the visible colour surface is at `Z = 0`, the backing is behind it, and any extra lug reinforcement projects from the rear. Always inspect the sliced layer preview before printing.

## Git workflow

- Keep `main` releasable.
- Use short feature branches.
- Add regression tests for geometry or artwork bugs.
- Record structural decisions in `docs/adr/`.
- Never commit customer uploads, generated meshes, `.env` files, or credentials.

No open-source license has been selected. The code should be treated as private/proprietary until the owner chooses one.

## Password-protected Render staging

The repository includes a non-root Docker image, GitHub Actions checks, and a Render Blueprint. The hosted staging username defaults to `studio`; the password is never committed.

1. Push this repository to GitHub.
2. In Render, create a new Blueprint from the repository.
3. When prompted for `KEYCHAIN_ACCESS_PASSWORD`, enter the staging password as a Render secret.
4. Confirm the Frankfurt region and free staging plan, then deploy.
5. Verify `/api/health`, authentication, upload, preview, and one export.

Uploads and exports use ephemeral storage and are cleaned after 12 hours. This is intentional for private V1 staging. Do not attach a persistent disk unless product requirements change.
