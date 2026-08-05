# HTTP API

Interactive OpenAPI documentation is available at `/docs` while the local server is running.

## `GET /api/health`

Returns `{ "status": "ok" }` when the API process is responsive.

## `POST /api/analyse`

Multipart form fields:

- `file`: PNG, JPEG, or WebP artwork.
- `colour_count`: integer from 2 through 8.

Returns a UUID project ID, normalized image dimensions, editable palette, darkest suggested lug colour, and URLs for the normalized source, indexed label map, and preview.

## `GET /api/projects/{project_id}/{filename}`

Returns one of the allow-listed project preview files: `source.png`, `labels.png`, or `preview.png`.

## `POST /api/projects/{project_id}/export`

Accepts the palette and manufacturing configuration defined by `ExportSettings`. On success, returns a ZIP containing:

`edge_border_mm` reserves a front perimeter rim for the selected lug/backing colour so internal artwork colours cannot show through the exterior sidewall.

- one STL per colour body;
- a backing STL;
- `KEYCHAIN_FACE_DOWN.3mf`;
- `validation.json`.

Invalid, incomplete, overlapping, or non-watertight geometry returns HTTP 422 rather than an unchecked manufacturing download.
