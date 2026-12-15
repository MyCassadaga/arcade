# Team Arcade

Team Arcade is a browser arcade for small work teams. Create a room, share
`/?room=CODE` and have everyone enter a display name. A host can run several
games with the same group and cumulative room score. Solo games launch from
the home page. Players need no account or installation.

Ordinary rooms support up to 12 seats, with a target group of six or seven.
The shared catalog includes Who Said That?, Impostor, Categories, Shirt Fight,
Two Truths and a Lie, AFTERPRINT, Star Garden and Ghost Circuit. System Crawl
is intentionally hidden. See [game rules and player counts](docs/REQUIREMENTS.md#game-contracts).

For a large group, open `/holiday` to host [Penguin Panic](docs/spec/penguin-panic/PRODUCT.md).
It has a separate nonplaying stage and 2–100 players. See the [catalog](packages/shared/src/catalog.ts)
for ordinary games and [status](docs/STATUS.md) for drafts and release evidence.

## Documentation

| To find | Start here |
|---|---|
| Background, scope, people, working preferences and historical sources | [Project Knowledge Base](docs/PROJECT_KNOWLEDGE_BASE.md) |
| Current delivery, remaining work, branch differences and known problems | [Status](docs/STATUS.md) |
| Expected behavior and acceptance criteria | [Requirements](docs/REQUIREMENTS.md), including links to the game specifications |
| System boundaries, integrations, schema and recovery | [Architecture](docs/ARCHITECTURE.md) and [Protocol and State](docs/PROTOCOL_AND_STATE.md) |
| Approved choices and alternatives | [Decisions](docs/DECISIONS.md) |
| Significant changes by date | [Changelog](docs/CHANGELOG.md) |
| Contributor instructions, verification and operating limits | [AGENTS.md](AGENTS.md), [repository profile](docs/AI_REPO_PROFILE.md), [security and tests](docs/SECURITY_TESTING_OPERATIONS.md), [visual fidelity](docs/GAME_VISUAL_FIDELITY.md) |
| Original MVP scope and later ideas | [Master build spec](docs/MASTER_BUILD_SPEC.md), [three original prompts](codex-prompts/) and [post-MVP backlog](docs/BACKLOG_AFTER_MVP.md) |

## Repository operating rule

Use the [knowledge base](docs/PROJECT_KNOWLEDGE_BASE.md) for project context,
approved specifications for product requirements and the [installed workflow](AGENTS.md)
for procedure and authority. The active issue defines the scope of the change
and holds its execution evidence.
Follow the [maintenance instructions](AGENTS.md#permanent-project-operating-instructions)
when related information changes. Preserve the approved design and stack.
For minor ambiguity within approved scope, use the smallest consistent
implementation and record the assumption in the PR.
Flag conflicts before proceeding with the affected work. Continue unaffected
authorized work while resolving any unclear change in direction.

## Prerequisites

Use Node.js 22 (at least 22.12.0) and npm 10+. See [.nvmrc](.nvmrc),
[package scripts](package.json) and the [lockfile](package-lock.json).
Local development uses Wrangler's local bindings. Cloudflare credentials and
production secrets are unnecessary for the local app.

## Install

```bash
nvm use
npm ci
```

## Local development

```bash
npm run dev
```

This builds the React/Vite client and runs the full Worker at
[localhost:8787](http://localhost:8787). Local state lives under `.wrangler/state`.
For hot reload, run `npm run build` once, then `npm run dev:worker` and
`npm run dev:web` in separate terminals. Open [localhost:5173](http://localhost:5173).
Vite proxies API and WebSocket traffic to port 8787.

## Validation

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run deploy:dry-run
npx playwright install --with-deps chromium firefox webkit
npm run test:e2e
```

`npm test` runs Vitest unit/UI and Worker tests. For a focused run use
`npm run test:unit -- <path>`, `npm run test:worker -- <path>` or
`npx playwright test <path>`. The [Playwright projects](playwright.config.ts)
run the broad journeys in Chromium and Shirt Fight compatibility in Firefox
and WebKit. [Platform coverage](tests/e2e/platform.spec.ts) includes seven
isolated players, reconnect and private roles. Check which branch is serving
port 8787 because local Playwright can reuse a running server.

## Architecture

Team Arcade uses TypeScript, npm workspaces and Zod. React Testing Library covers UI behavior. A Cloudflare Worker serves the
SPA and routes HTTPS and WebSocket traffic to one SQLite-backed Durable Object
per room. The object owns session, score and game state. Pure game engines
produce per-viewer projections. Shirt Fight drawings use private R2.
See the [implementation map](docs/ARCHITECTURE.md) and [stack constraints](docs/DECISIONS.md).

## Cloudflare deployment

**A push or merge to main triggers production** through the external Cloudflare
integration, independently of [GitHub Actions](.github/workflows/ci.yml).
Follow the [repository profile](docs/AI_REPO_PROFILE.md) and the
[release procedure](docs/AI_WORKFLOW_RELEASE.md) when planning or executing a
release. Routine local validation ends at `npm run deploy:dry-run` and tests.

[wrangler.jsonc](wrangler.jsonc) defines Worker `team-arcade`, static assets,
the `ROOMS` binding and SQLite class migration, and the existing private R2
bucket `team-arcade-drawings` via `SHIRT_FIGHT_DRAWINGS`. No D1 or KV is required.

- For separately authorized manual deployment, confirm the account, Worker,
  existing private bucket and bindings, complete validation, authenticate with
  `npx wrangler login` and use `npm run deploy`. Record the actual result.
- The optional Actions job requires a main push, successful validation and E2E,
  repository variable `CLOUDFLARE_DEPLOY_ENABLED=true` and GitHub `production`
  secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Scope credentials
  to the intended account and keep credentials, account IDs and `.env` out of Git.
- Verify the resulting main SHA's **Workers Builds: team-arcade** check, Build ID,
  Version ID and main CI. A skipped Actions deploy job can accompany a successful
  external build. Check that record before considering any additional deployment.

### Optional custom domain

No custom hostname is required. The original example below illustrates a separate,
owner-authorized configuration change. Check the target zone, conflicting DNS
records and [Cloudflare custom domain guidance](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
before making any such change. Keep organization domains out of source unless intentional.

```jsonc
"routes": [
  {
    "pattern": "arcade.example.com",
    "custom_domain": true
  }
]
```

## Adding a new game

For an authorized ordinary catalog game, use the existing platform.

1. Add catalog metadata and a stable ID in `packages/shared/src/catalog.ts`.
2. Add strict Zod command schemas and typed viewer projections in `packages/shared/src/protocol.ts`.
3. Implement a pure engine under `packages/games/src/<game>` using the shared game-core contract. Keep secrets only in authoritative state and expose them through viewer-specific projections.
4. Register party-game creation, commands, advancement, and projections in `apps/worker/src/game-registry.ts`. The Room Durable Object retains authorization and atomic state/score/request persistence before broadcasting. Preserve the hidden System Crawl legacy route.
5. Add a screen using `apps/web/src/game-presentation.tsx` and route it from `GameScreen.tsx`.
6. Add engine tests, Durable Object authorization/privacy tests, and a multiplayer Playwright journey.

Do not add game-specific Cloudflare storage or a separate transport.

## Troubleshooting

- **Deployment authentication** — During authorized deployment, confirm the selected account and Wrangler login, or verify both CI secrets in the production environment.
- **Reconnecting locally** — Check ports 8787 and 5173, proxy/WebSocket support and the active checkout. A temporary network failure leaves the saved seat available for retry.
- **Returning to a room** — Reload or open the home page to validate the saved seat. A terminal failure returns to the join form with the code filled in.
- **Inactive** — Ordinary clients pause after 15 minutes without meaningful activity. Use Reconnect. Leaving explicitly clears local credentials. Clearing browser storage loses the seat token. Rejoin with a new unique name if admission is open.
- **Host disconnected** — Ordinary rooms allow a 60-second return window before promoting an eligible connected player. Rooms expire after 12 hours of inactivity.
- **Unexpected local state** — Check the project and Wrangler process. Preserve `.wrangler/state` unless intentionally resetting that local database with Wrangler stopped.
- **Browser unavailable** — Install the Playwright browsers listed under Validation. Use the [evidence limits](docs/STATUS.md#known-issues-and-risks) when interpreting device coverage.
