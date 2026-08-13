# Changelog

This file records product-level releases. Development detail belongs in commit and pull-request history.

## V2 — in development

Target: user-guided artwork correction without changing the validated V1 manufacturing baseline.

Planned capabilities:

- background mask brush and eraser;
- merge and split palette regions;
- preserve or delete small islands;
- thin-feature visualization and controlled repair;
- undo and redo for editing actions;
- browser-local project session state only, with no accounts or server storage.

Implemented on the V2 development branch:

- background removal brush;
- restoration brush backed by the untouched analysis result;
- interpolated pointer strokes for mouse, pen, and touch;
- compact pixel-delta undo/redo history capped at 50 actions;
- Ctrl/Cmd-Z and Ctrl/Cmd-Shift-Z shortcuts;
- edited label-map integration with preview and 3MF export;
- multilingual editor-tool labels and status messages.
- recolour brush for splitting or merging incorrectly quantized regions into a selected filament colour.
- undoable reset of all artwork corrections back to the original analysis.
- visible target-colour swatch, true on-canvas brush footprint, and connected-region fill tool.
- editable 2–8 filament palette with safe colour reassignment, undo/redo, and omission of unused colours from 3MF exports.

## V1 — 2026-08-13

- Published as immutable tag `v1.0.0`.
- Deployed at <https://fug33zz.github.io/keychain-studio/>.
- Runs artwork analysis and multibody 3MF generation entirely in the browser.
- Requires no Python server, account, database, or persistent project storage.
- End-to-end browser workflow, slicer output, and manufacturing result validated by the project owner.
