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

## V1 — 2026-08-13

- Published as immutable tag `v1.0.0`.
- Deployed at <https://fug33zz.github.io/keychain-studio/>.
- Runs artwork analysis and multibody 3MF generation entirely in the browser.
- Requires no Python server, account, database, or persistent project storage.
- End-to-end browser workflow, slicer output, and manufacturing result validated by the project owner.
