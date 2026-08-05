# Deployment

## GitHub

The deployment source is the repository's `main` branch. GitHub Actions runs Python tests and a Docker build before Render deploys a commit.

Required repository settings:

- Keep the repository private during staging.
- Require the `test` and `container` checks before merging when branch protection is enabled.
- Do not add the staging password as a GitHub secret; Render owns that runtime secret.

## Render Blueprint

`render.yaml` defines a Docker web service in Frankfurt with:

- free staging instance;
- `/api/health` health check;
- deploy only after GitHub checks pass;
- one application worker;
- 12-hour ephemeral project lifetime;
- password supplied with `sync: false`.

During Blueprint creation, Render prompts for `KEYCHAIN_ACCESS_PASSWORD`. Set it in the dashboard; never write it into `render.yaml`, `.env`, documentation, issues, or logs.

## Post-deployment verification

1. Open `/api/health` without credentials and confirm `{"status":"ok"}`.
2. Open `/` and confirm the browser requests credentials.
3. Sign in with username `studio` and the Render secret password.
4. Upload a synthetic or non-confidential test image.
5. Confirm palette editing and lug movement.
6. Export and inspect the ZIP, STLs, 3MF, and validation JSON.
7. Confirm old project URLs disappear after their TTL.

## Scaling trigger

Move exports to a background worker and object storage before allowing untrusted public traffic, multiple web instances, or sustained concurrent exports.
