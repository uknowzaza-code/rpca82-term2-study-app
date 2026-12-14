# AGENTS.md — RPCA 82 Term 2 Study Hub (v2 Upgrade)

## Commands
- Typecheck: `npm run typecheck`
- Tests: `npm test`
- Build: `npm run build`

## Team & Owners (Strict Non-Overlapping Lanes)
- `@coordinator` (`gemini-4-neon-high`, `agency-software-architect`): plans, briefs, judges; writes NO code.
- `@motion-core` (`gemini-4-hydrogen-high`, `agency-ux-architect`): `src/types/study.ts`, `src/utils/d3motion.ts`, `src/hooks/{useSpringValue,useTheme,useFocusMode}.ts` -> `npm run typecheck`.
- `@data-law-v2` (`gemini-4-hydrogen-high`, `agency-research-synthesist`): 7 law subjects (`crimProc2`, `specialCrim`, `torts`, `nobor`, `crimInvest`, `traffic2`, `cybercrime`) -> `npm run typecheck`.
- `@data-theory-v2` (`gemini-4-hydrogen-high`, `agency-technical-writer`): 4 theory subjects (`crimRecords`, `legalHistory`, `psychology`, `sufficiencyEcon`) + `src/data/index.ts` -> `npm run typecheck`.
- `@ui-v2` (`gemini-4-hydrogen-high`, `agency-frontend-developer`): `index.html`, `src/index.css`, `src/App.tsx`, `src/components/**` -> `npm run build`.
- `@tests-v2` (`gemini-4-hydrogen-high`, `agency-test-automation-engineer`): `src/__tests__/**` -> `npm test`.
- `@verifier-v2` (`gemini-4-carbon-high`, `agency-reality-checker`): read-only 8 GATES across all lanes.

## References (Read On Demand)
- D3 Motion Pro skill: `C:\Users\uknow\.gemini\config\skills\d3motion-pro\SKILL.md`
- Extracted `รวมโผเพื่อ82` sources: `raw_materials/extracted/po-82/`
- Keep `nobor` (`นอบอ` ม.438-452) strictly separate from `torts` (`ละเมิด` ม.420-437).

## NEVER
- Never push, deploy, merge, or tag.
- Never install packages or edit lockfiles.
- Never touch `.env`, `secrets/`, or `migrations/`.
- Never delete a test or weaken an assertion to go green.
- Never edit outside your lane or claim done without pasted command output + exact 1-based line numbers.
- Never remove a worker without the user's explicit **yes**.
