# Approved Lanes — RPCA 82 Term 2 Study Hub (v2 Upgrade)

| lane | owner | model | agency persona | OWNS (paths) | NOT TOUCH | done command |
|---|---|---|---|---|---|---|
| `motion-core` *(Wave 0)* | `@motion-core` | `gemini-4-hydrogen-high` | `agency-ux-architect` | `src/types/study.ts`, `src/utils/d3motion.ts`, `src/hooks/useSpringValue.ts`, `src/hooks/useTheme.ts`, `src/hooks/useFocusMode.ts` | `src/data/**`, `src/components/**`, `src/__tests__/**`, `package.json`, `package-lock.json`, `tsconfig.json` | `npm run typecheck` |
| `data-law` | `@data-law-v2` | `gemini-4-hydrogen-high` | `agency-research-synthesist` | `src/data/subjects/{crimProc2,specialCrim,torts,nobor,crimInvest,traffic2,cybercrime}.ts` | `src/types/**`, `src/utils/**`, `src/hooks/**`, `src/components/**`, `src/data/index.ts`, `src/__tests__/**`, `raw_materials/**` | `npm run typecheck` |
| `data-theory` | `@data-theory-v2` | `gemini-4-hydrogen-high` | `agency-technical-writer` | `src/data/subjects/{crimRecords,legalHistory,psychology,sufficiencyEcon}.ts`, `src/data/index.ts` | `src/types/**`, `src/utils/**`, `src/hooks/**`, `src/components/**`, `src/data/subjects/{crimProc2,specialCrim,torts,nobor,crimInvest,traffic2,cybercrime}.ts`, `src/__tests__/**`, `raw_materials/**` | `npm run typecheck` |
| `ui` | `@ui-v2` | `gemini-4-hydrogen-high` | `agency-frontend-developer` | `index.html`, `src/index.css`, `src/App.tsx`, `src/components/**` | `src/types/**`, `src/utils/**`, `src/hooks/**`, `src/data/**`, `src/__tests__/**`, `package.json`, `package-lock.json` | `npm run build` |
| `tests` | `@tests-v2` | `gemini-4-hydrogen-high` | `agency-test-automation-engineer` | `src/__tests__/**` | `src/types/**`, `src/utils/**`, `src/hooks/**`, `src/data/**`, `src/components/**`, `package.json`, `package-lock.json` | `npm test` |
| `verify` | `@verifier-v2` | `gemini-4-carbon-high` | `agency-reality-checker` | Read-only 8 GATES | Any file edits | `npm run typecheck; npm test; npm run build` |
