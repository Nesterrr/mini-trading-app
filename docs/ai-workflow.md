# How AI was used

The project was built with [Claude Code](https://claude.com/claude-code), Anthropic's coding agent, working in this repository. This page describes the process: who decided what, how the work was cut and checked, and what changed along the way. The git history, the pull requests and the issues are the record behind it; commits written with the agent carry a `Co-Authored-By: Claude` line.

## Roles

**The human** owned the scope and every decision a reviewer would hold them to: which features to build, the stack, the trade-offs in [decisions.md](decisions.md), what goes in and out of each slice, and when to stop. They read every plan before code was written and every pull request before it was merged, and they looked at each visible change in the running app.

**The agent** turned decisions into text and code: it drafted the spec, the decisions, the slice issues and their acceptance criteria, wrote the tests and the code, ran the checks, reviewed its own branch and wrote the pull requests. When a choice was the human's to make, it laid out the options with a recommendation and waited.

## Process

### 1. From the brief to a design

The brief was turned into a design before any feature code. The agent questioned the brief one point at a time, and each answer became an entry in [decisions.md](decisions.md), titled `Topic: decision`, with the reason and what we give up. Points only the author of the brief can settle went to [open-questions.md](open-questions.md), each with a working assumption so that nothing blocks. Domain terms went to [GLOSSARY.md](../GLOSSARY.md), with the synonyms to avoid; code, tests, issues and the UI use them.

The full specification, with 70 user stories, is the parent issue [#1](https://github.com/Nesterrr/mini-trading-app/issues/1).

### 2. Vertical slices as issues

[plan.md](plan.md) cuts the work into vertical slices: each is one piece of behaviour a user can see, built through every layer it needs. The first plan was cut by layer; it changed to slices before the first feature (see "Build order" in [decisions.md](decisions.md)), so that the joins between the Zod schema, the server, `PriceFeed`, the store and the UI were tested from the start, and the project could stop after any slice with a working app. That is how it was handed in: after slice 5a, with the rest listed as known limits in the README.

Each slice is a sub-issue of the spec. It starts short; when the slice is taken, the agent writes its decisions, acceptance criteria and tests into it, and the human approves them before code. Slices that grew too big were split first: slice 3 into four, slice 4 into five of about 500 lines, slice 5 into three. The split and its reason went into the plan in its own pull request.

### 3. Test-first at three seams

Code was written test-first, one failing test then the code that makes it pass, one behaviour at a time. The tests sit at three seams, as high as possible: the whole server through real requests and a real socket, the whole web app rendered with fake `fetch`, `WebSocket` and clock, and Playwright against the real system. They check what the user can see, not the internals, so the agent could not make a test pass by testing its own implementation.

### 4. Looking at it in the browser

jsdom runs no CSS, so green tests do not show a visual fault. Each visible change was opened in the running app through a browser tool, at desktop and phone widths, light and dark, before the pull request. [agents/browser-check.md](agents/browser-check.md) shows how the agent reaches states the app does not show by itself, such as a socket that never opens.

### 5. Review on two axes

Before merging, each branch was reviewed against `main` by two separate agents: **Standards**, whether the code follows the rules in [CODING_STANDARDS.md](../CODING_STANDARDS.md), and **Spec**, whether it does what the issue asks, no more and no less. Findings against the issue were fixed in the same pull request; this is the "Address the review of …" commit after each slice. One example: the review of slice 3a removed a reconnect that belongs to slice 6, so every slice stays the size the plan gave it.

### 6. Retros that change the process

After a slice, what went wrong became a rule in the repository rather than a note in a conversation, so that the next session, human or agent, starts with it:

- After 3a: test-first as an explicit step, the coding standards file, and `dev.log` so the agent can read the dev server's output.
- After 3b: the browser look before the pull request, and a rule that a test reading a stand-in for a visual effect is checked against the styles behind it. In #10 a `data-` attribute lasted 600 ms while the highlight it switched on stayed visible for about 1.2 s.
- After 3c: a `commit-msg` hook, after both commits of a pull request glued their body to the subject and the branch had to be rewritten; and the browser-check notes.

## Holding the agent to the rules

Rules that live only in text depend on someone noticing. Where a tool can check a rule, it does, so the agent meets it whether or not it remembers:

- **ESLint** turns architecture decisions into errors: the apps do not import each other, only `PriceChart` imports the chart library, only `PriceFeed` uses `WebSocket`, only the watchlist storage module uses `localStorage`. `eslint-disable` comments have no effect, and focused, skipped or assertion-free tests fail the lint. Agents under pressure to reach green have been seen skipping or weakening tests; these rules catch the common forms.
- **Git hooks** run lint on every commit and type checks and tests on every push. **CI** runs everything, including the browser tests, and `main` takes changes only through a pull request with green CI.
- **A Claude Code `Stop` hook** ([.claude/hooks/check-on-stop.sh](../.claude/hooks/check-on-stop.sh)) runs `pnpm check` when the agent finishes a turn that changed code, and sends it back once if the check fails.

## What is committed

- [CLAUDE.md](../CLAUDE.md): the project's instructions to the agent, short and pointing to the docs above.
- [.claude/settings.json](../.claude/settings.json) and its hook. Personal settings (`.claude/settings.local.json`) and local notes are ignored by git.
- [docs/agents/](agents/): how the agent's skills find this repository's issue tracker, labels and domain docs, and how it checks the browser.

The skills themselves (questioning a plan, domain modelling, TDD, the two-axis review, writing pull requests) come from the [mattpocock/skills](https://github.com/mattpocock/skills) plugin for Claude Code and are not copied into the repository.

## What worked and what did not

- **Worked:** writing decisions down before code. The agent re-reads them in every session, so a choice made on day one held on day four, and the review could check code against them.
- **Worked:** small slices with their own issue. Each pull request was small enough for a human to read in full.
- **Worked:** moving rules into lint and hooks. They stopped a class of mistakes from recurring instead of relying on the agent's memory.
- **Did not:** the process cost time. The design, the review and the retros took a large share of the days available, and slices 6–8 were not reached. With a fixed deadline, a lighter process for the later slices would have built more of the spec; the trade was taken knowingly, in favour of a smaller app that is finished and tested.
- **Needed a human:** the agent tends to widen a slice or to declare work done on green tests alone. The Spec review and the browser look caught both.
