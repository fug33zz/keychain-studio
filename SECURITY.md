# Security and privacy

## Current deployment status

Keychain Studio supports password-protected private staging. Do not expose it as an unrestricted public service.

## Artwork handling

- Uploads are stored under UUID project directories in `data/`.
- Supplied filenames are not used as filesystem paths.
- Runtime projects and manufacturing exports are excluded from Git.
- Staging credentials are supplied through environment secrets and must never be committed.
- Ephemeral projects expire after the configured TTL.
- Users should be able to delete projects before any hosted release.

## Requirements before public hosting

- Authentication and authorization.
- Per-user project isolation.
- Upload type verification, decompression limits, quotas, and rate limiting.
- Background processing with CPU, memory, and time limits.
- Expiring object storage and deletion controls.
- HTTPS, secure headers, CSRF review, audit logs, and secret management.
- Dependency and container scanning.
- Privacy policy and copyright/reporting workflow.

Report security issues privately to the repository owner. No public disclosure address has been configured yet.
