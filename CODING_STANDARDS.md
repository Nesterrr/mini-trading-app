# Coding standards

Read during review. Rules that a tool can check are already lint, type or test errors (`eslint.config.js`, `tsconfig.base.json`, `pnpm check`); this file holds the judgement calls and points to where the rest are written.

## Where the rules are

- `CLAUDE.md`, "Rules": language, pnpm, contracts, erasable TypeScript.
- `README.md`, "Architecture → Rules": one home for each piece of data, the receiver parses, the provider seam, dependencies passed in, single owners.
- `README.md`, "Tests": tests go through the seams from the outside and check what the user sees.
- `docs/decisions.md`: design decisions. Code that goes against one changes that entry in the same pull request, as "Recording a decision" in `docs/agents/domain.md` describes: the entry is edited in place, with a "Before this, …" sentence giving the reason.
- `GLOSSARY.md`: domain terms. Code, tests and the UI use them, not the synonyms under _Avoid_.

## Tests through a stand-in

A test that reads a stand-in for a visual effect, such as a `data-` attribute because jsdom runs no CSS, is only as true as the styles behind it. Check that the styles do what the test asserts, timing included: in #10 the attribute lasted 600 ms while the highlight it switched on stayed visible for about 1.2 s.
