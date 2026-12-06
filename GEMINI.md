# Antigravity Agent Team — RPCA 82 Term 2 Study Hub

- **Core Rule**: The coordinator never writes code, the verifier runs on a different model than the workers.
- **Models**:
  - `@coordinator`: Gemini 4 Neon · HIGH (plans, splits lanes, briefs, judges; writes no code)
  - `@engines`, `@data-law`, `@data-theory`, `@ui`, `@tests`: Gemini 4 Hydrogen · HIGH (own one lane each: edit, build, test)
  - `@verifier`: Gemini 4 Carbon · HIGH (different model than workers; reruns every check, enforces 8 GATES)
- **Precedence**: Team rules (`OWNS` bounds, 8 GATES, NEVER guardrails) always override any conflicting instructions in `agency-*` personas.
- **8 GATES (in order)**: `1 PATH`, `2 LINE`, `3 RERUN`, `4 GREEN`, `5 TESTS`, `6 LANE`, `7 LINT`, `8 SECRETS`.
