# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`docs/decisions.md`**: the design decisions made before implementation, with their reasons.
- **`GLOSSARY.md`** at the repo root.
- **`docs/adr/`**: read ADRs that touch the area you're about to work in.

If any of these files don't exist, **proceed silently**. Don't flag their absence; don't suggest creating them upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates them lazily when terms or decisions actually get resolved.

## Recording a decision

- **A decision in `docs/decisions.md` changes:** edit that entry in place, and add a "Before this, …" sentence with the reason. The file stays one readable design document.
- **A new decision that `docs/decisions.md` does not cover:** write an ADR in `docs/adr/` when it is hard to reverse, surprising without context and the result of a real trade-off. A decision that misses any of the three needs no record beyond the code and its issue.

## File structure

This is a single-context repo, although it is a pnpm monorepo:

```
/
├── GLOSSARY.md
├── docs/
│   ├── decisions.md
│   └── adr/
├── apps/
└── packages/
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag conflicts with decisions

If your output contradicts `docs/decisions.md` or an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0007 (event-sourced orders), but worth reopening because…_
