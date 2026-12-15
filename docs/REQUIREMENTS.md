# Functional and Nonfunctional Requirements

**Team Arcade · Last updated 2026-12-15**

The original FR and NFR statements below retain their identifiers and wording. The checks explain how to assess them against the [master specification](MASTER_BUILD_SPEC.md), later approved game rules and security constraints. They describe expected evidence, without asserting pass results. [Status](STATUS.md#known-issues-and-risks) records discrepancies and gaps.

Use [game contracts](#game-contracts) for scoped amendments. A single game exception does not relax rules elsewhere. Follow the latest dated approval in each game package. Use the [decision record](DECISIONS.md) to distinguish later requests from merged behavior.

## Ordinary room workflow

- No account, password, install, email, device fingerprint or IP-based identity. A room code is shareable. Only the saved opaque token authenticates a seat. Trimmed display names are 1–24 UTF-16 units and unique case-insensitively within a room.
- Ordinary rooms hold **12 persisted seats**, including disconnected players. The creator hosts. Presence and host changes are pushed. After 60 seconds disconnected, an eligible connected player succeeds the host under FR-008. Reconnecting does not automatically reclaim transferred authority.
- Ordinary phases are `lobby → playing → results`. The current connected host selects in the lobby, starts, advances where allowed, replays or returns to the arcade. Preserve membership and cumulative room points across games. Game scores and room scores are separate. Apply each score delta exactly once.
- New seats normally join only in the lobby. Two Truths also permits setup joins. Most games freeze connected players on start. Star Garden counts all persisted seats. Two Truths and Penguin Panic freeze connected attendees at their respective Begin/live start. A reconnect restores the same seat and its own view.
- Ordinary idle sockets pause after **15 minutes**. The seat survives. Rooms expire after **12 hours of inactivity**. Event viewers have a specific exemption from the socket timeout. No heartbeat, periodic state refresh or polling to keep a room alive.
- Use workplace-safe original content, plain text for player input, large readable controls, semantic forms, visible focus, keyboard and touch paths, non-color cues, appropriate live announcements and reduced motion. [Master spec §4](MASTER_BUILD_SPEC.md) excludes sexual, political, religious, medical, insulting and other high-friction default prompts. Avoid copied branding or assets. Current major Chrome, Safari, Firefox and Edge on desktop/mobile are targets. The normal-network target is a visible change within 500 ms of an accepted mutation. See the [visual standard](GAME_VISUAL_FIDELITY.md) and the evidence limits in Status.

## Acceptance evidence

| Scope | Where to check |
|---|---|
| FR-001–011, FR-014–015 · room and session boundaries | [Room model](../apps/worker/test/room-model.test.ts), [Worker integration](../apps/worker/test/worker.integration.test.ts), [post-I/O authorization](../apps/worker/test/post-io-authorization.test.ts), [platform journeys](../tests/e2e/platform.spec.ts) |
| FR-012–014 and later game behavior | [Game contracts](#game-contracts), [pure engine suites](../packages/games/src/), [Worker suites](../apps/worker/test/) and [browser journeys](../tests/e2e/) |
| NFR-001–010 · security, accessibility, compatibility, operations | [Security and operations](SECURITY_TESTING_OPERATIONS.md), [Playwright projects](../playwright.config.ts), [CI](../.github/workflows/ci.yml), device observations and deployment records appropriate to the claim |

## Functional requirements

### FR-001 Room creation
The system shall allow a user to create a room and become its host.

**Check.** Create a room with a valid name. Verify one occupied seat, the creator as host, a shareable code and a separate opaque credential.

### FR-002 Room joining
The system shall allow a player to join an active room by room code and display name without an account.

**Check.** Join using the invitation and a name. Reject invalid codes, duplicate names, over-capacity or expired rooms and joins outside an allowed phase. Resume existing seats separately.

### FR-003 Join link
The lobby shall expose a copyable join URL containing the room code.

**Check.** Copy the invite into a clean browser. It should identify the room without including the sender's token or granting the sender's seat.

### FR-004 Unique names
The server shall reject duplicate display names within a room using case-insensitive comparison.

**Check.** Reject names that differ only by case or surrounding whitespace. Enforce trimmed lengths of 1–24 UTF-16 units and uniqueness on the server.

### FR-005 Presence
All connected players shall see joins, leaves/disconnects, reconnects, and host changes in real time.

**Check.** Observe presence and host changes in other clients. Closing one of two authenticated sockets for the same seat must not falsely mark it absent.

### FR-006 Reconnection
A player shall retain identity across refresh/reconnect by using an opaque locally stored session token.

**Check.** Refresh, drop the connection and resume. Restore identity, score and permitted view. Keep the credential after a transient validation failure. Reject an invalid token.

### FR-007 Host controls
Only the current host shall be able to select games, start games, and issue host-only progression/reset commands.

**Check.** Attempt each restricted action as a nonhost and as the former host after transfer. Validate current authority and game phase before changing state.

### FR-008 Host failover
If the host remains disconnected for 60 seconds, another active player shall be promoted.

**Check.** Check a host return inside the grace period, a transfer after the deadline, and no eligible successor. The separate holiday stage never transfers. See the [successor ambiguity](STATUS.md#differences-between-intent-and-implementation).

### FR-009 Game catalog
The lobby shall display the games available to the room and their basic metadata.

**Check.** Check names, player ranges and availability against the [catalog](../packages/shared/src/catalog.ts). Exclude hidden entries. Solo shortcuts use the public single-player subset. Enforce actual game eligibility on start.

### FR-010 Shared score
The room shall maintain cumulative scores while the room remains active.

**Check.** Compare room and game totals through scoring, retries, reconnect and a second game. Each accepted delta applies once. Some solo games produce no room delta.

### FR-011 Game reset
A completed game shall allow the host to restart the same game or return to the arcade without dropping room membership.

**Check.** Exercise host replay and return to the lobby with the same seats and room totals in games that finish. Compare manual and timed endings. See the [Shirt Fight investigation](STATUS.md#differences-between-intent-and-implementation).

### FR-012 Who Said That?
The application shall implement all phases and scoring described in `GAME_SPEC_WHO_SAID_THAT.md`.

**Check.** Verify anonymous author views, author exclusion, revealing only after eligible guesses and both author and guesser points. See [game contracts](#game-contracts).

### FR-013 Impostor
The application shall implement all phases and scoring described in `GAME_SPEC_IMPOSTOR.md`.

**Check.** Inspect each player's role view, private vote, runoff, escape, steal and score deltas. See [game contracts](#game-contracts) and [bonus interpretation](STATUS.md#differences-between-intent-and-implementation).

### FR-014 Private state
The server shall emit player-private game data only to that player's authenticated room WebSocket session.

**Check.** Inspect host, player and reconnect payloads before and after reveal. No other seat receives private state. Later scoped HTTP flows authorize drawing reads/writes and sealed imports separately. They do not expose the deck or bypass viewer checks.

### FR-015 Room expiry
Inactive rooms shall be eligible for deletion after 12 hours.

**Check.** Verify expiry after inactivity and denial of later access. Private asset cleanup may retain an inaccessible tombstone pending successful deletion.

## Nonfunctional requirements

### NFR-001 Supported browsers
Current major desktop and mobile versions of Chrome, Safari, Firefox, and Edge.

**Check.** Record actual browser, device, viewport, input and outcomes. Include keyboard, touch, visible focus, readable controls, non-color cues and reduced motion where applicable. Browser engine simulation alone cannot establish physical-device acceptance.

### NFR-002 Target room capacity
Correctness target: 2–12 players. UX optimized for 6–7.

**Check.** Exercise small, typical and full ordinary rooms and reject seat 13. Check each game's narrower start limits. Single-player launches and the dedicated event have their own contracts.

### NFR-003 Latency
Under normal network conditions, player-visible state changes should normally appear within 500 ms after accepted server mutation.

**Check.** Compare accepted server mutation time with the corresponding visible update under recorded normal network conditions. This target has no verified general measurement in this review.

### NFR-004 Security
All client input is untrusted. The server is authoritative. No raw HTML rendering of player content.

**Check.** Reject malformed or oversized input and commands from the wrong actor, instance or phase. Render user input as text. Check authorization after asynchronous work.

### NFR-005 Privacy
Do not store email, IP-derived identity, device fingerprint, or other unnecessary personal information.

**Check.** Inspect requests, persistence, projections, screenshots and logging. Keep actual survey data out of source, tests and reports. Use synthetic fixtures.

### NFR-006 Reliability
A Durable Object wake from hibernation must reconstruct enough authoritative room/game state to continue safely.

**Check.** Evict the room object with active sockets and recover from SQLite and socket attachments. Verify authoritative views, deadlines, score and retry behavior.

### NFR-007 Observability
Server errors shall be logged with request/room correlation identifiers but never session tokens or hidden game answers unless explicitly necessary for debugging in local development.

**Check.** Check the [security guide](SECURITY_TESTING_OPERATIONS.md) alongside this original wording. It prohibits token logging. Limit local content debugging to necessary synthetic data. Keep actual decks, answer keys and credentials out of logs.

### NFR-008 Maintainability
Game rules should be unit-testable without booting Cloudflare runtime or a browser.

**Check.** Run the applicable [engine tests](../packages/games/src/) independently using injected time, random sources or deterministic fixtures as appropriate.

### NFR-009 Deployability
Production deployment must be reproducible from repository configuration and documented commands.

**Check.** Compare the lockfile, [Worker configuration](../wrangler.jsonc), [CI](../.github/workflows/ci.yml) and [deployment instructions](../README.md#cloudflare-deployment). Dry-run packaging is separate from proof of a deployed version.

### NFR-010 Cost awareness
Avoid needless timers, polling, and continuously active Durable Objects. Use WebSocket hibernation where possible.

**Check.** Observe an idle ordinary socket without periodic application traffic. Verify inactivity close, explicit recovery, one shared server alarm and preservation of hibernation. The holiday stage and players have a dedicated idle policy.

## Game contracts

This is a reading guide to the game specifications and tests. It summarizes rules that are easy to lose when switching conversations. The named specifications and their later approved amendments own the full game requirements. The table describes [shared main at 7a7ea89](https://github.com/MyCassadaga/arcade/blob/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/packages/shared/src/catalog.ts), including two entries outside public selection.

| Merged game | Stable ID or entry | Players | How to start | Example checks |
|---|---|---:|---|---|
| Who Said That? | `who-said-that` | 3–12 | Room | [Engine](../packages/games/src/who-said-that/index.test.ts) · [seven players](../tests/e2e/platform.spec.ts) |
| Impostor | `impostor` | 4–12 | Room | [Engine](../packages/games/src/impostor/index.test.ts) · [role privacy](../apps/worker/test/worker.integration.test.ts) |
| Categories | `categories` | 2–12 | Room | [Engine](../packages/games/src/categories/index.test.ts) · [browser](../tests/e2e/categories.spec.ts) |
| AFTERPRINT | `afterprint` | 1 | Solo shortcut or one-player room | [Engine](../packages/games/src/afterprint/index.test.ts) · [browser](../tests/e2e/afterprint.spec.ts) |
| Shirt Fight | `shirt-fight` | 3–8 | Room | [Engine](../packages/games/src/shirt-fight/index.test.ts) · [browser](../tests/e2e/shirt-fight.spec.ts) · [export](../tests/e2e/shirt-fight-compat.spec.ts) |
| Star Garden | `star-garden` | 1–8 | Solo shortcut or room, then Begin | [Engine](../packages/games/src/star-garden/index.test.ts) · [Worker](../apps/worker/test/star-garden.integration.test.ts) · [polish](../tests/e2e/star-garden-polish.spec.ts) |
| Ghost Circuit | `ghost-circuit` | 1 | Solo shortcut or one-player room | [Campaign](../packages/games/src/ghost-circuit/campaign.test.ts) · [Worker](../apps/worker/test/ghost-circuit.integration.test.ts) · [browser](../tests/e2e/ghost-circuit.spec.ts) |
| Two Truths and a Lie | `two-truths` | 1–12 | Room, sealed import, at least one matching attendee | [Engine](../packages/games/src/two-truths/index.test.ts) · [Worker](../apps/worker/test/two-truths.integration.test.ts) · [browser](../tests/e2e/two-truths.spec.ts) |
| Penguin Panic | `/holiday` | 2–100 + stage | Separate event entry, outside the normal catalog | [Engine](../packages/games/src/penguin-panic/index.test.ts) · [UI](../apps/web/src/Holiday.test.tsx) · [Worker on main](https://github.com/MyCassadaga/arcade/blob/679229bd3b3a2084cf5f10c6754460c02a4fd0f8/apps/worker/test/penguin-panic.integration.test.ts) · [rehearsal](https://github.com/MyCassadaga/arcade/pull/55) |
| System Crawl | `system-crawl` | 1–4 | **Hidden** from public selection, retained for compatibility | [Replay](../apps/worker/test/system-crawl-replay.test.ts) · [Worker](../apps/worker/test/system-crawl.integration.test.ts) |

[System Crawl](SYSTEM_CRAWL.md) remains available to legacy sessions. Keep it hidden from the public picker. [Dino Odyssey](https://github.com/MyCassadaga/arcade/blob/09e68f62f583b1851ccbbaaaed9bedeac12dd347/docs/GAME_SPEC_DINO_ODYSSEY.md) and [Reindeer Dash](https://github.com/MyCassadaga/arcade/blob/be265173f7d673e7716dbc732d2e9259aa2da0de/docs/spec/reindeer-dash/DESIGN.md) are separate drafts. See [open work](STATUS.md#outstanding-work) for their scope.

### Social and creative games

**[Who Said That?](GAME_SPEC_WHO_SAID_THAT.md)** runs three nonrepeating prompts. Players may edit one trimmed 1–160 character answer until everyone submits. Shuffle answers server-side. For each anonymous answer the author watches and others guess once, excluding themselves. Reveal author and distribution only after all eligible guesses. Each correct guesser earns +1 and the author earns +1 per incorrect guess. Host advances through reveals and results. The optional five-round selector in the early spec is not the default implementation.

**[Impostor](GAME_SPEC_IMPOSTOR.md)** runs four rounds with shuffled roles and words, avoiding repeats. One player sees the impostor role, everyone else sees the word. Clues are 1–32 characters. Informed players cannot submit the normalized secret. Reveal clues in order, discuss, then vote privately for someone else. One runoff among tied leaders is allowed. A second tie or another unique leader lets the impostor escape for +3. If caught, the impostor gets one 1–64 character guess, normalized for case and whitespace. A steal earns +2, otherwise each teammate gets +1. The [engine](../packages/games/src/impostor/index.ts) adds +1 to accurate non-impostor voters on the caught branch using the deciding votes. The escape branch awards only the impostor.

**[Categories](GAME_SPEC_CATEGORIES.md)** freezes five distinct categories. Answers are 1–40 trimmed UTF-16 units, editable until everyone submits. Normalize with pinned Unicode 17 full default case folding, whitespace collapse and surrounding punctuation removal. Keep accents and internal punctuation. `Straße` and `STRASSE` cancel, while `résumé` and `resume` differ. Punctuation-only strings can match as empty keys. There is no fuzzy matching or category adjudication. Unique answers earn +1, every duplicate earns zero. Reveal original answers and authors grouped as Unique/Cancelled, keeping keys private. Use instance and round guards.

**[Shirt Fight](GAME_SPEC_SHIRT_FIGHT.md)** freezes 3–8 connected players. Two creation rounds each have two 60-second portrait drawings, 60 seconds for slogans (80 units each), 60 seconds for assembly and sequential 15-second votes. Finished phases can advance early. Missing content has bounded fallbacks. Assign two drawings and up to seven slogans from others where available. Round two reuses both pools, favoring fresh exposure. Players pick a drawing and slogan independently.

All active players may vote once, including contributors. Missing votes abstain. One 10-second sudden death precedes a seeded tie decision. Every distinct shirt winning any earlier matchup qualifies once for the final survivor tournament. No new content in finals. Reveal artist, writer and assembler only at the appropriate reveal. Awards derive from observed play, allow ties and omit unsupported awards. The host's public display is game-specific. See [#30](https://github.com/MyCassadaga/arcade/issues/30) before treating its current placement as settled.

### Solo and mixed-mode puzzles

**[AFTERPRINT](GAME_SPEC_AFTERPRINT.md)** ([#19](https://github.com/MyCassadaga/arcade/issues/19)) gives one player a frozen 5×5 trace, five events A–E and four complete attempts, without a timer. Drop overwrites one cell. Roll picks up the last ink encountered and paints subsequent blanks without erasing existing marks. Wipe clears a path. Paths use 2–5 distinct orthogonally adjacent cells. Every target-producing permutation wins, even if different from the author's. Replaying an attempt is free. Share puzzle number, outcome, attempts and mismatch progression without a solution.

Puzzle 1 began 2026-09-09 UTC. In [puzzles.ts](../packages/games/src/afterprint/puzzles.ts), number = `max(1, floor((UTC midnight − epoch UTC)/86400000) + 1)`. Select the latest bank epoch starting no later than that number, then index by `(number − epochStart) % bankLength`. **Four v1 definitions repeat.** The existing validator enumerates 5! = 120 orders. The offline generator and expanded bank in #24 are unbuilt. Never reorder or edit published epochs.

**[Star Garden v1](GAME_SPEC_STAR_GARDEN.md)** ([#31](https://github.com/MyCassadaga/arcade/issues/31)) uses one catalog entry. Setup closes joins. Begin by the current host fixes Daily (default) or Practice for one seat, Constellation Cup for 2–8. No host advance or early return during active play. Keep [30 goals G01–G30 and 60 physical cards](../packages/games/src/star-garden/content.ts) frozen.

- The 2×5 board has four distinct shapes/colors. Translate a goal without rotation, reflection or wrapping. A cells must match, B cells must match a different kind, dots are unconstrained. Claim explicitly, consuming only letter cells. Adjacency is physical, so 4 and 5 are not neighbors.
- Refill along `[0,1,2,3,4,9,8,7,6,5]`. Pack survivors downstream in order. For k holes put the first draw at path index k−1 and the last at 0. Initial deal is row-major. Preview deterministic effects exactly and mark random arrivals unknown.
- Hand limit five. Exchange, Blink, Spin, Collapse, Scramble, Mutation, Drift, Mirror, Crosswind and Echo cost one card/action each. No immediate replacement. Refresh discards three distinct cards in chosen order, spends three actions and refills the entire board. Claims remain possible.
- Solo has easy, medium and hard lanes. Claim printed points, refill, advance that lane and draw up to two cards to five. End after all 30 goals, confirmed End Run, or an empty hand **and** no match. Daily freezes the server UTC date at Begin. Device-local first/best history has no competitive authority.
- Cup has six simultaneous 75-second rounds. Same initial boards, hands and stream copies, then independent play. Each seat gets three actions and at most one claim per round. A claim marks Done. Passing or timing out scores zero. Only readiness and completed standings are public during play. Commit points at all-Done or timeout, reveal for six seconds between rounds, carry board and unused cards, draw to five. Rank by points, then goals, then fewer actions. Equal tuples share placement. Late wake catches up scheduled deadlines.

**Ghost Circuit** follows [PRODUCT 0.3.0 §10](spec/ghost-circuit/PRODUCT.md), [DESIGN §§8–9](spec/ghost-circuit/DESIGN.md) and [TECHNICAL_PLAN §13](spec/ghost-circuit/TECHNICAL_PLAN.md). REQ-001–011 cover the editor, simulation, content, feedback, sharing, art, accessibility, persistence and integration. [#45](https://github.com/MyCassadaga/arcade/issues/45) supersedes the earlier six-contract proposal. The [catalog](../packages/games/src/ghost-circuit/contracts.ts) has **40 selectable contracts**, eight each in Entry Routes, Borrowed Identity, Tight Supply, Crossed Wires and Glass Vault. Two teach the rules. The original Borrowed Identity survives as a separate archive contract, number 0.

- Arrange finite straight/elbow cables on a 6×6 orthogonal board. Quarter-turns, matching edge ports, one signal, fixed nodes. Badge grants disguise. A scanner checks its own tile. Vault grants the archive and removes disguise. Exit requires the archive. Collect all available caches on a cache-bearing board for Full Haul, otherwise a successful escape is Basic. The optional scanner-free Ghost achievement in the design is separate and conditional. The inspected rating implementation returns Basic or Full Haul.
- Only a fresh accepted execution counts, including valid broken paths and interrupted playback. Invalid inventory/placement, editing, switching, stepping and replay do not count. Preserve first success, best rating, aggregate attempts and latest replay per contract. Success keeps the board open for improvement without room points. Replay must use accepted geometry while retaining the editable draft.
- Selection revision protects against stale commands after switching A → B → A. Preserve legacy flat saves at revision zero. Version drafts by instance, contract, content and rules. Device summaries survive room expiry without restoring server authority. In-memory drafts cover unavailable storage. [Campaign tests](../packages/games/src/ghost-circuit/campaign.test.ts) and [PR #46](https://github.com/MyCassadaga/arcade/pull/46) record route checks and mobile/desktop evidence. Human difficulty remains separate.

### Two Truths and a Lie

Read AC-1 through AC-5 with the [v3 attendance amendment](spec/two-truths/DESIGN.md), [private handoff](spec/two-truths/PRIVATE_IMPORT.md) and [merged #49](https://github.com/MyCassadaga/arcade/pull/49). The original exactly-seven requirement is historical.

1. Start empty setup. The host may import before others arrive. Privately prepare version 1 JSON with `participants` containing 1–7 actual responses, each with `displayName`, exactly two `truths`, one `lie` and `lieSource` (`authored` or `generated`). Use three distinct, nonempty statements, each ≤180 UTF-16 units and ≤720 JSON-encoded UTF-8 bytes. No extra fields.
2. Preserve explicitly marked authored lies verbatim. Generate other plausible lies only from actual truths. Verify ambiguous flags or uncertain claims privately. Never fabricate absent respondents, silently truncate, expose the key or use real content in source, logs, screenshots, tests, issues or this document. The host selects the prepared file unopened. The client forwards bytes without parsing, preview or storage. One successful import seals the deck. Corrections require fresh setup.
3. Begin freezes 1–12 connected seats. Trim and match names case-insensitively. Skip absent respondents. Require at least one match. Shuffle matched subjects and each triple once on the server. The subject sits out. Everyone else gets one immutable guess. Reveal on all eligible votes or explicit host close. Solo subject waits for host reveal. Missing/wrong guesses score zero, correct guesses +1. Only the host can Begin, Reveal and Next. Replay opens empty setup.
4. **Merged v3** starts matched seats at 0 and unmatched seats at −1 in game scores, with the same opening deltas applied once to room totals. With R included rounds both groups can reach R−1. **Requested v4 in [draft #50](https://github.com/MyCassadaga/arcade/pull/50)** starts everyone at zero, leaving cumulative room points intact. With five rounds the maxima become four and five respectively. Never retroactively rewrite active games. See [engine on main](https://github.com/MyCassadaga/arcade/blob/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/packages/games/src/two-truths/index.ts).

The blind import protects normal gameplay from spoilers. Anyone possessing the plaintext file can deliberately read it. A real meeting file was not verified during this consolidation.

### Penguin Panic holiday event

Read the [product and acceptance contract](spec/penguin-panic/PRODUCT.md#acceptance-contract), [visual design](spec/penguin-panic/DESIGN.md) and [technical plan](spec/penguin-panic/TECHNICAL_PLAN.md) together. [Approved PP-01–08](https://github.com/MyCassadaga/arcade/blob/679229bd3b3a2084cf5f10c6754460c02a4fd0f8/docs/spec/penguin-panic/PRODUCT.md) and [release evidence](https://github.com/MyCassadaga/arcade/pull/55) govern this exception.

- Open `/holiday` on the shared computer, choose **Host Penguin Panic**, share that tab, and copy `/holiday?room=CODE` to guests. Keep the stage browser and token. The organizer can take one of 100 seats on a phone. The stage never votes or transfers. At least two connected players suffice.
- Run one harmless practice, then explicitly start with the connected roster. Arrivals during practice can join live start. Afterward only resumes are allowed. Eliminated players watch. A confirmed removal can free disconnected lobby seats. Host can pause after a round, resume, confirm End without a winner or replay with practice.
- Each live choice lasts 15 seconds. Last accepted private pick before zero wins precedence. No interim totals or early reveal. Show all counts for three seconds, then the splash for three. With 9–100 survivors use four floes, 4–8 use three, 3 use two. Restore ice between rounds. Sink one busiest floe, choosing uniformly among tied maxima. Unanimity leaves one random survivor. A single survivor wins immediately. At two, **The Last Fish** is a persisted fair draw shown over five seconds. A two-player start still gets practice.
- First live miss gets a random legal pick when ordinary voting continues. A saved pick resets the streak. Second consecutive miss forfeits before counting. If forfeits leave one or two, use the terminal rules. Zero responses hold the round without penalties. A void all-forfeit round preserves survivors and clears streaks. Stage loss queues a safe hold. A completed result stands. Lost stage credentials require a fresh room.
- Quiet PixelLab winter art, fixed numbered positions, empty ice before reveal, up to ten sprites per floe plus overflow and exact counts, paged survivor names and a private confirmation on the player's device. No audio requirement, accounts, chat or leaderboard. [Design and original artwork](https://github.com/MyCassadaga/arcade/blob/679229bd3b3a2084cf5f10c6754460c02a4fd0f8/docs/spec/penguin-panic/DESIGN.md) record the approved studies and sprite provenance.
