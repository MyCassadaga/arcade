# Decisions

**Team Arcade · Last updated 2026-12-15**

This record explains choices already made. Follow the cited approval record for precise scope, [requirements](REQUIREMENTS.md) for acceptance and [status](STATUS.md) for delivery. A later owner request can change the desired outcome while a prior version continues to run. No new design, release or work authorization is recorded here.

## Established platform and product choices

| Decision | Why it matters and what it supersedes |
|---|---|
| Keep one reusable Arcade | The original [build](https://github.com/MyCassadaga/arcade/commit/8755842724c2ff2d702016429762b6955228f28d) targeted low-friction games on the existing Git/Cloudflare platform. Reuse lobby, sessions, transport, scoring, UI patterns and browser helpers. Avoid per-game backends and duplicated protocols. [Master spec](MASTER_BUILD_SPEC.md) freezes TypeScript/npm, React/Vite, Workers, Durable Objects, SQLite, Zod, Vitest and Playwright. Next.js, Remix, Firebase, Supabase, Express, Socket.IO, Redis, Postgres and a hosting change were excluded. |
| Serialize each room in one Durable Object | Each group needs one authority for ordering, validation, secrets, votes, deadlines and score changes. Per-room SQLite avoids distributed locks and survives eviction. [D1](ARCHITECTURE.md#d1-decision) was deferred for genuine cross-room needs. No KV or external gameplay database. |
| Keep the host blind to secrets | The host participates. Send a projection tailored to each authenticated viewer. Hiding data in CSS or a client flag would expose it to other players. The [private survey file](spec/two-truths/PRIVATE_IMPORT.md) is prepared separately for the same reason. |
| Make solo launch immediate | [#21](https://github.com/MyCassadaga/arcade/issues/21) removes room setup from the player's experience while retaining the tested one-seat server model. The Dino draft's device-local adventure is a specific exception. |
| Keep System Crawl hidden | The owner wanted simpler games back in focus and later explicitly asked to leave it hidden without ongoing feature work. [#14](https://github.com/MyCassadaga/arcade/issues/14) retains code, IDs, tests and legacy routing. A catalog filter does not disable the protocol. |
| Keep large binaries outside game state | [#22](https://github.com/MyCassadaga/arcade/issues/22) added one private R2 exception for bounded temporary WebP drawings. Only authorized app routes deliver them. This creates no general license for new game-specific storage. |
| Stop idle traffic | Unused tabs generated excess Durable Object requests. [#28](https://github.com/MyCassadaga/arcade/issues/28) removed periodic traffic, preserved hibernation and added explicit resume after inactivity. The holiday stage needs hands-off viewing, so its mode skips the ordinary 15-minute close. |
| Keep rule changes separate from presentation | The owner reported extensive successful Star Garden Solo Practice on phone and desktop. [#33](https://github.com/MyCassadaga/arcade/issues/33) preserves the rules while adding illustrated SVG pieces, distinct picker tiles, a horizontal desktop table and a compact phone hand. [#35](https://github.com/MyCassadaga/arcade/issues/35) adds permanent refill arrows and previews for Crosswind, Drift, Mirror and Spin without changing randomness or balance. |
| Separate the holiday entry | [Penguin Panic](https://github.com/MyCassadaga/arcade/pull/55) for a 100-person Zoom audience needs a safe shared display, private choices and automatic rounds. A reserved stage avoids giving an arbitrary player host powers after a disconnect. Ordinary room capacity stays at 12. |
| Couple main merge and production deployment | The owner wants automatic Cloudflare publication from GitHub. A skipped Actions deployment coincided with a [successful Cloudflare build](https://github.com/MyCassadaga/arcade/runs/152168600566). The [repository profile](AI_REPO_PROFILE.md) records this coupling and the provider check used to verify it. |

## Changes in direction

### AFTERPRINT and Star Garden

- **2026-09-09 · Delivered scope.** [AFTERPRINT #19](https://github.com/MyCassadaga/arcade/issues/19) accepts every order that yields the trace. A hidden canonical answer would reject mechanically valid solutions. Preserve puzzle numbers and published epochs for shareability. [#24](https://github.com/MyCassadaga/arcade/issues/24) separates bank expansion and offline generation from that release.
- **2026-09-28–29 · Presentation changes only.** [Star Garden v1](GAME_SPEC_STAR_GARDEN.md) freezes goals, deck, random streams and refill order. The later work clarified the path and deterministic previews. It did not authorize rerolling Daily, changing difficulty or previewing random draws.

### Ghost Circuit

The [product approval and amendment record, §8–10](spec/ghost-circuit/PRODUCT.md) is authoritative for versions, scope and unresolved qualifications in the original requirement table.

- **2026-10-17 · 0.2.0 and 0.2.1.** The owner selected a spatial rewiring game with AFTERPRINT's plan, execute and learn loop. One playable proof came first. The six-contract draft was never the approved production count. The owner rejected a generic first scene and postponing the illustrated identity. The city, physical cabinet, dossier, prominent courier and readable controls must be recognizable from the first playable milestone. See [visual contract](spec/ghost-circuit/DESIGN.md) and the [Arcade-wide standard](GAME_VISUAL_FIDELITY.md).
- **2026-11-08 · 0.3.0.** [#45](https://github.com/MyCassadaga/arcade/issues/45) authorized a full 40-contract campaign and phone mission-panel correction, delivered in [#46](https://github.com/MyCassadaga/arcade/pull/46). Keep the original Borrowed Identity separate as archive contract 0 for older rooms. The proof-only limit no longer describes the delivered campaign. No procedural expansion was approved.

### Two Truths and a Lie

| Date and record | Decision and rationale | Disposition |
|---|---|---|
| 2026-11-18 · [#47](https://github.com/MyCassadaga/arcade/issues/47), [#48](https://github.com/MyCassadaga/arcade/pull/48) | Fewer than seven people might respond. v2 admitted 1–7 records without inventing responses, while retaining seven players and requiring every respondent to be present. | Fixed deck size superseded, then the seven-seat restriction superseded. |
| 2026-11-18 · [v3](spec/two-truths/DESIGN.md), [#49](https://github.com/MyCassadaga/arcade/pull/49) | Attendance may change. Freeze 1–12 connected players, skip absent subjects and require one match. Because subjects sit out, apply −1 once to attendees without a round to equalize maximum scores. | Implemented on the shared baseline. The sealed import, subject exclusion and +1 per correct answer remain. |
| 2026-12-02 · [#50](https://github.com/MyCassadaga/arcade/pull/50) | The owner judged the penalty counterproductive and requested zero starts, accepting unequal opportunities. Keep earlier room totals and active games intact. | Latest owner direction for new games. Draft implementation only. See [scoring discrepancy](STATUS.md#differences-between-intent-and-implementation). |

### Event and prototype boundaries

**2026-12-14 · Approved event.** [Penguin Panic 0.1.0](https://github.com/MyCassadaga/arcade/blob/679229bd3b3a2084cf5f10c6754460c02a4fd0f8/docs/spec/penguin-panic/PRODUCT.md) was selected for the large Zoom gathering. Snowed In and other brainstorms remained ideas. Preserve the dedicated event entry, nonplaying stage and private phones. The [Dino and Reindeer drafts](STATUS.md#unmerged-work-and-local-state) have separate audiences and authority. Their engines, increased capacities and local saves are outside the ordinary platform contract.

### Workflow and knowledge preservation

- **2026-10 to 2026-12.** [#37](https://github.com/MyCassadaga/arcade/pull/37) stalled on a Star Garden browser check. The later [v3.3 installation](https://github.com/MyCassadaga/arcade/pull/38), [v3.6](https://github.com/MyCassadaga/arcade/pull/54) and [v4.0](https://github.com/MyCassadaga/arcade/pull/56) supersede that draft on main. Follow the target's installed instructions. See [version differences](STATUS.md#workflow-versions).
- **2026-12-15 · Owner direction in [#57](https://github.com/MyCassadaga/arcade/issues/57).** Preserve decisions in the repository so archived conversations are optional. Maintain the owning record with related changes and identify conflicts before replacing approved behavior. [AGENTS.md](../AGENTS.md#permanent-project-operating-instructions) contains the operating instructions. Approved game packages govern scope. The installed workflow governs procedure and authority. The canonical issue retains the execution record. This maintenance adds no new approval or review step.
