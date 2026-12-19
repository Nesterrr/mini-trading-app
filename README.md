# Mini Trading App

A small trading app: live stock prices, historical charts and a watchlist. Prices are simulated.

> **Status:** early development. The stock list with search works; prices, the detail and the watchlist are not built yet.

## Run it

You need [pnpm](https://pnpm.io/installation) 12. It downloads the right Node version into the project, so your own Node version does not change.

```sh
pnpm install
pnpm dev
```

Open http://localhost:5173. The server runs on port 3001.

## Server settings

Environment variables, all optional. An invalid value stops the server with a message that names it.

| Variable      | Default | Allowed                                    |
| ------------- | ------- | ------------------------------------------ |
| `PORT`        | `3001`  | 1–65535                                    |
| `STOCK_COUNT` | `50`    | 1–100: how many stocks the simulator lists |

## Commands

| Command       | What it does                                |
| ------------- | ------------------------------------------- |
| `pnpm dev`    | Runs the web app and the server             |
| `pnpm check`  | Runs lint, type checks, tests and the build |
| `pnpm test`   | Runs the tests once                         |
| `pnpm format` | Formats the code                            |

## Structure

| Folder               | Contents                                                  |
| -------------------- | --------------------------------------------------------- |
| `apps/web`           | React client                                              |
| `apps/server`        | Fastify server                                            |
| `packages/contracts` | Zod schemas and types shared by the client and the server |
| `docs`               | Decisions, open questions and the plan                    |

## Decisions

[docs/decisions.md](docs/decisions.md) records each decision with its reasons and trade-offs.
