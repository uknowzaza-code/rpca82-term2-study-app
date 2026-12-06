# Approved Lanes — RPCA 82 Term 2 Study Hub

| lane | owner | model | agency persona | OWNS (paths) | NOT TOUCH | done command |
|---|---|---|---|---|---|---|
| `engines` | `@engines` | `gemini-4-hydrogen-high` | `agency-backend-architect` | `src/types/**`, `src/utils/**` | `src/data/**`, `src/components/**`, `src/__tests__/**`, `package.json`, `package-lock.json`, `tsconfig.json` | `npm run typecheck` |
| `data-law` | `@data-law` | `gemini-4-hydrogen-high` | `agency-research-synthesist` | `src/data/subjects/crimProc2.ts`, `specialCrim.ts`, `torts.ts`, `nobor.ts`, `crimInvest.ts`, `traffic2.ts`, `cybercrime.ts` | `src/types/**`, `src/utils/**`, `src/components/**`, `src/data/index.ts`, `src/__tests__/**`, `raw_materials/**` | `npm run typecheck` |
| `data-theory` | `@data-theory` | `gemini-4-hydrogen-high` | `agency-research-synthesist` | `src/data/subjects/crimRecords.ts`, `legalHistory.ts`, `psychology.ts`, `sufficiencyEcon.ts`, `src/data/index.ts` | `src/types/**`, `src/utils/**`, `src/components/**`, `src/__tests__/**`, `raw_materials/**` | `npm run typecheck` |
| `ui` | `@ui` | `gemini-4-hydrogen-high` | `agency-frontend-developer` | `src/components/**`, `src/App.tsx`, `src/main.tsx`, `src/index.css`, `index.html` | `src/types/**`, `src/utils/**`, `src/data/**`, `src/__tests__/**`, `package.json`, `package-lock.json` | `npm run build` |
| `tests` | `@tests` | `gemini-4-hydrogen-high` | `agency-test-automation-engineer` | `src/__tests__/**` | `src/types/**`, `src/utils/**`, `src/data/**`, `src/components/**`, `package.json` | `npm test` |
| `verify` | `@verifier` | `gemini-4-carbon-high` | `agency-reality-checker` | Read-only 8 GATES | Any file edits | `npm run typecheck; npm test; npm run build` |
