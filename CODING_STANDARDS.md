# Coding standards

Read during review. Rules that a tool can check are already lint, type or test errors (`eslint.config.js`, `tsconfig.base.json`, `pnpm check`); this file holds the judgement calls and points to where the rest are written.

## Where the rules are

- `CLAUDE.md`, "Rules": language, pnpm, contracts, erasable TypeScript.
- `README.md`, "Architecture → Rules": one home for each piece of data, the receiver parses, the provider seam, dependencies passed in, single owners.
- `README.md`, "Tests": tests go through the seams from the outside and check what the user sees.
- `docs/decisions.md`: design decisions. Code that goes against one changes that entry in the same pull request.
- `GLOSSARY.md`: domain terms. Code, tests and the UI use them, not the synonyms under _Avoid_.

## Scope

A slice builds what its issue asks for. Behaviour that `docs/plan.md` gives to a later slice waits for that slice, even when it is small: in #3 the review removed a reconnect that belongs to #6. A pull request that needs part of a later slice says so in its summary.
