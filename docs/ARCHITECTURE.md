# Architecture

**Team Arcade · Last updated 2026-12-15**

This platform interaction map describes [main 7a7ea89](https://github.com/MyCassadaga/arcade/tree/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33). Separate [prototype notes](STATUS.md#prototype-implementation-notes) preserve unmerged work. For the exact wire format use the [shared protocol](../packages/shared/src/protocol.ts), adjacent game schemas and handlers. [Protocol and State](PROTOCOL_AND_STATE.md) supplements this map with examples and compatibility notes. See [Status](STATUS.md) for discrepancies and current delivery.

## System context

```text
Browser (React/Vite SPA)
  ├─ HTTP create / join / validate / upload / authorized asset read
  └─ WebSocket reconnect / commands / acknowledgments / viewer snapshots
         ↓ same-origin Worker → ROOMS.idFromName(normalized room code)
     RoomDurableObject (one per room)
         ├─ SQLite + hibernating sockets + one shared alarm
         ├─ typed game adapters → pure TypeScript game engines
         └─ private R2 via SHIRT_FIGHT_DRAWINGS (temporary artwork only)
```

## Why Durable Objects

One room has one authoritative coordination point for concurrent clients. The [Worker](../apps/worker/src/index.ts) validates and normalizes room codes before resolving the object. Each object serializes room mutations without distributed locking. Cross-room queries are outside ordinary gameplay.

## Runtime and configuration

Use [package scripts](../package.json), the [lockfile](../package-lock.json), [Wrangler config](../wrangler.jsonc), [Playwright config](../playwright.config.ts) and [CI](../.github/workflows/ci.yml). Node 22 via `.nvmrc`, engine ≥22.12.0, npm 10+. Snapshot versions include TypeScript 6.0.3, React 19.2.8, Vite 8.2.2, Zod 4.4.3, Vitest 4.1.11, Playwright 1.62.1 and Wrangler 4.125.0.

Worker entry `apps/worker/src/index.ts`, compatibility date `2026-08-21`, `nodejs_compat`, SPA assets `apps/web/dist` via `ASSETS`, Worker first on `/api/*`, observability enabled. SQLite class migration `v1` binds `ROOMS` to `RoomDurableObject`. Private `SHIRT_FIGHT_DRAWINGS` maps to `team-arcade-drawings`. No tracked staging deployment was found. The [README](../README.md) owns setup, validation commands and deployment steps. The [repository profile](AI_REPO_PROFILE.md) records external automatic publication on main, which is independent of the optional CI deployment job.

## Component responsibilities

### React client

[App](../apps/web/src/App.tsx) handles navigation, forms, public catalog filtering, invitation handling and session restoration. [GameScreen](../apps/web/src/GameScreen.tsx) renders the current viewer's state. The client can preview effects, animate an accepted outcome and offer optimistic controls where safe. The server decides multiplayer scores, hidden roles, secrets, votes, phase changes and host authority.

For AFTERPRINT, Star Garden and Ghost Circuit a home shortcut creates or resumes a one-player room internally. [Solo launch](../apps/web/src/solo-launch.ts) uses authoritative snapshots to drive stable select/start requests. Solo mode suppresses the invite, code, picker, roster and waiting screens even during connection. The application loads the normal app eagerly and [the holiday entry](https://github.com/MyCassadaga/arcade/blob/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/apps/web/src/main.tsx) lazily. See [#44](https://github.com/MyCassadaga/arcade/pull/44) for earlier Star Garden readiness work.

### Edge Worker

[Entry and routing](../apps/worker/src/index.ts) handle HTTP method, request size, code and payload checks, room allocation, internal Durable Object routing, WebSocket upgrades, error correlation and security headers. [Browser API](../apps/web/src/api.ts) is the client counterpart. API requests go to the Worker first. Other assets use the SPA fallback.

### Room Durable Object

[RoomDurableObject](../apps/worker/src/room-do.ts) owns authentication, admission, membership, connected sockets, host authority, game state, cumulative score, command processing, persistence, deadlines, cleanup and public/private delivery. [Room model](../apps/worker/src/room-model.ts) defines identity and lifecycle helpers. [Post-I/O authorization](../apps/worker/src/post-io-authorization.ts) protects decisions that can become stale while awaiting other work.

Ordinary rooms admit 12 persisted seats including disconnected players. New joins require the lobby or Two Truths setup. After 60 seconds without the host, choose the earliest joined connected eligible player and break ties by ID. A returning former host resumes their seat without reclaiming authority. See [FR-008](REQUIREMENTS.md#fr-008-host-failover). Event mode is separate.

### Party-game registry and presentation

[Registry](../apps/worker/src/game-registry.ts) binds typed create, command, advance and viewer functions to a discriminated `{ gameId, state }`. It covers the eight [public games](REQUIREMENTS.md#game-contracts) on the shared baseline. [System Crawl](../apps/worker/src/system-crawl-adapter.ts) remains hidden on its separate route. Holiday state has a separate record. Retain stored JSON compatibility and the room's common authorization, request and transaction boundary.

[Shared presentation](../apps/web/src/game-presentation.tsx) supplies phase cards, text forms, progress/waiting, points, scoreboards and results. Each game owns its phase-specific controls. Categories shows answers and author names only in revealed Unique/Cancelled groups. AFTERPRINT reuses the pure simulator for local replay. The Worker decides attempts and completion. Shirt Fight uses a scalable portrait canvas, rapid entry and assembly, private votes and a host-selectable public display limited to public data.

### Game modules

[Game core](../packages/game-core/src/index.ts) supplies contexts, rule errors, scoring and ranking helpers. [Game engines](../packages/games/src/) implement pure phase transitions, scoring, prompt/word selection and hidden-data projections. Inject trusted time and randomness as needed. Engines do not depend on Cloudflare APIs.

## Durable persistence model

[Wrangler](../wrangler.jsonc) declares the SQLite class in migration `v1`. The constructor in [room-do.ts](../apps/worker/src/room-do.ts) creates the following three tables with `CREATE TABLE IF NOT EXISTS`. See the [DDL at the recorded revision](https://github.com/MyCassadaga/arcade/blob/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/apps/worker/src/room-do.ts). No separate SQL migration series was found. The constructor is the source of executable DDL.

| Table | Columns and constraints | Use |
|---|---|---|
| `room_state` | `key TEXT PRIMARY KEY`, `json_value TEXT`, `updated_at INTEGER` | JSON by key. `metadata`, `game`, `shirt-fight-assets`, `star-garden-receipts`, `ghost-circuit-receipts` and `two-truths-receipts` as applicable. The event uses `penguin`. |
| `players` | `id TEXT PRIMARY KEY`, `display_name TEXT`, unique `normalized_name TEXT` and `session_token_hash TEXT`. Integers `joined_at`, `last_seen_at`, `connected` (default 0), nullable `disconnected_at`, `is_host`, `score` (default 0). | Persist identity, session digest, presence, host and cumulative score. Non-key fields other than `disconnected_at` are required. |
| `processed_requests` | `player_id TEXT`, `request_id TEXT`, `processed_at INTEGER`, all required. Composite primary key `(player_id, request_id)`. | Generic history is bounded to 50 per player. Holiday picks have separate retention below. |

Game versions and receipt keys coexist in the same schema. Preserve active room JSON, attached sockets and old commands across deployment. A room may remain active much longer than the 12-hour inactivity window. Absent holiday metadata means an ordinary room. Changes to a stored shape require checking existing rows as well as new rooms.

## State mutation sequence

1. Parse and validate the envelope against the runtime schema. Resolve the actor from the authenticated socket or validated HTTP session. Check membership, authorization, room and game phase.
2. Reconcile applicable overdue transitions. Verify request identity, game instance, revision, nonce or round where supported. A due transition may commit even if the late command fails. After asynchronous work, recheck relevant facts, especially for joins, imports and R2.
3. Apply the engine result. For a scoring mutation persist metadata, game, `UPDATE players SET score = score + ? WHERE id = ?` deltas and applicable request receipts in one synchronous transaction. Only then acknowledge and broadcast. See [the timed Shirt Fight exception under investigation](STATUS.md#differences-between-intent-and-implementation).
4. Build public and actor-specific projections. Replace the viewer state on recovery. Private roles, unrevealed answers and individual hands stay out of generic room snapshots.

Star Garden and Ghost Circuit retain up to 50 exact-payload receipts per seat. Two Truths retains 64 across its receipt array, using a digest for imports. Recognize identical accepted retries before rejecting an advanced revision. Reject changed payload reuse. Exact retry requires the same pending ID and payload after a lost acknowledgment. Older game families have narrower protections. Do not assume indefinitely retained deduplication.

## WebSocket hibernation

[Socket handling](../apps/worker/src/room-do.ts) uses `DurableObjectState.acceptWebSocket`, hibernation event methods and a serialized player identity. Recover authority and last activity from SQLite on wake. An in-memory map cannot be the sole record. A closing socket does not disconnect a seat with another open socket.

One alarm selects the earliest applicable game transition, host succession, inactivity, expiry, event presence or asset cleanup deadline. Server time decides outcomes. Ordinary clients send no periodic heartbeat or refresh. A one-shot 15-minute idle close pauses automatic retries while keeping the seat. [Idle policy #28](https://github.com/MyCassadaga/arcade/issues/28) covers meaningful activity. Event sockets bypass this idle close. Ordinary room expiry after 12 hours of inactivity denies access and removes state except for pending private cleanup.

## Requests, sessions and private data

| Interface | Contract |
|---|---|
| `POST /api/rooms`, `POST /api/rooms/:code/join` | JSON `{displayName}` returns `{roomCode, playerId, sessionToken}`. Ordinary JSON body limit 2,048 bytes. Generate five random characters and check the candidate room for collision, up to 12 attempts. Accept trimmed uppercase codes matching `^[A-HJ-NP-Z2-9]{4,6}$`. Check admission again inside the insert transaction. |
| `POST /api/rooms/:code/session`, `GET /api/rooms/:code/socket` | Validate saved session, upgrade socket, send `room.reconnect` first with token in payload. Generate 32 random bytes encoded as unpadded base64url. Persist only SHA-256 server-side. Never put credentials in links. |
| Ordinary WebSocket | Inbound maximum 4,096 bytes. Strict `{type, requestId, payload}`, ordinary request ID 1–100 characters. Host commands `host.selectGame`, `host.startGame`, `host.advance`, `host.backToArcade`. Game input `game.command` wraps `{command}`. Server sends `room.snapshot`, `room.presence`, viewer-specific `game.state`, `command.ack` or actor-only `error`. |
| `POST /api/rooms/:code/two-truths/deck` | Bearer, streamed 32,768-byte cap, `{gameInstanceId, phaseNonce, requestId, deck}`. Recheck current host, setup, expiry and instance. Return receipt or generic error. Guess index 0–2. Commands are `twoTruths.begin`, `twoTruths.submitGuess`, `twoTruths.reveal` and `twoTruths.next`. |
| `POST /api/rooms/:code/shirt-fight/drawings`, `GET /api/rooms/:code/shirt-fight/assets/:id` | Bearer. Only the current owner's drawing slot can upload. 600×800 WebP, ≤160,000 bytes. Check native export and use lazy `@jsquash/webp` fallback. Reauthorize reads for owner, current assignment or public matchup/reveal. Private, non-stored response. Never expose R2 keys or provider URLs. |
| `POST /api/holiday/rooms`, `POST /api/holiday/rooms/:code/join` | Dedicated creation and admission, same ordinary socket path. `holiday.command` requires UUID request ID, instance and segment. Pick sequences 1–256 increase per seat. Persist before private `holiday.pickSaved`. Send viewer-specific `holiday.state` and batch `holiday.roster` in groups of ≤20. Coalesce presence over 150 ms. Avoid a room broadcast per pick. |

## Reconnection

See [room resume](../apps/web/src/room-resume.ts), [socket lifecycle](../apps/web/src/useRoomSocket.ts) and [platform tests](../tests/e2e/platform.spec.ts).

**Browser recovery.** Store `team-arcade:session:<code>`, the code-only `team-arcade:multiplayer-room` pointer and `team-arcade:solo-room:<gameId>` pointers in localStorage. An invite `/?room=CODE` takes precedence in ordinary recovery. A home shortcut creates a Solo Player room and uses `/?play=<id>` with stable select/start IDs driven by snapshots. A bare play URL without a saved session is not proof a game has started. Holiday keys are `team-arcade:holiday:<role>:<room>`, with `?stage=` for stage recovery and `?room=` for participants. URL parameters never grant authority.

Only the current socket owns callbacks. Backoff uses `min(10000, 500 × 2^min(attempt,5))` ms times jitter in [0.75, 1.25). Replace local views on recovery. A transient validation failure preserves the session and offers retry. Terminal invalidation or explicit Leave clears local credentials, relevant pointers and private drawing drafts. Close code 4000 means inactive. Pause automatic retries and offer explicit Reconnect. Do not clear a valid seat simply because a network request failed.

Show reconnecting status and reconnect with the saved token. After an opaque socket upgrade failure on a stored direct-solo session, revalidate the token to detect a room that expired between preflight and connection. The server rebinds the seat and supplies the authoritative snapshot. Ignore close events from replaced sockets.

## Security boundaries

Room codes are discoverable. A display name cannot authenticate a seat. Use HTTPS/WSS in production. Validate the token against its stored digest, check the current host record for privileged actions and authorize private reads by viewer and phase. Keep credentials and hidden content out of logs. See the [security guide](SECURITY_TESTING_OPERATIONS.md) and [authorization tests](../apps/worker/test/post-io-authorization.test.ts).

## D1 decision

Durable Object SQLite owns room state. D1 remains deferred for possible cross-room needs such as global prompt administration, aggregate analytics or accounts. There is no D1 or KV binding. See [decisions](DECISIONS.md).

## Game-specific implementation

### Shirt Fight

The room stores drawing IDs and bounded metadata. Temporary drawing binaries use the private R2 binding through authorized application routes. Read authorization is checked again after asynchronous work. The server reconciles deadlines before commands, reconnect projections and alarm work.

**Temporary data.** Keep bounded unsubmitted drawing strokes in sessionStorage scoped to room/player/instance/round/slot. Restore only after a matching open snapshot, never auto-upload. The private manifest reserves an opaque key before writing to R2. Finalize metadata only after confirming the write. Schedule deletion roughly 24 hours after completion, abandonment or expiry. Logical expiry denies access immediately. Keep the cleanup record until idempotent deletes succeed, with retries from one minute up to one hour. Do not assume all bytes disappear at the instant of logical expiry. Submitted, advanced, invalidated and explicitly left sessions retire relevant local drafts. [Worker tests](../apps/worker/test/worker.integration.test.ts) cover private R2 access, expiry, recovery and retry.

### Star Garden

`packages/games/src/star-garden` owns frozen v1 content, matching, flow, deterministic streams and solo/Cup transitions. `StarGardenScreen` shares safe matching/action transforms, shows unknown random previews, and keeps tutorial/history separate from authoritative play. The illustrated SVG presentation lives in `StarGardenArt.tsx`. `StarGardenScreen` composes a horizontal desktop game table and a compact phone layout with a horizontally scrolling hand and expandable pattern/card/rules help. A presentation-only board overlay traces the permanent refill path and describes valid Crosswind, Drift, Mirror, and Spin previews from the already-validated local effect. It never reads randomness or changes authoritative state. Brief move/score feedback derives only from accepted visible snapshots. It leaves input available and consumes no RNG. Keyboard focus returns to a live control after confirmation/cancellation. All four kinds retain distinct geometry and glyphs independent of color. Reduced motion and forced colors are supported. Generic picker surfaces and spacing apply to every catalog tile. One catalog entry supports direct solo launch and room Cup. Existing start creates setup. Begin by the current host freezes mode and all persisted seats, including disconnected ones.

The stored game retains versions, shuffled lanes, per-seat independent streams/decks/cursors/revisions and bounded six-round history. The registry passes current host authority and trusted server time/seed material. Cup projection exposes only readiness/completed standings publicly, with owner-only board/hand/budget. Pending points enter room scores only at atomic round closure.

The DO reconciles scheduled Star Garden deadlines before commands/reconnects and in its existing alarm, persisting due state/deltas independently of a subsequently rejected late command. Reconnect rereads metadata after reconciliation. Scheduler minima retain inactivity/failover/expiry/asset cleanup. Bounded payload receipts use another key in the existing room_state table, committed alongside state/scores/request IDs. Payload replay checks precede revision validation. Other games' JSON and legacy receipt behavior are preserved. See [Star Garden rules](GAME_SPEC_STAR_GARDEN.md).

**Determinism.** Star Garden roots are `star-garden:v1:daily:YYYY-MM-DD` or `star-garden:v1:<practice|cup>:<server UUID>` with independent `:stars`, `:actions` and `:goals:<tier>` streams. [rules.ts](../packages/games/src/star-garden/rules.ts) uses UTF-8 FNV-1a, nonzero seed, xorshift32 (13, 17, 5) and Fisher–Yates. Persist cursors and streams. Previews, failed commands and replay consume no game randomness. Cup sends compact completed `[goalId, points]` tuples in roster order.

### Ghost Circuit

The Ghost Circuit campaign reuses direct solo launch and the typed party-game registry. `packages/games/src/ghost-circuit` owns the versioned, static contract catalogue, finite-inventory validation and pure route simulation. The Room Durable Object remains authoritative for selection and results. Both commands use bounded payload receipts and the existing atomic write boundary. A selection revision prevents stale commands from another tab from executing when a player returns to a previous board.

Each played contract retains an execution count, first success, best rating and latest replay, bounded by the catalogue. The viewer receives the current contract's attempt state and completed contract IDs. Older flat Borrowed Identity rooms remain readable and retain their original progress on selection. A successful execution leaves the board open for improvement and produces no room score delta.

`GhostCircuitScreen` owns the editable route, bounded undo/redo and presentation-only playback. Native ports and route geometry overlay the hand-inked raster atlas. The dossier and courier preserve the approved visual direction with paper margins that grow with text. Editor drafts are scoped to the game instance and versioned contract. Noncompetitive local completion/best-rating history is scoped to the versioned contract and survives room expiry. The approved campaign scope is recorded in `docs/spec/ghost-circuit/PRODUCT.md`.

Ghost Circuit accepts at most 36 placements with expected execution count, identity, versions and selection revision. Its local draft and summary keys start with `team-arcade:ghost-circuit`. Static witnesses stay separate from normal play.

### Two Truths and a Lie

The `two-truths` registry adapter starts in empty setup. A bounded same-origin bearer-authenticated POST imports an assistant-prepared private JSON deck into existing game JSON, returning receipt-only status. It uses a 64-entry `two-truths-receipts` key in the existing table, storing import digests rather than duplicate plaintext. Body/auth/hash awaits precede a fresh host/expiry/instance check and atomic commit. No migration or new provider is needed.

New seats may join while this game remains in setup, with admission rechecked transactionally. Begin closes admission, freezes all 1–12 connected authenticated seat IDs, and builds rounds only for matching respondents from the 1–7 record deck (at least one match required). On the merged v3 path, unmatched attendees start at −1 and matched attendees at 0. Begin commits the same deltas to cumulative room totals with its receipt. See [the later request](DECISIONS.md#two-truths-and-a-lie). The frozen roster can guess except on its own subject round. Server-owned shuffled rounds, nonce-gated commands and scoring persist before broadcast. Hosts get no privileged answer projection. The React importer forwards opaque file bytes without parsing, previewing or storing them. See [private import handoff](spec/two-truths/PRIVATE_IMPORT.md).

## Penguin Panic holiday rooms

The holiday entry uses the existing Worker and Room Durable Object. Holiday room
metadata reserves the original stage identity, and the existing SQLite state table
stores a versioned round record. Rooms without holiday metadata follow the ordinary
12-seat path with host failover. An event has up to 100 participants in addition to
its reserved stage. The stage never plays and its role does not transfer.

The room alarm maintains the round deadline, batches presence changes and expires
the room after 12 hours without activity. Event sessions stay connected during
hands-off viewing. If the stage loses its last socket during a round, the room
queues a pause for the next safe boundary. A terminal outcome still completes.
Connected seats and accepted choices are checked on the server. Reconnect restores
the same seat and committed result from SQLite.

The [holiday UI](https://github.com/MyCassadaga/arcade/blob/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/apps/web/src/Holiday.tsx) renders the viewer-specific state supplied by the [event engine](https://github.com/MyCassadaga/arcade/blob/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/packages/games/src/penguin-panic/index.ts) through the room object. The server identifies the reserved stage via `metadata.holiday.stageId`. It rejects cross-mode admission and persists the event under `penguin`. Only the actor sees a saved choice before reveal. The [holiday protocol](PROTOCOL_AND_STATE.md#penguin-panic-holiday-event) and [approved package](spec/penguin-panic/PRODUCT.md) define the event boundaries. See the [technical plan and rehearsal](https://github.com/MyCassadaga/arcade/blob/679229bd3b3a2084cf5f10c6754460c02a4fd0f8/docs/spec/penguin-panic/TECHNICAL_PLAN.md).

The [main room handler](https://github.com/MyCassadaga/arcade/blob/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/apps/worker/src/room-do.ts) stores `penguin-pick:<requestId>:<sequence>:<island>` in `processed_requests` with the saved state. Within the current instance and segment, changed reuse is rejected and an identical retry returns the current saved pick. The deadline transition and host-driven instance or segment changes clear pick receipts.
