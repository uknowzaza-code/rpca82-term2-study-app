# AGENTS.md — RPCA 82 Term 2 Study Hub

## Commands
- Typecheck: `npm run typecheck` (`tsc --noEmit`)
- Test: `npm test` (`vitest run`)
- Build: `npm run build` (`tsc -b && vite build`)

## Lane Owners
- `@engines` (`agency-backend-architect`): `src/types/**`, `src/utils/**`
- `@data-law` (`agency-research-synthesist`): `src/data/subjects/{crimProc2,specialCrim,torts,nobor,crimInvest,traffic2,cybercrime}.ts`
- `@data-theory` (`agency-research-synthesist`): `src/data/subjects/{crimRecords,legalHistory,psychology,sufficiencyEcon}.ts`, `src/data/index.ts`
- `@ui` (`agency-frontend-developer`): `src/components/**`, `src/App.tsx`, `src/main.tsx`, `src/index.css`, `index.html`
- `@tests` (`agency-test-automation-engineer`): `src/__tests__/**`
- `@verifier` (`agency-reality-checker`): Read-only 8 GATES verification

## NEVER
- Never push, deploy, merge, or tag.
- Never install packages or edit lockfiles (`package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`).
- Never touch `.env`, `secrets/`, `migrations/`, or `raw_materials/**` (read-only).
- Never delete tests or weaken assertions to go green.
- Never edit outside your lane `OWNS` or claim done without command output.
- Never remove a worker without explicit user yes.
