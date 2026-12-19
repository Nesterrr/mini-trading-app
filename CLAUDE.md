# Mini Trading App

A small trading app: live stock list, stock detail with a chart, and a watchlist. Read `docs/decisions.md` before designing anything, and `docs/plan.md` for the current step. To take a slice, follow "Picking up work" in `README.md`.

If `pnpm dev` is already running, its output is in `dev.log`.

## Rules

- Write everything in the repo in English.
- Run `pnpm check` before calling work done.
- Run tools through pnpm (`pnpm exec node`, `pnpm test`). It uses the Node version pinned for the project; the system one may differ.
- Data that crosses the network is defined as a Zod schema in `packages/contracts`, and the receiver parses it.
- The server and `contracts` run as TypeScript directly in Node, with no build step. Use `.ts` extensions in relative imports and only erasable syntax (no enums or parameter properties).
- Decisions: when one in `docs/decisions.md` changes, or a new one is hard to reverse, follow "Recording a decision" in `docs/agents/domain.md`. Questions for the author of the brief go to `docs/open-questions.md`.

## Agent skills

### Issue tracker

Issues and specs are GitHub issues, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels, recorded in each issue's `Status:` line. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. Design decisions made so far are in `docs/decisions.md`. See `docs/agents/domain.md`.
