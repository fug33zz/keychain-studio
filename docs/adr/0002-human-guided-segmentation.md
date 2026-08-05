# ADR 0002: Human-guided segmentation over one-click automation

- Status: Accepted
- Date: 2026-08-05

## Context

Arbitrary artwork contains ambiguous backgrounds, antialiasing, compression, gradients, and semantically important small details. Automatic palette reduction cannot reliably know which details a customer values.

## Decision

Automation produces an editable starting point. Users approve colour count, palette, silhouette, and lug placement before export. Future mask and region tools will strengthen this approval workflow.

## Consequences

- Results are more predictable and commercially defensible.
- The MVP must communicate limitations instead of presenting every export as print-ready.
- Interactive correction tools are a core product feature, not optional polish.
