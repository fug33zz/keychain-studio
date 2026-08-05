# ADR 0001: Start with a modular Python monolith

- Status: Accepted
- Date: 2026-08-05

## Context

The image and geometry pipeline is Python-based, while no Node toolchain is installed in the current development environment. The product needs a fast local MVP without preventing later scaling.

## Decision

Use FastAPI and a dependency-free browser frontend. Keep HTTP, domain models, geometry, static UI, and runtime storage separated within one repository.

## Consequences

- One runtime and one setup path keep local development simple.
- The frontend can later be replaced by a compiled application without changing engine code.
- Synchronous exports are acceptable locally but must move to workers before public hosting.
- Browser code requires deliberate module discipline because there is no bundler enforcing it.
