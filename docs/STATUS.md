# Project Status

**Team Arcade · Last updated 2026-12-15 · Pacific time**

This is the dated record of delivery, gaps and open work. See the [Project Knowledge Base](PROJECT_KNOWLEDGE_BASE.md) for the project background and source coverage. Refresh it against [GitHub](https://github.com/MyCassadaga/arcade), the target checkout and release evidence before relying on it for a new task. [Decisions](DECISIONS.md) explains intent. The [changelog](CHANGELOG.md) records milestones.

- **Implemented on main** means the code is in the named revision. **Deployed** needs separate provider evidence. Neither establishes successful use on real devices.
- **Approved scope** comes from an explicit owner decision or an approved specification. A request can be clear even when integration is outstanding. A **draft** is a candidate on a separate branch. An open issue or **proposal** alone establishes neither approval nor implementation.
- **Open question** means evidence or a decision is missing. A finding from reading code is distinguished from an observed runtime failure.

## Shared baseline and last confirmed deployment

- GitHub and local `origin/main` agreed at `7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33`. [PR #56](https://github.com/MyCassadaga/arcade/pull/56) changed the portable workflow. The latest gameplay merge was [Penguin Panic #55](https://github.com/MyCassadaga/arcade/pull/55) at `679229b`.
- The [Cloudflare check on 7a7ea89](https://github.com/MyCassadaga/arcade/runs/152168600566) succeeded for Worker `team-arcade`, build `f73c6b86-4412-48ab-8da7-a1d4039347a2`, version `c46622c3-6e36-45b4-b117-88220bfdbb72`. [Main CI](https://github.com/MyCassadaga/arcade/actions/runs/49434506284) passed validate and E2E. The separate Actions deploy job was skipped. These are GitHub records. No live environment was queried.
- The owner and [Categories release receipt](https://github.com/MyCassadaga/arcade/issues/1#issuecomment-5562171247) identify `https://team-arcade.knourse5.workers.dev` historically. The repository profile leaves the current canonical hostname unverified. Confirm the exact target and authority before live checks.
- The [main catalog](https://github.com/MyCassadaga/arcade/blob/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/packages/shared/src/catalog.ts) drives the lobby. Its public single-player subset drives home shortcuts. A tile's presence does not waive the server's seat-count or phase checks.

See the [game contracts and catalog](REQUIREMENTS.md#game-contracts) for the eight public games, hidden legacy game and separate holiday entry.

## Unmerged work and local state

Just before documentation issue [#57](https://github.com/MyCassadaga/arcade/issues/57) on 2026-12-15, GitHub listed **nine open issues** (#2–7, #24, #30, #51) and **four open draft PRs**. These counts describe the pre-integration snapshot. Consult the [current issues](https://github.com/MyCassadaga/arcade/issues) and [PRs](https://github.com/MyCassadaga/arcade/pulls) for later changes. Open status alone confers no authority.

| Candidate | Last recorded state | Continuation boundary |
|---|---|---|
| [#50 Two Truths](https://github.com/MyCassadaga/arcade/pull/50) · `codex/two-truths-zero-start` · `1fa7e6f` | Owner requested zero starts on Dec 2. Draft changes rules, help, tests and handoff. Review and CI passed on the recorded base. | **Main still applies −1** to unmatched attendees. No merge found. Preserve scores in existing games. |
| [#51 Dino Odyssey](https://github.com/MyCassadaga/arcade/issues/51) / [#52](https://github.com/MyCassadaga/arcade/pull/52) · `codex/dino-odyssey` · `09e68f6` | Reviewed browser prototype for local designer play. The issue remains open. | Distinguish the Arcade prototype from the separate standalone project. |
| [#53 Reindeer Dash](https://github.com/MyCassadaga/arcade/pull/53) · `codex/reindeer-dash` · `be26517` | Reviewed local mounted relay prototype with its own room design. No separate issue identified. | Its larger rooms and route are absent from main. Physical tablet performance remains unverified. |
| [#37 workflow v3.2](https://github.com/MyCassadaga/arcade/pull/37) · `codex/workflow-v3.2` · `7f76c7d` | Historical draft left open after Star Garden E2E blocked delivery. Later installations superseded it. | Do not install or merge this as an upgrade. Closing it is a separate housekeeping decision. |

The three game drafts were reviewed against `6085f50`. Main has since moved. Old prospective merge trees and reviewer passes do not certify a new integration. Recheck current base, candidate, overlap, CI, review and authorization before any delivery.

**Source of the earlier draft.** The first consolidation was prepared on [Dino Odyssey at 09e68f6](https://github.com/MyCassadaga/arcade/tree/09e68f62f583b1851ccbbaaaed9bedeac12dd347). That [prototype catalog](https://github.com/MyCassadaga/arcade/blob/09e68f62f583b1851ccbbaaaed9bedeac12dd347/packages/shared/src/catalog.ts) had nine public entries including Dino Odyssey (1–4), hidden System Crawl and no holiday runtime. Its untracked Penguin Panic 0.1.0-draft text predates the [approved 0.1.0 package](https://github.com/MyCassadaga/arcade/tree/679229bd3b3a2084cf5f10c6754460c02a4fd0f8/docs/spec/penguin-panic). The ten PNGs matched by Git blob hash. Use the [approved product record](spec/penguin-panic/PRODUCT.md) for the event.

### Workflow versions

[Main at the recorded revision](https://github.com/MyCassadaga/arcade/blob/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/AGENTS.md) uses workflow v4.0 and its [model policy](https://github.com/MyCassadaga/arcade/blob/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/docs/AI_WORKFLOW_MODELS.md). The Dino source draft used v3.3. Follow the [installed instructions](../AGENTS.md) on the actual target. When integrating older drafts, retain the target's managed sections, release boundaries, game instructions and installation receipt.

## Known issues and risks

### Differences between intent and implementation

| Reference | Intended behavior and evidence | Actual behavior or uncertainty | Review needed |
|---|---|---|---|
| Two Truths AC-1 and AC-3 | [Attendance v3](spec/two-truths/DESIGN.md) equalizes possible scores. On 2026-12-02 the owner requested zero opening scores for everyone. | [Engine](../packages/games/src/two-truths/index.ts) and [Worker tests](../apps/worker/test/two-truths.integration.test.ts) still apply 0 to matched seats and −1 to unmatched seats on Begin. For R included rounds both groups can reach R−1. [Draft #50](https://github.com/MyCassadaga/arcade/pull/50) changes the maxima to R−1 and R respectively. | Latest intent is clear. Integration and release remain open. Opening deltas add to prior room totals. Never reset prior games or rescore an active game. |
| [FR-011](REQUIREMENTS.md#fr-011-game-reset) · Shirt Fight | A host can replay after completion. The [browser journey](../tests/e2e/shirt-fight.spec.ts) uses **Show awards**. | **Possible failure after automatic awards**, inferred from the source at `7a7ea89`. The timer can finish the game while the room remains in `playing`. See the trace below. | Compare replay after the final 10-second timeout with replay after manual advance. Check membership and scores in both cases. No runtime reproduction here. This is separate from #30. |
| [FR-008](REQUIREMENTS.md#fr-008-host-failover) | The [master spec §10](MASTER_BUILD_SPEC.md) calls for the longest-connected active player after the grace period. | [chooseHostSuccessor](../apps/worker/src/room-model.ts) chooses by earliest `joinedAt` among currently connected eligible players, then ID. [Model tests](../apps/worker/test/room-model.test.ts) use join time. A player who disconnected and returned may outrank a continuously connected player. | Confirm whether continuous connection was intended if this distinction matters. No change to the 60-second rule. |
| [FR-013](REQUIREMENTS.md#fr-013-impostor) | The [game spec](GAME_SPEC_IMPOSTOR.md) recommends a +1 accurate-voter bonus with a playtest qualification. | The [engine](../packages/games/src/impostor/index.ts) awards it to accurate non-impostor voters using deciding votes when caught. Escape awards only +3 to the impostor. | The wording leaves escape and runoff treatment open. Preserve current behavior unless clarified. |
| [NFR-001 and NFR-003](REQUIREMENTS.md#nonfunctional-requirements) | Current major mobile/desktop browsers and normally ≤500 ms on a normal network. | [Playwright](../playwright.config.ts) covers the broad suite in Chromium and focused Shirt Fight cases in Firefox and WebKit. No general end-to-end latency measurement or complete physical browser matrix was verified. | Report device coverage and latency evidence separately from CI. |

**Shirt Fight trace.** [advanceShirtFightDue](../packages/games/src/shirt-fight/index.ts) can move `finalReveal` to `gameResults` when the deadline passes. In [room-do.ts](../apps/worker/src/room-do.ts), `reconcileShirtFightDue` writes the game and schedules asset cleanup without the room-phase update performed on host advance. [ShirtFightScreen](../apps/web/src/ShirtFightScreen.tsx) then offers **Play again**. [GameScreen](../apps/web/src/GameScreen.tsx) sends `host.startGame`. The Worker's `startGame` accepts only `lobby` or `results` and can return `INVALID_PHASE`. **Back to arcade** is a different command.

### Evidence and operational limits

| Question or gap | What is established | What remains open |
|---|---|---|
| Two Truths import | Synthetic tests cover the import boundary. | The real meeting JSON, its provenance and workplace suitability were outside this review. |
| [#30 Shirt Fight on iPhone 15 Pro Safari](https://github.com/MyCassadaga/arcade/issues/30) | After [#26](https://github.com/MyCassadaga/arcade/issues/26), the owner still saw a small canvas, a black bottom obstruction blocking Lock, a distracting display control and cramped comparisons. | Reproduce on actual Safari across toolbar, scroll and orientation states. The cause is unknown. Distinguish device results from emulation. The requested layout work is open. |
| Puzzle challenge | AFTERPRINT repeats four puzzles. A Star Garden Daily opening seemed unusually constrained. Ghost Circuit witnesses establish legal solutions. | Star Garden UTC date was never confirmed. No balance change was approved. Ghost difficulty, solve time and onboarding success need human evidence. |
| Large-event readiness | [#55](https://github.com/MyCassadaga/arcade/pull/55) records local 100-player + stage rehearsals, seat 101 refusal, private retries, recovery, 100 → 8 → 4 → 2 → 1, replay and post-merge CI (342 unit, 47 Worker, 32 browser). | No verified production capacity test, actual Zoom second-viewer assessment, physical mobile network test or party outcome was found. |
| Lost seats and stalls | Tokens are local. Clearing storage loses identity. Classic untimed games can wait indefinitely for a missing participant. | No general remove/skip or cross-device recovery mechanism. Do not generalize Two Truths closure, timed games or holiday removal. |
| Infrastructure and rights | Room-level constraints, schema limits and private routes are present. The [original README](https://github.com/MyCassadaga/arcade/blob/09e68f62f583b1851ccbbaaaed9bedeac12dd347/README.md) defers cross-room create/join rate limiting to a zone policy. | Production environment reviewers, external preview setup, zone-wide create/join rate limiting, account limits/cost and independent asset-rights clearance were not verified. |
| Competing branches | #50, #52 and #53 predate the holiday and workflow merges. The 3D drafts touch shared routing, catalogs, room semantics and dependencies. | Future integrations must resolve overlap explicitly. No combined 100-seat system or simultaneous rollout was approved. |

### Reading older documents

- The README and architecture map now account for the expanded catalog, session recovery, idle policy, R2 and actual SQLite schema. The [master spec](MASTER_BUILD_SPEC.md) and early [protocol examples](PROTOCOL_AND_STATE.md) include sketches. Use the [shared schemas](../packages/shared/src/protocol.ts) for wire details. See [requirements](REQUIREMENTS.md) for limited exceptions to general admission, transport and capacity rules.
- The [repository profile](AI_REPO_PROFILE.md) leaves Issues and branch protection unverified. On 2026-12-15, GitHub Issues was available and the main branch API reported no branch protection or required status checks. Recheck before release. The workflow still requires independent review and current CI. No tracked staging environment was found. The [security and operations guide](SECURITY_TESTING_OPERATIONS.md) describes deployment expectations. External Workers Builds can run independently of the optional Actions job. Neither document establishes live permissions.
- The six-board Ghost Circuit draft, the M0-only milestone and the original fixed-seven Two Truths wording have later amendments. See [decisions](DECISIONS.md). Older PR descriptions awaiting approval can predate a later merge or build receipt.

## Outstanding work

The following records preserve open work. No sprint priority or standing assignment was established. The requested Two Truths scoring change is implemented only in the draft above. No additional approved, wholly unimplemented milestone was verified. Proposed scope below remains subject to the original issue and any later owner decision.

### Open requests and prototype boundaries

- [#24 AFTERPRINT](https://github.com/MyCassadaga/arcade/issues/24) proposes replacing the repeating four-puzzle rotation with at least 365 accepted daily puzzles in a new immutable epoch. Use deterministic offline seeds and bounded retries, shared simulation over all 120 orders, all valid solutions, reproducible byte-equivalent artifacts, similarity rejection and difficulty fixtures. Consider ordering constraints, erasure, path intersections, ink changes and near misses. No live generator.
- [#30 Shirt Fight](https://github.com/MyCassadaga/arcade/issues/30) requests maximum practical drawing space, reachable submission, removal of the shared-display toggle from normal play and readable full quotes with clearly paired votes. Stacked or staggered layouts are options. Keep timing, rules and storage intact.
- [#51 / #52 Dino Odyssey](https://github.com/MyCassadaga/arcade/pull/52) is a miniature of the designer's larger game. Preserve all major systems in reduced scope. See the [branch gameplay guide](https://github.com/MyCassadaga/arcade/blob/09e68f62f583b1851ccbbaaaed9bedeac12dd347/docs/GAME_SPEC_DINO_ODYSSEY.md). The owner chose written voxel direction. Six human-achievable quests unlock Pteranodon, Velociraptor, T. rex, Triceratops, Spinosaurus and Mosasaurus independently. Craft the morpher, collect resources, build, use crystals, race on land/in air/underwater, convert the submarine with the Crafting Jewel and visit Viridia. Solo saves have a validated local backup and no offline damage. `/?play=dino-odyssey&lab=1` isolates designer progress. Invite rooms default to four, using bounded sequenced intents and shared simulation across eligible seats, never client coordinates. [Issue evidence](https://github.com/MyCassadaga/arcade/issues/51) records regression and playthrough checks. Physical handset performance remains open. Later world expansion moved to a **separate Dino Odyssey project**, reported as a Godot Mac playtest. The Arcade branch remains a browser reference. Do not import that project's roadmap or change Arcade's stack.
- [#53 Reindeer Dash](https://github.com/MyCassadaga/arcade/pull/53) has a [branch design record](https://github.com/MyCassadaga/arcade/blob/be265173f7d673e7716dbc732d2e9259aa2da0de/docs/spec/reindeer-dash/DESIGN.md) and [playtest index](https://github.com/MyCassadaga/arcade/blob/be265173f7d673e7716dbc732d2e9259aa2da0de/docs/spec/reindeer-dash/evidence/README.md). Draft route `/reindeer-dash`. A single snowy North Pole course, four distinct mounted elves and four reindeer looks, equal stats, three difficulties, steering/jump, falls and candy-cane handoffs. Up to ten teams of ten, with configurable capacity including spectators and bots. Equal team distance divided among actual riders. Only the current rider controls a leg. Neutral autorun on disconnect when bots are off. The 50 ms simulation, ≤10 Hz race frames and 250 ms input expiry are specific to this draft. Show at most ten mounted actors including exchanges, preserving detailed rigged characters and alpine composition. Local 100-client race and rematch were reported. No shared-site release found.

### Prototype implementation notes

**Dino Odyssey draft #52 only.** The following describes the [prototype architecture](https://github.com/MyCassadaga/arcade/blob/09e68f62f583b1851ccbbaaaed9bedeac12dd347/docs/ARCHITECTURE.md#dino-odyssey). These paths and behaviors are specific to that branch. It handles `?play=dino-odyssey` before ordinary rendering. Three.js belongs to the 3D drafts.

`dino-odyssey` adds an isolated pure adventure engine in `packages/games/src/dino-odyssey`
and strict shared intent/action schemas. Existing authenticated room commands, typed
registry projection and transactional SQLite game JSON persist a small shared world
with individual unlocks, inventory, quests, health and transformations. A per-seat
sequence rejects stale/reordered actions. Server elapsed-time budgets and fixed
substeps bound movement. No browser-supplied position, new provider, migration,
game-specific table or perpetual server simulation alarm is introduced. The public
projection exposes visible actors/builds/hazards. Each private view contains only its
owner's progress.

Direct solo play and the explicitly isolated Designer Lab use the same engine in the
browser, with separate versioned validated save/backup keys. Solo clocks rebase on
resume. Lab edits have no room protocol and cannot mutate ordinary saves. The
Three.js scene and local adapter load only when Dino Odyssey is opened. Other game
screens and room lifecycles retain their existing paths. See
[the miniature adventure map](https://github.com/MyCassadaga/arcade/blob/09e68f62f583b1851ccbbaaaed9bedeac12dd347/docs/GAME_SPEC_DINO_ODYSSEY.md).

Dino shared NPC simulation runs once per bounded shared interval against connected,
recently active frozen seats on both destinations, with stable nearest-target ties.
It is independent of the triggering sender. Actor movement keeps its own elapsed
budget. Stationary evolving exposure supplies passive inputs without renewing idle
or room lifetime. Destination joins the build-layer cache dependency so persisted
island/planet geometry restores on each trip.

### Six unbuilt game packets

| Proposal | Rules retained for future scoping |
|---|---|
| [#2 Majority Rules](https://github.com/MyCassadaga/arcade/issues/2) | 3–12, five binary prompts, simultaneous hidden choices. Strict majority +1, ties zero. Two players excluded because every split ties. |
| [#3 Rank It](https://github.com/MyCassadaga/arcade/issues/3) | 2–12, four rounds. Rank four options. Average positions give consensus, stable option ID breaks ties visibly. +1 per exact position. |
| [#4 Hot Take](https://github.com/MyCassadaga/arcade/issues/4) | 3–12, rotating featured player, up to six turns. Lock agree/disagree before predictions. Correct predictors +1, featured player +1 per miss. Reuse #2's selector if available. |
| [#5 Office Price Is Right](https://github.com/MyCassadaga/arcade/issues/5) | 2–12, five rounds. Curated prices in cents, whole-dollar guesses $0–10,000. Closest without going over +2, closest absolute if all over, exact +1 extra. Share tied wins. |
| [#6 One Word](https://github.com/MyCassadaga/arcade/issues/6) | 2–12, four rounds. Rotating guesser, private target, one-word clues of 1–24 characters, duplicate cancellation, exact normalized guess. Correct awards +1 to all. |
| [#7 Bad Artist](https://github.com/MyCassadaga/arcade/issues/7) | 4–12, three rounds. Hidden uninformed artist, two passes of one bounded vector stroke per player. Vote, runoff, steal and informed-voter bonus. This shared canvas differs from Shirt Fight's private images. |

[Backlog](BACKLOG_AFTER_MVP.md) ideas include QR joining, general displays/spectators, prompt administration, history, profiles, SSO, moderation, analytics and PWA installation. Game-specific displays and histories do not approve these platform-wide. Ghost Circuit forks, multiple signals, Spoof/Scrub, patrols, procedural dailies, editor and multiplayer remain deferred. Earlier large-party ideas such as Snowed In were brainstorming. Penguin Panic was the selected event.
