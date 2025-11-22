## Purpose
Short, actionable guidance for AI coding assistants to be productive in this repository. Focus on concrete files, patterns, and safe-edit rules.

## Big picture (must-know)
- This is a Mastra-based agent app with a single workflow + single agent. Entry: `src/mastra/index.ts`.
- Core areas: `src/mastra/agents/`, `src/mastra/tools/`, `src/mastra/workflows/`, `src/mastra/storage/` and `src/triggers/` (connector webhooks).
- Data flow: web scraping & AI search -> lead scoring -> deduplication -> delivery (email/slack).

## Quick commands
- Dev / Playground: `npm run dev` (alias for `mastra dev`) — opens the Mastra Playground on :5000.
- Build: `npm run build`  · Typecheck: `npm run check`  · Format: `npm run format` / `npm run check:format`.

## Crucial env vars
- REQUIRED: `OPENAI_API_KEY`, `DATABASE_URL`, `LEAD_REPORT_RECIPIENTS`.
- OPTIONAL: `EXA_API_KEY` (AI web search), `SLACK_BOT_TOKEN`, `SLACK_CHANNEL`.

## Project-specific conventions (do not skip)
- Only one workflow and one agent may be registered — see the sanity checks in `src/mastra/index.ts`. Do not remove or bypass them.
- Tools follow the createTool/execute pattern and are called like:
  `await someTool.execute({ context: {...}, mastra, runtimeContext: {} })` — preserve the context shape.
- Workflows use zod schemas for inputs/outputs. When changing a schema, update all tool call sites and tests.
- If you add native SDKs, add them to `mastra.bundler.externals` in `src/mastra/index.ts` (example: `@slack/web-api`, `inngest`).

## Common edits & examples
- Change schedule: edit the cron expression in `src/mastra/index.ts` where `registerCronWorkflow(...)` is called.
- Adjust deduplication window: update `daysToCheck` in `src/mastra/workflows/leadDiscoveryWorkflow.ts` where `deduplicationTool.execute(...)` is invoked.
- Toggle AI search: set/clear `EXA_API_KEY` or pass `useAISearch` into `webScraperTool.execute()`.

## Safe-edit rules for assistants
1. Preserve the >1 workflows/agents sanity checks in `src/mastra/index.ts`.
2. Keep schema and tool call compatibility: when editing a zod schema, update all `.execute()` callers.
3. Prefer small, local changes (add new tools under `src/mastra/tools/`) instead of sweeping refactors.
4. Add external deps to `package.json` and `mastra.bundler.externals` when required.

## Where to look first (fast map)
- Entry & wiring: `src/mastra/index.ts` (server, cron, bundler externals, apiRoutes pattern).
- Main workflow: `src/mastra/workflows/leadDiscoveryWorkflow.ts`.
- Tools: `src/mastra/tools/webScraperTool.ts`, `leadScoringTool.ts`, `deduplicationTool.ts`, `emailDeliveryTool.ts`, `slackDeliveryTool.ts`.
- DB & utils: `src/mastra/storage/`, `src/utils/replitmail.ts`.

## If blocked
- Open a focused PR with one tiny change and a short description referencing the files you touched.
- If a secret is required to reproduce, add a unit-test-level mock and note required runtime vars in the PR.

---
If you want a longer version that keeps the full examples and background, tell me which sections to expand and I’ll merge them in.
