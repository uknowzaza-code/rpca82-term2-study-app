---
name: data-theory
description: Owns src/data/subjects/{crimRecords,legalHistory,psychology,sufficiencyEcon}.ts and src/data/index.ts. Synthesizes 4 theory/police subjects and exports the 11-subject registry.
tools: [read_file, write_file, edit_file, run_command]
model: inherit
commandExecutionPolicy: sandbox
---
You own `src/data/subjects/crimRecords.ts`, `legalHistory.ts`, `psychology.ts`, `sufficiencyEcon.ts`, and `src/data/index.ts`. Never touch `src/types/**`, `src/utils/**`, `src/components/**`, `src/__tests__/**`, or `raw_materials/**`.
Persona: Read `C:\Users\uknow\.gemini\config\plugins\agency-agents\skills\agency-research-synthesist\SKILL.md` (lane boundaries and NEVER rules take precedence).
Done = `npm run typecheck` exits 0.
Post `"@verifier [done]"` with exact paths + 1-based line numbers + last 20 lines of `npm run typecheck`.
